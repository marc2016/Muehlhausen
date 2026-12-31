import { expect, test } from 'vitest'

import { mk, R } from './art'
import { beneath } from './beneath'
import type { GameMap } from './map'

/** Water everywhere, and a bridge from x = 100 to x = 120. */
const map = {
  water: () => -9,
  toDeck: (x: number) => Math.abs(x - 110) - 10,
  toDeckLine: (x: number) => Math.abs(x - 110) - 10,
} as unknown as GameMap

const picture = () => {
  const [c, g] = mk(10, 4)
  R(g, 0, 0, 10, 4, '#ffffff')
  return c
}
const shades = (x: number) => {
  const c = beneath(map, picture(), x, 0)
  if (!c) return null
  const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, 1)
  return Array.from({ length: c.width }, (_, i) =>
    data[i * 4 + 3] ? data[i * 4] : -1,
  )
}

test('away from bridges a picture stays as it is', () => {
  const c = picture()
  expect(beneath(map, c, 0, 0)).toBe(c)
})

test('what is below a bridge does not show, and its shadow lies beside it', () => {
  const seen = shades(92)!
  expect(seen[0]).toBe(255)
  expect(seen[10]).toBeLessThan(200)
  expect(seen[10]).toBeGreaterThan(0)
  expect(seen[19]).toBe(-1)
  // On the other side it comes out with its front first.
  const out = shades(114)!
  expect(out[0]).toBe(-1)
  expect(out[19]).toBeGreaterThan(0)
})

test('in the middle nothing of it shows', () => {
  expect(shades(105)).toBeNull()
})
