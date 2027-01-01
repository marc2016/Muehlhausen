import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { drive, type Ground, hasRoom } from '../vehicles/drive'
import { KINDS } from '../vehicles/kinds'
import { parked } from '../vehicles/parked'
import { BAYS, machineShed } from './machineshed'
import { GameMap, M, type World } from './map'
import { grey, png } from './png'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8')),
  picture = (name: string) => png(`public/map/${name}.png`),
  map = new GameMap(
    world,
    {
      land: grey('public/map/land.png'),
      edges: picture('edges'),
      walks: grey('public/map/walks.png'),
      heights: picture('height'),
    },
    'sommer',
    false,
  ),
  ground: Ground = { blocked: (x, y) => map.blocked(x, y), road: () => false },
  barn = world.buildings.find((b) => b.look === 'shed')!,
  left = barn.x * M,
  front = (barn.y + barn.h) * M,
  DOWN = Math.PI / 2

test('one walks into the bays, but not through walls and posts', () => {
  for (const at of BAYS)
    for (let y = -55; y < 30; y += 3)
      expect(map.blocked(left + at, front + y)).toBe(false)
  // Between two bays is a post, behind it one room.
  const post = left + (BAYS[0] + BAYS[1]) / 2
  expect(map.blocked(post, front - 2)).toBe(true)
  expect(map.blocked(post, front - 20)).toBe(false)
  expect(map.blocked(left + 40, front - 2)).toBe(true)
  expect(map.blocked(left + BAYS[0], front - 74)).toBe(true)
  // It is no house any more.
  expect(map.door(left + barn.w * M * 0.32, front + 2)).toBe(null)
})

test('machines stand inside, and there is room for one more', () => {
  const inside = parked(ground, world).filter((v) => map.garaged(v.x, v.y))
  expect(
    inside.filter(({ y }) => Math.abs(y - front) < 80).map(({ kind }) => kind),
  ).toEqual(['baler', 'tractor', 'giant'])
  const at = { x: left + BAYS[3], y: front - 34, angle: DOWN, speed: 0 }
  for (const kind of ['tractor', 'giant', 'telehandler', 'car'] as const)
    expect(hasRoom(ground, at, KINDS[kind].size), kind).toBe(true)
})

test('a tractor drives out to the yard and back in', () => {
  const { size } = KINDS.tractor,
    at = { x: left + BAYS[1], y: front - 34, angle: DOWN, speed: 0 }
  for (let t = 0; t < 1.2; t += 0.05) drive(ground, at, size, 0, 1, 0.05)
  expect(at.y).toBeGreaterThan(front + 10)
  for (let t = 0; t < 3; t += 0.05) drive(ground, at, size, 0, -1, 0.05)
  expect(map.garaged(at.x, at.y)).toBe(true)
})

test('what is partly inside is drawn behind the front', () => {
  const x = left + BAYS[1]
  expect(map.depthAt(x, front + 10, front - 20)).toBeLessThan(front)
  expect(map.depthAt(x, front + 40, front + 10)).toBe(front + 40)
})

test('its picture is as wide as the building, with holes for the bays', () => {
  const { c, ov } = machineShed(barn, false, false)
  expect(c.w).toBeGreaterThanOrEqual(barn.w * M)
  expect(ov).toBeGreaterThan(0)
})
