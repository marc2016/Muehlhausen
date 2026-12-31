import { expect, test } from 'vitest'

import { createClock, momentOf, wallClock } from './calendar'

const at = (time: string) => momentOf(new Date(`${time}Z`))

test.each([
  ['2027-02-28T12:00', 'winter'],
  ['2027-03-01T00:00', 'fruehling'],
  ['2027-06-01T00:00', 'sommer'],
  ['2027-09-01T00:00', 'herbst'],
  ['2027-12-01T00:00', 'winter'],
])('on %s it is %s', (time, season) => {
  expect(at(time).season).toBe(season)
})

test('goes by the clocks in Germany, in winter and in summer', () => {
  expect(wallClock(new Date('2026-12-31T23:00:00Z')).toISOString()).toBe(
    '2027-01-01T00:00:00.000Z',
  )
  expect(wallClock(new Date('2027-05-31T22:00:00Z')).toISOString()).toBe(
    '2027-06-01T00:00:00.000Z',
  )
})

test('has Christmas lights from the first of December to Epiphany', () => {
  expect(at('2026-11-30T23:59').advent).toBe(false)
  expect(at('2026-12-01T00:00').advent).toBe(true)
  expect(at('2027-01-06T23:59').advent).toBe(true)
  expect(at('2027-01-07T00:00').advent).toBe(false)
  expect(at('2026-12-24T18:00').greeting).toBe('Frohe Weihnachten!')
})

test('has most fireworks just after midnight on New Year', () => {
  const eve = at('2026-12-31T23:59'),
    midnight = at('2027-01-01T00:00')
  expect(eve.night).toBe(1)
  expect(midnight.night).toBe(1)
  expect(midnight.rockets).toBeGreaterThan(eve.rockets)
  expect(midnight.greeting).toBe('Frohes neues Jahr 2027!')
  expect(at('2026-12-31T12:00').night).toBe(0)
  expect(at('2026-12-30T23:59').rockets).toBe(0)
  expect(at('2027-01-02T00:00').rockets).toBe(0)
})

test('starts at another time if the address asks for it', () => {
  const time = (search: string) => createClock(search)().toISOString()
  expect(time('?datum=2026-12-31T23:59')).toMatch(/^2026-12-31T23:59/)
  expect(time('?datum=2026-04-05')).toMatch(/^2026-04-05T12:00/)
  expect(time('?datum=bald').slice(0, 13)).toBe(
    wallClock(new Date()).toISOString().slice(0, 13),
  )
})
