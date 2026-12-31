import { expect, test } from 'vitest'

import { Snow, snowfall } from './snow'

const MINUTE = 60_000

/** How hard it snows in each minute of some days from a date on. */
function days(from: string, count: number): number[] {
  const begin = Date.parse(`${from}T00:00Z`)
  return Array.from({ length: count * 24 * 60 }, (_, i) =>
    snowfall(new Date(begin + i * MINUTE)),
  )
}

test('snows now and then in winter, with pauses in between', () => {
  const winter = days('2026-12-01', 90),
    share = winter.filter((s) => s > 0).length / winter.length
  expect(share).toBeGreaterThan(0.25)
  expect(share).toBeLessThan(0.5)
  expect(winter.every((s) => s <= 1)).toBe(true)
  // Nobody waits for snow, or for its end, much longer than an hour.
  const longest = (is: (s: number) => boolean) =>
    winter.reduce(
      ([most, run], s) => {
        const now = is(s) ? run + 1 : 0
        return [Math.max(most, now), now]
      },
      [0, 0],
    )[0]
  expect(longest((s) => s === 0)).toBeLessThan(120)
  expect(longest((s) => s > 0)).toBeLessThan(30)
})

test('does not snow in the other seasons', () => {
  expect(days('2027-03-01', 275).every((s) => s === 0)).toBe(true)
})

test('begins and ends softly', () => {
  const begin = Date.parse('2027-01-10T00:00Z')
  let before = snowfall(new Date(begin))
  for (let s = 1; s < 24 * 3600; s++) {
    const now = snowfall(new Date(begin + s * 1000))
    expect(Math.abs(now - before)).toBeLessThan(0.02)
    before = now
  }
})

test('snows at the time that the README names', () => {
  for (const minute of [5, 6, 7])
    expect(snowfall(new Date(`2027-01-15T13:0${minute}Z`))).toBeGreaterThan(0.6)
})

const view = { x: 100, y: 50, w: 320, h: 200 }

function drawn(snow: Snow, at = view, strength = 1, grain = 1) {
  const all: [number, number, number][] = []
  snow.draw(at, grain, strength, 0.5, (x, y, w, _h, colour) => {
    // Each flake has one shade.
    if (colour !== 0xffffff) all.push([x, y, w])
  })
  return all
}

test('flakes fall, stay in view and are more in harder snow', () => {
  const snow = new Snow()
  snow.update(0, view, 1)
  const [, y] = drawn(snow)[0]
  snow.update(0.01, view, 1)
  expect(drawn(snow)[0][1]).not.toBe(y)
  for (let i = 0; i < 200; i++) snow.update(0.1, view, 1)
  for (const [x, y] of drawn(snow)) {
    expect(x).toBeGreaterThanOrEqual(view.x)
    expect(x).toBeLessThan(view.x + view.w + 1)
    expect(y).toBeGreaterThanOrEqual(view.y)
    expect(y).toBeLessThan(view.y + view.h + 1)
  }
  expect(drawn(snow, view, 0)).toHaveLength(0)
  expect(drawn(snow, view, 0.4).length).toBeLessThan(drawn(snow).length)
})

test('flakes do not move along with the player', () => {
  const snow = new Snow(() => 0.5)
  snow.update(0, view, 1)
  const [x] = drawn(snow)[0],
    moved = { ...view, x: view.x + 30 }
  snow.update(0, moved, 1)
  expect(drawn(snow, moved)[0][0]).toBeCloseTo(x)
})

test('a view from further away has as many flakes, only larger ones', () => {
  const snow = new Snow(),
    far = { ...view, w: view.w * 4, h: view.h * 4 }
  expect(drawn(snow, far, 1, 4)).toHaveLength(drawn(snow).length)
  expect(drawn(snow, far, 1, 4)[0][2]).toBe(drawn(snow)[0][2] * 4)
})
