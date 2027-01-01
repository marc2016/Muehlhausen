import { expect, test } from 'vitest'

import type { SeasonName } from './art'
import { plantsOn } from './flora'
import { clinkerAt, type Island, onIsland } from './islands'
import { GameMap, M, type World } from './map'
import { groundOf } from './slabsview'

const SIZE = 64
const ISLAND: Island = { box: [10, 10, 20, 30], passage: [18, 21] }

/** Streets with an island from x = 12 to 18 between them, paved all over. */
function junction(season: SeasonName, things: World['things'] = []) {
  const street = (x: number) => Math.max(-6, Math.min(6, 3 - Math.abs(x - 15))),
    picture = (value: (x: number) => number[]) =>
      Uint8ClampedArray.from(
        Array.from({ length: SIZE * SIZE }, (_, i) =>
          value((i % SIZE) + 0.5),
        ).flat(),
      )
  return new GameMap(
    {
      width: SIZE,
      height: SIZE,
      lowest: 50,
      start: { x: 5, y: 5 },
      land: ['grass'],
      buildings: [],
      things,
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
      streams: [],
      pitches: [],
      islands: [ISLAND],
    } as unknown as World,
    {
      land: picture(() => [0]),
      edges: picture((x) => [255, 128 + street(x) * 20, 255, 255]),
      walks: picture((x) => [128 - street(x) * 20]),
      heights: new Uint8ClampedArray((SIZE / 4 + 1) ** 2 * 4),
    },
    season,
    false,
  )
}
const grown = (map: GameMap) =>
  [0, 1].flatMap((u) => [0, 1].flatMap((v) => plantsOn(map, u, v)))
const onIt = ({ x, y }: { x: number; y: number }) =>
  x > 10 * M && x < 20 * M && y > 10 * M && y < 30 * M

test('beds lie on both sides of the passage, within the kerb', () => {
  const at = (x: number, y: number, street = 9) =>
    onIsland(ISLAND, x * M, y * M, street)
  expect(at(15, 12)).toBe('bed')
  expect(at(15, 25)).toBe('bed')
  expect(at(15, 19.5)).toBe('passage')
  expect(at(15, 18.1)).toBe('edging')
  expect(at(15, 12, 1)).toBeNull()
  expect(at(25, 12)).toBeNull()
})

test('plants grow in the beds all year, but not on the kerb or the passage', () => {
  for (const season of [
    'fruehling',
    'sommer',
    'herbst',
    'winter',
    'kahl',
  ] as const) {
    const map = junction(season),
      plants = grown(map).filter(onIt)
    expect(plants.length).toBeGreaterThan(30)
    for (const { x, y } of plants) {
      expect(map.paved(x, y)).toBeGreaterThanOrEqual(5)
      expect(onIsland(ISLAND, x, y, map.paved(x, y))).toBe('bed')
    }
  }
})

test('the box balls keep their place in every season', () => {
  const balls = (season: SeasonName) =>
    grown(junction(season)).filter((p) => onIt(p) && p.name === 'boxball')
  expect(balls('sommer').length).toBeGreaterThan(0)
  expect(balls('winter')).toEqual(balls('sommer'))
})

test('nobody shovels snow in the beds', () => {
  const kinds = groundOf(junction('winter'), 0, 0)
  expect(kinds[12 * M * 128 + 15 * M]).toBe(0)
  expect(kinds[5 * M * 128 + 15 * M]).not.toBe(0)
})

test('the clinker has joints and several tones', () => {
  const tones = new Set<number>()
  for (let Y = 0; Y < 64; Y++)
    for (let X = 0; X < 64; X++) tones.add(clinkerAt(X, Y))
  expect([...tones].sort()).toEqual([0, 1, 2, 3])
})
