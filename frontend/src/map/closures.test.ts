import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { Roads } from '../vehicles/roads'
import { open } from './closures'
import { type Closure, GameMap, M, type World } from './map'
import { corners } from './passers'
import { png } from './png'
import { Round } from './rounds'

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
  }),
  closures = world.closures!

test('a street is cut off in front of a closed place', () => {
  const west: Closure[] = [[20, 50, -1, 0, 4]]
  expect(open(west, [60, 50], [-10, 50], 5)).toEqual([
    [60, 50],
    [25, 50],
  ])
  expect(open(west, [-10, 50], [60, 50], 5)).toEqual([
    [25, 50],
    [60, 50],
  ])
  expect(open(west, [15, 50], [-10, 50])).toBeNull()
  // Another street beside it stays as it is.
  expect(open(west, [60, 70], [-10, 70])).toEqual([
    [60, 70],
    [-10, 70],
  ])
  expect(open(undefined, [1, 2], [3, 4])).toEqual([
    [1, 2],
    [3, 4],
  ])
})

test('the way to Unna is a building site', () => {
  const [, x, y] = world.works!.find(([kind]) => kind === 'site_unna')!
  expect(map.street(x * M, (y + 9) * M)).toBe('Werler Straße')
  expect(x).toBeLessThan(map.left + 40)
})

test('nobody gets past a closed place on the street', () => {
  // Only at the rim; people may look around the building site of Lünern.
  const rim = closures.filter(
    ([x, y]) => Math.min(x - map.left, y, map.right - x, world.height - y) < 40,
  )
  expect(rim.length).toBe(closures.length - 1)
  for (const [x, y, u, v, half] of rim)
    for (let side = -half; side <= half; side += 0.5) {
      let shut = false
      for (let out = -1.5; out <= 1.5; out += 0.1)
        shut ||= map.blocked(
          (x + u * out - v * side) * M,
          (y + v * out + u * side) * M,
        )
      expect(shut, `${x}, ${y}, ${side}`).toBe(true)
    }
})

test('who warns people stands where the player can go', () => {
  expect(new Set(world.guards!.map(([role]) => role))).toEqual(
    new Set(['worker', 'police', 'forester']),
  )
  for (const [role, x, y] of world.guards!)
    if (role !== 'worker') expect(map.blocked(x * M, y * M)).toBe(false)
})

test('no way for cars, people or ploughs leads through a closed place', () => {
  const net = corners(map),
    { next } = new Roads(map, net),
    round = new Round(map, (length) => length / 60)
  expect([...next.values()].flat().length).toBeGreaterThan(200)
  expect(round.length).toBeGreaterThan(1000)
  for (const [cx, cy, u, v, half] of closures) {
    const out = (x: number, y: number) => (x / M - cx) * u + (y / M - cy) * v,
      near = (x: number, y: number) =>
        Math.abs((y / M - cy) * u - (x / M - cx) * v) < half &&
        out(x, y) > -3 &&
        out(x, y) < 10
    for (const c of net)
      if (c.next.length && near(c.x, c.y))
        expect.fail(`${cx}, ${cy}: ${c.x / M}, ${c.y / M}`)
    for (let i = 0; i < round.length; i++)
      if (near(round.x[i], round.y[i]))
        expect.fail(`${cx}, ${cy}: ${round.x[i] / M}, ${round.y[i] / M}`)
  }
})
