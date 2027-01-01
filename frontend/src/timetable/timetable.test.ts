import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { type GameMap, M, type World } from '../map/map'
import { PERIOD, STAND, Trains } from '../map/trains'
import type { Line, Spot } from './lines'
import { byName, exact, roughly, wayOf } from './panel'
import { partOf, plain, planOf, shifted, WIDE } from './plan'

const world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World
let time = PERIOD * 100
const trains = new Trains({ world } as GameMap),
  lines = trains.lines(() => time)

test('every station of the villages can be reached, and the times are those of its board', () => {
  const names = new Set(lines.flatMap(({ stops }) => stops.map((s) => s.name)))
  expect([...names].sort()).toEqual(
    world.places
      .flatMap(({ name }) =>
        // No train stops in Unna yet.
        name.startsWith('Bahnhof ') && name !== 'Bahnhof Unna'
          ? [name.slice('Bahnhof '.length)]
          : [],
      )
      .sort(),
  )
  for (let s = 0; s < PERIOD; s += 7) {
    time = PERIOD * 100 + s
    trains.update(time, null)
    for (const name of names)
      expect(
        lines
          .flatMap((line) => {
            const { seconds } = line.now()
            return line.stops.flatMap((stop, i) =>
              stop.name === name ? [seconds[i]!] : [],
            )
          })
          .sort((a, b) => a - b),
      ).toEqual(trains.departures(name).map(({ seconds }) => seconds))
  }
})

test('a train in the plan is where the train on the map is', () => {
  for (let s = 0; s < PERIOD; s += 3) {
    time = PERIOD * 100 + s
    trains.update(time, null)
    const rides = trains.running.filter(({ track }) => track.round)
    lines.forEach((line, n) => {
      const { on, here, seconds } = line.now(),
        [{ leg, part }] = on,
        { track, head, train } = rides[n],
        [x, y] = track.point(head - train.long / 2),
        at = partOf(line.legs[leg], part)
      expect(Math.hypot(at.x - x, at.y - y)).toBeLessThan(6 * M)
      here.forEach((stands, i) => {
        if (stands) expect(seconds[i]).toBeLessThanOrEqual(STAND)
      })
    })
  }
})

test('the plan keeps the lines apart, connected and on the paper', () => {
  const { high, stops, ways } = planOf(lines)
  expect(stops).toHaveLength(3)
  for (const legs of ways)
    legs.forEach((leg, i) => {
      expect(leg.at(-1)).toEqual(legs[(i + 1) % legs.length][0])
      for (const { x, y } of leg) {
        expect(x).toBeGreaterThan(0)
        expect(x).toBeLessThan(WIDE)
        expect(y).toBeGreaterThan(0)
        expect(y).toBeLessThan(high)
      }
    })
  const starts = ways.map(
    (legs, n) => legs[lines[n].stops.findIndex((s) => s.name === 'Mühlhausen')],
  )
  for (let a = 0; a < starts.length; a++)
    for (let b = 0; b < a; b++) {
      const [p, q] = [starts[a][0], starts[b][0]]
      expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(3)
    }
  expect(planOf([]).stops).toEqual([])
})

test('small bends are straightened, and a way is moved to its right', () => {
  const at = (...all: [number, number][]): Spot[] =>
    all.map(([x, y]) => ({ x, y }))
  expect(plain(at([0, 0], [5, 1], [10, 0], [10, 10]), 2)).toEqual(
    at([0, 0], [10, 0], [10, 10]),
  )
  // With y downwards this goes round like the hands of a clock, so right is inside.
  expect(shifted(at([0, 0], [10, 0], [10, 10], [0, 10]), 1)).toEqual(
    at([1, 1], [9, 1], [9, 9], [1, 9]),
  )
})

test('trains are told exactly, buses roughly', () => {
  expect([exact(59.2), exact(61), exact(3.1)]).toEqual(['1:00', '1:01', '0:04'])
  expect([roughly(20), roughly(70), roughly(170)]).toEqual([
    'gleich',
    '1 min',
    '3 min',
  ])
})

test('both directions of a bus line belong together and tell where they go', () => {
  const line = (name: string, stops: string[], towards?: string) =>
      ({
        name,
        towards,
        stops: stops.map((stop) => ({ name: stop, x: 0, y: 0 })),
      }) as Line,
    there = line('1', ['A', 'B', 'C']),
    back = line('1', ['A', 'C', 'B']),
    far = line('2', ['A'], 'Uelzen')
  expect(byName([there, back, far])).toEqual([
    ['1', [there, back]],
    ['2', [far]],
  ])
  expect([there, back].map((one) => wayOf(one, [there, back]))).toEqual([
    'über B',
    'über C',
  ])
  expect(wayOf(far, [far])).toBe('nach Uelzen')
  expect(wayOf(there, [there])).toBe('Rundfahrt')
})
