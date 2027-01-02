import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { homes } from '../play/spots'
import type { Spot } from './footway'
import { doorOf, householdOf } from './households'
import { Life } from './life'
import { GameMap, M, type World } from './map'
import type { Passer } from './passers'
import { beside, onSide, Platforms } from './platforms'
import { fits } from './player'
import { grey, png } from './png'
import { dayOf } from './routine'
import { onPlatform } from './station'
import { PERIOD, STAND, Trains } from './trains'

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  map = new GameMap(world, {
    land: grey('public/map/land.png'),
    edges: png('public/map/edges.png'),
    walks: grey('public/map/walks.png'),
    heights: new Uint8ClampedArray(0),
  }),
  doors = homes(map),
  nobody = { x: 0, y: 0, side: 0 as const, step: 0, air: 0 },
  numbers = (seed = 1) => {
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647
  },
  STEP = 0.1,
  /** A view of a station, at a time on a working day in summer. */
  watch = (x: number, y: number, time: string, seed = 1) => {
    const trains = new Trains(map),
      life = new Life(map, map, numbers(seed), doors),
      platforms = new Platforms(map, trains, life),
      start = Date.parse(`2026-07-08T${time}Z`) / 1000,
      view = { x: (x - 35) * M, y: (y - 20) * M, w: 70 * M, h: 40 * M }
    let now = 0
    const step = () => {
      now += STEP
      trains.update(start + now, null)
      life.day = dayOf(new Date((start + now) * 1000))
      platforms.update(STEP, view)
      life.visitors = platforms.waiting
      life.update(STEP, nobody, view)
      for (const c of platforms.waiting)
        if (trains.aside([{ x: c.x, y: c.y }], 0.05, () => true)) pushed++
    }
    let pushed = 0
    return {
      trains,
      life,
      platforms,
      view,
      step,
      pushed: () => pushed,
      people: () =>
        life.creatures.filter((c) => 'villager' in c && !c.gone) as Passer[],
    }
  },
  STATIONS = [
    ['Mühlhausen', 1101, 1122],
    ['Mühlhausen Nord', 718, 138],
    ['Uelzen', -80, 1300],
  ] as const

test('there is a way from the street to each platform, and not over the track', () => {
  const w = watch(1101, 1122, '12:00')
  expect(w.platforms.stands.length).toBe(6)
  for (const stand of w.platforms.stands) {
    const { platform } = stand
    expect(w.trains.at(beside(platform, 0, 20)) ?? stand.station).toBe(
      stand.station,
    )
    for (let i = 0; i < 300 && !w.platforms['ready'](stand); i++) {
      w.life.update(0.05, nobody, w.view)
    }
    expect(stand.entry).not.toBeNull()
    for (const p of stand.entry!.path!) expect(onSide(platform, p)).toBe(true)
    expect(stand.spots.length).toBeGreaterThanOrEqual(4)
    for (const { x, y } of stand.spots) {
      expect(fits(map, x, y)).toBe(true)
      expect(onPlatform(platform, x, y)).toBe(true)
    }
  }
})

test.each(STATIONS)(
  'in %s people wait, get in and get out, and nobody appears in view',
  (name, x, y) => {
    const w = watch(x, y, '07:20'),
      { step, view } = w,
      odd: string[] = [],
      standing = () => w.trains.calls(name).some(({ since }) => since < STAND),
      inView = (c: Spot) =>
        c.x > view.x &&
        c.x < view.x + view.w &&
        c.y > view.y &&
        c.y < view.y + view.h,
      tell = (what: string, { x, y }: Spot, s: number) =>
        odd.push(`${what} ${Math.floor(x / M)},${Math.floor(y / M)} at ${s}`)
    let most = 0,
      boarded = 0,
      left = 0,
      before = new Map<Passer, Spot>()
    for (let s = 0; s < PERIOD * 2; s += STEP) {
      step()
      const now = new Map(w.people().map((p) => [p, { x: p.x, y: p.y }]))
      for (const [p, at] of now)
        if (s > 5 && !before.has(p) && inView(at)) {
          if (standing()) left++
          else tell('came', at, s)
        }
      for (const [p, at] of before)
        if (!now.has(p) && inView(at)) {
          if (standing()) boarded++
          // Others go in at their doors.
          else if (!p.home) tell('went', at, s)
        }
      most = Math.max(most, w.platforms.waiting.length)
      before = now
    }
    expect(odd).toEqual([])
    expect(boarded).toBeGreaterThan(3)
    expect(left).toBeGreaterThan(1)
    expect(most).toBeGreaterThan(2)
    // No train pushes them off their platform for long.
    expect(w.pushed()).toBeLessThan(50)
  },
  60_000,
)

test('at night nobody waits for a train', () => {
  const w = watch(1101, 1122, '02:00')
  for (let s = 0; s < PERIOD / 2; s += STEP) {
    w.step()
    expect(w.people()).toEqual([])
  }
})

test('whoever has taken the train is not at home', () => {
  const w = watch(1101, 1122, '08:35'),
    gone = new Set<number>()
  for (let s = 0; s < PERIOD && !gone.size; s += STEP) {
    const before = w.platforms.waiting
    w.step()
    for (const p of before)
      if (p.gone && p.villager !== null) gone.add(p.villager)
  }
  expect(gone.size).toBeGreaterThan(0)
  for (const id of gone) {
    const door = doorOf(id),
      { villagers } = householdOf(door)
    expect(w.life.company(doors[door], 0).people.length).toBeLessThan(
      villagers.length,
    )
    // Nor does the same one set out again.
    expect(w.people().some((p) => p.villager === id)).toBe(false)
  }
})

test('people come home from work by train', () => {
  const w = watch(-80, 1300, '16:35'),
    home = new Set<number>()
  for (let s = 0; s < PERIOD; s += STEP) {
    const before = new Set(w.people())
    w.step()
    if (s < 5) continue
    for (const p of w.people())
      if (!before.has(p) && p.villager !== null)
        for (const { platform } of w.platforms.stands)
          if (onPlatform(platform, p.x, p.y)) home.add(p.villager)
  }
  expect(home.size).toBeGreaterThan(0)
})
