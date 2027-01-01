import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { AREAS, inTheGarden, KitaGarden } from '../school/kita'
import { doorsOf } from './houses'
import { GameMap, M, type World } from './map'
import { fits } from './player'
import { placesOf } from '../navigation/places'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8')),
  empty = new Uint8ClampedArray(0),
  map = new GameMap(
    world,
    { land: empty, edges: empty, walks: empty, heights: empty },
    'sommer',
    false,
  )
// Only what is built counts here, as there are no pictures of streets and water.
map.blocked = (x, y) => map.built(x, y) || map.railed(x, y)

const at = (time: string) => new Date(`${time}Z`),
  view = { x: 130 * M, y: 750 * M, w: 80 * M, h: 50 * M }

/** All places, a quarter of a metre apart, to which one walks from here. */
function reached(from: [number, number]) {
  const seen = new Set<string>(),
    todo = [from.map((v) => v * M)]
  while (todo.length) {
    const [x, y] = todo.pop()!,
      key = `${x},${y}`
    if (
      seen.has(key) ||
      x < 128 * M ||
      x > 212 * M ||
      y < 750 * M ||
      y > 835 * M ||
      !fits(map, x, y)
    )
      continue
    seen.add(key)
    for (const [u, v] of [
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ])
      todo.push([x + u, y + v])
  }
  return (x: number, y: number, far = 1) =>
    [...seen].some((key) => {
      const [u, v] = key.split(',').map(Number)
      return Math.hypot(u / M - x, v / M - y) < far
    })
}

test('the garden is fenced in, and one comes in through the gate only', () => {
  const near = reached([134, 769])
  for (const [x, y] of [
    [147.5, 767],
    [144, 783],
    [160, 783],
    [194, 786],
    [201, 776],
    [193, 764.5],
  ])
    expect([x, y, near(x, y)]).toEqual([x, y, true])
  // With the gate shut nobody would get in: each way in leads past the crayons.
  const shut = { x: 136.2 * M, y: 769 * M },
    { blocked } = map
  map.blocked = (x: number, y: number) =>
    (Math.abs(x - shut.x) < 8 && Math.abs(y - shut.y) < 20) || blocked(x, y)
  const outside = reached([134, 764])
  map.blocked = blocked
  expect(outside(134, 790)).toBe(true)
  for (const [x, y] of [
    [147.5, 767],
    [144, 783],
    [194, 786],
  ])
    expect([x, y, outside(x, y)]).toEqual([x, y, false])
})

test('the parish hall can still be entered, and both are places to be led to', () => {
  const hall = map.world.buildings.find((b) => b.look === 'parish')!,
    x = hall.x * M + doorsOf(hall)[0],
    door = map.door(x, (hall.y + hall.h) * M + 1)
  expect(door).toMatchObject({ use: 'parish' })
  const names = placesOf(map).map(({ name }) => name)
  expect(names).toContain('Kindergarten Vorstadtstrolche')
  expect(names).toContain('Philipp-Nicolai-Haus')
})

test('the children are outside on weekdays and not in the rain', () => {
  for (const [time, rain, out] of [
    ['2027-01-01T10:00', false, false],
    ['2027-01-04T10:00', false, true],
    ['2027-01-04T10:00', true, false],
    ['2027-01-04T12:00', false, false],
    ['2027-01-04T15:00', false, true],
    ['2027-01-09T10:00', false, false],
    ['2027-12-27T10:00', false, false],
  ] as const)
    expect([time, rain, inTheGarden(at(time), rain)]).toEqual([time, rain, out])
})

test('they come out, play in their places and go in again', () => {
  let n = 0
  const garden = new KitaGarden(
      map,
      () => (n = (n * 16807 + 11) % 2147483647) / 2147483647,
    ),
    man = { x: 0, y: 0, side: 0 as const, step: 0 },
    run = (time: string, seconds: number) => {
      for (let t = 0; t < seconds; t += 0.1) {
        garden.update(0.1, at(time), false, view)
        for (const one of garden.out) one.update(0.1, man)
      }
    }
  run('2027-06-07T09:29', 1)
  expect(garden.out).toEqual([])
  run('2027-06-07T09:30', 40)
  expect(garden.out).toHaveLength(18)
  for (const { x, y } of garden.out)
    expect(
      AREAS.some(
        ([x0, y0, x1, y1]) =>
          x / M > x0 - 0.5 &&
          x / M < x1 + 0.5 &&
          y / M > y0 - 0.5 &&
          y / M < y1 + 0.5,
      ),
    ).toBe(true)
  run('2027-06-07T11:30', 40)
  expect(garden.out).toEqual([])
})
