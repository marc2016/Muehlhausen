import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import { Life } from '../map/life'
import { type GameMap, M, type World } from '../map/map'
import type { TextureStore } from '../map/textures'
import { Buses } from './buses'
import { distance, place } from './drive'
import { Fleet } from './fleet'
import { calls, route, stopsOf } from './line'
import { Traffic } from './traffic'

const SIZE = 200
const RING: [number, number][] = [
  [50, 50],
  [100, 50],
  [150, 50],
  [150, 100],
  [150, 150],
  [100, 150],
  [50, 150],
  [50, 100],
  [50, 50],
]
const LINE: [number, number][] = [
  [100, 50],
  [150, 100],
  [100, 150],
  [50, 100],
]

const RINGS = {
  name: '7',
  buses: 2,
  ways: [LINE, [...LINE].reverse()],
  towards: [{ stop: 'Nord', words: 'nach Norden' }],
}

/** Always the same numbers, but not all alike. */
function lots() {
  let seed = 7
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

/** A ring of streets with a stop outside in the north and one inside in the south. */
function village() {
  const chance = lots(),
    middle = SIZE / 2,
    world = {
      width: SIZE,
      height: SIZE,
      streets: { Ring: [RING] },
      buildings: [],
      things: [
        ['bus_stop', 110, 45.2, 'Nord'],
        ['bus_stop', 90, 145.2, 'Süd'],
      ],
      lights: [],
      barriers: [],
      zebras: [],
      animals: [],
      streams: [],
    } as unknown as World,
    map = {
      season: 'sommer',
      left: 0,
      right: SIZE,
      W: SIZE,
      H: SIZE,
      world,
      furnished: () => false,
      blocked: () => false,
      swimmable: () => false,
      ice: () => false,
      deep: () => false,
      walk: () => 1,
      cover: () => 'yard',
      homely: () => true,
      water: () => 99,
      edge: (channel: number, x: number, y: number) =>
        channel !== 1
          ? 99
          : (Math.abs(
              Math.max(Math.abs(x / M - middle), Math.abs(y / M - middle)) - 50,
            ) -
              4) *
            M,
    } as unknown as GameMap,
    fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    life = new Life(map, fleet, chance),
    traffic = new Traffic(
      map,
      fleet,
      life.net,
      (...who) => life.alight(...who),
      chance,
    ),
    buses = new Buses(map, fleet, traffic, life, chance, [RINGS]),
    view = { x: 0, y: 0, w: SIZE * M, h: SIZE * M },
    man = { x: 0, y: 0, side: 0 as const, step: 0 },
    run = (seconds: number, each: () => boolean | void = () => {}) => {
      for (let t = 0; t < seconds; t += 1 / 30) {
        buses.update(1 / 30, view)
        life.visitors = buses.waiting
        traffic.update(1 / 30, null, [], view, 2)
        life.update(1 / 30, man, view)
        if (each()) return true
      }
      return false
    }
  return { map, fleet, life, traffic, buses, view, run }
}

const at = (buses: Buses, name: string) =>
  buses.shelters.find(({ stop }) => stop.name === name)!

test('a line is a closed way without turning round, with the stops on its right', () => {
  const { map, traffic } = village(),
    { roads } = traffic,
    there = route(roads, LINE),
    back = route(roads, [...LINE].reverse()),
    names = (way: typeof there) =>
      calls(roads, way, stopsOf(map)).map(({ stop }) => stop.name)
  for (const way of [there, back]) {
    expect(way).toHaveLength(8)
    way.forEach((c, i) => {
      expect(c.next).toContain(way[(i + 1) % 8])
      expect(way[(i + 2) % 8]).not.toBe(c)
    })
  }
  // Clockwise the right-hand side is inside, the other way outside.
  expect(names(there)).toEqual(['Süd'])
  expect(names(back)).toEqual(['Nord'])
})

test('a bus stops with its door at the stop and takes people along', () => {
  const { buses, fleet, run } = village(),
    nord = at(buses, 'Nord')
  run(0.1)
  expect(nord.waiting.length).toBeGreaterThan(0)
  const before = nord.waiting.length
  let bus: (typeof fleet.buses)[number] | undefined
  expect(
    run(90, () => {
      bus = fleet.buses.find(
        (b) =>
          b.speed === 0 && distance(b, b.size, nord.stop.x, nord.stop.y) < 40,
      )
      return !!bus && nord.waiting.length < before
    }),
  ).toBe(true)
  expect(buses.riders(bus!)).toBeGreaterThan(0)
  // Then it drives on.
  expect(run(25, () => bus!.speed > 40)).toBe(true)
  // Later they walk away as passers-by.
  let riders = buses.riders(bus!)
  expect(
    run(400, () => {
      const less = buses.riders(bus!) < riders
      riders = buses.riders(bus!)
      return less
    }),
  ).toBe(true)
})

test('people get on when the player drives a bus to a stop', () => {
  const { buses, fleet, run } = village(),
    nord = at(buses, 'Nord'),
    [bus] = fleet.buses
  run(0.1)
  const waiting = nord.waiting.length,
    before = buses.riders(bus)
  // Heading west on the northern street, with the stop on the right.
  fleet.enter(bus)
  Object.assign(bus, { x: 114 * M, y: 47.8 * M, angle: Math.PI, speed: 0 })
  run(1.2)
  const first = nord.waiting.at(-1)!
  expect(buses.view()).toHaveLength(1)
  // Whoever is still on the way goes back when the bus leaves too early.
  bus.speed = 60
  run(4)
  expect(first.gone).toBe(false)
  expect(nord.waiting).toContain(first)
  bus.speed = 0
  run(12)
  expect(buses.riders(bus)).toBeGreaterThanOrEqual(before + waiting)
})

test('nobody gets on at the wrong side of the street', () => {
  const { buses, fleet, run } = village(),
    [bus] = fleet.buses
  run(0.1)
  fleet.enter(bus)
  Object.assign(bus, { x: 110 * M, y: 47.8 * M, angle: 0, speed: 0 })
  run(8)
  expect(buses.riders(bus)).toBe(0)
})

test('a bus that was left alone is back on its line after a while', () => {
  const { buses, fleet, view, run } = village(),
    [bus] = fleet.buses
  fleet.enter(bus)
  Object.assign(bus, { x: 10 * M, y: 10 * M, speed: 0 })
  run(5)
  fleet.driven = null
  run(60)
  // As long as somebody is near it stays.
  expect(fleet.hired.has(bus)).toBe(false)
  Object.assign(view, { x: 190 * M, y: 190 * M, w: 1, h: 1 })
  run(200)
  expect(fleet.hired.has(bus)).toBe(true)
  expect(buses.out).toContain(bus)
})

test.each([
  [0.6, 18],
  [-0.6, -18],
])('a bus askew by %d gets away from a bicycle at its tail', (turn, off) => {
  const { fleet, run } = village(),
    bike = fleet.vehicles.find((v) => v.kind === 'bicycle')!
  let bus: (typeof fleet.buses)[number] | undefined
  // On its way along the northern street, far from the stop.
  run(200, () => {
    bus = fleet.buses.find(
      (b) => b.speed > 60 && b.x > 60 * M && b.x < 95 * M && b.y < 60 * M,
    )
    return !!bus
  })
  // Something has shoved it aside.
  bus!.angle += turn
  bus!.speed = 0
  const [x, y] = place(bus!, -bus!.size.length / 2 + 15, off)
  Object.assign(bike, { x, y, angle: bus!.angle, speed: 0 })
  const from = { x: bus!.x, y: bus!.y }
  run(30)
  expect(Math.hypot(bus!.x - from.x, bus!.y - from.y)).toBeGreaterThan(10 * M)
})

test('it tells when the next bus comes to the nearest stop', () => {
  const { buses, fleet, run } = village(),
    at = { x: 112 * M, y: 40 * M }
  run(0.1)
  const { stop, seconds, name } = buses.next(at)!
  expect(stop.name).toBe('Nord')
  expect(name).toBe('Linie 7 nach Norden')
  let took = 0
  const here = () =>
    fleet.buses.some(
      (b) => b.speed === 0 && Math.hypot(b.x - stop.x, b.y - stop.y) < 12 * M,
    )
  for (; took < 200 && !here(); took++) run(1)
  expect(Math.abs(seconds! - took)).toBeLessThan(25)
  // Without a driver none comes.
  for (const bus of fleet.buses) fleet.hired.delete(bus)
  run(0.1)
  expect(buses.next(at)!.seconds).toBeNull()
})

test('the timetable tells when a bus is at each stop, and where the buses are', () => {
  const { buses, run } = village(),
    lines = buses.lines()
  expect(lines).toHaveLength(2)
  let stood = 0
  run(60, () => {
    for (const line of lines) {
      const { seconds, here, on } = line.now()
      expect(seconds).toHaveLength(line.stops.length)
      expect(on.length).toBeGreaterThan(0)
      for (const { part } of on) {
        expect(part).toBeGreaterThanOrEqual(0)
        expect(part).toBeLessThanOrEqual(1)
      }
      here.forEach((stands, i) => {
        if (!stands) return
        stood++
        expect(seconds[i]).toBeLessThan(3)
      })
    }
  })
  expect(stood).toBeGreaterThan(0)
})

test('the plan of a stop tells what comes to its side, as the buses do', () => {
  const { buses, run } = village(),
    { stop } = at(buses, 'Nord')
  expect(buses.stopAt({ x: stop.x + M, y: stop.y }, 2 * M)).toBe(stop)
  expect(buses.stopAt({ x: stop.x + 3 * M, y: stop.y }, 2 * M)).toBeUndefined()
  const read = () => buses.servedAt(stop),
    [only, ...others] = read()
  // Only one direction drives on the side of the sign.
  expect(others).toEqual([])
  expect(only).toMatchObject({ name: '7', number: 0 })
  expect(only.seconds).toHaveLength(2)
  expect(only.seconds).toEqual([...only.seconds].sort((a, b) => a - b))
  expect(only.seconds[0]).toBeCloseTo(buses.next(stop)!.seconds!)
  expect(only.after.every(({ name }) => name !== 'Nord')).toBe(true)
  // The time gets shorter until one stands here.
  expect(run(200, () => read()[0].here)).toBe(true)
  expect(read()[0].seconds[0]).toBe(0)
})
