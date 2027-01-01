import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { grey, png } from '../map/png'
import type { TextureStore } from '../map/textures'
import { onFoot } from '../navigation/onfoot'
import { placesOf } from '../navigation/places'
import type { Motion } from './drive'
import { Fleet } from './fleet'
import { slide, type Slopes, slopeAt } from './sled'

/** Falls to the east by so many metres for each metre. */
const plane = (steep: number, more: Partial<Slopes> = {}): Slopes => ({
    blocked: () => false,
    road: () => false,
    height: (x) => (-x / M) * steep,
    bare: () => false,
    ice: () => false,
    ...more,
  }),
  start = (more: Partial<Motion> = {}): Motion => ({
    x: 0,
    y: 0,
    angle: 0,
    speed: 0,
    ...more,
  }),
  run = (land: Slopes, at: Motion, seconds: number, dx = 0, dy = 0) => {
    for (let t = 0; t < seconds; t += 1 / 60) slide(land, at, dx, dy, 1 / 60)
    return at
  }

test('the slope is measured in metres', () => {
  const { steep, valley } = slopeAt(plane(0.1), 0, 0)
  expect(steep).toBeCloseTo(0.1)
  expect(valley).toBeCloseTo(0)
})

test('a steeper slope is faster, and on level ground the sled comes to rest', () => {
  const easy = run(plane(0.05), start(), 12),
    steep = run(plane(0.1), start(), 12)
  expect(easy.speed).toBeGreaterThan(80)
  expect(steep.speed).toBeGreaterThan(easy.speed * 1.5)
  expect(run(plane(0), start({ speed: 200 }), 12).speed).toBe(0)
  expect(run(plane(0), start(), 5).x).toBe(0)
})

test('nobody gets up a slope, but the feet push slowly on level ground', () => {
  const up = run(plane(0.1), start({ angle: Math.PI }), 5, -1, 0)
  expect(up.x).toBeGreaterThan(-1)
  const level = run(plane(0), start(), 5, 1, 0)
  expect(level.x).toBeGreaterThan(8 * M)
  expect(level.speed).toBeLessThan(45)
})

test('it turns to the valley by itself', () => {
  const at = run(plane(0.1), start({ angle: -Math.PI / 2 }), 4)
  expect(Math.abs(at.angle)).toBeLessThan(0.1)
  expect(at.x).toBeGreaterThan(0)
})

test('it brakes on the slope and stays there', () => {
  const at = start({ speed: 200 })
  for (let i = 0; i < 180; i++)
    slide(plane(0.1), at, 0, 0, 1 / 60, { gas: -1, turn: 0 })
  expect(at.speed).toBe(0)
  const turned = run(plane(0.1), start({ speed: 200 }), 4, -1, 0)
  expect(turned.speed).toBeLessThan(5)
})

test('cleared streets hold it back, but not for good', () => {
  const street = plane(0, { bare: () => true })
  expect(run(street, start({ speed: 200 }), 1.2).speed).toBeLessThan(40)
  expect(run(street, start(), 3, 1, 0).x).toBeGreaterThan(20)
})

test('a wall stops it, and it gets away again', () => {
  const land = plane(0.1, { blocked: (x) => x > 100 }),
    at = run(land, start(), 6)
  expect(at.x).toBeLessThan(100)
  expect(at.speed).toBeLessThan(20)
  run(land, at, 4, 0, 1)
  expect(at.y).toBeGreaterThan(20)
})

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
  winter = new GameMap(world, images, 'winter'),
  summer = new GameMap(world, images, 'sommer'),
  named = (map: GameMap) =>
    placesOf(map).find(({ name }) => name.startsWith('Rodelhang'))

test('from the Mühlhauser Berg it goes down fast for a long way', () => {
  const top = named(winter)!,
    fleet = new Fleet({} as Scene, {} as TextureStore, winter, world),
    man = { x: top.x, y: top.y, side: 1 as const, step: 0 }
  expect(fleet.unpack('sled', man)).toBe(true)
  let fastest = 0,
    seconds = 0
  do {
    fleet.drive(0, 0, 1 / 60)
    fastest = Math.max(fastest, fleet.driven!.speed)
    seconds += 1 / 60
  } while (fleet.driven!.speed && seconds < 60)
  const { x, y } = fleet.driven!,
    fallen = winter.height(top.x, top.y) - winter.height(x, y)
  // Faster than somebody who sprints
  expect(fastest).toBeGreaterThan(150)
  expect(Math.hypot(x - top.x, y - top.y)).toBeGreaterThan(150 * M)
  expect(fallen).toBeGreaterThan(15)
  fleet.stop()
  fleet.drive(0, 0, 1 / 60)
  expect(fleet.leave(man)).toBe(true)
  expect(fleet.unpacked).toBe(false)
})

test('the slope is a place in winter only, and one can walk there', () => {
  const top = named(winter)!
  expect(named(summer)).toBeUndefined()
  const { x, y } = world.start,
    search = onFoot(winter, { x: x * M, y: y * M }, top)
  for (;;) {
    const { done, value } = search.next()
    if (!done) continue
    expect(value!.short).toBe(false)
    break
  }
})
