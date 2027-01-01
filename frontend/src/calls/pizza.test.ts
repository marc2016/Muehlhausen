import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { beforeEach, expect, test, vi } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { corners } from '../map/passers'
import { grey, png } from '../map/png'
import type { TextureStore } from '../map/textures'
import { Fleet } from '../vehicles/fleet'
import { Traffic } from '../vehicles/traffic'
import { PizzaCall } from './pizza'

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

/** The real village with the player at a place. */
function village(x: number, y: number) {
  const fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    traffic = new Traffic(map, fleet, net, vi.fn(), () => 0.4),
    man = { x: x * M, y: y * M },
    pay = vi.fn(() => true),
    say = vi.fn()
  let time = 0
  const call = new PizzaCall({
      fleet,
      traffic,
      door: map.pizzeria!,
      pay,
      say,
      now: () => time,
      clock: () => time,
      random: () => 0.4,
    }),
    view = () => ({ x: man.x - 130, y: man.y - 220, w: 260, h: 440 }),
    run = (seconds: number, until: () => boolean = () => false) => {
      for (let t = 0; t < seconds && !until(); t += 1 / 30) {
        time += 1 / 30
        vi.advanceTimersByTime(1000 / 30)
        fleet.tick(1 / 30)
        traffic.update(1 / 30, man, [], view(), 0)
        call.update(man, view())
      }
    }
  run(0.1)
  return { fleet, traffic, call, man, pay, say, run }
}

beforeEach(() => {
  // Traffic lights go by the clock.
  vi.useFakeTimers({ now: 0, toFake: ['Date', 'performance'] })
  return () => vi.useRealTimers()
})

test('the scooter of the pizzeria has room where it stands', () => {
  const { fleet, man } = village(868, 795),
    [scooter] = fleet.idle(['scooter'])
  expect(scooter).toBeDefined()
  expect(
    Math.hypot(scooter.x - map.pizzeria!.x, scooter.y - map.pizzeria!.y) / M,
  ).toBeLessThan(12)
  expect(man.x).toBeGreaterThan(0)
})

test.each([
  [868, 795],
  [640, 575],
  [1113, 1160],
])('a pizza comes to %f, %f and is paid for there', (x, y) => {
  const { call, run, man, pay, fleet } = village(x, y)
  expect(call.take('margherita')).toBe(true)
  expect(call.take('margherita')).toBe(false)
  expect(call.current).toMatchObject({ phase: 'bakes', open: true })
  run(220, () => !call.current || call.current.phase === 'waits')
  // It may have been handed over right away.
  const scooter = call.current?.vehicle
  if (scooter) {
    expect(pay).not.toHaveBeenCalled()
    Object.assign(man, { x: scooter.x + 3 * M, y: scooter.y })
    run(0.2)
  }
  expect(pay).toHaveBeenCalledExactlyOnceWith('margherita')
  expect(call.current).toBeNull()
  // The player goes away, and the scooter gets back to the pizzeria.
  Object.assign(man, { x: 1900 * M, y: 1900 * M })
  run(5)
  expect(fleet.hired.size).toBe(0)
  expect(fleet.idle(['scooter'])).toHaveLength(1)
})

test('whoever calls it off or stays away pays nothing', () => {
  const { call, run, man, pay, say, fleet } = village(868, 795)
  call.take('salamiPizza')
  run(5)
  expect(call.cancel()).toBe(true)
  run(1)
  expect(fleet.hired.size).toBe(0)
  call.take('salamiPizza')
  run(100, () => !!call.current?.vehicle)
  Object.assign(man, { x: man.x + 60 * M })
  run(240, () => !call.current)
  expect(call.current).toBeNull()
  expect(pay).not.toHaveBeenCalled()
  expect(say).toHaveBeenLastCalledWith(expect.stringContaining('zahlst nichts'))
})

test('near the pizzeria one fetches the pizza there', () => {
  const door = map.pizzeria!,
    { call } = village(door.x / M, door.y / M + 3)
  expect(call.offer()).toMatchObject({ free: false, here: true })
  expect(call.take('margherita')).toBe(false)
})
