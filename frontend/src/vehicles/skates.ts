import type { Drive } from './drive'
import type { Model } from './model'
import { LEGS, lifted, ridden } from './rider'

/** Faster than a sprint, but only on hard ground; a little nimbler than a skateboard. */
export const SKATES: Drive = {
  length: 14,
  width: 8,
  speed: 150,
  offroad: 45,
  power: 110,
  radius: 12,
  light: true,
}

/** What is `x` in front of the heel and `z` above the lowest point of a boot. */
export type Boot = (x: number, z: number) => string | undefined
/** On a row of wheels */
const boot: Boot = (x, z) => {
  if (z < 0 || x < -2.4 || x > 3.6) return undefined
  if (z < 1.5) return ((x + 2.4) % 2) - 1 < 0.5 ? 'wheel' : 'black'
  if (z < 2) return 'black'
  if (z < 3.6) return 'paint'
  return z < 5 && x < 1.4 ? (z > 4.4 ? 'white' : 'paint') : undefined
}

const size = { length: 24, width: 22, height: 30 }

/** One skate after the other pushes off to the back. */
const step = (left: [number, number], right: [number, number]): Model =>
  ridden(
    size,
    (x, y, z) => {
      const b = Math.abs(y),
        [fx, fz] = y < 0 ? left : right
      // As wide as the feet, which would stick out of it
      return b > 0.8 && b < 4.4 ? boot(x - fx, z - fz) : undefined
    },
    {
      x: 0,
      // The legs are as long as on foot, only the wheels are added.
      z: LEGS + 2,
      feet: [
        [left[0], left[1] + 1.6],
        [right[0], right[1] + 1.6],
      ],
    },
  )

/** Two empty skates side by side. */
export const pair = (on: Boot): Model => ({
  length: 14,
  width: 12,
  height: 10,
  at: (x, y, z) => {
    const b = Math.abs(y)
    return b > 0.9 && b < 3.7 ? on(x, z) : undefined
  },
})
export const skates = pair(boot)

const still = step([0, 0], [0, 0])

export const gliding = [
  step([2, 0], [-4, 1.5]),
  still,
  step([-4, 1.5], [2, 0]),
  still,
]
/** The way up and down of a jump. */
export const hopping = [2, 5, 7, 8, 7, 5, 2].map((by) => lifted(still, by))
