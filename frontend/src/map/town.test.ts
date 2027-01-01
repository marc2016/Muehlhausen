import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { GameMap, type World } from './map'
import { png } from './png'
import { townHouse, townLights } from './town'
import { UNNA } from './villages'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  none = new Uint8ClampedArray(0),
  map = new GameMap(world, {
    land: png('public/map/land.png'),
    edges: png('public/map/edges.png'),
    walks: none,
    heights: none,
  })

test('the well-known buildings of Unna can be drawn, by day and lit', () => {
  const known = world.buildings.filter((b) => b.look === 'town')
  expect(known.length).toBeGreaterThan(15)
  for (const b of known) {
    for (const snow of [false, true])
      expect(townHouse(b, snow, false).c.w).toBeGreaterThan(b.w)
    townLights(b)
  }
})

test('everything that stands in Unna can be drawn', () => {
  const seen = new Set<string>()
  for (const [kind, x, y, more] of world.things) {
    // Cars, whose colour follows from the place, are all looked at.
    const key = `${kind}${kind === 'car' ? x + y : JSON.stringify(more)}`
    if (x >= UNNA || seen.has(key)) continue
    seen.add(key)
    expect(() => map.thing(kind, x, y, more as string), key).not.toThrow()
  }
  expect(seen.size).toBeGreaterThan(100)
})
