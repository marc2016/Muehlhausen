import type { Drive } from './drive'
import type { Model } from './model'
import { lifted, rider } from './rider'

export const SKATEBOARD: Drive = {
  length: 20,
  width: 8,
  speed: 155,
  offroad: 45,
  power: 90,
  radius: 16,
  light: true,
}

const deck = (x: number, y: number, z: number) => {
  const a = Math.abs(x),
    b = Math.abs(y),
    // Nose and tail bend up.
    top = 3 + Math.max(0, a - 7) * 0.55
  if (z > top - 0.6 && z < top + 0.6 && a < 10 && b < 3.4)
    return Math.max(0, a - 7.5) ** 2 + b ** 2 > 11.6
      ? undefined
      : b > 2.7 || a > 8.6
        ? 'paint'
        : 'black'
  if (Math.hypot(a - 6, z - 1.2) < 1.3 && b > 1.6 && b < 3.2) return 'wheel'
  return a < 6.6 && a > 5.4 && b < 1.8 && z > 0.8 && z < 2.6
    ? 'chrome'
    : undefined
}

const size = { length: 24, width: 22, height: 34 }

export const skateboard: Model = { ...size, height: 8, at: deck }

const standing: Model = {
  ...size,
  at: (x, y, z) =>
    rider(x, y, z, {
      x: 0,
      z: 11.5,
      feet: [
        [-3.6, 3.6],
        [3.2, 3.6],
      ],
    }) ?? deck(x, y, z),
}

export const skating = [standing]
/** The way up and down of a jump. */
export const jumping = [3, 6, 8, 9, 8, 6, 3].map((by) => lifted(standing, by))
