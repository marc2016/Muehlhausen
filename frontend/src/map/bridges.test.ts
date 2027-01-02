import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { GameMap, M, type Point, type World } from './map'
import { png } from './png'
import { fits, walk, type Walker } from './player'

const world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World
const map = new GameMap(
  world,
  {
    land: new Uint8ClampedArray(0),
    edges: png('public/map/edges.png'),
    walks: png('public/map/walks.png').filter((_, i) => i % 4 === 0),
    heights: new Uint8ClampedArray(0),
  },
  'sommer',
)

/** Walks from place to place in metres as a player does, and tells how far the end is away. */
function cross(way: Point[]) {
  const [start, ...goals] = way.map(([x, y]) => ({ x: x * M, y: y * M })),
    man: Walker = { ...start, side: 0, step: 0 }
  expect(fits(map, man.x, man.y), `start at ${way[0]}`).toBe(true)
  for (const goal of goals)
    for (let n = 0; n < 900; n++) {
      const dx = goal.x - man.x,
        dy = goal.y - man.y
      if (Math.hypot(dx, dy) < 3) break
      walk(map, man, dx, dy, 1 / 60)
    }
  const { x, y } = goals.at(-1)!
  return Math.hypot(man.x - x, man.y - y) / M
}

const both = (way: Point[]) => [way, way.toReversed()]

/** The middle line of each bridge with sides, a bit longer than these. */
const bridges = world.barriers
  .filter(([kind]) => kind === 'handrail' || kind === 'parapet')
  // The walls beside the ramps of the tunnel in Unna belong to no bridge.
  .filter(
    ([, [[x, y]]]) =>
      !map.tunnels.some(
        ({ box }) =>
          x * M > box.left - 60 * M &&
          x * M < box.right + 60 * M &&
          y * M > box.top - 60 * M &&
          y * M < box.bottom + 60 * M,
      ),
  )
  .map(([, line]) => line)
  .flatMap((a, i, all): Point[][] => {
    if (i % 2) return []
    const b = all[i + 1],
      [from, to] = [0, 1].map((n) => [
        (a[n][0] + b[n][0]) / 2,
        (a[n][1] + b[n][1]) / 2,
      ]),
      long = Math.hypot(to[0] - from[0], to[1] - from[1]),
      u = (to[0] - from[0]) / long,
      v = (to[1] - from[1]) / long
    return [
      [
        [from[0] - u, from[1] - v],
        [to[0] + u, to[1] + v],
      ],
    ]
  })

test('every bridge with sides can be crossed on foot, both ways', () => {
  expect(bridges.length).toBeGreaterThan(5)
  for (const way of bridges.flatMap(both))
    expect(cross(way), `bridge at ${way[0]}`).toBeLessThan(0.5)
})

test('the footbridges without sides can be crossed too', () => {
  const ways: Point[][] = [
    // Mühlpfad, beside the wall of a pipe
    [
      [747.7, 793.3],
      [749, 794.8],
      [754, 801],
    ],
    // The paved footway off Zum Osterfeld
    [
      [391.6, 673.1],
      [380.6, 672.9],
    ],
    // Mühlpfad, along the bend before the bridge
    [
      [764, 813.4],
      [769.7, 820.4],
      [772.3, 823.4],
      [774.2, 825.2],
      [776.5, 826],
    ],
  ]
  for (const way of ways.flatMap(both))
    expect(cross(way), `way at ${way[0]}`).toBeLessThan(0.5)
})

test('the path from In den Bruchgärten leads over the stream to the sports ground', () => {
  const way: Point[] = [
    [480, 366.2],
    [473.4, 367.1],
    [466, 368.6],
    [448.6, 371.1],
    [434, 372.2],
    [420, 372],
    [404, 372.2],
    [389.2, 373.6],
    [387.2, 375.6],
    [386.1, 379.1],
  ]
  for (const there of both(way))
    expect(cross(there), `way at ${there[0]}`).toBeLessThan(0.5)
})

test('one still does not walk through the sides or the water', () => {
  // Across the bridge at Mühlpfad, and into the Mühlbach beside it
  expect(
    cross([
      [774, 818],
      [768, 823],
    ]),
  ).toBeGreaterThan(2)
  expect(
    cross([
      [757, 808.5],
      [752, 815],
    ]),
  ).toBeGreaterThan(2)
})
