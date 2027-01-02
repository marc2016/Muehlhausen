import { expect, test } from 'vitest'

import type { Cast } from './cast'
import { LONGEST, Shade, shadeOf } from './shade'

const WEST: Cast = { x: -1, y: 0, key: 'west' },
  EAST: Cast = { x: 1, y: 0, key: 'east' }

/** Is it dark at (x, y) of a square of 64 units? */
function look(draw: (shade: Shade) => void) {
  const shade = new Shade(0, 0, 64, 64)
  draw(shade)
  const c = shade.picture(64),
    { data } = c.getContext('2d')!.getImageData(0, 0, 64, 64)
  return (x: number, y: number) => data[(y * 64 + x) * 4 + 3] > 0
}

test('a wall throws its shadow to the side away from the sun', () => {
  const dark = look((s) => s.upright([30, 10], [30, 40], 15, WEST))
  expect(dark(20, 25)).toBe(true)
  expect(dark(38, 25)).toBe(false)
  expect(dark(5, 25)).toBe(false)
})

test('pieces side by side fit together', () => {
  const points: [number, number][] = [
      [100, 20],
      [150, 30],
      [140, 60],
    ],
    parts = [0, 64, 128].map((ox) => {
      const s = new Shade(ox, 0, 64, 64)
      s.hull(points)
      return s.picture(64).getContext('2d')!.getImageData(0, 0, 64, 64).data
    }),
    whole = new Shade(0, 0, 192, 192)
  whole.hull(points)
  const all = whole.picture(192).getContext('2d')!.getImageData(0, 0, 192, 64)
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 192; x++)
      expect(parts[x >> 6][(y * 64 + (x % 64)) * 4 + 3]).toBe(
        all.data[(y * 192 + x) * 4 + 3],
      )
})

test('the shadow of somebody begins at the feet and turns with the sun', () => {
  const side = (cast: Cast) => {
    const c = shadeOf(11, 29, cast),
      { width, height } = c,
      { data } = c.getContext('2d')!.getImageData(0, 0, width, height)
    // Pictures of those who move have two pixels for each unit.
    expect(width).toBe(c.w * 2)
    let sum = 0
    for (let i = 0; i < width * height; i++)
      if (data[i * 4 + 3]) sum += (i % width) - width / 2
    return sum
  }
  expect(side(EAST)).toBeGreaterThan(0)
  expect(side(WEST)).toBeLessThan(0)
  expect(LONGEST).toBeGreaterThan(29)
})
