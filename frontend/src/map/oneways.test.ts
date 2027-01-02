import { readFileSync } from 'node:fs'
import { beforeAll, expect, test } from 'vitest'

import { Roads, Way } from '../vehicles/roads'
import { GameMap, M, type World } from './map'
import { wrongWay } from './oneways'
import { type Corner, corners } from './passers'
import { png } from './png'
import { Post } from './post'
import { Round } from './rounds'

let map: GameMap, net: readonly Corner[], roads: Roads
beforeAll(() => {
  const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World
  map = new GameMap(world, {
    land: new Uint8ClampedArray(0),
    edges: png('public/map/edges.png'),
    walks: png('public/map/walks.png').filter((_, i) => i % 4 === 0),
    heights: new Uint8ClampedArray(0),
  })
  net = corners(map)
  roads = new Roads(map, net)
})

const at = (x: number, y: number) =>
  net.find((c) => Math.abs(c.x / M - x) < 0.06 && Math.abs(c.y / M - y) < 0.06)!
/** The island in the Heerener Straße: its tip in the north and its two corners. */
const island = () => ({
  tip: at(663.5, 501),
  west: at(657.1, 576.9),
  east: at(674.4, 571.6),
  bend: at(669.7, 547.8),
})

/** Which arm is a place on, and how far does a direction lead to the south there? */
function arm(x: number, y: number) {
  const { tip, west, bend } = island()
  // Away from the junctions at both ends.
  if (y < 515 * M || y > 560 * M) return null
  const line = (to: Corner) =>
    tip.x + ((y - tip.y) / (to.y - tip.y)) * (to.x - tip.x)
  if (Math.abs(x - line(west)) < 4 * M && x < line(west) + 2.2 * M)
    return 'west'
  return Math.abs(x - line(bend)) < 4 * M ? 'east' : null
}

test('cars pass the island to the south in the west and to the north in the east', () => {
  const { tip, west, bend, east } = island()
  expect(wrongWay(map, west, tip)).toBe(true)
  expect(wrongWay(map, tip, west)).toBe(false)
  for (const list of [roads.next, roads.open]) {
    expect(list.get(tip)).toContain(west)
    expect(list.get(west)).not.toContain(tip)
    expect(list.get(east)).toContain(bend)
    expect(list.get(bend)).toEqual([tip])
    expect(list.get(tip)).not.toContain(bend)
  }
})

test('nobody turns round at the island', () => {
  const { tip, west } = island(),
    north = net.find((c) => roads.next.get(c)!.includes(tip) && c.y < tip.y)!
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 60; i++) {
    const way = new Way(roads, north, tip, 0, random)
    let passed = false
    for (let far = 0; far < 200 * M && way.street[1]; far += 20) {
      way.go(20)
      if (way.street[1] === west) passed = true
      if (passed) expect(way.street[1]).not.toBe(tip)
    }
    expect(passed).toBe(true)
  }
})

test('the post and those who clear the streets keep to it, too', () => {
  const lines = [
    ...new Post(map, () => 0.5).deliveries.map(({ lane }) => lane.points),
  ]
  const round = new Round(map, (long) => long)
  lines.push(Array.from(round.x, (x, i) => ({ x, y: round.y[i] })))
  expect(lines).toHaveLength(3)
  for (const points of lines) {
    const seen = new Set<string>()
    for (let i = 1; i < points.length; i++) {
      const on = arm(points[i].x, points[i].y),
        south = points[i].y - points[i - 1].y
      if (!on || Math.abs(south) < 0.5) continue
      seen.add(on)
      expect(south > 0, `${on} at ${points[i].y / M}`).toBe(on === 'west')
    }
    expect([...seen].sort()).toEqual(['east', 'west'])
  }
})
