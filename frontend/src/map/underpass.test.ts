import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { GameMap, M, type World } from './map'
import { fits } from './player'
import { grey, png } from './png'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: png('public/map/edges.png'),
    walks: grey('public/map/walks.png'),
    heights: new Uint8ClampedArray(0),
  }),
  [tunnel] = world.underpasses!

/**
 * All places that one reaches on foot from the square, a quarter of a metre apart, so that
 * no step is longer than a fence is thick. Nobody walks
 * around the station here: across the open tracks east of it that is possible.
 */
function reached(through: boolean) {
  const seen = new Set<string>(),
    places: [x: number, y: number][] = [],
    queue: [number, number][] = [[-2311, 1234]],
    [a, b, c, d] = tunnel.box
  while (queue.length) {
    const [x, y] = queue.pop()!,
      key = `${x},${y}`
    if (seen.has(key) || x < -2345 || x > -2250 || y < 1205 || y > 1239)
      continue
    if (!through && x > a && x < c && y > b && y < d) continue
    if (!fits(map, x * M, y * M)) continue
    seen.add(key)
    places.push([x, y])
    for (const s of [-0.25, 0.25]) queue.push([x + s, y], [x, y + s])
  }
  return places
}

/** The places on one of the two platforms: how far beside its track they are. */
const on = (places: [number, number][], platform: number) => {
  const [x0, y0, x1, y1, side] = world.platforms!.at(platform)!
  return places.filter(([x, y]) => {
    const off = (y - y0 - ((y1 - y0) * (x - x0)) / (x1 - x0)) * side
    return x > x0 + 6 && x < x1 && off > 2.6 && off < 4.8
  })
}

test('from the square one reaches both platforms through the tunnel', () => {
  const places = reached(true)
  for (const platform of [-1, -2])
    expect(on(places, platform).length).toBeGreaterThan(50)
})

test('railings close the platforms towards the square and the street', () => {
  const places = reached(false)
  expect(places.length).toBeGreaterThan(1000)
  for (const platform of [-1, -2]) expect(on(places, platform)).toEqual([])
})
