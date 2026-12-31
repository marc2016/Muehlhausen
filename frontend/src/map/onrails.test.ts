import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { GameMap, M, type World } from './map'
import { png } from './png'

const world: World = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  load = (name: string) => png(`public/map/${name}.png`),
  one = (data: Uint8ClampedArray) => data.filter((_, i) => i % 4 === 0),
  map = new GameMap(world, {
    land: one(load('land')),
    edges: load('edges'),
    walks: one(load('walks')),
    heights: load('height'),
  })

test('the quick answer for one place agrees with the slow one everywhere', () => {
  let on = 0
  // Along the tracks, where the answers change, and all over the map.
  const places: [number, number][] = []
  for (const line of world.rails)
    for (const [x, y] of line)
      for (const far of [-40, -27, -25, -8, 0, 8, 25, 27, 40])
        places.push(
          [x * M + far, y * M + far / 2],
          [x * M - far / 3, y * M + far],
        )
  for (let y = 0; y < map.H * M; y += 331)
    for (let x = 0; x < map.W * M; x += 317) places.push([x, y])
  for (const [x, y] of places) {
    const slow = map.railsNear(x, y, 1, 1)(x, y)
    expect([x, y, map.onRails(x, y)]).toEqual([x, y, slow])
    if (slow) on++
  }
  expect(on).toBeGreaterThan(100)
  expect(on).toBeLessThan(places.length - 100)
})
