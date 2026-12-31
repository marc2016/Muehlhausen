import { describe, expect, test } from 'vitest'

import { gameSize } from './screen'

describe('Size of the game', () => {
  test('has one pixel for every pixel of the screen', () => {
    const box = { clientWidth: 390, clientHeight: 844 }
    expect(gameSize(box, 3)).toEqual({ width: 1170, height: 2532, zoom: 1 / 3 })
  })

  test('is whole at any zoom of the browser', () => {
    const { width, height } = gameSize(
      { clientWidth: 1093, clientHeight: 615 },
      1.25,
    )
    expect([width, height]).toEqual([1366, 769])
  })

  test('is never empty, because the graphics card refuses that', () => {
    const { width, height } = gameSize({ clientWidth: 0, clientHeight: 0 }, 2)
    expect([width, height]).toEqual([1, 1])
  })
})
