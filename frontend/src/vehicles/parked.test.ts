import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { parked } from './parked'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8')),
  empty = new Uint8ClampedArray(0),
  map = new GameMap(
    world,
    { land: empty, edges: empty, walks: empty, heights: empty },
    'sommer',
    false,
  )

test('a bicycle stands at every rack', () => {
  // Only what is built counts here, as there are no pictures of streets and water.
  const ground = {
      blocked: (x: number, y: number) => map.built(x, y),
      road: () => false,
    },
    bicycles = parked(ground, world).filter(({ kind }) => kind === 'bicycle'),
    racks = world.things.filter(([kind]) => kind === 'bicycle_parking')
  expect(racks.length).toBeGreaterThan(40)
  for (const [, x, y] of racks)
    expect(
      bicycles.some((v) => Math.hypot(v.x / M - x, v.y / M - y) < 4),
      `${x}, ${y}`,
    ).toBe(true)
})
