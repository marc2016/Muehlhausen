import { beforeEach, expect, test, vi } from 'vitest'

import type { Bale } from '../farm/fields'
import { Harvest } from '../farm/harvest'
import type { GameMap } from '../map/map'
import { Marks } from '../marks/marks'
import type { FreightNews } from '../online/connection'
import { Cargo, type Depot } from './cargo'
import type { Fleet } from './fleet'
import { type KindName, KINDS } from './kinds'
import type { Vehicle } from './parked'
import {
  cargoOf,
  cargoSort,
  isContainer,
  measure,
  TURNS,
  turnOf,
  WARES,
} from './wares'

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
})

const M = 8
const vehicle = (kind: KindName, x: number, y: number): Vehicle => ({
  kind,
  size: KINDS[kind].size,
  x,
  y,
  angle: 0,
  speed: 0,
  colour: 0,
})

/** A yard with some things and one vehicle, which the player drives to the east. */
function yard(things: [string, number, number][], kind: KindName = 'forklift') {
  const driven = vehicle(kind, 0, 0),
    map = {
      world: { things },
      street: false,
      edge: () => (map.street ? -5 : 5),
      water: () => 9,
      onRails: () => false,
      blocked: (x: number, y: number): boolean => map.cargo(x, y),
      cargo: (_x: number, _y: number): boolean => false,
    },
    fleet = {
      driven: driven as Vehicle | null,
      ridden: driven as Vehicle | null,
      vehicles: [driven],
      moved: (v: Vehicle) => v === driven,
      blocked: (x: number, y: number) => map.blocked(x, y),
    },
    marks = new Marks(),
    bales: Bale[] = [],
    harvest = new Harvest({
      fields: { bales },
      fleet: fleet as unknown as Fleet,
      send: () => true,
      earn: () => 0,
      say: () => {},
      sound: () => {},
      lead: () => {},
    }),
    said: string[] = [],
    cargo = new Cargo({
      map: map as unknown as GameMap,
      fleet: fleet as unknown as Fleet,
      marks,
      say: (text) => said.push(text),
      sound: () => {},
      season: () => 'sommer',
      net: [{ x: 0, y: 0, next: [{ x: 1000, y: 0 }] }],
      bales,
      harvest,
    } satisfies Depot),
    others = new Map<number, { freight?: FreightNews }>(),
    wait = (seconds = 3, now = Date.now()) => {
      for (let t = 0; t < seconds; t += 0.05)
        cargo.update(0.05, driven, others, now)
    },
    /** Drives to where the fork is below a place. */
    reach = (x: number, y: number) => {
      const { at } = (KINDS[kind] as { fork: { at: number } }).fork
      Object.assign(driven, { x: x - at, y })
      wait()
    },
    press = (label: string) => {
      const deed = cargo.deeds().find((one) => one.label === label)
      expect(
        cargo.deeds().map((one) => one.label),
        label,
      ).toContain(label)
      deed!.run()
      wait(0.1)
    }
  wait(0.1)
  return {
    ...{ cargo, driven, fleet, map, marks, others, press, reach, said, wait },
    ...{ bales, harvest },
  }
}

test('one number says what a piece is, how it is turned and how high it stands', () => {
  const seen = new Set<number>()
  for (let ware = 0; ware < WARES.length; ware++)
    for (let turn = 0; turn < TURNS; turn++)
      for (let level = 0; level < 3; level++) {
        const sort = cargoSort({ ware, turn, level })
        seen.add(sort)
        expect(cargoOf(sort)).toEqual({ ware, turn, level })
      }
  // As in Marks.java
  expect(seen.size).toBe(WARES.length * TURNS * 3)
  expect(Math.max(...seen)).toBeLessThan(480)
  expect(cargoSort({ ware: 9, turn: 7, level: 2 })).toBe(239)
  expect(cargoSort({ ware: 0, turn: 0, level: 1 })).toBe(80)
  expect(cargoOf(240)).toEqual({ ware: 10, turn: 0, level: 0 })
  expect(cargoOf(249)).toBeNull()
  expect(cargoOf(480)).toBeNull()
  expect(turnOf(Math.PI)).toBe(0)
  expect(turnOf(-Math.PI / 2)).toBe(4)
})

test('a forklift lifts a pallet, carries it away and sets it down', () => {
  const { cargo, driven, press, reach, map } = yard([['crates_blue', 50, 50]]),
    [first] = cargo.all.filter(({ top, rank }) => top && !rank),
    count = cargo.all.length
  expect(map.cargo(first.x, first.y)).toBe(true)
  expect(cargo.deeds()).toEqual([])
  reach(first.x, first.y)
  press('Anheben')
  expect(cargo.all).toHaveLength(count - 1)
  expect(map.cargo(first.x, first.y)).toBe(false)
  expect(driven.piles?.[0]).toBe(first.ware + 1)
  expect(cargo.news).toEqual([{ trailer: 0, piles: driven.piles }])
  reach(1000, 1000)
  press('Abstellen')
  expect(cargo.all).toHaveLength(count)
  expect(cargo.all.at(-1)).toMatchObject({ x: 1000, y: 1000, ware: first.ware })
  reach(3000, 3000)
  expect(cargo.news).toEqual([])
})

test('pallets are stacked three high and no higher', () => {
  const { cargo, press, reach } = yard([
      ['crates_blue', 50, 50],
      ['crates_green', 90, 50],
      ['mesh_boxes', 130, 50],
    ]),
    take = () => {
      const { x, y } = cargo.all.find(({ x, top }) => top && x !== 1000)!
      reach(x, y)
      press('Anheben')
      reach(1000, 1000)
    }
  take()
  press('Abstellen')
  for (const level of [1, 2]) {
    take()
    press('Stapeln')
    expect(cargo.all.filter(({ x }) => x === 1000)).toHaveLength(level + 1)
  }
  take()
  expect(cargo.deeds()).toEqual([])
  const stack = cargo.all.filter(({ x }) => x === 1000)
  expect(stack.map(({ rank }) => rank)).toEqual([0, 1, 2])
  expect(stack.map(({ top }) => top)).toEqual([false, false, true])
})

test('the topmost one is lifted first, and only once the fork is up there', () => {
  const { cargo, marks, press, reach, wait, driven } = yard([])
  for (const level of [0, 1])
    marks.add('cargo', 1000, 1000, cargoSort({ ware: 0, turn: 0, level }))
  reach(3000, 3000)
  Object.assign(driven, { x: 980, y: 1000 })
  wait(0.1)
  expect(cargo.deeds()).toEqual([])
  wait()
  press('Anheben')
  expect(cargo.all).toMatchObject([{ level: 0, top: true }])
})

test('only the heavy one takes containers, and only from the long side', () => {
  const small = yard([['container_red', 50, 50]]),
    [one] = small.cargo.all
  expect(isContainer(one.ware)).toBe(true)
  small.reach(one.x, one.y)
  expect(small.cargo.deeds()).toEqual([])
  const { cargo, driven, press, reach, said, wait } = yard(
    [['container_red', 50, 50]],
    'heavyForklift',
  )
  // It lies from west to east, and the fork comes from the west.
  reach(one.x, one.y)
  press('Anheben')
  expect(said).toHaveLength(1)
  expect(cargo.all).toHaveLength(2)
  Object.assign(driven, { x: one.x, y: one.y + 32, angle: -Math.PI / 2 })
  wait()
  press('Anheben')
  expect(cargo.all).toHaveLength(1)
})

test('a pallet jack takes what stands on the ground and stacks nothing', () => {
  const { cargo, marks, press, reach } = yard([], 'palletJack')
  marks.add('cargo', 1000, 1000, cargoSort({ ware: 0, turn: 0, level: 0 }))
  marks.add('cargo', 2000, 1000, cargoSort({ ware: 0, turn: 0, level: 0 }))
  marks.add('cargo', 2000, 1000, cargoSort({ ware: 0, turn: 0, level: 1 }))
  reach(2000, 1000)
  expect(cargo.deeds()).toEqual([])
  reach(1000, 1000)
  press('Anheben')
  reach(2000, 1000)
  expect(cargo.deeds()).toEqual([])
})

test('nothing is set down on streets or on other things', () => {
  const { cargo, marks, press, reach, said, map } = yard([])
  marks.add('cargo', 1000, 2000, cargoSort({ ware: 0, turn: 0, level: 0 }))
  reach(1000, 2000)
  press('Anheben')
  map.street = true
  reach(500, 10)
  press('Abstellen')
  // The same pavement away from the middle of a street is a yard.
  expect(said).toHaveLength(1)
  reach(500, 500)
  press('Abstellen')
  expect(cargo.all).toMatchObject([{ x: 500, y: 500 }])
  reach(500, 500)
  press('Anheben')
  marks.add('cargo', 1000, 1000, cargoSort({ ware: 5, turn: 0, level: 0 }))
  reach(1000, 1010)
  press('Abstellen')
  expect(said).toHaveLength(2)
})

test('after a day everything is back at its first place', () => {
  vi.useFakeTimers()
  const { cargo, press, reach, wait, marks } = yard([['crates_blue', 50, 50]]),
    before = cargo.all.length,
    { x, y } = cargo.all.find(({ top }) => top)!
  reach(x, y)
  press('Anheben')
  reach(1000, 1000)
  press('Abstellen')
  expect(marks.all().map(({ kind }) => kind)).toEqual(['lifted', 'cargo'])
  vi.setSystemTime(Date.now() + 25 * 3600_000)
  wait(0.1)
  expect(cargo.all).toHaveLength(before)
  expect(cargo.all.every(({ first }) => first)).toBe(true)
  vi.useRealTimers()
})

test('others see what a fork carries, and cannot take it from them', () => {
  const { cargo, driven, fleet, others, wait } = yard([])
  fleet.driven = fleet.ridden = null
  wait(1)
  others.set(7, { freight: { loads: [{ trailer: 0, piles: [3, 1] }] } })
  wait(0.1)
  expect(driven.piles).toEqual([3, 1])
  fleet.driven = fleet.ridden = driven
  wait(0.1)
  expect(cargo.deeds()).toEqual([])
  expect(cargo.news).toEqual([])
})

test('nobody gets stuck in what is set down around them', () => {
  const { marks, map, fleet, driven, wait } = yard([])
  fleet.driven = fleet.ridden = null
  Object.assign(driven, { x: 1000, y: 1000 })
  wait(0.1)
  marks.add('cargo', 1000, 1000, cargoSort({ ware: 0, turn: 0, level: 0 }))
  wait(0.1)
  expect(map.cargo(1000, 1000)).toBe(false)
  driven.x += 5 * M
  wait(0.1)
  expect(map.cargo(1000, 1000)).toBe(true)
})

test('what is stacked sits as high as the fork goes', () => {
  for (const kind of ['forklift', 'heavyForklift'] as const) {
    const { rise, containers } = KINDS[kind].fork
    expect(rise * 3).toBeCloseTo(measure(containers ? 5 : 0).high)
  }
})

const bale = (ware: 'bale_straw' | 'bale_hay' | 'bale_wrapped') =>
  WARES.indexOf(ware)
const set = (marks: Marks, ware: number, x: number, y: number) =>
  marks.add('cargo', x, y, cargoSort({ ware, turn: 0, level: 0 }))

test('the telescopic loader lifts bales and pallets, a forklift only pallets', () => {
  for (const [kind, n] of [
    ['telehandler', 1],
    ['forklift', 0],
  ] as const) {
    const { cargo, marks, reach } = yard([], kind)
    set(marks, bale('bale_wrapped'), 1000, 1000)
    set(marks, 0, 2000, 1000)
    reach(1000, 1000)
    expect(cargo.deeds(), kind).toHaveLength(n)
    reach(2000, 1000)
    expect(cargo.deeds(), kind).toHaveLength(1)
  }
})

test('bales are taken from the field and stacked on each other, not on pallets', () => {
  const { bales, cargo, marks, press, reach } = yard([], 'telehandler')
  bales.push(
    { x: 1000, y: 1000, angle: 0, crop: 'straw' },
    { x: 2000, y: 1000, angle: 1, crop: 'grass' },
  )
  set(marks, 0, 3000, 1000)
  reach(1000, 1000)
  press('Anheben')
  expect(bales).toHaveLength(1)
  reach(3000, 1000)
  expect(cargo.deeds()).toEqual([])
  reach(2000, 1000)
  press('Stapeln')
  expect(bales).toEqual([])
  expect(cargo.all.filter(({ x }) => x === 2000)).toMatchObject([
    { ware: bale('bale_hay'), rank: 0 },
    { ware: bale('bale_straw'), rank: 1 },
  ])
})

test('bales go onto their trailer and off again', () => {
  const { cargo, fleet, harvest, marks, press, reach, said } = yard(
      [],
      'telehandler',
    ),
    trailer = vehicle('bales', 1000, 1000)
  fleet.vehicles.push(trailer)
  for (let i = 0; i < 4; i++) {
    set(marks, bale('bale_straw'), 2000 + i * 100, 1000)
    reach(2000 + i * 100, 1000)
    press('Anheben')
    reach(1000, 1000)
    if (i < 3) press('Aufladen')
  }
  expect(harvest.amount(trailer)).toBeCloseTo(1)
  // The fourth one has no room.
  press('Abstellen')
  expect(said).toHaveLength(1)
  reach(3000, 3000)
  press('Abstellen')
  reach(1000, 1000)
  press('Abladen')
  expect(harvest.amount(trailer)).toBeCloseTo(2 / 3)
  expect(cargo.news[0].piles[0]).toBe(bale('bale_straw') + 1)
})

test('pallets and bales go onto the large trailer, but not onto other things', () => {
  const { cargo, fleet, marks, press, reach } = yard([], 'telehandler'),
    trailer = vehicle('flatTrailer', 1000, 1000)
  fleet.vehicles.push(trailer)
  const wares = [0, bale('bale_wrapped'), 3]
  for (const [i, ware] of wares.entries()) {
    set(marks, ware, 2000 + i * 100, 1000)
    reach(2000 + i * 100, 1000)
    press('Anheben')
    reach(1000, 1000)
    press('Aufladen')
  }
  reach(4000, 4000)
  expect(trailer.pallets).toEqual(wares)
  expect(cargo.news).toEqual([
    { trailer: 1, piles: wares.map((ware) => 50 + ware) },
  ])
  reach(1000, 1000)
  press('Abladen')
  expect(trailer.pallets).toEqual(wares.slice(0, 2))
  trailer.pallets = []
  trailer.piles = [1]
  reach(1000, 1000)
  expect(cargo.deeds().map(({ label }) => label)).toEqual(['Abstellen'])
})

test('the arm goes up to its full height and down again', () => {
  const { cargo, driven, fleet, marks, reach, wait } = yard([], 'telehandler')
  expect(cargo.arm?.label).toBe('Arm heben')
  cargo.arm!.run()
  wait()
  expect(driven.piles).toEqual([0, 12])
  // Up there it does not reach what is on the ground.
  set(marks, 0, 1000, 1000)
  reach(1000, 1000)
  expect(cargo.deeds()).toEqual([])
  cargo.arm!.run()
  wait()
  expect(cargo.deeds()).toHaveLength(1)
  cargo.arm!.run()
  wait()
  // Nobody leaves it with its arm up.
  fleet.driven = null
  wait()
  expect(driven.piles?.[1] ?? 0).toBe(0)
  expect(yard([]).cargo.arm).toBeNull()
})

test('a bale that somebody else lifts is gone from the field here too', () => {
  const { bales, driven, fleet, others, wait } = yard([], 'telehandler')
  fleet.driven = fleet.ridden = null
  wait(1)
  const piles = [bale('bale_straw') + 1, 0]
  bales.push(
    { x: driven.x + 40, y: driven.y, angle: 0, crop: 'straw' },
    { x: driven.x + 400, y: driven.y, angle: 0, crop: 'straw' },
  )
  others.set(7, { freight: { loads: [{ trailer: 0, piles }] } })
  wait(0.2)
  expect(bales).toHaveLength(1)
})
