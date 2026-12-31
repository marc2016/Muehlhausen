import type { Tones } from './model'
import { model } from './parts'

const { abs, hypot, max, min } = Math

/** How near a point is to a line in the plane of the boom. */
const bone = (
  x: number,
  z: number,
  [x0, z0, x1, z1]: [number, number, number, number],
) => {
  const u = x1 - x0,
    v = z1 - z0,
    t = max(0, min(1, ((x - x0) * u + (z - z0) * v) / (u * u + v * v)))
  return hypot(x - x0 - u * t, z - z0 - v * t)
}

export const DIGGER_TONES: Record<string, Tones> = {
  paint: ['#ffcf4a', '#f0ae24', '#b87c14'],
  track: ['#5a5866', '#34323c', '#26242c'],
}

/** An excavator on tracks with its bucket on the ground. */
export const digger = model(120, 34, 66, (x, y, z) => {
  const b = abs(y)
  if (b > 8 && b < 15 && z < 9) {
    const end = 20 - max(0, 2.5 - z) - max(0, z - 7) * 2
    if (abs(x) < end)
      return abs(x) < 16 && z > 3 && z < 6.4 && b > 14 ? 'chrome' : 'track'
  }
  if (b < 6 && abs(x) < 7 && z >= 5 && z < 10) return 'black'
  // The body with its weight at the back and slits for the engine
  if (z > 10 && z < 20 && x > -23 && x < 12 && b < 13)
    if (hypot(max(0, -x - 17), max(0, b - 9)) < 5.5) {
      if (x < -21.5) return 'black'
      const slit = z > 18.6 && x < -6 && b < 9 && (x + 40) % 3 < 1
      return slit ? 'black' : 'paint'
    }
  // The cabin beside the boom
  if (y < -1 && y > -12.5 && x > -4 && x < 11.5 && z >= 20 && z < 36) {
    const post = (x > 9.6 || x < -2.4) && (y < -11 || y > -2.4)
    return z > 34 || z < 22 || post ? 'paint' : 'glass'
  }
  if (y > 1.4 && y < 6.4) {
    if (bone(x, z, [8, 15, 27, 48]) < 3.4 || bone(x, z, [27, 48, 40, 44]) < 3)
      return 'paint'
    if (y > 2.4 && y < 5.4 && bone(x, z, [41, 47, 50, 16]) < 2.4) return 'paint'
    if (y > 3 && y < 5 && bone(x, z, [12, 24, 24, 38]) < 5) return 'chrome'
  }
  const q = hypot(x - 48, z - 9)
  if (y > -3 && y < 10.6 && q < 8.5 && z < 13) {
    if (q > 6.8 || y < -1.8 || y > 9.4) return 'black'
    return z < 10 ? 'dirt' : undefined
  }
  return undefined
})
