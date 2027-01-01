import { expect, test } from 'vitest'

import { readFileSync } from 'node:fs'
import { M, type World } from './map'
import { inSeason, POSTERS, posterPlaces, postersIn } from './posters'
import { LARGE } from './posterscenes'
import { FEASTS, shortDate } from '../feasts/feasts'
import { FEAST_POSTERS } from '../feasts/posters'
import { wide } from './shop'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  lamps = world.things.filter(([kind]) => kind === 'street_lamp'),
  on = (edge: (x: number, y: number) => number) =>
    posterPlaces({ world, edge: (_, x, y) => edge(x, y) })

test('hangs posters on single lamps, never on two close to each other', () => {
  const at = on(() => 50)
  expect(at.length).toBeGreaterThan(25)
  expect(at.length).toBeLessThan(lamps.length / 3)
  at.forEach(([x, y], i) => {
    for (const [a, b] of at.slice(i + 1))
      expect(Math.hypot(a - x, b - y)).toBeGreaterThanOrEqual(45)
  })
})

test('hangs them on the same lamps in every game', () => {
  expect(on(() => 50)).toEqual(on(() => 50))
})

test('hangs none over a street', () => {
  const [x, y] = on(() => 50)[0],
    // A street that the board would touch with its right edge.
    street = (px: number, py: number) =>
      py < y * M - 10 && py > y * M - 24 && px > x * M + 6 && px < x * M + 60
        ? -5
        : 50
  expect(on(street)).not.toContainEqual([x, y])
  expect(on(() => -5)).toEqual([])
})

test('advertises what there is in the season', () => {
  expect(inSeason('winter')).toContain('sledging')
  expect(inSeason('winter')).not.toContain('boats')
  expect(inSeason('kahl')).toContain('cocoa')
  expect(inSeason('kahl')).not.toContain('sledging')
  expect(inSeason('sommer')).toContain('swimming')
  expect(inSeason('sommer')).not.toContain('cocoa')
  for (const season of [
    'fruehling',
    'sommer',
    'herbst',
    'winter',
    'kahl',
  ] as const)
    expect(inSeason(season).length).toBeGreaterThan(5)
})

test('hangs the same poster only far apart', () => {
  const places = on(() => 50)
  for (const season of [
    'fruehling',
    'sommer',
    'herbst',
    'winter',
    'kahl',
  ] as const) {
    const names = [...postersIn(season, places).values()]
    expect(names).toHaveLength(places.length)
    places.forEach(([x, y], i) =>
      places.slice(i + 1).forEach(([a, b], k) => {
        if (names[i] === names[i + 1 + k])
          expect(Math.hypot(a - x, b - y)).toBeGreaterThan(150)
      }),
    )
  }
})

test('has room for the word on each poster', () => {
  for (const { word } of Object.values(POSTERS))
    expect(wide(word, 0.5), word).toBeLessThanOrEqual(13)
})

test('shows each poster large, too', () => {
  expect(Object.keys(LARGE).sort()).toEqual(Object.keys(POSTERS).sort())
})

test('hangs up another poster everywhere with each round', () => {
  const places = on(() => 50)
  for (const season of ['fruehling', 'sommer', 'herbst', 'winter'] as const) {
    const first = postersIn(season, places, 7),
      next = postersIn(season, places, 8)
    for (const [key, name] of first) expect(next.get(key)).not.toBe(name)
  }
})

test('announces a feast on every second lamp, in turn', () => {
  const places = on(() => 50),
    at = (round: number) =>
      [...postersIn('winter', places, round, 'knut')]
        .filter(([, name]) => name === 'knut')
        .map(([key]) => key),
    first = at(0)
  expect(Math.abs(first.length * 2 - places.length)).toBeLessThan(2)
  expect(at(1).some((key) => first.includes(key))).toBe(false)
  expect([...postersIn('winter', places).values()]).not.toContain('knut')
  for (const { word } of Object.values(FEAST_POSTERS))
    expect(wide(word, 0.5), word).toBeLessThanOrEqual(13)
  for (const feast of FEASTS)
    for (let year = 2026; year < 2060; year++)
      expect(wide(shortDate(feast.day(year)), 0.5)).toBeLessThanOrEqual(13)
})
