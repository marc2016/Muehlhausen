import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { corners } from '../map/passers'
import { grey, png } from '../map/png'
import { Track } from '../map/trains'
import { calls, LINES, route, stopsOf } from './line'
import { Roads } from './roads'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  picture = (name: string) => png(`public/map/${name}.png`),
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: picture('edges'),
    walks: grey('public/map/walks.png'),
    heights: picture('height'),
  })

const roads = new Roads(map, corners(map)),
  /** The names of the stops in each direction of a line. */
  names = (line: string) =>
    LINES.find(({ name }) => name === line)!.ways.map((via) =>
      calls(roads, route(roads, via), stopsOf(map)).map(
        ({ stop }) => stop.name,
      ),
    )

test('buses stop at the station in both directions, off the railway', () => {
  const tracks = world.rails.slice(0, 2).map((line) => new Track(line)),
    LONG = 12 * M
  for (const via of [...LINES[0].ways, ...LINES[2].ways]) {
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
  }
})

test('each line has places of its own in both directions', () => {
  const own = {
    1: ['In den Bruchgärten', 'Heerener Straße'],
    2: ['Wohnpark Uelzen', 'Mitte', 'Bahnhof Uelzen', 'Osterfeldschule'],
    3: ['See', 'Werler Straße', 'Lünern', 'Mühlhauser Berg'],
  }
  for (const [line, places] of Object.entries(own))
    for (const ways of names(line))
      expect(ways).toEqual(expect.arrayContaining(places))
  const [one, two, three] = ['1', '2', '3'].map((n) => new Set(names(n).flat()))
  // People change between the lines at a few stops only.
  expect([...one].filter((n) => two.has(n)).sort()).toEqual([
    'Denkmal',
    'Zum Osterfeld',
  ])
  expect([...one].filter((n) => three.has(n)).sort()).toEqual([
    'Bahnhof',
    'Siedlung Hohlweg',
  ])
  expect([...two].filter((n) => three.has(n))).toEqual([])
})
