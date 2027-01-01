import { UNNA } from './villages'
import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { DRAWN } from './roomArt'
import { doorsOf } from './houses'
import { type Interior, storeysOf, type Use } from './interior'
import type { World } from './map'
import { fits } from './player'
import { ROOMS } from './rooms'

const world = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World
interface Home {
  b: World['buildings'][number]
  id: number
  door: number
  use?: Use
}
/** Every home of the villages, with its number and its door, and one in eight of the thousands in Unna. */
const homes: Home[] = world.buildings.flatMap((b, id) =>
  b.form === 'haus' && (b.x >= UNNA || id % 8 === 0)
    ? doorsOf(b).map((_, door) => ({ b, id, door }))
    : [],
)
const barns: Home[] = world.buildings.flatMap((b, id) =>
  b.form === 'scheune' && !b.wing && !b.look && !b.brewery && !b.pub
    ? [{ b, id, door: 0, use: 'barn' as const }]
    : [],
)
const fire: Home = { ...homes[0], use: 'fire' },
  parish: Home = { ...homes[0], use: 'parish' },
  club: Home = { ...homes[0], use: 'club' },
  changing: Home = { ...homes[0], use: 'changing' }
const all = [...homes, ...barns, fire, parish, club, changing]
const layout = ({ b, id, door, use }: Home) =>
  // Some with the beds of children
  storeysOf(b, id, door, { children: id % 3, use })
const kindsOf = (house: Interior) => house.rooms.map(({ kind }) => kind)

test('a home is the same on every visit, and homes differ', () => {
  expect(homes.length).toBeGreaterThan(400)
  for (const home of homes) expect(layout(home)).toEqual(layout(home))

  const kinds = new Set(homes.map((home) => JSON.stringify(layout(home))))
  expect(kinds.size).toBe(homes.length)
})

test('every home has the rooms one needs, and children have their own', () => {
  const counts = new Set<number>()
  for (const home of homes) {
    const storeys = layout(home),
      kinds = storeys.flatMap(kindsOf),
      cots = storeys
        .flatMap(({ pieces }) => pieces)
        .filter(({ kind }) => kind === 'cot')
    for (const kind of ['kitchen', 'living', 'bedroom', 'bath'])
      expect(kinds).toContain(kind)
    expect(storeys.flatMap((s) => s.pieces).map((p) => p.kind)).toContain('bed')
    expect(cots.length).toBe(home.id % 3)
    expect(kinds.includes('kids')).toBe(home.id % 3 > 0)
    counts.add(kinds.length)
  }
  expect(counts.size).toBeGreaterThan(5)
})

test('the storeys fit the height of the house', () => {
  let cellars = 0
  for (const home of homes) {
    const levels = layout(home).map(({ level }) => level),
      { floors, shape } = home.b
    expect(levels).toEqual([...levels].sort((a, b) => a - b))
    for (let level = 0; level < floors; level++) expect(levels).toContain(level)
    expect(Math.max(...levels)).toBeLessThanOrEqual(
      shape === 'flat' ? floors - 1 : floors,
    )
    if (levels[0] < 0) cellars++
  }
  expect(cellars / homes.length).toBeGreaterThan(0.7)
  expect(layout(barns[0]).length).toBe(2)
})

test('furniture stands inside its room and not in other furniture', () => {
  // Hundreds of thousands of pairs: one `expect` for each would take seconds.
  const wrong: string[] = []
  for (const home of all)
    for (const { rooms, pieces } of layout(home))
      for (const p of pieces) {
        const room = rooms.find((r) => p.x >= r.x && p.x + p.w <= r.x + r.w)
        if (!room) wrong.push(`${home.id}: ${p.kind} in no room`)
        for (const q of pieces)
          if (
            p !== q &&
            p.x < q.x + q.w &&
            q.x < p.x + p.w &&
            p.y - p.d < q.y &&
            q.y - q.d < p.y
          )
            wrong.push(`${home.id}: ${p.kind} in ${q.kind} in ${room?.kind}`)
      }
  expect(wrong).toEqual([])
})

/** All points that can be reached on foot on one storey. */
function walked(house: Interior, from: [number, number]) {
  const seen = new Set([0]),
    next = [0],
    points: [number, number][] = []
  while (next.length) {
    // Steps to the right and down, in one number.
    const at = next.pop()!,
      down = Math.round(at / 1000),
      x = from[0] + (at - down * 1000) * 4,
      y = from[1] + down * 4
    if (!fits(house, x, y)) continue
    points.push([x, y])
    for (const to of [at + 1, at - 1, at + 1000, at - 1000])
      if (!seen.has(to)) {
        seen.add(to)
        next.push(to)
      }
  }
  return points
}

// Thousands of rooms to walk through: a busy machine needs more than five seconds.
test('every room can be reached from the door, over the stairs, and back', () => {
  for (const home of all) {
    const storeys = layout(home),
      ground = storeys.find(({ level }) => level === 0)!,
      seen = new Set([0]),
      next: [Interior, [number, number]][] = [
        [ground, [ground.door!, ground.h - 2]],
      ]
    while (next.length) {
      const [house, from] = next.pop()!,
        points = walked(house, from)
      if (house.door !== null)
        expect(points.some(([, y]) => y > house.h + 6)).toBe(true)
      for (const room of house.rooms)
        expect(
          points.some(([x, y]) => x > room.x && x < room.x + room.w && y < 48),
          room.kind,
        ).toBe(true)
      for (const { x, to, land } of house.flights) {
        if (to === null) continue
        expect(
          points.some(([a, y]) => y < 4 && Math.abs(a - x) < 5),
          `stairs from ${house.name}`,
        ).toBe(true)
        const there = storeys.find(({ level }) => level === to)!
        // One comes out at stairs, and not in the furniture.
        expect(there.flights.some((f) => f.x === land)).toBe(true)
        const y = there.landing(land)
        expect(fits(there, land, y)).toBe(true)
        if (seen.has(to)) continue
        seen.add(to)
        next.push([there, [land, y]])
      }
    }
    expect(seen.size).toBe(storeys.length)
  }
}, 20_000)

test('there is a picture of everything on the walls and on the floor', () => {
  for (const { wall, litter = [] } of Object.values(ROOMS)) {
    for (const kind of wall) expect(DRAWN.wall, kind).toContain(kind)
    for (const kind of litter) expect(DRAWN.litter, kind).toContain(kind)
  }
  // Nothing was drawn in vain.
  const all = Object.values(ROOMS)
  for (const kind of DRAWN.wall)
    expect(
      all.some(({ wall }) => wall.includes(kind)),
      kind,
    ).toBe(true)
  for (const kind of DRAWN.litter)
    expect(
      all.some(({ litter }) => litter?.includes(kind)),
      kind,
    ).toBe(true)
})

test('one comes out of the stairs with room to walk away to a side', () => {
  for (const home of all) {
    const storeys = layout(home)
    for (const from of storeys)
      for (const { to, land } of from.flights) {
        if (to === null) continue
        const house = storeys.find(({ level }) => level === to)!,
          y = house.landing(land),
          free = (way: number) => {
            for (let i = 0; i <= 30; i++)
              if (!fits(house, land + way * i, y)) return false
            return true
          }
        expect(free(-1) || free(1), `${home.id} ${house.name}`).toBe(true)
      }
  }
})
