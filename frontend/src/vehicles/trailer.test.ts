import { expect, test } from 'vitest'

import {
  drive,
  follow,
  type Ground,
  type Motion,
  place,
  type Towed,
  wrap,
} from './drive'
import { TRACTOR } from './tractor'
import { TRAILER } from './trailer'

const open: Ground = { blocked: () => false, road: () => true }

function pair() {
  const tractor: Motion = { x: 0, y: 0, angle: 0, speed: 0 },
    towed: Towed = { at: { x: -99, y: 0, angle: 0, speed: 0 }, size: TRAILER }
  Object.assign(towed.at, follow(tractor, TRACTOR, towed))
  return { tractor, towed }
}
function go(
  ground: Ground,
  { tractor, towed }: ReturnType<typeof pair>,
  dx: number,
  dy: number,
  seconds: number,
) {
  for (let i = 0; i < seconds * 60; i++)
    drive(ground, tractor, TRACTOR, dx, dy, 1 / 60, towed)
}

test('the drawbar stays at the hitch in every curve', () => {
  const both = pair()

  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [-0.7, 0.7],
  ]) {
    go(open, both, dx, dy, 1.5)
    const [x, y] = place(both.tractor, TRACTOR.hitch!, 0),
      [a, b] = place(both.towed.at, TRAILER.eye!, 0)
    expect(Math.hypot(a - x, b - y)).toBeLessThan(0.01)
  }
})

test('the trailer turns later than the tractor and ends up behind it', () => {
  const both = pair()

  go(open, both, 1, 0, 2)
  go(open, both, 0, 1, 1)
  expect(both.towed.at.angle).toBeLessThan(both.tractor.angle - 0.2)

  go(open, both, 0, 1, 4)
  expect(both.towed.at.angle).toBeCloseTo(Math.PI / 2, 1)
})

test('goes straight back without folding up', () => {
  const both = pair()
  both.tractor.angle = 0.15
  Object.assign(both.towed.at, follow(both.tractor, TRACTOR, both.towed))

  go(open, both, -1, 0, 6)

  expect(both.towed.at.x).toBeLessThan(-150)
  expect(Math.abs(wrap(both.tractor.angle - both.towed.at.angle))).toBeLessThan(
    0.1,
  )
  expect(both.towed.at.angle).toBeCloseTo(0, 1)
})

test('backs the trailer around a corner', () => {
  const both = pair()

  go(open, both, -0.7, -0.7, 8)

  // It moves to the north-west, so its front points to the south-east.
  expect(both.towed.at.angle).toBeCloseTo(Math.PI / 4, 1)
})

test('stops when only the trailer meets an obstacle', () => {
  const both = pair(),
    wall: Ground = { ...open, blocked: (x) => x < -120 }

  go(wall, both, -1, 0, 4)

  expect(both.towed.at.x - TRAILER.length / 2).toBeGreaterThanOrEqual(-120)
  expect(both.tractor.x).toBeGreaterThan(-60)
})
