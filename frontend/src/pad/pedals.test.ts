import { expect, test } from 'vitest'

import { BICYCLE } from '../vehicles/bicycle'
import { CAR } from '../vehicles/car'
import { drive, type Ground, type Motion } from '../vehicles/drive'
import { pedals } from './pedals'

const open: Ground = { blocked: () => false, road: () => true }

function go(
  at: Motion,
  size: typeof CAR,
  stick: [number, number],
  pedal: 'gas' | 'brake',
  seconds: number,
) {
  for (let i = 0; i < seconds * 60; i++) {
    const [x, y] = pedals(
      at,
      !!size.light,
      ...stick,
      pedal === 'gas',
      pedal === 'brake',
    )
    drive(open, at, size, x, y, 1 / 60)
  }
}
const start = (angle = 0.7): Motion => ({ x: 0, y: 0, angle, speed: 0 })

test('leaves the joystick alone without a pedal', () => {
  expect(pedals(start(), false, 0.3, -0.4, false, false)).toEqual([0.3, -0.4])
})

test('gas alone goes straight on at full speed', () => {
  const car = start()
  go(car, CAR, [0, 0], 'gas', 4)
  expect(car.speed).toBeCloseTo(CAR.speed)
  expect(car.angle).toBeCloseTo(0.7)
})

test('gas goes forwards even if the joystick points behind', () => {
  const car = start(0)
  go(car, CAR, [-1, 0.1], 'gas', 1)
  expect(car.speed).toBeGreaterThan(0)
  go(car, CAR, [-1, 0.1], 'gas', 5)
  expect(Math.cos(car.angle)).toBeLessThan(-0.9)
})

test('gas ends going backwards', () => {
  const car = { ...start(0), speed: -60 }
  go(car, CAR, [0, 1], 'gas', 1)
  expect(car.speed).toBeGreaterThan(0)
})

test('the brake stops a car and then goes straight back', () => {
  const car = { ...start(0), speed: CAR.speed }
  go(car, CAR, [1, 0], 'brake', 0.2)
  expect(car.speed).toBeGreaterThan(0)
  go(car, CAR, [1, 0], 'brake', 3)
  expect(car.speed).toBeLessThan(0)
  expect(car.angle).toBeCloseTo(0)
})

test('going back the rear turns to where the joystick points', () => {
  const car = start(0)
  go(car, CAR, [0, 1], 'brake', 2)
  expect(car.speed).toBeLessThan(0)
  expect(car.y).toBeGreaterThan(5)
})

test('the brake stops a bicycle without turning it around', () => {
  const bicycle = { ...start(0), speed: BICYCLE.speed }
  go(bicycle, BICYCLE, [-1, 0], 'brake', 2)
  expect(bicycle.speed).toBe(0)
  expect(bicycle.angle).toBeCloseTo(0)
})
