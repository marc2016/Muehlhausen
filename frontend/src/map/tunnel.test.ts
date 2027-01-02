import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { type Drive, drive, hasRoom } from '../vehicles/drive'
import { heavy } from '../vehicles/fleet'
import { KINDS } from '../vehicles/kinds'
import { Roads, Way } from '../vehicles/roads'
import { GameMap, M, type World } from './map'
import { corners } from './passers'
import { fits } from './player'
import { grey, png } from './png'
import { forDrivers, Tunnel } from './tunnel'
import { lefts, stretch } from './tunnelview'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  map = new GameMap(world, {
    edges: png('public/map/edges.png'),
    land: grey('public/map/land.png'),
    walks: grey('public/map/walks.png'),
    heights: png('public/map/height.png'),
  }),
  net = corners(map),
  roads = new Roads(map, net),
  [tunnel] = map.tunnels

test('a place is so far along the tunnel and beside its middle', () => {
  const t = new Tunnel({
    name: 'T',
    line: [
      [100, 10],
      [60, 10],
      [20, 40],
    ],
    half: 5,
    lid: 10,
  })
  expect(t.long).toBe(90 * M)
  expect(t.westward).toBe(true)
  // North of it is on the right for whoever drives to the west.
  expect(t.at(80 * M, 7 * M)).toEqual({ along: 20 * M, off: 3 * M })
  expect(t.at(101 * M, 10 * M)!.along).toBe(-M)
  expect(t.at(0, 200 * M)).toBeNull()
  expect(t.covers(80 * M, 10 * M)).toBe(true)
  expect(t.covers(101 * M, 10 * M)).toBe(false)
  expect(t.inside(80 * M, 10 * M)).toBe('street')
  expect(t.inside(80 * M, 15.5 * M)).toBe('wall')
  expect(t.inside(80 * M, 17 * M)).toBeNull()
  // A car on its way in shows only as far as the entrance.
  expect(t.outside(102 * M, 10 * M, 5 * M)).toEqual([100 * M, Infinity])
  expect(t.outside(18 * M, 41 * M, 5 * M)).toEqual([-Infinity, 20 * M])
  expect(t.outside(110 * M, 10 * M, 5 * M)).toBeNull()
})

test('cars drive through the tunnel to the west and never back', () => {
  const inside = net.filter((c) => c.below)
  expect(inside.length).toBe(tunnel.line.length)
  for (let i = 1; i < tunnel.line.length; i++) {
    const [a, b] = [i - 1, i].map((n) =>
      net.find(
        (c) => Math.hypot(c.x - tunnel.line[n].x, c.y - tunnel.line[n].y) < 0.1,
      )!,
    )
    expect(roads.next.get(a)).toContain(b)
    expect(roads.next.get(b)).not.toContain(a)
    expect(roads.twofold(a, b)).toBe(true)
  }
})

test('the ring leads once around the old town, against the clock', () => {
  const start = net.find(
      (c) => Math.hypot(c.x - tunnel.line[0].x, c.y - tunnel.line[0].y) < 0.1,
    )!,
    market = { x: -2525 * M, y: 1706 * M }
  let at = start,
    turned = 0,
    far = 0
  for (let i = 0; i < 1000; i++) {
    const on = roads.next
      .get(at)!
      .filter((c) => roads.twofold(at, c) && !roads.next.get(c)!.includes(at))
    // At a fork the ring is where one goes on around the town.
    expect(on.length, `${at.x / M}, ${at.y / M}`).toBeGreaterThan(0)
    const turn = (c: { x: number; y: number }) => {
        const a = Math.atan2(c.y - market.y, c.x - market.x),
          b = Math.atan2(at.y - market.y, at.x - market.x)
        return Math.atan2(Math.sin(a - b), Math.cos(a - b))
      },
      to = on.reduce((a, b) => (turn(a) < turn(b) ? a : b))
    turned += turn(to)
    far += Math.hypot(to.x - at.x, to.y - at.y)
    at = to
    if (at === start) break
  }
  expect(at).toBe(start)
  expect(turned).toBeCloseTo(-2 * Math.PI)
  expect(far / M).toBeGreaterThan(2000)
})

test('a car finds its way through the tunnel on both lanes, and a walker above it', () => {
  const size = KINDS.car.size as Drive,
    below = forDrivers(map),
    ground = {
      blocked: (x: number, y: number) => below.blocked(x, y),
      road: (x: number, y: number) => below.edge(1, x, y) < 4,
    }
  for (const off of [-18, 0, 18])
    for (let along = -60; along < tunnel.long + 30; along += 8) {
      const [a, b] =
        along < 200
          ? [tunnel.line[0], tunnel.line[1]]
          : [tunnel.line.at(-2)!, tunnel.line.at(-1)!]
      if (along > 20 && along < tunnel.long - 20) continue
      const long = Math.hypot(b.x - a.x, b.y - a.y),
        u = (b.x - a.x) / long,
        v = (b.y - a.y) / long,
        m = along < 200 ? along : long - tunnel.long + along
      expect(
        hasRoom(
          ground,
          {
            x: a.x + u * m - v * off,
            y: a.y + v * m + u * off,
            angle: Math.atan2(v, u),
            speed: 0,
          },
          size,
        ),
        `${off} at ${along}`,
      ).toBe(true)
    }
  // With full speed against the wall it stays inside.
  const middle = tunnel.line[6],
    car = { x: middle.x, y: middle.y, angle: -2, speed: 0 }
  for (let i = 0; i < 300; i++) drive(ground, car, size, -0.4, -1, 0.05)
  expect(tunnel.inside(car.x, car.y)).toBe('street')

  // On the square one walks across it, and nobody walks in from the ramp.
  const [mouth] = tunnel.line
  let free = 0
  for (const { x, y } of tunnel.line) if (fits(map, x, y)) free++
  expect(free).toBeGreaterThan(4)
  const reach = (from: number, to: number) => {
    for (let x = from; x >= to; x -= 2)
      if (!fits(map, x, mouth.y + (x - mouth.x) * -0.3)) return false
    return true
  }
  expect(reach(mouth.x + 60, mouth.x - 20)).toBe(false)
})

test('half of the cars on the ring take the left lane, and buses never', () => {
  const [a, b] = [0, 1].map((n) =>
      net.find(
        (c) => Math.hypot(c.x - tunnel.line[n].x, c.y - tunnel.line[n].y) < 0.1,
      )!,
    ),
    side = (way: Way) => {
      const at = way.ahead(30)!
      return Math.sign(tunnel.at(at.x, at.y)!.off)
    }
  expect(side(new Way(roads, a, b, 0, () => 0.1))).toBe(-1)
  expect(side(new Way(roads, a, b, 0, () => 0.9))).toBe(1)
  const line = tunnel.line.map(({ x, y }) =>
    net.find((c) => Math.hypot(c.x - x, c.y - y) < 0.1)!,
  )
  expect(
    side(
      new Way(
        roads,
        a,
        b,
        0,
        () => 0.1,
        (i) => line[i],
      ),
    ),
  ).toBe(1)
})

test('only what is heavy goes through the tunnel', () => {
  const is = (kind: keyof typeof KINDS) =>
    heavy({
      kind,
      size: KINDS[kind].size,
      x: 0,
      y: 0,
      angle: 0,
      speed: 0,
    } as never)
  for (const kind of ['car', 'bus', 'unit', 'tractor', 'landau'] as const)
    expect(is(kind), kind).toBe(true)
  for (const kind of [
    'bicycle',
    'skateboard',
    'rescueHelicopter',
    'barrow',
  ] as const)
    expect(is(kind), kind).toBe(false)
})

test('the pictures of the tunnel cover all of it', () => {
  const parts = lefts(tunnel).map((left) => stretch(tunnel, left)),
    wide = parts.filter(Boolean).length
  expect(wide).toBeGreaterThanOrEqual(Math.floor(264 / 24))
  // None is too large for a texture.
  for (const part of parts) if (part) expect(part.c.height).toBeLessThan(600)
})
