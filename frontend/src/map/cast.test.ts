import { expect, test } from 'vitest'

import { clearness, lengthOf, sunCast } from './cast'
import { sunAt } from './sun'

const at = (time: string) => new Date(`${time}:00Z`)

test('the sun goes from the east over the south to the west', () => {
  expect(sunAt(at('2026-06-21T07:00')).azimuth).toBeCloseTo(72, -1)
  const noon = sunAt(at('2026-06-21T13:30'))
  expect(Math.abs(noon.azimuth - 180)).toBeLessThan(3)
  expect(noon.height).toBeGreaterThan(61)
  expect(sunAt(at('2026-06-21T19:00')).azimuth).toBeGreaterThan(260)
  expect(sunAt(at('2026-12-21T12:30')).height).toBeLessThan(16)
})

test('shadows fall away from the sun', () => {
  const morning = sunCast(at('2026-07-10T08:00'))!,
    noon = sunCast(at('2026-07-10T13:30'))!,
    evening = sunCast(at('2026-07-10T19:00'))!
  expect(morning.x).toBeLessThan(-0.5)
  expect(evening.x).toBeGreaterThan(0.5)
  // The sun is in the south, so they point up the picture.
  expect(Math.abs(noon.x)).toBeLessThan(0.1)
  expect(noon.y).toBeLessThan(0)
  expect(new Set([morning, noon, evening].map(({ key }) => key)).size).toBe(3)
  expect(sunCast(at('2026-07-10T23:59'))).toBeNull()
})

test('they are long in winter but never much longer than the thing is high', () => {
  const long = (time: string) => {
    const { x, y } = sunCast(at(time))!
    return Math.hypot(x, y)
  }
  expect(long('2026-12-21T12:30')).toBeGreaterThan(
    1.5 * long('2026-06-21T13:30'),
  )
  expect(lengthOf(0)).toBeLessThan(1.25)
})

test('clouds and dusk take them away', () => {
  expect(clearness(40, 0)).toBe(1)
  expect(clearness(40, 0.35)).toBeLessThan(0.7)
  expect(clearness(40, 1)).toBe(0)
  expect(clearness(-3, 0)).toBe(0)
  expect(clearness(3, 0)).toBeGreaterThan(0)
})
