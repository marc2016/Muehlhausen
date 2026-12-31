import { expect, test } from 'vitest'

import { stack } from './names'

const at = (x: number, y: number, wide = 60) => ({ x, y, wide })

test('names apart from each other stay above their players', () => {
  expect(stack([at(100, 100), at(200, 100), at(100, 130)])).toEqual([
    100, 100, 130,
  ])
})

test('names of players in one place stand in rows', () => {
  expect(stack([at(100, 100), at(100, 100), at(110, 95)])).toEqual([
    100, 86, 72,
  ])
})

test('a name that moves up does not cover a third one there', () => {
  expect(stack([at(100, 100), at(100, 87), at(120, 98)])).toEqual([100, 86, 72])
})
