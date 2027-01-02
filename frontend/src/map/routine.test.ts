import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { homes } from '../play/spots'
import { doorOf, householdOf } from './households'
import { LeashedDog } from './leash'
import { Life, shopDoors } from './life'
import { GameMap, M, type World } from './map'
import { Ways } from './outings'
import { corners, Passer } from './passers'
import { grey, png } from './png'
import { type Day, dayOf, free } from './routine'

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
  entrances = [...doors, ...shopDoors(map)],
  nobody = { x: -5000, y: -5000, side: 0 as const, step: 0 },
  at = (text: string) => new Date(`${text}Z`)

test('people can go shopping in Mühlhausen, at the farm, in Uelzen and in Unna', () => {
  expect(shopDoors(map).map(({ x }) => x < 0)).toEqual([
    // Mühlhausen and the farm, then Uelzen and the five in Unna
    false,
    false,
    true,
    true,
    true,
    true,
    true,
    true,
  ])
})

/** Always the same numbers, so that a failure can be repeated. */
function numbers(seed = 1) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

/** The village near a place in metres, seen on a small screen. */
function around(x: number, y: number, day: Day, seed = 1) {
  const life = new Life(map, map, numbers(seed), doors),
    view = { x: (x - 15) * M, y: (y - 12) * M, w: 30 * M, h: 24 * M },
    inView = (c: { x: number; y: number }) =>
      c.x > view.x &&
      c.x < view.x + view.w &&
      c.y > view.y &&
      c.y < view.y + view.h,
    people = () =>
      life.creatures.filter((c): c is Passer => c instanceof Passer),
    run = (seconds: number, each: () => void = () => {}) => {
      for (let i = 0; i < seconds * 15; i++) {
        life.update(1 / 15, { ...nobody }, view)
        each()
      }
    }
  life.day = day
  return { life, people, inView, run }
}

test('late at night nobody is outside, by day many are', () => {
  for (const time of ['23:30', '01:00', '03:00', '04:30'])
    for (const day of ['2026-07-08', '2026-07-11', '2026-07-12'])
      expect(dayOf(at(`${day}T${time}`)).share).toBe(0)
  expect(dayOf(at('2026-07-08T16:30')).share).toBe(1)
  expect(dayOf(at('2026-07-08T03:00')).cars).toBe(0)
})

test('on New Year’s Eve people stay up until the party is over', () => {
  expect(dayOf(at('2027-01-01T00:30'), 1, true).share).toBe(1)
  expect(dayOf(at('2027-01-01T03:00'), 1, false).share).toBe(0)
})

test('on Sundays and holidays nobody goes to work or shops in the afternoon', () => {
  expect(free(at('2026-07-12T12:00'))).toBe(true)
  // Easter Monday, Corpus Christi and the first of May
  for (const day of ['2027-03-29', '2027-05-27', '2026-05-01'])
    expect(free(at(`${day}T12:00`))).toBe(true)
  expect(free(at('2026-07-10T12:00'))).toBe(false)
  for (let hour = 10; hour < 24; hour++) {
    const { why } = dayOf(at(`2026-07-12T${hour}:30`))
    expect(why.work).toBe(0)
    if (hour > 10) expect(why.shop).toBe(0)
  }
  expect(dayOf(at('2026-07-12T09:00')).why.shop).toBeGreaterThan(0)
})

test('in the dark fewer take a walk, but dogs have to go out', () => {
  const light = dayOf(at('2026-07-08T19:30')).why,
    dark = dayOf(at('2026-07-08T19:30'), 1).why
  expect(dark.walk).toBeLessThan(light.walk / 2)
  expect(dark.dog).toBe(light.dog)
})

test('the way along the streets leads from any door to the shop', () => {
  const ways = new Ways(corners(map)),
    goal = ways.door(map, shopDoors(map)[0])!,
    placed = doors.filter((d) => ways.door(map, d))
  let found = 0
  expect(placed.length).toBeGreaterThan(doors.length * 0.7)
  for (const door of placed) {
    const place = ways.door(map, door),
      way = place && ways.way(place, goal)
    if (!way) continue
    found++
    // Each corner is a neighbour of the one before.
    let from = way.place.from,
      to = way.place.to
    expect(from.next).toContain(to)
    for (const next of way.route) {
      expect(to.next).toContain(next)
      ;[from, to] = [to, next]
    }
    const long = Math.hypot(to.x - from.x, to.y - from.y),
      x = from.x + ((to.x - from.x) * way.last) / long,
      y = from.y + ((to.y - from.y) * way.last) / long,
      { a, b } = { a: goal.from, b: goal.to },
      wide = Math.hypot(b.x - a.x, b.y - a.y)
    expect(x).toBeCloseTo(a.x + ((b.x - a.x) * goal.along) / wide, 3)
    expect(y).toBeCloseTo(a.y + ((b.y - a.y) * goal.along) / wide, 3)
  }
  expect(found).toBeGreaterThan(placed.length * 0.95)
})

/** Seeds for what only happens now and then. */
const MORNINGS = [1, 2, 3, 4, 5]

test('people leave their houses, shop and go in at home', () => {
  let wentIn = 0,
    cameHome = 0,
    bought = 0
  // What a few people do in some minutes is chance, so look at several mornings.
  for (const seed of [...MORNINGS, 6, 7, 8, 9, 10]) {
    const { people, inView, run } = around(
        655,
        612,
        dayOf(at('2026-07-11T10:00')),
        seed,
      ),
      before = new Map<Passer, { gone: boolean; bag: boolean }>()
    let began = false
    run(300, () => {
      for (const p of people()) {
        const bag = p.look().endsWith('bag'),
          old = before.get(p)
        // Whoever appears in view stands at a door.
        if (!old && began && inView(p))
          expect(Math.min(...entrances.map((d) => p.distance(d)))).toBeLessThan(
            M,
          )
        if (old && !old.gone && p.gone) {
          expect(Math.min(...entrances.map((d) => p.distance(d)))).toBeLessThan(
            M,
          )
          if (p.home) cameHome++
          else wentIn++
        }
        if (old && !old.bag && bag) bought++
        before.set(p, { gone: p.gone, bag })
      }
      began = true
    })
  }
  expect(cameHome).toBeGreaterThan(3)
  expect(wentIn).toBeGreaterThan(0)
  expect(bought).toBeGreaterThan(0)
}, 60_000)

test('in the morning those who have a dog walk it on a leash', () => {
  const walkers = new Set<Passer>()
  for (const seed of MORNINGS) {
    const { life, run } = around(655, 612, dayOf(at('2026-07-08T07:00')), seed)
    run(120, () => {
      for (const [who, dog] of life.leashes()) {
        walkers.add(who)
        expect(dog).toBeInstanceOf(LeashedDog)
        expect(dog.distance(who)).toBeLessThan(5 * M)
        expect(householdOf(doorOf(who.villager!)).dog).not.toBeNull()
      }
    })
  }
  expect(walkers.size).toBeGreaterThan(0)
}, 60_000)

test('when it gets late everybody goes home, and nobody vanishes in view', () => {
  const { life, people, inView, run } = around(
    655,
    612,
    dayOf(at('2026-07-08T16:30')),
  )
  run(30)
  expect(people().length).toBeGreaterThan(1)
  life.day = dayOf(at('2026-07-08T23:30'))
  let last = people()
  run(240, () => {
    const now = people()
    for (const p of last)
      if (!now.includes(p) && inView(p)) expect(p.home).toBe(true)
    last = now
  })
  expect(people().length).toBe(0)
}, 60_000)

test('looking for ways takes only a little of each frame', () => {
  const { life, run } = around(655, 612, dayOf(at('2026-07-08T16:30'))),
    { scout } = life as unknown as { scout: { left: number } }
  run(1)
  // Less than this much more than the 400 places that a frame may cost.
  run(60, () => expect(scout.left).toBeGreaterThan(-400))
}, 60_000)
