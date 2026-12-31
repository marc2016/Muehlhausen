import type { Drive } from './drive'
import { lifted } from './rider'
import { type Boot, pair, step } from './skates'

/** For the frozen lake only; `Fleet` keeps them there. */
export const ICESKATES: Drive = {
  length: 14,
  width: 8,
  speed: 175,
  offroad: 175,
  power: 90,
  radius: 14,
  light: true,
}

/** A white boot on a blade of steel */
const boot: Boot = (x, z) => {
  if (z < 0 || x < -2.8 || x > 4) return undefined
  if (z < 1) return 'steel'
  if (z < 1.8)
    return Math.abs(Math.abs(x - 0.6) - 1.8) < 0.5 ? 'steel' : undefined
  if (x < -2.4 || x > 3.6) return undefined
  if (z < 2.4) return 'black'
  if (z < 4.6) return 'white'
  return z < 7.4 && x < 1.4 ? (z > 6.6 ? 'paint' : 'white') : undefined
}

export const iceskates = pair(boot)

const still = step([0, 0], [0, 0], boot)

/** Longer strides than on wheels, with a glide in between */
export const sliding = [
  step([3, 0], [-6, 3], boot),
  still,
  step([-6, 3], [3, 0], boot),
  still,
]
export const leaping = [2, 5, 7, 8, 7, 5, 2].map((by) => lifted(still, by))
