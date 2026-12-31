import type { Drive } from './drive'
import type { Model } from './model'

export const CAR: Drive = {
  length: 42,
  width: 19,
  speed: 200,
  offroad: 95,
  power: 130,
  radius: 34,
}

/** A small hatchback; `driven` shows the player behind the glass. */
const car = (driven: boolean): Model => ({
  length: 44,
  width: 21,
  height: 18,
  at(x, y, z) {
    const a = Math.abs(x),
      b = Math.abs(y)
    // Wheels
    const r = Math.hypot(a - 13, z - 4)
    if (r < 4 && b > 6 && b < 10.4) return b > 9.9 && r < 2 ? 'chrome' : 'tyre'
    if (r < 4.8 && b > 6) return undefined
    // Body, with round corners and a bonnet that falls to the front
    const top = x > 9 ? 11 - (x - 9) * 0.12 : x < -17 ? 10.5 : 11
    if (z > 2 && z < top && a < 21.5 && b < 10) {
      if (Math.max(0, a - 18.5) ** 2 + Math.max(0, b - 7) ** 2 > 10)
        return undefined
      if (a > 20.4) {
        if (b < 3 && z > 4 && z < 6.5) return 'plate'
        if (z < 4) return 'black'
        if (b > 5.5 && z > 6 && z < 9) return x > 0 ? 'lamp' : 'rear'
        if (x > 0 && b < 5 && z > 7 && z < 8.5) return 'black'
      }
      if (a > 19 && b > 6 && z > 6 && z < 9) return x > 0 ? 'lamp' : 'rear'
      if (z < 3.5) return 'black'
      if (b > 9.4) {
        // Doors and their handles
        if (a < 8.5 && (Math.abs(x + 3) < 0.4 || Math.abs(x - 7.5) < 0.4))
          return 'seam'
        if (z > 8 && z < 8.7 && (Math.abs(x + 1) < 1 || Math.abs(x + 6) < 1))
          return 'chrome'
      }
      if (z > top - 0.6 && x > 10 && Math.abs(b - 6) < 0.3) return 'seam'
      return 'paint'
    }
    // Mirrors
    if (x > 5.5 && x < 7.5 && b > 8.5 && b < 10.5 && z > 11 && z < 13)
      return 'paint'
    // Cabin: narrower towards the roof
    const t = (z - 11) / 6
    if (t < 0 || t > 1.1) return undefined
    const front = 10 - t * 6,
      back = -18 + t * 3.5,
      side = 9 - t * 1.4
    if (x > front || x < back || b > side) return undefined
    if (t > 0.82) return 'paint'
    const ahead = x > front - 1.2,
      behind = x < back + 1.2
    if ((ahead || behind) && b > side - 1.1) return 'paint'
    if (!ahead && !behind && (Math.abs(x + 3.5) < 0.8 || x < -13))
      return 'paint'
    // Who drives sits on the left.
    if (driven && y < 0) {
      const high = z > 14.4
      if (ahead && y < -1.5 && y > -6.5 && z > 11.6)
        return high ? 'hair' : 'skin'
      if (!ahead && y < 1 - side && x > -1.5 && x < 3.5 && z > 11.6)
        return high || x < 0.5 ? 'hair' : 'skin'
    }
    return t > 0.62 ? 'glint' : 'glass'
  },
})

export const CAR_MODELS = { empty: car(false), driven: car(true) }
