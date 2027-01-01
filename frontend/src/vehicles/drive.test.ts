import { expect, test } from 'vitest'

import type { World } from '../map/map'
import { CAR } from './car'
import { BICYCLE } from './bicycle'
import {
  covers,
  distance,
  type Drive,
  drive,
  folded,
  type Ground,
  hasRoom,
  type Motion,
  type Towed,
} from './drive'
import { parked } from './parked'
import { TRACTOR } from './tractor'
import { TRAILER } from './trailer'

const open: Ground = { blocked: () => false, road: () => true }
const start = (): Motion => ({ x: 0, y: 0, angle: 0, speed: 0 })

function go(
  ground: Ground,
  car: Motion,
  dx: number,
  dy: number,
  seconds: number,
) {
  for (let i = 0; i < seconds * 60; i++) drive(ground, car, CAR, dx, dy, 1 / 60)
}

test('speeds up to its top speed and rolls to a stop', () => {
  const car = start()

  go(open, car, 1, 0, 4)
  expect(car.speed).toBeCloseTo(CAR.speed)
  expect(car.y).toBeCloseTo(0)

  go(open, car, 0, 0, 3)
  expect(car.speed).toBe(0)
})

test('is slower beside the streets', () => {
  const car = start()

  go({ ...open, road: () => false }, car, 1, 0, 4)

  expect(car.speed).toBeCloseTo(CAR.offroad)
})

test('turns in a curve, not on the spot', () => {
  const car = start()

  drive(open, car, CAR, 0, 1, 1 / 60)
  expect(car.angle).toBeLessThan(0.1)

  go(open, car, 0, 1, 3)
  expect(car.angle).toBeCloseTo(Math.PI / 2)
  expect(car.x).toBeGreaterThan(CAR.radius / 2)
})

test('brakes in the opposite direction and then goes backwards', () => {
  const car = start()
  go(open, car, 1, 0, 2)

  go(open, car, -1, 0, 0.2)
  expect(car.speed).toBeGreaterThan(0)

  go(open, car, -1, 0, 2)
  expect(car.speed).toBeLessThan(0)
  expect(car.angle).toBeCloseTo(0)
})

test('stops at a wall and gets away from it again', () => {
  const car = start(),
    wall: Ground = { ...open, blocked: (x) => x > 200 }

  go(wall, car, 1, 0, 6)
  expect(car.x + CAR.length / 2).toBeLessThanOrEqual(200)
  expect(car.x).toBeGreaterThan(150)

  go(wall, car, -1, 0, 3)
  expect(car.x).toBeLessThan(100)
})

test('backs off when it is stuck and has to turn sharply', () => {
  const car = { ...start(), x: 178, angle: -0.4 },
    wall: Ground = { ...open, blocked: (x) => x > 202 }

  go(wall, car, 0, 1, 5)

  expect(car.y).toBeGreaterThan(300)
})

test('slides along a wall that it meets at an angle', () => {
  const car = { ...start(), angle: 0.4 },
    wall: Ground = { ...open, blocked: (_x, y) => y > 60 }

  go(wall, car, Math.cos(0.4), Math.sin(0.4), 4)

  expect(car.x).toBeGreaterThan(250)
  expect(hasRoom(wall, car, CAR)).toBe(true)
})

test('does not pass over a post that is narrower than the car', () => {
  const car = start(),
    post: Ground = {
      ...open,
      blocked: (x, y) => x >= 96 && x < 104 && y >= -4 && y < 4,
    }

  go(post, car, 1, 0, 1.2)

  expect(car.x + CAR.length / 2).toBeLessThanOrEqual(96)
})

test('measures the distance from its edge', () => {
  const car = { ...start(), angle: Math.PI / 2 }

  expect(distance(car, CAR, 0, CAR.length / 2 + 5)).toBeCloseTo(5)
  expect(distance(car, CAR, CAR.width / 2 + 5, 0)).toBeCloseTo(5)
  expect(distance(car, CAR, 3, 3)).toBeLessThan(0)
})

test('covers exactly the places inside its edge, however it is turned', () => {
  for (let angle = 0; angle < 6.3; angle += 0.4) {
    const car = { x: 100, y: 50, angle, speed: 0 }
    for (let x = 40; x < 160; x += 3)
      for (let y = -10; y < 110; y += 3)
        expect(covers(car, CAR, x, y)).toBe(distance(car, CAR, x, y) <= 0)
  }
})

test('a bicycle turns around instead of going backwards', () => {
  const bicycle = start()
  for (let i = 0; i < 60; i++) drive(open, bicycle, BICYCLE, 1, 0, 1 / 60)

  for (let i = 0; i < 90; i++) {
    drive(open, bicycle, BICYCLE, -1, 0, 1 / 60)
    expect(bicycle.speed).toBeGreaterThanOrEqual(0)
  }

  expect(Math.abs(bicycle.angle)).toBeCloseTo(Math.PI)
})

test('a bicycle gets away from a wall', () => {
  const bicycle = { ...start(), x: 180 },
    wall: Ground = { ...open, blocked: (x) => x > 200 }
  for (let i = 0; i < 60; i++) drive(wall, bicycle, BICYCLE, 1, 0, 1 / 60)

  for (let i = 0; i < 180; i++) drive(wall, bicycle, BICYCLE, 0, -1, 1 / 60)

  expect(bicycle.y).toBeLessThan(-100)
})

const wheel = (
  ground: Ground,
  at: Motion,
  size: Drive,
  gas: number,
  turn: number,
  seconds: number,
  towed?: Towed,
) => {
  for (let i = 0; i < seconds * 60; i++)
    drive(ground, at, size, 0, 0, 1 / 60, towed, { gas, turn })
}

test('with the wheel gas goes to the front, wherever that is', () => {
  const car = { ...start(), angle: Math.PI / 2 }

  wheel(open, car, CAR, 1, 0, 4)
  expect(car.speed).toBeCloseTo(CAR.speed)
  expect(car.x).toBeCloseTo(0)
  expect(car.y).toBeGreaterThan(300)

  wheel(open, car, CAR, -1, 0, 3)
  expect(car.speed).toBeLessThan(0)
  expect(car.angle).toBeCloseTo(Math.PI / 2)
})

test('the wheel turns to its side, also while rolling, but not at a stand', () => {
  const car = start()
  wheel(open, car, CAR, 0, 1, 1)
  expect(car).toEqual(start())

  wheel(open, car, CAR, 1, 1, 0.5)
  const { angle } = car
  expect(angle).toBeGreaterThan(0.05)
  wheel(open, car, CAR, 0, 1, 0.3)
  expect(car.angle).toBeGreaterThan(angle)
})

test('backwards the rear goes to the side of the wheel', () => {
  const car = start()

  wheel(open, car, CAR, -1, 1, 0.8)

  expect(car.x).toBeLessThan(0)
  expect(car.y).toBeGreaterThan(0)
})

test('backwards a trailer goes to the side of the wheel and does not fold up', () => {
  const tractor = start(),
    trailer: Towed = { at: { ...start(), x: -100 }, size: TRAILER }
  wheel(open, tractor, TRACTOR, 1, 0, 1, trailer)
  const { x, y } = trailer.at

  wheel(open, tractor, TRACTOR, -1, 1, 4, trailer)

  expect(trailer.at.x).toBeLessThan(x)
  expect(trailer.at.y).toBeGreaterThan(y + 5)
  expect(folded(tractor, trailer.at)).toBe(false)
})

test('with the wheel a bicycle gets away from a wall', () => {
  const wall: Ground = { ...open, blocked: (x) => x > 200 },
    turned = { ...start(), x: 180 },
    pushed = { ...start(), x: 180 }

  wheel(wall, turned, BICYCLE, 1, 0, 1)
  wheel(wall, turned, BICYCLE, 1, -1, 1)
  wheel(wall, turned, BICYCLE, 1, 0, 2)
  expect(turned.y).toBeLessThan(-100)

  wheel(wall, pushed, BICYCLE, -1, 0, 2)
  expect(pushed.x).toBeLessThan(170)
  expect(pushed.angle).toBe(0)
})

test('cars park on the side of the garage where the street is', () => {
  const garages = Array.from({ length: 20 }, (_, i) => ({
      form: 'garage',
      x: 20 + i * 10,
      y: 40,
      w: 3,
      h: 6,
      back: i % 2,
    })),
    world = { things: [], buildings: garages } as unknown as World,
    cars = parked({ blocked: () => false, road: () => false }, world)

  const sides = garages.map((b) =>
    cars
      // Others have places of their own further south.
      .filter((v) => Math.abs(v.x / 8 - b.x - 1.5) < 1 && v.y < 800)
      .map((v) => (v.y / 8 < b.y ? 1 : 0)),
  )
  expect(sides.flat().length).toBeGreaterThan(5)
  sides.forEach((found, i) =>
    found.forEach((side) => expect(side).toBe(garages[i].back)),
  )
})
