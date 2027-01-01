import { expect, test } from 'vitest'

import { rgb } from './art'
import { type Building, GameMap, M, type World } from './map'
import { begin, overview, place, SCALE } from './minimap'
import { PixelCanvas } from './pixels'
import { fits } from './player'
import { landing } from './village'

const SIZE = 32

/** Meadow with a wood in the south, a stream at x = 20 to 24 and a street at y = 8 to 12. */
function village(buildings = [{ x: 4, y: 16, w: 8, h: 6 } as Building]) {
  const metres = (value: (x: number, y: number) => number[]) => {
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
  const land = new Uint8ClampedArray(SIZE * SIZE * 4)
  land.fill(1, land.length / 2)
  const world = {
    width: SIZE,
    height: SIZE,
    land: ['grass', 'forest'],
    buildings,
    things: [],
    barriers: [],
    goals: [],
    rails: [
      [
        [0, 29],
        [40, 29],
      ],
    ],
  } as unknown as World
  return new GameMap(world, {
    land,
    edges: metres((x, y) => [Math.abs(x - 22) - 2, Math.abs(y - 10) - 2, 6, 0]),
    walks: metres(() => [6]),
    heights: new Uint8ClampedArray(0),
  })
}

test('the overview shows everything at its place', () => {
  const { w, h, data } = overview(village()),
    at = (x: number, y: number) => {
      const i = (Math.floor(y / SCALE) * w + Math.floor(x / SCALE)) * 4
      return [...data.slice(i, i + 4)]
    },
    is = (colour: string) => [...rgb(colour), 255]
  expect([w, h]).toEqual([SIZE / SCALE, SIZE / SCALE])
  expect(at(4, 4)).toEqual(is('#55a53a')) // grass
  expect(at(4, 26)).toEqual(is('#357a34')) // wood
  expect(at(22, 4)).toEqual(is('#4fa3d2')) // stream
  expect(at(4, 10)).toEqual(is('#f3ead2')) // street
  expect(at(22, 10)).toEqual(is('#f3ead2')) // the street crosses the stream
  expect(at(8, 18)).toEqual(is('#a8442f')) // house
  expect(at(13, 18)).toEqual(is('#357a34')) // beside it
  expect(at(31, 29)).toEqual(is('#565260')) // railway
})

test('the view keeps the player in the middle but ends with the map', () => {
  expect(begin(300, 100, 700)).toBe(250)
  expect(begin(10, 100, 700)).toBe(0)
  expect(begin(690, 100, 700)).toBe(600)
})

test('others show only in the view, the goal also at its edge', () => {
  const view = { left: 100, top: 50, w: 90, h: 70 },
    at = (kind: 'guest' | 'friend' | 'goal', u: number, v: number) =>
      place({ kind, x: u * SCALE * M, y: v * SCALE * M }, view)
  expect(at('guest', 120, 80)).toEqual({ x: 20, y: 30 })
  expect(at('guest', 99, 80)).toBeNull()
  expect(at('friend', 99, 80)).toBeNull()
  expect(at('guest', 120, 120)).toBeNull()
  expect(at('goal', 120, 80)).toEqual({ x: 20, y: 30 })
  expect(at('goal', 900, 80)).toEqual({ x: 83, y: 30 })
  expect(at('goal', 120, 0)).toEqual({ x: 20, y: 11 })
  // Not behind the button in the corner.
  expect(
    place({ kind: 'goal', x: 900 * SCALE * M, y: 0 }, { ...view, corner: 28 }),
  ).toEqual({ x: 83, y: 38 })
})

test('teleporting ends at the nearest free place', () => {
  const map = village(),
    at = (x: number, y: number) => landing(map, { x: x * M, y: y * M })
  expect(at(5, 5)).toEqual({ x: 5 * M, y: 5 * M })
  // In the house, close to its left wall.
  const beside = at(5, 19)!
  expect(fits(map, beside.x, beside.y)).toBe(true)
  expect(beside.x).toBeLessThan(4 * M)
  expect(Math.hypot(beside.x - 5 * M, beside.y - 19 * M)).toBeLessThan(3 * M)
  // In the stream.
  const bank = at(22, 25)!
  expect(fits(map, bank.x, bank.y)).toBe(true)
  // Far away from the map.
  expect(at(500, 500)).toBeNull()
})

test('slopes are bright towards the north-west and dark on the other side', () => {
  const map = village(),
    side = SIZE / 4 + 1,
    hill = new Uint8ClampedArray(side * side * 4)
  // A ridge from north to south through the middle
  for (let i = 0; i < side * side; i++)
    hill[i * 4] = 10 - 2 * Math.abs((i % side) - (side - 1) / 2)
  Object.assign(map.world, { lowest: 50 })
  Object.assign((map as unknown as { images: object }).images, {
    heights: hill,
  })

  expect(map.relief(8 * M, 16 * M)).toBeGreaterThan(1)
  expect(map.relief(24 * M, 16 * M)).toBeLessThan(1)
  expect(map.relief(16 * M, 16 * M)).toBeCloseTo(1)
})

test('an even slope has no lines across it', () => {
  const map = village([]),
    side = SIZE / 4 + 1,
    hill = new Uint8ClampedArray(side * side * 4)
  // Two metres up every four metres towards the south
  for (let i = 0; i < side * side; i++) hill[i * 4] = 2 * Math.floor(i / side)
  Object.assign(map.world, {
    land: ['wheat', 'wheat'],
    lowest: 50,
    mainRoads: [],
    throughRoads: [],
    streams: [],
    lights: [],
    zebras: [],
    manholes: [],
    pitches: [],
    bays: [],
    marks: [],
    drains: [],
  })
  Object.assign((map as unknown as { images: object }).images, {
    heights: hill,
  })

  // The ground between the street and the railway, in strips of one metre
  const span = 16 * M,
    { data, width } = map.ground(0, 16 * M, span) as unknown as PixelCanvas,
    strip = (width / span) * M,
    light: number[] = []
  for (let y = 2; y < 9; y++) {
    let sum = 0
    for (let j = y * strip; j < (y + 1) * strip; j++)
      for (let i = 2 * strip; i < 14 * strip; i++)
        sum += data[(j * width + i) * 4]
    light.push(sum / (12 * strip * strip))
  }
  expect(Math.max(...light) - Math.min(...light)).toBeLessThan(12)
})
