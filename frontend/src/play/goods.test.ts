import { expect, test } from 'vitest'

import { newGame, readGame } from './game'
import { eat, unwrap } from './pantry'
import {
  balance,
  bottlesTaken,
  buy,
  countOf,
  GOODS,
  goodsOn,
  PIXELS,
  readShop,
  receive,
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

test('feed for deer is at the camping shelf and is kept with the food', () => {
  const game = rich(1)
  expect(goodsOn('camping', new Date('2026-07-10T12:00:00Z'))).toContain('feed')
  expect(buy(game, 'feed')).toBe(true)
  expect(readGame(JSON.parse(JSON.stringify(game)))?.pantry).toEqual({
    feed: 1,
  })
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
  const always = (Object.keys(SHELVES) as Shelf[])
      .filter((shelf) => shelf !== 'season')
      // At nine in the morning, when there is breakfast
      .flatMap((shelf) => goodsOn(shelf, new Date('2027-02-01T09:00Z'))),
    seasonal = new Set<string>()
  for (let day = 0; day < 1500; day++) {
    const goods = goodsOn('season', new Date(Date.UTC(2026, 0, 1 + day)))
    // There is always something, and it fits on the small table.
    expect(goods.length).toBeGreaterThan(0)
    expect(goods.length).toBeLessThan(4)
    for (const name of goods) seasonal.add(name)
    for (const name of goodsOn('flowers', new Date(Date.UTC(2026, 0, 1 + day))))
      seasonal.add(name)
  }
  // The stalls of the feasts also sell what there is in the shops.
  expect([...new Set([...always, ...seasonal])].sort()).toEqual(
    Object.keys(GOODS).sort(),
  )
  for (const [name, rows] of Object.entries(PIXELS))
    expect(new Set(rows.map((row) => row.length)).size, name).toBe(1)
})

test.each([
  ['2026-12-31', ['rocket', 'gingerbread', 'doughnuts']],
  ['2027-01-01', ['rocket', 'gingerbread', 'doughnuts']],
  ['2027-01-20', ['doughnuts']],
  ['2026-12-24', ['presents', 'gingerbread']],
  ['2027-03-28', ['easterEggs']],
  ['2027-06-15', ['strawberries']],
  ['2027-10-31', ['pumpkins']],
])('on %s the shop has %s', (day, goods) => {
  expect(goodsOn('season', new Date(`${day}T12:00Z`))).toEqual(goods)
})

test('presents hold sweets, and food is eaten piece by piece', () => {
  const game = rich(1)
  expect(unwrap(game)).toBeNull()
  buy(game, 'presents')
  expect(countOf(game, 'presents')).toBe(1)
  expect(unwrap(game, () => 0)).toEqual(['chocolate', 3])
  expect(game.supplies).toEqual({ presents: 0 })
  expect([eat(game, 'chocolate'), eat(game, 'chocolate')]).toEqual([2, 1])
  expect([eat(game, 'chocolate'), eat(game, 'chocolate')]).toEqual([0, null])
  expect(readGame(JSON.parse(JSON.stringify(game)))).toEqual(game)
})

test('a gift counts once, however often the server tells of it', () => {
  const game = rich(1)
  expect(receive(game, 50)).toBe(50)
  expect(receive(game, 50)).toBe(0)
  expect(receive(game, 70)).toBe(20)
  // A late message from before.
  expect(receive(game, 50)).toBe(0)
  expect(balance(game)).toBe(80)
  expect(readGame(JSON.parse(JSON.stringify(game)))).toEqual(game)
})

test('a hot cocoa from the hut is in the pantry and is drunk', () => {
  const game = rich(1)
  expect(goodsOn('lake', new Date('2027-01-10Z'))).toEqual(['hotCocoa'])
  expect(buy(game, 'hotCocoa')).toBe(true)
  expect(balance(game)).toBe(8)
  expect(countOf(game, 'hotCocoa')).toBe(1)
  expect(eat(game, 'hotCocoa')).toBe(0)
  expect(readGame(JSON.parse(JSON.stringify(game)))).toEqual(game)
})
