import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import { Fleet } from '../vehicles/fleet'
import { homes } from './animals'
import { swims } from './fish'
import { GameMap, M, type World } from './map'
import { png } from './png'
import type { TextureStore } from './textures'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  picture = (name: string) => png(`public/map/${name}.png`),
  images = {
    land: picture('land'),
    edges: picture('edges'),
    walks: picture('walks'),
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
  const [x, y] = world.closures!.at(-1)!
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
