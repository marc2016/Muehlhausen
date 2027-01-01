import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import type { World } from '../map/map'
import { type GameMap, M } from '../map/map'
import type { TextureStore } from '../map/textures'
import { Fleet } from './fleet'
import { type KindName, KINDS } from './kinds'
import { boxLorry, dumper, unit, unitCab, unitFrame } from './lorry'
import type { Vehicle } from './parked'

const map = {
    furnished: () => false,
    blocked: () => false,
    edge: () => 0,
    ice: () => false,
    openWater: () => false,
    world: { width: 1000, height: 1000 },
  } as unknown as GameMap,
  world = {
    things: [['earth_heap', 20, 20]],
    buildings: [],
  } as unknown as World

const yard = () => new Fleet({} as Scene, {} as TextureStore, map, world)
function put(
  fleet: Fleet,
  kind: KindName,
  x: number,
  y: number,
  angle = 0,
): Vehicle {
  const v = fleet.vehicles.find((one) => one.kind === kind)!
  return Object.assign(v, { x, y, angle, speed: 0, size: KINDS[kind].size })
}
const run = (fleet: Fleet, seconds: number, x = 0, y = 0) => {
  for (let t = 0; t < seconds; t += 0.05) {
    fleet.tick(0.05)
    if (fleet.driven) fleet.drive(x, y, 0.05)
  }
}

test('a tractor unit backs under a trailer, pulls it and leaves it', () => {
  const fleet = yard(),
    truck = put(fleet, 'unit', 4000, 4000),
    trailer = put(fleet, 'container', 3850, 4000)
  truck.tows = undefined
  fleet.enter(truck)
  for (let i = 0; i < 400 && fleet.coupling !== 'hitch'; i++)
    run(fleet, 0.05, -1)
  expect(fleet.coupling).toBe('hitch')
  // It goes on until the plate is under the pin.
  run(fleet, 2, -1)
  expect(truck.x - 11 - (trailer.x + 40)).toBeLessThan(10)
  // Not further: the cabin does not get into the trailer.
  expect(truck.x + 7).toBeGreaterThan(trailer.x + 50)
  run(fleet, 1)
  fleet.couple()
  expect(truck.tows).toBe(trailer)
  run(fleet, 4, 1)
  expect(truck.x).toBeGreaterThan(4100)
  expect(trailer.x + 40).toBeCloseTo(truck.x - 11, 3)
  run(fleet, 3)
  expect(fleet.coupling).toBe('unhitch')
  fleet.couple()
  const { x } = trailer
  run(fleet, 3, 1)
  expect(trailer.x).toBe(x)
  expect(truck.x - x).toBeGreaterThan(150)
})

test('the trailer does not fold up however long the curve is', () => {
  const fleet = yard(),
    truck = put(fleet, 'unit', 4000, 4000),
    trailer = put(fleet, 'curtain', 3949, 4000)
  truck.tows = trailer
  fleet.enter(truck)
  for (let i = 0; i < 400; i++) {
    fleet.drive(0, 0, 0.05, { gas: 1, turn: 1 })
    const bend = Math.abs(
      Math.atan2(
        Math.sin(truck.angle - trailer.angle),
        Math.cos(truck.angle - trailer.angle),
      ),
    )
    expect(bend).toBeLessThan(1.15)
  }
})

test('only tractor units pull semi-trailers, and nothing else', () => {
  for (const [puller, pulled] of [
    ['tractor', 'tank'],
    ['unit', 'tipper'],
  ] as const) {
    const fleet = yard(),
      v = put(fleet, puller, 4000, 4000),
      t = {
        ...put(fleet, 'tank', 0, 0),
        kind: pulled,
        size: KINDS[pulled].size,
      }
    fleet.vehicles.push(t as Vehicle)
    v.tows = undefined
    t.x = v.x + v.size.hitch! - t.size.eye!
    t.y = v.y
    fleet.enter(v)
    expect(fleet.coupling, puller).toBeNull()
  }
})

test('a tipper pours its soil out and is filled at a heap', () => {
  const fleet = yard(),
    v = put(fleet, 'dumper', 4000, 4000)
  fleet.enter(v)
  expect(fleet.lever).toBe('tip')
  expect(fleet.pullLever()).toBe(true)
  run(fleet, 6)
  expect([v.raised, v.soil]).toEqual([1, 0])
  // With its body up it creeps.
  run(fleet, 3, 1)
  expect(v.speed).toBeLessThan(30)
  expect(fleet.lever).toBe('settle')
  fleet.pullLever()
  run(fleet, 5)
  expect([v.raised, v.soil]).toEqual([0, 0])
  Object.assign(v, { x: 20 * M, y: 20 * M + 30, speed: 0 })
  run(fleet, 5)
  expect(v.soil).toBe(1)
})

test('others see the body go up', () => {
  const fleet = yard(),
    v = put(fleet, 'dumper', 4000, 4000)
  fleet.enter(v)
  fleet.pullLever()
  expect(fleet.ride?.work).toBe(true)
})

test('the parts of a tractor unit make up the whole', () => {
  const whole = unit(true)
  for (let x = -26; x < 26; x += 1.5)
    for (let y = -12; y < 12; y += 1.5)
      for (let z = 0.5; z < 34; z += 1.5)
        expect(whole.at(x, y, z)).toBe(
          unitCab(true).at(x, y, z) ?? unitFrame.at(x, y, z),
        )
})

test('the driver is seen behind the windscreen', () => {
  for (const look of [boxLorry, dumper, unit]) {
    const seen = (driven: boolean) => {
      const { length, at } = look(driven)
      for (let x = 0; x < length / 2; x += 0.5)
        if (at(x, -4, 20) === 'skin') return true
      return false
    }
    expect([seen(true), seen(false)]).toEqual([true, false])
  }
})
