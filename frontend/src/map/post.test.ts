import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { Lane, spaced, stopsOn, Timetable } from './deliveries'
import { type Building, GameMap, M, type World } from './map'
import type { Corner } from './passers'
import { type Around, type Delivery, Post } from './post'
import { round } from './round'
import { Trains } from './trains'

const real = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World
const SIZE = 192
const house = (x: number, y: number, more = {}): Building => ({
  x,
  y,
  w: 10,
  h: 8,
  form: 'haus',
  wall: 'putz',
  roof: 'rot',
  shape: 'sattel',
  ridge: 'side',
  floors: 1,
  ...more,
})
/** Houses to the north of a street along y = 60, eight metres wide. */
const HOUSES = [house(30, 40), house(90, 40), house(150, 40)]

function village(changes: Partial<World> = {}, half = 4) {
  const picture = (value: (x: number, y: number) => number[]) => {
    const bytes = value(0, 0).length,
      data = new Uint8ClampedArray(SIZE * SIZE * bytes)
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++)
        data.set(
          value(x + 0.5, y + 0.5).map((d) => 128 + d * 20),
          (y * SIZE + x) * bytes,
        )
    return data
  }
  return new GameMap(
    {
      width: SIZE,
      height: SIZE,
      lowest: 50,
      start: { x: 5, y: 5 },
      land: ['meadow'],
      buildings: HOUSES,
      things: [],
      barriers: [],
      rails: [],
      railBridges: [],
      mainRoads: [],
      throughRoads: [],
      streets: {
        Mühlenweg: [
          [
            [15, 60],
            [100, 60],
            [175, 60],
          ],
        ],
      },
      zebras: [],
      lights: [],
      drains: [],
      streams: [],
      pitches: [],
      goals: [],
      places: [],
      ...changes,
    },
    {
      land: new Uint8ClampedArray(SIZE * SIZE * 4),
      edges: picture((_x, y) => [6, Math.abs(y - 60) - half, 6, 0]),
      walks: picture((_x, y) => [Math.abs(y - 60) - 7]),
      heights: new Uint8ClampedArray((SIZE / 4 + 1) ** 2 * 4),
    },
  )
}

const ALL = { x: 0, y: 0, w: SIZE * M, h: SIZE * M },
  NOWHERE = { x: -9e4, y: 0, w: 10, h: 10 },
  FREE: Around = {
    taken: () => false,
    closed: () => false,
    walkers: [],
    players: [],
  }

/** A post whose van is on its way to the first stop but one. */
function onTheWay(map = village()) {
  const post = new Post(map, () => 0),
    van = post.deliveries[0],
    leg = van.table.legs[1],
    start = van.table.period * 1000 + leg.since + 2.5
  post.update(0, start, 12, ALL, FREE)
  const run = (seconds: number, around: Around, hour = 12, view = ALL) => {
    for (let t = 1 / 30; t < seconds; t += 1 / 30) {
      now += 1 / 30
      post.update(1 / 30, now, hour, view, around)
      for (const c of post.couriers) c.update(1 / 30, { x: 0, y: 0 } as never)
      each(van)
    }
  }
  let now = start,
    each: (van: Delivery) => void = () => {}
  return { post, van, leg, run, watch: (f: typeof each) => (each = f) }
}

test('the round passes every street with houses and never leaves the streets', () => {
  const way = round({
      world: real,
      left: -real.west!,
      right: real.width - real.west!,
      W: real.width,
      H: real.height,
    } as GameMap),
    done = new Set<Corner>(way)
  expect(way[0]).toBe(way.at(-1))
  for (let i = 1; i < way.length; i++) expect(way[i - 1].next).toContain(way[i])
  // The largest net only: a few paths hang together with nothing.
  for (const c of done)
    for (const n of c.next) if (n.lively) expect(done.has(n)).toBe(true)
  // Turning round is for dead ends.
  const turns = way.filter(
    (c, i) => i > 1 && way[i - 2] === c && way[i - 1].next.length > 1,
  )
  expect(turns.length).toBeLessThan(15)
})

test('vehicles keep to the right and stop at houses with a free way to the door', () => {
  const map = village({
      buildings: [...HOUSES, house(60, 40, { back: 1 }), house(120, 40)],
      // A fence in front of the last house
      barriers: [
        [
          'fence',
          [
            [115, 52],
            [135, 52],
          ],
        ],
      ],
    }),
    lane = new Lane(map, round(map), 11, 14),
    stops = stopsOn(map, lane)
  for (let far = 0; far < lane.long; far += 6) {
    const { y, angle } = lane.at(far)
    if (Math.abs(Math.sin(angle)) < 0.1)
      expect((y - 60 * M) * Math.cos(angle)).toBeGreaterThan(8)
  }
  expect(stops.map(({ to }) => Math.floor(to.x / M / 30)).sort()).toEqual([
    1, 3, 5,
  ])
  expect(spaced(stops, 1e5)).toHaveLength(1)
})

test('the timetable has no jumps', () => {
  const map = village(),
    lane = new Lane(map, round(map), 11, 14),
    table = new Timetable(lane, stopsOn(map, lane), {
      speed: 150,
      power: 90,
      walk: 40,
    })
  let last = table.at(0)
  for (let t = 0; t < table.period; t += 0.05) {
    const now = table.at(t)
    expect(now.far - last.far).toBeGreaterThanOrEqual(-0.001)
    expect(now.far - last.far).toBeLessThan(8)
    if (now.walk && last.walk)
      expect(
        Math.hypot(now.walk.x - last.walk.x, now.walk.y - last.walk.y),
      ).toBeLessThan(2.1)
    last = now
  }
  // The end of the round is where it begins again.
  expect(last.far - table.at(0).far).toBeCloseTo(lane.long, 0)
})

test('the courier brings a parcel to the door and it stays there for a while', () => {
  const { van, leg, run, watch } = onTheWay(),
    said = new Set<string>()
  let nearest = Infinity
  watch(({ courier }) => {
    if (courier.gone) return
    said.add(courier.words)
    nearest = Math.min(nearest, courier.distance(leg.stop.to))
  })
  run(leg.ends - leg.since - 1, FREE)
  expect(nearest).toBeLessThan(1)
  expect(said).toContain('Paket für Sie!')
  expect(van.courier.gone).toBe(true)
  expect(van.table.left(leg.ends + 5)).toContain(leg.stop)
  expect(van.table.left(leg.hands)).not.toContain(leg.stop)
})

test('it stops for a player in its way, complains, and makes up for the time', () => {
  const { van, run, watch } = onTheWay(),
    man = {
      x: van.x + Math.cos(van.angle) * 120,
      y: van.y + Math.sin(van.angle) * 120,
    },
    heard: unknown[] = []
  let least = Infinity
  watch((v) => {
    if (v.heard) heard.push(v.heard)
    least = Math.min(least, Math.hypot(v.x - man.x, v.y - man.y))
  })
  run(16, { ...FREE, players: [man] })
  // It does not go around someone who may want something.
  expect(least).toBeGreaterThan(van.size.length / 2 + 6)
  expect(van.speed).toBe(0)
  expect(heard).toEqual(['horn', 'horn'])
  const { x } = van
  run(1, FREE)
  expect(Math.abs(van.x - x)).toBeGreaterThan(50)
})

test('it goes around a parked car', () => {
  const { van, run, watch } = onTheWay(),
    x = van.x + Math.cos(van.angle) * 150,
    { y, angle } = van,
    taken = (a: number, b: number) =>
      Math.abs(a - x) < 21 && Math.abs(b - y) < 10
  let hit = false,
    far = 0
  watch((v) => {
    if (Math.abs(Math.sin(v.angle)) > 0.1) return
    hit ||= Math.abs(v.x - x) < 45 && Math.abs(v.y - y) < 18
    far = Math.max(far, (v.x - x) * Math.cos(angle))
  })
  run(6, { ...FREE, taken })
  expect(hit).toBe(false)
  expect(far).toBeGreaterThan(30)
})

test('the post is only out by day, and goes home unseen', () => {
  const { post, run } = onTheWay()
  run(1, FREE, 21)
  expect(post.out).toHaveLength(2)
  run(1, FREE, 21, NOWHERE)
  expect(post.out).toHaveLength(0)
  expect(post.view(ALL)).toHaveLength(0)
  run(1, FREE, 8)
  expect(post.out).toHaveLength(0)
  run(1, FREE, 8, NOWHERE)
  expect(post.out).toHaveLength(2)
})

test('the van and the postman never block each other for good', () => {
  // A street of three metres with something on both sides: nobody can go around.
  const { post } = onTheWay(village({}, 1.5)),
    narrow = {
      ...FREE,
      taken: (x: number, y: number) =>
        Math.abs(x - 760) < 520 && Math.abs(y - 480) > 14,
    },
    still = post.deliveries.map(() => 0)
  let longest = 0,
    now = post.deliveries[0].table.period * 1000
  for (let t = 0; t < 900; t += 1 / 20) {
    now += 1 / 20
    const before = post.deliveries.map(({ x, y }) => [x, y])
    post.update(1 / 20, now, 12, ALL, narrow)
    for (const c of post.couriers) c.update(1 / 20, { x: 0, y: 0 } as never)
    post.deliveries.forEach((d, i) => {
      still[i] =
        d.x === before[i][0] && d.y === before[i][1] ? still[i] + 1 / 20 : 0
      longest = Math.max(longest, still[i])
    })
  }
  expect(longest).toBeLessThan(40)
})

test('two players see the same', () => {
  const a = new Post(village()),
    b = new Post(village())
  a.update(0, 12345.6, 12, NOWHERE, FREE)
  b.update(0, 12000, 12, NOWHERE, FREE)
  b.update(0, 12345.6, 12, NOWHERE, FREE)
  expect(a.out.map(({ x, y }) => [x, y])).toEqual(
    b.out.map(({ x, y }) => [x, y]),
  )
})

test('a train closes the crossing before it comes', () => {
  const trains = new Trains({
    world: {
      rails: [
        [
          // Far away, as its train comes at nearly the same time.
          [1000, 900],
          [0, 900],
        ],
        [
          [0, 104],
          [1000, 104],
        ],
      ],
      railBridges: [],
      streets: {},
    } as unknown as World,
  } as GameMap)
  // A train starts to the east on the lower track 15 seconds before, at 21 metres per second.
  const at = (seconds: number) => {
    trains.update(240 * 100 - 15 + seconds, null)
    return trains.closed(500 * M, 104 * M)
  }
  expect(at(5)).toBe(false)
  expect(at(21)).toBe(true)
  expect(at(25)).toBe(true)
  expect(at(50)).toBe(false)
  expect(at(21) && trains.closed(500 * M, 90 * M)).toBe(false)
})
