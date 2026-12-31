import { expect, test } from 'vitest'

import { newGame, readGame } from './game'
import {
  balance,
  bottlesTaken,
  buy,
  GOODS,
  goodsOn,
  PIXELS,
  readShop,
  SHELVES,
  type Shelf,
  takeBottle,
} from './goods'

const rich = (errands: number) => {
  const game = newGame()
  game.errands.done[0] = errands
  return game
}

test('errands, finds and bottles bring Taler', () => {
  const game = rich(2)
  game.finds.push(3, 8)
  expect(balance(game)).toBe(24)
  takeBottle(game, 20_000, 4)
  takeBottle(game, 20_000, 4)
  takeBottle(game, 20_000, 5)
  expect(balance(game)).toBe(26)
  expect(bottlesTaken(game, 20_000)).toEqual([4, 5])
  expect(bottlesTaken(game, 20_001)).toEqual([])
  takeBottle(game, 20_001, 4)
  expect(balance(game)).toBe(27)
})

test('food goes into the pantry, and gear is bought only once', () => {
  const game = rich(9)
  expect(buy(game, 'milk') && buy(game, 'milk')).toBe(true)
  expect(game.pantry).toEqual({ milk: 2 })
  expect(balance(game)).toBe(88)
  expect(buy(game, 'tent')).toBe(true)
  expect(buy(game, 'tent')).toBe(false)
  expect(balance(game)).toBe(48)
  expect(readGame(JSON.parse(JSON.stringify(game)))).toEqual(game)
})

test('nobody can spend more than they have', () => {
  const game = newGame()
  expect(buy(game, 'apples')).toBe(false)
  expect(game).toEqual(newGame())
})

test('what a saved game holds of the shop is checked', () => {
  const broken = { spent: -3, gear: ['tent', 'x', 'tent'], bottles: 1.5 }
  expect(readShop(broken as never)).toEqual({
    spent: 0,
    gear: ['tent'],
    bottles: 0,
  })
})

test('every good has its place and a picture with rows of one width', () => {
  const shelves = Object.keys(SHELVES) as Shelf[]
  expect(shelves.flatMap(goodsOn).sort()).toEqual(Object.keys(GOODS).sort())
  for (const [name, rows] of Object.entries(PIXELS))
    expect(new Set(rows.map((row) => row.length)).size, name).toBe(1)
})
