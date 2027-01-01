import { expect, test } from 'vitest'

import { Marked } from './marked'

test('only marked squares are in it, also with negative numbers', () => {
  const squares = new Marked(-10, 40)
  for (const n of [-10, -3, 0, 7, 29, 30, -11]) squares.add(n)
  const inside = Array.from({ length: 60 }, (_, i) => i - 20).filter((n) =>
    squares.has(n),
  )
  expect(inside).toEqual([-10, -3, 0, 7, 29])
})
