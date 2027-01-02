import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { litAt } from './lights'
import { GameMap, M, type World } from './map'
import { marketHouse, marketLights } from './market'
import { grey, png } from './png'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  none = new Uint8ClampedArray(0),
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: png('public/map/edges.png'),
    walks: grey('public/map/walks.png'),
    heights: none,
  }),
  pieces = world.buildings.filter((b) => b.look === 'market'),
  hall = pieces.find((b) => b.market!.part === 'hall')!

test('the supermarket has its hall, the ramp to the roof and the petrol station', () => {
  for (const part of ['hall', 'ramp', 'pumps', 'tower'])
    expect(pieces.filter((b) => b.market!.part === part)).toHaveLength(1)
  expect(world.buildings.filter((b) => b.shop === 8)).toEqual([hall])
})

test('each piece can be drawn and hides nothing far north of it', () => {
  for (const b of pieces)
    for (const on of [false, true]) {
      const { c } = marketHouse(b, on, on)
      expect(c.w).toBeGreaterThanOrEqual(b.w * M)
      // Only the tall sign reaches higher, and it is narrow.
      const over = b.market!.part === 'tower' ? 13 : 10
      expect(c.h).toBeLessThan((b.h + over) * M)
      for (const [x] of marketLights(b)) expect(x).toBeLessThan(b.w * M)
    }
})

test('one reaches the entrance on foot from the yard and from the street', () => {
  const x = hall.x + hall.door![0],
    south = hall.y + hall.h
  for (let y = south + 1; y < south + 12; y++)
    expect(map.blocked(x * M, y * M), `${y}`).toBe(false)
  // Around the hall in the west, between the house and the petrol station, to the Ostring
  const seen = new Set<string>(),
    next = [[Math.round(x), south + 3]]
  while (next.length) {
    const [u, v] = next.pop()!,
      key = `${u},${v}`
    if (
      seen.has(key) ||
      Math.abs(u - x) > 60 ||
      Math.abs(v - south) > 60 ||
      map.blocked(u * M, v * M)
    )
      continue
    seen.add(key)
    next.push([u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1])
  }
  expect(seen.has('-2320,1704')).toBe(true)
  expect(seen.has('-2260,1738')).toBe(true)
})

test('it is lit while it is open and dark at night and on Sundays', () => {
  const at = (day: number, hour: number) => Date.UTC(2027, 0, day, hour),
    id = world.buildings.indexOf(hall)
  expect(litAt(hall, id, at(5, 18))).toBe(true)
  expect(litAt(hall, id, at(9, 18))).toBe(true)
  expect(litAt(hall, id, at(5, 2))).toBe(false)
  expect(litAt(hall, id, at(10, 18))).toBe(false)
})
