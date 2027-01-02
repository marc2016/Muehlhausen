import { expect, test } from 'vitest'

import { type Kind, type KindName, KINDS } from '../vehicles/kinds'
import { tyresOf } from '../vehicles/tyres'
import { CHUNK } from './map'
import {
  DEEP,
  Ground,
  groundAt,
  Prints,
  seenOn,
  type Sheet,
  SIDE,
} from './prints'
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

/** Drives for 50 units and tells where prints are, from where it stops. */
const trail = (name: KindName, angle: number) => {
  const prints = new Prints(land),
    who = {},
    at = { x: 0, y: 0, angle, speed: 100 }
  for (let far = 0; far <= 50; far += 2) {
    at.x = 300 + Math.cos(angle) * far
    at.y = -300 + Math.sin(angle) * far
    prints.roll(who, at, tyres(name), angle)
  }
  const spots: [x: number, y: number][] = []
  for (const sheet of prints.sheets.values())
    sheet.depth.forEach((deep, i) => {
      if (!deep) return
      const x = sheet.x + ((i % SIDE) + 0.5) / 2,
        y = sheet.y + (Math.floor(i / SIDE) + 0.5) / 2
      spots.push([x - at.x, y - at.y])
    })
  return { spots, at }
}

test('a car leaves two tracks and nothing between them', () => {
  const { spots } = trail('car', Math.PI / 2),
    [left, right] = tyres('car').axles[0].aside
  for (const middle of [left, right])
    expect(spots.some(([x]) => Math.abs(x - middle) < 0.5)).toBe(true)
  expect(spots.every(([x]) => Math.abs(x) > 5 && Math.abs(x) < 11)).toBe(true)
})

test('from the side a car is flat, and so are its tracks', () => {
  const { spots } = trail('car', 0)
  expect(spots.every(([, y]) => Math.abs(y) < 2.5)).toBe(true)
  // They end at the rear wheels.
  expect(Math.max(...spots.map(([x]) => x))).toBeCloseTo(-13, 0)
})

test('tracks end at the tyres that are seen last, whatever it is', () => {
  for (const [name, kind] of Object.entries(KINDS) as [KindName, Kind][]) {
    const own = tyresOf(name, kind)
    if (!own) continue
    for (let i = 0; i < 16; i++) {
      const angle = (i / 8) * Math.PI,
        { spots } = trail(name, angle),
        { at, aside } = own.axles.at(-1)!,
        u = Math.cos(angle),
        v = Math.sin(angle)
      for (const middle of aside) {
        const [x, y] = seenOn({ x: 0, y: 0, angle, speed: 0 }, own, at, middle),
          near = spots.map(([a, b]) => Math.hypot(a - x, b - y))
        expect(Math.min(...near), `${name} ${i}`).toBeLessThan(1)
      }
      const [x, y] = seenOn({ x: 0, y: 0, angle, speed: 0 }, own, at, 0),
        ahead = spots.map(([a, b]) => (a - x) * u + (b - y) * v)
      // Askew the two tyres of an axle are not side by side.
      const most = Math.max(...aside.map(Math.abs)) + 3
      expect(Math.max(...ahead), `${name} ${i}`).toBeLessThan(most)
    }
  }
})

test('going backwards the tracks begin at the front wheels', () => {
  const prints = new Prints(land),
    who = {}
  for (let x = 90; x >= 40; x -= 2)
    prints.roll(who, { x, y: 30, angle: 0, speed: -50 }, tyres('car'))
  const [sheet] = prints.sheets.values()
  expect(pressed(sheet, 54, 31)).toBe(true)
  expect(pressed(sheet, 51, 31)).toBe(false)
})

test('the tracks follow the picture, which turns in steps, without steps', () => {
  const prints = new Prints(land),
    who = {},
    shown = Math.PI / 16
  // Its picture shows another angle than the one at which it goes.
  for (let far = 0; far <= 100; far += 2)
    prints.roll(
      who,
      { x: 300 + far, y: 30, angle: 0, speed: 100 },
      tyres('car'),
      far < 40 ? 0 : shown,
      far < 40 ? 0 : 6,
    )
  const column = (x: number) => {
      for (const sheet of prints.sheets.values())
        if (x >= sheet.x && x < sheet.x + CHUNK && sheet.y === 0)
          for (let y = 0; y < 60; y += 0.5)
            if (pressed(sheet, x - sheet.x, y)) return y
      return NaN
    },
    tops = Array.from({ length: 70 }, (_, i) => column(310 + i))
  for (let i = 1; i < tops.length; i++)
    expect(Math.abs(tops[i] - tops[i - 1])).toBeLessThanOrEqual(1.5)
  // In the end they are where the picture is: lower, and with its rear turned up.
  expect(tops.at(-1)! - tops[0]).toBeGreaterThan(4)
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

test('every vehicle on wheels has tyres within its model', () => {
  for (const [name, kind] of Object.entries(KINDS) as [KindName, Kind][])
    for (const { at, aside } of tyresOf(name, kind)?.axles ?? []) {
      expect(aside.length, name).toBeGreaterThan(0)
      for (const one of aside)
        expect(Math.abs(one), name).toBeLessThanOrEqual(kind.size.width / 2)
      // The forks of a pallet jack reach out of its size.
      expect(Math.abs(at), name).toBeLessThanOrEqual(
        Math.max(kind.size.length, kind.empty.length) / 2,
      )
    }
  expect(DEEP).toBeLessThan(256)
})

test('tyres are found in the models', () => {
  const at = (name: KindName) => tyres(name).axles.map((axle) => axle.at)
  expect(at('car')).toEqual([13, -13])
  expect(at('tractor')).toEqual([13, -8])
  // Without the small wheel below its drawbar
  expect(at('horseVan')).toEqual([6, -4, -14])
  expect(tyres('giant').axles[1].aside).toHaveLength(4)
  expect(tyresOf('rowboat', KINDS.rowboat)).toBeNull()
  // All others that are not boats, do not fly and do not hang on a tractor
  const none = (Object.keys(KINDS) as KindName[]).filter((name) => {
    const kind = KINDS[name] as Kind
    return !kind.boat && !kind.flies && !tyresOf(name, kind)
  })
  expect(none).toEqual(['plough', 'harrow', 'mower', 'iceskates'])
})
