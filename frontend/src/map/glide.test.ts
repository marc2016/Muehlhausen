import { expect, test } from 'vitest'

import { Glide } from './glide'

function drive(glide: Glide, seconds: number, speed: number, most = 8) {
  const widths = [glide.wide]
  for (let t = 0; t < seconds; t += 1 / 60) {
    glide.update(1 / 60, speed, most)
    widths.push(glide.wide)
  }
  return widths
}

test('a fast car sees more, in small steps', () => {
  const widths = drive(new Glide(), 8, 200)
  expect(widths.at(-1)).toBeCloseTo(1.7)
  for (let i = 1; i < widths.length; i++) {
    expect(widths[i]).toBeGreaterThanOrEqual(widths[i - 1])
    expect(widths[i] - widths[i - 1]).toBeLessThan(0.02)
  }
})

test('the view comes back more slowly and ends exactly where it was', () => {
  const glide = new Glide(),
    out = drive(glide, 12, 200),
    back = drive(glide, 12, 0),
    half = (widths: number[], done: (w: number) => boolean) =>
      widths.findIndex(done)
  expect(half(back, (w) => w < 1.35)).toBeGreaterThan(
    half(out, (w) => w > 1.35),
  )
  expect(glide.wide).toBe(1)
})

test('slow driving changes nothing, backwards counts like forwards', () => {
  expect(drive(new Glide(), 5, 30).at(-1)).toBe(1)
  expect(drive(new Glide(), 5, -150)).toEqual(drive(new Glide(), 5, 150))
})

test('it stays within twice as much and the furthest step', () => {
  expect(drive(new Glide(), 12, 900).at(-1)).toBe(2)
  const glide = new Glide()
  drive(glide, 12, 200)
  glide.update(1 / 60, 200, 1)
  expect(glide.wide).toBe(1)
})
