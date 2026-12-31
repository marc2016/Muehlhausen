import { expect, test } from 'vitest'

import { Marks } from '../marks/marks'
import { FLIGHT, flightOf, HAND } from './lanterns'

const at = { x: 4000, y: 3000 }

test('a lantern leaves the hand, rises with the wind and burns out', () => {
  const start = flightOf(at, 0)!
  expect(start.y).toBe(at.y - HAND)
  expect(Math.abs(start.x - at.x)).toBeLessThan(0.01)
  expect(start.size).toBe(1)
  let before = start
  for (let age = 1; age <= 30; age++) {
    const now = flightOf(at, age)!
    expect(now.y).toBeLessThan(before.y)
    // It never jumps.
    expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThan(20)
    before = now
  }
  const high = flightOf(at, 120)!
  expect(high.x).toBeGreaterThan(at.x + 200)
  expect(high.size).toBeLessThan(0.6)
  expect(high.seen).toBe(1)
  expect(flightOf(at, FLIGHT - 5)!.seen).toBeLessThan(0.3)
  expect(flightOf(at, FLIGHT)).toBeNull()
})

test('lanterns from different places take different ways', () => {
  const a = flightOf(at, 60)!,
    b = flightOf({ x: at.x + 1, y: at.y }, 60)!
  expect(Math.hypot(a.x - b.x - 1, a.y - b.y)).toBeGreaterThan(2)
})

test('many lanterns start in one place, and the marks last as long as the flight', () => {
  let now = 0
  const marks = new Marks(
    () => {},
    () => now,
  )
  for (let i = 0; i < 21; i++) marks.add('lantern', at.x, at.y, i % 6)
  expect(marks.all()).toHaveLength(20)
  now = FLIGHT * 1000 - 1
  expect(marks.all()).toHaveLength(20)
  now += 2
  expect(marks.all()).toHaveLength(0)
})
