import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import type { GameMap, World } from '../map/map'
import type { Walker } from '../map/player'
import type { TextureStore } from '../map/textures'
import type { FreightNews } from '../online/connection'
import { lookOf } from '../online/others'
import { newGame } from '../play/game'
import { place } from './drive'
import { Fleet } from './fleet'
import { Freighter } from './freight'
import { type Kind, type KindName, KINDS } from './kinds'
import type { Vehicle } from './parked'
import { tyresOf } from './tyres'

const make = (kind: KindName, x: number, y: number, angle = 0): Vehicle => ({
  kind,
  size: KINDS[kind].size,
  x,
  y,
  angle,
  speed: 0,
  colour: 0,
})
const SHORE = 1000

/** Land in the west and the lake in the east of x = 1000. */
function coast(...vehicles: Vehicle[]) {
  const map = {
      furnished: () => false,
      blocked: (x: number) => x > SHORE,
      openWater: (x: number) => x > SHORE + 4,
      edge: () => 9,
      ice: () => false,
    } as unknown as GameMap,
    world = { things: [], buildings: [] } as unknown as World,
    fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    freight = new Freighter(fleet, newGame, () => {}),
    man: Walker = { x: 900, y: 500, side: 0, step: 0 }
  fleet.stowed.clear()
  fleet.vehicles.splice(0, Infinity, ...vehicles)
  const wait = (others = new Map<number, { freight?: FreightNews }>()) => {
    for (let i = 0; i < 200; i++) freight.update(1 / 60, man, others)
  }
  const go = (x: number, y: number, seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) fleet.drive(x, y, 1 / 60)
  }
  return { fleet, freight, man, wait, go }
}

/** A pickup whose trailer points away from the water, with a boat on it. */
function team(trailerKind: KindName, boatKind?: KindName, rear = SHORE - 6) {
  const trailer = make(trailerKind, 0, 500, Math.PI)
  trailer.x = rear - trailer.size.length / 2
  const car = make('pickup', 0, 500, Math.PI)
  car.x = trailer.x - trailer.size.eye! + car.size.hitch!
  car.tows = trailer
  const boat = boatKind && make(boatKind, trailer.x, 500, Math.PI),
    all = coast(car, trailer, ...(boat ? [boat] : []))
  if (boat)
    all.fleet.stowed.set(boat, {
      trailer,
      slot: 0,
      part: 1,
      up: true,
      ground: { along: 0, across: 0, turn: 0 },
    })
  return { ...all, car, trailer, boat: boat as Vehicle }
}

test('a boat goes out from the shore and does not come onto land', () => {
  const boat = make('motorboat', SHORE + 34, 500),
    { fleet, man, go } = coast(boat)
  man.x = SHORE - 8
  expect(fleet.near(man)).toBe(boat)
  fleet.enter(boat)
  go(1, 0, 3)
  expect(boat.x).toBeGreaterThan(SHORE + 200)

  // Out there nobody gets out.
  expect(fleet.adrift).toBe(true)
  fleet.stop()
  go(0, 0, 2)
  expect(fleet.leave(man)).toBe(false)
  expect(fleet.driven).toBe(boat)

  go(-1, 0, 12)
  expect(boat.x).toBeGreaterThan(SHORE)
  expect(boat.x).toBeLessThan(SHORE + 60)
  expect(fleet.adrift).toBe(false)
  fleet.stop()
  go(0, 0, 2)
  expect(fleet.leave(man)).toBe(true)
  expect(man.x).toBeLessThan(SHORE)
})

test('boats do not pass through each other, and cars do not float', () => {
  const [one, two] = [
      make('motorboat', SHORE + 60, 500),
      make('rowboat', SHORE + 200, 500),
    ],
    { fleet, go } = coast(one, two)
  fleet.enter(one)
  go(1, 0, 1.2)
  expect(one.x).toBeLessThan(two.x - 40)
  expect(two.x).toBe(SHORE + 200)

  const { fleet: land, car } = team('smallBoatTrailer')
  car.tows = undefined
  land.enter(car)
  for (let i = 0; i < 400; i++) land.drive(1, 0, 1 / 60)
  expect(car.x).toBeLessThan(SHORE)
})

test('the motorboat is the fastest, and a storm helps to sail', () => {
  const speeds = Object.values(KINDS as Record<string, Kind>)
    .filter(({ boat }) => boat)
    .map(({ size }) => size.speed)
  expect(speeds).toHaveLength(6)
  expect(Math.max(...speeds)).toBe(KINDS.motorboat.size.speed)

  const boat = make('sailboat', SHORE + 60, 500),
    { fleet, go } = coast(boat)
  fleet.enter(boat)
  go(1, 0, 6)
  const calm = boat.speed
  fleet.wind = 1
  go(1, 0, 6)
  expect(boat.speed).toBeGreaterThan(calm * 1.4)
})

test('a boat is launched from the car and pulled up again', () => {
  const { fleet, freight, man, wait, car, trailer, boat, go } = team(
    'largeBoatTrailer',
    'motorboat',
  )
  fleet.enter(car)
  const launch = freight.slip(man)!
  expect(launch.label).toBe('Abladen')
  launch.run()
  wait()
  expect(fleet.carried(boat)).toBe(false)
  expect(boat.x - boat.size.length / 2).toBeGreaterThan(SHORE)
  // Not at once again, so that the trailer can be left.
  expect(freight.slip(man)).toBeNull()
  expect(fleet.coupling).toBe('unhitch')

  fleet.stop()
  go(0, 0, 1)
  expect(fleet.leave(man)).toBe(true)
  fleet.enter(boat)
  const back = freight.slip(man)!
  expect(back.label).toBe('Aufladen')
  back.run()
  expect(fleet.driven).toBeNull()
  expect(fleet.blocked(man.x, man.y)).toBe(false)
  wait()
  expect(boat.x).toBeCloseTo(trailer.x)
  expect(fleet.near({ x: boat.x, y: boat.y })).not.toBe(boat)
})

test('without water behind the trailer nothing is launched', () => {
  const { fleet, freight, man, car } = team(
    'smallBoatTrailer',
    'rowboat',
    SHORE - 200,
  )
  fleet.enter(car)
  expect(freight.slip(man)).toBeNull()
  // The boat comes along.
  const { x } = car
  for (let i = 0; i < 60; i++) {
    fleet.drive(-1, 0, 1 / 60)
    freight.update(1 / 60, man, new Map())
  }
  expect(car.x).toBeLessThan(x - 10)
  const [, trailer, boat] = fleet.vehicles
  expect(boat.x).toBeCloseTo(trailer.x)
})

test('on foot it works, too, and a small trailer takes no motorboat', () => {
  const { fleet, freight, man, wait, trailer, boat } = team(
      'smallBoatTrailer',
      'rowboat',
    ),
    labels = () => freight.deeds(man).map(({ label }) => label)
  ;[man.x, man.y] = place(trailer, 0, 20)
  expect(labels()).toEqual(['Abladen'])
  freight.deeds(man)[0].run()
  wait()
  expect(fleet.floats(boat)).toBe(true)
  // Whoever walks away and comes back can pull it up.
  man.x -= 400
  wait()
  man.x += 400
  expect(labels()).toEqual(['Aufladen'])

  const large = team('smallBoatTrailer')
  large.fleet.vehicles.push(make('motorboat', SHORE + 36, 500, Math.PI))
  ;[large.man.x, large.man.y] = place(large.trailer, 0, 20)
  expect(large.freight.deeds(large.man)).toEqual([])
})

test('every car with a hitch pulls the small trailer, only strong ones the large one', () => {
  const pulls = (kind: KindName, trailerKind: KindName) => {
    const { fleet, car, trailer } = team(trailerKind),
      other = make(kind, 0, 500, Math.PI)
    other.x = trailer.x - trailer.size.eye! + (other.size.hitch ?? 0)
    car.x = -5000
    car.tows = undefined
    fleet.vehicles.push(other)
    fleet.enter(other)
    return fleet.coupling === 'hitch'
  }
  for (const kind of ['estate', 'pickup', 'tractor'] as const)
    expect(pulls(kind, 'smallBoatTrailer'), kind).toBe(true)
  expect(pulls('estate', 'largeBoatTrailer')).toBe(false)
  for (const kind of ['offroader', 'pickup', 'tractor'] as const)
    expect(pulls(kind, 'largeBoatTrailer'), kind).toBe(true)
})

test('others see a boat that is launched and then steered away', () => {
  const mine = team('largeBoatTrailer', 'sailboat'),
    theirs = team('largeBoatTrailer', 'sailboat'),
    from = { ...mine.man, x: 100, y: 100 }
  mine.fleet.enter(mine.car)
  const tell = () =>
    new Map([[3, { ...from, freight: mine.freight.news, ride: undefined }]])
  theirs.wait(tell())
  expect(theirs.fleet.carried(theirs.boat)).toBe(true)
  mine.freight.slip(mine.man)!.run()
  mine.wait()
  theirs.wait(tell())
  expect(theirs.fleet.carried(theirs.boat)).toBe(false)
  expect(theirs.boat.x).toBeCloseTo(mine.boat.x)

  const at = { ...from, x: SHORE + 300, y: 520 },
    ride = { vehicle: 2, angle: 1 }
  theirs.fleet.lend(new Map([[3, { ...at, ride }]]), lookOf)
  expect(theirs.boat).toMatchObject({ x: SHORE + 300, y: 520, angle: 1 })
  expect(theirs.fleet.sailing()).toHaveLength(1)
  // There is a second seat in every boat.
  theirs.fleet.lend(new Map([[3, { ...at, ride }]]), lookOf)
  expect(theirs.fleet.joinable(theirs.boat)).toBe(true)
})

/** A lake in the south of y = 1000 metres, with the jetty and the ramp of the real one. */
function lake() {
  const shore = 1000 * 8,
    map = {
      furnished: () => false,
      blocked: (_: number, y: number) => y > shore,
      openWater: (_: number, y: number) => y > shore + 4,
      edge: () => 9,
      ice: () => false,
    } as unknown as GameMap,
    world = {
      things: [],
      buildings: [],
      jetties: [
        [1572, 995, 2.5, 24],
        [1568, 1017, 10.5, 2.5],
      ],
      slipways: [[1545, 985, 6, 21.5]],
    } as unknown as World,
    fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    boats = fleet.vehicles.filter(
      (v) => (KINDS[v.kind] as Kind).boat && !fleet.stowed.has(v),
    )
  return { fleet, boats }
}

test('the boats lie at the jetty, and stand on land in winter', () => {
  const { fleet, boats } = lake(),
    summer = boats.map(({ x, y }) => ({ x, y }))
  expect(boats).toHaveLength(8)
  expect(boats.every((boat) => fleet.floats(boat))).toBe(true)

  // One is out on the lake when the winter comes.
  boats[0].y += 900
  fleet.freeze(true)
  for (const boat of boats) {
    expect(fleet.floats(boat)).toBe(false)
    expect(boat.y).toBeLessThan(8000)
    expect(fleet.near({ x: boat.x, y: boat.y })).not.toBe(boat)
  }
  fleet.freeze(false)
  expect(boats.map(({ x, y }) => ({ x, y }))).toEqual(summer)
})

test('nothing is launched onto the ice', () => {
  const { fleet, freight, man, car } = team('smallBoatTrailer', 'rowboat')
  fleet.enter(car)
  expect(freight.slip(man)?.label).toBe('Abladen')
  fleet.freeze(true)
  expect(freight.slip(man)).toBeNull()
})

test('trailers leave tracks in the snow, and boats do not', () => {
  expect(tyresOf('motorboat', KINDS.motorboat)).toBeNull()
  expect(tyresOf('largeBoatTrailer', KINDS.largeBoatTrailer)).not.toBeNull()
})
