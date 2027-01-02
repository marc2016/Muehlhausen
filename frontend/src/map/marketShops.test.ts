import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { BOOKS, isBook } from '../books/books'
import { bind, BUNCHES, isBunch } from '../flowers/flowers'
import { newGame, readGame } from '../play/game'
import { buy, countOf, goodsOn, nameOf, SHELVES } from '../play/goods'
import { litAt } from './lights'
import type { World } from './map'
import { Bistro, bistroFullness } from './bistro'
import { SportsHall, training } from './gym'
import { Market } from './marketRoom'
import { Bookshop, Florist, IceParlour } from './marketShops'
import { fits } from './player'
import type { Shop } from './shop'

const NOW = new Date('2027-01-10T12:00Z'),
  SHOPS = [
    ['ice cream parlour', new IceParlour(NOW), ['ice', 'cafe']],
    ['bookshop', new Bookshop(NOW), ['books']],
    ['florist', new Florist(NOW), ['flowers']],
    ['restaurant', new Bistro(NOW), ['bistro']],
    ['sports hall', new SportsHall(NOW), []],
    [
      'supermarket',
      new Market(NOW),
      [
        'bakery',
        'juice',
        'deli',
        'hot',
        'sushi',
        'cooling',
        'produce',
        'season',
        'staples',
        'snacks',
        'freezer',
        'beverages',
      ],
    ],
  ] as const
const world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World

/** Everywhere one can walk from the door. */
function walked(shop: Shop) {
  const seen = new Set<string>(),
    next = [[shop.door, shop.h - 2]]
  while (next.length) {
    const [x, y] = next.pop()!,
      key = `${x},${y}`
    if (seen.has(key) || !fits(shop, x, y)) continue
    seen.add(key)
    next.push([x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2])
  }
  return [...seen].map((key) => key.split(',').map(Number))
}

test('four shops stand at the market place of Unna', () => {
  const shops = world.buildings.filter((b) => b.shop! > 3 && b.shop! < 8)
  expect(shops.map((b) => b.shop).sort()).toEqual([4, 5, 6, 7])
  for (const b of shops)
    expect(Math.hypot(b.x + b.w / 2 + 2525, b.y + b.h - 1690)).toBeLessThan(45)
})

test.each(SHOPS)(
  'every shelf of the %s can be reached',
  (name, shop, shelves) => {
    const places = walked(shop),
      // In the supermarket the counters stand further to the right.
      counter = name === 'supermarket' ? 208 : shop.door
    expect(new Set(places.map(([x, y]) => shop.reach(x, y)))).toEqual(
      new Set([null, ...shelves]),
    )
    expect(shop.reach(shop.door, shop.h - 1)).toBeNull()
    // Nobody gets behind the counter, and out one gets.
    if (shelves.length)
      expect(
        places.some(([x, y]) => Math.abs(x - counter) < 20 && y < 44),
      ).toBe(false)
    expect(places.some(([, y]) => y > shop.h + 6)).toBe(true)
  },
)

test.each(SHOPS)('nothing in the %s stands in something else', (_, shop) => {
  for (const a of shop.stands) {
    expect(a.x).toBeGreaterThanOrEqual(0)
    expect(a.x + a.w).toBeLessThanOrEqual(shop.w)
    expect(a.draw().w).toBeLessThanOrEqual(a.w)
    for (const b of shop.stands)
      if (a !== b)
        expect(
          a.x < b.x + b.w &&
            b.x < a.x + a.w &&
            a.y - a.d < b.y &&
            b.y - b.d < a.y,
        ).toBe(false)
  }
})

test('there are two kinds of flowers on every day, and a bunch makes a bouquet', () => {
  const sold = new Set<string>()
  for (let day = 0; day < 365; day++) {
    const names = goodsOn('flowers', new Date(Date.UTC(2027, 0, 1 + day)))
    expect(names.length).toBeGreaterThan(1)
    for (const name of names) sold.add(name)
  }
  expect([...sold].sort()).toEqual(Object.keys(BUNCHES).sort())
  const game = newGame(),
    [name] = goodsOn('flowers', NOW)
  game.errands.done = [1, 0, 0]
  expect(isBunch(name) && buy(game, name)).toBe(true)
  expect(nameOf(name)).toBe('Bund Tulpen')
  expect(countOf(game, name)).toBe(5)
  expect(bind(game)).toBe(true)
  expect(game.bouquet).toEqual(Array(5).fill('tulip'))
})

test('a book is bought once and is still there after loading', () => {
  const game = newGame()
  game.errands.done = [3, 0, 0]
  const books = goodsOn('books', NOW)
  expect(books.every(isBook)).toBe(true)
  expect(books).toHaveLength(Object.keys(BOOKS).length)
  expect([buy(game, 'starBook'), buy(game, 'starBook')]).toEqual([true, false])
  expect(readGame(JSON.parse(JSON.stringify(game)))!.shop!.gear).toEqual([
    'starBook',
  ])
  expect(nameOf('starBook')).toBe(BOOKS.starBook.title)
  expect(SHELVES.books).toBe('Bücher')
})

test('on Sundays the ice cream parlour has its lights on, and the bookshop not', () => {
  const on = (shop: number, time: string) => {
    const id = world.buildings.findIndex((b) => b.shop === shop)
    return (litAt(world.buildings[id], id, Date.parse(time)) as boolean[])[0]
  }
  expect(on(4, '2026-07-12T15:00Z')).toBe(true)
  expect(on(5, '2026-07-12T15:00Z')).toBe(false)
  expect(on(5, '2026-07-13T15:00Z')).toBe(true)
  expect(on(4, '2026-07-12T23:00Z')).toBe(false)
})

test('the restaurant serves breakfast until noon, and guests come and go', () => {
  const at = (time: string) => new Date(`2027-01-12T${time}Z`)
  expect(goodsOn('bistro', at('09:00'))).toContain('breakfast')
  expect(goodsOn('bistro', at('12:00'))).not.toContain('breakfast')
  expect(goodsOn('bistro', at('19:00'))).toContain('burger')
  expect(new Bistro(at('04:00')).folk()).toEqual([])
  expect(new Bistro(at('19:00')).folk().length).toBeGreaterThan(8)
  expect(bistroFullness(at('19:00'))).toBeGreaterThan(
    bistroFullness(at('15:00')),
  )
})

test('guests of the restaurant sit on chairs, and nobody walks through them', () => {
  const bistro = new Bistro(NOW)
  for (const { x, y } of bistro.seats)
    expect(bistro.blocked(x, y - 2) || bistro.blocked(x, y + 8), `${x}`).toBe(
      true,
    )
})

test('the sports hall can be entered, and somebody trains there by day', () => {
  const halls = world.buildings.filter(({ town }) => town?.kind === 'gym'),
    main = halls.filter(({ door }) => door)
  expect(halls).toHaveLength(3)
  expect(main).toHaveLength(1)
  expect(main[0].town!.sign).toBe('SPORTHALLE')
  const at = (time: string) => new Date(`2027-01-12T${time}Z`)
  expect([training(at('10:00')), training(at('23:00'))]).toEqual([true, false])
  expect(new SportsHall(at('10:00')).stands.length).toBeGreaterThan(
    new SportsHall(at('23:00')).stands.length,
  )
})
