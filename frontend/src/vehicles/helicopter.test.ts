import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import type { GameMap, World } from '../map/map'
import type { TextureStore } from '../map/textures'
import { lookOf } from '../online/others'
import { Fleet } from './fleet'
import { HEIGHT } from './helicopter'
import { KINDS } from './kinds'
import type { Vehicle } from './parked'

/** A helicopter on a meadow of 200 metres, with a wood in the east. */
function airfield() {
  const world = {
      width: 200,
      height: 200,
      things: [],
      buildings: [],
    } as unknown as World,
    map = {
      left: 0,
      right: world.width,
      H: world.height,
      furnished: () => false,
      blocked: (x: number) => x > 700,
      ice: () => false,
      edge: () => 9,
      world,
    },
    fleet = new Fleet(
      {} as Scene,
      {} as TextureStore,
      map as unknown as GameMap,
      world,
    ),
    copter: Vehicle = {
      kind: 'rescueHelicopter',
      size: KINDS.rescueHelicopter.size,
      colour: 0,
      angle: 0,
      speed: 0,
      x: 400,
      y: 400,
      home: { x: 400, y: 400, angle: 0 },
    }
  fleet.vehicles.splice(0, Infinity, copter)
  const man = { x: 400, y: 420, side: 0 as const, step: 0 },
    go = (x: number, y: number, seconds: number) => {
      for (let i = 0; i < seconds * 60 && fleet.driven; i++) {
        fleet.drive(x, y, 1 / 60)
        fleet.leave(man)
      }
    }
  return { fleet, copter, man, go }
}

test('a helicopter takes off, flies over a wood and lands only where there is room', () => {
  const { fleet, copter, man, go } = airfield()
  fleet.enter(copter)
  expect(fleet.flight).toBe('start')
  expect(fleet.lift()).toBe(true)
  // It climbs before it leaves its place.
  go(1, 0, 0.5)
  expect(copter.x).toBe(400)
  go(1, 0, 3.5)
  expect(copter.x).toBeGreaterThan(800)
  expect(copter.high).toBe(HEIGHT)
  expect(fleet.ride).toMatchObject({ air: true })

  // Nobody gets out above the trees.
  expect(fleet.flight).toBe('full')
  fleet.stop()
  go(0, 0, 4)
  expect(fleet.driven).toBe(copter)
  expect(copter.high).toBe(HEIGHT)

  go(-1, 0, 4)
  expect(copter.x).toBeLessThan(600)
  go(0, 0, 2)
  fleet.stop()
  go(0, 0, 3)
  expect(fleet.driven).toBeNull()
  expect(copter.high).toBe(0)
  expect(fleet.blocked(man.x, man.y)).toBe(false)
})

test('a direction takes off as well, but not the one that led into it', () => {
  const { fleet, copter, go } = airfield()
  fleet.enter(copter)
  go(1, 0, 1)
  expect(fleet.flying).toBe(false)
  go(0, 0, 0.1)
  go(1, 0, 0.5)
  expect(fleet.flying).toBe(true)
})

test('it stays over the map', () => {
  const { fleet, copter, go } = airfield()
  fleet.enter(copter)
  fleet.lift()
  go(-1, 0, 8)
  expect(copter.x).toBeGreaterThan(39)
})

test('without anyone in it a flying helicopter is back at its place', () => {
  const { fleet, copter, go } = airfield()
  fleet.enter(copter)
  fleet.lift()
  go(1, 0, 4)
  fleet.abandon()
  expect(fleet.driven).toBeNull()
  expect(copter).toMatchObject({ x: 400, y: 400, high: 0, aloft: false })
})

test('the helicopter of another player climbs and comes down again', () => {
  const { fleet, copter } = airfield(),
    guest = (x: number, air?: true) =>
      new Map([
        [
          7,
          {
            x,
            y: 500,
            side: 0 as const,
            step: 0,
            ride: { vehicle: 0, angle: 0, ...(air && { air }) },
          },
        ],
      ])
  for (let i = 0; i < 30; i++) {
    fleet.lend(guest(900, true), lookOf)
    fleet.tick(0.1)
  }
  expect(copter.high).toBe(HEIGHT)
  fleet.lend(guest(500), lookOf)
  fleet.tick(0.1)
  expect(copter.high).toBeLessThan(HEIGHT)
  // Landed by its player, it stays there, also if the last news came early.
  fleet.lend(new Map(), lookOf)
  expect(copter).toMatchObject({ x: 500, y: 500, high: 0 })
  // Lost in the air, it goes home.
  fleet.lend(guest(900, true), lookOf)
  fleet.lend(new Map(), lookOf)
  expect(copter).toMatchObject({ x: 400, y: 400 })
})

test('with the wheel it turns on the spot and goes backwards', () => {
  const { fleet, copter } = airfield()
  fleet.enter(copter)
  fleet.lift()
  const fly = (gas: number, turn: number, seconds: number) => {
    for (let i = 0; i < seconds * 60; i++)
      fleet.drive(turn, -gas, 1 / 60, { gas, turn })
  }
  fly(0, 0, 2)
  const { x, y, angle } = copter
  fly(0, 1, 0.5)
  expect(copter).toMatchObject({ x, y })
  expect(copter.angle).toBeGreaterThan(angle + 0.5)

  copter.angle = 0
  fly(-1, 0, 1)
  expect(copter.x).toBeLessThan(x)
  expect(copter.angle).toBe(0)
})
