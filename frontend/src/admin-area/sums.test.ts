import { expect, test } from 'vitest'

import { months, time, top, vehicles } from './sums'

const day = (day: string, players: number, accounts: number) => ({
  day,
  players,
  seconds: players * 600,
  accounts,
})

test('a month is its average day since anything was counted', () => {
  const days = [
    day('2026-11-30', 0, 1),
    day('2026-12-30', 0, 2),
    day('2026-12-31', 4, 3),
    day('2027-01-01', 2, 5),
    day('2027-01-02', 5, 6),
  ]
  expect(months(days, '2026-12-31')).toEqual([
    day('2026-11', 0, 1),
    day('2026-12', 4, 3),
    day('2027-01', 3.5, 6),
  ])
  expect(months(days, null)[2].players).toBe(0)
})

test('rare and unknown vehicles count as others', () => {
  const kinds = ['car', 'ufo', 'bus', 'boat', 'kart', 'fire', 'lorry', 'post'],
    rides = [...kinds, 'sled', 'other'].map((kind) => ({ kind, seconds: 60 }))
  const shown = vehicles(rides)
  expect(shown).toHaveLength(8)
  expect(shown[0]).toEqual({ name: 'Auto', value: 60 })
  expect(shown[7]).toEqual({ name: 'Andere', value: 180 })
  expect(vehicles([])).toEqual([])
})

test('times and axes are easy to read', () => {
  expect([0, 20, 1500, 5400, 360_000].map(time)).toEqual([
    '0 min',
    'unter 1 min',
    '25 min',
    '1,5 h',
    '100 h',
  ])
  expect([0, 3, 5, 7, 19, 41, 100, 130].map(top)).toEqual([
    4, 4, 5, 8, 20, 50, 100, 200,
  ])
})
