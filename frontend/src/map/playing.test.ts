import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { M, type World } from './map'
import {
  childrenAt,
  groundsOf,
  Playground,
  type PlaySeat,
  playSeats,
  type Ride,
  SLID,
} from './playing'
import { atKita } from '../school/kita'
import { atSchool } from '../school/yard'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8')),
  all = playSeats(world, M),
  grounds = groundsOf(all, M),
  /** Those at the Uelzener Hellweg */
  seats = grounds.find(([{ x }]) => x < -300 * M)!,
  seat = (ride: Ride) => seats.find((s) => s.ride === ride)!

/** Somebody is on this seat for so many seconds. */
function ride(on: PlaySeat, seconds: number) {
  const ground = new Playground(seats),
    lifts = []
  let now = 0
  for (; now <= seconds * 1000; now += 50) {
    ground.update(0.05, new Set([on]), now)
    lifts.push(ground.lift(on, now))
  }
  return { ground, lifts, now: now - 50 }
}

it('has a seat of its own for everybody', () => {
  const places = new Set(all.map(({ x, y }) => `${x},${y}`))
  expect(seats).toHaveLength(13)
  expect(all).toHaveLength(51)
  expect(places.size).toBe(51)
  for (const { x, y } of all)
    expect([Number.isInteger(x), Number.isInteger(y)]).toEqual([true, true])
})

it('swings, seesaws and turns while somebody is on it, and comes to rest', () => {
  for (const kind of ['swing', 'nest', 'seesaw', 'carousel'] as Ride[]) {
    const { ground, lifts } = ride(seat(kind), 8),
      ups = lifts.map(({ y }) => y)
    expect(Math.max(...ups) - Math.min(...ups), kind).toBeGreaterThan(4)
    for (let i = 0; i < 100; i++) ground.update(0.05, new Set(), 9000 + i * 50)
    const before = ground.lift(seat(kind), 15000)
    ground.update(0.05, new Set(), 15000)
    expect(ground.lift(seat(kind), 15000)).toEqual(before)
  }
})

it('goes up the ladder and down the slide, once', () => {
  const slide = seat('slide'),
    { ground, lifts, now } = ride(slide, SLID)
  expect(Math.max(...lifts.map(({ y }) => y))).toBeGreaterThan(25)
  expect(lifts.at(-1)!.y).toBeLessThan(5)
  expect(lifts.at(-1)!.x).toBeLessThan(lifts[0].x - 30)
  expect(ground.down(slide, now)).toBe(true)
  expect(ground.down(slide, now - 500)).toBe(false)
})

it('shows who is up in the hut behind its boards', () => {
  const tower = seat('tower')
  expect(ride(tower, 1).lifts.at(-1)!.base).toBeGreaterThan(tower.piece.y)
  expect(ride(tower, 3).lifts.at(-1)!.base).toBeLessThan(tower.piece.y)
})

it('leaves free seats beside the children, and a partner on the seesaw', () => {
  for (let hour = 0; hour < 50; hour++) {
    const children = childrenAt(seats, hour, 5)
    expect(children.size).toBeLessThanOrEqual(5)
    expect(new Set(children.values()).size).toBe(children.size)
    const free = new Set(
      seats.filter((s) => !children.has(s)).map(({ ride }) => ride),
    )
    expect(free.size).toBe(7)
    expect(children.has(seat('seesaw'))).toBe(true)
  }
})

it('tells the playgrounds apart', () => {
  // At the Mühlpfad, at the school with the kindergarten behind it, at the Hellweg and
  // at the Dreishofstraße
  const sizes = grounds.map(({ length }) => length)
  expect(sizes.sort((a, b) => a - b)).toEqual([8, 12, 13, 18])
  const school = grounds.filter(([{ piece }]) =>
    atSchool(piece.x / M, piece.y / M),
  )
  expect(school).toHaveLength(1)
  const theirs = school[0].map(({ piece: { x, y } }) => [x / M, y / M] as const)
  expect(theirs.filter(([x, y]) => atSchool(x, y))).toHaveLength(12)
  expect(theirs.filter(([x, y]) => atKita(x, y))).toHaveLength(6)
  for (const ground of grounds)
    for (let hour = 0; hour < 50; hour++) {
      const children = childrenAt(ground, hour, 5)
      for (const ride of new Set(ground.map(({ ride }) => ride)))
        expect(
          ground.some((s) => s.ride === ride && !children.has(s)),
          ride,
        ).toBe(true)
    }
})
