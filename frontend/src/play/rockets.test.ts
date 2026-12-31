import { expect, test } from 'vitest'

import { newGame, readGame } from './game'
import { mergeGames } from './merge'
import { addRockets, GIFT, rocketsOf, useRocket } from './rockets'

test('everybody has some rockets, until they are fired', () => {
  const game = newGame()
  for (let i = 0; i < GIFT; i++) expect(useRocket(game)).toBe(true)
  expect(useRocket(game)).toBe(false)
  expect(rocketsOf(readGame(structuredClone(game))!)).toBe(0)
  addRockets(game, 5)
  expect(rocketsOf(game)).toBe(5)
})

test('rockets fired and bought on two devices both count', () => {
  const rockets = (mine?: number, theirs?: number, base?: number) =>
    mergeGames({
      mine: { ...newGame(), rockets: mine },
      theirs: { ...newGame(), rockets: theirs },
      base: { ...newGame(), rockets: base },
    }).rockets
  expect(rockets(GIFT - 2, GIFT - 3)).toBe(GIFT - 5)
  expect(rockets(undefined, 4)).toBe(4)
  expect(rockets(9, 2, 4)).toBe(7)
  expect(rockets()).toBeUndefined()
})
