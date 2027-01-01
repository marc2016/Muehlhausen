import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { isMovable } from '../vehicles/wares'
import type { World } from './map'
import { LARGE } from './works'
import { YARD } from './yards'
import { cable, HOLDS } from './power'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8'))

it('can draw the playground and the substation', () => {
  const kinds = new Set(
    world.things
      .map(([kind]) => kind)
      .filter((kind) => /^(play_|power_|gantry|transformer)/.test(kind)),
  )
  expect(kinds.size).toBe(11)
  for (const kind of kinds)
    expect(YARD[kind] || kind in LARGE || isMovable(kind), kind).toBeTruthy()
})

it('hangs each cable from mast to mast', () => {
  expect(HOLDS).toHaveLength(7)
  const line = cable([0, 0], [800, 0])
  expect(line[0]).toEqual([0, 0])
  expect(line.at(-1)).toEqual([800, 0])
  // It hangs through in the middle.
  expect(Math.max(...line.map(([, y]) => y))).toBeCloseTo(24)
})
