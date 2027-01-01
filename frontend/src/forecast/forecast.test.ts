import { expect, test, vi } from 'vitest'

import { VillageClock } from '../map/calendar'
import { nameOf } from '../map/weather'
import { degrees, forecast, nextChange, outlook } from './forecast'
import { temperatureOf } from './temperature'

const DRY = { rain: 0, snow: 0, grey: 0, storm: 0, wet: 0 },
  year = Array.from(
    { length: 365 * 8 },
    (_, i) => new Date(Date.UTC(2027, 0, 1, i * 3)),
  )

/** A clock that stands still unless the test moves it. */
function at(search: string) {
  vi.useFakeTimers({ now: Date.parse('2027-01-01T06:00Z') })
  return new VillageClock(search)
}

test('it is never above zero while snow lies, and warm in summer', () => {
  const warmth = (month: number, season: 'winter' | 'sommer') =>
    year
      .filter((clock) => clock.getUTCMonth() === month)
      .map((clock) => temperatureOf(clock, season, DRY))
  const january = warmth(0, 'winter'),
    july = warmth(6, 'sommer')
  expect(Math.max(...january)).toBeLessThanOrEqual(0)
  expect(Math.min(...january)).toBeGreaterThan(-12)
  expect(Math.max(...july)).toBeGreaterThan(22)
  expect(Math.max(...july)).toBeLessThan(33)
  expect(Math.min(...july)).toBeGreaterThan(6)
})

test('it is above zero while the snow melts and after that, but never warm', () => {
  for (const thaw of [true, false]) {
    const warmth = year
      .filter((clock) => [0, 1, 11].includes(clock.getUTCMonth()))
      .map((clock) => temperatureOf(clock, 'kahl', DRY, thaw))
    expect(Math.min(...warmth)).toBeGreaterThanOrEqual(1)
    expect(Math.max(...warmth)).toBeLessThan(10)
  }
})

test('the forecast knows when the snow melts', () => {
  const clock = at('?datum=2027-01-03T12:00'),
    lying = new Set<string>()
  for (let hour = 0; hour < 24 * 14; hour++) {
    const when = clock.real() + hour * 36e5,
      { degrees } = outlook(clock, when),
      snow = clock.snowOf(when)!
    lying.add(snow)
    if (snow === 'liegt') expect(degrees).toBeLessThanOrEqual(0)
    else expect(degrees).toBeGreaterThan(0)
  }
  expect(lying.size).toBe(3)
})

test('the afternoon is warmer than the early morning', () => {
  const on = (hour: number) =>
    temperatureOf(new Date(Date.UTC(2027, 5, 10, hour)), 'sommer', DRY)
  expect(on(15)).toBeGreaterThan(on(4) + 5)
})

test('the temperature fits weather that does not fit the season', () => {
  const july = new Date('2027-07-10T15:00Z'),
    january = new Date('2027-01-10T04:00Z')
  expect(temperatureOf(july, 'sommer', { ...DRY, snow: 0.9 })).toBe(0)
  expect(
    temperatureOf(january, 'winter', { ...DRY, rain: 0.7 }),
  ).toBeGreaterThan(0)
  // Nor does a season that an admin chose have to fit the date.
  expect(temperatureOf(july, 'winter', DRY)).toBeLessThanOrEqual(0)
})

test('the forecast comes true', () => {
  const clock = at('?datum=2027-07-15T13:05'),
    { hours, days } = forecast(clock, 8, 4),
    change = nextChange(clock)!
  expect(hours.map((h) => h.clock.toISOString().slice(11, 16))).toEqual(
    [14, 15, 16, 17, 18, 19, 20, 21].map((h) => `${h}:00`),
  )
  expect(days.map((d) => d.clock.getUTCDate())).toEqual([16, 17, 18, 19])
  const wet = () => {
      const { rain, snow } = clock.weatherOf(clock.real())
      return rain + snow > 0
    },
    begin = wet(),
    before = Date.now()
  vi.advanceTimersByTime(+hours[6].clock - +clock.now())
  expect(outlook(clock).degrees).toBeCloseTo(hours[6].degrees, 1)
  vi.setSystemTime(before)
  vi.advanceTimersByTime(+change.clock - +clock.now() - 60_000)
  expect(wet()).toBe(begin)
  vi.advanceTimersByTime(60_000)
  expect(wet()).toBe(!begin)
  expect(change.begins).toBe(!begin)
})

test('the hours follow the clocks of the village when its days are short', () => {
  const clock = at('')
  clock.set('sommer', Date.parse('2027-07-15T22:30Z'), 60)
  const { hours, days } = forecast(clock, 4, 2)
  expect(hours.map((h) => h.clock.getUTCHours())).toEqual([23, 0, 1, 2])
  expect(days.map((d) => d.clock.getUTCDate())).toEqual([16, 17])
  // What is announced is what is drawn in the village then.
  expect(outlook(clock).kind).toBe(nameOf(clock.weatherOf(clock.real())))
})

test('what an admin chose goes on until its end', () => {
  const clock = at('?datum=2027-07-15T13:05')
  clock.choose('gewitter', null)
  expect(nextChange(clock)).toBeNull()
  expect(forecast(clock, 8, 4).days.every((d) => d.kind === 'gewitter')).toBe(
    true,
  )
  clock.choose('gewitter', 30)
  const change = nextChange(clock)!
  expect(change.begins).toBe(false)
  expect(change.clock.toISOString().slice(11, 16)).toBe('13:35')
  expect(change.minutes).toBe(30)
})

test('there is no minus before zero', () => {
  expect([-0.4, 0.4, -2.6, 21.5].map(degrees)).toEqual([
    '0°',
    '0°',
    '−3°',
    '22°',
  ])
})
