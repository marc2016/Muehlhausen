import { readFileSync } from 'node:fs'
import { beforeAll, expect, test } from 'vitest'

import { binsOf } from './bins'
import { FAIR } from './greetings'
import { EARLY, Garbage, HAND, LATE, tipping, type Truck } from './garbage'
import { GameMap, M, type World } from './map'
import { png } from './png'
import { Round } from './rounds'
import { UNNA } from './villages'

let map: GameMap, garbage: Garbage
beforeAll(() => {
  const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World
  map = new GameMap(world, {
    land: new Uint8ClampedArray(0),
    edges: png('public/map/edges.png'),
    walks: png('public/map/walks.png').filter((_, i) => i % 4 === 0),
    heights: new Uint8ClampedArray(0),
  })
  garbage = new Garbage(
    map,
    new Round(map, (long) => long / 60),
    [],
    undefined,
    () => 0.5,
  )
})

const around = {
    taken: () => false,
    closed: () => false,
    players: [],
    walkers: [],
  },
  at = ({ x, y }: { x: number; y: number }) => ({
    x: x - 300,
    y: y - 300,
    w: 600,
    h: 600,
  })
/** When a truck comes to the bin with this number, some rounds after the beginning. */
const comes = (truck: Truck, i: number) => {
  const { period, legs } = truck.table
  return (
    5 * period + legs[i].hands - (period * garbage.trucks.indexOf(truck)) / 4
  )
}

test('nearly every house of the villages has a bin, and most are emptied', () => {
  const houses = map.world.buildings.filter(
    (b) => b.form === 'haus' && !b.wing && b.x >= UNNA,
  )
  expect(garbage.bins.length).toBeGreaterThan(houses.length * 0.98)
  expect(garbage.collected.length).toBeGreaterThan(houses.length * 0.9)
  expect(new Set(garbage.bins.map(({ house }) => house)).size).toBe(
    garbage.bins.length,
  )
})

test('a bin of its own stands free and not in front of a door', () => {
  for (const { home, group, door } of binsOf(map)) {
    if (group) continue
    expect(map.blocked(home.x, home.y), `${home.x / M},${home.y / M}`).toBe(
      false,
    )
    expect(map.edge(1, home.x, home.y)).toBeGreaterThan(0)
    if (door && home.y > door.y - 4)
      expect(Math.abs(home.x - door.x)).toBeGreaterThan(12)
  }
})

test('bins are put out beside the street, apart from each other', () => {
  const { collected } = garbage
  for (const { kerb } of collected) {
    expect(map.edge(1, kerb.x, kerb.y)).toBeGreaterThan(0)
    expect(map.blocked(kerb.x, kerb.y)).toBe(false)
  }
  for (const a of collected)
    for (const b of collected)
      if (a !== b)
        expect(
          Math.hypot(a.kerb.x - b.kerb.x, a.kerb.y - b.kerb.y),
        ).toBeGreaterThanOrEqual(12)
})

test('each bin is emptied about once an hour', () => {
  const pause = garbage.trucks[0].table.period / garbage.trucks.length
  expect(pause).toBeGreaterThan(40 * 60)
  expect(pause).toBeLessThan(80 * 60)
})

test('a bin is at the street before the truck comes and at the house later', () => {
  const [truck] = garbage.trucks
  for (const i of [3, 200, 700]) {
    const bin = garbage.collected[i],
      time = comes(truck, i),
      wanted = (seconds: number) => garbage.wanted(bin, time + seconds, 12)
    expect(wanted(-EARLY[1] - 5)).toBe(false)
    expect(wanted(-EARLY[0] + 5)).toBe(true)
    expect(wanted(0)).toBe(true)
    expect(wanted(HAND + 10)).toBe(true)
    expect(wanted(LATE[1] + 5)).toBe(false)
    expect(garbage.wanted(bin, time, 3)).toBe(false)
  }
})

test('the loader takes the bin to the lift, where it is turned over, and back', () => {
  expect(tipping(0)).toEqual({ part: 0, step: -1 })
  expect(tipping(HAND / 2)).toEqual({ part: 1, step: 3 })
  expect(tipping(HAND).part).toBeCloseTo(0)
  const truck = garbage.trucks[1],
    i = 40,
    { kerb } = garbage.collected[i],
    time = comes(truck, i)
  const show = (seconds: number) => {
    truck.update(2, time + seconds - 0.05, true, at(kerb), around)
    truck.update(0.05, time + seconds, true, at(kerb), around)
    return truck.at
  }
  expect(show(0.2)!.step).toBe(-1)
  expect(show(HAND / 2)!.step).toBe(3)
  expect(truck.courier.gone).toBe(false)
  expect(show(HAND + 30)?.bin).not.toBe(garbage.collected[i])
  truck.update(2, time, false, { x: -1e5, y: -1e5, w: 1, h: 1 }, around)
})

/** Runs the residents for so long with the view on a bin. */
function live(from: number, seconds: number, view: ReturnType<typeof at>) {
  const people = new Set<object>()
  for (let t = 0; t < seconds; t += 0.25) {
    garbage.update(from + t, 12, view)
    for (const who of garbage.people) {
      people.add(who)
      who.update(0.25, { x: 0, y: 0, side: 0, step: 0 })
    }
  }
  return people.size
}

test('residents put the bins out and take them in again', () => {
  const [truck] = garbage.trucks,
    i = garbage.collected.findIndex(
      ({ group, door, hidden, yellow, kerb, home }) =>
        group &&
        door &&
        !hidden &&
        !yellow &&
        Math.hypot(kerb.x - home.x, kerb.y - home.y) < 200,
    ),
    bin = garbage.collected[i],
    time = comes(truck, i),
    view = at(bin.kerb),
    shown = () =>
      garbage.view(view).find(({ id }) => id === bin) as
        { x: number; y: number } | undefined
  garbage.update(time - 1000, 12, view)
  expect(shown()).toBeUndefined()
  expect(map.binsOut.has(bin.group!)).toBe(false)
  expect(live(time - 900, 700, view)).toBeGreaterThan(0)
  expect(map.binsOut.has(bin.group!)).toBe(true)
  const { x, y } = shown()!
  expect(Math.hypot(x + 5 - bin.kerb.x, y + 17 - bin.kerb.y)).toBeLessThan(4)
  expect(live(time + 60, 600, view)).toBeGreaterThan(0)
  expect(shown()).toBeUndefined()
  expect(map.binsOut.has(bin.group!)).toBe(false)
})

test('the bins may also find their places later', () => {
  const round = new Round(map, (long) => long / 60),
    later = new Garbage(map, round, [], undefined, () => 0.5, FAIR, true)
  expect([later.bins, later.collected, later.trucks]).toEqual([[], [], []])
  let steps = 0
  for (const _ of later.settling) steps++
  expect(steps).toBeGreaterThan(100)
  expect(later.collected).toEqual(garbage.collected)
  expect(later.trucks.length).toBe(garbage.trucks.length)
})
