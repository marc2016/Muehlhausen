import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { GameMap, M, type World } from './map'
import { fits, type Side, walk } from './player'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8')),
  empty = new Uint8ClampedArray(0),
  pictures = { land: empty, edges: empty, walks: empty, heights: empty },
  map = new GameMap(world, pictures, 'sommer', false),
  CLOSED = ['hedge', 'fence', 'white', 'mesh', 'pasture', 'low_wall', 'noise']
// Only what is built counts here, as there are no pictures of streets and water.
map.blocked = (x, y) => map.built(x, y) || map.railed(x, y)

test('no fence, hedge or wall of the map has a hole', () => {
  const holes: string[] = []
  for (const [kind, line] of world.barriers)
    if (CLOSED.includes(kind))
      for (let i = 1; i < line.length; i++) {
        const [[ax, ay], [bx, by]] = [line[i - 1], line[i]],
          n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4) || 1
        for (let k = 0; k <= n; k++) {
          const x = (ax + ((bx - ax) * k) / n) * M,
            y = (ay + ((by - ay) * k) / n) * M - 2
          // The pieces begin and end at whole units.
          if (
            ![-1, 0, 1].some((u) =>
              [-1, 0, 1].some((v) => map.built(x + u, y + v)),
            )
          )
            holes.push(`${kind} at ${x / M}, ${y / M}`)
        }
      }
  expect(holes).toEqual([])
})

test.each([
  ['upright', [20.3, 5], [20.3, 35]],
  ['level', [5, 20.3], [35, 20.3]],
  ['slanting', [8, 5], [32, 35]],
  ['falling', [32, 5], [8, 35]],
  ['steep', [18, 5], [23, 35]],
] as [string, [number, number], [number, number]][])(
  'nobody slips through a fence: %s',
  (_, a, b) => {
    const field = new GameMap(
        {
          ...world,
          buildings: [],
          things: [],
          works: [],
          goals: [],
          motorway: [],
          barriers: [['fence', [a, b]]],
        },
        pictures,
        'sommer',
        false,
      ),
      long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      // Across the fence
      u = (b[1] - a[1]) / long,
      v = (a[0] - b[0]) / long
    field.blocked = (x, y) => field.built(x, y)
    for (let t = 0.2; t <= 0.8; t += 0.01)
      for (const way of [1, -1]) {
        const at = (far: number) => ({
            x: (a[0] + (b[0] - a[0]) * t + u * far * way) * M,
            y: (a[1] + (b[1] - a[1]) * t + v * far * way) * M,
          }),
          man = { ...at(-3), side: 0 as Side, step: 0 }
        expect(fits(field, man.x, man.y)).toBe(true)
        for (let n = 0; n < 60; n++) walk(field, man, u * way, v * way, 1 / 60)
        const gone = ((man.x / M - a[0]) * u + (man.y / M - a[1]) * v) * way
        expect(gone).toBeLessThan(0.5)
      }
  },
)

/** Does one get from here to somewhere this many metres away? */
function leads(x0: number, y0: number, far: number) {
  const seen = new Set<string>(),
    todo = [[x0, y0]]
  while (todo.length) {
    const [x, y] = todo.pop()!,
      key = `${x},${y}`
    if (seen.has(key) || !fits(map, x, y)) continue
    if (Math.max(Math.abs(x - x0), Math.abs(y - y0)) > far * M) return true
    seen.add(key)
    todo.push([x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2])
  }
  return false
}

// Once only the holes in the fences led to these places, most of them doors.
test.each([
  [847, 946.5],
  [-2189.8, 673.5],
  [-2689, 1359.5],
  [-2094.4, 2357.5],
  [-1703, 2513.5],
  [-1697, 2513.5],
  // The tower of the playground at the Mühlpfad, and the cows of Uelzen
  [760, 725.5],
  [-90, 960],
])('the fences leave a way out at %f, %f', (x, y) => {
  expect(leads(Math.round(x * M), Math.round(y * M) + 2, 40)).toBe(true)
})
