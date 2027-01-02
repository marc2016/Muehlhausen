import { readFileSync } from 'node:fs'

import type { Scene } from 'phaser'
import { expect, test } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { grey, png } from '../map/png'
import type { TextureStore } from '../map/textures'
import { place } from './drive'
import { Fleet } from './fleet'
import { type KindName, KINDS } from './kinds'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  picture = (name: string) => png(`public/map/${name}.png`),
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: picture('edges'),
    walks: grey('public/map/walks.png'),
    heights: picture('height'),
  })

test('everything that has a place of its own finds room on the real map', () => {
  const { vehicles, buses } = new Fleet(
      {} as Scene,
      {} as TextureStore,
      map,
      world,
    ),
    // The buses of the line are somewhere else every time.
    count = (kind: KindName) =>
      vehicles.filter((v) => v.kind === kind && !buses.includes(v)).length,
    // What stands in the way is left out without a word.
    twice: KindName[] = [
      ...(['tow', 'fire', 'lorry', 'dumper', 'unit'] as const),
      'landau',
      'giant',
      'telehandler',
      'baler',
      'taxi',
      'taxiVan',
      ...(['police', 'policeVan', 'doctor'] as const),
    ],
    once: KindName[] = [
      ...(['policeHelicopter', 'rescueHelicopter'] as const),
      ...(['chopper', 'beet', 'plough'] as const),
      ...(['harrow', 'drill', 'sprayer', 'slurry', 'spreader'] as const),
      ...(['alcove', 'sleek', 'liner'] as const),
      ...(['mower', 'rake', 'wagon'] as const),
      ...(['prairie', 'gig'] as const),
      ...(['horseBox', 'horseCart', 'horseVan'] as const),
      ...(['curtain', 'container', 'tank', 'timber'] as const),
      ...(['boxTrailer', 'flatTrailer', 'rampTrailer'] as const),
    ]
  for (const kind of twice) expect(count(kind), kind).toBe(2)
  for (const kind of once) expect(count(kind), kind).toBe(1)
  expect(count('cleaner')).toBe(3)
  expect(count('smallSweeper')).toBe(2)
  // Two of them are at the bus station in Unna.
  expect(count('bus')).toBe(4)
  // One is near the start and one at the lake.
  for (const kind of ['smallBoatTrailer', 'largeBoatTrailer'] as const)
    expect(count(kind), kind).toBe(2)
  // One in the village and two at their station in Unna.
  expect(count('ambulance')).toBe(3)
  expect(count('forklift')).toBe(7)
  expect(count('heavyForklift')).toBe(4)
  expect(count('palletJack')).toBe(3)
  for (const kind of ['swan', 'rowboat', 'sailboat'] as const)
    expect(count(kind), kind).toBe(1)
  for (const kind of ['pedalo', 'dinghy'] as const)
    expect(count(kind), kind).toBe(2)
  expect(count('motorboat')).toBe(3)
  const { x, y } = world.car!
  expect(
    vehicles.some(
      (v) => v.kind === 'camper' && Math.hypot(v.x / M - x, v.y / M - y) < 40,
    ),
  ).toBe(true)
  expect(count('kart')).toBe(5)
  // Two more are on their round.
  expect(vehicles.filter((v) => v.kind === 'sweeper' && v.x > 0)).toHaveLength(
    1,
  )
  expect(count('combine')).toBe(4)
})

test('nothing stands under a parked vehicle and holds it there', () => {
  const { vehicles } = new Fleet({} as Scene, {} as TextureStore, map, world),
    held = vehicles.filter(({ size, x, y, angle, kind }) => {
      // The boats lie in the water.
      if (x < -9e5 || 'boat' in KINDS[kind]) return false
      for (let a = -size.length / 2 + 2; a < size.length / 2; a += 3)
        for (let b = -size.width / 2 + 2; b < size.width / 2; b += 3)
          if (map.blocked(...place({ x, y, angle, speed: 0 }, a, b)))
            return true
      return false
    })
  expect(held).toEqual([])
})

test('the semi-trailer that is hitched at first drives off', () => {
  const fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    unit = fleet.vehicles.find((v) => v.kind === 'unit' && v.tows)!,
    { x, y } = unit
  expect(unit.tows!.kind).toBe('curtain')
  fleet.enter(unit)
  for (let i = 0; i < 90; i++) fleet.drive(0, 0, 1 / 30, { gas: 1, turn: 0 })
  expect(Math.hypot(unit.x - x, unit.y - y)).toBeGreaterThan(15 * M)
})

test('no parked vehicle hides the vending machines', () => {
  const { vehicles } = new Fleet({} as Scene, {} as TextureStore, map, world),
    machines = world.things.filter(([kind]) => kind === 'vending_machine')
  expect(machines.length).toBeGreaterThan(1)
  for (const [, x, y] of machines)
    expect(
      vehicles.filter((v) => {
        const aside = Math.abs(v.x / M - x),
          below = v.y / M - y
        return aside < v.size.length / 2 / M + 1.1 && below > 0 && below < 6
      }),
    ).toEqual([])
})

test('a game that starts in winter has the same vehicles', () => {
  const kinds = () =>
      new Fleet({} as Scene, {} as TextureStore, map, world).vehicles.map(
        ({ kind }) => kind,
      ),
    summer = kinds()
  map.setSeason('winter', false)
  expect(kinds()).toEqual(summer)
  // Also while the Christmas tree stands in the village.
  map.setSeason('winter', true)
  expect(kinds()).toEqual(summer)
})
