import type { Drive } from './drive'
import type { Crop } from '../farm/fields'
import type { Model } from './model'

/** The eye of the drawbar is `eye` in front of the middle, the axle at it. */
export const TRAILER: Drive = {
  length: 46,
  width: 20,
  speed: 0,
  offroad: 0,
  power: 0,
  radius: 1,
  eye: 34,
}

const chassis = (x: number, b: number, z: number) => {
  for (const at of [-6, 6]) {
    const r = Math.hypot(x - at, z - 5)
    if (r < 5 && b > 6 && b < 10)
      return r < 2.4 && b > 9.4 ? 'rim' : ('tyre' as const)
  }
  // The drawbar is a narrow triangle.
  if (x > 20 && x < 34.5 && z > 4.5 && z < 6.5)
    return Math.abs(b - Math.max(0, (32 - x) * 0.45)) < 1 ? 'black' : undefined
  if (x < -22 && x > -23.2 && b > 6 && b < 9 && z > 8 && z < 10) return 'rear'
  return b < 6.5 && Math.abs(x) < 22 && z > 5 && z < 8 ? 'black' : undefined
}

/** How loose goods look: mostly the first tone, and some of the second. */
export const GOODS = {
  grain: ['grain', 'husk'],
  maize: ['grass', 'herb'],
  beets: ['dung', 'straw'],
  grass: ['grass', 'herb'],
  straw: ['straw', 'husk'],
} as const satisfies Record<Crop, unknown>
/** A load is seen in so many steps. */
export const STEPS = 4

/** An open box with so much of something in it. */
export const tipper = (step = 0, crop: Crop = 'grain'): Model => ({
  length: 70,
  width: 22,
  height: 22,
  at(x, y, z) {
    const b = Math.abs(y),
      a = Math.abs(x)
    if (a < 23 && b < 10 && z >= 9.5 && z < 19) {
      if (a > 22 || b > 9)
        return z > 18 || a % 7.5 < 0.7 || (a > 22 && b > 9) ? 'seam' : 'paint'
      if (!step) return z < 10.5 ? 'black' : undefined
      // The load is a low heap.
      const top =
        10 + step * 1.5 + 3.5 * (1 - (x / 23) ** 2) * (1 - (y / 10) ** 2)
      return z < top
        ? GOODS[crop][((x * 2 + y * 6) | 0) % 5 ? 0 : 1]
        : undefined
    }
    if (step === STEPS && a < 20 && b < 7 && z >= 19 && z < 19.4)
      return GOODS[crop][0]
    return chassis(x, b, z)
  },
})

/** So many bales have room on a trailer. */
export const BALES = 3

/** A flat trailer with round bales. */
export const bales = (count = 0, crop: Crop = 'straw'): Model => ({
  length: 70,
  width: 22,
  height: 24,
  at(x, y, z) {
    const b = Math.abs(y),
      a = Math.abs(x)
    if (a < 23 && b < 10 && z >= 8 && z < 10)
      return b > 9 || a > 22 ? 'paint' : 'wood'
    if (a > 21.5 && a < 23 && b < 9.5 && z < 19 && z >= 10)
      return b % 4 < 1 || z > 18 ? 'paint' : undefined
    for (const at of [-14, 0, 14].slice(0, count)) {
      const r = Math.hypot(x - at, z - 16.5)
      if (r < 6.6 && b < 9.2)
        return b > 8.6 && ((r * 1.2) | 0) % 2
          ? 'husk'
          : r > 5.8 && b % 3 < 0.6
            ? 'husk'
            : GOODS[crop][0]
    }
    return chassis(x, b, z)
  },
})
