import { beforeEach, expect, test, vi } from 'vitest'

import { Gear, type Surroundings } from '../gear/gear'
import { mergeGames } from '../play/merge'
import { type Game, newGame, readGame } from '../play/game'
import { bind, canBind, fromNumbers, Gaps, loose, missing } from './flowers'

const stored = new Map<string, string>()
beforeEach(() => {
  stored.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
  })
  return () => vi.unstubAllGlobals()
})

const having = (flowers: Game['flowers']): Game => ({ ...newGame(), flowers })

test('five flowers make a bouquet, fewer do not', () => {
  const few = having({ poppy: 3 })
  expect(missing(few)).toBe(2)
  expect(bind(few)).toBe(false)
  expect(few).toEqual(having({ poppy: 3 }))

  const game = having({ poppy: 3, cornflower: 2 })
  expect(bind(game)).toBe(true)
  expect(game.bouquet!.toSorted()).toEqual([
    'cornflower',
    'cornflower',
    'poppy',
    'poppy',
    'poppy',
  ])
  expect(loose(game)).toBe(0)
  expect(canBind(game)).toBe(false)
})

test('binding again mixes old and new flowers and keeps what does not fit', () => {
  const game = having({ poppy: 20 })
  bind(game)
  expect(game.bouquet).toHaveLength(12)
  game.flowers!.tulip = 2
  bind(game)
  expect(game.bouquet!.filter((name) => name === 'tulip')).toHaveLength(2)
  expect(game.bouquet).toHaveLength(12)
  expect(game.flowers).toEqual({ poppy: 10 })
})

test('a picked flower blooms again after a day, also after a reload', () => {
  let now = 1e12
  new Gaps(() => now).add(120, 80)
  const later = new Gaps(() => now)
  expect(later.has(120, 80)).toBe(true)
  expect(later.has(80, 120)).toBe(false)
  now += 25 * 3_600_000
  expect(later.has(120, 80)).toBe(false)
  stored.set('muehlhausen.picked', '[null,["a"]]')
  expect(new Gaps(() => now).has(120, 80)).toBe(false)
})

test('others see which flowers are in the bouquet', () => {
  let bouquet = [6, 7]
  const gear = new Gear({
    bouquet: () => bouquet,
  } as Partial<Surroundings> as Surroundings)
  gear.take('bouquet')
  expect(gear.seen).toMatchObject({ flowers: [6, 7] })
  expect(gear.label(false)).toBeNull()
  bouquet = []
  expect(gear.seen).toBeUndefined()
  expect(fromNumbers([6, 7, 999])).toEqual(['poppy', 'cornflower'])
  expect(fromNumbers().length).toBeGreaterThan(4)
})

test('a saved game keeps flowers, and two devices add them up', () => {
  const game: Game = { ...having({ poppy: 2 }), bouquet: ['tulip'] },
    odd = { ...game, flowers: { poppy: 2, tree: 1 }, bouquet: ['tulip', 'x'] }
  expect(readGame(JSON.parse(JSON.stringify(odd)))).toEqual(game)
  const merged = mergeGames({
    base: having({ poppy: 2 }),
    mine: having({ poppy: 3 }),
    theirs: having({ poppy: 2, daisy: 1 }),
  })
  expect(merged.flowers).toEqual({ poppy: 3, daisy: 1 })
})
