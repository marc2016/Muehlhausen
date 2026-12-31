import type { Drive } from './drive'
import type { Model, Tones } from './model'
import { model, wheel } from './parts'
import { tractor } from './tractor'

const { abs, hypot, max } = Math

/** How far ahead of the middle the blade clears, and half of its width. */
export const BLADE = { truck: 37, tractor: 27, half: 14 }

export const GRITTER: Drive = {
  length: 80,
  width: 27,
  speed: 105,
  offroad: 45,
  power: 50,
  radius: 44,
}
export const SMALL_GRITTER: Drive = {
  length: 62,
  width: 27,
  speed: 95,
  offroad: 70,
  power: 60,
  radius: 32,
}

/**
 * A blade that is slanted, so that the snow goes off to the right. With `busy`
 * it pushes a heap of snow.
 */
const blade = (at: number, x: number, y: number, z: number, busy: boolean) => {
  const b = abs(y),
    front = at - y * 0.24 + (z - 5) ** 2 * 0.07
  if (b < BLADE.half && z < 9.5 && x > front - 1.5 && x < front) {
    if (z < 1.5) return 'black'
    if (b > BLADE.half - 2.5) return ((z + y) | 0) % 4 < 2 ? 'signal' : 'white'
    return b % 6 < 0.7 || z > 8.6 ? 'rib' : 'blade'
  }
  if (!busy || x < front || b > BLADE.half + 1) return undefined
  // Higher on the right, where it rolls off
  const lump = Math.sin(y * 1.1) * 0.9 + Math.sin(y * 2.7 + x) * 0.6,
    high = 5.4 + y * 0.14 + lump - (x - front) * 1.2
  return z < high ? (lump > 0.5 ? 'heap' : 'snow') : undefined
}

/** The arms that hold the blade. */
const arms = (from: number, to: number, x: number, b: number, z: number) =>
  x > from && x < to && b > 3 && b < 5 && z > 3 && z < 5.4 ? 'black' : undefined

/** The disc that throws the salt, and the chute above it. */
const spreader = (at: number, x: number, y: number, z: number) => {
  const r = hypot(x - at, y)
  if (r < 5 && z > 2.6 && z < 3.8) return r > 4 || r < 1 ? 'black' : 'chrome'
  return r < 2.4 && z >= 3.8 && z < 8 ? 'steel' : undefined
}

/** Two rotating yellow lights. */
const beacon = (at: number, roof: number, x: number, b: number, z: number) =>
  abs(x - at) < 1.7 && abs(b - 5.5) < 1.7 && z >= roof && z < roof + 2.6
    ? z < roof + 0.6
      ? 'black'
      : 'amber'
    : undefined

/** The large truck: a blade in front and a hopper full of salt behind. */
export const gritter = (busy: boolean, driven = true): Model =>
  model(84, 31, 30, (x, y, z) => {
    const b = abs(y),
      end = 30
    for (const at of [20, -12, -22]) {
      const w = wheel(x, b, z, at, 5, 6.6, 10.4)
      if (w) return w === 'rim' ? 'chrome' : w
    }
    const low =
      blade(38, x, y, z, busy) ??
      arms(26, 38, x, b, z) ??
      spreader(-35, x, y, z) ??
      beacon(22, 23.5, x, b, z)
    if (low) return low
    if (b < 5 && x > -31 && x < end - 2 && z > 4 && z < 7) return 'black'
    if (x > end - 6 && x < end - 4 && b > 9.8 && b < 12 && z > 12 && z < 17)
      return 'black'
    // The hopper gets narrower towards the bottom.
    if (x < 9 && x > -32 && z > 7) {
      const half = 5.5 + (z - 7) * 0.42,
        side = Math.min(half, 10.2)
      if (z < 21 && b < side) {
        const rim = b > side - 1 || x > 8 || x < -31
        if (rim) {
          if (x < -31 && z > 9 && z < 18)
            return ((z + y + 60) | 0) % 6 < 3 ? 'signal' : 'white'
          if (z > 19.4) return 'paint'
          if (b > side - 1 && z > 14.5 && z < 17.5)
            return ((x + z + 90) | 0) % 8 < 4 ? 'signal' : 'white'
          return (x + 90) % 8 < 0.9 ? 'rib' : 'steel'
        }
        const heap = 19 + 3 * (1 - (b / 9) ** 2)
        if (z < heap) return Math.sin(x * 2.1 + y * 3.3) > 0.7 ? 'heap' : 'salt'
      }
      // The heap rises above the rim.
      if (
        z >= 21 &&
        z < 18.6 + 5 * (1 - (b / 9) ** 2) * (1 - ((x + 11.5) / 21) ** 4)
      )
        return Math.sin(x * 2.1 + y * 3.3) > 0.7 ? 'heap' : 'salt'
      // The grate over it
      if (z > 21 && z < 22 && b < 10 && (abs(x - 8) < 0.6 || abs(x + 31) < 0.6))
        return 'black'
    }
    // Cabin
    if (x < 11 || x > end || b > 9.8 || z < 3.4 || z >= 23.5) return undefined
    if (z < 5.4) return 'black'
    const ahead = x > end - 1
    if (z > 12.8 && z < 20.8) {
      if (ahead) {
        if (b > 8.8) return 'black'
        if (driven && y < -2 && y > -7 && z < 19.2)
          return z < 14.8 ? 'shirt' : z > 17.4 ? 'hair' : 'skin'
        return z > 18.4 ? 'glint' : 'glass'
      }
      if (b > 9.2 && x > 16.5 && x < end - 2) {
        if (driven && y < 0 && x > 19 && x < 24.5 && z < 19.2)
          return z < 14.8 ? 'shirt' : z > 17.4 || x < 20.4 ? 'hair' : 'skin'
        return z > 18.4 ? 'glint' : 'glass'
      }
      return 'paint'
    }
    if (ahead) {
      if (b > 5.8 && b < 9 && z > 8 && z < 11) return 'lamp'
      if (b < 5.4 && z > 8 && z < 11.4)
        return ((z * 2) | 0) % 2 ? 'black' : 'seam'
    }
    if (b > 9.2 && abs(x - 16) < 0.4) return 'seam'
    return z > 9 && z < 11 && b > 9.2 ? 'white' : 'paint'
  })

const SMALL = { empty: tractor(false), driven: tractor(true) }

/** The small tractor for the same work. */
export const smallGritter = (busy: boolean, driven = true): Model =>
  model(66, 31, 32, (x, y, z) => {
    const b = abs(y),
      low =
        blade(28, x, y, z, busy) ??
        arms(16, 28, x, b, z) ??
        spreader(-26, x, y, z) ??
        beacon(-6, 27, x, b, z)
    if (low) return low
    const what = SMALL[driven ? 'driven' : 'empty'].at(x, y, z)
    if (what) return what
    // The hopper behind the cabin
    const half = 4 + max(0, z - 8) * 0.6,
      c = abs(x + 24)
    if (z > 7 && z < 17 && b < half + 3 && c < 1 + (half - 3) * 0.75) {
      if (z > 16 && b < half + 1.5) return 'salt'
      return z > 14.6
        ? 'paint'
        : x < -24 && b < 6 && z > 11
          ? ((z + y + 60) | 0) % 6 < 3
            ? 'signal'
            : 'white'
          : 'steel'
    }
    return undefined
  })

export const SERVICE: Record<string, Tones> = {
  paint: ['#ff9a3c', '#ee7414', '#b04e0a'],
  seam: ['#b04e0a', '#b04e0a', '#b04e0a'],
  rim: ['#f4f6f8', '#dfe3e8', '#b4bac4'],
  blade: ['#ffa94e', '#f58220', '#bd5a10'],
  rib: ['#c8650f', '#a9520c', '#7e3c08'],
  signal: ['#f0503a', '#d42a20', '#9a1c16'],
  salt: ['#fbfdff', '#dfe8f2', '#b9c6d6'],
  snow: ['#ffffff', '#e2edf8', '#b4c8de'],
  heap: ['#e4eefa', '#cbdaeb', '#a3b9d2'],
  // A bright jacket
  shirt: ['#f2f05a', '#e0dc3a', '#b4b024'],
}
