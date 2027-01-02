import { expect, test } from 'vitest'

import { mk } from './art'
import type { Cast } from './cast'
import { Shade, shadeOf } from './shade'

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

/** Somebody with a hat that is wider to the right. */
function picture() {
  const [c, g] = mk(12, 30)
  g.fillRect(4, 0, 4, 30)
  g.fillRect(4, 0, 8, 4)
  return c
}

test('the shadow of somebody has their outline and turns with the sun', () => {
  const at = (cast: Cast, x: number, y: number) => {
    const { c, dx, dy } = shadeOf(picture(), 1, cast),
      i = Math.round((dx + x) * 2),
      j = Math.round((dy - 1 + y) * 2)
    if (i < 0 || j < 0 || i >= c.width || j >= c.height) return false
    return c.getContext('2d')!.getImageData(i, j, 1, 1).data[3] > 0
  }
  for (const [cast, side] of [
    [EAST, 1],
    [WEST, -1],
  ] as const) {
    expect(at(cast, side * 15, 0)).toBe(true)
    expect(at(cast, side * -5, 0)).toBe(false)
    // The hat is at the far end, to one side only, and nothing beside the body.
    expect(
      at(cast, side * 28, 5 * side) || at(cast, side * 28, -5 * side),
    ).toBe(true)
    expect(at(cast, side * 15, 5)).toBe(false)
    expect(at(cast, side * 15, -5)).toBe(false)
  }
})

test('what is wide stays along the picture', () => {
  const [bench, g] = mk(40, 12)
  g.fillRect(0, 0, 40, 12)
  const { c } = shadeOf(bench, 1, EAST)
  expect(c.w).toBeGreaterThan(44)
  expect(c.h).toBeLessThan(10)
})

test('somebody with an arm stretched out keeps their outline', () => {
  const [c, g] = mk(40, 30)
  g.fillRect(16, 0, 8, 30)
  g.fillRect(16, 12, 20, 2)
  const shade = shadeOf(c, 1, EAST).c,
    { data } = shade
      .getContext('2d')!
      .getImageData(0, 0, shade.width, shade.height)
  let dark = 0
  for (let i = 3; i < data.length; i += 4) if (data[i]) dark++
  expect(dark / (shade.width * shade.height)).toBeLessThan(0.65)
})

test('a shadow starts at the feet, also if the picture is empty below them', () => {
  const [c, g] = mk(40, 40)
  g.fillRect(16, 0, 8, 30)
  const f = shadeOf(c, 0, EAST)
  expect(f.under).toBe(10)
  expect(f.dx).toBeLessThan(2)
  expect(f.c.w).toBeLessThan(33)
  const { data, width } = f.c
    .getContext('2d')!
    .getImageData(0, 0, f.c.width, f.c.height)
  const row = Math.floor(f.c.height / 2)
  expect(
    data[(row * width + Math.round((f.dx + 2) * 2)) * 4 + 3],
  ).toBeGreaterThan(0)
})
