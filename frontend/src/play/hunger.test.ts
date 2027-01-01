import { expect, test } from 'vitest'

import { newGame, readGame } from './game'
import {
  EMPTY,
  fill,
  fills,
  HUNGRY,
  isHungry,
  ONE,
  pretzels,
  starve,
} from './hunger'
import { mergeGames } from './merge'

test('one gets hungry after 45 minutes of play, and only then is told', () => {
  const game = newGame()
  expect(pretzels(game)).toBe(5)
  let told = 0,
    at = 0
  for (let second = 1; second <= 2 * EMPTY; second++)
    if (starve(game, 1)) {
      told++
      at = second
    }
  expect([told, at]).toEqual([1, 45 * 60])
  expect(game.hunger).toBe(EMPTY)
  expect(pretzels(game)).toBe(0)
})

test('the pretzels get less by halves', () => {
  const left = (hunger: number) => pretzels({ ...newGame(), hunger })
  expect(left(1)).toBe(5)
  expect(left(ONE / 2)).toBe(4.5)
  expect(left(HUNGRY)).toBe(1)
  expect(left(EMPTY - 1)).toBe(0.5)
})

test('any food ends the hunger, a meal fills more, and a drink does not do', () => {
  const after = (pretzelsEaten: number) => {
    const game = { ...newGame(), hunger: EMPTY }
    fill(game, pretzelsEaten)
    return game
  }
  const biscuit = after(fills('biscuits'))
  expect(isHungry(biscuit)).toBe(false)
  expect(pretzels(biscuit)).toBe(2)
  expect(pretzels(after(fills('margherita')))).toBe(5)
  expect(isHungry(after(fills('lemonade')))).toBe(true)
})

test('nobody gets fuller than full', () => {
  const game = { ...newGame(), hunger: 10 }
  fill(game, 4)
  expect(game.hunger).toBe(0)
})

test('hunger is kept, and what is not understood is left out', () => {
  expect(readGame({ ...newGame(), hunger: 700 })?.hunger).toBe(700)
  expect(readGame({ ...newGame(), hunger: 1e9 })?.hunger).toBe(EMPTY)
  expect(readGame({ ...newGame(), hunger: 'much' })?.hunger).toBeUndefined()
})

test('what was eaten on one device also counts on the other', () => {
  const having = (hunger?: number) => ({ ...newGame(), hunger }),
    merged = (mine?: number, theirs?: number, base?: number) =>
      mergeGames({
        mine: having(mine),
        theirs: having(theirs),
        base: having(base),
      }).hunger
  expect(merged(1100, 300, 1000)).toBe(400)
  expect(merged(EMPTY, EMPTY, 2000)).toBe(EMPTY)
  expect(merged(undefined, 50)).toBe(50)
})
