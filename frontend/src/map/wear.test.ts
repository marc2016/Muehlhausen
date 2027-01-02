import { expect, test } from 'vitest'

import { mk, noise, R, type SeasonName } from './art'
import { house } from './houses'
import type { Building } from './map'
import type { PixelCanvas } from './pixels'
import {
  ageOf,
  climbing,
  cloud,
  repainted,
  wornFlat,
  wornRoof,
  wornWall,
} from './wear'

const ids = Array.from({ length: 4000 }, (_, i) => i),
  data = (c: unknown) => (c as PixelCanvas).data,
  /** How many pixels differ from a plain one. */
  changed = (c: unknown, plain: number[]) => {
    const d = data(c)
    let n = 0
    for (let o = 0; o < d.length; o += 4)
      if (plain.some((v, k) => d[o + k] !== v)) n++
    return n
  },
  home: Building = {
    x: 0,
    y: 0,
    w: 12,
    h: 10,
    form: 'haus',
    wall: 'weiss',
    roof: 'grau',
    floors: 2,
  } as Building

test('the village is not run down: many houses are nearly clean, few are overgrown', () => {
  const ages = ids.map((id) => ageOf(id)),
    share = (f: (a: (typeof ages)[0]) => boolean) =>
      ages.filter(f).length / ages.length
  expect(share((a) => a.wall < 0.2)).toBeGreaterThan(0.2)
  expect(share((a) => a.wall > 0.9)).toBeLessThan(0.25)
  expect(share((a) => a.climber !== null)).toBeGreaterThan(0.05)
  expect(share((a) => a.climber !== null)).toBeLessThan(0.1)
  expect(share((a) => a.flaked)).toBeLessThan(0.15)
  expect(ids.some((id) => ageOf(id, true).climber)).toBe(false)
})

test('a painted wall is clean, its roof stays as it was', () => {
  const old = ids.map((id) => ageOf(id)).find((a) => a.flaked)!,
    fresh = repainted(old)
  expect(fresh.wall).toBeLessThan(0.2)
  expect(fresh.flaked).toBe(false)
  expect(fresh.roof).toBe(old.roof)
})

test('a cloud holds the same values as the noise it stands for', () => {
  const all = cloud(40, 30, 7, 5)
  for (const [x, y] of [
    [0, 0],
    [13, 7],
    [39, 29],
    [14, 21],
  ])
    expect(all[y * 40 + x]).toBeCloseTo(noise(x, y, 7, 5), 4)
})

test('older walls and roofs have more marks, and nothing appears beside them', () => {
  const marks = (v: number, part: 'wall' | 'roof' | 'flat') => {
    const [c, g] = mk(60, 40),
      age = { wall: v, roof: v, climber: null, flaked: false }
    R(g, 10, 0, 50, 40, '#808080')
    if (part === 'wall') wornWall(g, 0, 0, 60, 40, 3, age, 'plaster', [])
    else if (part === 'roof')
      wornRoof(g, 0, 0, 60, 40, 3, age, (_, y) => 40 - y)
    else wornFlat(g, 0, 0, 60, 40, 3, age)
    for (let y = 0; y < 80; y++) expect(data(c)[(y * 120 + 5) * 4 + 3]).toBe(0)
    return changed(c, [128, 128, 128, 255]) - 20 * 80
  }
  for (const part of ['wall', 'roof', 'flat'] as const) {
    expect(marks(0.12, part)).toBeLessThan(marks(0.95, part))
    expect(marks(0.95, part)).toBeLessThan(100 * 80 * 0.75)
  }
})

test('ivy leaves windows and doors free and keeps to the wall', () => {
  const window = { x: 14, y: 12, w: 16, h: 17 }
  for (const season of ['sommer', 'herbst', 'winter'] as SeasonName[])
    for (let id = 0; id < 20; id++) {
      const [c, g] = mk(80, 60)
      climbing(g, 10, 5, 60, 55, id, id % 2 ? 'ivy' : 'vine', season, [window])
      const d = data(c),
        filled = (x: number, y: number) => d[(y * 160 + x) * 4 + 3] > 0
      // A leaf may hang over the frame, but not over the glass.
      for (let y = 32; y < 50; y++)
        for (let x = 36; x < 52; x++) expect(filled(x, y)).toBe(false)
      for (let y = 0; y < 120; y++) expect(filled(12, y)).toBe(false)
    }
})

test('a house looks the same each time, and its neighbour differs', () => {
  const look = (id: number) => data(house(home, id, 'sommer').c)
  expect(look(7)).toEqual(look(7))
  expect(look(7)).not.toEqual(look(8))
})
