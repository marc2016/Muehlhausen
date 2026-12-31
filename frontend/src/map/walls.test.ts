import { expect, test } from 'vitest'

import { build, join, look, straighten } from './walls'

type Point = [number, number]

/** All that is seen of walls at every half unit, by the piece that shows it. */
const seen = (lines: Point[][], [x0, y0, x1, y1]: number[]) => {
  const { wall } = build('low_wall', lines)[0],
    hits = []
  for (let y = y0; y < y1; y += 0.5)
    for (let x = x0; x < x1; x += 0.5)
      hits.push({ x, y, hit: look(wall.kind, wall.segments, x, y) })
  return hits
}

test('a corner that the map cuts off is closed, a gate stays open', () => {
  const [a, b, c] = join([
    [
      [0, 0],
      [10, 0],
    ],
    [
      [11.5, 0],
      [11.5, 8],
    ],
    [
      [11.5, 11],
      [11.5, 20],
    ],
  ])

  expect(a[a.length - 1]).toEqual(b[0])
  expect(b[b.length - 1]).toEqual([11.5, 8])
  expect(c).toHaveLength(2)
})

test('a wall has no gap and one height from piece to piece', () => {
  const all = seen(
    [
      [
        [0, 0],
        [12, 0],
        [24, 0],
        [36, 0],
      ],
    ],
    [0.25, -12.25, 36, 4],
  )
  const columns = new Map<number, number[]>()
  for (const { x, y, hit } of all)
    if (hit) columns.set(x, [...(columns.get(x) ?? []), y])

  expect(columns.size).toBe(72)
  const [first] = columns.values()
  for (const column of columns.values()) expect(column).toEqual(first)
  expect(new Set(all.flatMap(({ hit }) => hit?.piece ?? [])).size).toBe(3)
})

test('walls that meet or cross are one wall', () => {
  const pieces = build('low_wall', [
    [
      [0, 0],
      [40, 0],
    ],
    [
      [40, 0],
      [40, 40],
    ],
    [
      [20, 4],
      [20, 40],
    ],
    [
      [200, 0],
      [240, 0],
    ],
  ])

  expect(pieces[1].wall).toBe(pieces[0].wall)
  expect(pieces[2].wall).toBe(pieces[0].wall)
  expect(pieces[3].wall).not.toBe(pieces[0].wall)
})

test('bends that come from rounding are taken out, real ones stay', () => {
  expect(
    straighten([
      [0, 0],
      [12, 0.7],
      [24, 0],
      [24, 12],
    ]),
  ).toEqual([
    [0, 0],
    [12, 0],
    [24, 0],
    [24, 12],
  ])
})

test('the opening of a pipe is in the middle of its wall, on the side of the water', () => {
  const at = (line: Point[], x: number, y: number) => {
    const { wall } = build('culvert', [line])[0],
      hit = look(wall.kind, wall.segments, x, y)!
    return wall.kind.front(hit.u, hit.z!, x, y, hit.across > 0)
  }
  // Eastwards the left side is the one that the player sees, westwards the far one.
  const east: Point[] = [
      [0, 0],
      [16, 0],
      [32, 0],
    ],
    dark = '#12181f'

  expect(at(east, 16.25, -2.25)).toBe(dark)
  expect(at(east, 6.25, -2.25)).not.toBe(dark)
  expect(at([...east].reverse(), 16.25, -2.25)).not.toBe(dark)
})
