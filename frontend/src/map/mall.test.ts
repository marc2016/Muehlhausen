import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { litAt } from './lights'
import { mallHouse, mallLights } from './mall'
import { GameMap, M, type World } from './map'
import { png } from './png'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  none = new Uint8ClampedArray(0),
  map = new GameMap(world, {
    land: png('public/map/land.png'),
    edges: png('public/map/edges.png'),
    walks: none,
    heights: none,
  }),
  pieces = world.buildings.filter((b) => b.look === 'mall'),
  piece = (part: string) => pieces.find((b) => b.mall!.part === part)!

test('the shopping centre has all its pieces, and the ramp comes last', () => {
  expect(pieces.map((b) => b.mall!.part).sort()).toEqual([
    'deck',
    'entrance',
    'ramp',
    'shops',
  ])
  expect(world.buildings.at(-1)!.mall!.part).toBe('ramp')
})

test('each piece can be drawn and hides nothing far north of it', () => {
  for (const b of pieces)
    for (const on of [false, true]) {
      const { c } = mallHouse(b, on, on)
      expect(c.w).toBeGreaterThanOrEqual(b.w * M)
      expect(c.h).toBeLessThan((b.h + 3) * M)
      for (const [x] of mallLights(b)) expect(x).toBeLessThan(b.w * M)
    }
})

test('one reaches the main entrance on foot and the car park by car', () => {
  const door = piece('entrance'),
    gate = piece('ramp')
  for (let x = door.x + 2; x < door.x + door.w; x += 4)
    expect(map.blocked(x * M, (door.y + door.h + 2) * M)).toBe(false)
  // The drive from the south up to the gate
  for (const [x, y] of [
    [-2650, 1235],
    [-2667, 1219],
    [-2672, 1214],
    [gate.x + gate.w / 2, gate.y + gate.h + 1.5],
  ])
    expect(map.blocked(x * M, y * M), `${x}, ${y}`).toBe(false)
})

test('it is lit in the evening and dark at night', () => {
  const at = (hour: number) => Date.UTC(2027, 0, 5, hour),
    b = piece('shops'),
    id = world.buildings.indexOf(b)
  expect(litAt(b, id, at(18))).toBe(true)
  expect(litAt(b, id, at(2))).toBe(false)
})
