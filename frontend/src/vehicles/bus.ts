import type { Drive } from './drive'
import type { Model } from './model'

export const BUS: Drive = {
  length: 92,
  width: 21,
  speed: 150,
  offroad: 45,
  power: 60,
  radius: 50,
}

/** The doors are on the right-hand side, where the bus stop is. */
const DOORS = [38, -4]

/** A regular service bus with large windows, doors and a sign in front. */
export const bus = (driven: boolean): Model => ({
  length: 96,
  width: 25,
  height: 28,
  at(x, y, z) {
    const a = Math.abs(x),
      b = Math.abs(y)
    // Wheels
    for (const at of [27, -25]) {
      const r = Math.hypot(x - at, z - 4.6)
      if (r < 4.6 && b > 7 && b < 10.9)
        return r < 2.3 && b > 10.3 ? 'chrome' : 'tyre'
      if (r < 5.5 && b > 7) return undefined
    }
    // Mirrors like the feelers of a snail
    if (x > 45 && x < 47.5 && b > 9 && b < 11.8 && z > 15 && z < 21)
      return z > 19.8 || b > 10 ? 'black' : undefined
    // Boxes on the roof
    if (z >= 25 && z < 27.5 && b < 6 && ((x > 12 && x < 30) || a < 8))
      return 'band'
    if (z < 2 || z >= 25 || a > 46 || b > 10.5) return undefined
    if (Math.max(0, a - 43.5) ** 2 + Math.max(0, b - 8) ** 2 > 7)
      return undefined
    if (z >= 24) return 'band'
    if (z < 3.5) return 'black'
    const end = a > 45 || (a > 43.5 && b > 8.5)
    if (end) return front(x, y, z, driven)
    if (b < 9.8) return 'black'
    const door = y > 0 && DOORS.some((at) => Math.abs(x - at) < 4.6)
    if (door) {
      const from = Math.abs(x - DOORS[x > 20 ? 0 : 1])
      if (from > 4 || from < 0.5 || z > 21.5) return 'black'
      return z > 19 ? 'glint' : 'glass'
    }
    if (z > 11 && z < 21.5) {
      if ((a + 3) % 10.5 < 0.9) return 'black'
      // Who drives sits on the left in front.
      if (driven && y < 0 && x > 35 && x < 40)
        return z < 13.5 ? 'shirt' : z > 17.5 || x < 36.5 ? 'hair' : 'skin'
      return z > 18.5 ? 'glint' : 'glass'
    }
    return z > 7 && z < 9.5 ? 'band' : 'paint'
  },
})

function front(x: number, y: number, z: number, driven: boolean) {
  const b = Math.abs(y)
  if (x < 0) {
    if (b > 6.5 && z > 5 && z < 9) return 'rear'
    if (b < 3 && z > 4.5 && z < 7) return 'plate'
    if (b < 7.5 && z > 13 && z < 20) return z > 18 ? 'glint' : 'glass'
    return b < 5 && z > 8.5 && z < 11 && ((z * 2) | 0) % 2 ? 'black' : 'paint'
  }
  if (b > 5.5 && b < 9 && z > 4.5 && z < 7) return 'lamp'
  if (b < 3 && z > 4.5 && z < 6.5) return 'plate'
  // The sign says where it goes, in letters of light.
  if (z > 20.5 && z < 23.5)
    return b < 7 && z > 21 && z < 23 && ((y * 2 + 40) | 0) % 4
      ? 'reel'
      : 'black'
  if (z > 9.5 && z <= 20.5) {
    if (b > 9.4) return 'black'
    if (driven && y < -2.5 && y > -7.5 && z < 18)
      return z < 13 ? 'shirt' : z > 16 ? 'hair' : 'skin'
    return z > 18.5 ? 'glint' : 'glass'
  }
  return z > 7 && z < 9.5 ? 'band' : 'paint'
}
