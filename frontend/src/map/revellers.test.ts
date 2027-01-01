import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { homes } from '../play/spots'
import { GameMap, type World } from './map'
import { corners } from './passers'
import { fits } from './player'
import { png } from './png'
import { type Place, placesOf, Revellers } from './revellers'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  map = new GameMap(
    world,
    {
      land: new Uint8ClampedArray(0),
      edges: png('public/map/edges.png'),
      // One byte for each square metre, as the game keeps it
      walks: png('public/map/walks.png').filter((_, i) => i % 4 === 0),
      heights: new Uint8ClampedArray(0),
    },
    'winter',
  ),
  net = corners(map),
  doors = homes(map),
  places = placesOf(map, net),
  far = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y),
  start = { x: world.start.x * 8, y: world.start.y * 8 },
  near = [...places].sort((a, b) => far(a, start) - far(b, start))[0],
  viewOf = ({ x, y }: Place) => ({ x: x - 200, y: y - 200, w: 400, h: 400 })

/** Runs the groups for some seconds and collects where rockets rise. */
function play(
  revellers: Revellers,
  time: { share: number; rate: number; alone?: number },
  seconds: number,
  {
    taken = () => false,
    each = () => {},
  }: { taken?: () => boolean; each?: () => void } = {},
) {
  const fired: { x: number; y: number }[] = []
  for (let i = 0; i < seconds * 30; i++) {
    revellers.update(
      1 / 30,
      { ...time, dark: true },
      viewOf(near),
      near,
      taken,
      (x, y) => fired.push({ x, y }),
    )
    for (const who of revellers.out)
      who.update(1 / 30, { ...near, side: 0, step: 0 })
    each()
  }
  return fired
}

test('groups stand all over the village, off the street and with room', () => {
  expect(places.length).toBeGreaterThan(60)
  expect(far(near, start)).toBeLessThan(60 * 8)
  for (const place of places) {
    expect(place.slots.length).toBeGreaterThanOrEqual(4)
    for (const { x, y } of [place, ...place.slots]) {
      expect(fits(map, x, y)).toBe(true)
      expect(map.edge(1, x, y)).toBeGreaterThan(0)
      expect(map.onRails(x, y)).toBe(false)
    }
    for (const other of places)
      if (other !== place) expect(far(place, other)).toBeGreaterThanOrEqual(256)
  }
})

test('they light rockets that rise from their crate, but none before midnight', () => {
  const revellers = new Revellers(
    map,
    net,
    doors,
    () => false,
    () => undefined as never,
  )
  expect(play(revellers, { share: 1, rate: 0 }, 5)).toEqual([])
  expect(revellers.out.length).toBeGreaterThanOrEqual(4)
  let burning = 0
  const fired = play(revellers, { share: 1, rate: 0.9 }, 20, {
    each: () => (burning = Math.max(burning, revellers.burning().length)),
  })
  expect(burning).toBeGreaterThan(0)
  expect(fired.length).toBeGreaterThan(8)
  // At most four a second, however many groups are in view.
  expect(fired.length).toBeLessThan(130)
  for (const rocket of fired)
    expect(Math.min(...places.map((p) => far(p, rocket)))).toBeLessThan(30)
})

test('they come out of a house or along the street while the player looks, and go in again', () => {
  const revellers = new Revellers(
    map,
    net,
    doors,
    () => false,
    () => undefined as never,
  )
  play(revellers, { share: 0, rate: 0 }, 1)
  expect(revellers.out).toEqual([])
  play(revellers, { share: 1, rate: 0 }, 1)
  const [first] = revellers.out
  expect(
    Math.min(...doors.map((d) => far(d, first))) < 45 || far(first, near) > 180,
  ).toBe(true)
  play(revellers, { share: 1, rate: 0 }, 40)
  expect(revellers.out.length).toBeGreaterThanOrEqual(near.slots.length)
  for (const who of revellers.out) expect(who.idle).toBe(true)
  play(revellers, { share: 0, rate: 0 }, 40)
  expect(revellers.out).toEqual([])
  expect(revellers.items()).toEqual([])
})

test('later in the day the group where the game starts is still there', () => {
  const revellers = new Revellers(
    map,
    net,
    doors,
    () => false,
    () => undefined as never,
  )
  expect(
    play(revellers, { share: 0.01, rate: 0.1 }, 60).length,
  ).toBeGreaterThan(0)
  expect(revellers.out.length).toBeGreaterThanOrEqual(near.slots.length)
})

test("on New Year's Eve one comes out now and then, lights something and goes in", () => {
  const revellers = new Revellers(
      map,
      net,
      doors,
      () => false,
      () => undefined as never,
    ),
    fuses: number[] = []
  let sprays = 0,
    most = 0,
    empty = 0
  const fired = play(revellers, { share: 0, rate: 0, alone: 0.015 }, 20 * 60, {
    each: () => {
      most = Math.max(most, revellers.out.length)
      if (!revellers.out.length) empty++
      fuses.push(revellers.burning().length)
      if (revellers.fountains().length) sprays++
    },
  })
  // About one a minute, and nobody is there in between.
  expect(fired.length).toBeGreaterThan(2)
  expect(fired.length).toBeLessThan(40)
  expect(Math.max(...fuses)).toBeGreaterThan(0)
  expect(sprays).toBeGreaterThan(0)
  expect(most).toBeLessThanOrEqual(3)
  expect(empty).toBeGreaterThan(20 * 60 * 30 * 0.2)
})

test('the group comes also where somebody alone has just been', () => {
  const revellers = new Revellers(
    map,
    net,
    doors,
    () => false,
    () => undefined as never,
  )
  play(revellers, { share: 0, rate: 0, alone: 5 }, 12)
  expect(revellers.out.length).toBeGreaterThan(0)
  play(revellers, { share: 1, rate: 0 }, 90)
  expect(revellers.out.length).toBeGreaterThanOrEqual(near.slots.length)
})

test('groups keep away from where vehicles are parked', () => {
  const parked = (x: number, y: number) => far({ x, y }, near) < 100
  for (const { x, y, slots } of placesOf(map, net, parked))
    for (const spot of [{ x, y }, ...slots])
      expect(parked(spot.x, spot.y)).toBe(false)
})

test('nobody stands where a car is parked', () => {
  const revellers = new Revellers(
    map,
    net,
    doors,
    () => false,
    () => undefined as never,
  )
  play(revellers, { share: 1, rate: 1 }, 1, { taken: () => true })
  expect(revellers.out).toEqual([])
})
