import { FAIR } from './greetings'
import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { homes } from '../play/spots'
import { doorOf, householdOf, sleeps } from './households'
import { isAway } from './plans'
import { doorsOf } from './houses'
import { storeysOf } from './interior'
import { Life } from './life'
import { GameMap, M, type World } from './map'
import { Occupants } from './occupants'
import { Passer } from './passers'
import { fits } from './player'
import { grey, png } from './png'
import { dayOf } from './routine'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  picture = (name: string) => png(`public/map/${name}.png`),
  map = new GameMap(
    world,
    {
      land: grey('public/map/land.png'),
      edges: picture('edges'),
      walks: grey('public/map/walks.png'),
      heights: picture('height'),
    },
    'sommer',
  ),
  doors = homes(map),
  at = (text: string) => dayOf(new Date(`${text}Z`)),
  nobody = { x: -5000, y: -5000, side: 0 as const, step: 0 }

function numbers(seed = 1) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
const everybody = doors.flatMap((_, i) => householdOf(i).villagers)

test('everybody lives behind one door, always the same', () => {
  expect(new Set(everybody.map(({ id }) => id)).size).toBe(everybody.length)
  doors.forEach((_, i) => {
    const { villagers } = householdOf(i)
    expect(householdOf(i).villagers).toEqual(villagers)
    expect(villagers.every(({ id }) => doorOf(id) === i)).toBe(true)
    // No twins
    expect(new Set(villagers.map((v) => `${v.child}${v.who}`)).size).toBe(
      villagers.length,
    )
  })
  expect(everybody.some(({ child }) => child)).toBe(true)
})

test('in the evening and at night people are at home, by day many are away', () => {
  const away = (time: string) =>
    everybody.filter((v) => isAway(v, at(`2026-07-08T${time}`))).length /
    everybody.length
  expect(away('03:00')).toBe(0)
  expect(away('21:30')).toBeLessThan(0.2)
  expect(away('10:00')).toBeGreaterThan(0.5)
  expect(sleeps(false, at('2026-07-08T03:00'))).toBe(true)
  expect(sleeps(false, at('2026-07-08T21:30'))).toBe(false)
  expect(sleeps(true, at('2026-07-08T21:30'))).toBe(true)
})

test('whoever is out is not at home, and whoever has come home is', () => {
  const life = new Life(map, map, numbers(), doors),
    view = { x: 640 * M, y: 600 * M, w: 30 * M, h: 24 * M }
  life.day = at('2026-07-08T16:30')
  let met = 0,
    home = 0,
    last: Passer[] = []
  // Long enough that more than a few come home, whatever the chance numbers are.
  for (let i = 0; i < 500 * 15; i++) {
    life.update(1 / 15, { ...nobody }, view)
    const now = life.creatures.filter((c): c is Passer => c instanceof Passer)
    for (const p of now) {
      if (p.villager === null || i % 150) continue
      met++
      const door = doorOf(p.villager),
        { villagers } = householdOf(door),
        guests = now.filter(
          (q) => q.gone && !q.home && q.distance(doors[door]) < 2 * M,
        ),
        out = now.filter(
          (q) => !q.home && villagers.some(({ id }) => id === q.villager),
        )
      expect(life.company(doors[door], 0).people.length).toBeLessThanOrEqual(
        villagers.length - out.length + guests.length,
      )
      // Everybody is out only once.
      expect(now.filter((q) => q.villager === p.villager).length).toBe(1)
    }
    for (const p of last)
      if (p.home && !now.includes(p) && p.villager !== null) {
        home++
        const door = doors[doorOf(p.villager)]
        expect(p.distance(door)).toBeLessThan(M)
        expect(life.company(door, 0).people.length).toBeGreaterThan(0)
      }
    last = now
  }
  expect(met).toBeGreaterThan(5)
  expect(home).toBeGreaterThan(2)
}, 60_000)

const interiors = world.buildings.flatMap((b, id) =>
  b.form === 'haus' && !b.shop && !b.look && !b.brewery && id % 9 === 0
    ? doorsOf(b).map((_, door) => ({ b, id, door }))
    : [],
)

const airAt = (hour: number) => ({
  ...FAIR,
  clock: new Date(Date.UTC(2026, 6, 10, hour)),
})

test('at home they sit, walk around and do not get stuck in the furniture', () => {
  const levels = new Set<number>()
  for (const { b, id, door } of interiors) {
    const { villagers, dog } = householdOf(id),
      children = villagers.filter(({ child }) => child).length,
      storeys = storeysOf(b, id, door, { children }),
      people = villagers.map(({ child }) => ({
        look: {} as never,
        child,
        asleep: false,
      })),
      family = new Occupants(
        storeys,
        { people, children, dog, air: airAt(19) },
        numbers(id + 1),
      )
    expect(family.awake.length).toBe(people.length)
    const man = { ...nobody },
      places = family.awake.map(() => new Set<unknown>())
    for (let i = 0; i < 90 * 15; i++) {
      family.update(1 / 15, man, 0)
      family.awake.forEach((who, n) => {
        places[n].add(who.spot)
        levels.add(who.level)
        const house = storeys.find(({ level }) => level === who.level)!
        if (!who.sitting) expect(fits(house, who.x, who.y)).toBe(true)
      })
      expect(new Set(family.awake.map(({ spot }) => spot)).size).toBe(
        family.awake.length,
      )
    }
    for (const seen of places) expect(seen.size).toBeGreaterThan(1)
  }
  // They use the stairs.
  expect(levels.size).toBeGreaterThan(1)
}, 30_000)

test('at night everybody lies in a bed', () => {
  for (const { b, id, door } of interiors) {
    const { villagers } = householdOf(id),
      children = villagers.filter(({ child }) => child).length,
      family = new Occupants(
        storeysOf(b, id, door, { children }),
        {
          people: villagers.map(({ child }) => ({
            look: { child } as never,
            child,
            asleep: true,
          })),
          children,
          dog: null,
          air: airAt(3),
        },
        numbers(id + 1),
      )
    expect(family.awake).toEqual([])
    for (const [bed, who] of family.beds)
      expect(who.length).toBeLessThanOrEqual(bed.kind === 'bed' ? 2 : 1)
  }
})
