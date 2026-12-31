import { beforeEach, expect, test, vi } from 'vitest'

import type { GameMap } from '../map/map'
import type { Walker } from '../map/player'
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
      winter: () => false,
      doors: () => [],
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
      winter: () => true,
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
  for (const season of ['fruehling', 'sommer', 'herbst', 'winter'] as const)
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
