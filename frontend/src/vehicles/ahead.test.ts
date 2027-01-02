import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { NEAR_START } from './ahead'
import { harbour } from './harbour'
import { type Kind, type KindName, KINDS } from './kinds'
import type { Stowed } from './opentrailer'
import { parked, type Vehicle } from './parked'
import { shapes, standing } from './shapes'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8')),
  empty = new Uint8ClampedArray(0),
  map = new GameMap(
    world,
    { land: empty, edges: empty, walks: empty, heights: empty },
    'sommer',
    false,
  )

test('the helper knows what is parked near the start before the map opens', () => {
  const ground = {
      blocked: (x: number, y: number) => map.built(x, y),
      road: () => false,
    },
    stowed = new Map<Vehicle, Stowed>(),
    vehicles = parked(ground, world),
    boats = harbour({ ...ground, water: ground, vehicles, stowed }, {}),
    { x, y } = world.start,
    seen = [...vehicles, ...boats.keys()]
      // What is on a trailer is part of it.
      .filter((v) => !stowed.has(v))
      // A phone held upright shows so much, and large vehicles reach into it.
      .filter((v) => Math.abs(v.x - x * M) < 200 && Math.abs(v.y - y * M) < 310)
      .map(({ kind }) => kind)
  expect(seen.length).toBeGreaterThan(10)
  for (const kind of seen) expect(NEAR_START).toContain(kind)
})

test('every vehicle that is parked looks like one of the shapes of its kind', () => {
  for (const name of Object.keys(KINDS) as KindName[]) {
    const all = shapes(name),
      still = standing(name)
    expect(still[0], name).toBe((KINDS[name] as Kind).empty)
    for (const model of still) expect(all, name).toContain(model)
    // The game and the helper have to mean the same ones.
    expect(shapes(name), name).toEqual(all)
  }
})
