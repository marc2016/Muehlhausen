import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { nightOf } from './bedtime'
import { sleeps } from './households'
import { litAt, minuteOf } from './lights'
import { GameMap, M, type World } from './map'
import { Painter } from './painter'
import { dayOf } from './routine'

const world: World = JSON.parse(readFileSync('public/map/world.json', 'utf8')),
  at = (text: string) => +new Date(`${text}Z`),
  on = (i: number, time: string) => {
    const lit = litAt(world.buildings[i], i, at(time))
    return typeof lit === 'boolean' ? +lit : lit.filter(Boolean).length
  },
  find = (what: (b: World['buildings'][number]) => unknown) =>
    world.buildings.findIndex(what),
  homes = world.buildings.flatMap((b, i) =>
    b.form === 'haus' && !b.look && !b.shop && !b.pub && !b.pizzeria ? [i] : [],
  ),
  /** The share of all homes in which something is lit. */
  share = (time: string) =>
    homes.filter((i) => on(i, time) > 0).length / homes.length

test('the homes go dark one after another and light up again in the morning', () => {
  // A Thursday evening
  const evening = share('2027-01-14T18:00')
  expect(evening).toBeGreaterThan(0.7)
  const shares = ['21:00', '22:15', '22:45', '23:15', '23:59'].map((time) =>
    share(`2027-01-14T${time}`),
  )
  shares.reduce((before, now) => {
    expect(now).toBeLessThanOrEqual(before)
    return now
  }, evening)
  expect(shares[2]).toBeGreaterThan(0.2)
  expect(shares[2]).toBeLessThan(0.7)
  for (const time of ['00:30', '03:00', '05:00']) {
    expect(share(`2027-01-15T${time}`), time).toBeGreaterThan(0)
    expect(share(`2027-01-15T${time}`), time).toBeLessThan(0.1)
  }
  expect(share('2027-01-15T06:15')).toBeGreaterThan(0.2)
  expect(share('2027-01-15T07:55')).toBeGreaterThan(0.7)
  // On Saturday they sleep longer.
  expect(share('2027-01-16T06:15')).toBeLessThan(0.1)
  // At the turn of the year everybody is up.
  expect(share('2027-01-01T00:10')).toBeGreaterThan(0.7)
  expect(share('2027-01-01T04:30')).toBeLessThan(0.1)
})

test('whoever lives in a dark home sleeps, and the last light goes out at bedtime', () => {
  const date = at('2027-01-14T00:00') / 864e5
  for (const i of homes.slice(0, 300)) {
    const { bed, rise } = nightOf(i, date)
    for (const [hour, asleep] of [
      [bed - 0.05, false],
      [bed + 0.05, true],
      [rise - 0.05, true],
      [rise + 0.05, false],
    ] as const) {
      const time = date * 864e5 + hour * 36e5
      expect(sleeps(false, dayOf(new Date(time)), i)).toBe(asleep)
      const lit = litAt(world.buildings[i], i, time) as boolean[]
      if (!asleep && on(i, '2027-01-14T18:00'))
        expect(lit.some(Boolean), `${i} ${hour}`).toBe(true)
      if (asleep) expect(lit.filter(Boolean).length).toBeLessThanOrEqual(1)
    }
  }
})

test('other buildings are lit while somebody is there', () => {
  const kita = find((b) => b.look === 'kita'),
    parish = find((b) => b.look === 'parish'),
    shop = find((b) => b.shop === 1),
    pub = find((b) => b.pub === 1),
    station = find((b) => b.look === 'station'),
    front = (time: string) =>
      (litAt(world.buildings[shop], shop, at(time)) as boolean[])[0]
  expect(on(kita, '2027-01-14T07:30')).toBe(1)
  expect(on(kita, '2027-01-14T18:00')).toBe(0)
  expect(on(kita, '2027-01-16T10:00')).toBe(0)
  expect(on(parish, '2027-01-14T20:00')).toBe(1)
  expect(on(parish, '2027-01-14T23:00')).toBe(0)
  expect(front('2027-01-14T19:30')).toBe(true)
  expect(front('2027-01-14T20:30')).toBe(false)
  expect(front('2027-01-17T17:00')).toBe(false)
  expect(on(pub, '2027-01-14T21:00')).toBeGreaterThan(1)
  expect(on(pub, '2027-01-14T04:00')).toBe(1)
  expect(on(station, '2027-01-14T03:00')).toBe(1)
  const halls = world.buildings.flatMap((b, i) =>
      b.look === 'hall' ? [i] : [],
    ),
    working = (time: string) => halls.filter((i) => on(i, time)).length
  expect(working('2027-01-14T17:00')).toBe(halls.length)
  expect(working('2027-01-15T02:00')).toBeLessThan(halls.length / 3)
})

test('only the buildings whose lights change are drawn again', () => {
  const none = new Uint8ClampedArray(0),
    map = new GameMap(
      world,
      { land: none, edges: none, walks: none, heights: none },
      'winter',
    ),
    time = at('2027-01-14T22:30'),
    i = homes.find(
      (n) => on(n, '2027-01-14T22:30') !== on(n, '2027-01-14T23:30'),
    )!,
    picture = (n: number) => map.building(world.buildings[n], n).c,
    glows = () =>
      map
        .lamps(map.left * M, 0, map.W * M, map.H * M, true)
        .filter(({ size }) => size === 24).length
  expect(map.setNight(true, true, time)).toEqual([])
  const still = homes.find(
      (n) =>
        JSON.stringify(litAt(world.buildings[n], n, time)) ===
        JSON.stringify(litAt(world.buildings[n], n, time + 36e5)),
    )!,
    before = [picture(i), picture(still)],
    shone = glows(),
    changed = map.setNight(true, true, time + 36e5)
  expect(changed).toContain(i)
  expect(changed).not.toContain(still)
  expect(picture(i)).not.toBe(before[0])
  expect(picture(still)).toBe(before[1])
  expect(glows()).not.toBe(shone)
  // The same time again changes nothing, and neither does the day.
  expect(map.setNight(true, true, time + 36e5)).toEqual([])
  expect(map.setNight(false, false, time)).toEqual([])
  expect(minuteOf(new Date(time + 59_000))).toBe(time)
})

test('from far away only the pieces with changed lights are painted again', () => {
  const none = new Uint8ClampedArray(0),
    map = new GameMap(
      world,
      { land: none, edges: none, walks: none, heights: none },
      'winter',
    ),
    before = at('2027-01-14T22:30'),
    painter = new Painter(map, world, map.images, true, before),
    dress = { season: map.season, advent: false, thaw: false, lit: true },
    names = (layer: 'ground' | 'standing') =>
      Array.from({ length: 400 }, (_, n) =>
        painter.name({ layer, u: n % 20, v: Math.floor(n / 20), coarse: 4 }),
      ),
    standing = names('standing'),
    ground = names('ground')
  map.setNight(true, true, before)
  const changed = map.setNight(true, true, before + 60_000)
  expect(changed.length).toBeGreaterThan(0)
  expect(changed.length).toBeLessThan(world.buildings.length / 20)
  painter.wear({ ...dress, at: before + 60_000 }, changed)
  const now = names('standing'),
    others = now.filter((name, n) => name !== standing[n]).length
  expect(others).toBeGreaterThan(0)
  expect(others).toBeLessThan(now.length / 2)
  expect(names('ground')).toEqual(ground)
})

test('the known buildings of Unna are lit while somebody is there', () => {
  const lit = (sign: string | undefined, time: string) =>
    on(
      find((b) => b.look === 'town' && b.town!.sign === sign),
      time,
    )
  for (const sign of ['POLIZEI', 'KLINIKUM', 'RETTUNGSWACHE', 'BAHNHOF UNNA'])
    expect(lit(sign, '2027-01-14T03:00'), sign).toBe(1)
  for (const sign of ['RATHAUS', 'GYMNASIUM', 'ZIB', 'LINDENBRAUEREI']) {
    expect(lit(sign, '2027-01-14T11:00'), sign).toBe(1)
    expect(lit(sign, '2027-01-14T03:00'), sign).toBe(0)
  }
  // Nobody works in the town hall on a Saturday.
  expect(lit('RATHAUS', '2027-01-16T11:00')).toBe(0)
  // A church
  expect(lit(undefined, '2027-01-14T20:00')).toBe(1)
  expect(lit(undefined, '2027-01-14T23:00')).toBe(0)
})
