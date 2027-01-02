import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { expect, test, vi } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { corners } from '../map/passers'
import { grey, png } from '../map/png'
import type { TextureStore } from '../map/textures'
import { homes } from '../play/spots'
import { Life } from '../map/life'
import { Buses } from '../vehicles/buses'
import { place } from '../vehicles/drive'
import { Fleet } from '../vehicles/fleet'
import { aboard } from '../vehicles/haul'
import { type KindName, KINDS } from '../vehicles/kinds'
import { Traffic } from '../vehicles/traffic'
import { classTrip, leftBehind, lineDuty } from './buses'
import type { Job } from './jobs'
import { distance, type Village } from './places'
import { badlyParked, breakdown, stuck, towing } from './towing'
import { clearStreet, grit, snowDrift, winterService } from './winter'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: png('public/map/edges.png'),
    walks: grey('public/map/walks.png'),
    heights: png('public/map/height.png'),
  }),
  net = corners(map),
  doors = homes(map)

/** The real village, seen from a place in metres, and somebody in a vehicle. */
function start(kind: KindName, x = 866, y = 779) {
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    traffic = new Traffic(map, fleet, net, vi.fn(), random),
    buses = new Buses(map, fleet, traffic, new Life(map, fleet), random),
    man = { x: x * M, y: y * M, side: 0 as const, step: 0 },
    said: string[] = [],
    state = { white: true, lies: true, day: true, walking: false },
    village: Village = {
      map,
      man,
      doors,
      vehicles: fleet.vehicles,
      walking: () => state.walking,
      free: (x, y) => !map.blocked(x, y) && map.edge(1, x, y) > 4,
      sound: () => {},
      say: (text) => said.push(text),
      random,
    },
    driveOff = vi.fn((car) => traffic.takeOver(car, 1)),
    roads = traffic.roads,
    vehicle = fleet.vehicles.find((v) => v.kind === kind)!
  fleet.driven = vehicle
  return {
    fleet,
    man,
    said,
    state,
    village,
    driveOff,
    vehicle,
    around: { fleet, roads, driveOff },
    bus: { buses, driven: () => fleet.driven, day: () => state.day },
    winter: {
      fleet,
      roads,
      driveOff,
      lies: () => state.lies,
      white: () => state.white,
    },
  }
}

const make = (job: () => Job | null) => {
  for (let i = 0; i < 6; i++) {
    const made = job()
    if (made) return made
  }
  throw Error('no job')
}

test.each(['breakdown', 'parked', 'mud'] as const)(
  'the tow truck gets a car: %s',
  (kind) => {
    const game = start('tow'),
      { fleet, village, around, vehicle: truck, man, driveOff } = game,
      kinds = { breakdown, parked: badlyParked, mud: stuck },
      job = make(() => kinds[kind](village, around, man))
    job.update!(0.1)
    expect(job.state()).toBe('open')
    const [car] = fleet.kept
    expect(distance(car, job.at)).toBeLessThan(1)
    // Nobody gets into it, and no villager takes it.
    expect(fleet.near(car)).not.toBe(car)
    expect(fleet.loose(car)).toBe(false)
    fleet.loadUp(truck, car)
    expect(aboard(truck.load!)).toBe(true)
    if (kind === 'mud') {
      expect(job.text).toContain('Straße')
      Object.assign(truck, { x: truck.x + 200 })
    } else expect(distance(job.at, car)).toBeGreaterThan(50 * M)
    job.update!(0.1)
    expect(job.state()).toBe('open')
    // It is put down at the goal, or on a street.
    const [street] = [...around.roads.next].filter(([, to]) => to.length),
      goal = kind === 'mud' ? street[0] : job.at
    ;(fleet as unknown as { unload(v: unknown): void }).unload(car)
    Object.assign(car, { x: goal.x, y: goal.y })
    job.update!(0.1)
    expect(job.state()).toBe('done')
    job.end!()
    expect(fleet.kept.size).toBe(0)
    expect(driveOff).toHaveBeenCalledTimes(kind === 'mud' ? 1 : 0)
  },
)

test('a job of the tow truck that is given up leaves no car behind', () => {
  const { fleet, village, around, man } = start('tow'),
    job = make(() => breakdown(village, around, man))
  job.update!(0.1)
  const [car] = fleet.kept
  job.end!()
  expect(fleet.kept.size).toBe(0)
  expect(fleet.waits(car)).toBe(false)
})

test('there is enough to tow in the village, and in the town', () => {
  const { village, around, man } = start('tow'),
    { next } = towing(village, around),
    kinds = Array.from({ length: 12 }, () => next(man)?.title)
  expect(new Set(kinds).size).toBe(3)
  const town = start('tow', -2600, 1230)
  expect(towing(town.village, town.around).next(town.man)).not.toBeNull()
})

test('a turn on a line serves four stops', () => {
  const { village, bus, man, vehicle } = start('bus'),
    job = make(() => lineDuty(village, bus, man)),
    calls = bus.buses
      .tours()
      .flatMap(({ calls, way }) => calls.map((call) => ({ ...call, way })))
  for (let i = 1; i <= 4; i++) {
    expect(job.text).toContain(`${i} von 4`)
    const call = calls.find(({ front }) => front === job.at)!,
      a = call.way[call.edge],
      b = call.way[(call.edge + 1) % call.way.length],
      angle = Math.atan2(b.y - a.y, b.x - a.x),
      half = vehicle.size.length / 2
    Object.assign(vehicle, {
      x: call.front.x - Math.cos(angle) * half,
      y: call.front.y - Math.sin(angle) * half,
      angle,
      speed: 60,
    })
    job.update!(3)
    expect(job.text).toContain(`${i} von 4`)
    vehicle.speed = 0
    job.update!(3)
  }
  expect(job.state()).toBe('done')
})

test('a class gets on, rides along and gets off', () => {
  const { village, bus, man, vehicle, state } = start('bus', 300, 800)
  state.day = false
  expect(classTrip(village, bus, man)).toBeNull()
  state.day = true
  const job = make(() => classTrip(village, bus, man)),
    calls = bus.buses
      .tours()
      .flatMap(({ calls, way }) => calls.map((call) => ({ ...call, way }))),
    stop = () => {
      const call = calls.find(({ front }) => front === job.at)!,
        a = call.way[call.edge],
        b = call.way[(call.edge + 1) % call.way.length],
        angle = Math.atan2(b.y - a.y, b.x - a.x),
        [x, y] = place(
          { ...call.front, angle, speed: 0 },
          -vehicle.size.length / 2,
          0,
        )
      Object.assign(vehicle, { x, y, angle, speed: 0 })
    },
    run = (seconds: number) => {
      for (let t = 0; t < seconds; t += 0.05) job.update!(0.05)
    }
  const kids = () => job.items!(3.5).length
  expect(kids()).toBe(6)
  stop()
  run(3)
  // Who drives away too early has to come back.
  const { x } = vehicle
  vehicle.x += 4000
  run(2)
  expect(job.text).toContain('wartet')
  vehicle.x = x
  run(25)
  expect(kids()).toBe(0)
  expect(job.text).toContain('Fahr die Klasse')
  stop()
  run(30)
  expect(job.state()).toBe('done')
})

test('the teddy is handed over at the door, with the bus nearby', () => {
  const { village, man, vehicle, said, state } = start('bus'),
    job = make(() => leftBehind(village, man))
  state.walking = true
  expect(job.deed!()).toBeUndefined()
  Object.assign(man, { x: job.at.x, y: job.at.y + 5 })
  Object.assign(vehicle, { x: man.x + 9000, y: man.y })
  // Other buses are nowhere near.
  job.deed!()!.run()
  expect(said.at(-1)).toContain('im Bus')
  vehicle.x = man.x + 100
  job.deed!()!.run()
  expect(job.state()).toBe('done')
})

/** Puts the blade or the disc of a plough on a place, as fast as this. */
const drive = (
  v: { x: number; y: number; angle: number; speed: number; kind: KindName },
  at: { x: number; y: number; angle?: number },
  speed: number,
  part: 'blade' | 'disc',
) => {
  const angle = at.angle ?? v.angle,
    [x, y] = place(
      { x: at.x, y: at.y, angle, speed },
      -(KINDS[v.kind] as { snow?: Record<'blade' | 'disc', number> }).snow![
        part
      ],
      0,
    )
  Object.assign(v, { x, y, angle, speed })
}

test('a street is cleared part by part', () => {
  const { village, winter, man, vehicle } = start('gritter'),
    job = make(() => clearStreet(village, winter, man)),
    ends = new Set<unknown>()
  const total = job.items!(0).length
  expect(total).toBe(32)
  for (let i = 0; job.state() === 'open' && i < 40; i++) {
    const [heap] = job.items!(0)
    drive(vehicle, { x: heap.x + heap.c.w / 2, y: heap.base }, 50, 'blade')
    job.update!(0.1)
    ends.add(job.at)
  }
  expect(job.state()).toBe('done')
  // The game does not speak up at each heap.
  expect(ends.size).toBeLessThan(6)
})

test('salt falls only from a slow vehicle', () => {
  const { village, winter, man, vehicle, said } = start('smallGritter'),
    job = make(() => grit(village, winter, man))
  drive(vehicle, job.at, 70, 'disc')
  job.update!(0.1)
  expect(job.text).toContain('1 von 3')
  expect(said.at(-1)).toContain('langsamer')
  for (let i = 0; i < 3; i++) {
    drive(vehicle, job.at, 30, 'disc')
    job.update!(0.1)
  }
  expect(job.state()).toBe('done')
})

test('a drift needs three pushes with a run-up', () => {
  const { village, winter, man, vehicle, said, fleet, driveOff } =
      start('gritter'),
    job = make(() => snowDrift(village, winter, man))
  job.update!(0.1)
  expect(fleet.kept.size).toBe(1)
  drive(vehicle, job.at, 20, 'blade')
  job.update!(1)
  expect(said.at(-1)).toContain('Anlauf')
  expect(vehicle.speed).toBe(0)
  for (let i = 0; i < 3; i++) {
    expect(job.state()).toBe('open')
    drive(vehicle, job.at, 60, 'blade')
    job.update!(1)
  }
  expect(job.state()).toBe('done')
  job.end!()
  // The car waits for the plough to make room, and then drives out of the dead end.
  job.update!(1)
  expect(driveOff).not.toHaveBeenCalled()
  vehicle.x += 400
  job.update!(1)
  expect(driveOff).toHaveReturnedWith(true)
})

test('without snow the winter service has nothing to do', () => {
  const { village, winter, man, state } = start('gritter')
  const { next } = winterService(village, winter),
    titles = () => new Set(Array.from({ length: 9 }, () => next(man)?.title))
  expect(titles().size).toBe(3)
  state.white = false
  expect(titles()).not.toContain('Straße räumen')
  state.lies = false
  expect(next(man)).toBeNull()
})
