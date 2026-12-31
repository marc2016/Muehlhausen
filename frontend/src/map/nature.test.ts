import { expect, test } from 'vitest'

import type { SeasonName } from './art'
import { plantsOn, treeAt } from './flora'
import { Insects } from './insects'
import { type Building, GameMap, M, type World } from './map'
import { inBloom, WOODY } from './plants'
import { Bird, birdAt, Duck, Hare, Squirrel, wildlife } from './wildlife'

const SIZE = 128
const SEASONS: SeasonName[] = ['fruehling', 'sommer', 'herbst', 'winter']

/** A stream from y = 80 to 88 and a street from y = 16 to 24 through one kind of land. */
function country(
  land = 'meadow',
  season: SeasonName = 'sommer',
  changes: Partial<World> = {},
) {
  const picture = (value: (y: number) => number[]) => {
    const data = new Uint8ClampedArray(SIZE * SIZE * 4)
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++)
        data.set(
          value(y + 0.5).map((d) => 128 + d * 20),
          (y * SIZE + x) * 4,
        )
    return data
  }
  return new GameMap(
    {
      width: SIZE,
      height: SIZE,
      lowest: 50,
      start: { x: 5, y: 5 },
      land: [land],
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
      streams: [],
      pitches: [],
      ...changes,
    },
    {
      land: new Uint8ClampedArray(SIZE * SIZE * 16),
      edges: picture((y) => [Math.abs(y - 84) - 4, Math.abs(y - 20) - 4, 6, 0]),
      walks: picture(() => [6]),
      heights: new Uint8ClampedArray((SIZE / 4 + 1) ** 2 * 4),
    },
    season,
  )
}
const plants = (map: GameMap) =>
  Array.from({ length: 64 }, (_, i) => plantsOn(map, i % 8, i >> 3)).flat()

const house: Building = {
  x: 60,
  y: 40,
  w: 10,
  h: 8,
  form: 'haus',
  wall: 'rot',
  roof: 'rot',
  shape: 'gabled',
  ridge: 'side',
  floors: 1,
}

test('plants grow beside streets and water, never on them, and in the same places', () => {
  const map = country(),
    list = plants(map)

  expect(list.length).toBeGreaterThan(500)
  expect(plants(country())).toEqual(list)
  for (const { x, y } of list) {
    expect(map.edge(0, x, y)).toBeGreaterThan(-4)
    expect(map.edge(1, x, y)).toBeGreaterThan(0)
    expect(map.blocked(x, y)).toBe(false)
  }
})

test.each(['wheat', 'yard', 'pitch', 'sand', 'gravel'])(
  'nothing grows wild on %s',
  (land) => {
    expect(plants(country(land))).toHaveLength(0)
  },
)

test('flowers follow the season, shrubs stay where they are', () => {
  const [spring, summer, autumn, winter] = SEASONS.map((s) =>
      plants(country('meadow', s)),
    ),
    names = (list: typeof spring) => new Set(list.map((p) => p.name)),
    shrubs = (list: typeof spring) => list.filter((p) => WOODY.has(p.name))

  expect(names(spring)).toContain('dandelion')
  expect(names(summer)).toContain('knapweed')
  expect(names(autumn)).toContain('aster')
  expect(winter.some((p) => inBloom(p.name, 'winter'))).toBe(false)
  expect(shrubs(summer).length).toBeGreaterThan(0)
  for (const other of [spring, autumn, winter])
    expect(shrubs(other)).toEqual(shrubs(summer))
})

test('plants suit their surroundings', () => {
  const wood = new Set(plants(country('forest')).map((p) => p.name))
  expect(wood).toContain('fern')
  expect(wood).not.toContain('poppy')

  const map = country('grass', 'sommer', { buildings: [house] }),
    lawn = plants(map).filter(
      (p) => p.y > 50 * M && p.y < 58 * M && map.homely(p.x / M, p.y / M),
    )
  expect(lawn.length).toBeGreaterThan(0)
  for (const { name } of lawn)
    expect(['daisy', 'clover', 'grass']).toContain(name)
})

test('trees suit their surroundings', () => {
  const kinds = (map: GameMap, y: number) =>
    new Set(Array.from({ length: 60 }, (_, i) => treeAt(map, i * 2, y)))
  const map = country('meadow', 'sommer', { buildings: [house] })

  expect(kinds(map, 77)).toContain('alder')
  expect(kinds(map, 77)).not.toContain('oak')
  expect(kinds(country('forest'), 50)).toContain('beech')
  expect(kinds(map, 60)).toContain('oak')
  expect(['fruit', 'birch', 'maple', 'lime']).toContain(treeAt(map, 64, 52))
})

/** All animals of one class on a map. */
function find<T>(
  map: GameMap,
  Kind: abstract new (...args: never[]) => T,
): T[] {
  return wildlife(map)
    .flatMap((home) => home.make(() => 0.5))
    .filter((c): c is typeof c & T => c instanceof Kind)
}

test('birds fly away from the player and from a car', () => {
  const [bird, other] = find(country(), Bird)
  bird.update(0.1, { x: bird.x + 200, y: bird.y, side: 0, step: 0 })
  expect(bird.flying).toBe(false)
  const { x } = bird
  for (let i = 0; i < 100; i++)
    bird.update(0.1, { x: x + 10, y: bird.y, side: 0, step: 0 })
  expect(bird.gone).toBe(true)

  const far = { x: other.x + 900, y: other.y, side: 0, step: 0 } as const
  other.update(0.1, far, {
    x: other.x - 20,
    y: other.y,
    angle: 0,
    speed: 100,
    size: { length: 34, width: 15 },
  })
  expect(other.flying).toBe(true)
})

test('robins come to the houses in winter, crows stay on the fields', () => {
  const near = (season: SeasonName) =>
    Array.from({ length: 100 }, (_, i) =>
      birdAt('grass', true, season, i / 100),
    ).filter((n) => n === 'robin').length

  expect(near('winter')).toBeGreaterThan(near('sommer'))
  expect(birdAt('furrow', false, 'winter', 0.9)).toBe('crow')
})

test('ducks stay on the water, also when the player comes', () => {
  const map = country(),
    ducks = find(map, Duck)
  expect(ducks.length).toBeGreaterThan(0)
  for (const duck of ducks)
    for (let i = 0; i < 300; i++) {
      duck.update(0.1, { x: duck.x + 5, y: 79 * M, side: 0, step: 0 })
      expect(map.edge(0, duck.x, duck.y)).toBeLessThan(0)
    }
})

test('a hare runs away from the player', () => {
  const hare = find(country(), Hare)[0],
    man = { x: hare.x + 30, y: hare.y, side: 0, step: 0 } as const
  for (let i = 0; i < 30; i++) hare.update(1 / 30, man)
  expect(hare.distance(man)).toBeGreaterThan(80)
})

test('a squirrel vanishes up its tree', () => {
  const things = Array.from(
      { length: 600 },
      (_, i): World['things'][number] => [
        'tree',
        10 + (i % 30) * 3.5,
        30 + Math.floor(i / 30) * 2,
      ],
    ),
    squirrel = find(country('forest', 'sommer', { things }), Squirrel)[0],
    man = { x: squirrel.x + 20, y: squirrel.y, side: 0, step: 0 } as const
  for (let i = 0; i < 60; i++) squirrel.update(1 / 30, man)
  expect(squirrel.gone).toBe(true)
})

test('insects fly in the warm seasons only and stay near their places', () => {
  const view = { x: 0, y: 0, w: 640, h: 400 },
    places = {
      flowers: Array.from({ length: 80 }, (_, i) => ({
        x: 20 + i * 7,
        y: 100,
      })),
      water: Array.from({ length: 40 }, (_, i) => ({ x: 20 + i * 14, y: 300 })),
    },
    man = { x: 320, y: 200 },
    insects = new Insects(),
    live = (season: SeasonName) => {
      for (let i = 0; i < 300; i++)
        insects.update(1 / 30, season, view, places, man)
      return new Set(insects.insects.map((i) => i.name))
    }

  expect(live('winter').size).toBe(0)
  expect(insects.specks).toHaveLength(0)
  expect(live('fruehling')).toEqual(new Set(['butterfly', 'bee']))
  expect(live('sommer')).toEqual(new Set(['butterfly', 'bee', 'dragonfly']))
  for (const { name, y } of insects.insects)
    expect(Math.abs(y - (name === 'dragonfly' ? 300 : 100))).toBeLessThan(120)
  expect(live('winter').size).toBe(0)
})
