import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { type GameMap, M, type World } from '../map/map'
import { distance } from './drive'
import { DRIVERS, Highway, PERIOD, type Runner } from './highway'
import { cellsOf } from './model'

const world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World
const nobody = { x: -1e6, y: -1e6 }
const everywhere = { x: -1e6, y: -1e6, w: 2e6, h: 2e6 }
/** The round begins anywhere, as real time does. */
const START = 1_800_000_000
const highway = () => {
  const map = { world } as GameMap
  return { map, way: new Highway(map) }
}
const all = (way: Highway) => [...way.near(everywhere, 0)]
/** Those who are at a rest area or on the way there, by what they are called. */
const rest = world.highway!.rests.map(({ stops }) => {
  const [x, y] = stops[2][0].at(-1)!
  return { x: x * M, y: y * M }
})

test('many vehicles drive on both carriageways, each in its direction', () => {
  const { way } = highway()
  way.update(START, 0.1, nobody)
  const lanes = [...way.lanes()],
    west = lanes.filter(({ side }) => side === 0),
    east = lanes.filter(({ side }) => side === 1)
  expect(west.length).toBeGreaterThan(40)
  expect(east.length).toBeGreaterThan(40)
  for (const { angle } of west) expect(Math.cos(angle)).toBeLessThan(-0.8)
  for (const { angle } of east) expect(Math.cos(angle)).toBeGreaterThan(0.8)
  // They drive on the right: those to the west north of the others.
  const mean = (of: Runner[]) => of.reduce((a, { y }) => a + y, 0) / of.length
  expect(mean(west)).toBeLessThan(mean(east))
})

test('at night there are fewer', () => {
  const map = { world } as GameMap,
    day = new Highway(map),
    night = new Highway(map, () => 0.35)
  expect([...night.lanes(START)].length).toBeLessThan(
    [...day.lanes(START)].length * 0.6,
  )
})

test('all players see the same at the same time', () => {
  const a = highway().way,
    b = highway().way
  for (let t = 0; t < 30; t += 0.5) a.update(START + t, 0.5, nobody)
  b.update(START + 29.5, 0.5, nobody)
  const where = (way: Highway) =>
    all(way).map(({ x, y, driver, colour }) => [x, y, driver.name, colour])
  expect(where(a)).toEqual(where(b))
})

test('nobody drives through another one or jumps', () => {
  const { way } = highway(),
    last = new Map<object, Runner>()
  for (let t = 0; t < PERIOD * 2; t += 0.5) {
    way.update(START + t, 0.5, nobody)
    const now = all(way).sort((a, b) => a.x - b.x)
    for (const [i, one] of now.entries()) {
      const before = last.get(one.id),
        far = before && Math.hypot(one.x - before.x, one.y - before.y)
      // Who left the map comes again at its other end.
      if (far !== undefined && far < 5000) expect(far).toBeLessThan(150)
      for (let k = i + 1; k < now.length && now[k].x - one.x < 130; k++) {
        const other = now[k]
        if (Math.abs(other.y - one.y) > 130) continue
        for (const [a, b] of [
          [one, other],
          [other, one],
        ])
          // prettier-ignore
          for (const end of [-0.5, 0, 0.5]) {
            const by = a.driver.size.length * end
            expect(
              distance(
                b,
                b.driver.size,
                a.x + Math.cos(a.angle) * by,
                a.y + Math.sin(a.angle) * by,
              ),
              `${a.driver.name} and ${b.driver.name} at ${a.x / M}, ${a.y / M}`,
            ).toBeGreaterThan(0)
          }
      }
    }
    last.clear()
    for (const one of now) last.set(one.id, one)
  }
})

test('some leave for each rest area, stand there and drive on', () => {
  const { way } = highway(),
    came = [new Set<object>(), new Set<object>()],
    went = [new Set<object>(), new Set<object>()]
  let most = 0
  for (let t = 0; t < PERIOD * 4; t += 0.5) {
    way.update(START + t, 0.5, nobody)
    let now = 0
    for (const one of all(way)) {
      const side = rest.findIndex(
        (r) => Math.abs(one.x - r.x) < 900 && Math.abs(one.y - r.y) < 160,
      )
      // The ones who live there have no speed at any time and never come.
      if (side < 0) continue
      if (one.speed === 0) {
        came[side].add(one.id)
        now++
      } else if (came[side].has(one.id)) went[side].add(one.id)
    }
    most = Math.max(most, now)
  }
  for (const side of [0, 1]) expect(went[side].size).toBeGreaterThan(4)
  const parked = world.highway!.rests.flatMap((r) => r.parked).length
  expect(most).toBeGreaterThanOrEqual(parked + 3)
})

test('who parks is in the way, and who drives there stops for the player', () => {
  const { way, map } = highway(),
    step = 0.05
  for (const [name, x, y] of world.highway!.rests[0].parked) {
    expect(map.guests!(x * M, y * M), name).toBe(true)
  }
  // Somebody comes around the corner of a rest area.
  let t = 0,
    guest: Runner | undefined
  const known = new Map<object, number>()
  for (; t < PERIOD * 2 && !guest; t += step) {
    way.update(START + t, step, rest[0])
    guest = all(way).find(
      (o) =>
        o.speed > 20 &&
        o.speed < 70 &&
        Math.abs(o.x - rest[0].x) < 500 &&
        Math.abs(o.y - rest[0].y) < 250 &&
        (known.get(o.id) ?? 0) < o.speed,
    )
  }
  expect(guest).toBeDefined()
  const { id, angle, x, y } = guest!,
    ahead = guest!.driver.size.length / 2 + 60,
    man = { x: x + Math.cos(angle) * ahead, y: y + Math.sin(angle) * ahead },
    now = () => all(way).find((o) => o.id === id)!
  for (let k = 0; k < 120; k++, t += step) {
    way.update(START + t, step, man)
    const o = now()
    expect(distance(o, o.driver.size, man.x, man.y)).toBeGreaterThan(0)
  }
  const stopped = now()
  for (let k = 0; k < 100; k++, t += step) way.update(START + t, step, man)
  expect(Math.hypot(now().x - stopped.x, now().y - stopped.y)).toBeLessThan(2)
  // And goes on when the way is free.
  for (let k = 0; k < 160; k++, t += step)
    way.update(START + t, step, { x: man.x, y: man.y + 800 })
  expect(Math.hypot(now().x - stopped.x, now().y - stopped.y)).toBeGreaterThan(
    20,
  )
})

test('far away from the motorway nobody is asked about', () => {
  const { way, map } = highway()
  way.update(START, 0.1, nobody)
  expect([...way.near({ x: 5000, y: 5000, w: 800, h: 600 }, 700)]).toEqual([])
  expect(map.guests!(5000, 5000)).toBe(false)
})

test('a semi-trailer stands on its tractor unit as one model', () => {
  for (const name of ['semi', 'boxes', 'tanker', 'logs'] as const) {
    const { model, size } = DRIVERS[name],
      { cells } = cellsOf(model)
    expect(cells.some((c) => c > 0)).toBe(true)
    expect(size.length).toBeGreaterThan(120)
  }
})
