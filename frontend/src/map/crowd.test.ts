import { expect, test } from 'vitest'

import type { Home } from './animals'
import { fewer, LIVELY } from './crowd'

const homes: Home[] = Array.from({ length: 3000 }, (_, i) => ({
  x: (i * 37) % 900,
  y: i,
  always: i % 100 === 0,
  make: () => [],
}))

test('some homes stay empty, always the same ones', () => {
  const lived = fewer(homes)

  expect(lived.length / homes.length).toBeGreaterThan(LIVELY - 0.05)
  expect(lived.length / homes.length).toBeLessThan(LIVELY + 0.05)
  expect(fewer(homes)).toEqual(lived)
  expect(fewer(homes, 1)).toHaveLength(homes.length)
})

test('herds and the stork nest are never left out', () => {
  expect(fewer(homes, 0)).toEqual(homes.filter((home) => home.always))
})
