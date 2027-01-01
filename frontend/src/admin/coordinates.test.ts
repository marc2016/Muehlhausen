import { expect, test } from 'vitest'

import { M } from '../map/map'
import { metresText, tapped } from './coordinates'

const view = { x: -200, y: 100, w: 400, h: 800 }

test('a short tap names the place below the finger', () => {
  expect(tapped({ time: 90, way: 3, u: 0.25, v: 0.5 }, view)).toEqual({
    x: -100,
    y: 500,
  })
})

test('steering and dragging name no place', () => {
  expect(tapped({ time: 900, way: 3, u: 0.5, v: 0.5 }, view)).toBeUndefined()
  expect(tapped({ time: 90, way: 40, u: 0.5, v: 0.5 }, view)).toBeUndefined()
})

test('coordinates are whole metres, left of the origin below zero', () => {
  expect(metresText({ x: 663.4 * M, y: 562.6 * M })).toBe('x 663  y 563')
  expect(metresText({ x: -120 * M, y: -0.2 * M })).toBe('x -120  y 0')
})
