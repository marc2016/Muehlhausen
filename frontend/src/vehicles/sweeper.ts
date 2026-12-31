import type { Drive } from './drive'
import type { Model, Tones } from './model'
import { model, wheel } from './parts'

export const SWEEPER: Drive = {
  length: 60,
  width: 24,
  speed: 95,
  offroad: 45,
  power: 60,
  radius: 40,
}

/** Where its two round brushes turn: along and beside the middle, and how large. */
export const BRUSH = { at: 23, side: 9.5, size: 6 }
/** Where its yellow lights are: along and above the middle. */
export const SWEEPER_LIGHTS: [number, number] = [14, 27]
/** The brushes are drawn in so many steps. */
const TURNS = 3

const { abs, atan2, hypot, PI } = Math

/** A round brush that leans on the ground; its bristles are striped. */
const brush = (x: number, b: number, z: number, turn: number, up: number) => {
  const dx = x - BRUSH.at,
    dy = b - BRUSH.side,
    r = hypot(dx, dy),
    h = z - up
  if (h < 0) return undefined
  if (h < 2.2 && r < BRUSH.size - h * 0.9) {
    const part = (atan2(dy, dx) / PI) * 6 + 12 + (turn * 2) / TURNS
    return r > 2.4 && part % 2 < 1 ? 'bristle' : 'fibre'
  }
  if (h < 3.6 && r < 3) return 'chrome'
  // The arm that carries it
  return h < 5.4 && r < 1.3 ? 'black' : undefined
}

/**
 * A street sweeper: two brushes in front, a mouth that sucks up the dirt
 * between the wheels, and a tank for it behind the cabin.
 */
const sweeper = (driven: boolean, turn = 0, up = 0): Model =>
  model(62, 32, 32, (x, y, z) => {
    const b = abs(y),
      nose = 27
    for (const at of [12, -17]) {
      const w = wheel(x, b, z, at, 4.8, 6.4, 10.2)
      if (w) return w === 'rim' ? 'chrome' : w
    }
    const low = brush(x, b, z, turn, up)
    if (low) return low
    // The mouth and the wide pipe up into the tank
    if (abs(x - 1) < 4 && b < 9 && z < 3.4 && z > 0.4 + up / 2)
      return z < 1.6 ? 'black' : 'steel'
    if (abs(x - 5.5) < 2.4 && b < 3 && z > 3 && z < 22) return 'tube'
    if (b < 6 && x > -27 && x < 22 && z > 4 && z < 6.6) return 'black'
    // Two yellow lights and the bar between them
    if (abs(x - SWEEPER_LIGHTS[0]) < 1.6 && b < 7.4 && z >= 25 && z < 27.6)
      return z < 25.7 || b < 4 ? 'black' : 'amber'
    if (x > 24 && x < 26 && b > 9.8 && b < 12 && z > 13 && z < 18)
      return 'black'
    // The tank leans back at its end; its lid is a little narrower.
    const back = -28 + (z > 19 ? (z - 19) * 0.8 : 0)
    if (x < 4 && x > back && z > 6.6 && z < 26 && b < (z > 24 ? 9 : 10.2)) {
      const side = b > 9.4,
        end = x < back + 1
      if (z > 24) return b < 4 && abs(x + 10) < 8 ? 'steel' : 'paint'
      if (end) {
        if (z < 9.4 && b > 6.4) return 'rear'
        if (z > 9.6 && z < 13.4)
          return ((z + y + 60) | 0) % 6 < 3 ? 'signal' : 'white'
        if (b < 4 && z > 7 && z < 9) return 'plate'
        // A grid for the air
        if (b < 6.5 && z > 15 && z < 19)
          return (z * 2) % 2 < 1 ? 'black' : 'seam'
      }
      if (side) {
        if (z < 9) return ((x + z + 90) | 0) % 8 < 4 ? 'signal' : 'white'
        if (z > 12 && z < 15) return 'band'
        if (abs(x + 12) < 0.4 || abs(z - 20) < 0.4) return 'seam'
      }
      return 'paint'
    }
    // Cabin: almost all glass, as the driver has to see the brushes.
    const front = nose - (z > 13 ? (z - 13) * 0.35 : 0)
    if (x < 8 || x > front || b > 9.8 || z < 5 || z >= 25) return undefined
    if (z < 6.4) return 'black'
    if (z > 23) return 'paint'
    const ahead = x > front - 1,
      side = b > 9.2
    if (z > 11.5) {
      if ((ahead && b > 8.8) || (side && (x < 9.6 || abs(x - 17) < 0.5)))
        return side && x < 9.6 ? 'paint' : 'black'
      if (driven && z < 20.5) {
        const head = z > 16 ? (z > 18.8 ? 'hair' : 'skin') : 'shirt'
        if (ahead && b < 3) return head
        if (side && x > 13 && x < 18.4)
          return head === 'skin' && x < 14.4 ? 'hair' : head
      }
      if (ahead || side) return z > 20.6 ? 'glint' : 'glass'
      return 'paint'
    }
    if (ahead) {
      if (b > 5.4 && b < 8.8 && z > 7.6 && z < 10) return 'lamp'
      if (b < 3.4 && z > 7 && z < 9) return 'plate'
    }
    if (side && abs(x - 9.6) < 0.4) return 'seam'
    return side && z > 9.4 ? 'band' : 'paint'
  })

export const SWEEPERS = {
  empty: sweeper(false, 0, 1),
  driven: Array.from({ length: TURNS }, (_, turn) => sweeper(true, turn)),
}

export const SWEEPER_TONES: Record<string, Tones> = {
  paint: ['#ff9a3c', '#ee7414', '#b04e0a'],
  seam: ['#b04e0a', '#b04e0a', '#8a3c06'],
  band: ['#ffffff', '#f0eee8', '#c8c6c0'],
  signal: ['#f0503a', '#d42a20', '#9a1c16'],
  bristle: ['#ffd24a', '#e8b030', '#b07a1c'],
  fibre: ['#6a5230', '#54401f', '#3e2f16'],
  // A bright jacket
  shirt: ['#f2f05a', '#e0dc3a', '#b4b024'],
}
