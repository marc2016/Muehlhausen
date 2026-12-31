import { expect, test } from 'vitest'

import { LIVING, type MotorhomeKind } from '../vehicles/motorhomes'
import { Motorhome, type Spot } from './motorhome'
import { fits } from './player'

const home = new Motorhome('alcove')

/** Every place that can be reached from the door, in steps of two units. */
function reached() {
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
  const spots = new Set(reached().map(([x, y]) => home.near({ x, y })))
  expect(spots).toEqual(
    new Set<Spot | undefined>(['bed', 'kitchen', 'table', 'wheel', undefined]),
  )
})

test('the door leads out, and at the door nothing is in the way', () => {
  expect(reached().some(([, y]) => y > home.h + 6)).toBe(true)
  expect(home.near({ x: home.door, y: home.h - 1 })).toBeUndefined()
})

test('nobody gets stuck who comes from the wheel or gets up from the table', () => {
  expect(fits(home, 192, 40)).toBe(true)
  for (const { x, y } of home.seats) {
    expect(home.near({ x, y })).toBe('table')
    expect(fits(home, x, y + 5)).toBe(true)
  }
})

test('all motorhomes have an inside', () => {
  for (const kind of Object.keys(LIVING) as MotorhomeKind[])
    expect(new Motorhome(kind).fittings.length).toBeGreaterThan(5)
})
