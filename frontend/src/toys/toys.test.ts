import { expect, test, vi } from 'vitest'

import { GameMap, M, type World } from '../map/map'
import { Marks } from '../marks/marks'
import { GATHER, type Listener, reachOf, Toys, TOYS, trackOf } from './toys'

const SIZE = 128,
  ROOM = 720

/** Water around the line of the streams, and a bridge over it from x = `bridge` on. */
function country(streams: World['streams'], bridge = Infinity, wide = SIZE) {
  const edges = new Uint8ClampedArray(wide * wide * 4)
  for (let y = 0; y < wide; y++)
    for (let x = 0; x < wide; x++) {
      const far = Math.min(
        ...streams.flatMap(([half, line]) =>
          line.slice(1).map(([c, d], i) => {
            const [a, b] = line[i],
              long = Math.hypot(c - a, d - b),
              t = Math.max(
                0,
                Math.min(
                  1,
                  ((x + 0.5 - a) * (c - a) + (y + 0.5 - b) * (d - b)) /
                    long ** 2,
                ),
              )
            return (
              Math.hypot(x + 0.5 - a - (c - a) * t, y + 0.5 - b - (d - b) * t) -
              half
            )
          }),
        ),
      )
      edges.set(
        [far, 6, Math.abs(x + 0.5 - bridge) - 2, 0].map((d) => 128 + d * 20),
        (y * wide + x) * 4,
      )
    }
  return new GameMap(
    {
      width: wide,
      height: wide,
      lowest: 50,
      start: { x: 5, y: 5 },
      land: ['meadow'],
      buildings: [],
      things: [],
      barriers: [],
      rails: [],
      railBridges: [],
      mainRoads: [],
      throughRoads: [],
      streets: {},
      places: [],
      zebras: [],
      lights: [],
      drains: [],
      goals: [],
      streams,
      pitches: [],
    },
    {
      land: new Uint8ClampedArray(wide * wide * 4),
      edges,
      walks: new Uint8ClampedArray(wide * wide).fill(248),
      heights: new Uint8ClampedArray(0),
    },
    'sommer',
  )
}
/** One stream that flows into another. */
const JOINED: World['streams'] = [
  [
    2,
    [
      [40, 20],
      [40, 84],
    ],
  ],
  [
    2,
    [
      [0, 84],
      [126, 84],
    ],
  ],
]
const listener = () =>
  ({ entered: vi.fn(), started: vi.fn(), finished: vi.fn() }) satisfies Listener

/** A game alone, with a clock that the test turns. */
function game(map: GameMap) {
  const clock = { now: 1e6 },
    marks = new Marks(
      () => {},
      () => clock.now,
    ),
    told = listener(),
    toys = new Toys(map, marks, told)
  return { clock, marks, told, toys }
}

test('a toy starts where it was put in and goes with the water, also into the next stream', () => {
  const map = country(JOINED),
    { toys, clock } = game(map)
  expect(toys.launch(0, { x: 40 * M + 5, y: 30 * M })).toBe(true)
  let [[, before]] = [...toys.swimming()]
  expect(before.x).toBeCloseTo(40 * M + 5, 0)
  expect(before.y).toBeCloseTo(30 * M, 0)
  let turned = 0
  for (let t = 0; t < 110; t += 0.1) {
    clock.now += 100
    toys.update()
    const [found] = [...toys.swimming()]
    if (!found) break
    const at = found[1]
    // No jumps, and never on land
    expect(Math.hypot(at.x - before.x, at.y - before.y)).toBeLessThan(3)
    expect(map.water(at.x, at.y)).toBeLessThan(0)
    turned = Math.max(
      turned,
      Math.abs(at.angle - Math.atan2(at.flow.y, at.flow.x)),
    )
    before = at
  }
  expect(before.x).toBeGreaterThan(100 * M)
  expect(turned).toBeGreaterThan(1)
})

test('toys keep away from the stones', () => {
  const map = country(JOINED),
    { toys, clock } = game(map)
  for (const side of [-6, 0, 6]) toys.launch(9, { x: 8 * M, y: 84 * M + side })
  const lying = [...map.stones(64 * M, 84 * M, 64 * M)]
  expect(lying.length).toBeGreaterThan(5)
  let hits = 0,
    seen = 0
  for (let t = 0; t < 100; t += 0.5) {
    clock.now += 500
    toys.update()
    for (const [, { x, y }] of toys.swimming()) {
      seen++
      if (lying.some((s) => Math.hypot(s.x - x, s.y - y) < s.big + 2)) hits++
    }
  }
  expect(hits / seen).toBeLessThan(0.03)
})

test('no part of a toy is over the bank, however crooked the stream', () => {
  const map = country([
      [
        1.7,
        [
          [4, 20],
          [40, 24],
          [52, 60],
          [90, 66],
          [124, 100],
        ],
      ],
    ]),
    { toys, clock } = game(map)
  for (const [n, x] of [8, 14, 20, 26].entries())
    toys.launch(n * 4, { x: x * M, y: 21 * M + n * 3 })
  let seen = 0
  for (let t = 0; t < 120; t++) {
    clock.now += 1000
    toys.update()
    for (const [, { x, y }] of toys.swimming()) {
      seen++
      expect(map.ashoreBy(x, y, 5, 8)).toBeLessThan(1)
    }
  }
  expect(seen).toBeGreaterThan(300)
})

test('it passes below a bridge without a jump and is there all the time', () => {
  const { toys, clock } = game(country(JOINED, 64))
  toys.launch(0, { x: 58 * M, y: 84 * M })
  let last = 58 * M
  for (let t = 0; t < 100; t++) {
    clock.now += 100
    toys.update()
    const [[, { x, seen }]] = [...toys.swimming()]
    expect(seen).toBe(1)
    expect(x - last).toBeLessThan(3)
    last = x
  }
  expect(last).toBeGreaterThan(66 * M)
})

test('two games show a toy in the same place, whenever they heard of it', () => {
  const map = country(JOINED),
    a = game(map),
    b = game(map),
    toy = { id: 7, kind: 'toy' as const, sort: 4, x: 100, y: 84 * M }
  a.marks.hear({ marks: [{ ...toy, age: 0 }], gone: [] })
  a.toys.update()
  a.clock.now += 30_000
  b.marks.hear({ marks: [{ ...toy, age: 30_000 }], gone: [] })
  b.toys.update()
  const [[, first]] = [...a.toys.swimming()],
    [[, second]] = [...b.toys.swimming()]
  expect(second.x).toBeCloseTo(first.x)
  expect(second.y).toBeCloseTo(first.y)
})

test('without a stream there is nothing to start', () => {
  const { toys, marks } = game(country(JOINED))
  expect(toys.launch(0, { x: 100 * M, y: 20 * M })).toBe(false)
  expect(marks.all()).toHaveLength(0)
  // What a newer game sent is left out.
  marks.hear({
    marks: [
      { id: 1, kind: 'toy', sort: TOYS.length, x: 80, y: 84 * M, age: 0 },
    ],
    gone: [],
  })
  toys.update()
  expect([...toys.swimming()]).toHaveLength(0)
})

test('the bank is within reach only close to the water', () => {
  const water = (x: number) => x > 130
  expect(reachOf(water, { x: 110, y: 0 }, [1, 0])!.x).toBeGreaterThan(130)
  expect(reachOf(water, { x: 80, y: 0 }, [1, 0])).toBeNull()
  expect(reachOf(water, { x: 110, y: 0 }, [-1, 0])).toBeNull()
})

test('toys at the start go together, and each player hears their place', () => {
  // Where the race is on the real map
  const map = country(
      [
        [
          2,
          [
            [715, 811.5],
            [701, 802],
            [627, 756],
            [600, 745],
          ],
        ],
      ],
      Infinity,
      ROOM + 100,
    ),
    { toys, clock, told, marks } = game(map),
    up = { x: 706 * M, y: 805.4 * M }
  toys.launch(9, up)
  expect(told.entered).toHaveBeenLastCalledWith(expect.anything(), GATHER, 0)
  clock.now += 8000
  toys.launch(1, { x: up.x + 4, y: up.y })
  expect(told.entered).toHaveBeenLastCalledWith(expect.anything(), 12, 1)
  toys.update()
  const track = trackOf(toys.streams.from(up)!.course)!,
    down = () =>
      [...toys.swimming()].map(([trip, at]) => trip.course.find(at).at)
  clock.now += 11_000
  toys.update()
  for (const at of down()) expect(at).toBeLessThan(track.start)
  expect(told.started).not.toHaveBeenCalled()
  clock.now += 1500
  toys.update()
  expect(told.started).toHaveBeenCalledOnce()
  // Too late for this race
  toys.launch(2, up)
  expect(told.entered).toHaveBeenLastCalledWith(expect.anything(), GATHER, 0)
  for (let t = 0; t < 110; t++) {
    clock.now += 1000
    toys.update()
  }
  const [a, b, c] = told.finished.mock.calls.map(([trip]) => trip)
  expect([a.rank, b.rank, c.rank]).toEqual([1, 2, 1])
  expect(a.took).toBeLessThan(b.took)
  expect(b.race!.trips).toHaveLength(2)
  expect(c.race!.trips).toHaveLength(1)
  expect(a.took).toBeGreaterThan(45)
  expect(marks.all()).toHaveLength(3)
})
