import { expect, test } from 'vitest'

import { FISH, POND_FISH } from '../gear/catches'
import type { SeasonName } from './art'
import { LURED, Shoals, still, swims } from './fish'
import { GameMap, type World } from './map'

const SIZE = 128
const view = { x: 200, y: 540, w: 500, h: 250 }

/** Always the same sequence of numbers. */
function dice(seed = 7) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

/** Water from y = 76 to 92 metres: a pond, or with a line in its middle a stream. */
function country(half: number, streams: World['streams'] = []) {
  const edges = new Uint8ClampedArray(SIZE * SIZE * 4)
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++)
      edges.set(
        [Math.abs(y + 0.5 - 84) - half, 6, 6, 0].map((d) => 128 + d * 20),
        (y * SIZE + x) * 4,
      )
  return new GameMap(
    {
      width: SIZE,
      height: SIZE,
      lowest: 50,
      start: { x: 5, y: 5 },
      land: ['meadow'],
      buildings: [],
      things: [],
      barriers: [],
      rails: [],
      railBridges: [],
      mainRoads: [],
      throughRoads: [],
      streets: {},
      places: [],
      zebras: [],
      lights: [],
      drains: [],
      goals: [],
      streams,
      pitches: [],
    },
    {
      land: new Uint8ClampedArray(SIZE * SIZE * 4),
      edges,
      walks: new Uint8ClampedArray(SIZE * SIZE).fill(248),
      heights: new Uint8ClampedArray(0),
    },
    'sommer' as SeasonName,
  )
}
const pond = country(6)
const stream = country(2, [
  [
    2,
    [
      [0, 84],
      [128, 84],
    ],
  ],
])

test('fish stay in the water and come up now and then', () => {
  for (const map of [pond, stream]) {
    const shoals = new Shoals(map, dice())
    let surfaced = 0,
      moved = 0
    shoals.update(0, view)
    const { fish } = shoals,
      from = fish.map(({ x, y }) => ({ x, y }))
    expect(fish.length).toBeGreaterThan(5)
    for (let t = 0; t < 60; t += 0.05) {
      shoals.update(0.05, view)
      for (const one of fish) {
        expect(swims(map, one.x, one.y)).toBe(true)
        if (one.up === 1) surfaced++
      }
    }
    fish.forEach((one, i) => {
      if (Math.hypot(one.x - from[i].x, one.y - from[i].y) > 8) moved++
    })
    expect(moved).toBeGreaterThan(fish.length / 2)
    // Most of the time they are deep down.
    expect(surfaced).toBeGreaterThan(0)
    expect(surfaced).toBeLessThan((60 / 0.05) * fish.length * 0.3)
  }
})

test('ponds and streams have kinds of their own', () => {
  expect(still(pond, 400, 84 * 8)).toBe(true)
  expect(still(stream, 400, 84 * 8)).toBe(false)
  for (const [map, kinds] of [
    [pond, POND_FISH],
    [stream, FISH],
  ] as const) {
    const shoals = new Shoals(map, dice())
    shoals.update(0, view)
    for (const { what } of shoals.fish) expect(kinds).toContain(what)
  }
})

test('the nearest fish comes to the float, and is gone when it is caught', () => {
  const shoals = new Shoals(pond, dice())
  shoals.update(0, view)
  const [prey] = shoals.fish,
    at = { x: prey.x + 20, y: 84 * 8 }
  expect(shoals.lure({ x: prey.x, y: prey.y })).toEqual({
    what: prey.what,
    near: true,
  })
  shoals.release()
  shoals.lure(at)
  const before = shoals.fish.length,
    far = () =>
      Math.min(...shoals.fish.map((f) => Math.hypot(f.x - at.x, f.y - at.y)))
  for (let t = 0; t < 3; t += 0.05) shoals.update(0.05, view)
  expect(far()).toBeLessThan(20)
  for (let t = 0; t < 1; t += 0.05) shoals.update(0.05, view, true)
  expect(far()).toBeLessThan(12)
  shoals.release(true)
  expect(shoals.fish).toHaveLength(before - 1)
})

test('where no fish is, one rises from below', () => {
  const shoals = new Shoals(pond, dice())
  const { near, what } = shoals.lure({ x: 400, y: 84 * 8 })
  expect(near).toBe(false)
  expect(POND_FISH).toContain(what)
  expect(shoals.fish[0].seen).toBe(0)
  expect(LURED).toBeGreaterThan(26)
})

test('fish are only kept near the view', () => {
  const shoals = new Shoals(pond, dice())
  shoals.update(0, view)
  shoals.update(0, { ...view, y: -4000 })
  expect(shoals.fish).toHaveLength(0)
})
