import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import type { Drive } from '../vehicles/drive'
import { FREIGHT, PASSENGER } from '../vehicles/train'
import { type GameMap, M, type World } from './map'
import { Gates } from './gates'
import { PERIOD, Run, STAND, Track, Trains } from './trains'

const real = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World

/** Two straight tracks to the west and the east, crossed by one street. */
const world = {
  rails: [
    [
      [1000, 100],
      [0, 100],
    ],
    [
      [0, 104],
      [1000, 104],
    ],
  ],
  railBridges: [[700, 715]],
  streets: {
    Hellweg: [
      [
        [400, 80],
        [400, 120],
      ],
    ],
    Unten: [
      [
        [707, 80],
        [707, 120],
      ],
    ],
  },
} as unknown as World
const trains = (of = world) => new Trains({ world: of } as GameMap),
  nobody = { x: -9999, y: -9999 },
  always = () => true
/** The first train to the east, when its front is so many metres along. */
const START = PERIOD * 100,
  east = (metres: number) => START + (metres * M) / 240

test('four trains per round on each line, all on the right-hand track', () => {
  const t = trains(real),
    trackOf = real.rails.map((line) => new Track(line)),
    seen = new Set<string>()
  for (let s = 0; s < PERIOD; s++) {
    t.update(START + s, nobody)
    for (const { key, track, train } of t.running) {
      if (track.round) continue
      seen.add(key.split(',')[0])
      // On right-hand traffic the other track is to the left.
      const pair = [[0, 1], real.branch!]
          .map((line) => line.map((n) => trackOf[n]))
          .find((line) => line.some((o) => o.long === track.long))!,
        other = pair.find((o) => o.long !== track.long)!
      expect(track.locate(...other.point(other.long / 2)).across).toBeLessThan(
        0,
      )
      expect([PASSENGER, FREIGHT]).toContain(train.wagons)
    }
  }
  expect(seen.size).toBe(8)
})

test('all players see a train at the same place', () => {
  const early = trains(),
    late = trains()
  for (let s = 0; s < 20; s++) early.update(START + s, nobody)
  late.update(START + 19, nobody)
  expect(late.running.map((r) => r.head)).toEqual(
    early.running.map((r) => r.head),
  )
})

test('the player gets off the track to the nearer side', () => {
  const t = trains(),
    man = { x: 300 * M, y: 104 * M + 3 }
  t.update(east(200), man)
  expect(t.aside([man], 1 / 60, always)).toBeNull()
  for (let m = 290; m < 340; m += 0.5) {
    t.update(east(m), man)
    const way = t.aside([man], 0.5 / 30, always)
    if (way) {
      man.x += way[0]
      man.y += way[1]
    }
  }
  expect(man.y - 104 * M).toBeCloseTo(19)
  expect(man.x).toBeCloseTo(300 * M)
})

test('a blocked side sends the player to the other one', () => {
  const t = trains(),
    man = { x: 300 * M, y: 104 * M + 3 }
  t.update(east(301), man)
  const way = t.aside([man], 1, (_, dy) => dy < 0)!
  expect(way[1]).toBeCloseTo(-22)
  expect(t.aside([man], 1, () => false)).toBeNull()
})

test('a car and what it pulls leave the track together', () => {
  const t = trains(),
    size = { length: 40, width: 18 } as Drive,
    car = { x: 300 * M, y: 104 * M, angle: Math.PI / 2, size },
    trailer = { ...car, y: car.y - 45 }
  t.update(east(301), nobody)
  const [, dy] = t.aside([car, trailer], 1, always)!
  // North is the shorter way: only the front of the car is over the track.
  expect(dy).toBeCloseTo(-33)
})

test('nobody below the bridge is moved', () => {
  const t = trains()
  t.update(east(710), nobody)
  expect(t.aside([{ x: 707 * M, y: 104 * M }], 1, always)).toBeNull()
})

test('whistles before the crossing and for the player, once each', () => {
  const t = trains(),
    count = (man: { x: number; y: number }) => {
      let n = 0
      for (let m = 100; m < 900; m += 2) {
        t.update(east(m), man)
        n += t.whistles.length
      }
      return n
    }
  expect(count(nobody)).toBe(1)
  expect(count({ x: 600 * M, y: 104 * M })).toBe(2)
})

test('is near only while it passes', () => {
  const t = trains(),
    man = { x: 300 * M, y: 110 * M }
  t.update(east(100), man)
  expect(t.near(man)!.far).toBeCloseTo(Math.hypot(200, 6) * M)
  t.update(east(320), man)
  expect(t.near(man)!.far).toBeCloseTo(6 * M)
})

test('has its headlights in front', () => {
  const t = trains()
  t.update(east(300), nobody)
  const [front] = t.lamps().filter((l) => l.angle !== undefined)
  expect(front.x / M).toBeCloseTo(299.5)
  expect(front.angle).toBeCloseTo(0)
})

test('a stop is reached smoothly, and its inverse tells the times', () => {
  const run = new Run(240, [5000, 9000])
  let last = run.head(0),
    speed = 240
  for (let t = 0.1; t < 90; t += 0.1) {
    const head = run.head(t),
      now = (head - last) / 0.1
    expect(now).toBeGreaterThanOrEqual(-1e-6)
    expect(Math.abs(now - speed)).toBeLessThan(5)
    if (now > 1 && head % 1000) expect(run.time(head)).toBeCloseTo(t, 3)
    last = head
    speed = now
  }
  // It loses the time that it stands, and as much as it brakes once, at each stop.
  expect(run.time(12000) - 12000 / 240).toBeCloseTo(2 * (STAND + 6))
})

test('only the regional trains stop, with their middle at a platform', () => {
  const t = trains(real),
    stood = new Map<string, number>()
  for (let s = 0; s < PERIOD; s += 0.5) {
    t.update(START + s, nobody)
    for (const { key, track, head, train, pace } of t.running) {
      if (pace > 0.001 || track.round) continue
      expect(train.wagons).toBe(PASSENGER)
      const middle = track.point(head - train.long / 2)[0] / M,
        place = [1100.5, -77.5].find((x) => Math.abs(x - middle) < 1),
        stop = `${key.split(',')[0]} ${place}`
      expect(place).toBeDefined()
      stood.set(stop, (stood.get(stop) ?? 0) + 0.5)
    }
  }
  // Both directions in Mühlhausen and in Uelzen
  expect([...stood.values()]).toHaveLength(4)
  for (const long of stood.values())
    expect(Math.abs(long - STAND)).toBeLessThan(1.1)
})

test('the gates of every crossing are down before a train is there', () => {
  const t = trains(real),
    gates = new Gates({ world: real, season: 'sommer' }),
    closings = t.closings(),
    pairs = gates.list.flatMap((a, i) =>
      i % 2
        ? []
        : {
            pair: [a, gates.list[i + 1]],
            x: a.middle[0],
            y: a.middle[1],
            // What the post and the winter service plan with
            busy: closings.find(
              (c) => Math.hypot(c.x - a.middle[0], c.y - a.middle[1]) < 5 * M,
            )!.busy,
            open: 0,
            passed: 0,
          },
    )
  expect(pairs).toHaveLength(8)
  for (let s = -20; s < PERIOD; s += 0.1) {
    t.update(START + s, nobody)
    gates.update(START + s, (x, y) => t.closed(x, y))
    for (const p of pairs) {
      const there = t.running.some(({ track, head, train }) => {
        const { at, far } = track.locate(p.x, p.y),
          on = track.seen(at, head)
        return far < 5 * M && on < head + 4 * M && on > head - train.long
      })
      if (there) expect(p.pair.every((g) => g.down === 1)).toBe(true)
      if (s < 0) continue
      if (p.pair[0].down === 0) p.open += 0.1
      if (!there) continue
      p.passed++
      expect(
        p.busy.some(([from, to]) =>
          [-PERIOD, 0, PERIOD].some((q) => s + q > from && s + q < to),
        ),
      ).toBe(true)
    }
  }
  for (const { open, passed } of pairs) {
    expect(passed).toBeGreaterThan(0)
    expect(open).toBeGreaterThan(PERIOD / 2)
  }
})

test('one train goes round the village and stops at both stations', () => {
  const t = trains(real),
    stops = new Set<number>(),
    places: [number, number][] = []
  for (let s = 0; s <= PERIOD; s += 0.5) {
    t.update(START + s, nobody)
    const { track, head, train, pace } = t.running.find((r) => r.track.round)!
    places.push(track.point(head))
    if (pace > 0.001) continue
    const [x, y] = track.point(head - train.long / 2).map((v) => v / M)
    stops.add(
      real.platforms!.findIndex(
        ([a, b, c, d]) => Math.hypot((a + c) / 2 - x, (b + d) / 2 - y) < 0.1,
      ),
    )
  }
  expect(stops).toEqual(new Set([0, 2]))
  // After one period it is where it was, without a jump on the way.
  const [first, last] = [places[0], places.at(-1)!]
  expect(Math.hypot(first[0] - last[0], first[1] - last[1])).toBeLessThan(1)
  for (let i = 1; i < places.length; i++)
    expect(
      Math.hypot(
        places[i][0] - places[i - 1][0],
        places[i][1] - places[i - 1][1],
      ),
    ).toBeLessThan(100)
})

test('trains on the same track keep far apart', () => {
  const t = trains(real),
    [line] = real.rails.map((l) => new Track(l))
  for (let s = 0; s < PERIOD; s += 1) {
    t.update(START + s, nobody)
    // Where each train is on the northern track, which the loop shares
    const on = t.running.flatMap(({ track, head, train }) => {
      const at = [0, 0.25, 0.5, 0.75, 1]
        .map((k) => head - train.long * k)
        .filter((k) => track.round || (k >= 0 && k <= track.long))
        .map((k) => line.locate(...track.point(k)))
        .filter(({ far }) => far < M)
        .map((p) => p.at)
      return at.length ? [at] : []
    })
    for (const [i, a] of on.entries())
      for (const b of on.slice(i + 1))
        expect(
          Math.min(...a.flatMap((x) => b.map((y) => Math.abs(x - y)))),
        ).toBeGreaterThan(200 * M)
  }
})

test('places near a track are found without looking at all of it', () => {
  const track = new Track(real.loop!, true)
  let far = 0
  for (let x = 0; x < real.width * M; x += 170)
    for (let y = 0; y < real.height * M; y += 170)
      if (!track.nearby(x, y)) {
        far++
        expect(track.locate(x, y).far).toBeGreaterThan(200)
      }
  // Most of the map has nothing to do with it.
  expect(far * 170 ** 2).toBeGreaterThan(0.7 * real.width * real.height * M * M)
})

test('whoever is far from every train is told so without looking at the track', () => {
  const t = trains(real)
  // Whoever has to get out of the way, anywhere and at any time, was near.
  let moved = 0
  for (let s = 0; s < PERIOD; s += 7) {
    t.update(START + s, nobody)
    for (const track of (t as unknown as { tracks: Track[] }).tracks)
      for (let at = 0; at < track.long; at += 90) {
        const [x, y] = track.point(at)
        if (!t.aside([{ x, y }], 1 / 60, always)) continue
        moved++
        expect(t.busy(x, y)).toBe(true)
      }
  }
  expect(moved).toBeGreaterThan(20)
  // Most of the village is not.
  t.update(START, nobody)
  const far = [0, 1, 2, 3, 4, 5, 6, 7].filter(
    (n) => !t.busy(((real.width * M) / 8) * n, (real.height * M) / 2),
  )
  expect(far.length).toBeGreaterThan(4)
})

/** The train of the loop as it stops in the timetable that begins at START. */
const LOOPED = START + 64

test('the loop leads from one station to the other', () => {
  const t = trains(real),
    south = { x: 1101 * M, y: 1119 * M }
  let seat = null
  for (let s = 0; s < PERIOD && !seat; s += 0.5) {
    t.update(LOOPED + s, nobody)
    const found = t.boards(south)
    if (found?.to === 'Mühlhausen Nord') seat = found
  }
  expect(t.at(south)).toBe('Mühlhausen')
  expect(seat).toBeTruthy()
  expect(t.stop(seat!)).toEqual({
    name: 'Mühlhausen',
    open: true,
    last: false,
  })
  // Until the other station the doors stay closed, and the seat stays in the train.
  let away = false,
    arrived = null
  let last = t.ride(seat!)
  for (let s = 0; s < PERIOD * 2 && !arrived; s += 0.1) {
    t.update(LOOPED + s, nobody)
    const at = t.ride(seat!)
    expect(t.carries(at.x, at.y)).toBe(true)
    if (s > 0.2)
      expect(Math.hypot(at.x - last.x, at.y - last.y)).toBeLessThan(40)
    last = at
    const { name, open } = t.stop(seat!)
    if (!open) away = true
    if (away && open && name === 'Mühlhausen Nord')
      arrived = t.exit(seat!, always)
    if (!open) expect(t.exit(seat!, always)).toBeNull()
  }
  expect(t.at(arrived!)).toBe('Mühlhausen Nord')
})

test('the trains of the line lead to Uelzen and back, and end there for the player', () => {
  const t = trains(real),
    from = {
      Mühlhausen: { x: 1101 * M, y: 1119 * M },
      Uelzen: { x: -77 * M, y: 1297 * M },
    },
    rides = new Set<string>()
  for (const [name, at] of Object.entries(from))
    for (const dy of [0, 8])
      for (let s = 0; s < PERIOD; s += 0.5) {
        t.update(START + s, nobody)
        const man = { x: at.x, y: at.y + dy * M },
          seat = t.boards(man)
        if (!seat?.to || seat.to === 'Mühlhausen Nord') continue
        if (rides.has(name)) break
        rides.add(name)
        expect(t.stop(seat)).toEqual({ name, open: true, last: false })
        for (let more = 0; more < PERIOD; more += 0.25) {
          t.update(START + s + more, nobody)
          const stop = t.stop(seat)
          if (!stop.open || stop.name === name) continue
          expect(stop).toEqual({ name: seat.to, open: true, last: true })
          expect(t.at(t.exit(seat, always)!)).toBe(seat.to)
          break
        }
        break
      }
  expect(rides).toEqual(new Set(['Mühlhausen', 'Uelzen']))
})

test('the board counts down to the trains that leave', () => {
  const t = trains(real)
  for (let s = 0; s < PERIOD; s += 7) {
    t.update(START + s, nobody)
    const north = t.departures('Mühlhausen Nord'),
      south = t.departures('Mühlhausen')
    expect(north.map(({ to }) => to)).toEqual(['Mühlhausen'])
    expect(south.map(({ to }) => to).sort()).toEqual(
      ['Mühlhausen Nord', 'Uelzen', null].sort(),
    )
    expect(t.departures('Uelzen').map(({ to }) => to)).toEqual(
      expect.arrayContaining(['Mühlhausen', null]),
    )
    for (const { seconds } of [...north, ...south]) {
      expect(seconds).toBeGreaterThan(0)
      expect(seconds).toBeLessThanOrEqual(PERIOD)
    }
    expect(
      new Set(
        south.filter((d) => d.to !== 'Mühlhausen Nord').map((d) => d.west),
      ).size,
    ).toBe(2)
  }
})

test('whoever stands beside the track is not in the train', () => {
  const t = trains(real)
  t.update(LOOPED + 30, nobody)
  const { x, y } = t.ride({ line: 4, behind: 180 })
  expect(t.carries(x, y)).toBe(true)
  expect(t.carries(x + 15, y + 15) && t.carries(x - 15, y + 15)).toBe(false)
})
