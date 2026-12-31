import { expect, test } from 'vitest'

import { blend } from './reduce'
import { zooms } from './zoom'

test.each([
  ['a desktop', 1280, 720, 1],
  ['a large desktop', 2560, 1440, 1],
  ['a notebook with fine pixels', 2880, 1800, 2],
  ['a phone', 1170, 2532, 3],
])('shows a whole field on %s, in whole pixels', (_name, w, h, ratio) => {
  const steps = zooms(w, h, ratio),
    metres = steps.map(
      ({ coarse, size }) => ((Math.max(w, h) / size) * coarse) / 16,
    )

  expect(metres.at(-1)).toBeGreaterThanOrEqual(300)
  expect(metres.at(-1)).toBeLessThan(600)
  for (const [i, { coarse, size }] of steps.entries()) {
    expect(Number.isInteger(size)).toBe(true)
    expect(Number.isInteger(Math.log2(coarse))).toBe(true)
    if (i) expect(metres[i]).toBeCloseTo(metres[i - 1] * 2)
  }
})

test('blends colours, keeps edges hard and shadows faint', () => {
  const red = [200, 0, 0, 255],
    blue = [0, 0, 200, 255],
    none = [0, 0, 0, 0],
    shade = [0, 0, 0, 60],
    rows = [
      [red, blue, red, none, shade, shade],
      [red, blue, none, none, shade, shade],
    ],
    { data, w, h } = blend(new Uint8ClampedArray(rows.flat(2)), 6, 2, 2)

  expect([w, h]).toEqual([3, 1])
  expect([...data.slice(0, 4)]).toEqual([100, 0, 100, 255])
  // One pixel of four is too little to be seen.
  expect(data[7]).toBe(0)
  expect(data[11]).toBe(60)
})
