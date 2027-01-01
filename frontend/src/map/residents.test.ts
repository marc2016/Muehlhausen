import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { homes } from '../play/spots'
import { VillageClock } from './calendar'
import { GameMap, M, type World } from './map'
import { png } from './png'
import { CYCLE, GONE, levelAt, Residents, Shift, stripOf } from './residents'
import { lying, type Stroke } from './slabs'
import { groundOf, paintSlabs } from './slabsview'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  map = new GameMap(
    { ...world, things: [], barriers: [] },
    {
      land: new Uint8ClampedArray(0),
      edges: png('public/map/edges.png'),
      // One byte for each square metre, as the game keeps it
      walks: png('public/map/walks.png').filter((_, i) => i % 4 === 0),
      heights: new Uint8ClampedArray(0),
    },
    'winter',
  ),
  doors = homes(map),
  strips = doors.map((door) => {
    const others = doors.filter((d) => d !== door)
    return stripOf(map, door, others)
  }),
  all = { x: map.left * M, y: 0, w: 1e6, h: 1e6 },
  hold = () => undefined as never,
  noon = Date.parse('2027-01-15T12:00Z')

test('many homes have a pavement in front, and it is clear of the street', () => {
  const found = strips.filter((s) => !!s)
  expect(found.length).toBeGreaterThan(40)
  for (const strip of found)
    for (let x = strip.left; x <= strip.right; x += 4) {
      expect(map.edge(1, x, levelAt(strip, x))).toBeGreaterThan(0)
      expect(map.blocked(x, levelAt(strip, x))).toBe(false)
    }
})

test('somebody comes out, clears, grits and goes in again', () => {
  const strip = strips.find((s) => !!s)!,
    shift = new Shift(strip, 1000, 5, false),
    [{ legs }] = shift.people
  expect(legs[0].from).toMatchObject(strip.door)
  expect(legs.at(-1)!.to).toMatchObject(strip.door)
  // One leg begins where the one before ends.
  for (let i = 1; i < legs.length; i++) {
    expect(legs[i].from).toEqual(legs[i - 1].to)
    expect(legs[i].start).toBe(legs[i - 1].end)
  }
  const bare = () => 0
  expect(shift.strokes(1000, bare)).toEqual([])
  const done = shift.strokes(shift.end, bare)
  expect(done.some(({ grit }) => grit)).toBe(true)
  expect(done.some(({ grit }) => !grit)).toBe(true)
  // It snows over in the end.
  expect(shift.strokes(shift.end + GONE, bare)).toEqual([])
})

/** How many come out within one cycle around noon. */
function count(weather: string) {
  const clock = new VillageClock(`?wetter=${weather}`),
    residents = new Residents(map, doors, clock, hold),
    seen = new Set<number>()
  for (let t = 0; t < CYCLE; t += 60) {
    residents.update(noon / 1000 + t, true, all)
    for (const { start, strip } of residents.current)
      if (start >= noon / 1000 && start < noon / 1000 + CYCLE)
        seen.add(doors.indexOf(strip.door as (typeof doors)[number]))
  }
  return seen.size
}

test('after snow more of them come out', () => {
  const homesWith = strips.filter((s) => !!s).length,
    dry = count('sonne'),
    snowy = count('schnee')
  expect(dry).toBeGreaterThan(0)
  expect(dry).toBeLessThan(homesWith * 0.25)
  expect(snowy).toBeGreaterThan(homesWith * 0.35)
})

test('all players see the same residents, and nobody in summer', () => {
  const clock = new VillageClock('?wetter=schnee'),
    [a, b] = [0, 1].map(() => new Residents(map, doors, clock, hold)),
    where = (r: Residents) =>
      r.out.map(({ x, y, person }) => [x, y, person]).sort()
  // One of them has been there for longer.
  for (let t = 0; t < 40; t++) a.update(noon / 1000 + t, true, all)
  b.update(noon / 1000 + 39, true, all)
  expect(where(a).length).toBeGreaterThan(0)
  expect(where(a)).toEqual(where(b))
  a.update(noon / 1000 + 40, false, all)
  expect(a.out).toEqual([])
})

test('heaps lie beside what is cleared, and a snowman uses them up', () => {
  const stroke: Stroke = { x: 0, y: 0, w: 14, h: 9, cover: 0, grit: false },
    heaps = [0, 5, 50].map((x) => ({ x, y: 12, sort: 0 }))
  expect(lying(heaps, [stroke], [])).toEqual([heaps[0], heaps[2]])
  expect(lying(heaps, [{ ...stroke, y: 10 }], [])).toEqual([heaps[2]])
  expect(lying(heaps, [], [{ x: -30, y: 20 }])).toEqual([heaps[2]])
})

test('slabs show where the snow is cleared, until it has covered them', () => {
  const strip = strips.find((s) => !!s)!,
    x = strip.door.x,
    y = levelAt(strip, x),
    x0 = Math.floor(x / 128) * 128,
    y0 = Math.floor(y / 128) * 128,
    kinds = groundOf(map, x0, y0),
    drawn = (cover: number) => {
      const id = {
        data: new Uint8ClampedArray(256 * 256 * 4),
        width: 256,
        height: 256,
      }
      paintSlabs(
        id,
        kinds,
        x0,
        y0,
        [{ x, y, w: 14, h: 9, cover, grit: false }],
        1,
      )
      return id.data.filter((v, i) => i % 4 === 3 && v).length
    }
  expect(drawn(0)).toBeGreaterThan(500)
  expect(drawn(0.5)).toBeLessThan(drawn(0))
  expect(drawn(1)).toBe(0)
})
