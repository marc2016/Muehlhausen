import type { Drive } from './drive'
import type { Model } from './model'

export const COMBINE: Drive = {
  length: 62,
  width: 36,
  speed: 75,
  offroad: 65,
  power: 40,
  radius: 34,
}

/** How far the reel has turned, in quarters of the gap between two bars. */
const TURNS = 4

const combine = (driven: boolean, turn: number): Model => ({
  length: 66,
  width: 40,
  height: 38,
  at(x, y, z) {
    const b = Math.abs(y)
    // Header: a trough as wide as the whole machine, with the reel above it
    if (x > 17 && b < 18.5) {
      if (b > 17.3 && x > 18 && x < 31 && z > 1.5 && z < 8 - (x - 18) * 0.3)
        return 'paint'
      if (x < 19.5 && z > 1.5 && z < 10) return z > 9 ? 'seam' : 'paint'
      if (z > 1.5 && z < 2.8 && x < 31) return x > 29.5 ? 'chrome' : 'black'
      const r = Math.hypot(x - 25, z - 8.5)
      if (b < 17.3 && r < 5.6) {
        if (r < 0.9) return 'chrome'
        const angle = Math.atan2(z - 8.5, x - 25) / (Math.PI * 2) + 1,
          bar = (angle * 6 + turn / TURNS) % 1
        // Bars along the width, held by a star every few units
        if (r > 4.5 && bar < 0.3) return 'reel'
        if (r <= 4.5 && bar < 0.22 && b % 8 < 0.8) return 'reel'
      }
    }
    // Wheels: high ones in front, low ones that steer at the rear
    const front = Math.hypot(x - 5, z - 9),
      rear = Math.hypot(x + 22, z - 5.5)
    if (front < 9 && b > 9 && b < 14.5)
      return front < 4.6 && b > 13.8 ? 'rim' : 'tyre'
    if (rear < 5.5 && b > 7.5 && b < 12)
      return rear < 2.8 && b > 11.3 ? 'rim' : 'tyre'
    if (b < 8 && (front < 2 || rear < 1.8)) return 'black'
    // The channel that lifts the grain from the header
    if (x > 9 && x < 19 && b < 5 && Math.abs(z - 13 + (x - 9) * 0.8) < 3)
      return 'seam'
    // Body, which falls to the rear
    const top = x > -16 ? 25 : 25 + (x + 16) * 0.7
    if (x > -29 && x < 4 && b < 11 && z > 9 && z < top) {
      if (front < 10) return undefined
      if (x < -28 && z > 11 && z < 14 && b > 7) return 'rear'
      if (b > 10.4) {
        if (z > 11 && z < 13) return 'rim'
        if (x > -24 && x < -15 && z > 14.5 && z < 18.5)
          return ((z * 2) | 0) % 2 ? 'black' : 'seam'
        if (Math.abs(x + 12) < 0.4 || Math.abs(x + 2) < 0.4) return 'seam'
      }
      return 'paint'
    }
    // Grain tank, open at the top
    if (x > -15 && x < 0 && b < 9.5 && z >= 25 && z < 30) {
      if (x < -14 || x > -1 || b > 8.5) return 'paint'
      return z < 28.5 - Math.hypot(x + 7.5, y) * 0.2 ? 'grain' : undefined
    }
    // The pipe that empties the tank lies along the left side.
    if (Math.hypot(y + 12, z - 24) < 1.5 && x > -30 && x < -2)
      return x < -28 ? 'black' : 'paint'
    // Cabin above the header
    if (x > 1 && x < 14 && b < 8.5 && z >= 17 && z < 33) {
      if (z >= 31) return 'paint'
      if (x > 13.4 || b > 8 || x < 3) {
        if (z < 19.5) return 'paint'
        if ((b > 7.4 && x > 12.9) || x < 3) return 'black'
        if (driven && z < 28 && z > 20) {
          const high = z > 25.5
          if (x > 13.4 && b < 3)
            return z < 22.5 ? 'shirt' : high ? 'hair' : 'skin'
          if (b > 8 && x > 6 && x < 11)
            return z < 22.5 ? 'shirt' : high || x < 7.5 ? 'hair' : 'skin'
        }
        return z > 28.5 ? 'glint' : 'glass'
      }
      return 'black'
    }
    // Working lights on the roof
    if (x > 12 && x < 14 && b > 4 && b < 7 && z >= 33 && z < 34.5) return 'lamp'
    return undefined
  },
})

export const COMBINE_MODELS = {
  empty: combine(false, 0),
  driven: Array.from({ length: TURNS }, (_, turn) => combine(true, turn)),
}
