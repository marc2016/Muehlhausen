import { expect, test } from 'vitest'

import { inside, RISE } from './look'

const view = { w: 200, h: 100 },
  map = { left: 0, right: 1000, h: 800 }

test('the view goes everywhere on the map', () => {
  expect(inside(500, 400, view, map)).toEqual({ x: 500, y: 400 })
})

test.each([
  ['the upper left corner', -50, -50, 0, 0],
  ['the lower right corner', 2000, 2000, 800, 700],
])('it stops at %s', (_name, x, y, left, top) => {
  const at = inside(x, y, view, map)
  expect(at.x - view.w / 2).toBe(left)
  expect(at.y - RISE - view.h / 2).toBe(top)
})
