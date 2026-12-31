import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import type { Drive } from '../vehicles/drive'
import { FREIGHT, PASSENGER } from '../vehicles/train'
import { type GameMap, M, type World } from './map'
import { PERIOD, Track, Trains } from './trains'

const real = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World

/** Two straight tracks to the west and the east, crossed by one street. */
const world = {
  rails: [
    [
      [1000, 100],
      [0, 100],
    ],
    [
      [0, 104],
      [1000, 104],
    ],
  ],
  railBridges: [[700, 715]],
  streets: {
    Hellweg: [
      [
        [400, 80],
        [400, 120],
      ],
    ],
    Unten: [
      [
        [707, 80],
        [707, 120],
      ],
    ],
  },
} as unknown as World
const trains = (of = world) => new Trains({ world: of } as GameMap),
  nobody = { x: -9999, y: -9999 },
  always = () => true
/** The first train to the east, when its front is so many metres along. */
const START = PERIOD * 100,
  east = (metres: number) => START + (metres * M) / 240

test('four trains per round, each on the right-hand track', () => {
  const t = trains(real),
    trackOf = real.rails.map((line) => new Track(line)),
    seen = new Set<string>()
  for (let s = 0; s < PERIOD; s++) {
    t.update(START + s, nobody)
    for (const { key, track, train } of t.running) {
      seen.add(key.split(',')[0])
      // On right-hand traffic the other track is to the left.
      const other = trackOf.find((o) => o.long !== track.long)!
      expect(track.locate(...other.point(other.long / 2)).across).toBeLessThan(
        0,
      )
      expect([PASSENGER, FREIGHT]).toContain(train.wagons)
    }
  }
  expect(seen.size).toBe(4)
})

test('all players see a train at the same place', () => {
  const early = trains(),
    late = trains()
  for (let s = 0; s < 20; s++) early.update(START + s, nobody)
  late.update(START + 19, nobody)
  expect(late.running.map((r) => r.head)).toEqual(
    early.running.map((r) => r.head),
  )
})

test('the player gets off the track to the nearer side', () => {
  const t = trains(),
    man = { x: 300 * M, y: 104 * M + 3 }
  t.update(east(200), man)
  expect(t.aside([man], 1 / 60, always)).toBeNull()
  for (let m = 290; m < 340; m += 0.5) {
    t.update(east(m), man)
    const way = t.aside([man], 0.5 / 30, always)
    if (way) {
      man.x += way[0]
      man.y += way[1]
    }
  }
  expect(man.y - 104 * M).toBeCloseTo(19)
  expect(man.x).toBeCloseTo(300 * M)
})

test('a blocked side sends the player to the other one', () => {
  const t = trains(),
    man = { x: 300 * M, y: 104 * M + 3 }
  t.update(east(301), man)
  const way = t.aside([man], 1, (_, dy) => dy < 0)!
  expect(way[1]).toBeCloseTo(-22)
  expect(t.aside([man], 1, () => false)).toBeNull()
})

test('a car and what it pulls leave the track together', () => {
  const t = trains(),
    size = { length: 40, width: 18 } as Drive,
    car = { x: 300 * M, y: 104 * M, angle: Math.PI / 2, size },
    trailer = { ...car, y: car.y - 45 }
  t.update(east(301), nobody)
  const [, dy] = t.aside([car, trailer], 1, always)!
  // North is the shorter way: only the front of the car is over the track.
  expect(dy).toBeCloseTo(-33)
})

test('nobody below the bridge is moved', () => {
  const t = trains()
  t.update(east(710), nobody)
  expect(t.aside([{ x: 707 * M, y: 104 * M }], 1, always)).toBeNull()
})

test('whistles before the crossing and for the player, once each', () => {
  const t = trains(),
    count = (man: { x: number; y: number }) => {
      let n = 0
      for (let m = 100; m < 900; m += 2) {
        t.update(east(m), man)
        n += t.whistles.length
      }
      return n
    }
  expect(count(nobody)).toBe(1)
  expect(count({ x: 600 * M, y: 104 * M })).toBe(2)
})

test('is near only while it passes', () => {
  const t = trains(),
    man = { x: 300 * M, y: 110 * M }
  t.update(east(100), man)
  expect(t.near(man)!.far).toBeCloseTo(Math.hypot(200, 6) * M)
  t.update(east(320), man)
  expect(t.near(man)!.far).toBeCloseTo(6 * M)
})

test('has its headlights in front', () => {
  const t = trains()
  t.update(east(300), nobody)
  const [front] = t.lamps().filter((l) => l.angle !== undefined)
  expect(front.x / M).toBeCloseTo(299.5)
  expect(front.angle).toBeCloseTo(0)
})
