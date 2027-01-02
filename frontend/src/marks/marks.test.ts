import { beforeEach, expect, test, vi } from 'vitest'

import type { GameMap } from '../map/map'
import type { Walker } from '../map/player'
import { ACROSS } from '../map/slabs'
import { type Game, newGame, readGame, SLOTS } from '../play/game'
import type { Door } from '../play/spots'
import { plantsFor } from './kinds'
import { Marks, type Stage, stageAt } from './marks'
import { type Surroundings, Tools } from './tools'
import type { Treasures } from './treasures'
import { TREASURES, unearthed } from './treasures'

vi.mock('../play/things', () => ({ picture: () => undefined }))

const HOUR = 3_600_000

let stored: Map<string, string>, now: number
beforeEach(() => {
  now = 1e12
  stored = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
  })
  return () => vi.unstubAllGlobals()
})
const alone = () => new Marks(undefined, () => now)
const places = (marks: Marks) =>
  marks.all().map(({ kind, x, y }) => [kind, x, y])

test('a tree grows again within a day', () => {
  expect([0, 0.9, 1, 7.9, 8, 23.9, 24].map((h) => stageAt(h * HOUR))).toEqual([
    'stump',
    'stump',
    'sprout',
    'sprout',
    'young',
    'young',
    'grown',
  ])
})

test('without a server the browser keeps the marks until they are over', () => {
  const marks = alone()
  marks.add('felled', 10, 20)
  marks.add('felled', 11, 20)
  marks.add('hole', 50, 50)
  expect(places(alone())).toEqual([
    ['felled', 10, 20],
    ['hole', 50, 50],
  ])
  now += HOUR
  expect(places(alone())).toEqual([['felled', 10, 20]])
  now += 23.5 * HOUR
  expect(places(alone())).toEqual([])
  stored.set('muehlhausen.marks', '[{"kind":"house"},null]')
  expect(places(alone())).toEqual([])
})

test('a plant closes its hole, and a planted tree begins anew when felled', () => {
  const marks = alone()
  marks.add('hole', 50, 50)
  marks.add('tree', 50, 50, 2)
  expect(places(marks)).toEqual([['tree', 50, 50]])
  now += 25 * HOUR
  marks.add('felled', 50, 50)
  const [tree] = marks.all()
  expect(tree).toMatchObject({ kind: 'tree', sort: 2, born: now, again: true })
})

test('the oldest hole gives way', () => {
  const marks = alone()
  for (let i = 0; i < 6; i++) marks.add('hole', i * 50, 0)
  expect(places(marks).map(([, x]) => x)).toEqual([50, 100, 150, 200, 250])
})

test('the server decides once it has sent its marks', () => {
  const tell = vi.fn(),
    marks = new Marks(tell, () => now),
    seen = (id: number, x: number) =>
      ({ id, kind: 'felled', sort: 0, x, y: 0, age: 5000 }) as const
  // An older server knows no marks and gets none.
  marks.add('hole', 1, 1)
  expect(tell).not.toHaveBeenCalled()
  // What it says replaces what was only seen here.
  marks.hear({ marks: [seen(1, 10), seen(2, 20)], gone: [] })
  marks.hear({ marks: [seen(3, 30)], gone: [1, 4] })
  // This one was told of too late.
  marks.hear({ marks: [seen(4, 40)], gone: [] })
  expect(marks.all().map(({ id }) => id)).toEqual([2, 3])
  expect(marks.age(marks.all()[0])).toBe(5000)
  marks.add('hole', 5, 6)
  expect(tell).toHaveBeenCalledWith('hole', 0, 5, 6)
  expect(marks.all()).toHaveLength(2)
  marks.disconnect()
  marks.hear({ marks: [], gone: [] })
  expect(marks.all()).toHaveLength(0)
})

/** A village with a tree at (80, 80) and a paved street above y = 0. */
function village(more: Partial<Surroundings> = {}) {
  const game: Game = newGame(),
    marks = alone(),
    stages = new Map<string, Stage>(),
    man: Walker = { x: 80, y: 90, side: 0, step: 0 },
    said: string[] = [],
    around: Surroundings = {
      map: {
        world: { things: [['tree', 10, 10]] },
        stage: (x: number, y: number) => stages.get(`${x},${y}`),
        edge: (_: number, _x: number, y: number) => y,
        walk: () => 9,
        water: () => 99,
      } as unknown as GameMap,
      man,
      marks,
      treasures: {
        nearest: () => ({ slot: 3, far: Infinity }),
      } as unknown as Treasures,
      game: () => game,
      keep: vi.fn(),
      say: (text) => said.push(text),
      sound: vi.fn(),
      soft: () => true,
      snowy: () => false,
      doors: () => [],
      thank: vi.fn(),
      worked: vi.fn(() => 3),
      heaps: () => [],
      choose: vi.fn(),
      ...more,
    }
  return { game, marks, stages, man, said, around }
}

test('four strikes fell a tree and bring firewood', () => {
  const { around, marks, game, stages } = village(),
    tools = new Tools(around)
  for (let i = 0; i < 3; i++) tools.work('axe').run()
  expect(marks.all()).toHaveLength(0)
  expect(tools.work('axe').label).toBe('Fällen')
  tools.work('axe').run()
  expect(places(marks)).toEqual([['felled', 80, 80]])
  expect(game.camp!.wood).toBe(9)
  stages.set('10,10', 'stump')
  expect(tools.work('axe').label).toBe('Schlagen')
})

test('the shovel finds worms, and a hole can be planted', () => {
  const { around, marks, game, said } = village({
      choose: (plant) => plant({ kind: 'tree', sort: 2, name: 'Apfelbaum' }),
    }),
    tools = new Tools(around, () => 0)
  expect(tools.work('shovel').label).toBe('Graben')
  tools.work('shovel').run()
  expect(game.worms).toBe(1)
  expect(tools.work('shovel').label).toBe('Einpflanzen')
  tools.work('shovel').run()
  expect(places(marks)).toEqual([['tree', 80, 102]])
  expect(said.at(-1)).toContain('Apfelbaum gepflanzt')
  // Nobody digs up a plant.
  tools.work('shovel').run()
  expect(places(marks)).toHaveLength(1)
  expect(tools.bait()).toBe(true)
  expect(tools.bait()).toBe(false)
})

test('a treasure comes out of the ground', () => {
  const dig = vi.fn(() => TREASURES[0]),
    { around, said } = village({
      treasures: {
        nearest: () => ({ slot: 3, far: 5 }),
        dig,
      } as unknown as Treasures,
    })
  new Tools(around).work('shovel').run()
  expect(dig).toHaveBeenCalledWith(3)
  expect(said).toEqual(['Ein Schatz! Topf voll Gold ausgegraben.'])
})

test('hard ground cannot be dug', () => {
  const { around, marks } = village({ soft: () => false })
  new Tools(around).work('shovel').run()
  expect(marks.all()).toHaveLength(0)
})

test('neighbours say thanks for a cleared yard, once', () => {
  const door: Door = { x: 80, y: -20, street: 'Dorfstraße' },
    { around, man, game } = village({
      snowy: () => true,
      doors: () => [door],
    }),
    tools = new Tools(around)
  for (let i = 0; i < 8; i++) {
    Object.assign(man, { x: 60 + (i % 4) * 12, y: -40 + (i > 3 ? 12 : 0) })
    expect(tools.work('shovel').label).toBe('Schippen')
    tools.work('shovel').run()
  }
  expect(game.pantry).toEqual({ cocoa: 1 })
})

test('every season has three flowers, and trees can always be planted', () => {
  for (const season of [
    'fruehling',
    'sommer',
    'herbst',
    'winter',
    'kahl',
  ] as const)
    expect(plantsFor(season).map((p) => p.kind)).toEqual([
      ...Array<string>(3).fill('flower'),
      ...Array<string>(4).fill('tree'),
    ])
})

test('a saved game keeps treasures and worms, but nothing odd', () => {
  const treasures = Array<number>(SLOTS).fill(1),
    game = readGame({ ...newGame(), treasures, worms: 99 })!
  expect(game).toMatchObject({ treasures, worms: 20 })
  expect(unearthed(game).reduce((a, b) => a + b)).toBe(SLOTS)
  expect(
    readGame({ ...newGame(), treasures: [1], worms: -1 }),
  ).not.toHaveProperty('treasures')
})

test('the saw fells a tree in a second and then saws up its trunk', () => {
  const { around, marks, game, stages, man, said } = village(),
    tools = new Tools(around),
    saw = (seconds: number) => {
      for (let t = 0; t < seconds - 0.01; t += 0.1) {
        now += 100
        tools.saw.cut(0.1)
        tools.update(0.1)
      }
    }
  expect(tools.saw.label()).toBe('Fällen')
  saw(0.8)
  expect(marks.all()).toHaveLength(0)
  expect(man.side).toBe(3)
  tools.saw.release()
  expect(said.at(-1)).toContain('gedrückt')
  saw(1.1)
  expect(places(marks)).toEqual([['felled', 80, 80]])
  expect(game.camp!.wood).toBe(9)
  stages.set('10,10', 'stump')
  saw(0.7)
  expect(places(marks)).toEqual([
    ['felled', 80, 80],
    ['trunk', 80, 80],
  ])
  // It has to be down first.
  expect(tools.saw.label()).toBe('Sägen')
  now += 1000
  // Also from the far end.
  man.x = 140
  expect(tools.saw.label()).toBe('Zersägen')
  saw(1.1)
  expect(places(marks)).toEqual([
    ['felled', 80, 80],
    ['sawdust', 80, 80],
  ])
  expect(game.camp!.wood).toBe(15)
})

test('the saw says so once when there is nothing to saw', () => {
  const { around, man, said } = village(),
    tools = new Tools(around)
  man.x = 300
  tools.saw.cut(0.1)
  tools.saw.cut(0.1)
  expect(said).toEqual(['Stell dich neben einen Baum, um ihn zu fällen.'])
})

test('the snow shovel clears a lane while the player walks', () => {
  const { around, marks, man, said } = village({ snowy: () => true }),
    tools = new Tools(around)
  Object.assign(man, { x: 0, y: -40, side: 2 })
  tools.push('scoop', true)
  for (let x = 0; x <= 56; x++) {
    man.x = x
    tools.push('scoop', false)
  }
  expect(places(marks)).toEqual(
    [14, 28, 42, 56, 70].map((x) => ['cleared', x, -40]),
  )
  expect(marks.all().every(({ sort }) => sort === ACROSS)).toBe(true)
  // Over the same place again there is nothing left to clear.
  man.x = 0
  tools.push('scoop', true)
  expect(marks.all()).toHaveLength(5)
  expect(said).toEqual([])
})

test('there is nothing to clear on a meadow or in summer', () => {
  let winter = true
  const { around, marks, said } = village({ snowy: () => winter }),
    tools = new Tools(around)
  tools.push('scoop', true)
  winter = false
  tools.push('scoop', true)
  tools.push('grit', true)
  expect(marks.all()).toHaveLength(0)
  expect(said).toEqual([
    'Hier musst du nicht schippen. Versuch es auf einem Gehweg.',
    'Hier liegt kein Schnee.',
    'Streuen musst du nur, wenn Schnee liegt.',
  ])
})

test('the neighbours pay once for grit in front of their door', () => {
  const door: Door = { x: 40, y: -50, street: 'Dorfstraße' },
    { around, man, said } = village({
      snowy: () => true,
      doors: () => [door],
    }),
    tools = new Tools(around)
  Object.assign(man, { x: 0, y: -40, side: 2 })
  for (let x = 0; x <= 60; x += 2) {
    man.x = x
    tools.push('grit', !x)
  }
  expect(around.worked).toHaveBeenCalledTimes(1)
  expect(around.thank).toHaveBeenCalledWith(door, 'Danke fürs Streuen!')
  expect(said).toEqual(['Danke fürs Streuen! +3 Taler'])
})

test('three heaps make a snowman', () => {
  let heaps = 2
  const { around, marks, man } = village({
      snowy: () => true,
      heaps: () => Array(heaps).fill({ x: 0, y: 0 }),
    }),
    tools = new Tools(around)
  Object.assign(around.map, { blocked: () => false, openWater: () => false })
  Object.assign(man, { x: 0, y: 40, side: 2 })
  expect(tools.snowman).toBeNull()
  heaps = 3
  tools.build()
  expect(places(marks)).toEqual([['snowman', 20, 40]])
  // Not a second one in the same place
  expect(tools.snowman).toBeNull()
})

test('cargo stands on other cargo and is taken from above', () => {
  const marks = alone(),
    sorts = () => marks.all().flatMap((m) => (m.kind === 'cargo' ? m.sort : []))
  marks.add('cargo', 50, 50, 3)
  // The same level again is the same place.
  marks.add('cargo', 50, 50, 4)
  marks.add('cargo', 50, 50, 83)
  expect(sorts()).toEqual([3, 83])
  marks.add('taken', 50, 50)
  expect(sorts()).toEqual([3, 83])
  marks.add('taken', 50, 50, 2)
  expect(sorts()).toEqual([3])
  marks.add('lifted', 90, 50, 0)
  marks.add('lifted', 90, 50, 1)
  marks.add('lifted', 90, 50, 1)
  expect(marks.all().filter(({ kind }) => kind === 'lifted')).toHaveLength(2)
})

test('what was cleared stays clear while a player goes on for minutes', () => {
  const marks = alone()
  for (let i = 0; i < 500; i++) marks.add('cleared', i * 14, 0, ACROSS)
  expect(marks.all()).toHaveLength(500)
  expect(marks.near('cleared', 0, 0, 5)).toBeDefined()
})
