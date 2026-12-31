import { expect, test } from 'vitest'

import { tufts } from './art'
import { grow, HEDGES } from './hedges'

const heights = (clumps: { y: number; r: number; low: boolean }[]) =>
  clumps.filter((c) => !c.low).map((c) => c.y - c.r)

test('a hedge grows on without a gap or a step from piece to piece', () => {
  const [pieces] = grow([
    [
      [100, 200],
      [112, 200],
      [124, 201],
      [130, 212],
    ],
  ])
  const tops = pieces.flatMap((p) => p.own).filter((c) => !c.low)

  expect(pieces).toHaveLength(3)
  for (let i = 1; i < tops.length; i++) {
    const [a, b] = [tops[i - 1], tops[i]]
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(a.r)
  }
  expect(tops[0].x).toBe(100)
  expect(tops[tops.length - 1].x).toBe(130)
})

test('the top of a hedge is uneven, and the same whenever it is laid out', () => {
  const line: [number, number][] = [
      [100, 200],
      [160, 200],
      [220, 200],
    ],
    tops = heights(grow([line])[0].flatMap((p) => p.own))

  expect(new Set(tops.map((y) => y.toFixed(1))).size).toBeGreaterThan(5)
  expect(heights(grow([line])[0].flatMap((p) => p.own))).toEqual(tops)
})

test('hedges that meet are one plant, others differ', () => {
  const corner = grow([
    [
      [100, 200],
      [160, 200],
    ],
    [
      [160, 200],
      [160, 260],
    ],
  ])
  expect(corner[0][0].plant).toBe(corner[1][0].plant)

  const apart = grow(
    Array.from({ length: 60 }, (_, i): [number, number][] => [
      [i * 100, 0],
      [i * 100 + 40, 0],
    ]),
  )
  expect(new Set(apart.map(([p]) => p.plant.kind)).size).toBe(
    Object.keys(HEDGES).length,
  )
})

test('the leaves of boxes side by side fit together', () => {
  const whole = tufts(-20, 7, 60, 30, 5, 3),
    right = tufts(10, 7, 30, 30, 5, 3)

  for (let y = 0; y < 30; y++)
    expect(right.shade.slice(y * 30, y * 30 + 30)).toEqual(
      whole.shade.slice(y * 60 + 30, y * 60 + 60),
    )
})
