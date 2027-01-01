import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { GameMap, M, type World } from './map'
import { fits } from './player'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8')),
  empty = new Uint8ClampedArray(0),
  // Only what is built counts here, as there are no pictures of streets and water.
  map = new GameMap(
    world,
    { land: empty, edges: empty, walks: empty, heights: empty },
    'sommer',
    false,
  ),
  /** The fence between its four corners, as the owner marked them. */
  corners = [
    [166.6, 664.7],
    [185.3, 542.9],
    [355.1, 547.4],
    [358.9, 655.1],
  ]

/** Every place around the sports ground that can be reached on foot, in steps of a quarter of a metre. */
function walked(x: number, y: number, shut = false) {
  const key = (i: number, j: number) => i * 10_000 + j,
    seen = new Set([key(x * 4, y * 4)]),
    next = [[x * 4, y * 4]]
  while (next.length) {
    const [i, j] = next.pop()!
    for (const [a, b] of [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1],
    ]) {
      if (a < 600 || a > 1480 || b < 2120 || b > 2720 || seen.has(key(a, b)))
        continue
      // The gateway between the booth and the fence
      if (shut && b === 2654 && a > 737 && a < 779) continue
      if (!fits(map, (a * M) / 4, (b * M) / 4)) continue
      seen.add(key(a, b))
      next.push([a, b])
    }
  }
  return (at: [number, number]) =>
    seen.has(key(Math.round(at[0] * 4), Math.round(at[1] * 4)))
}

const doorOf = (look: string): [number, number] => {
  const b = world.buildings.find((one) => one.look === look)!
  return [b.x + b.door![0], b.y + b.h + 1]
}
const PITCH: [number, number] = [250, 600],
  STREET: [number, number] = [189, 668]

test('the fence runs along the marked corners', () => {
  const points = world.barriers
    .filter(([kind]) => kind === 'sports_fence')
    .flatMap(([, line]) => line)
  for (const [x, y] of corners)
    expect(
      Math.min(...points.map(([a, b]) => Math.hypot(a - x, b - y))),
    ).toBeLessThan(1)
})

test('only the gateway leads to the pitch, the changing rooms and the clubhouse', () => {
  const open = walked(...STREET),
    shut = walked(...STREET, true)
  for (const at of [PITCH, doorOf('changing'), doorOf('club')]) {
    expect(open(at), String(at)).toBe(true)
    expect(shut(at), String(at)).toBe(false)
  }
})

test('the long building has no door to the street', () => {
  const [x, y] = [205, 666]
  for (let at = 0; at < 29 * M; at += 4)
    expect(map.door(x * M + at, y * M + 2)).toBeNull()
  const [a, b] = doorOf('changing')
  expect(map.door(a * M, (b - 0.8) * M)?.use).toBe('changing')
})

test('tickets are sold outside the fence, and the kiosk is inside', () => {
  const shut = walked(...STREET, true),
    front = (kind: 'sports_kiosk' | 'sports_booth'): [number, number] => {
      const { x, y } = map.sportsCounter(kind)!
      return [x / M, y / M + 1]
    }
  expect(shut(front('sports_booth'))).toBe(true)
  expect(shut(front('sports_kiosk'))).toBe(false)
  expect(walked(...STREET)(front('sports_kiosk'))).toBe(true)
})
