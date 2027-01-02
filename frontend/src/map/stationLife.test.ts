import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { GameMap, M, type World } from './map'
import { fits } from './player'
import { grey, png } from './png'
import { StationLife, Traveller, whenOf } from './stationLife'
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
  view = { x: -2330 * M, y: 1190 * M, w: 90 * M, h: 60 * M },
  nobody = { x: 0, y: 0, side: 0 as const, step: 0, air: 0 },
  /** The station from one train to the next, seen ten times per second. */
  watch = (share: number) => {
    const trains = new Trains(map),
      life = new StationLife(map, trains, () => 'sommer')
    trains.update(PERIOD * 50, null)
    const start = PERIOD * 50 - trains.calls('Unna')[0].since + STAND + 40
    return { trains, life, start, share }
  },
  step = (w: ReturnType<typeof watch>, after: number, seen = view) => {
    w.trains.update(w.start + after, null)
    w.life.update(0.1, seen, nobody, w.share, 1)
  },
  people = (w: ReturnType<typeof watch>) =>
    w.life.out.filter((c) => c instanceof Traveller)

test('travellers walk where there is room, wait, and are gone with the train', () => {
  const w = watch(1),
    blocked = new Set<string>()
  let most = 0,
    left = Infinity
  for (let s = 0; s < PERIOD; s += 0.25) {
    step(w, s)
    const { since } = w.trains.calls('Unna')[0]
    for (const { x, y } of people(w))
      // At the edge of the platform and in the door they are between two places.
      if (!fits(map, x, y)) blocked.add(`${(x / M) | 0},${(y / M) | 0}`)
    const waiting = people(w).filter(({ girth }) => girth).length
    if (since > PERIOD - 20) most = Math.max(most, waiting)
    if (since > STAND && since < STAND + 5) left = Math.min(left, waiting)
  }
  expect([...blocked]).toEqual([])
  expect(most).toBe(8)
  expect(left).toBe(0)
})

test('nobody appears or vanishes before the eyes of the player', () => {
  const w = watch(1)
  let before = new Map<object, { x: number; y: number }>()
  const jumps: number[] = []
  for (let s = 0; s < PERIOD * 2; s += 0.1) {
    step(w, s)
    const now = new Map<object, { x: number; y: number }>(
      people(w).map((c) => [c, { x: c.x, y: c.y }]),
    )
    for (const [c, { x, y }] of now) {
      const last = before.get(c)
      if (last) jumps.push(Math.hypot(x - last.x, y - last.y))
      else if (s > 0) {
        // Out of the station, or out of the train
        const door = Math.hypot(x / M + 2370, y / M - 1236) < 3,
          [[x0, y0, x1, y1]] = w.trains
            .calls('Unna')
            .map(({ platform }) => platform),
          track = y0 + ((y1 - y0) * (x / M - x0)) / (x1 - x0)
        expect(door || Math.abs(y / M - track) < 2.2).toBe(true)
      }
    }
    before = now
  }
  expect(Math.max(...jumps)).toBeLessThan(6)
})

test('at night few people travel, and far away nothing happens', () => {
  const day = watch(1),
    night = watch(0)
  for (const w of [day, night]) step(w, PERIOD - STAND - 60)
  expect(people(night).length).toBeLessThan(people(day).length)
  step(day, 1, { ...view, x: 0 })
  expect(day.life.out).toEqual([])
  expect(day.life.lamps()).toEqual([])
})

test('everyone sees the same people', () => {
  const [a, b] = [watch(1), watch(1)]
  for (const w of [a, b]) step(w, 150)
  expect(people(a).map((c) => [c.x, c.y, c.look()])).toEqual(
    people(b).map((c) => [c.x, c.y, c.look()]),
  )
})

test('each train is announced once: gong, words, doors, whistle', () => {
  const w = watch(1),
    heard: string[] = []
  for (let s = 0; s < PERIOD; s += 0.1) {
    step(w, s)
    for (const { effect, speech } of w.life.heard)
      heard.push(effect ?? speech!.split(' ').slice(0, 5).join(' '))
  }
  expect(heard).toEqual([
    'platformGong',
    'Auf Gleis 1 fährt ein:',
    'Bitte einsteigen. Die Türen schließen.',
    'trill',
  ])
})

test('whoever comes when people wait already sees them at once', () => {
  const trains = new Trains(map),
    life = new StationLife(map, trains, () => 'sommer')
  // The first picture is drawn before the trains know the time.
  life.update(0.1, view, nobody, 1, 1)
  expect(life.out).toEqual([])
  const { start } = watch(1)
  trains.update(start + 150, null)
  life.update(0.1, view, nobody, 1, 1)
  expect(life.out.some((c) => c instanceof Traveller)).toBe(true)
})

test('the board tells when the train comes', () => {
  expect(whenOf({ since: 3 })).toBe('EINSTEIGEN')
  expect(whenOf({ since: 30 })).toBe('IN 4 MIN')
  expect(whenOf({ since: PERIOD - 50 })).toBe('IN 1 MIN')
  expect(whenOf({ since: PERIOD - 20 })).toBe('GLEICH')
})
