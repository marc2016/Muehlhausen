import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { BASINS, pool, poolAt, trampoline } from './gardenArt'
import type { World } from './map'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  pools = world.things.filter(([kind]) => kind === 'pool')

test('the pools of the village have all shapes, and the same each time', () => {
  const shapes = pools.map(([, x, y]) => poolAt(x, y)[0])
  for (const name of Object.keys(BASINS).filter((name) => name !== 'long')) {
    const share = shapes.filter((shape) => shape === name).length
    expect(share, name).toBeGreaterThan(1)
  }
  expect(pools.map(([, x, y]) => poolAt(x, y)[0])).toEqual(shapes)
})

test.each(Object.keys(BASINS))('the pool "%s" is whole', (name) => {
  const { w, h, shape } = BASINS[name]
  // What the map keeps free, in units: 5.4 by 2.6 metres, and 4.2 by 6 for the large one
  expect(w).toBeLessThanOrEqual(name === 'long' ? 67 : 86)
  expect(h).toBeLessThanOrEqual(name === 'long' ? 96 : 41)
  // Its rim is not cut off at the edge of the picture.
  for (let x = 0; x <= w; x += 0.5)
    for (const y of [0, h]) expect(shape(x, y)).toBeGreaterThan(3)
  for (let y = 0; y <= h; y += 0.5)
    for (const x of [0, w]) expect(shape(x, y)).toBeGreaterThan(3)
})

test('a helper can draw pools and trampolines, and they change with the winter', () => {
  for (const name of Object.keys(BASINS))
    for (const rim of [0, 1, 2])
      for (const [covered, snow] of [
        [false, false],
        [true, false],
        [true, true],
      ])
        expect(pool(name, rim, covered, snow).width).toBeGreaterThan(0)
  const data = (snow: boolean) =>
    (trampoline(snow) as unknown as { data: Uint8ClampedArray }).data
  expect(data(true)).not.toEqual(data(false))
})
