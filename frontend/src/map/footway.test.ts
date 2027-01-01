import { expect, test } from 'vitest'

import { dislike, footway, sides, type Spot } from './footway'
import { type GameMap, M } from './map'

/**
 * A street from west to east with its middle at y = 20, eight metres wide, and
 * a pavement of three metres on both sides. Metres that are in `walls` are shut.
 */
function street(
  walls: (x: number, y: number) => boolean = () => false,
  zebras: number[][] = [],
  pavement = 3,
) {
  return {
    left: 0,
    right: 80,
    W: 80,
    H: 40,
    swimmable: () => false,
    world: { zebras },
    edge: (channel: number, _x: number, y: number) =>
      channel === 1 ? Math.abs(y - 20 * M) - 4 * M : 99,
    walk: (_x: number, y: number) =>
      Math.abs(y - 20 * M) - (pavement ? 4 + pavement : -9) * M,
    blocked: (x: number, y: number) =>
      x < 0 ||
      y < 0 ||
      x >= 80 * M ||
      y >= 40 * M ||
      walls(Math.floor(x / M), Math.floor(y / M)),
  } as unknown as GameMap
}
const at = (x: number, y: number): Spot => ({ x: x * M, y: y * M })

/** Every point of a way, a few units apart. */
function points(from: Spot, way: Spot[]) {
  return way.flatMap((b, i) => {
    const a = i ? way[i - 1] : from
    return Array.from({ length: 50 }, (_, k) => ({
      x: a.x + ((b.x - a.x) * (k + 1)) / 50,
      y: a.y + ((b.y - a.y) * (k + 1)) / 50,
    }))
  })
}

test('there is a place to walk on both pavements', () => {
  const [right, left] = sides(street(), at(40, 20), 1, 0)
  expect(right.y / M).toBeGreaterThan(24)
  expect(right.y / M).toBeLessThan(27)
  expect(left.y / M).toBeGreaterThan(13)
  expect(left.y / M).toBeLessThan(16)
})

test('a street without a pavement has room at its side', () => {
  const map = street(undefined, [], 0)
  for (const { x, y } of sides(map, at(40, 20), 1, 0))
    expect(Math.abs(map.edge(1, x, y))).toBeLessThan(10)
})

test('whoever can stay on the pavement does not cross the street', () => {
  const map = street(),
    from = at(20, 25.5),
    way = footway(map, from, [at(40, 14.5), at(40, 25.5)])!
  expect(way.at(-1)!.y).toBeGreaterThan(24 * M)
  for (const { x, y } of points(from, way))
    expect(map.edge(1, x, y)).toBeGreaterThan(0)
})

test('the way leads around a lamp', () => {
  const map = street((x, y) => x === 30 && y === 25),
    from = at(20, 25.5),
    way = footway(map, from, [at(40, 25.5)])!
  for (const { x, y } of points(from, way)) {
    expect(map.blocked(x, y)).toBe(false)
    expect(dislike(map, x, y)).toBeLessThan(20)
  }
})

test('a street is crossed straight, and on a zebra crossing if one is near', () => {
  const crossed = (map: GameMap) => {
    const from = at(20, 25.5),
      way = footway(map, from, [at(30, 14.5)])!
    return points(from, way)
      .filter(({ x, y }) => map.edge(1, x, y) < -10)
      .map(({ x }) => x / M)
  }
  const straight = crossed(street())
  expect(Math.max(...straight) - Math.min(...straight)).toBeLessThan(5)
  const zebra = crossed(street(undefined, [[36, 20, 1, 0, 8]]))
  expect(Math.min(...zebra)).toBeGreaterThan(33)
  expect(Math.max(...zebra)).toBeLessThan(39)
})

test('there is no way out of a garden with a fence', () => {
  const map = street(
    (x, y) =>
      Math.max(Math.abs(x - 40), Math.abs(y - 33)) === 4 ||
      Math.max(Math.abs(x - 40), Math.abs(y - 33)) === 5,
  )
  expect(footway(map, at(40, 33), [at(40, 25.5)])).toBeNull()
})
