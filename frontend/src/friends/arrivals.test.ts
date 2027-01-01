import { expect, test } from 'vitest'

import { Arrivals } from './arrivals'

test('only those who come later have just come', () => {
  const arrivals = new Arrivals()
  expect(arrivals.update(0, [1])).toEqual([])
  expect(arrivals.update(1, [1, 2])).toEqual([2])
  expect(arrivals.update(2, [1, 2])).toEqual([])
})

test('a lost connection is no arrival, neither theirs nor the own', () => {
  const arrivals = new Arrivals()
  arrivals.update(0, [1])
  arrivals.update(10, [])
  expect(arrivals.update(20, [1])).toEqual([])
  arrivals.update(30, [])
  expect(arrivals.update(300, [1])).toEqual([1])
  arrivals.reset()
  expect(arrivals.update(900, [1, 2])).toEqual([])
})
