import { expect, test } from 'vitest'

import {
  clouded,
  drift,
  flashOf,
  nameOf,
  ownWeather,
  strikeAt,
  type Weather,
  weatherAt,
} from './weather'

const MINUTE = 60_000,
  clear: Weather = { rain: 0, snow: 0, grey: 0, storm: 0, wet: 0 }

function minutes(from: string, days: number, season: 'sommer' | 'herbst') {
  const begin = Date.parse(`${from}T00:00Z`)
  return Array.from({ length: days * 24 * 60 }, (_, i) =>
    ownWeather(new Date(begin + i * MINUTE), season),
  )
}

test('rains now and then in summer, with thunderstorms and pauses', () => {
  const summer = minutes('2027-06-01', 90, 'sommer'),
    share = (is: (w: Weather) => boolean) =>
      summer.filter(is).length / summer.length
  expect(share((w) => w.rain > 0)).toBeGreaterThan(0.1)
  expect(share((w) => w.rain > 0)).toBeLessThan(0.3)
  expect(share((w) => w.storm > 0)).toBeGreaterThan(0.03)
  expect(share((w) => w.snow > 0)).toBe(0)
  // One check for all: a hundred thousand of them take seconds.
  const all = summer.flatMap((w) => Object.values(w))
  expect(all.every((n) => n >= 0 && n <= 1)).toBe(true)
})

test('changes softly, and puddles outlast the rain', () => {
  const begin = Date.parse('2027-07-01T00:00Z')
  let before = ownWeather(new Date(begin), 'sommer'),
    puddles = 0,
    step = 0,
    sunny = 0
  for (let s = 5; s < 24 * 3600; s += 5) {
    const now = ownWeather(new Date(begin + s * 1000), 'sommer')
    for (const key of ['rain', 'grey', 'storm', 'wet'] as const)
      step = Math.max(step, Math.abs(now[key] - before[key]))
    // Clouds come before the rain.
    if (now.rain && !now.grey) sunny++
    if (now.wet && !now.rain) puddles++
    before = now
  }
  expect(step).toBeLessThan(0.06)
  expect(sunny).toBe(0)
  expect(puddles).toBeGreaterThan(0)
})

test('in winter it only snows by itself', () => {
  const clock = new Date('2027-01-15T13:06Z')
  expect(nameOf(ownWeather(clock, 'winter'))).toBe('schnee')
  expect(ownWeather(clock, 'winter').rain).toBe(0)
})

test('what an admin chose lasts until its end', () => {
  const clock = new Date('2027-07-01T12:00Z'),
    at = (until: number | null, real: number) =>
      weatherAt(clock, 'sommer', { kind: 'schnee', since: 0, until }, real)
  expect(nameOf(at(null, 1e15))).toBe('schnee')
  expect(nameOf(at(1000, 999))).toBe('schnee')
  expect(at(1000, 1000)).toEqual(ownWeather(clock, 'sommer'))
})

test('what is seen follows a choice within seconds, puddles dry for longer', () => {
  const shown = { ...clear },
    rain = { ...clear, rain: 0.7, grey: 0.9, wet: 1 }
  drift(shown, rain, 1)
  expect(shown.rain).toBeGreaterThan(0)
  expect(shown.rain).toBeLessThan(0.7)
  for (let i = 0; i < 20; i++) drift(shown, rain, 1)
  expect(shown).toEqual(rain)
  for (let i = 0; i < 20; i++) drift(shown, clear, 1)
  expect(shown.rain).toBe(0)
  expect(shown.wet).toBeGreaterThan(0.9)
})

test('clouds take light and lightning brings it back', () => {
  const day = [255, 255, 255] as const,
    storm = { ...clear, grey: 1, storm: 1 }
  expect(clouded(day, clear)).toEqual(day)
  expect(clouded(day, storm)[0]).toBeLessThan(140)
  expect(clouded(day, storm, 1)[0]).toBeGreaterThan(230)
})

test('lightning strikes for everybody at once and with pauses', () => {
  const strikes = new Set<number>()
  for (let t = 0; t < 10 * MINUTE; t += 50) {
    const strike = strikeAt(t)
    if (!strike) continue
    strikes.add(strike.at)
    expect(strike).toEqual(strikeAt(t))
    expect(strike.at).toBeLessThanOrEqual(t)
  }
  const all = [...strikes]
  expect(all.length).toBeGreaterThan(30)
  for (let i = 1; i < all.length; i++)
    expect(all[i] - all[i - 1]).toBeGreaterThan(4000)
  expect(flashOf(-1)).toBe(0)
  expect(flashOf(50)).toBe(1)
  expect(flashOf(2000)).toBe(0)
})
