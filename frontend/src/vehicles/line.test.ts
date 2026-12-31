import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { corners } from '../map/passers'
import { png } from '../map/png'
import { Track } from '../map/trains'
import { calls, LINE, route, stopsOf } from './line'
import { Roads } from './roads'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  picture = (name: string) => png(`public/map/${name}.png`),
  map = new GameMap(world, {
    land: picture('land'),
    edges: picture('edges'),
    walks: picture('walks'),
    heights: picture('height'),
  })

test('buses stop at the station in both directions, off the railway', () => {
  const roads = new Roads(map, corners(map)),
    tracks = world.rails.slice(0, 2).map((line) => new Track(line)),
    LONG = 12 * M
  for (const via of [LINE, [...LINE].reverse()]) {
    const way = route(roads, via),
      stops = calls(roads, way, stopsOf(map)),
      station = stops.filter(({ stop }) => stop.name === 'Bahnhof')
    expect(station).toHaveLength(1)
    for (const { front, edge } of station) {
      const a = way[edge],
        b = way[(edge + 1) % way.length],
        long = Math.hypot(b.x - a.x, b.y - a.y)
      for (const back of [0, LONG]) {
        const x = front.x - ((b.x - a.x) / long) * back,
          y = front.y - ((b.y - a.y) / long) * back
        for (const track of tracks)
          expect(track.locate(x, y).far).toBeGreaterThan(5 * M)
      }
    }
    console.log(stops.map(({ stop }) => stop.name).join(', '))
  }
})
