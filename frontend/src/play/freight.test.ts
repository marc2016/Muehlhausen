import { expect, test } from 'vitest'
import { MOST_WOOD } from '../camp/camp'
import { PILES } from '../vehicles/opentrailer'
import { listed, loadedIn, move, pilesOf, ROOM } from './freight'
import { type Game, newGame, readGame } from './game'
import { mergeGames } from './merge'

const game = (): Game => ({
  ...newGame(),
  camp: { wood: 20, tent: 0, colour: 0 },
  pantry: { apples: 12 },
  supplies: { pumpkins: 2 },
})

test('things go from the bag into a trailer and back, and none is lost', () => {
  const g = game()
  expect(move(g, 'boxTrailer', 'wood', 5, true)).toBe(5)
  expect(move(g, 'boxTrailer', 'pumpkins', 5, true)).toBe(2)
  expect(g).toMatchObject({
    camp: { wood: 15 },
    supplies: { pumpkins: 0 },
    freight: { boxTrailer: { wood: 5, pumpkins: 2 } },
  })
  expect(move(g, 'flatTrailer', 'pumpkins', 1, false)).toBe(0)
  expect(move(g, 'boxTrailer', 'pumpkins', 1, false)).toBe(1)
  expect(g.supplies).toEqual({ pumpkins: 1 })
  expect(listed(g, 'boxTrailer')).toEqual([
    ['wood', 5],
    ['pumpkins', 1],
  ])
})

test('a trailer takes only so much, and the bag only so much wood', () => {
  const g = game()
  move(g, 'boxTrailer', 'wood', 20, true)
  expect(move(g, 'boxTrailer', 'apples', 12, true)).toBe(10)
  expect(loadedIn(g, 'boxTrailer')).toBe(ROOM.boxTrailer)
  g.camp!.wood = MOST_WOOD - 3
  expect(move(g, 'boxTrailer', 'wood', 20, false)).toBe(3)
  expect(g.freight!.boxTrailer!.wood).toBe(17)
})

test('something of everything is seen in the trailer', () => {
  const g = game()
  g.freight = { boxTrailer: { wood: 24, pumpkins: 1, apples: 1, milk: 1 } }
  const names = (most: number) =>
    pilesOf(g, 'boxTrailer', most).map((n) => PILES[n])
  expect(names(4)).toEqual(['box', 'wood', 'pumpkin', 'red'])
  expect(names(8).filter((name) => name === 'wood')).toHaveLength(4)
  expect(pilesOf(g, 'flatTrailer', 8)).toEqual([])
})

test('a saved load is read again, without what is not understood', () => {
  const g = { ...game(), freight: { boxTrailer: { wood: 4, apples: 2 } } }
  expect(readGame(JSON.parse(JSON.stringify(g)))!.freight).toEqual(g.freight)
  const odd = { cart: { wood: 1 }, boxTrailer: { wood: -1, gold: 3, eggs: 2 } }
  expect(readGame({ ...g, freight: odd })!.freight).toEqual({
    boxTrailer: { eggs: 2 },
  })
})

test('what two devices loaded is there once, and left the bag once', () => {
  const base = game(),
    mine = structuredClone(base),
    theirs = structuredClone(base)
  move(mine, 'boxTrailer', 'wood', 5, true)
  move(theirs, 'boxTrailer', 'wood', 3, true)
  move(theirs, 'flatTrailer', 'apples', 2, true)
  const merged = mergeGames({ base, mine, theirs })
  expect(merged.camp!.wood).toBe(12)
  expect(merged.pantry!.apples).toBe(10)
  expect(merged.freight).toEqual({
    boxTrailer: { wood: 8 },
    flatTrailer: { apples: 2 },
  })
})
