import { expect, test } from 'vitest'

import { fall, height, jump, type Obstacles, type Walker, walk } from './player'

const free: Obstacles = { blocked: () => false },
  someone = (): Walker => ({ x: 0, y: 0, side: 0, step: 0 })

/** Holds the key for a jump for a second and counts the jumps. */
function hop(man: Walker, dx: number, map = free) {
  let jumps = 0,
    top = 0
  for (let i = 0; i < 60; i++) {
    if (!man.air) jumps++
    jump(man)
    fall(man, 1 / 60)
    walk(map, man, dx, 0, 1 / 60)
    top = Math.max(top, height(man))
  }
  return { jumps, top }
}

test('someone jumps up and comes down in the same place', () => {
  const man = someone()
  jump(man)
  fall(man, 0.2)
  expect(height(man)).toBeGreaterThan(9)
  // A second press in the air changes nothing.
  jump(man)
  fall(man, 0.3)
  expect(height(man)).toBe(0)
  expect(man).toMatchObject({ x: 0, y: 0 })
})

test('there is a pause between two jumps', () => {
  expect(hop(someone(), 0).jumps).toBe(2)
})

test('a jump goes on in the direction of walking, but not through a fence', () => {
  const man = someone()
  hop(man, 1)
  expect(man.x).toBeCloseTo(78)
  const stopped = someone()
  hop(stopped, 1, { blocked: (x: number) => x > 30 })
  expect(stopped.x).toBeLessThanOrEqual(25)
  expect(stopped.x).toBeGreaterThan(20)
})
