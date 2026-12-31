import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { M, type World } from './map'
import { below, spans } from './viaduct'

const { viaducts } = JSON.parse(
  readFileSync('public/map/world.json', 'utf8'),
) as World

test('a deck is cut into pieces without gaps', () => {
  for (const pair of viaducts!) {
    const parts = spans(pair)
    expect(parts[0].x).toBe(parts[0].from)
    parts
      .slice(1)
      .forEach((s, i) => expect(s.x).toBe(parts[i].x + parts[i].w))
    const last = parts.at(-1)!
    expect(last.x + last.w).toBe(last.to)
    for (const s of parts) expect(s.w).toBeLessThanOrEqual(256)
  }
})

test('tells who is below the deck', () => {
  const [north, south] = viaducts![0],
    [s] = spans(viaducts![0]),
    x = s.from + 100
  expect(below(s, x, s.north(x))).toBe(true)
  expect(below(s, x, s.south(x))).toBe(true)
  expect(below(s, x, s.north(x) - 20 * M)).toBe(false)
  expect(below(s, x, s.south(x) + 20 * M)).toBe(false)
  expect(below(s, s.from - 1, s.north(s.from))).toBe(false)
  expect(north.length).toBeGreaterThan(1)
  expect(south.length).toBeGreaterThan(1)
})
