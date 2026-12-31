import { expect, test } from 'vitest'
import { type Game, MOST_WORMS, newGame, SLOTS } from './game'
import { mergeGames } from './merge'

const dug = (...first: number[]) => [
  ...first,
  ...Array<number>(SLOTS - first.length).fill(0),
]

test('a treasure dug up on both devices counts once, others add up', () => {
  const base = { ...newGame(), treasures: dug(1) },
    mine = { ...base, treasures: dug(2, 1) },
    theirs = { ...base, treasures: dug(2, 0, 1) }
  expect(mergeGames({ mine, theirs, base }).treasures).toEqual(dug(2, 1, 1))
  expect(mergeGames({ mine, theirs, base: null }).treasures).toEqual(
    dug(2, 1, 1),
  )
})

test('worms found and used on two devices both count, up to a full tin', () => {
  const worms = (mine?: number, theirs?: number, base?: number) =>
    mergeGames({
      mine: { ...newGame(), worms: mine },
      theirs: { ...newGame(), worms: theirs },
      base: { ...newGame(), worms: base },
    }).worms
  expect(worms(7, 4, 5)).toBe(6)
  expect(worms(2, 3)).toBe(5)
  expect(worms(MOST_WORMS, MOST_WORMS, 12)).toBe(MOST_WORMS)
})

test('a device that never dug takes over what the other one has', () => {
  const base = newGame(),
    theirs = { ...base, treasures: dug(1), worms: 3 }
  expect(mergeGames({ mine: base, theirs, base })).toMatchObject({
    treasures: dug(1),
    worms: 3,
  })
})

test('each horse is where it was taken last', () => {
  const base = { ...newGame(), horses: { 1: [8, 8], 2: [16, 16] } } as Game,
    merged = mergeGames({
      base,
      mine: { ...base, horses: { 1: [80, 80], 2: [16, 16] } },
      theirs: { ...base, horses: { 1: [8, 8], 5: [40, 40] } },
    })
  expect(merged.horses).toEqual({ 1: [80, 80], 5: [40, 40] })
})
