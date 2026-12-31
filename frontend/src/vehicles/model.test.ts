import { expect, test } from 'vitest'

import { type Model, prepare } from './model'

/** A model that counts how often it is asked what is where. */
function counting() {
  let asked = 0
  const model: Model = {
    length: 10,
    width: 6,
    height: 4,
    at: () => (asked++, undefined),
  }
  return { model, asked: () => asked }
}

test('a model gets ready piece by piece, and only once', () => {
  const { model, asked } = counting(),
    cells = (10 * 2 + 2) * (6 * 2 + 2) * (4 * 2)
  // The time is already over.
  expect(prepare(model, 0)).toBe(false)
  expect(asked()).toBe(0)
  let calls = 1
  while (!prepare(model, performance.now() + 0.01) && calls < 1e5) calls++
  expect(prepare(model, 0)).toBe(true)
  expect(asked()).toBe(cells)
})
