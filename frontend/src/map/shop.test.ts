import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { SHELVES, STALLS } from '../play/goods'
import { doorsOf } from './houses'
import type { World } from './map'
import { fits } from './player'
import { Shop } from './shop'

const shop = new Shop(new Date('2026-12-31T12:00Z'))
const reached: [number, number][] = []
const seen = new Set<string>(),
  next = [[shop.door, shop.h - 2]]
while (next.length) {
  const [x, y] = next.pop()!,
    key = `${x},${y}`
  if (seen.has(key) || !fits(shop, x, y)) continue
  seen.add(key)
  reached.push([x, y])
  next.push([x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2])
}

test('the shops have an open door', () => {
  const world = JSON.parse(
      readFileSync('public/map/world.json', 'utf8'),
    ) as World,
    shops = world.buildings.filter((b) => b.shop)
  expect(shops.map((b) => b.shop)).toEqual([3, 1, 2, 7, 5, 4, 6, 8])
  for (const b of shops) {
    expect(b.back).toBeUndefined()
    expect(doorsOf(b)).toHaveLength(1)
    // No other house hides the front with its windows.
    const right = b.x + (doorsOf(b)[0] * 2) / 8,
      foot = b.y + b.h
    for (const o of world.buildings)
      if (o !== b && o.y + o.h > foot && o.y < foot + 4)
        expect(o.x + o.w <= b.x || o.x >= right).toBe(true)
  }
})

test('nothing in the shop stands in something else or in a wall', () => {
  for (const a of shop.stands) {
    expect(a.x).toBeGreaterThanOrEqual(0)
    expect(a.x + a.w).toBeLessThanOrEqual(shop.w)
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

test('every shelf can be reached, and nobody gets behind the counter', () => {
  expect(new Set(reached.map(([x, y]) => shop.reach(x, y)))).toEqual(
    // The hut at the lake, the shops in Unna, the farm shop, the pub, the restaurant, the pizzeria, the
    // stalls of the feasts and those at the sports ground are not in the shop.
    new Set([
      null,
      ...Object.keys(SHELVES).filter(
        (name) =>
          ![
            'lake',
            'stall',
            'harvest',
            'dairy',
            'larder',
            'pub',
            'taverna',
            'pizza',
            'tickets',
            'ice',
            'cafe',
            'books',
            'flowers',
            // In the supermarket of Unna
            'produce',
            'cooling',
            'deli',
            'staples',
            'snacks',
            'freezer',
            'beverages',
            'sushi',
            'juice',
            ...Object.keys(STALLS),
          ].includes(name),
      ),
    ]),
  )
  expect(shop.reach(shop.door, shop.h - 1)).toBeNull()
  expect(reached.some(([x, y]) => x > 47 && x < 110 && y < 44)).toBe(false)
  expect(reached.some(([, y]) => y > shop.h + 6)).toBe(true)
})
