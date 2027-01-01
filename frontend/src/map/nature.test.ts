import { expect, test } from 'vitest'

import type { SeasonName } from './art'
import { plantsOn, treeAt } from './flora'
import { doorsOf } from './houses'
import { Insects } from './insects'
import { type Building, GameMap, M, type World } from './map'
import { inBloom, WOODY } from './plants'
import { Bird, birdAt, Flyer, Percher } from './birds'
import { Life } from './life'
import { Duck, Fox, Hare, Hedgehog, Hen, Squirrel, wildlife } from './wildlife'

const SIZE = 128
const SEASONS: SeasonName[] = [
  'fruehling',
  'sommer',
  'herbst',
  'winter',
  'kahl',
]

/** A stream from y = 80 to 88 and a street from y = 16 to 24 through one kind of land. */
function country(
  land = 'meadow',
  season: SeasonName = 'sommer',
  changes: Partial<World> = {},
) {
  const picture = (value: (y: number) => number[]) => {
    const bytes = value(0).length,
      data = new Uint8ClampedArray(SIZE * SIZE * bytes)
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++)
        data.set(
          value(y + 0.5).map((d) => 128 + d * 20),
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
      land: new Uint8ClampedArray(SIZE * SIZE * 4),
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
      (p) =>
        p.y > 50 * M &&
        p.y < 58 * M &&
        map.homely(p.x / M, p.y / M) &&
        !map.beds.bed(p.x, p.y),
    )
  expect(lawn.length).toBeGreaterThan(0)
  for (const { name } of lawn)
    expect(['daisy', 'clover', 'grass']).toContain(name)
})

test('gardens have beds at fences and walls, but not at doors or things', () => {
  const garden = (season: SeasonName, changes: Partial<World> = {}) =>
      country('grass', season, {
        buildings: [house],
        // Of several fences, a few have no bed.
        barriers: [50, 53, 56].map((x) => [
          'fence',
          [
            [x, 36],
            [x, 54],
          ],
        ]),
        ...changes,
      }),
    inBeds = (map: GameMap) =>
      plants(map).filter((p) => map.beds.bed(p.x, p.y) !== null),
    summer = garden('sommer'),
    list = inBeds(summer)

  expect(list.length).toBeGreaterThan(20)
  for (const { x, y } of list) {
    expect(summer.homely(x / M, y / M)).toBe(true)
    expect(summer.blocked(x, y)).toBe(false)
  }
  const [door] = doorsOf(house)
  expect(summer.beds.bed(house.x * M + door, 48 * M + 5)).toBeNull()

  const shrubs = (map: GameMap) => inBeds(map).filter((p) => WOODY.has(p.name))
  const winter = garden('winter')
  expect(shrubs(summer).length).toBeGreaterThan(0)
  expect(shrubs(winter)).toEqual(shrubs(summer))
  const blooming = inBeds(winter)
    .map((p) => p.name)
    .filter((name) => inBloom(name, 'winter'))
  expect(blooming.length).toBeGreaterThan(0)
  for (const name of blooming)
    expect(['christmasrose', 'snowdrop']).toContain(name)

  // Seen from far away, only the shrubs are asked for.
  const far = Array.from({ length: 64 }, (_, i) =>
    plantsOn(summer, i % 8, i >> 3, true),
  ).flat()
  expect(far).toEqual(plants(summer).filter((p) => WOODY.has(p.name)))

  const at = list[0],
    filled = garden('sommer', {
      things: [['table', at.x / M, at.y / M + 0.5]],
    })
  expect(filled.beds.bed(at.x, at.y)).toBeNull()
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

test('birds suit the place and the season', () => {
  const near = (season: SeasonName) =>
    Array.from({ length: 100 }, (_, i) =>
      birdAt('grass', true, season, i / 100),
    ).filter((n) => n === 'robin').length

  expect(near('winter')).toBeGreaterThan(near('sommer'))

  const kinds = (cover: string, homely: boolean, season: SeasonName) =>
    new Set(
      Array.from({ length: 200 }, (_, i) =>
        birdAt(cover, homely, season, i / 200),
      ),
    )
  const field = kinds('furrow', false, 'winter')
  for (const name of ['crow', 'raven', 'pigeon', 'goose'])
    expect(field).toContain(name)
  expect(field).not.toContain('sparrow')
  expect(kinds('grass', true, 'sommer')).toContain('sparrow')
  expect(kinds('grass', true, 'sommer')).toContain('pigeon')
  expect(kinds('grass', true, 'sommer')).not.toContain('bullfinch')
  expect(kinds('grass', true, 'winter')).not.toContain('starling')
  expect(kinds('meadow', false, 'sommer')).not.toContain('goose')
})

test('storks nest on the pole in the warm seasons only', () => {
  const nest = (season: SeasonName) =>
    find(
      country('meadow', season, { things: [['stork_nest', 60, 60]] }),
      Percher,
    )
  const [stork] = nest('sommer')
  stork.update(0.1, { x: stork.x, y: stork.y, side: 0, step: 0 })
  expect(stork.name).toBe('stork')
  expect(stork.flying).toBe(false)
  expect(stork.height).toBeGreaterThan(50)
  for (const season of ['herbst', 'winter', 'kahl'] as const) {
    expect(nest(season)).toHaveLength(0)
    expect(
      find(country('meadow', season), Bird).filter((b) => b.name === 'stork'),
    ).toHaveLength(0)
  }
})

test('animals of the day and of the night take turns', () => {
  const map = (season: SeasonName, night: boolean) => {
      const m = country('grass', season, {
        buildings: [house, { ...house, x: 90, y: 50, form: 'scheune' }],
      })
      m.setNight(night)
      return m
    },
    day = map('sommer', false),
    night = map('sommer', true),
    flyers = (m: GameMap) => new Set(find(m, Flyer).map((f) => f.name))

  expect(find(day, Bird).length).toBeGreaterThan(0)
  expect(find(night, Bird)).toHaveLength(0)
  expect(find(day, Hen).filter((h) => h.rooster)).toHaveLength(1)
  expect(find(night, Hen)).toHaveLength(0)
  expect(find(day, Hedgehog)).toHaveLength(0)
  expect(find(night, Hedgehog).length).toBeGreaterThan(0)
  expect(find(map('winter', true), Hedgehog)).toHaveLength(0)
  expect(flyers(day)).toContain('swallow')
  expect(flyers(night)).toEqual(new Set(['bat']))
  expect(flyers(map('winter', false))).not.toContain('swallow')
})

test('at nightfall the birds fly off, and night animals come out of view', () => {
  const map = country('grass', 'sommer', { buildings: [house] }),
    life = new Life(map, map, () => 0.5),
    man = { x: 5000, y: 5000, side: 0, step: 0 } as const,
    view = { x: 0, y: 0, w: SIZE * M, h: SIZE * M },
    of = (Kind: typeof Bird | typeof Hedgehog) =>
      life.creatures.filter((c) => c instanceof Kind && !c.gone).length
  life.update(0.1, man, view)
  expect(of(Bird)).toBeGreaterThan(0)
  map.setNight(true)
  for (let i = 0; i < 60; i++) life.update(0.1, man, view)
  expect(of(Bird)).toBe(0)
  expect(of(Hedgehog)).toBe(0)
  // Close by, but no longer in view
  const [{ y }] = find(map, Hedgehog)
  life.update(0.1, man, { ...view, y: y + 80 })
  expect(of(Hedgehog)).toBeGreaterThan(0)
})

test('a hedgehog rolls up instead of running away', () => {
  const map = country('grass', 'sommer', { buildings: [house] })
  map.setNight(true)
  const [one] = find(map, Hedgehog),
    { x, y } = one
  for (let i = 0; i < 50; i++)
    one.update(0.1, { x: x + 10, y, side: 0, step: 0 })
  expect([one.x, one.y]).toEqual([x, y])
  expect(one.look()).toContain('ball')
})

test('a fox runs away from the player', () => {
  const map = country(),
    fox = new Fox(map, () => 0.5, { x: 60 * M, y: 50 * M }, 0),
    man = { x: fox.x + 30, y: fox.y, side: 0, step: 0 } as const
  for (let i = 0; i < 30; i++) fox.update(1 / 30, man)
  expect(fox.distance(man)).toBeGreaterThan(80)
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
    live = (season: SeasonName, dark = false) => {
      for (let i = 0; i < 300; i++)
        insects.update(1 / 30, season, view, places, man, dark)
      return new Set(insects.insects.map((i) => i.name))
    }

  expect(live('winter').size).toBe(0)
  expect(live('sommer', true)).toEqual(new Set(['firefly']))
  expect(live('winter', true).size).toBe(0)
  expect(insects.specks).toHaveLength(0)
  expect(live('fruehling')).toEqual(new Set(['butterfly', 'bee']))
  expect(live('sommer')).toEqual(new Set(['butterfly', 'bee', 'dragonfly']))
  for (const { name, y } of insects.insects)
    expect(Math.abs(y - (name === 'dragonfly' ? 300 : 100))).toBeLessThan(120)
  expect(live('winter').size).toBe(0)
  expect(live('sommer', true)).toEqual(new Set(['firefly']))
  expect(live('herbst', true).size).toBe(0)
})

test('small things stand in beds, and no plant hides them', () => {
  const at = (kind: string) =>
      country('grass', 'sommer', {
        buildings: [house],
        barriers: [50, 53, 56].map((x) => [
          'fence',
          [
            [x, 36],
            [x, 54],
          ],
        ]),
        things: [[kind, 57.2, 45]],
      }),
    beds = (map: GameMap) =>
      Array.from({ length: 60 }, (_, i) => map.beds.bed(57.2 * M, 330 + i))
  expect(beds(at('gnome'))).toEqual(beds(at('bush')))
  expect(
    plants(at('gnome')).filter(
      ({ x, y }) =>
        Math.abs(x - 57.2 * M) < 9 && y > 45 * M - 3 && y < 45 * M + 15,
    ),
  ).toEqual([])
  // A garden lantern shines at night.
  expect(at('lantern').lamps(400, 300, 200, 100)).toHaveLength(1)
})
