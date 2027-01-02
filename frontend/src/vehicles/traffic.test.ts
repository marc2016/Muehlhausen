import type { Scene } from 'phaser'
import { expect, onTestFinished, test, vi } from 'vitest'

import { type GameMap, M, type World } from '../map/map'
import { type Corner, corners } from '../map/passers'
import type { View } from '../map/life'
import type { TextureStore } from '../map/textures'
import { distance } from './drive'
import { Fleet } from './fleet'
import { KINDS } from './kinds'
import { Roads, Way } from './roads'
import { type Helpers, Traffic } from './traffic'

const SIZE = 100
/** The street goes round, 25 metres from the rim, with a dead end inside. */
const RING: [number, number][] = [
  [25, 25],
  [75, 25],
  [75, 75],
  [25, 75],
  [25, 25],
]

/** A village with a street eight metres wide on which cars go round. */
function village(lights: number[][] = [], helpers?: Helpers) {
  const middle = SIZE / 2,
    world = {
      streets: {
        Ring: [RING],
        Sackgasse: [
          [
            [75, 25],
            [60, 40],
          ],
        ],
      },
      buildings: [],
      things: [],
      lights,
    } as unknown as World,
    map = {
      season: 'sommer',
      left: 0,
      right: SIZE,
      W: SIZE,
      H: SIZE,
      world,
      blocked: () => false,
      tabled: () => false,
      ice: () => false,
      edge: (_: number, x: number, y: number) =>
        (Math.abs(
          Math.max(Math.abs(x / M - middle), Math.abs(y / M - middle)) - 25,
        ) -
          4) *
        M,
    } as unknown as GameMap,
    fleet = new Fleet({} as Scene, {} as TextureStore, map, world),
    alight = vi.fn(),
    net = corners(map),
    traffic = new Traffic(map, fleet, net, alight, () => 0.4, helpers),
    view = { x: 0, y: 0, w: SIZE * M, h: SIZE * M },
    run = (
      seconds: number,
      man: { x: number; y: number } | null = null,
      each: () => void = () => {},
    ) => {
      for (let t = 0; t < seconds; t += 1 / 60) {
        traffic.update(1 / 60, man, [], view, 2)
        each()
      }
    }
  return { map, net, fleet, alight, traffic, run }
}
/** The place so many metres in front of a car. */
const before = (
  { x, y, angle }: { x: number; y: number; angle: number },
  far: number,
) => ({ x: x + Math.cos(angle) * far * M, y: y + Math.sin(angle) * far * M })

/** Runs until a car is in the middle of a side of the ring. */
function straight({ traffic, run }: ReturnType<typeof village>) {
  for (let i = 0; i < 600; i++) {
    run(0.1)
    const car = traffic.cars.find(
      ({ x, y, speed }) =>
        speed > 60 &&
        (Math.abs(x / M - 50) < 6 || Math.abs(y / M - 50) < 6) &&
        x > 0,
    )
    if (car) return car
  }
  throw new Error('no car came by')
}

test('cars go round and never into a dead end', () => {
  const { map, net } = village(),
    roads = new Roads(map, net),
    end = net.find((c) => c.next.length === 1)!
  expect(roads.next.get(end)).toEqual([])
  const from = net.find((c) => c.next.includes(end))!,
    way = new Way(roads, from, roads.next.get(from)![0], 0, Math.random)
  for (let i = 0; i < 100; i++) {
    way.go(20)
    expect(way.street).not.toContain(end)
    // On the right-hand side, 9 units or more from the middle of the street.
    const { x, y, u, v } = way.ahead(0)!,
      [a, b] = way.street as [Corner, Corner],
      right = (y - a.y) * u - (x - a.x) * v
    expect(a.next).toContain(b)
    expect(right).toBeGreaterThan(5)
  }
})

test('a car stops for whoever stands on the street, and then goes on', () => {
  const all = village(),
    car = straight(all),
    man = before(car, 11)
  let nearest = Infinity
  all.run(5, man, () => {
    nearest = Math.min(nearest, distance(car, car.size, man.x, man.y))
  })
  expect(car.speed).toBe(0)
  expect(nearest).toBeGreaterThan(8)
  // Near enough for a few steps to the door.
  expect(nearest).toBeLessThan(5 * M)
  all.run(4)
  expect(car.speed).toBeGreaterThan(30)
})

test('nobody is run over who steps in front of a car at the last moment', () => {
  const all = village(),
    car = straight(all),
    man = before(car, 3.8)
  all.run(3, man, () =>
    expect(distance(car, car.size, man.x, man.y)).toBeGreaterThan(0),
  )
})

test('the driver is asked, gets out and leaves the car to the player', () => {
  const all = village(),
    { traffic, fleet, alight, run } = all,
    car = straight(all),
    man = before(car, 11)
  run(4, man)
  expect(fleet.hired.has(car)).toBe(true)
  traffic.ask(car)
  run(0.5, man)
  // First they talk.
  expect(alight).not.toHaveBeenCalled()
  expect(traffic.handed()).toBeNull()
  run(1.2, man)
  expect(alight).toHaveBeenCalledTimes(1)
  const at = alight.mock.calls[0][1]
  expect(distance(car, car.size, at.x, at.y)).toBeGreaterThan(0)
  expect(fleet.hired.has(car)).toBe(false)
  run(1, man)
  expect(traffic.handed()).toBe(car)
  expect(traffic.handed()).toBeNull()
  fleet.enter(car)
  expect(fleet.ride!.vehicle).toBe(fleet.vehicles.indexOf(car))
})

test('cars stop when they hear the whistle, but only for a while', () => {
  const all = village(),
    car = straight(all)
  expect(all.traffic.whistle({ x: car.x + 9000, y: car.y })).toBe(0)
  expect(all.traffic.whistle(car)).toBeGreaterThan(0)
  all.run(2)
  expect(car.speed).toBe(0)
  all.run(12)
  expect(car.speed).toBeGreaterThan(30)
})

test('cars drive around what is parked on the street', () => {
  const all = village(),
    { fleet, traffic } = all
  // Only one car is on its way, so that nobody comes the other way.
  const car = straight(all)
  for (const other of traffic.cars) if (other !== car) fleet.dismiss(other)
  // Not one of the buses that stand in Unna: they take up most of the street.
  const parked = fleet.vehicles.find(
      (v) => !fleet.hired.has(v) && v.x < 0 && v.kind !== 'bus',
    )!,
    at = before(car, 20)
  Object.assign(parked, at, { angle: car.angle })
  let passed = false
  for (let i = 0; i < 60 * 8; i++) {
    traffic.update(1 / 60, null, [], { x: 0, y: 0, w: 1, h: 1 }, 2)
    expect(distance(car, car.size, parked.x, parked.y)).toBeGreaterThan(5)
    const u = Math.cos(parked.angle),
      v = Math.sin(parked.angle)
    if ((car.x - parked.x) * u + (car.y - parked.y) * v > 40) passed = true
  }
  expect(passed).toBe(true)
})

test('another player can take a car that a villager drives here', () => {
  const all = village(),
    { fleet, traffic, run } = all,
    car = straight(all)
  const guest = {
    x: 300,
    y: 300,
    side: 0 as const,
    step: 0,
    ride: { vehicle: fleet.vehicles.indexOf(car), angle: 1 },
  }
  const look = { skin: '#fff', hair: '#000', hl: '#111' }
  fleet.lend(
    new Map([[7, guest]]) as never,
    () =>
      ({
        ...look,
        shirt: '#222222',
        pants: '#333333',
        shoe: '#444444',
      }) as never,
  )
  run(0.1)
  expect(traffic.cars).not.toContain(car)
  expect([car.x, car.y]).toEqual([300, 300])
})

/** Leaves cars across the whole street, in front of one that comes. */
function jammed(helpers?: Helpers) {
  const all = village([], helpers),
    { fleet, traffic } = all,
    car = straight(all)
  for (const other of traffic.cars) if (other !== car) fleet.dismiss(other)
  const left = fleet.vehicles.filter((v) => v.kind === 'car' && v.x < 0),
    at = before(car, 14),
    u = Math.cos(car.angle),
    v = Math.sin(car.angle),
    walls = left.slice(-3)
  for (const [i, wall] of walls.entries()) {
    const by = [0, -22, 22][i]
    Object.assign(wall, {
      x: at.x - v * by,
      y: at.y + u * by,
      angle: car.angle,
    })
  }
  return { ...all, car, walls }
}
const steps = (all: ReturnType<typeof jammed>, seconds: number, view: View) => {
  for (let t = 0; t < seconds; t += 1 / 60)
    all.traffic.update(1 / 60, null, [], view, 2)
}

test('somebody drives away what keeps others waiting', () => {
  const helper = { person: 2, state: 'walks' as string, release: vi.fn() },
    helpers = { find: vi.fn(() => helper), board: vi.fn() },
    all = jammed(helpers as never),
    { fleet, car, walls } = all,
    view = { x: 0, y: 0, w: SIZE * M, h: SIZE * M },
    from = walls.map(({ x, y }) => ({ x, y }))
  steps(all, 8, view)
  expect(car.speed).toBe(0)
  // At first they wait whether its driver comes back.
  expect(helpers.find).not.toHaveBeenCalled()
  steps(all, 15, view)
  expect(helpers.find).toHaveBeenCalled()
  helper.state = 'there'
  steps(all, 1, view)
  expect(helpers.board).toHaveBeenCalledWith(helper)
  expect(walls.some((w) => fleet.hired.has(w))).toBe(true)
  steps(all, 5, view)
  const gone = walls.filter(
    (w, i) => Math.hypot(w.x - from[i].x, w.y - from[i].y) > 5 * M,
  )
  expect(gone.length).toBeGreaterThan(0)
})

test('out of sight a jam dissolves without anybody', () => {
  const all = jammed(),
    { walls } = all,
    // In the middle of the ring, from where cars set out on all sides
    view = { x: 400, y: 400, w: 1, h: 1 }
  steps(all, 9, view)
  expect(walls.every((w) => w.x > 0)).toBe(true)
  // The driver who waits is gone first, others come and meet the same.
  const { fleet, traffic } = all
  for (let i = 0; i < 60 * 240 && walls.every((w) => w.x > 0); i++)
    traffic.update(1 / 60, null, [], view, 2)
  expect(walls.some((w) => w.x < 0 || fleet.hired.has(w))).toBe(true)
})

test('long cars from both sides get past parked ones', () => {
  const { map, net, fleet, alight } = village(),
    { size } = KINDS.van
  let seed = 3
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    traffic = new Traffic(map, fleet, net, alight, random)
  for (const v of fleet.vehicles) Object.assign(v, { kind: 'van', size })
  // Half on the pavement, as at the start of the game.
  for (const [x, y, angle] of [
    [50, 22.9, 0],
    [77.1, 50, Math.PI / 2],
  ])
    fleet.vehicles.push({
      kind: 'car',
      size: KINDS.car.size,
      colour: 0,
      speed: 0,
      angle,
      x: x * M,
      y: y * M,
    })
  const stood = new Map<object, number>(),
    view = { x: 0, y: 0, w: SIZE * M, h: SIZE * M }
  let longest = 0
  for (let i = 0; i < 300 * 30; i++) {
    traffic.update(1 / 30, null, [], view, 5)
    for (const car of traffic.cars) {
      const left = car.speed ? 0 : (stood.get(car) ?? 0) + 1 / 30
      stood.set(car, left)
      longest = Math.max(longest, left)
    }
  }
  expect(longest).toBeLessThan(30)
})

/** A burst pipe on the lane of a car, so many metres in front of it. */
const burst = (car: { x: number; y: number; angle: number }, far: number) => ({
  ...before(car, far),
  angle: 0,
  speed: 0,
  size: { length: 22, width: 18 },
})

/** With some of these numbers one car stood there for minutes, half in the other lane. */
test.each([1, 29, 72, 112])(
  'cars from both sides get past a burst pipe (%i)',
  (n) => {
    // Which of the spare cars comes is drawn with this.
    let drawn = (n * 7919567 + 12345677) % 2147483647
    const draw = vi
        .spyOn(Math, 'random')
        .mockImplementation(
          () => (drawn = (drawn * 48271) % 2147483647) / 2147483647,
        ),
      { map, net, fleet, alight } = village()
    onTestFinished(() => draw.mockRestore())
    let seed = 5
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      traffic = new Traffic(map, fleet, net, alight, random),
      view = { x: 0, y: 0, w: SIZE * M, h: SIZE * M },
      // In the middle of the right-hand lane of the northern side
      hole = burst({ x: 50 * M, y: 25 * M + 16, angle: 0 }, 0)
    const passed = new Set<object>(),
      stood = new Map<object, number>()
    let longest = 0
    for (let i = 0; i < 240 * 30; i++) {
      traffic.update(1 / 30, null, [], view, 5, undefined, [hole as never])
      for (const car of traffic.cars) {
        expect(distance(car, car.size, hole.x, hole.y)).toBeGreaterThan(0)
        const left = car.speed ? 0 : (stood.get(car) ?? 0) + 1 / 30
        stood.set(car, left)
        longest = Math.max(longest, left)
        if (Math.abs(car.x - hole.x) < 10 && Math.abs(car.y - hole.y) < 60)
          passed.add(car)
      }
    }
    expect(passed.size).toBeGreaterThan(3)
    expect(longest).toBeLessThan(25)
  },
)

test('cars of every kind go back when a pipe bursts right in front of them', () => {
  const view = { x: 0, y: 0, w: SIZE * M, h: SIZE * M },
    kinds = new Set<string>(),
    // Which of the spare cars comes is drawn with this.
    draw = vi.spyOn(Math, 'random')
  for (let n = 0; n < 24; n++) {
    draw.mockReturnValue((n + 0.5) / 24)
    const all = village(),
      { fleet, traffic } = all,
      car = straight(all)
    if (kinds.has(car.kind)) continue
    kinds.add(car.kind)
    for (const other of traffic.cars) if (other !== car) fleet.dismiss(other)
    car.speed = 0
    const from = { x: car.x, y: car.y },
      u = Math.cos(car.angle),
      v = Math.sin(car.angle),
      hole = burst(car, (car.size.length / 2 + 16) / M),
      along = () => (car.x - from.x) * u + (car.y - from.y) * v
    let least = 0,
      near = Infinity
    for (let i = 0; i < 60 * 25 && along() < 90; i++) {
      traffic.update(1 / 60, null, [], view, 1, undefined, [hole as never])
      least = Math.min(least, along())
      near = Math.min(near, distance(car, car.size, hole.x, hole.y))
    }
    expect(least, car.kind).toBeLessThan(-20)
    expect(near, car.kind).toBeGreaterThan(8)
    expect(along(), car.kind).toBeGreaterThanOrEqual(90)
    expect(along(), car.kind).toBeLessThan(200)
  }
  draw.mockRestore()
  expect(kinds.size).toBeGreaterThan(8)
})
