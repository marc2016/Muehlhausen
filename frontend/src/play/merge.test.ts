import { expect, test } from 'vitest'
import { type Game, MOST_WORMS, newGame, readGame, SLOTS } from './game'
import { balance, PAY } from './goods'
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

test('a gully freed on both devices counts and pays once', () => {
  const having = (freed: number, ...last: number[]) => ({
      ...newGame(),
      gullies: { freed, last },
    }),
    merged = mergeGames({
      mine: having(3, 7, 8, 9),
      theirs: having(3, 7, 8, 10),
      base: having(1, 7),
    })
  expect(merged.gullies).toEqual({ freed: 4, last: [7, 8, 9, 10] })
  expect(balance(merged)).toBe(4 * PAY.gully)
  // Both began before there were gullies.
  expect(
    mergeGames({ mine: having(1, 5), theirs: having(1, 5), base: newGame() })
      .gullies,
  ).toEqual({ freed: 1, last: [5] })
  expect(readGame(having(2, 5, 6))?.gullies).toEqual({ freed: 2, last: [5, 6] })
  expect(
    readGame({ ...newGame(), gullies: { freed: -1, last: [] } })?.gullies,
  ).toBeUndefined()
})

test('a gift that both devices heard of is there only once', () => {
  const base = { ...newGame(), gifts: 10 },
    merged = mergeGames({
      base,
      mine: { ...base, gifts: 60 },
      theirs: { ...base, gifts: 60 },
    })
  expect(balance(merged)).toBe(60)
  expect(
    mergeGames({ base, mine: newGame(), theirs: { ...base, gifts: 30 } }).gifts,
  ).toBe(30)
})

test('a gully reported on both devices pays once', () => {
  const having = (freed: number, ...last: number[]) => ({
      ...newGame(),
      reports: { freed, last },
    }),
    merged = mergeGames({
      base: having(1, 7),
      mine: having(2, 7, 8),
      theirs: having(3, 7, 8, 9),
    })
  expect(merged.reports).toEqual({ freed: 3, last: [7, 8, 9] })
  expect(balance(merged)).toBe(3 * PAY.report)
  expect(readGame(having(2, 5, 6))?.reports).toEqual({ freed: 2, last: [5, 6] })
})
