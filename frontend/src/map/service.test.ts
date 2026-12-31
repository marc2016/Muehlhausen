import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

import { expect, test } from 'vitest'

import { GameMap, M, type World } from './map'
import { VillageClock } from './calendar'
import { CLEAR, GAP, open } from './rounds'
import { PACE, Service, TRAINS, VEHICLES } from './service'
import { Fallen, SALT } from './streetsnow'
import { Trains } from './trains'

/** Reads a PNG with eight bits per channel, as four bytes per pixel. */
function png(file: string) {
  const data = readFileSync(file),
    width = data.readUInt32BE(16),
    height = data.readUInt32BE(20),
    size = { 0: 1, 2: 3, 6: 4 }[data[25]]!,
    parts: Buffer[] = []
  for (let at = 8; at < data.length;) {
    const long = data.readUInt32BE(at)
    if (data.toString('latin1', at + 4, at + 8) === 'IDAT')
      parts.push(data.subarray(at + 8, at + 8 + long))
    at += long + 12
  }
  const from = inflateSync(Buffer.concat(parts)),
    row = width * size,
    raw = new Uint8Array(row * height),
    out = new Uint8ClampedArray(width * height * 4).fill(255)
  for (let y = 0; y < height; y++) {
    const filter = from[y * (row + 1)]
    for (let i = 0; i < row; i++) {
      const o = y * row + i,
        a = i >= size ? raw[o - size] : 0,
        b = y ? raw[o - row] : 0,
        c = y && i >= size ? raw[o - row - size] : 0,
        p = a + b - c,
        [pa, pb, pc] = [a, b, c].map((n) => Math.abs(p - n)),
        paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      raw[o] =
        from[y * (row + 1) + 1 + i] + [0, a, b, (a + b) >> 1, paeth][filter]
    }
  }
  for (let i = 0; i < width * height; i++)
    for (let k = 0; k < size; k++) out[i * 4 + k] = raw[i * size + k]
  return out
}

const world = JSON.parse(
    readFileSync('public/map/world.json', 'utf8'),
  ) as World,
  none = new Uint8ClampedArray(0),
  map = new GameMap(
    { ...world, buildings: [], things: [], barriers: [], goals: [] },
    {
      land: none,
      edges: png('public/map/edges.png'),
      walks: none,
      heights: none,
    },
    'winter',
  ),
  trains = new Trains(map),
  closings = trains.closings(),
  { round, spacing: SPACING } = new Service(map, closings),
  PERIOD = round.period,
  always = () => true,
  indices = Array.from({ length: round.length }, (_, i) => i),
  inside = (x: number, y: number) =>
    x > 0 && y > 0 && x < map.W * M && y < map.H * M

test('the round stays on the streets', () => {
  const off = indices.filter(
    (i) =>
      inside(round.x[i], round.y[i]) &&
      map.edge(1, round.x[i], round.y[i]) > -3,
  )
  expect(off).toEqual([])
})

test('the round leads through the streets in both directions', () => {
  const line = world.streets['Mühlhausener Dorfstraße'][0]
  for (let k = 1; k < line.length; k++) {
    const [[a, b], [c, d]] = [line[k - 1], line[k]],
      x = ((a + c) / 2) * M,
      y = ((b + d) / 2) * M,
      long = Math.hypot(c - a, d - b),
      // How far each passage is to the right of the middle, seen its own way
      ways = indices
        .filter((i) => Math.hypot(round.x[i] - x, round.y[i] - y) < 24)
        .map((i) => {
          const u = Math.cos(round.angle[i]),
            v = Math.sin(round.angle[i])
          return {
            same: Math.sign((u * (c - a) + v * (d - b)) / long),
            right: (round.y[i] - y) * u - (round.x[i] - x) * v,
          }
        })
    expect(new Set(ways.map(({ same }) => same))).toEqual(new Set([1, -1]))
    expect(Math.min(...ways.map(({ right }) => right))).toBeGreaterThan(0)
  }
})

test('the round goes on without jumps, in time', () => {
  for (const i of indices.slice(1)) {
    const step = Math.hypot(
      round.x[i] - round.x[i - 1],
      round.y[i] - round.y[i - 1],
    )
    expect(step).toBeLessThan(GAP * 1.3)
    expect(round.time[i]).toBeGreaterThan(round.time[i - 1])
  }
  expect(round.time.at(-1)).toBeLessThan(PERIOD)
})

test('the vehicles drive slowly, and come by at whole rounds of the trains', () => {
  expect(PERIOD).toBe(VEHICLES * SPACING)
  expect(SPACING % TRAINS).toBe(0)
  expect(closings[0].period).toBe(TRAINS)
  const kmh = indices
    .slice(1)
    .map((i) => ((GAP / (round.time[i] - round.time[i - 1])) * 3.6) / M)
  expect(Math.max(...kmh)).toBeLessThan(33)
  expect((round.length * GAP) / PERIOD).toBeGreaterThan(PACE * 0.9)
})

test('no vehicle is on the level crossing with a train', () => {
  expect(closings).toHaveLength(1)
  expect(closings[0].busy).toHaveLength(4)
  const [c] = closings
  let crossed = 0
  for (const i of indices)
    if (Math.hypot(round.x[i] - c.x, round.y[i] - c.y) < CLEAR - 10) {
      crossed++
      expect(open(c, round.time[i], 0)).toBe(true)
    }
  expect(crossed).toBeGreaterThan(0)
})

/** A service at a moment when its first vehicle is on an open street. */
function onTheWay() {
  const service = new Service(map, closings),
    i = indices.find(
      (n) =>
        inside(round.x[n], round.y[n]) &&
        Math.abs(round.angle[n + 60] - round.angle[n - 60]) < 0.02,
    )!
  return { service, at: PERIOD * 1000 + round.time[i] }
}

test('a vehicle waits for the player, then goes on and catches up', () => {
  const { service, at } = onTheWay(),
    [v] = service.vehicles
  service.update(at, null)
  const { x, y, angle } = v.spot,
    man = { x: x + Math.cos(angle) * 150, y: y + Math.sin(angle) * 150 }
  let t = at
  const go = (seconds: number, player: typeof man | null) => {
    for (let left = seconds; left > 0; left -= 1 / 30)
      service.update((t += 1 / 30), player)
  }
  go(20, man)
  expect(v.spot.speed).toBe(0)
  const gap = Math.hypot(man.x - v.spot.x, man.y - v.spot.y)
  expect(gap).toBeGreaterThan(45)
  expect(gap).toBeLessThan(75)
  expect(service.aside([man], 1 / 30, always)).toBeNull()
  // Out of patience: it goes on, and the player has to step aside.
  go(38, man)
  let pushed = false
  for (let k = 0; k < 240 && !pushed; k++) {
    go(1 / 30, man)
    pushed = !!service.aside([man], 1 / 30, always)
  }
  expect(pushed).toBe(true)
  go(230, null)
  expect(v.late).toBe(0)
})

test('a vehicle lets a car go first, but not for ever', () => {
  const { service, at } = onTheWay(),
    [v] = service.vehicles
  service.update(at, null)
  const { x, y, angle } = v.spot,
    car = { x: x + Math.cos(angle) * 150, y: y + Math.sin(angle) * 150 }
  let t = at,
    stood = 0
  for (let k = 0; k < 20 * 30; k++) {
    service.update((t += 1 / 30), null, [car])
    if (!v.spot.speed) stood += 1 / 30
  }
  expect(stood).toBeGreaterThan(4)
  expect(stood).toBeLessThan(8)
  expect(v.spot.speed).toBeGreaterThan(0)
})

test('a vehicle stands when somebody whistles nearby', () => {
  const { service, at } = onTheWay(),
    [v] = service.vehicles
  service.update(at, null)
  const { x, y } = v.spot
  service.whistle({ x: x + 900, y }, 270, 9)
  service.update(at + 0.1, null)
  expect(v.spot.speed).toBeGreaterThan(0)
  service.whistle({ x: x + 100, y }, 270, 9)
  let t = at + 0.1
  const go = (seconds: number) => {
    for (let left = seconds; left > 0; left -= 1 / 30)
      service.update((t += 1 / 30), null)
  }
  go(8)
  expect(v.spot.speed).toBe(0)
  expect(service.out[0].speed).toBe(0)
  expect(Math.hypot(v.spot.x - x, v.spot.y - y)).toBeLessThan(20)
  go(2)
  expect(v.spot.speed).toBeGreaterThan(0)
})

test('a vehicle stops in a game with slow pictures, too', () => {
  const { service, at } = onTheWay(),
    [v] = service.vehicles
  service.update(at, null)
  const { x, y, angle } = v.spot,
    man = { x: x + Math.cos(angle) * 150, y: y + Math.sin(angle) * 150 }
  for (let t = at; t < at + 20; t += 0.7) service.update(t, man)
  expect(v.spot.speed).toBe(0)
})

test('a parked car is moved off the lane, but not one beside the street', () => {
  const { service, at } = onTheWay(),
    [v] = service.vehicles
  service.update(at, null)
  const { x, y, angle } = v.spot,
    beside = (far: number) => ({
      x: x + Math.cos(angle) * 40 - Math.sin(angle) * far,
      y: y + Math.sin(angle) * 40 + Math.cos(angle) * far,
    })
  const [dx, dy] = service.aside([beside(4)], 1 / 30, always)!
  // To the right, where it is nearer
  expect(-Math.sin(angle) * dx + Math.cos(angle) * dy).toBeGreaterThan(0)
  expect(service.aside([beside(40)], 1 / 30, always)).toBeNull()
})

/** A clock whose real time zero is a day in January, with snow of its own. */
function clock(season: 'sommer' | null = null) {
  const c = new VillageClock()
  c.setting = {
    season,
    start: Date.UTC(2027, 0, 15),
    since: 0,
    dayMinutes: 1440,
  }
  return c
}

test('snow settles on a street until it is cleared again', () => {
  const fallen = new Fallen(clock())
  // Look for a moment in the middle of a hard shower.
  let time = 0
  while (
    [0, 100, 200, 300, 400].some(
      (b) => clock().weatherOf((time - b) * 1000).snow < 0.5,
    )
  )
    time += 20
  fallen.update(time)
  expect(fallen.cover(0)).toBe(0)
  expect(fallen.cover(SALT)).toBe(0)
  const ages = [100, 200, 300, 400].map((age) => fallen.cover(age))
  expect(ages).toEqual([...ages].sort((a, b) => a - b))
  expect(ages[0]).toBeGreaterThan(0)
  expect(ages[3]).toBeGreaterThan(0.6)
  // Whoever joins later sees the same.
  const other = new Fallen(clock())
  for (let t = time - 60; t <= time; t += 7) other.update(t)
  other.update(time)
  expect(other.cover(400)).toBeCloseTo(ages[3])
})

test('no snow settles in summer', () => {
  const fallen = new Fallen(clock('sommer'))
  for (let time = 0; time < 7200; time += 300) {
    fallen.update(time)
    expect(fallen.cover(SPACING)).toBe(0)
  }
})

test('the weather that an admin chose lies on the streets, too', () => {
  const c = clock(),
    fallen = new Fallen(c),
    choose = (kind: 'schnee' | 'regen', since: number) =>
      c.hear({
        now: Date.now(),
        clock: c.setting,
        weather: { kind, since: since * 1000, until: null },
      }),
    // A long pause between two showers
    dry = (from: number) =>
      Array.from({ length: 100 }, (_, i) => from - i * 10).every(
        (t) => !c.weatherOf(t * 1000).snow,
      )
  let time = 7200
  while (!dry(time)) time += 10
  fallen.update(time)
  expect(fallen.cover(SPACING)).toBe(0)
  choose('schnee', time)
  fallen.update(time + 200)
  // Only what fell since then lies there.
  expect(fallen.cover(SPACING)).toBeCloseTo(0.45, 1)
  fallen.update(time + 600)
  expect(fallen.cover(SPACING)).toBe(1)
  choose('regen', time + 600)
  fallen.update(time + 1100)
  expect(fallen.cover(SPACING)).toBe(0)
})

test('what somebody has taken clears nothing until it is back', () => {
  const { service, at } = onTheWay(),
    [v] = service.vehicles
  service.update(at, null)
  const count = service.out.length,
    here = indices.reduce(
      (best, i) =>
        Math.hypot(round.x[i] - v.spot.x, round.y[i] - v.spot.y) <
        Math.hypot(round.x[best] - v.spot.x, round.y[best] - v.spot.y)
          ? i
          : best,
      0,
    )
  v.away = true
  expect(service.out).toHaveLength(count - 1)
  for (let t = 0; t < 20; t++) service.update(at + t, null)
  // Ten seconds further on it would have been by now.
  const ahead = round.time[here] + 10
  expect(service.age(ahead)).toBeGreaterThan(60)
  v.away = false
  expect(service.out).toHaveLength(count)
  expect(service.age(ahead)).toBeGreaterThan(60)
  for (let t = 20; t < 30; t++) service.update(at + t, null)
  expect(service.age(round.time[here] + 25)).toBeLessThan(10)
})
