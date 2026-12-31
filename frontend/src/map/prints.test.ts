import { expect, test } from 'vitest'

import { type Kind, type KindName, KINDS } from '../vehicles/kinds'
import { tyresOf } from '../vehicles/tyres'
import { CHUNK } from './map'
import { DEEP, Ground, groundAt, Prints, type Sheet, SIDE } from './prints'
import { paintPrints } from './printsview'

/** Snow everywhere, but a street from y = 60 on and water from x = 1000 on. */
const land = {
  paved: (_: number, y: number) => 60 - y,
  walk: () => 9,
  water: (x: number) => 1000 - x,
  dirt: () => 9,
  cover: () => 'grass',
  railsFrom: () => Infinity,
}
const tyres = (name: KindName) => tyresOf(name, KINDS[name] as Kind)!
const count = (prints: Prints) =>
  [...prints.sheets.values()].reduce(
    (sum, { depth }) => sum + depth.filter(Boolean).length,
    0,
  )
const drive = (prints: Prints, who: object, y = 30, name: KindName = 'car') => {
  for (let x = 40; x <= 90; x += 4)
    prints.roll(who, { x, y, angle: 0, speed: 200 }, tyres(name))
}
const pressed = ({ depth }: Sheet, x: number, y: number) =>
  depth[Math.floor(y * 2) * SIDE + Math.floor(x * 2)] > 0

test('a car leaves two tracks and nothing between them', () => {
  const prints = new Prints(land)
  drive(prints, {})
  const [sheet] = prints.sheets.values(),
    [left, right] = tyres('car').aside
  for (let x = 45; x < 85; x++) {
    expect(pressed(sheet, x, 30 + left)).toBe(true)
    expect(pressed(sheet, x, 30 + right)).toBe(true)
    expect(pressed(sheet, x, 30)).toBe(false)
  }
})

test('a bicycle leaves one narrow track', () => {
  const prints = new Prints(land)
  drive(prints, {}, 30, 'bicycle')
  const [sheet] = prints.sheets.values()
  expect(pressed(sheet, 60, 30)).toBe(true)
  expect(pressed(sheet, 60, 33)).toBe(false)
})

test('what stands or is put elsewhere leaves nothing', () => {
  const prints = new Prints(land),
    car = {},
    at = { x: 40, y: 30, angle: 0, speed: 0 }
  prints.roll(car, at, tyres('car'))
  prints.roll(car, at, tyres('car'))
  prints.roll(car, { ...at, x: 400 }, tyres('car'))
  prints.walk(at, 40, 30)
  prints.walk(at, 400, 30)
  expect(count(prints)).toBe(0)
})

test('feet step to the left and to the right in turn, but not in the air', () => {
  const prints = new Prints(land),
    man = {}
  for (let x = 20; x < 60; x++) prints.walk(man, x, 30)
  const [sheet] = prints.sheets.values(),
    sides = [28, 32].map((y) =>
      Array.from({ length: 128 }, (_, x) => pressed(sheet, x, y)).some(Boolean),
    )
  expect(sides).toEqual([true, true])
  expect(pressed(sheet, 40, 30)).toBe(false)
  const before = count(prints)
  for (let x = 60; x < 90; x++) prints.walk(man, x, 30, true)
  expect(count(prints)).toBe(before)
  prints.walk(man, 90, 30)
  expect(count(prints)).toBeGreaterThan(before)
})

test('falling snow fills prints sooner', () => {
  const lasts = (snow: number) => {
    const prints = new Prints(land)
    drive(prints, {})
    const [sheet] = prints.sheets.values()
    let seconds = 0
    while (prints.settle(sheet)) {
      prints.update(5, snow)
      seconds += 5
    }
    return seconds
  }
  expect(lasts(0)).toBeGreaterThan(500)
  expect(lasts(1)).toBeLessThan(180)
})

test('there are no prints on water and between rails', () => {
  expect(groundAt(land, 10, 10)).toBe(Ground.Snow)
  expect(groundAt(land, 10, 70)).toBe(Ground.Street)
  expect(groundAt(land, 1010, 10)).toBe(Ground.None)
  expect(groundAt({ ...land, railsFrom: () => 5 }, 10, 70)).toBe(Ground.None)
})

test('a bare street keeps no prints', () => {
  const prints = new Prints(land)
  drive(prints, {}, 90)
  const [sheet] = prints.sheets.values(),
    picture = () => {
      const id = {
        data: new Uint8ClampedArray(SIDE * SIDE * 4),
        width: SIDE,
        height: SIDE,
      }
      return id
    },
    white = picture(),
    bare = picture()
  paintPrints(sheet, white, 0, 0, () => false)
  expect(white.data.some(Boolean)).toBe(true)
  paintPrints(sheet, bare, 0, 0, () => true)
  expect(bare.data.some(Boolean)).toBe(false)
  // Also once snow lies there again.
  expect(sheet.depth.some(Boolean)).toBe(false)
})

test('keeps only so many sheets, the latest', () => {
  const prints = new Prints({ ...land, water: () => 99 })
  for (let i = 0; i < 300; i++) {
    prints.update(0.01, 0)
    const who = {}
    prints.walk(who, i * CHUNK + 20, 30)
    prints.walk(who, i * CHUNK + 40, 30)
  }
  expect(prints.sheets.size).toBeLessThanOrEqual(120)
  expect(prints.sheets.has(`${299 * CHUNK},0`)).toBe(true)
  expect(prints.sheets.has('0,0')).toBe(false)
})

test('every vehicle on wheels has tyres within its size', () => {
  for (const [name, kind] of Object.entries(KINDS) as [KindName, Kind][]) {
    const found = tyresOf(name, kind)
    if (!found) continue
    for (const aside of found.aside)
      expect(Math.abs(aside), name).toBeLessThanOrEqual(kind.size.width / 2)
    for (const axle of found.axles)
      expect(Math.abs(axle), name).toBeLessThanOrEqual(kind.size.length / 2)
  }
  expect(DEEP).toBeLessThan(256)
})
