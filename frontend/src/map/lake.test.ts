import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import { Fleet } from '../vehicles/fleet'
import { onFoot } from '../navigation/onfoot'
import { placesOf } from '../navigation/places'
import { homes } from './animals'
import { swims } from './fish'
import { GameMap, M, type World } from './map'
import { walk } from './player'
import { grey, png } from './png'
import { depthAt, SLOW } from './swim'
import type { TextureStore } from './textures'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  picture = (name: string) => png(`public/map/${name}.png`),
  images = {
    land: grey('public/map/land.png'),
    edges: picture('edges'),
    walks: grey('public/map/walks.png'),
    heights: picture('height'),
  },
  summer = new GameMap(world, images, 'sommer'),
  winter = new GameMap(world, images, 'winter'),
  middle = { x: 1580 * M, y: 1700 * M },
  fleetOf = (map: GameMap) =>
    new Fleet({} as Scene, {} as TextureStore, map, world)

test('one walks on the lake in winter only', () => {
  expect(summer.blocked(middle.x, middle.y)).toBe(true)
  expect(summer.ice(middle.x, middle.y)).toBe(false)
  expect(winter.blocked(middle.x, middle.y)).toBe(false)
  expect(winter.ice(middle.x, middle.y)).toBe(true)
})

test('streams and ponds do not freeze over', () => {
  for (const [, line] of world.streams)
    for (const [x, y] of line) expect(winter.ice(x * M, y * M)).toBe(false)
})

test('the jetty and the slipway can be walked on in every season', () => {
  const [[x, y, wide, long]] = world.jetties!,
    [[a, b, w, h]] = world.slipways!
  for (const map of [summer, winter]) {
    for (let v = 1; v < long; v++)
      expect(map.blocked((x + wide / 2) * M, (y + v) * M)).toBe(false)
    for (let v = 1; v < h; v++)
      expect(map.blocked((a + w / 2) * M, (b + v) * M)).toBe(false)
  }
})

test('cars stay off the ice, and ice skates stay on it', () => {
  const fleet = fleetOf(winter),
    man = { ...middle, side: 0 as const, step: 0 },
    land = { x: 1520 * M, y: 1515 * M }
  expect(fleet.unpack('iceskates', man)).toBe(true)
  expect(fleet.blocked(middle.x, middle.y)).toBe(false)
  expect(fleet.blocked(land.x, land.y)).toBe(true)
  // Those who walk around meanwhile are not held up.
  expect(fleet.sorted().blocked(land.x, land.y)).toBe(false)
  for (let i = 0; i < 60; i++) fleet.drive(0, 1, 1 / 30)
  expect(fleet.driven!.y - middle.y).toBeGreaterThan(20 * M)
  fleet.stop()
  for (let i = 0; i < 60 && fleet.driven; i++)
    if (!fleet.leave(man)) fleet.drive(0, 0, 1 / 30)
  expect(fleet.driven).toBeNull()

  const [car] = fleet.vehicles
  fleet.enter(car)
  expect(fleet.blocked(middle.x, middle.y)).toBe(true)
})

test('whoever stands on the ice when it melts gets ashore', () => {
  expect(winter.ashore(middle.x, middle.y)).toBeNull()
  const at = summer.ashore(middle.x, middle.y)!
  expect(summer.blocked(at.x, at.y)).toBe(false)
  expect(summer.ashore(at.x, at.y)).toBeNull()
})

test('fish swim in summer, and villagers skate in winter', () => {
  expect(swims(summer, middle.x, middle.y)).toBe(true)
  expect(swims(winter, middle.x, middle.y)).toBe(false)
  const skaters = (map: GameMap) =>
    homes(map)
      .filter(({ x, y }) => map === winter && map.ice(x, y))
      .flatMap((home) => home.make(() => 0.5))
  expect(skaters(summer)).toEqual([])
  const all = skaters(winter)
  expect(all.length).toBeGreaterThan(3)
  for (let i = 0; i < 900; i++)
    for (const one of all) one.update(1 / 30, { ...middle, side: 0, step: 0 })
  for (const { x, y, gone } of all) {
    expect(gone).toBe(false)
    expect(winter.ice(x, y)).toBe(true)
  }
})

test('the fence and the beacons keep cars out of the building site', () => {
  const [x, y] = world.closures!.find(([, y]) => y === 479)!
  // Every way across the opening is narrower than a car.
  let room = 0,
    most = 0
  for (let d = -8; d < 8; d += 0.1) {
    const shut = [-0.6, -0.3, 0, 0.3, 0.7, 1, 1.3].some((e) =>
      summer.blocked((x + e) * M, (y + d) * M),
    )
    room = shut ? 0 : room + 0.1
    most = Math.max(most, room)
  }
  expect(most).toBeLessThan(1.8)
})

/** The left side of the jetty, halfway out. */
const [[jx, jy, , jl]] = world.jetties!,
  jetty = { x: (jx + 1) * M, y: (jy + jl / 2) * M }

test('one swims from the jetty into the lake and back ashore', () => {
  const { afoot } = fleetOf(summer),
    // Boats lie beside the jetty, so the way out is at its end, between two of them.
    man = { ...jetty, y: (jy + jl - 1) * M, side: 0 as const, step: 0 },
    go = (dx: number, dy: number, seconds: number) => {
      for (let i = 0; i < seconds * 60; i++)
        walk(afoot, man, dx, dy, 1 / 60, SLOW)
    }
  expect(depthAt(summer, man.x, man.y)).toBe(0)
  go(0, 1, 4)
  expect(depthAt(summer, man.x, man.y)).toBe(3)
  go(0, -1, 4)
  expect(depthAt(summer, man.x, man.y)).toBe(0)
  // North of the jetty is the beach.
  go(0, 1, 4)
  go(-1, 0, 4)
  go(0, -1, 25)
  expect(summer.blocked(man.x, man.y)).toBe(false)
})

test('nobody swims in winter, in streams or in a vehicle', () => {
  expect(summer.swimmable(middle.x, middle.y)).toBe(true)
  expect(winter.swimmable(middle.x, middle.y)).toBe(false)
  for (const [, line] of world.streams)
    for (const [x, y] of line)
      expect(summer.swimmable(x * M, y * M)).toBe(false)
  const fleet = fleetOf(summer)
  expect(fleet.afoot.blocked(middle.x, middle.y)).toBe(false)
  expect(fleet.blocked(middle.x, middle.y)).toBe(true)
  expect(fleet.sorted().blocked(middle.x, middle.y)).toBe(true)
})

test('a swimmer is led ashore, and nobody on land into the water', () => {
  const find = (from: { x: number; y: number }, to: typeof from) => {
      const search = onFoot(summer, from, to)
      for (;;) {
        const { done, value } = search.next()
        if (done) return value!
      }
    },
    [[a, b]] = world.slipways!,
    beach = { x: (a - 6) * M, y: (b - 4) * M },
    out = find(middle, beach)
  expect(out.short).toBe(false)
  expect(out.way.length).toBeGreaterThan(1)
  const round = find({ x: jetty.x, y: (jy - 4) * M }, beach)
  expect(round.way.some(({ x, y }) => summer.swimmable(x, y))).toBe(false)
})

test('the hut sells cocoa in winter only, and one can stand at its counter', () => {
  expect(summer.cocoaHut).toBeNull()
  const { x, y } = winter.cocoaHut!
  expect(winter.blocked(x, y - M)).toBe(true)
  expect(winter.blocked(x, y + M)).toBe(false)
  const names = (map: GameMap) => placesOf(map).map(({ name }) => name)
  expect(names(winter)).toContain('Kakaohütte am See')
  expect(names(summer)).not.toContain('Kakaohütte am See')
})
