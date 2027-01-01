import { readFileSync } from 'node:fs'

import { expect, test, vi } from 'vitest'

import { fetchGround, IMAGES } from './files'
import { png } from './png'
import { between, bytesOf, pixelOf, squares, type Squares } from './squares'

vi.stubGlobal('fetch', (file: string) =>
  Promise.resolve(new Response(readFileSync(file))),
)
const ground = await fetchGround(
    IMAGES.map((name) => `public/map/${name}.png`),
  ),
  { width, height } = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as { width: number; height: number }

test.each<[string, Squares, string, number, number]>([
  ['land', ground.land, 'land', 2, 0],
  ['water', ground.edges[0], 'edges', 1, 0],
  ['asphalt', ground.edges[1], 'edges', 1, 1],
  ['dirt', ground.edges[2], 'edges', 1, 2],
  ['pavements', ground.walks, 'walks', 1, 0],
])(
  'every number of %s comes back as it is in the file',
  (_, kept, file, fine, channel) => {
    const all = png(`public/map/${file}.png`)
    let wrong = 0
    for (let j = 0, n = channel; j < height * fine; j++)
      for (let i = 0; i < width * fine; i++, n += 4)
        if (pixelOf(kept, i, j) !== all[n]) wrong++
    expect(wrong).toBe(0)
  },
  30_000,
)

test('the ground of the whole map takes little memory', () => {
  const { heights, ...rest } = ground
  expect(bytesOf({ ...rest, heights: heights.slice(0, 0) })).toBeLessThan(20e6)
})

test('blends across the edges of squares', () => {
  const wide = 40,
    all = new Uint8ClampedArray(wide * wide).map(
      (_, n) => (n % wide) * 2 + Math.floor(n / wide) * 3,
    ),
    kept = squares(all, wide, wide, true)
  for (const [u, v] of [
    [15.5, 3],
    [15.25, 15.75],
    [31.5, 16],
    [38.9, 38.9],
  ])
    expect(between(kept, u, v)).toBeCloseTo(u * 2 + v * 3)
})

test('a map that is the same everywhere is kept as one square', () => {
  const kept = squares(new Uint8ClampedArray(64 * 64).fill(255), 64, 64, false)
  expect(kept.data).toHaveLength(16 * 16)
  expect(kept.from).toHaveLength(16)
})
