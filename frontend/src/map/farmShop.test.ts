import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { balance, buy, countOf, goodsOn, SHELVES } from '../play/goods'
import { newGame } from '../play/game'
import { FarmShop } from './farmShop'
import type { World } from './map'
import { fits } from './player'

const shop = new FarmShop(new Date('2026-10-10T12:00Z')),
  seen = new Set<string>(),
  next = [[shop.door, shop.h - 2]]
while (next.length) {
  const [x, y] = next.pop()!,
    key = `${x},${y}`
  if (seen.has(key) || !fits(shop, x, y)) continue
  seen.add(key)
  next.push([x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2])
}
const reached = [...seen].map((key) => key.split(',').map(Number))

test('the farm has a shop and no stall any more', () => {
  const world = JSON.parse(
      readFileSync('public/map/world.json', 'utf8'),
    ) as World,
    kinds = world.things.map(([kind]): string => kind)
  expect(world.buildings[130]).toMatchObject({ shop: 3, x: 855, y: 630 })
  expect(kinds).not.toContain('farm_stall')
})

test('every shelf of the farm shop can be reached, and nobody gets behind the counter', () => {
  expect(new Set(reached.map(([x, y]) => shop.reach(x, y)))).toEqual(
    new Set([null, 'dairy', 'larder', 'stall', 'harvest']),
  )
  expect(shop.reach(shop.door, shop.h - 1)).toBeNull()
  expect(reached.some(([x, y]) => x > 50 && x < 102 && y < 42)).toBe(false)
  expect(reached.some(([, y]) => y > shop.h + 6)).toBe(true)
})

test('nothing in the farm shop stands in something else or in a wall', () => {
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

test('the farm shop sells fruit of the season, and ice cream', () => {
  const on = (day: string) => goodsOn('harvest', new Date(`${day}T12:00Z`))
  expect(on('2026-10-10')).toContain('pumpkins')
  expect(on('2026-06-10')).toContain('strawberries')
  expect(on('2027-01-10')).toHaveLength(5)
  const game = newGame()
  game.errands.done = [1, 0, 0]
  expect(goodsOn('dairy', new Date())).toContain('iceCream')
  const before = balance(game)
  expect(buy(game, 'iceCream')).toBe(true)
  expect([balance(game), countOf(game, 'iceCream')]).toEqual([before - 2, 1])
  expect(SHELVES.stall).toBe('Verkaufen')
})
