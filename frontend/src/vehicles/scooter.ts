import type { Look } from '../map/art'
import type { Drive } from './drive'
import type { Model, Tones } from './model'
import { ridden } from './rider'

/** The scooter of the pizzeria, with a box that keeps the pizza warm. */
export const SCOOTER: Drive = {
  length: 34,
  width: 12,
  speed: 170,
  offroad: 70,
  power: 120,
  radius: 18,
  light: true,
}

const { abs, hypot, max } = Math

/** A pizza of radius r, seen from above. */
const pizza = (u: number, v: number, r: number) => {
  const d = hypot(u, v),
    near = (list: number[][], far: number) =>
      list.some(([a, b]) => hypot(u - a * r, v - b * r) < r * far)
  if (d > r) return undefined
  if (d > r - 1.3) return 'crust'
  if (
    near(
      [
        [0.1, 0.5],
        [-0.5, 0.1],
        [0.45, -0.3],
        [-0.15, -0.5],
      ],
      0.2,
    )
  )
    return 'salami'
  return near(
    [
      [0.05, -0.02],
      [-0.4, 0.5],
      [0.55, 0.15],
    ],
    0.11,
  )
    ? 'basil'
    : 'topping'
}

const body: Model['at'] = (x, y, z) => {
  const b = abs(y)
  for (const at of [-9, 10]) {
    const d = hypot(x - at, z - 3.6)
    if (b < 1.5 && d < 3.6) return d < 1.7 ? 'chrome' : 'tyre'
  }
  if (
    x > 7 &&
    x < 13 &&
    b < 2.2 &&
    z > 6 &&
    z < 8 &&
    hypot(x - 10, z - 3.6) < 5
  )
    return 'paint'
  if (x > -5 && x < 7 && b < 4.2 && z > 3 && z < 4.8)
    return b > 3.4 ? 'chrome' : 'black'
  // The shield for the legs
  if (
    x > 5.6 + (z - 4) * 0.04 &&
    x < 7.6 &&
    z > 4 &&
    z < 15 &&
    b < 5 - max(0, z - 11) * 0.5
  )
    return b > 4.3 ? 'chrome' : 'paint'
  if (abs(x - 6.4) < 1 && b < 1 && z >= 15 && z < 17) return 'black'
  if (abs(x - 5.6) < 0.9 && b < 6 && z > 16 && z < 17.6)
    return b > 3.6 ? 'black' : 'chrome'
  if (x > 7 && x < 8.6 && b < 1.8 && z > 14 && z < 17.4) return 'lamp'
  // The rear with the seat
  if (
    x > -14 &&
    x < -3.4 &&
    z > 4.6 &&
    z < 11 &&
    b < 4.4 - max(0, -11 - x) * 0.6
  )
    return x < -13.2 && z > 7.6 && z < 9.6 && b < 2
      ? 'rear'
      : z > 9.9 && z < 10.6
        ? 'chrome'
        : 'paint'
  if (x > -9.5 && x < -2.6 && z >= 11 && z < 13 && b < 3.6) return 'black'
  // The box for the pizza
  if (x < -9.6 && x > -20 && b < 6.4 && z > 11.6 && z < 23) {
    if (z > 22) {
      const p = pizza(x + 14.8, y, 5)
      return p ?? 'white'
    }
    if (z > 20.6) return 'white'
    if (b > 5.6) {
      const p = pizza(x + 14.8, z - 16.2, 3.7)
      if (p) return p
    }
    if (x < -19.2) {
      const p = pizza(y, z - 16.2, 3.7)
      if (p) return p
    }
    return 'signal'
  }
  return undefined
}

const size = { length: 42, width: 16 }

export const scooter: Model = { ...size, height: 24, at: body }

export const scooting = ridden({ ...size, height: 36 }, body, {
  x: -4.5,
  z: 13,
  feet: [
    [7, 4.6],
    [7, 4.6],
  ],
  hands: [5.2, 17.2],
})

const RED: Tones = ['#f0583e', '#d83c2c', '#a02820']
export const SCOOTER_TONES: Record<string, Tones> = {
  paint: RED,
  signal: RED,
  crust: ['#e0a050', '#c88438', '#9a6024'],
  topping: ['#ffd968', '#f6c244', '#cf9a2c'],
  salami: ['#e0523a', '#c83a2a', '#98261c'],
  basil: ['#6fb04a', '#4f9034', '#3a6c26'],
}

/** Who delivers the pizza: an invented person. */
export const COURIER: Look = {
  skin: '#e8b08a',
  hair: '#3f2a20',
  hl: '#5f4030',
  shirt: '#d83c2c',
  scarf: '#fff3dc',
  pants: '#3c4250',
  shoe: '#2a2420',
}
