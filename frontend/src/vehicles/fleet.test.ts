import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import type { GameMap, World } from '../map/map'
import { SPEED, type Walker } from '../map/player'
import { SPRINT } from '../map/stamina'
import { type Guest, lookOf } from '../online/others'
import type { TextureStore } from '../map/textures'
import { PERIOD, Trains } from '../map/trains'
import { covers, rim } from './drive'
import { type Kind, type KindName, KINDS } from './kinds'
import { TRACTOR } from './tractor'
import { TRAILER } from './trailer'
import { Fleet } from './fleet'
import { parked, spare, type Vehicle } from './parked'

/** An open meadow, blocked where `wall` says so, with a car at (108, 108). */
function meadow(wall: (x: number, y: number) => boolean = () => false) {
  const map = {
      blocked: wall,
      tabled: () => false,
      ice: () => false,
      edge: () => 9,
    } as unknown as GameMap,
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

/** So many seconds after the timetable begins, a train starts on the track to the east. */
const EASTBOUND = -15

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

/** Another car of the usual size, at rest. */
const other = (car: Vehicle, x: number, y: number, angle = 0): Vehicle => ({
  ...car,
  x,
  y,
  angle,
  speed: 0,
})

/** Drives the first car east for some seconds. */
const push = (fleet: Fleet, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) fleet.drive(1, 0, 1 / 60)
}

test('a car pushes others in front of it, slowly, and drives through none', () => {
  const fleet = meadow(),
    [car] = fleet.vehicles
  Object.assign(car, { x: 200, y: 200, angle: 0 })
  const row = [other(car, 300, 200), other(car, 345, 203, 1.5)]
  fleet.vehicles.push(...row)
  fleet.enter(car)
  push(fleet, 4)
  expect(car.x).toBeGreaterThan(300)
  expect(car.speed).toBeLessThan(61)
  expect(row[0].x).toBeGreaterThan(320)
  for (const v of row)
    expect(rim(v, v.size).some(([x, y]) => covers(car, car.size, x, y))).toBe(
      false,
    )
})

test('a car that is hit at its corner turns away', () => {
  const fleet = meadow(),
    [car] = fleet.vehicles
  Object.assign(car, { x: 200, y: 200, angle: 0 })
  const hit = other(car, 260, 212, Math.PI / 2)
  fleet.vehicles.push(hit)
  fleet.enter(car)
  push(fleet, 2)
  expect(Math.abs(hit.angle - Math.PI / 2)).toBeGreaterThan(0.1)
})

test('nothing is pushed into a wall or by a bicycle', () => {
  const fleet = meadow((x) => x > 330),
    [car] = fleet.vehicles
  Object.assign(car, { x: 200, y: 200, angle: 0 })
  const hit = other(car, 270, 200)
  fleet.vehicles.push(hit)
  fleet.enter(car)
  push(fleet, 5)
  expect(hit.x + hit.size.length / 2).toBeLessThan(331)
  expect(car.x).toBeLessThan(hit.x)

  const open = meadow(),
    bike = { ...open.vehicles[0], kind: 'bicycle' as const, x: 200, y: 200 }
  Object.assign(bike, { size: KINDS.bicycle.size, angle: 0, speed: 0 })
  const stays = other(open.vehicles[0], 270, 200)
  open.vehicles.push(bike, stays)
  open.enter(bike)
  push(open, 3)
  expect(stays.x).toBe(270)
})

test('others see where a pushed car is', () => {
  const [mine, theirs] = [meadow(), meadow()]
  for (const { vehicles } of [mine, theirs]) {
    Object.assign(vehicles[0], { x: 200, y: 200, angle: 0 })
    vehicles.push(other(vehicles[0], 270, 200))
  }
  mine.enter(mine.vehicles[0])
  push(mine, 2)
  const { ride } = mine
  expect(ride!.pushed).toHaveLength(1)
  const { x, y } = mine.vehicles[0]
  theirs.lend(new Map([[2, { ...walker(x, y), ride }]]), lookOf)
  expect(theirs.vehicles[1].x).toBeCloseTo(mine.vehicles[1].x)
  expect(theirs.vehicles[1].x).toBeGreaterThan(280)
  // After a while there is nothing more to tell.
  mine.tick(3)
  expect(mine.ride!.pushed).toBeUndefined()
})

test('gets out on the other side when a wall is in the way', () => {
  const fleet = meadow((x) => x < 107),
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

test('a skateboard from the bag is there anywhere and goes back into the bag', () => {
  const fleet = meadow(),
    before = [...fleet.vehicles],
    man = { ...walker(500, 500), side: 2 as const }
  expect(fleet.unpack('skateboard', man)).toBe(true)
  expect(fleet.driven).toMatchObject({ kind: 'skateboard', x: 500, angle: 0 })
  for (let i = 0; i < 60; i++) fleet.drive(1, 0, 1 / 60)
  const { x } = fleet.driven!
  expect(x).toBeGreaterThan(520)
  fleet.stop()
  for (let i = 0; i < 60 && fleet.driven; i++) {
    fleet.drive(0, 0, 1 / 60)
    fleet.leave(man)
  }
  expect(fleet.driven).toBeNull()
  expect(fleet.unpacked).toBe(false)
  expect(man.x).toBeGreaterThan(x)
  // Nothing is left behind.
  expect(fleet.all).toEqual(before)
  expect(fleet.near(man)).toBeUndefined()
})

test('without room nobody gets on, and nobody leaves a car for a skateboard', () => {
  const man = walker(500, 500)
  expect(meadow((x) => x < 505).unpack('skates', man)).toBe(false)
  const fleet = meadow()
  fleet.enter(fleet.vehicles[0])
  expect(fleet.unpack('skates', man)).toBe(false)
})

test('several players ride what is from their own bags', () => {
  const mine = meadow(),
    theirs = meadow()
  theirs.unpack('skates', walker(300, 300))
  const ride = theirs.ride!,
    lend = (...ids: number[]) =>
      mine.lend(
        new Map(ids.map((id) => [id, { ...walker(300 + id, 300), ride }])),
        lookOf,
      )
  mine.unpack('skates', walker(500, 500))
  expect([...lend(5, 6)]).toEqual([5, 6])
  const riders = mine.all.filter(({ kind }) => kind === 'skates')
  expect(riders.map(({ x }) => x)).toEqual([500, 305, 306])
  lend(5, 6)
  // The same ones go on.
  expect(mine.all).toEqual(expect.arrayContaining(riders))
  expect(mine.blocked(305, 300)).toBe(false)
  lend(6)
  expect(mine.all.filter(({ kind }) => kind === 'skates')).toHaveLength(2)
})

test('whatever has wheels is faster than a sprint and slower than a car', () => {
  const speeds = [
    KINDS.skates,
    KINDS.skateboard,
    KINDS.bicycle,
    KINDS.kart,
    KINDS.car,
  ].map(({ size }) => size.speed)

  expect(speeds[0]).toBeGreaterThan(SPEED * SPRINT)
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
  // Nobody bumps into it, and nobody else can drive it.
  expect(fleet.near(guest)).toBe(car)
  expect(fleet.joinable(car)).toBe(true)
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
  trains.update(PERIOD * 100 + EASTBOUND + 1, { x: 0, y: 0 })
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

test('only what somebody drives has headlights, and they turn with it', () => {
  const fleet = meadow(),
    [car] = fleet.vehicles,
    beams = () => fleet.headlights().filter((l) => l.angle !== undefined)
  expect(fleet.headlights()).toEqual([])
  fleet.enter(car)
  expect(beams()).toHaveLength(2)
  car.angle = 1
  // In the nearest direction in which there is a picture of the car.
  const near = (5 / 32) * Math.PI * 2
  expect(beams().map((l) => l.angle)).toEqual([near, near])
})

/** A tow truck at (500, 500) that points east, and a car behind it. */
function yard(car: Partial<Vehicle>, wall?: (x: number, y: number) => boolean) {
  const fleet = meadow(wall),
    truck: Vehicle = {
      kind: 'tow',
      size: KINDS.tow.size,
      colour: 0,
      angle: 0,
      speed: 0,
      x: 500,
      y: 500,
    }
  Object.assign(fleet.vehicles[0], { x: 420, y: 500, angle: 0, ...car })
  fleet.vehicles.push(truck)
  fleet.enter(truck)
  return { fleet, truck, car: fleet.vehicles[0] }
}
const wait = (fleet: Fleet, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) {
    fleet.drive(1, 0, 1 / 60)
    fleet.tick(1 / 60)
  }
}

test('a tow truck pulls a car up, takes it away and puts it down', () => {
  const { fleet, truck, car } = yard({ y: 515, angle: -1 }),
    man = walker(0, 0)
  expect(fleet.coupling).toBe('load')
  fleet.couple()
  // The truck stands and nobody gets out until the car is up.
  wait(fleet, 3)
  expect(truck.x).toBe(500)
  expect(car.x).toBeGreaterThan(420)
  expect(fleet.coupling).toBeNull()
  fleet.stop()
  expect(fleet.leave(man)).toBe(false)
  fleet.enter(truck)

  wait(fleet, 5)
  expect(truck.x).toBeGreaterThan(550)
  expect(car.x).toBeCloseTo(truck.x - 14)
  expect(car.y).toBeCloseTo(truck.y)
  expect(fleet.near(walker(car.x, car.y + 15))).toBe(truck)

  fleet.stop()
  for (let i = 0; i < 120; i++) fleet.drive(0, 0, 1 / 60)
  expect(fleet.leave(man)).toBe(true)
  expect(fleet.blocked(car.x, car.y)).toBe(true)
  fleet.enter(truck)
  expect(fleet.coupling).toBe('unload')
  fleet.couple()
  wait(fleet, 4.9)
  const { x } = truck
  wait(fleet, 1)
  expect(truck.x).toBeGreaterThan(x)
  expect(car.x).toBeCloseTo(x - 84)
  expect(fleet.near(walker(car.x, car.y + 15))).toBe(car)
})

test('a tow truck takes no car that is too far away or behind a wall', () => {
  expect(yard({ x: 300 }).fleet.coupling).toBeNull()
  expect(yard({ x: 500, y: 440 }).fleet.coupling).toBeNull()
  expect(yard({}, (x) => Math.abs(x - 446) < 4).fleet.coupling).toBeNull()
  expect(yard({ kind: 'tractor' }).fleet.coupling).toBeNull()
})

test('a car that points to the truck backwards stays that way round', () => {
  const { fleet, truck, car } = yard({ angle: Math.PI })
  fleet.couple()
  wait(fleet, 5.1)
  expect(Math.abs(car.angle - truck.angle)).toBeCloseTo(Math.PI)
  expect(fleet.ride).toMatchObject({
    load: { vehicle: 0, part: 1, turned: true },
  })
})

test('others see the car go up, away and down again', () => {
  const a = yard({ y: 510 }),
    b = yard({ y: 510 })
  b.fleet.driven = null
  const show = () => {
    const { ride, driven } = a.fleet,
      { x, y } = driven!
    b.fleet.lend(new Map([[5, { ...walker(x, y), ride }]]), lookOf)
    expect(b.car.x).toBeCloseTo(a.car.x, 0)
    expect(b.car.y).toBeCloseTo(a.car.y, 0)
  }
  a.fleet.couple()
  for (let i = 0; i < 12; i++) {
    wait(a.fleet, 0.5)
    show()
  }
  a.truck.speed = 0
  a.fleet.couple()
  for (let i = 0; i < 12; i++) {
    wait(a.fleet, 0.5)
    show()
  }
  expect(a.truck.load).toBeUndefined()
  expect(b.truck.load).toBeUndefined()
  // Who gets into the car has it.
  expect(b.fleet.near(walker(b.car.x, b.car.y + 15))).toBe(b.car)
})

test('a truck whose driver is gone finishes on its own', () => {
  const { fleet, truck, car } = yard({})
  fleet.driven = null
  const load = { vehicle: 0, part: 0.7 },
    guest = { ...walker(500, 500), ride: { vehicle: 1, angle: 0, load } }
  fleet.lend(new Map([[5, guest]]), lookOf)
  fleet.lend(new Map(), lookOf)
  for (let i = 0; i < 180; i++) fleet.tick(1 / 60)
  expect(truck.load).toMatchObject({ car, part: 1 })
  // Someone else drives that car in their game.
  fleet.lend(
    new Map([[6, { ...walker(300, 300), ride: { vehicle: 0, angle: 0 } }]]),
    lookOf,
  )
  expect(truck.load).toBeUndefined()
  expect(car.x).toBe(300)
})

test('a go-kart turns more tightly than a car and is slow on grass', () => {
  const { kart, car } = KINDS
  expect(kart.size.radius).toBeLessThan(car.size.radius)
  expect(kart.size.offroad).toBeLessThan(car.size.offroad)
})

test('a train pushes a tow truck off the track with the car on it', () => {
  const { fleet, truck, car } = yard({})
  fleet.couple()
  wait(fleet, 5.1)
  const line = [
      [0, truck.y / 8],
      [200, truck.y / 8],
    ],
    trains = new Trains({
      world: { rails: [[], line], railBridges: [], streets: {} },
    } as unknown as GameMap)
  trains.update(PERIOD * 100 + EASTBOUND + 3, null)
  const { y } = truck
  for (let i = 0; i < 30; i++) fleet.makeWay(trains, 1 / 60)
  expect(Math.abs(truck.y - y)).toBeGreaterThan(20)
  expect(car.y).toBeCloseTo(truck.y)
  expect(truck.load?.car).toBe(car)
})

test('sorted by place the same is in the way as when all are asked', () => {
  const fleet = meadow((x) => x < 40),
    [car] = fleet.vehicles,
    moving = other(car, 190, 120, 1)
  fleet.vehicles.push(moving, other(car, -9000, 40), other(car, 1000, 1000, 2))
  const sorted = fleet.sorted()
  // It may move on a bit after they have been sorted.
  moving.x += 15
  moving.y -= 15
  for (const { x, y } of fleet.vehicles)
    for (let a = x - 90; a <= x + 90; a += 3)
      for (let b = y - 90; b <= y + 90; b += 3)
        expect(sorted.blocked(a, b)).toBe(fleet.blocked(a, b))
  // The same for the player on foot.
  const step = fleet.stepping()
  for (const { x, y } of fleet.vehicles)
    for (let a = x - 90; a <= x + 90; a += 3)
      for (let b = y - 90; b <= y + 90; b += 3)
        expect(step.blocked(a, b)).toBe(fleet.afoot.blocked(a, b))
})

const MODELS: KindName[] = [
  'tiny',
  'estate',
  'saloon',
  'offroader',
  'pickup',
  'van',
  'cabrio',
  'sport',
  'classic',
  'camper',
]

test('every model of car stands in the village and is driven by villagers', () => {
  const open = { blocked: () => false, road: () => false },
    world = {
      things: Array.from({ length: 200 }, (_, i) => ['car', 10 + i * 9, 50]),
      buildings: [],
    } as unknown as World,
    seen = (list: Vehicle[]) => new Set(list.map(({ kind }) => kind))
  expect([...seen(parked(open, world))]).toEqual(expect.arrayContaining(MODELS))
  expect([...seen(spare())]).toEqual(expect.arrayContaining(MODELS))
})

test('where a model has no room stands a small car', () => {
  const open = { blocked: () => false, road: () => false },
    world = {
      things: Array.from({ length: 40 }, (_, i) => ['car', 10 + i * 4.6, 50]),
      buildings: [],
    } as unknown as World,
    cars = parked(open, world).filter(({ y }) => Math.abs(y - 47 * 8) < 1)
  expect(cars).toHaveLength(40)
})

test('shapes end on whole units and are as large as their cars', () => {
  for (const [name, kind] of Object.entries(KINDS)) {
    const { empty, driven, size }: Kind = kind
    for (const { length, width } of [empty, ...driven])
      expect([length, width].every(Number.isInteger), name).toBe(true)
    if (!MODELS.includes(name as KindName)) continue
    expect(empty.length, name).toBeGreaterThanOrEqual(size.length)
    expect(empty.width, name).toBeGreaterThanOrEqual(size.width)
  }
})

test('a tow truck puts a long car down clear of its bed', () => {
  const { size } = KINDS.van,
    { fleet, truck, car } = yard({ kind: 'van', size, x: 415 })
  expect(fleet.coupling).toBe('load')
  fleet.couple()
  wait(fleet, 5.1)
  truck.speed = 0
  fleet.couple()
  wait(fleet, 4.9)
  // The bed ends 60 units behind the middle of the truck.
  expect(truck.x - car.x - size.length / 2).toBeGreaterThan(60)
})

/** A meadow whose car another player drives, with this player beside it. */
function lift(wall?: (x: number, y: number) => boolean) {
  const fleet = meadow(wall),
    [car] = fleet.vehicles,
    man = walker(300, 320),
    at = { x: 300, y: 300 }
  Object.assign(car, { ...at, angle: 0 })
  fleet.self = 9
  fleet.wear(lookOf(9))
  /** The next picture; `aboard` lists who else rides along, and with whom. */
  const next = (
    driver: number | null = 2,
    aboard: [number, number][] = [],
    seconds = 0.1,
  ) => {
    const guests = new Map<number, Guest>()
    if (driver !== null)
      guests.set(driver, {
        ...walker(at.x, at.y),
        ride: { vehicle: 0, angle: 0 },
      })
    for (const [id, host] of aboard)
      guests.set(id, { ...walker(at.x, at.y), aboard: host })
    const seated = fleet.lend(guests, lookOf, seconds)
    return { seated, out: fleet.accompany(man, seconds) }
  }
  next()
  return { fleet, car, man, at, next }
}

test('a player rides along with another one and gets out with them', () => {
  const { fleet, car, man, at, next } = lift()
  expect(fleet.near(man)).toBe(car)
  fleet.enter(car)
  expect(fleet).toMatchObject({ driven: null, ridden: car, aboard: 2 })
  expect(fleet.drivenBy(2)).toBe(car)
  expect(fleet.drivenBy(3)).toBeNull()
  expect(fleet.ride).toBeUndefined()
  for (let i = 0; i < 20; i++) {
    at.x += 10
    expect(next().out).toBe(false)
  }
  expect(man).toMatchObject({ x: 500, y: 300 })
  expect(car.speed).toBeGreaterThan(80)

  expect(next(null).out).toBe(true)
  expect(fleet.ridden).toBeNull()
  expect(car.speed).toBe(0)
  // On the right, because the driver gets out on the left.
  expect(man.y).toBeGreaterThan(300)
  expect(fleet.blocked(man.x, man.y)).toBe(false)
  expect(fleet.joinable(car)).toBe(false)
  expect(fleet.near(man)).toBe(car)
})

test('whoever rides along gets out once the vehicle is slow, or after a while', () => {
  const { fleet, car, at, next } = lift()
  const pictures = () => {
    let n = 0
    while (!next().out && n < 100) {
      at.x += 15
      n++
    }
    return n
  }
  fleet.enter(car)
  fleet.stop()
  expect(pictures()).toBe(0)

  next()
  fleet.enter(car)
  for (let i = 0; i < 20; i++) {
    at.x += 15
    next()
  }
  fleet.stop()
  expect(pictures()).toBeGreaterThan(25)
  // Nobody gets into a car that drives by.
  next()
  expect(fleet.joinable(car)).toBe(false)
})

test('there is one seat, and whoever came later loses it', () => {
  const { fleet, car, next } = lift()
  expect([...next(2, [[5, 2]]).seated]).toEqual([2, 5])
  expect(fleet.joinable(car)).toBe(false)
  // A second one with the same driver is seen on foot.
  expect([
    ...next(2, [
      [7, 2],
      [5, 2],
    ]).seated,
  ]).toEqual([2, 5])

  next()
  fleet.enter(car)
  // The other game takes the seat away from the one with the higher id.
  expect(next(2, [[12, 2]])).toMatchObject({ out: false })
  expect([...next(2, [[12, 2]]).seated]).toEqual([2])
  expect(next(2, [[5, 2]]).out).toBe(true)
})

test('the driver sees who rides along', () => {
  const fleet = meadow(),
    [car] = fleet.vehicles
  fleet.self = 9
  fleet.enter(car)
  const guest = { ...walker(car.x, car.y), aboard: 9 }
  expect([...fleet.lend(new Map([[5, guest]]), lookOf)]).toEqual([5])
  expect(fleet.accompanied).toBe(true)
  expect([...fleet.lend(new Map(), lookOf)]).toEqual([])
  expect(fleet.accompanied).toBe(false)
})

test('nobody rides along where there is one seat, or in the air', () => {
  const { fleet, car, next } = lift()
  for (const kind of [
    'bicycle',
    'skateboard',
    'kart',
    'telehandler',
  ] as const) {
    Object.assign(car, { kind, size: KINDS[kind].size })
    next()
    expect(fleet.joinable(car)).toBe(false)
  }
  Object.assign(car, { kind: 'rescueHelicopter', high: 20 })
  next()
  expect(fleet.joinable(car)).toBe(false)
  car.high = 0
  expect(fleet.joinable(car)).toBe(true)
})

test('to ride along comes before a car that stands closer', () => {
  const { fleet, car, man, next } = lift(),
    close = other(car, 300, 345)
  fleet.vehicles.push(close)
  Object.assign(man, { x: 300, y: 325 })
  next()
  expect(fleet.near(man)).toBe(car)
  next(null)
  expect(fleet.near(man)).toBe(close)
  fleet.vehicles.pop()
  next()
  expect(fleet.near(walker(300, 335))).toBeUndefined()
})

test('nobody gets out in the air, and when the pilot is gone it is on the ground', () => {
  const { fleet, car, man, next } = lift()
  Object.assign(car, {
    kind: 'rescueHelicopter',
    size: KINDS.rescueHelicopter.size,
    home: { x: 600, y: 600, angle: 0 },
  })
  next()
  fleet.enter(car)
  car.high = 30
  fleet.stop()
  for (let i = 0; i < 50; i++) expect(next().out).toBe(false)
  car.aloft = true
  expect(next(null).out).toBe(true)
  expect(car).toMatchObject({ x: 600, y: 600, high: 0 })
  expect(Math.hypot(man.x - 600, man.y - 600)).toBeLessThan(80)
})

/** A meadow with a motorhome, whose door is to the south. */
function campsite(wall?: (x: number, y: number) => boolean) {
  const fleet = meadow(wall),
    home: Vehicle = {
      ...fleet.vehicles[0],
      kind: 'alcove',
      size: KINDS.alcove.size,
      x: 400,
      y: 400,
      angle: 0,
    }
  fleet.vehicles.push(home)
  return { fleet, home, door: walker(400 + KINDS.alcove.living.door, 419) }
}

test('the player gets in through the door of a motorhome and out again', () => {
  const { fleet, home, door } = campsite()
  expect(fleet.home(door)).toBe(home)
  // Not from far away, and not into a car.
  expect(fleet.home(walker(400, 365))).toBeUndefined()
  expect(fleet.home(walker(108, 120))).toBeUndefined()

  fleet.enter(home)
  expect(fleet.home(door)).toBeUndefined()
  const man = walker(home.x, home.y)
  fleet.stepOut(man)
  expect(fleet.driven).toBeNull()
  expect(man).toMatchObject({ x: door.x, y: door.y })
})

test('a motorhome can be entered from every side, on foot at the door and at the back', () => {
  const { fleet, home, door } = campsite(),
    behind = walker(400 - home.size.length / 2 - 6, 402)
  for (const man of [door, behind, walker(400, 381), walker(437, 400)])
    expect(fleet.home(man)).toBe(home)

  expect(fleet.opens(home, door, 0, -1)).toBe(true)
  expect(fleet.opens(home, behind, 1, 0)).toBe(true)
  // Whoever only walks past stays outside.
  expect(fleet.opens(home, door, 1, 0)).toBe(false)
  expect(fleet.opens(home, behind, 0, 1)).toBe(false)
  expect(fleet.opens(home, walker(400, 381), 0, 1)).toBe(false)
  expect(fleet.opens(home, walker(437, 400), -1, 0)).toBe(false)
})

test('the back of a motorhome can be reached only while it stands', () => {
  const { fleet, home } = campsite()
  expect(fleet.walkable).toBe(false)
  fleet.enter(home)
  expect(fleet.walkable).toBe(true)
  push(fleet, 2)
  expect(fleet.walkable).toBe(false)
  fleet.enter(fleet.vehicles[0])
  expect(fleet.walkable).toBe(false)
})

test('whoever parks with the door at a wall gets out on the other side', () => {
  const { fleet, home } = campsite((_, y) => y > 413),
    man = walker(home.x, home.y)
  fleet.enter(home)
  fleet.stepOut(man)
  expect(fleet.driven).toBeNull()
  expect(man.y).toBeLessThan(home.y)
})

test('the player gets into a camper van, but not on a tow truck', () => {
  const { fleet, home, door } = campsite()
  Object.assign(home, { kind: 'camper', size: KINDS.camper.size })
  expect(fleet.home(door)).toBe(home)
  const truck: Vehicle = { ...home, kind: 'tow', size: KINDS.tow.size }
  fleet.vehicles.push(truck)
  fleet.loadUp(truck, home)
  expect(fleet.home(walker(home.x, home.y + 19))).toBeUndefined()
})

test('nobody walks into a motorhome that another player has', () => {
  const { fleet, home, door } = campsite(),
    ride = { vehicle: fleet.vehicles.indexOf(home), angle: 0 }
  fleet.lend(new Map([[2, { ...walker(home.x, home.y), ride }]]), lookOf)
  expect(fleet.home(door)).toBeUndefined()
})

test('an off-roader pulls a small horse trailer, but nothing heavier', () => {
  const fleet = meadow(),
    [car] = fleet.vehicles,
    { size } = KINDS.offroader,
    puller: Vehicle = { ...car, kind: 'offroader', size },
    behind = (kind: 'horseBox' | 'horseVan' | 'tipper'): Vehicle => {
      const own = KINDS[kind].size
      return {
        ...car,
        kind,
        size: own,
        x: car.x + Math.cos(car.angle) * (size.hitch! - own.eye!),
        y: car.y + Math.sin(car.angle) * (size.hitch! - own.eye!),
      }
    }
  fleet.vehicles.splice(0, 1, puller)
  fleet.enter(puller)
  for (const [kind, can] of [
    ['tipper', false],
    ['horseVan', false],
    ['horseBox', true],
  ] as const) {
    fleet.vehicles.splice(1, 1, behind(kind))
    expect(fleet.coupling, kind).toBe(can ? 'hitch' : null)
  }
  fleet.couple()
  expect(puller.tows?.kind).toBe('horseBox')

  const topSpeed = () => {
    Object.assign(puller, { x: 400, y: 400, angle: 0, speed: 0 })
    for (let i = 0; i < 240; i++) fleet.drive(1, 0, 1 / 60)
    return puller.speed
  }
  const empty = topSpeed()
  puller.tows!.horses = [0]
  expect(topSpeed()).toBeLessThan(empty * 0.9)
})

test('a tractor pulls the large horse trailer', () => {
  const fleet = meadow(),
    [first] = fleet.vehicles,
    { size } = KINDS.tractor,
    tractor: Vehicle = { ...first, kind: 'tractor', size, tows: undefined },
    own = KINDS.horseVan.size,
    reach = size.hitch! - own.eye!,
    van: Vehicle = {
      ...first,
      kind: 'horseVan',
      size: own,
      x: first.x + Math.cos(first.angle) * reach,
      y: first.y + Math.sin(first.angle) * reach,
    }
  fleet.vehicles.splice(0, 1, tractor, van)
  fleet.enter(tractor)
  expect(fleet.coupling).toBe('hitch')
  fleet.couple()
  expect(tractor.tows).toBe(van)
})

test('a long vehicle that points down is in the way where it is seen', () => {
  const fleet = meadow(),
    [bus] = fleet.vehicles,
    { x, y } = bus
  Object.assign(bus, { angle: Math.PI / 2, size: KINDS.bus.size })
  const end = bus.size.length / 2
  // Its front is where it is; its rear is drawn much further down.
  expect(fleet.afoot.blocked(x, y + end - 14)).toBe(true)
  expect(fleet.afoot.blocked(x, y - end + 10)).toBe(false)
  // Villagers leave it its real room.
  expect(fleet.blocked(x, y - end + 10)).toBe(true)
  Object.assign(bus, { angle: 0 })
  for (const side of [-1, 1])
    expect(fleet.afoot.blocked(x + side * (end - 5), y)).toBe(true)
})
