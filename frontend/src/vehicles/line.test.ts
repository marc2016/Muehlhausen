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

test('two lines join the town of Unna with the villages', () => {
  for (const ways of names('4'))
    expect(ways).toEqual(
      expect.arrayContaining([
        'Bahnhof',
        'Bahnhof Unna',
        'CKU Unna Mitte',
        'Lindenbrauerei',
        'Markt / Ostring',
      ]),
    )
  const [round, ...others] = names('5')
  expect(others).toEqual([])
  expect(round).toEqual(
    expect.arrayContaining([
      'Bahnübergang',
      'Bahnhof Unna',
      'Kreishaus',
      'Kurpark',
    ]),
  )
  // Only at the two stations people find more than one line.
  const four = new Set(names('4').flat())
  expect([...four].filter((n) => round.includes(n))).toEqual(['Bahnhof Unna'])
})

test('buses drive round the old town of Unna anticlockwise only', () => {
  const ring = [
      [-2299, 1567, 0, -1],
      [-2371, 1291, -1, 0],
      [-2780, 1267, -1, 0],
      [-2601, 1983, 1, 0],
      [-2360, 1740, 0, -1],
    ],
    passed = new Set<number>()
  for (const line of LINES)
    for (const via of line.ways) {
      const way = route(roads, via)
      way.forEach((a, i) => {
        const b = way[(i + 1) % way.length],
          long = Math.hypot(b.x - a.x, b.y - a.y) || 1,
          u = (b.x - a.x) / long,
          v = (b.y - a.y) / long
        ring.forEach(([x, y, p, q], n) => {
          const dx = x * M - a.x,
            dy = y * M - a.y,
            along = dx * u + dy * v
          if (along < 0 || along > long || Math.abs(dy * u - dx * v) > 6 * M)
            return
          expect(u * p + v * q, `${line.name} at ${x}, ${y}`).toBeGreaterThan(0)
          passed.add(n)
        })
      })
    }
  expect(passed.size).toBe(ring.length)
})
