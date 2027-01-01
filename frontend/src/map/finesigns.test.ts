import { expect, test, vi } from 'vitest'
import { fineSign, fineSigns } from './finesigns'
import { SIGNS } from './signs'

test('the signs with small figures have pixels half as large as others', () => {
  vi.stubGlobal('document', undefined)
  expect(fineSigns).toEqual([
    'right_first',
    'children',
    'walkers',
    'works_sign',
    'crossing',
    'living_street',
  ])
  for (const kind of fineSigns) {
    const { c, dx } = fineSign(kind)
    expect(SIGNS[kind]).toBeUndefined()
    expect(c.width).toBe(c.w * 4)
    expect(c.height).toBe(c.h * 4)
    expect(dx).toBe(c.w / 2)
    const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
    // The dark edge has room all around.
    const columns = Array.from({ length: c.width }, (_, x) =>
      Array.from(
        { length: c.height },
        (_, y) => data[(y * c.width + x) * 4 + 3],
      ),
    ).map((column) => column.some(Boolean))
    expect(columns[0]).toBe(false)
    expect(columns.at(-1)).toBe(false)
    expect(columns[3]).toBe(true)
  }
  vi.unstubAllGlobals()
})

test('the X of right before left is the same on both sides', () => {
  vi.stubGlobal('document', undefined)
  const { c } = fineSign('right_first'),
    { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height),
    dark = (x: number, y: number) =>
      [0, 1, 2].every((i) => data[(y * c.width + x) * 4 + i] < 60)
  // The triangle alone; the post has its light from one side.
  for (let y = 0; y < 62; y++)
    for (let x = 0; x < c.width / 2; x++)
      expect(dark(x, y), `${x}, ${y}`).toBe(dark(c.width - 1 - x, y))
  vi.unstubAllGlobals()
})
