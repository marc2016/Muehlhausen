import { expect, test } from 'vitest'

import { drive, type Ground, type Motion } from './drive'
import { CAR } from './car'
import { Guide } from './guide'

/** A street that runs 20 degrees off the east, and a main road far away; in metres. */
const SLANT = (20 / 180) * Math.PI,
  street = [
    [0, 0],
    [Math.cos(SLANT) * 400, Math.sin(SLANT) * 400],
  ] as const,
  main = [
    [0, 500],
    [400, 500],
  ] as const,
  guide = new Guide([street], [main], 8)

const angleOf = ([x, y]: [number, number]) => Math.atan2(y, x)

test('a street leads whoever steers roughly along it, either way', () => {
  const [x, y] = [Math.cos(SLANT) * 100 * 8, Math.sin(SLANT) * 100 * 8]
  expect(angleOf(guide.along(x, y, 1, 0))).toBeCloseTo(SLANT)
  expect(angleOf(guide.along(x, y, -1, 0))).toBeCloseTo(SLANT - Math.PI)
  // The length of the push stays.
  expect(Math.hypot(...guide.along(x, y, 0.5, 0))).toBeCloseTo(0.5)
})

test('whoever steers across the street or is far from it is left alone', () => {
  const [x, y] = [Math.cos(SLANT) * 100 * 8, Math.sin(SLANT) * 100 * 8]
  expect(guide.along(x, y, 0, 1)).toEqual([0, 1])
  expect(guide.along(x, y, 1, -1)).toEqual([1, -1])
  expect(guide.along(x, y + 30 * 8, 1, 0)).toEqual([1, 0])
  expect(guide.along(x, y, 0, 0)).toEqual([0, 0])
})

test('beside the middle of the street it turns back towards it', () => {
  const [x, y] = [Math.cos(SLANT) * 100 * 8, Math.sin(SLANT) * 100 * 8],
    // Four metres to the right of the direction of the street
    right = guide.along(
      x - Math.sin(SLANT) * 32,
      y + Math.cos(SLANT) * 32,
      1,
      0,
    )
  expect(angleOf(right)).toBeLessThan(SLANT)
  expect(angleOf(right)).toBeGreaterThan(SLANT - 0.35)
})

test('only main roads are fast', () => {
  expect(guide.fast(200 * 8, 500 * 8)).toBe(true)
  expect(guide.fast(200 * 8, 506 * 8)).toBe(true)
  expect(guide.fast(Math.cos(SLANT) * 800, Math.sin(SLANT) * 800)).toBe(false)
})

const open: Ground = { blocked: () => false, road: () => true }
const run = (feel: boolean, fast: boolean, seconds: number, dy = 0) => {
  const at: Motion = { x: 0, y: 0, angle: 0, speed: 0 }
  for (let t = 0; t < seconds; t += 1 / 60)
    drive(
      open,
      at,
      CAR,
      1,
      dy,
      1 / 60,
      undefined,
      undefined,
      feel ? { fast: () => fast } : undefined,
    )
  return at
}

test('with help a car is slower in the village and as fast on a main road', () => {
  expect(run(false, false, 5).speed).toBeCloseTo(CAR.speed)
  expect(run(true, true, 5).speed).toBeCloseTo(CAR.speed)
  const calm = run(true, false, 5).speed
  expect(calm).toBeGreaterThan(CAR.speed * 0.6)
  expect(calm).toBeLessThan(CAR.speed * 0.75)
})

test('with help a small correction turns the car softly, and it still gets there', () => {
  // A tenth of a second towards a direction a little to the right
  const hard = run(false, true, 1.1, 0.2),
    soft = run(true, true, 1.1, 0.2),
    goal = Math.atan2(0.2, 1)
  expect(run(true, true, 3, 0.2).angle).toBeCloseTo(goal, 2)
  expect(hard.angle).toBeCloseTo(goal, 2)
  expect(soft.angle).toBeLessThanOrEqual(hard.angle + 1e-9)
})
