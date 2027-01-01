import { expect, test } from 'vitest'

import type { PixelCanvas } from './pixels'
import { BEATS, spring, UP } from './springs'

const seen = (c: unknown) => (c as PixelCanvas).data
const NORTH = -Math.PI / 2
/** The pixel `x`, `y` units away from the middle of the pool. */
const at = ({ c, dx }: ReturnType<typeof spring>, x: number, y: number) => {
  const o = Math.round((c.h - 1 - UP + y) * 2) * c.width + (dx + x) * 2
  return [...seen(c).slice(o * 4, o * 4 + 4)]
}

test('the water of a spring moves, in every season', () => {
  for (const season of [
    'fruehling',
    'sommer',
    'herbst',
    'winter',
    'kahl',
  ] as const) {
    const pictures = Array.from({ length: BEATS }, (_, beat) =>
      seen(spring(season, NORTH, beat).c).join(),
    )
    expect(new Set(pictures).size).toBe(BEATS)
  }
})

test('there is blue water in the middle of the pool', () => {
  const [red, green, blue, alpha] = at(spring('sommer', NORTH, 0), 0, -1)
  expect(alpha).toBe(255)
  expect(blue).toBeGreaterThan(red)
  expect(green).toBeGreaterThan(red)
})

test('no stones lie where the brook leaves', () => {
  const north = spring('sommer', NORTH, 0),
    west = spring('sommer', Math.PI, 0)
  expect(at(north, 0, -17)[3]).toBe(0)
  expect(at(west, 0, -17)[3]).toBe(255)
})
