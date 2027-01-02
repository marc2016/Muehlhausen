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

test('a bicycle stands beside the rack of every station', () => {
  // Only what is built counts here, as there are no pictures of streets and water.
  const ground = {
      blocked: (x: number, y: number) => map.built(x, y),
      road: () => false,
    },
    bicycles = parked(ground, world).filter(({ kind }) => kind === 'bicycle'),
    stations = world.buildings.filter(({ look }) => look === 'station')
  expect(stations).toHaveLength(3)
  for (const { x, y, w, h } of stations) {
    const rack = world.things.find(
      ([kind, a, b]) =>
        kind === 'bicycle_parking' &&
        Math.hypot(a - x - w / 2, b - y - h / 2) < 25,
    )!
    expect(
      bicycles.filter(
        (v) => Math.hypot(v.x / M - rack[1], v.y / M - rack[2]) < 5,
      ),
    ).toHaveLength(1)
  }
  // In Unna the rack stands beside the platform, away from the building.
  expect(
    bicycles.filter((v) => Math.hypot(v.x / M + 2292, v.y / M - 1237.6) < 1),
  ).toHaveLength(1)
})
