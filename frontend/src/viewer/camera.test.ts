import { expect, test } from 'vitest'

import { coarseFor, inside, zoomed } from './camera'

const size = { w: 400, h: 800 },
  map = { left: -960, right: 2176, bottom: 2560 }

test('zooming keeps the place below the fingers', () => {
  const before = { x: 500, y: 700, zoom: 4 },
    after = zoomed(before, 2, 100, -60, size, map)
  expect(after.zoom).toBe(8)
  expect(after.x + 100 / after.zoom).toBeCloseTo(500 + 100 / 4)
  expect(after.y - 60 / after.zoom).toBeCloseTo(700 - 60 / 4)
})

test('the middle stays on the map, and the map in view', () => {
  expect(inside({ x: -5000, y: 9000, zoom: 0.001 }, size, map)).toEqual({
    x: -960,
    y: 2560,
    zoom: 400 / 3136,
  })
  expect(inside({ x: 0, y: 0, zoom: 900 }, size, map).zoom).toBe(32)
})

test('the pieces get finer towards the ground', () => {
  expect([0.3, 2, 5, 10, 40].map(coarseFor)).toEqual([
    undefined,
    undefined,
    4,
    2,
    1,
  ])
})
