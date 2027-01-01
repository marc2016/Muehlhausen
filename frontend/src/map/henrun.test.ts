import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { GameMap, M, type World } from './map'
import { inside } from './signs'
import { Hen, wildlife } from './wildlife'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8')),
  size = world.width * world.height,
  // No water and no streets
  dry = new Uint8ClampedArray(size * 4).fill(255),
  flat = new Uint8ClampedArray(size * 4),
  map = new GameMap(
    world,
    { land: flat, edges: dry, walks: dry, heights: flat },
    'sommer',
    false,
  ),
  house = world.buildings.find((b) => b.look === 'hens')!,
  run = house.run!

test('the hens stay in their run, also when somebody chases them', () => {
  const middle = { x: 826 * M, y: 623 * M },
    home = wildlife(map).find(
      (one) => Math.hypot(one.x - middle.x, one.y - middle.y) < 5 * M,
    )!
  let seed = 1
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    hens = home.make(random) as Hen[]
  expect(hens.length).toBeGreaterThan(6)
  expect(hens.filter((hen) => hen.rooster)).toHaveLength(1)
  for (let i = 0; i < 1200; i++) {
    const man = { x: hens[i % 7].x + 6, y: hens[i % 7].y, side: 0, step: 0 }
    for (const hen of hens) hen.update(0.1, man as never)
  }
  for (const { x, y } of hens)
    expect(inside(run, x / M, y / M)).toBeGreaterThan(0)
})

test('one walks into the run through the gate only', () => {
  const free = (x: number) => {
    for (let y = 635.4; y > 631; y -= 0.1)
      if (map.built(x * M, y * M)) return false
    return true
  }
  expect(free(823.3)).toBe(true)
  expect(free(825.5)).toBe(false)
  expect(free(830)).toBe(false)
})
