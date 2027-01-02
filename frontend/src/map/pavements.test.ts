import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { GameMap, M, type World } from './map'
import { fits } from './player'
import { png } from './png'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  map = new GameMap(world, {
    land: new Uint8ClampedArray(0),
    edges: png('public/map/edges.png'),
    walks: png('public/map/walks.png').filter((_, i) => i % 4 === 0),
    heights: new Uint8ClampedArray(0),
  })

/** The way from the street through a place: up the field of distances. */
function away(x: number, y: number) {
  const dx = map.edge(1, x + 4, y) - map.edge(1, x - 4, y),
    dy = map.edge(1, x, y + 4) - map.edge(1, x, y - 4),
    long = Math.hypot(dx, dy) || 1
  return [dx / long, dy / long]
}

test('one gets past the lamps without leaving the pavement', () => {
  let beside = 0
  const shut: number[][] = []
  for (const [kind, a, b] of world.things) {
    if (kind !== 'street_lamp') continue
    const x = a * M,
      y = b * M,
      [u, v] = away(x, y)
    // In the middle of a wide square there is no street to get past.
    if (!u && !v) continue
    // Across the pavement, from the lamp towards the street
    const across = Array.from({ length: 40 }, (_, i) => [x - u * i, y - v * i])
    if (!across.some(([c, d]) => map.walk(c, d) < -4 && map.edge(1, c, d) > 4))
      continue
    beside++
    // The middle of the body stays on the pavement, or just at its kerb.
    if (!across.some(([c, d]) => map.edge(1, c, d) >= 0 && fits(map, c, d)))
      shut.push([a, b])
  }
  expect(beside).toBeGreaterThan(250)
  expect(shut.length, JSON.stringify(shut)).toBeLessThanOrEqual(5)
})
