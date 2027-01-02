import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import type { Drive } from '../vehicles/drive'
import { FREIGHT, PASSENGER, STEAM } from '../vehicles/train'
import { type GameMap, M, type World } from './map'
import { Gates } from './gates'
import { PERIOD, Run, STAND, Track, Trains } from './trains'

const real = JSON.parse(readFileSync('public/map/world.json', 'utf8')) as World

const FAR = 2188.75
/** Two straight tracks to the west and the east, crossed by one street. */
const world = {
  rails: [
    [
      [1000, 100],
      [0, 100],
    ],
    [
      // As in the game, it comes from further away.
      [-FAR, 104],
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
  east = (metres: number) => START - 15 + ((metres + FAR) * M) / 170

/** Small loop, large loop, large loop the other way, as in the timetable. */
const LOOPS = [0, 1, 2]
/** The train between Unna and Mühlhausen. */
const SHUTTLE = 7

test('trains come and go in both directions, and others never leave the map', () => {
  const t = trains(real),
    ways = new Map<string, Set<string>>()
  for (let s = 0; s < PERIOD * 4; s++) {
    t.update(START + s, nobody)
    const round = t.running.filter(({ track }) => track.round)
    // Those that take players along are always there.
    expect(round).toHaveLength(LOOPS.length)
    expect(
      t.running.filter(({ key }) => key.startsWith(`${SHUTTLE},`)),
    ).toHaveLength(1)
    for (const { key, track, train } of t.running) {
      const line = key.split(',')[0],
        kind = [PASSENGER, FREIGHT, STEAM].indexOf(train.wagons)
      expect(kind === 0).toBe(track.round || line === `${SHUTTLE}`)
      ways.set(line, (ways.get(line) ?? new Set()).add(`${kind}`))
    }
  }
  expect([...ways.values()].map((kinds) => [...kinds].sort().join())).toEqual(
    expect.arrayContaining(['0', '1', '1,2']),
  )
  expect(ways.size).toBe(8)
})

test('the loops run on the rails and stay on the map', () => {
  const rails = real.rails.map((line) => new Track(line))
  for (const line of [...real.loops!, ...real.through!, ...real.shuttle!])
    for (const [x, y] of line)
      expect(
        Math.min(...rails.map((r) => r.locate(x * M, y * M).far)),
      ).toBeLessThan(0.1 * M)
  for (const [x, y] of real.loops!.flat()) {
    expect(x).toBeGreaterThan(-real.west! + 5)
    expect(x).toBeLessThan(real.width - real.west! - 5)
    expect(y).toBeGreaterThan(5)
    expect(y).toBeLessThan(real.height - 5)
  }
})

test('a steam train comes now and then, each way', () => {
  const t = trains(real),
    seen = new Set<string>()
  let puffs = 0
  for (let s = 0; s < PERIOD * 4; s += 0.2) {
    t.update(START + s, nobody)
    puffs += t.puffs.length
    for (const { key, train } of t.running)
      if (train.wagons === STEAM) {
        seen.add(key.split(',')[0])
        let clouds = 0
        t.smoke(
          { x: -1e6, y: -1e6, w: 2e6, h: 2e6 } as never,
          (_x, _y, w, _h, _c, alpha) => {
            clouds++
            expect(w).toBeGreaterThan(0)
            expect(alpha).toBeGreaterThan(0)
          },
        )
        expect(clouds).toBeLessThan(90)
      }
  }
  expect(seen.size).toBe(2)
  expect(puffs).toBeGreaterThan(500)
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

test('the regional trains stop with their middle at every platform', () => {
  const t = trains(real),
    stood = new Map<string, number>()
  for (let s = 0; s < PERIOD; s += 0.5) {
    t.update(START + s, nobody)
    for (const { key, track, head, train, pace } of t.running) {
      if (pace > 0.001) continue
      expect(train.wagons).toBe(PASSENGER)
      const [x, y] = track.point(head - train.long / 2).map((v) => v / M),
        place = real.platforms!.findIndex(
          ([a, b, c, d]) => Math.hypot((a + c) / 2 - x, (b + d) / 2 - y) < 0.2,
        ),
        stop = `${key.split(',')[0]} ${place}`
      expect(place).toBeGreaterThanOrEqual(0)
      stood.set(stop, (stood.get(stop) ?? 0) + 0.5)
    }
  }
  // Two stations on the small loop, three on the large one in each direction,
  // and both platforms in Uelzen and one each at the ends on the way to Unna
  expect(stood.size).toBe(12)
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

test.each([...LOOPS, SHUTTLE])(
  'train %i is where it was after one period',
  (line) => {
    const t = trains(real),
      places: [number, number][] = []
    for (let s = 0; s <= PERIOD; s += 0.5) {
      t.update(START + s, nobody)
      const { track, head, train } = t.running.find(
        ({ key }) => key.split(',')[0] === `${line}`,
      )!
      // The middle, as the train to Unna changes its front where it turns round.
      places.push(track.point(head - train.long / 2))
    }
    for (let i = 0; i < places.length; i++)
      expect(
        Math.hypot(
          places[i][0] - places.at(i - 1)![0],
          places[i][1] - places.at(i - 1)![1],
        ),
      ).toBeLessThan(190)
  },
)

test('trains keep apart wherever their tracks meet or cross', () => {
  const t = trains(real),
    /** Squares of 10 m, and when a part of which train was last there. */
    last = new Map<string, { s: number; who: string; x: number; y: number }[]>()
  for (let s = 0; s < PERIOD * 2; s += 0.25) {
    t.update(START + s, nobody)
    for (const { key, track, head, train } of t.running) {
      const who = key.split(',')[0]
      for (let behind = 0; behind <= train.long; behind += 3 * M) {
        if (!track.round && (head - behind < 0 || head - behind > track.long))
          continue
        const [x, y] = track.point(head - behind),
          square = `${Math.floor(x / 80)},${Math.floor(y / 80)}`,
          there = last.get(square) ?? []
        for (const o of there)
          // The other track beside this one is 4 m away.
          if (o.who !== who && Math.hypot(o.x - x, o.y - y) < 2.5 * M)
            expect(s - o.s, `${who} after ${o.who}`).toBeGreaterThan(30)
        last.set(square, [
          ...there.filter(
            (o) => o.who !== who || Math.hypot(o.x - x, o.y - y) > M,
          ),
          { s, who, x, y },
        ])
      }
    }
  }
})

test('places near a track are found without looking at all of it', () => {
  const track = new Track(real.loops![0], true)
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

const PLATFORMS = {
  Mühlhausen: [
    { x: 1101 * M, y: 1119 * M },
    { x: 1101 * M, y: 1130 * M },
  ],
  Uelzen: [
    { x: -77 * M, y: 1295 * M },
    { x: -77 * M, y: 1305 * M },
  ],
  Unna: [{ x: -2277 * M, y: 1227 * M }],
  'Mühlhausen Nord': [
    { x: 717 * M, y: 132 * M },
    { x: 717 * M, y: 144 * M },
  ],
}

test('a player in any train gets round to where they got in, and can get off at each stop', () => {
  const t = trains(real),
    trips = new Set<string>()
  for (const [from, spots] of Object.entries(PLATFORMS))
    for (const man of spots) {
      const lines = new Set<number>()
      for (let s = 0; s < PERIOD; s += 1) {
        t.update(START + s, nobody)
        expect(t.at(man)).toBe(from)
        const seat = t.boards(man)
        if (!seat || lines.has(seat.line)) continue
        lines.add(seat.line)
        expect(t.stop(seat)).toEqual({ name: from, open: true })
        const stops = [from]
        let last = t.ride(seat)
        for (let more = 0.25; more <= PERIOD; more += 0.25) {
          t.update(START + s + more, nobody)
          const at = t.ride(seat),
            { name, open } = t.stop(seat)
          expect(t.carries(at.x, at.y)).toBe(true)
          expect(Math.hypot(at.x - last.x, at.y - last.y)).toBeLessThan(95)
          last = at
          if (!open) {
            expect(t.exit(seat, always)).toBeNull()
            continue
          }
          expect(t.at(t.exit(seat, always)!)).toBe(name)
          if (stops.at(-1) !== name) stops.push(name)
        }
        // The train to Unna stops in Uelzen on its way.
        expect(stops.slice(1, seat.line === SHUTTLE ? 3 : 2)).toContain(seat.to)
        trips.add(stops.slice(0, 4).join(' > '))
      }
      expect(lines.size).toBeGreaterThan(0)
    }
  expect([...trips]).toEqual(
    expect.arrayContaining([
      'Mühlhausen > Uelzen > Mühlhausen Nord > Mühlhausen',
      'Mühlhausen > Mühlhausen Nord > Uelzen > Mühlhausen',
      'Mühlhausen > Mühlhausen Nord > Mühlhausen',
      'Mühlhausen > Uelzen > Unna > Uelzen',
      'Unna > Uelzen > Mühlhausen > Uelzen',
    ]),
  )
})

test('the train to Unna turns round without a jerk, and everyone keeps their place', () => {
  const t = trains(real),
    shuttle = () => t.running.find(({ key }) => key.startsWith(`${SHUTTLE},`))!,
    man = PLATFORMS.Unna[0]
  let last: { key: string; from: number; to: number } | undefined,
    seat: ReturnType<Trains['boards']> = null,
    there = 0,
    turns = 0
  for (let s = 0; s < 2 * PERIOD; s += 0.1) {
    t.update(START + s, nobody)
    const { key, track, head, train } = shuttle(),
      [front] = track.point(head),
      [back] = track.point(head - train.long),
      now = { key, from: Math.min(front, back), to: Math.max(front, back) }
    if (last) {
      // Both ends are where they were, whichever of them is the front.
      expect(Math.abs(now.from - last.from)).toBeLessThan(42)
      expect(Math.abs(now.to - last.to)).toBeLessThan(42)
      if (last.key !== key) turns++
    }
    last = now
    const before: typeof seat = seat
    seat ??= t.boards(man)
    if (!seat) continue
    const { x } = t.ride(seat)
    if (!before) there = x
    // Whoever gets in before the turn sits at the same place after it.
    if (t.stop(seat).name === 'Unna' && t.stop(seat).open)
      expect(Math.abs(x - there)).toBeLessThan(1)
  }
  expect(turns).toBe(4)
  expect(seat).not.toBeNull()
})

test('the board counts down to the trains that leave', () => {
  const t = trains(real)
  for (let s = 0; s < PERIOD; s += 7) {
    t.update(START + s, nobody)
    const to = (name: string) =>
      t
        .departures(name)
        .map((d) => d.to)
        .sort()
    expect(to('Mühlhausen Nord')).toEqual([
      'Mühlhausen',
      'Mühlhausen',
      'Uelzen',
    ])
    expect(to('Mühlhausen')).toEqual([
      'Mühlhausen Nord',
      'Mühlhausen Nord',
      'Uelzen',
      'Unna',
    ])
    expect(to('Uelzen')).toEqual([
      'Mühlhausen',
      'Mühlhausen',
      'Mühlhausen Nord',
      'Unna',
    ])
    expect(to('Unna')).toEqual(['Mühlhausen'])
    // From one station to the next nobody waits much longer than half a period.
    const north = t
        .departures('Mühlhausen')
        .filter((d) => d.to === 'Mühlhausen Nord'),
      apart = north[1].seconds - north[0].seconds
    expect(Math.max(apart, PERIOD - apart)).toBeLessThan(150)
    for (const name of Object.keys(PLATFORMS))
      for (const { seconds } of t.departures(name)) {
        expect(seconds).toBeGreaterThan(0)
        expect(seconds).toBeLessThanOrEqual(PERIOD)
      }
  }
})

test('whoever stands beside the track is not in the train', () => {
  const t = trains(real)
  t.update(START + 30, nobody)
  const { x, y } = t.ride({ line: 0, behind: 180, turns: 0 })
  expect(t.carries(x, y)).toBe(true)
  expect(t.carries(x + 15, y + 15) && t.carries(x - 15, y + 15)).toBe(false)
})

test('a train brakes before it stands, and only where it stops', () => {
  const t = trains(real),
    heard: string[] = []
  for (let s = 0; s < PERIOD; s += 0.05) {
    t.update(START + s, null)
    for (const { x, y, stands } of t.brakes)
      if (t.station(x, y) === 'Unna') heard.push(stands ? 'stands' : 'brakes')
  }
  expect(heard).toEqual(['brakes', 'stands'])
})
