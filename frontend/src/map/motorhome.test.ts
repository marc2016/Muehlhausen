import { expect, test } from 'vitest'

import { LIVING, type MotorhomeKind } from '../vehicles/motorhomes'
import { Motorhome, type Spot } from './motorhome'
import { fits } from './player'

const home = new Motorhome('alcove'),
  van = new Motorhome('camper')

/** Every place that can be reached from the door, in steps of two units. */
function reached(home: Motorhome) {
  const start = [home.door, home.h - 2],
    seen = new Set([start.join()]),
    list = [start]
  for (const [x, y] of list)
    for (const [a, b] of [
      [x + 2, y],
      [x - 2, y],
      [x, y + 2],
      [x, y - 2],
    ]) {
      if (seen.has(`${a},${b}`) || !fits(home, a, b)) continue
      seen.add(`${a},${b}`)
      list.push([a, b])
    }
  return list
}

test('bed, kitchen, table and wheel can all be reached from the door', () => {
  const spots = new Set(reached(home).map(([x, y]) => home.near({ x, y })))
  expect(spots).toEqual(
    new Set<Spot | undefined>(['bed', 'kitchen', 'table', 'wheel', undefined]),
  )
})

test('the door leads out, and at the door nothing is in the way', () => {
  expect(reached(home).some(([, y]) => y > home.h + 6)).toBe(true)
  expect(home.near({ x: home.door, y: home.h - 1 })).toBeUndefined()
})

test('nobody gets stuck who comes from the wheel or gets up from the table', () => {
  expect(fits(home, 192, 40)).toBe(true)
  for (const { x, y } of home.seats) {
    expect(home.near({ x, y })).toBe('table')
    expect(fits(home, x, y + 5)).toBe(true)
  }
})

test('in the small van bed, kitchen and wheel can be reached, and the door leads out', () => {
  const places = reached(van),
    spots = new Set(places.map(([x, y]) => van.near({ x, y })))
  expect(spots).toEqual(
    new Set<Spot | undefined>(['bed', 'kitchen', 'wheel', undefined]),
  )
  expect(places.some(([, y]) => y > van.h + 6)).toBe(true)
  expect(van.near({ x: van.door, y: van.h - 1 })).toBeUndefined()
})

test('whoever comes from the wheel can walk to the door', () => {
  for (const kind of Object.keys(LIVING) as MotorhomeKind[]) {
    const each = new Motorhome(kind),
      { x, y } = each.aisle
    expect(
      reached(each).some(([a, b]) => Math.hypot(a - x, b - y) < 2),
      kind,
    ).toBe(true)
  }
})
