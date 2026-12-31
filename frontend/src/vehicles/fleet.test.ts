import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import type { GameMap, World } from '../map/map'
import { SPEED, type Walker } from '../map/player'
import { lookOf } from '../online/others'
import type { TextureStore } from '../map/textures'
import { PERIOD, Trains } from '../map/trains'
import { KINDS } from './kinds'
import { TRACTOR } from './tractor'
import { TRAILER } from './trailer'
import { Fleet } from './fleet'
import { parked, type Vehicle } from './parked'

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

test('a skateboard jumps, a car does not', () => {
  const fleet = meadow(),
    board = {
      kind: 'skateboard' as const,
      size: KINDS.skateboard.size,
      colour: 0,
      angle: 0,
      speed: 0,
      x: 500,
      y: 500,
    },
    man = walker(0, 0)
  fleet.enter(fleet.vehicles[0])
  expect(fleet.canJump).toBe(false)

  fleet.enter(board)
  expect(fleet.canJump).toBe(true)
  fleet.jump()
  fleet.stop()
  // Nobody gets off in the air.
  expect(fleet.leave(man)).toBe(false)
  for (let i = 0; i < 60; i++) fleet.drive(0, 0, 1 / 60)
  expect(fleet.leave(man)).toBe(true)
})

test('a bicycle is faster than walking and slower than a car', () => {
  const speeds = [KINDS.skateboard, KINDS.bicycle, KINDS.car].map(
    ({ size }) => size.speed,
  )

  expect(speeds[0]).toBeGreaterThan(SPEED)
  expect(speeds).toEqual([...speeds].sort((a, b) => a - b))
})

test('vehicles of other players move, are taken, and stay where they are left', () => {
  const fleet = meadow(),
    [car] = fleet.vehicles,
    base = { colour: 0, angle: 0, speed: 0, x: 500, y: 500 },
    tractor = { ...base, kind: 'tractor' as const, size: KINDS.tractor.size },
    trailer = { ...base, kind: 'tipper' as const, size: KINDS.tipper.size }
  fleet.vehicles.push(tractor, trailer)
  const guest = { ...walker(300, 300), ride: { vehicle: 0, angle: 1 } },
    farmer = {
      ...walker(700, 700),
      ride: { vehicle: 1, angle: 0, trailer: 2, trailerAngle: 0 },
    }
  const lend = (...guests: [number, typeof guest][]) =>
    fleet.lend(new Map(guests), lookOf)
  expect([...lend([5, guest], [6, farmer])]).toEqual([5, 6])
  expect(car).toMatchObject({ x: 300, y: 300, angle: 1 })
  expect(trailer.x).toBeCloseTo(700 + TRACTOR.hitch! - TRAILER.eye!)
  // Nobody else can get in or bumps into it.
  expect(fleet.near(guest)).toBeUndefined()
  expect(fleet.blocked(300, 300)).toBe(false)

  lend()
  expect(car.x).toBe(300)
  expect(fleet.near(guest)).toBe(car)
  expect(fleet.blocked(300, 300)).toBe(true)

  // Who drives a vehicle keeps it.
  fleet.enter(car)
  expect(fleet.ride).toEqual({ vehicle: 0, angle: 1 })
  expect(lend([5, { ...guest, x: 400 }]).size).toBe(0)
  expect(car.x).toBe(300)
  // Numbers from another version of the game do no harm.
  expect(lend([5, { ...guest, ride: { vehicle: 99, angle: 0 } }]).size).toBe(0)
})

test('a combine harvester is slower than a tractor and keeps its pace on fields', () => {
  const { combine, tractor } = KINDS

  expect(combine.size.speed).toBeLessThan(tractor.size.speed)
  expect(combine.size.offroad / combine.size.speed).toBeGreaterThan(0.8)
})

test('only a fire engine has blue lights, and they stay on without the driver', () => {
  const fleet = meadow(),
    engine = {
      kind: 'fire' as const,
      size: KINDS.fire.size,
      colour: 0,
      angle: 0,
      speed: 0,
      x: 500,
      y: 500,
    }
  fleet.vehicles.push(engine)
  fleet.enter(fleet.vehicles[0])
  fleet.flash()
  expect(fleet.beacons()).toEqual([])
  expect(fleet.ride).not.toHaveProperty('blue')

  fleet.enter(engine)
  fleet.flash()
  expect(fleet.ride).toMatchObject({ vehicle: 1, blue: true })
  const [before] = fleet.beacons()
  fleet.tick(0.3)
  expect(fleet.beacons()[0]).not.toEqual(before)

  fleet.stop()
  expect(fleet.leave(walker(0, 0))).toBe(true)
  expect(fleet.beacons()).toHaveLength(1)
  fleet.enter(engine)
  fleet.flash()
  expect(fleet.beacons()).toEqual([])
})

test('another player switches the blue lights of what they drive', () => {
  const fleet = meadow(),
    engine = {
      kind: 'fire' as const,
      size: KINDS.fire.size,
      colour: 0,
      angle: 0,
      speed: 0,
      x: 500,
      y: 500,
    },
    guest = (vehicle: number) =>
      new Map([
        [
          7,
          {
            x: 510,
            y: 500,
            side: 0 as const,
            step: 0,
            ride: { vehicle, angle: 0, blue: true as const },
          },
        ],
      ])
  fleet.vehicles.push(engine)
  fleet.lend(guest(1), lookOf)
  expect(fleet.beacons()).toHaveLength(1)
  // What has no blue lights gets none.
  fleet.lend(guest(0), lookOf)
  expect(fleet.vehicles[0]).toHaveProperty('blue', false)
})

test('a bus needs more room to turn than a car', () => {
  const { bus, car, combine } = KINDS
  expect(bus.size.radius).toBeGreaterThan(car.size.radius)
  expect(bus.size.speed).toBeLessThan(car.size.speed)
  expect(bus.size.speed).toBeGreaterThan(combine.size.speed)
})

test('a train pushes a car off the track, and it can still be driven', () => {
  const fleet = meadow(),
    [car] = fleet.vehicles,
    line = [
      [0, 14],
      [200, 14],
    ],
    trains = new Trains({
      world: { rails: [[], line], railBridges: [], streets: {} },
    } as unknown as GameMap)
  trains.update(PERIOD * 100 + 1, { x: 0, y: 0 })
  fleet.enter(car)
  const { y } = car
  for (let i = 0; i < 30; i++) fleet.makeWay(trains, 1 / 60)

  // The track is at 112; a wagon needs 13 on each side.
  expect(car.y).toBeLessThan(y)
  expect(trains.aside([car], 1, () => true)).toBeNull()
  for (let i = 0; i < 60; i++) fleet.drive(0, -1, 1 / 60)
  expect(car.y).toBeLessThan(y - 40)
})

test('a mower unfolds for work, needs room for it and folds up again', () => {
  let wall = false
  const fleet = meadow((_, y) => wall && y > 530),
    tractor = {
      kind: 'tractor' as const,
      size: KINDS.tractor.size,
      colour: 0,
      angle: 0,
      speed: 0,
      x: 500,
      y: 500,
    },
    mower: Vehicle = {
      ...tractor,
      kind: 'mower',
      size: KINDS.mower.size,
      x: tractor.x + TRACTOR.hitch! - KINDS.mower.size.eye! - 5,
    }
  fleet.vehicles.push(tractor, mower)
  fleet.enter(tractor)
  expect(fleet.lever).toBeNull()
  fleet.couple()
  expect(fleet.lever).toBe('unfold')
  expect(fleet.working()).toEqual([])

  wall = true
  expect(fleet.pullLever()).toBe(false)
  expect(mower.size).toBe(KINDS.mower.size)
  wall = false
  expect(fleet.pullLever()).toBe(true)
  expect(mower.size).toBe(KINDS.mower.wide)
  expect(fleet.working()).toMatchObject([{ job: 'mow' }])
  expect(fleet.ride).toMatchObject({ work: true })

  fleet.couple()
  expect(mower.size).toBe(KINDS.mower.size)
  expect(fleet.working()).toEqual([])
})

test('a combine harvester is ready for work once someone gets in', () => {
  const fleet = meadow(),
    combine: Vehicle = {
      kind: 'combine',
      size: KINDS.combine.size,
      colour: 0,
      angle: 0,
      speed: 0,
      x: 500,
      y: 500,
    }
  fleet.vehicles.push(combine)
  fleet.enter(combine)
  expect(fleet.working()).toMatchObject([{ job: 'reap' }])
  fleet.pullLever()
  expect(fleet.lever).toBe('lower')
  expect(fleet.working()).toEqual([])
})

test('nothing is parked on the railway tracks', () => {
  const open = { blocked: () => false, road: () => false },
    garage = { form: 'garage', x: 10, y: 20, w: 3, h: 3 },
    at = (rails: number[][][]) =>
      Array.from({ length: 20 }, (_, i) => ({ ...garage, x: 10 + i * 20 }))
        .map((b) =>
          parked(open, {
            rails,
            things: [],
            buildings: [b],
          } as unknown as World).filter(
            ({ kind, y }) => kind === 'car' && y < 300,
          ),
        )
        .flat().length
  expect(at([])).toBeGreaterThan(0)
  expect(
    at([
      [
        [0, 26],
        [500, 26],
      ],
    ]),
  ).toBe(0)
})
