import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import type { GameMap, World } from '../map/map'
import type { Walker } from '../map/player'
import type { TextureStore } from '../map/textures'
import { KINDS } from './kinds'
import { TRACTOR } from './tractor'
import { TRAILER } from './trailer'
import { Fleet } from './fleet'

/** An open meadow, blocked where `wall` says so, with a car at (108, 108). */
function meadow(wall: (x: number, y: number) => boolean = () => false) {
  const map = { blocked: wall, edge: () => 9 } as unknown as GameMap,
    world = {
      car: { x: 12.5, y: 12.5 },
      things: [],
      buildings: [],
    } as unknown as World
  const fleet = new Fleet({} as Scene, {} as TextureStore, map, world)
  fleet.vehicles.splice(1)
  return fleet
}
const walker = (x: number, y: number): Walker => ({ x, y, side: 0, step: 0 })

test('the player gets into the car beside them and out again', () => {
  const fleet = meadow(),
    [car] = fleet.vehicles,
    man = walker(car.x + 20, car.y)
  expect(fleet.near(walker(car.x + 200, car.y))).toBeUndefined()
  expect(fleet.near(man)).toBe(car)

  fleet.enter(car)
  for (let i = 0; i < 60; i++) fleet.drive(0, -1, 1 / 60)
  expect(car.y).toBeLessThan(80)

  // It brakes first.
  fleet.stop()
  expect(fleet.leave(man)).toBe(false)
  for (let i = 0; i < 60 && fleet.driven; i++) {
    fleet.drive(0, -1, 1 / 60)
    fleet.leave(man)
  }
  expect(fleet.driven).toBeNull()
  expect(fleet.blocked(man.x, man.y)).toBe(false)
  expect(fleet.blocked(car.x, car.y)).toBe(true)
})

test('gets out on the other side when a wall is in the way', () => {
  const fleet = meadow((x) => x < 90),
    [car] = fleet.vehicles,
    man = walker(0, 0)
  fleet.enter(car)
  fleet.stop()

  expect(fleet.leave(man)).toBe(true)
  expect(man.x).toBeGreaterThan(car.x)
})

test('hitches a trailer behind the tractor, pulls it and leaves it', () => {
  const fleet = meadow(),
    tractor = {
      kind: 'tractor' as const,
      size: KINDS.tractor.size,
      colour: 0,
      angle: 0,
      speed: 0,
      x: 500,
      y: 500,
    },
    trailer = {
      ...tractor,
      kind: 'tipper' as const,
      size: KINDS.tipper.size,
      x: tractor.x + TRACTOR.hitch! - TRAILER.eye! - 15,
      y: 505,
    }
  fleet.vehicles.push(tractor, trailer)
  expect(fleet.near(walker(trailer.x, trailer.y + 15))).toBeUndefined()

  fleet.enter(tractor)
  expect(fleet.coupling).toBe('hitch')
  fleet.couple()
  expect(fleet.coupling).toBe('unhitch')
  const { x } = trailer
  for (let i = 0; i < 90; i++) fleet.drive(1, 0, 1 / 60)
  expect(trailer.x).toBeGreaterThan(x + 50)

  for (let i = 0; i < 120; i++) fleet.drive(0, 0, 1 / 60)
  fleet.couple()
  const left = trailer.x
  for (let i = 0; i < 90; i++) fleet.drive(1, 0, 1 / 60)
  expect(trailer.x).toBe(left)
  expect(fleet.coupling).toBeNull()
})
