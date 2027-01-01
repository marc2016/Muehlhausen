import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { beforeEach, expect, test, vi } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { corners } from '../map/passers'
import { fits } from '../map/player'
import { grey, png } from '../map/png'
import type { TextureStore } from '../map/textures'
import { landing } from '../map/village'
import { Fleet } from '../vehicles/fleet'
import type { KindName } from '../vehicles/kinds'
import { AWAY } from '../vehicles/parked'
import { Traffic } from '../vehicles/traffic'
import { Calls } from './calls'
import type { OrderId } from './orders'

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
  net = corners(map)

/** The real village with the player at a place in metres, seen as on a phone. */
function village(x: number, y: number) {
  const fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    man = {
      ...landing(fleet, { x: x * M, y: y * M })!,
      side: 0 as const,
      step: 0,
    },
    alight = vi.fn(),
    say = vi.fn(),
    arrived = vi.fn(),
    over = vi.fn(),
    traffic = new Traffic(map, fleet, net, alight, () => 0.4)
  let time = 0
  const calls = new Calls({
      map,
      fleet,
      traffic,
      soft: () => true,
      alight,
      say,
      arrived,
      over,
      now: () => time,
      random: () => 0.4,
    }),
    view = () => ({ x: man.x - 130, y: man.y - 220, w: 260, h: 440 }),
    run = (seconds: number, until: () => boolean = () => false) => {
      for (let t = 0; t < seconds && !until(); t += 1 / 30) {
        time += 1 / 30
        vi.advanceTimersByTime(1000 / 30)
        fleet.tick(1 / 30)
        const { driven } = fleet
        traffic.update(1 / 30, driven ? null : man, [], view(), 0)
        calls.update(1 / 30, man, view())
      }
      return time
    },
    there = () => calls.current?.phase === 'there',
    /** Calls something and waits for it. */
    get = (id: OrderId, seconds: number) => {
      expect(calls.order(id)).toBe(true)
      run(seconds, there)
      expect(there(), `${id} is there`).toBe(true)
      return calls.current!.vehicle!
    },
    far = (at: { x: number; y: number }) =>
      Math.hypot(at.x - man.x, at.y - man.y) / M
  return {
    fleet,
    man,
    alight,
    say,
    arrived,
    over,
    traffic,
    calls,
    run,
    there,
    get,
    far,
    view,
  }
}

beforeEach(() => {
  // Traffic lights go by the clock.
  vi.useFakeTimers({ now: 0, toFake: ['Date', 'performance'] })
  return () => vi.useRealTimers()
})

/** Beside streets in all parts of the village, in metres. */
const PLACES: [string, number, number][] = [
  ['near the start', 862, 790],
  ['at the Heerener Straße', 980, 850],
  ['at the Hellweg', 772, 1100],
  ['at the Hohlweg', 955, 1400],
  ['in the west', 190, 860],
  ['at the Denkmal', 543, 700],
]

test.each(PLACES)('a small car comes %s', (_, x, y) => {
  const { get, far, fleet, alight, arrived, traffic } = village(x, y),
    car = get('small', 75)
  expect(car.kind).toBe('tiny')
  expect(car.speed).toBe(0)
  expect(fleet.hired.has(car)).toBe(false)
  expect(far(car)).toBeLessThan(40)
  expect(alight).toHaveBeenCalledTimes(1)
  expect(arrived).toHaveBeenCalledExactlyOnceWith(
    expect.stringMatching(/^Dein Kleinwagen ist da/),
    'Kleinwagen',
    car,
    expect.any(Boolean),
  )
  expect(traffic.reserved).toBe(car)
})

test('it never appears in view, and it can be driven away', () => {
  const { calls, run, fleet, view, there, man, traffic, over } = village(
    862,
    790,
  )
  calls.order('estate')
  run(75, () => calls.current?.phase === 'comes')
  const { x, y } = calls.current!.vehicle!,
    v = view()
  expect(x < v.x || x > v.x + v.w || y < v.y || y > v.y + v.h).toBe(true)
  run(75, there)
  const car = calls.current!.vehicle!
  fleet.enter(car)
  Object.assign(man, { x: car.x, y: car.y })
  run(0.1)
  expect(calls.current).toBeNull()
  expect(over).toHaveBeenCalledOnce()
  expect(traffic.reserved).toBeNull()
})

test('it can be called off, or another one called instead, until it is in view', () => {
  const { calls, run, fleet, there } = village(862, 790)
  calls.order('estate')
  run(5)
  expect(calls.order('tractor')).toBe(true)
  expect(calls.current!.order.id).toBe('tractor')
  expect(calls.cancel()).toBe(true)
  expect(calls.current).toBeNull()
  calls.order('small')
  run(90, () => !!calls.current?.vehicle && !calls.current.open)
  expect(calls.current!.phase).toBe('comes')
  expect(calls.cancel()).toBe(false)
  expect(calls.order('estate')).toBe(false)
  run(60, there)
  expect(there()).toBe(true)
  expect(fleet.idle(['tiny'])).toContain(calls.current!.vehicle)
})

test('it comes to where the player has gone meanwhile', () => {
  const { calls, run, man, fleet, there, far } = village(862, 790)
  calls.order('estate')
  run(5)
  Object.assign(man, landing(fleet, { x: 190 * M, y: 860 * M }))
  run(90, there)
  expect(far(calls.current!.vehicle!)).toBeLessThan(40)
})

test('the helicopter lands beside the player and not on a street', () => {
  const { get, far, fleet, alight } = village(1100, 780),
    v = get('air', 75)
  expect(v.high).toBe(0)
  expect(far(v)).toBeGreaterThan(8)
  expect(far(v)).toBeLessThan(65)
  expect(fleet.road(v.x, v.y)).toBe(false)
  expect(fleet.hired.has(v)).toBe(false)
  expect(alight).toHaveBeenCalledTimes(1)
})

test('without a meadow nobody sends the helicopter', () => {
  const { calls, fleet, say } = village(862, 790)
  vi.spyOn(fleet, 'sorted').mockReturnValue({ blocked: () => true })
  expect(calls.order('air')).toBe(false)
  expect(calls.current).toBeNull()
  expect(say).toHaveBeenCalledWith(expect.stringContaining('Landen'))
})

test('the tow truck brings the last car, puts it down and drives on', () => {
  const { fleet, man, run, calls, there, far, arrived } = village(862, 790),
    car = fleet.vehicles.find((v) => v.kind === 'car' && v.x > 0)!
  Object.assign(man, { x: car.x, y: car.y })
  fleet.enter(car)
  run(0.1)
  fleet.abandon()
  Object.assign(man, landing(fleet, { x: 190 * M, y: 860 * M }))
  run(0.1)
  expect(calls.offers().find((o) => o.order.id === 'tow')!.brings).toBe(true)
  calls.order('tow')
  run(100, () => calls.current?.phase === 'comes')
  const truck = calls.current!.vehicle!
  expect(truck.load?.car).toBe(car)
  run(100, there)
  expect(calls.current!.vehicle).toBe(car)
  expect(far(car)).toBeLessThan(35)
  expect(truck.load).toBeUndefined()
  expect(arrived.mock.calls[0][0]).toEqual(
    expect.stringMatching(/^Dein Auto ist da/),
  )
  const { x, y } = truck
  // Out of its way, behind the car.
  Object.assign(man, {
    x: car.x - Math.cos(car.angle) * 6 * M,
    y: car.y - Math.sin(car.angle) * 6 * M,
  })
  run(8)
  expect(Math.hypot(truck.x - x, truck.y - y)).toBeGreaterThan(5 * M)
  expect(fits(fleet, car.x, car.y)).toBe(false)
})

test('a tow truck without a car is for the player, and what is called off goes back', () => {
  const { get, fleet, calls, run, man } = village(543, 700),
    truck = get('tow', 100)
  expect(truck.kind).toBe('tow')
  expect(calls.current!.name).toBe('Abschlepper')
  const car = fleet.vehicles.find((v) => v.kind === 'car' && v.x > 0)!,
    { x, y } = car,
    here = { x: man.x, y: man.y }
  Object.assign(man, { x, y })
  fleet.enter(car)
  run(0.1)
  fleet.abandon()
  Object.assign(man, here)
  calls.order('tow')
  run(100, () => calls.current?.phase === 'comes')
  expect(calls.cancel()).toBe(true)
  expect([car.x, car.y]).toEqual([x, y])
})

test('what others have cannot be called', () => {
  const { fleet, calls } = village(862, 790),
    kinds: KindName[] = ['rescueHelicopter', 'policeHelicopter']
  for (const v of fleet.idle(kinds)) fleet.hired.set(v, { key: '', tones: {} })
  const offer = calls.offers().find(({ order }) => order.id === 'air')!
  expect(offer).toMatchObject({ free: false, near: null })
  expect(calls.order('air')).toBe(false)
  expect(fleet.vehicles.some(({ x }) => x <= AWAY)).toBe(true)
})
