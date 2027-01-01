import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { beforeEach, expect, test, vi } from 'vitest'

import { Life } from '../map/life'
import { GameMap, M, type World } from '../map/map'
import { corners } from '../map/passers'
import { grey, png } from '../map/png'
import { closest } from '../map/village'
import type { TextureStore } from '../map/textures'
import { Buses } from '../vehicles/buses'
import { Fleet } from '../vehicles/fleet'
import type { Vehicle } from '../vehicles/parked'
import { Traffic } from '../vehicles/traffic'
import { country } from './coach'
import { busMap } from './choose'
import { fare, Rides } from './rides'
import { cruise, journey } from './way'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  picture = (name: string) => png(`public/map/${name}.png`),
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: picture('edges'),
    walks: grey('public/map/walks.png'),
    heights: picture('height'),
  }),
  net = corners(map),
  lanes = country(map)

/** Always the same numbers by chance. */
function chance(seed = 7) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

/** The real village with the player at a place in metres. */
function village(x: number, y: number, seed = 7, people = seed) {
  // The vehicles and the people in the village take their chances from here.
  vi.spyOn(Math, 'random').mockImplementation(chance(people))
  const random = chance(seed),
    fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    traffic = new Traffic(map, fleet, net, vi.fn(), random),
    buses = new Buses(map, fleet, traffic, new Life(map, fleet), random),
    man = { x: x * M, y: y * M, side: 0 as const, step: 0 },
    say = vi.fn(),
    choose = vi.fn(),
    walk = vi.fn(),
    out = vi.fn(),
    pay = vi.fn((price: number) => price)
  let time = 0
  const rides = new Rides({
      fleet,
      traffic,
      buses,
      country: () => lanes,
      choose,
      out,
      pay,
      walk,
      say,
      now: () => time,
      random,
    }),
    view = () => ({ x: man.x - 130, y: man.y - 220, w: 260, h: 440 }),
    /** As in the game, in the same order; returns how many seconds it took. */
    run = (seconds: number, until: () => boolean = () => false) => {
      const start = time
      while (time - start < seconds && !until()) {
        time += 1 / 30
        vi.advanceTimersByTime(1000 / 30)
        fleet.tick(1 / 30)
        buses.update(1 / 30, view())
        traffic.update(1 / 30, fleet.ridden ? null : man, [], view(), 3)
        rides.update(1 / 30, man, view())
        fleet.lend(new Map(), () => ({}) as never, 1 / 30)
        fleet.accompany(man, 1 / 30)
      }
      return time - start
    },
    /** The player goes to a vehicle and gets in. */
    getIn = (v: Vehicle) => {
      const at = fleet.beside(v)!
      Object.assign(man, { x: at.x, y: at.y })
      rides.ask(v)
      run(10, () => !!rides.inside)
      expect(rides.inside).toBe(rides.takes(v))
    }
  run(0.1)
  return {
    fleet,
    traffic,
    buses,
    man,
    say,
    choose,
    walk,
    out,
    pay,
    rides,
    run,
    getIn,
  }
}

const taxiAt = (fleet: Fleet, x: number, y: number) =>
  fleet
    .idle(['taxi', 'taxiVan'])
    .sort(
      (a, b) =>
        Math.hypot(a.x - x * M, a.y - y * M) -
        Math.hypot(b.x - x * M, b.y - y * M),
    )[0]

beforeEach(() => {
  // Traffic lights go by the clock.
  vi.useFakeTimers({ now: 0, toFake: ['Date', 'performance'] })
  return () => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  }
})

test('there are taxis of both kinds', () => {
  const { fleet } = village(868, 795)
  expect(
    fleet
      .idle(['taxi', 'taxiVan'])
      .map(({ kind }) => kind)
      .sort(),
  ).toEqual(['taxi', 'taxi', 'taxiVan', 'taxiVan'])
})

test.each([
  [868, 795],
  [640, 575],
  [1113, 1160],
])('a taxi comes to %f, %f', (x, y) => {
  const { rides, run, man, fleet } = village(x, y)
  // One may stand in view here, but others are free.
  expect(rides.call()).toBe(true)
  expect(rides.call()).toBe(false)
  run(200, () => rides.current?.phase === 'stands')
  expect(rides.current).toMatchObject({ phase: 'stands', inside: false })
  expect(rides.current!.far! / M).toBeLessThan(40)
  // It goes away when the player does.
  Object.assign(man, { x: 1900 * M, y: 1900 * M })
  run(3)
  expect(rides.current).toBeNull()
  expect(fleet.idle(['taxi', 'taxiVan'])).toHaveLength(4)
})

test.each([
  ['the station', 1085, 1165, 1],
  ['the sports ground', 262, 690, 2],
  ['the industrial estate', 330, 1700, 3],
  ['the far north', 720, 145, 4],
  ['the next corner', 866, 790, 5],
])('a taxi takes the player to %s and stays there', (_, x, y, seed) => {
  const { rides, run, fleet, getIn, man, pay, choose } = village(
      875,
      735,
      seed,
    ),
    taxi = taxiAt(fleet, 871, 735)
  getIn(taxi)
  expect(choose).toHaveBeenCalledExactlyOnceWith('taxi')
  const before = { x: taxi.x, y: taxi.y }
  run(3)
  // It waits until the player has chosen.
  expect(taxi).toMatchObject(before)
  expect(rides.driveTo('Ziel', { x: x * M, y: y * M })).toBe(true)
  run(600, () => rides.current?.phase === 'stands')
  expect(rides.current).toMatchObject({ phase: 'stands', inside: true })
  // To the sports ground only paths lead on.
  expect(Math.hypot(taxi.x / M - x, taxi.y / M - y)).toBeLessThan(135)
  expect(man).toMatchObject({ x: taxi.x, y: taxi.y })
  expect(pay).not.toHaveBeenCalled()
  const there = { x: taxi.x, y: taxi.y }
  rides.getOut()
  run(3, () => !fleet.ridden)
  expect(fleet.ridden).toBeNull()
  run(0.1)
  expect(pay).toHaveBeenCalledOnce()
  run(30)
  expect(taxi).toMatchObject(there)
  expect(fleet.hired.has(taxi)).toBe(true)
})

test('without a goal it drives around, and lets the player out anywhere', () => {
  const { rides, run, fleet, getIn, pay, man } = village(875, 735),
    taxi = taxiAt(fleet, 871, 735),
    places = new Set<string>()
  getIn(taxi)
  expect(rides.driveAround()).toBe(true)
  let still = 0
  for (let i = 0; i < 300; i++) {
    const { x, y } = taxi
    run(1)
    still = Math.hypot(taxi.x - x, taxi.y - y) < 1 ? still + 1 : 0
    expect(still, 'seconds without getting on').toBeLessThan(60)
    expect(man.x > map.left * M && man.y > 0).toBe(true)
    places.add(`${Math.round(man.x / M / 50)},${Math.round(man.y / M / 50)}`)
  }
  expect(places.size).toBeGreaterThan(20)
  rides.getOut()
  run(6, () => !fleet.ridden)
  expect(fleet.ridden).toBeNull()
  run(0.1)
  expect(pay).toHaveBeenCalledOnce()
  expect(pay.mock.calls[0][0]).toBeGreaterThan(3)
})

test('the way around gets everywhere without leaving the map', () => {
  const { traffic, fleet } = village(875, 735),
    way = cruise(
      traffic.roads,
      traffic.place(taxiAt(fleet, 871, 735))!,
      chance(),
    )!,
    seen = new Set(Array.from({ length: 4000 }, (_, i) => way(i)))
  expect(seen.has(undefined)).toBe(false)
  for (const c of seen) expect(traffic.roads.inside(c!)).toBe(true)
  const xs = [...seen].map((c) => c!.x / M),
    ys = [...seen].map((c) => c!.y / M)
  expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(900)
  expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(900)
})

test('only allowed streets are used', () => {
  const { traffic, fleet } = village(875, 735),
    from = traffic.place(taxiAt(fleet, 871, 735))!
  expect(
    journey(
      traffic.roads,
      from,
      { x: 330 * M, y: 1700 * M },
      { from: () => [], worse: () => 1 },
    ),
  ).toBeNull()
})

test('the player can have the taxi instead of its driver', () => {
  const { rides, run, fleet, getIn } = village(875, 735),
    taxi = taxiAt(fleet, 871, 735)
  getIn(taxi)
  rides.getOut()
  run(3, () => !fleet.ridden)
  fleet.enter(taxi)
  run(0.1)
  expect(fleet.driven).toBe(taxi)
  expect(rides.current).toBeNull()
  expect(rides.takes(taxi)).toBe('taxi')
})

test('a bus takes the player to a stop and goes on', () => {
  const { rides, run, fleet, buses, man, say, getIn, pay } = village(868, 795),
    bus = fleet.buses[0]
  // The player waits where the bus opens its doors.
  Object.assign(man, { x: bus.x, y: bus.y - 30 * M })
  run(400, () => {
    Object.assign(man, { x: bus.x, y: bus.y - 30 * M })
    return !!buses.open(bus)
  })
  const at = buses.open(bus)!
  expect(at).toBeTruthy()
  getIn(bus)
  const { stops } = rides
  expect(stops.length).toBeGreaterThan(4)
  expect(stops).not.toContain(at)
  // Each stop is on the map, and the line passes it.
  const { stops: spots, way } = buses.course(bus)!
  expect(spots.map(({ name }) => name).filter((n) => n !== at)).toEqual(stops)
  expect(way[0]).toEqual(way.at(-1))
  for (const { name, x, y } of spots)
    expect(
      Math.min(
        ...way.slice(1).map((b, i) => {
          const a = way[i],
            dx = b.x - a.x,
            dy = b.y - a.y,
            part = ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1),
            on = Math.max(0, Math.min(1, part))
          return Math.hypot(a.x + dx * on - x, a.y + dy * on - y) / M
        }),
      ),
      name,
    ).toBeLessThan(15)
  // A tap near the stop is enough.
  const ask = busMap(buses.title(bus), spots, way, null, (stop) =>
      rides.rideTo(stop),
    ),
    goal = spots.find(({ name }) => name === stops[2])!
  expect(ask.text).toMatch(/^Linie \d .*: Wohin\?$/)
  const near = closest(ask.only!.places, { x: goal.x + 5 * M, y: goal.y })!
  ask.done(near.name, near)
  expect(rides.stop).toBe(stops[2])
  run(600, () => !fleet.ridden)
  expect(fleet.ridden).toBeNull()
  expect(say).toHaveBeenCalledWith(`Du bist da: Haltestelle ${stops[2]}.`)
  expect(pay).not.toHaveBeenCalled()
  const stop = world.things.filter(
    ([kind, , , name]) => kind === 'bus_stop' && name === stops[2],
  )
  expect(
    Math.min(
      ...stop.map(([, x, y]) => Math.hypot(man.x / M - x, man.y / M - y)),
    ),
  ).toBeLessThan(15)
  // The bus goes on without the player.
  const { x, y } = bus
  run(60, () => Math.hypot(bus.x - x, bus.y - y) > 20 * M)
  expect(Math.hypot(bus.x - x, bus.y - y)).toBeGreaterThan(20 * M)
})

test('without a goal one gets out of the bus at the next stop', () => {
  const { rides, run, fleet, buses, man, getIn } = village(868, 795),
    bus = fleet.buses[0]
  run(400, () => {
    Object.assign(man, { x: bus.x, y: bus.y - 30 * M })
    return !!buses.open(bus)
  })
  getIn(bus)
  rides.rideTo(null)
  run(60, () => !buses.open(bus))
  run(3)
  rides.getOut()
  expect(fleet.ridden).toBe(bus)
  run(300, () => !fleet.ridden)
  expect(fleet.ridden).toBeNull()
  expect(buses.open(bus)).toBeTruthy()
})

test('the fare grows with the way', () => {
  expect(fare(100)).toBe(2)
  expect(fare(1300)).toBe(5)
})

/** What lies within so many metres of a place on the B1. */
const onMainRoad = ({ x, y }: { x: number; y: number }) =>
  world.mainRoads.some((line) =>
    line.slice(1).some(([bx, by], i) => {
      const [ax, ay] = line[i],
        dx = bx - ax,
        dy = by - ay,
        part = ((x / M - ax) * dx + (y / M - ay) * dy) / (dx * dx + dy * dy),
        at = Math.max(0, Math.min(1, part))
      return Math.hypot(ax + dx * at - x / M, ay + dy * at - y / M) < 4
    }),
  )
const carriages = (fleet: Fleet) =>
  fleet.vehicles.filter(({ kind }) =>
    ['landau', 'prairie', 'gig'].includes(kind),
  )

test.each([
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  // Here it got stuck in a tight bend, with and without a way back for cars.
  [1, 1289],
  [1, 1458],
])(
  'carriage %i drives around in the country, with the people by %i',
  (number, people) => {
    const { rides, run, fleet, getIn, choose, man } = village(
        780,
        700,
        number + 1,
        people,
      ),
      v = carriages(fleet)[number],
      halls = world.buildings.filter((b) => b.hall)
    getIn(v)
    expect(choose).toHaveBeenCalledExactlyOnceWith('carriage')
    expect(rides.driveAround()).toBe(true)
    const start = { x: v.x, y: v.y }
    let still = 0,
      main = 0,
      far = 0
    for (let i = 0; i < 300; i++) {
      const { x, y } = v
      run(1)
      still = Math.hypot(v.x - x, v.y - y) < 1 ? still + 1 : 0
      expect(still, 'seconds without getting on').toBeLessThan(60)
      // It may only cross it.
      main = onMainRoad(v) ? main + 1 : 0
      expect(main, 'seconds on the B1').toBeLessThan(15)
      expect(
        halls.filter((h) => Math.hypot(h.x - v.x / M, h.y - v.y / M) < 30)
          .length,
      ).toBeLessThan(2)
      far = Math.max(far, Math.hypot(v.x - start.x, v.y - start.y))
    }
    expect(far).toBeGreaterThan(300 * M)
    expect(man).toMatchObject({ x: v.x, y: v.y })
  },
)

test('a carriage takes the player along a field track and stays there', () => {
  const { rides, run, fleet, getIn, pay } = village(780, 700),
    v = carriages(fleet).find(({ kind }) => kind === 'landau')!,
    // On the track from the Hellweg to the Mühlhauser Berg, far from any street
    goal = { x: 1385 * M, y: 740 * M }
  getIn(v)
  expect(rides.driveTo('Feldweg', goal)).toBe(true)
  run(600, () => rides.current?.phase === 'stands')
  expect(rides.current).toMatchObject({ phase: 'stands', inside: true })
  expect(Math.hypot(v.x - goal.x, v.y - goal.y)).toBeLessThan(25 * M)
  rides.getOut()
  run(3, () => !fleet.ridden)
  run(0.1)
  expect(pay).toHaveBeenCalledOnce()
})

test('from a carriage one can choose another goal on the way', () => {
  const { rides, run, fleet, getIn } = village(780, 700),
    v = carriages(fleet)[0]
  getIn(v)
  expect(rides.driveAround()).toBe(true)
  run(40)
  expect(rides.driveTo('Hellweg', { x: 1100 * M, y: 930 * M })).toBe(true)
  run(600, () => rides.current?.phase === 'stands')
  expect(Math.hypot(v.x / M - 1100, v.y / M - 930)).toBeLessThan(40)
})

test('a carriage takes the player to Uelzen in the west, and not into the town', () => {
  const { rides, run, fleet, getIn } = village(780, 700),
    v = carriages(fleet)[0],
    // On the track through the fields west of Uelzen
    goal = { x: -920 * M, y: 700 * M }
  getIn(v)
  // Between the halls of Unna-Ost
  expect(rides.driveTo('Unna', { x: -450 * M, y: 2200 * M })).toBe(false)
  expect(rides.driveTo('Uelzen', goal)).toBe(true)
  run(900, () => rides.current?.phase === 'stands')
  expect(rides.current).toMatchObject({ phase: 'stands', inside: true })
  expect(Math.hypot(v.x - goal.x, v.y - goal.y)).toBeLessThan(25 * M)
})
