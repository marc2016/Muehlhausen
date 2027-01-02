import type { Scene } from 'phaser'
import { afterEach, expect, test, vi } from 'vitest'

import type { GameMap, World } from '../map/map'
import type { TextureStore } from '../map/textures'
import { Fleet } from './fleet'
import type { Vehicle } from './parked'

/** Each look at the clock takes a while, so a frame has time for little. */
function slowClock() {
  let now = 0
  vi.spyOn(performance, 'now').mockImplementation(() => (now += 0.25))
}

afterEach(() => vi.restoreAllMocks())

/** A fleet on an open meadow, and the pictures that it has shown of each vehicle. */
function meadow() {
  const map = {
      W: 1000,
      H: 1000,
      left: 0,
      right: 1000,
      blocked: () => false,
      edge: () => Infinity,
      openWater: () => false,
      height: () => 0,
      tabled: () => false,
      ice: () => false,
      depthAt: (_: number, y: number) => y,
    } as unknown as GameMap,
    world = {
      car: { x: 12.5, y: 12.5 },
      things: [],
      buildings: [],
    } as unknown as World,
    seen = new Map<object, Set<unknown>>(),
    image = () => {
      const one: Record<string, unknown> = {}
      for (const name of [
        'setOrigin',
        'setTexture',
        'setScale',
        'setPosition',
        'setDepth',
        'destroy',
      ])
        one[name] = () => one
      return one
    },
    scene = { add: { image } } as unknown as Scene,
    store = { share: (canvas: unknown) => [canvas], release: () => {} },
    fleet = new Fleet(scene, store as unknown as TextureStore, map, world)
  const view = { x: 0, y: 0, w: 2000, h: 2000 },
    parts = (v: Vehicle) =>
      (fleet as unknown as { shown: Map<object, { canvas: unknown }[]> }).shown
        .get(v)
        ?.map(({ canvas }) => canvas) ?? [],
    frame = () => {
      fleet.draw(view, 1)
      for (const v of fleet.vehicles)
        for (const canvas of parts(v)) {
          if (!seen.has(v)) seen.set(v, new Set())
          seen.get(v)!.add(canvas)
        }
    }
  return { fleet, frame, parts, seen }
}

const find = (fleet: Fleet, kind: string) =>
  fleet.vehicles.find((v) => v.kind === kind)!

/** Leaves only these on the meadow, far from each other. */
function only(fleet: Fleet, ...vehicles: Vehicle[]) {
  fleet.vehicles.splice(0, Infinity, ...vehicles)
  vehicles.forEach((v, i) => Object.assign(v, { x: 300 + i * 400, y: 500 }))
}

test('a vehicle that turns all the time is shown in new directions', () => {
  const { fleet, frame, seen } = meadow(),
    bus = find(fleet, 'bus')
  only(fleet, bus)
  fleet.driven = bus
  slowClock()
  for (let i = 0; i < 1500; i++) {
    // A new direction in each frame: none of them is drawn that fast.
    bus.angle += (Math.PI * 2) / 32
    frame()
  }
  expect(seen.get(bus)!.size).toBeGreaterThan(8)
})

test('a carriage and its horses turn while they trot', () => {
  const { fleet, frame } = meadow(),
    landau = find(fleet, 'landau'),
    teams = (
      fleet as unknown as {
        teams: WeakMap<Vehicle, { heading: number }>
      }
    ).teams
  only(fleet, landau)
  fleet.driven = landau
  landau.speed = 30
  slowClock()
  const headings = new Set<number>()
  for (let i = 0; i < 3000 && headings.size < 5; i++) {
    landau.angle += (Math.PI * 2) / 32 / 4
    ;(fleet as unknown as { way: number }).way += 3
    frame()
    const shown = teams.get(landau)
    if (shown) headings.add(shown.heading)
  }
  expect(headings.size).toBeGreaterThan(4)
})

test('others come into view while the driven vehicle turns', () => {
  const { fleet, frame, seen } = meadow(),
    bus = find(fleet, 'bus'),
    tractor = find(fleet, 'tractor')
  only(fleet, bus, tractor)
  fleet.driven = bus
  slowClock()
  for (let i = 0; i < 1500; i++) {
    bus.angle += (Math.PI * 2) / 32
    frame()
  }
  expect(seen.has(tractor)).toBe(true)
})

test.each(['bus', 'landau'])(
  'the headlights of a %s turn together with its picture, however late that is',
  (kind) => {
    const { fleet, frame, parts } = meadow(),
      v = find(fleet, kind),
      angles = new Map<unknown, number>()
    only(fleet, v)
    fleet.driven = v
    slowClock()
    for (let i = 0; i < 3000 && new Set(angles.values()).size < 6; i++) {
      v.angle += 0.03
      frame()
      const [lamp] = fleet.headlights().filter((l) => l.angle !== undefined)
      // Each picture has one direction, and the light always shines there.
      for (const shown of parts(v)) {
        if (!angles.has(shown)) angles.set(shown, lamp.angle!)
        expect(lamp.angle).toBe(angles.get(shown))
      }
    }
    expect(new Set(angles.values()).size).toBe(6)
  },
)

test('a trailer is drawn close behind its tractor and glides when it is left', () => {
  const { fleet, frame } = meadow(),
    tractor = find(fleet, 'tractor'),
    trailer = find(fleet, 'tipper'),
    shift = (v: Vehicle) =>
      (fleet as unknown as { shift(v: Vehicle): number }).shift(v)
  only(fleet, tractor, trailer)
  const far = tractor.size.hitch! - trailer.size.eye!
  for (const v of [tractor, trailer]) v.angle = Math.PI / 2
  Object.assign(trailer, { x: tractor.x, y: tractor.y + far })
  tractor.tows = trailer
  frame()
  expect(shift(tractor)).toBe(0)
  const hitched = shift(trailer)
  // Seen from behind it is nearer than it is on the map.
  expect(hitched).toBeGreaterThan(20)
  tractor.tows = undefined
  frame()
  expect(shift(trailer)).toBeCloseTo(hitched)
  ;(fleet as unknown as { time: number }).time += 0.2
  expect(shift(trailer)).toBeLessThan(hitched)
  expect(shift(trailer)).toBeGreaterThan(0)
  ;(fleet as unknown as { time: number }).time += 0.3
  expect(shift(trailer)).toBe(0)
})
