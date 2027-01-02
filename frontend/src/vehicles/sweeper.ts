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

/** One that fits through the lanes of the old town. */
export const SMALL_SWEEPER: Drive = {
  length: 43,
  width: 18,
  speed: 80,
  offroad: 45,
  power: 60,
  radius: 24,
}

/** Where its two round brushes turn: along and beside the middle, and how large. */
export const BRUSH = { at: 23, side: 9.5, size: 6 }
/** Where its yellow lights are: along and above the middle. */
export const SWEEPER_LIGHTS: [number, number] = [14, 27]
export const SMALL_SWEEPER_LIGHTS: [number, number] = [5, 25]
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

/**
 * A narrow sweeper for the old town: a round cabin almost all of glass, a short tank and
 * two brushes on arms.
 */
const small = (driven: boolean, turn = 0): Model =>
  model(48, 24, 30, (x, y, z) => {
    const b = abs(y)
    for (const at of [9, -13]) {
      const w = wheel(x, b, z, at, 3.6, 4.6, 7.6)
      if (w) return w === 'rim' ? 'chrome' : w
    }
    const dx = x - 19,
      dy = b - 6.6,
      r = hypot(dx, dy)
    if (z < 2 && r < 4.9 - z * 0.8) {
      const part = (atan2(dy, dx) / PI) * 6 + 12 + (turn * 2) / TURNS
      return r > 2 && part % 2 < 1 ? 'bristle' : 'fibre'
    }
    if (z < 3.2 && r < 2.4) return 'chrome'
    if (z < 5 && r < 1.1) return 'black'
    if (abs(x + 1) < 3 && b < 6.6 && z < 3 && z > 0.4)
      return z < 1.4 ? 'black' : 'steel'
    if (b < 5 && x > -20 && x < 17 && z > 3 && z < 5.4) return 'black'
    // One yellow light
    if (abs(x - 5) < 1.5 && b < 1.5 && z >= 23.4 && z < 26.4)
      return z < 24 ? 'black' : 'amber'
    if (x > 16.6 && x < 18.2 && b > 7.4 && b < 9.4 && z > 12 && z < 16.4)
      return 'black'
    const back = -21 + (z > 14 ? (z - 14) * 0.5 : 0)
    if (
      x < 1 &&
      x > back &&
      z > 5.2 &&
      z < 18.6 &&
      b < (z > 17.4 ? 6.8 : 7.6)
    ) {
      if (z > 17.4) return b < 3 && abs(x + 9) < 5 ? 'steel' : 'paint'
      if (x < back + 1) {
        if (z < 8 && b > 4.8) return 'rear'
        if (z > 8.4 && z < 11)
          return ((z + y + 60) | 0) % 5 < 2.5 ? 'signal' : 'white'
        if (b < 3.4 && z > 5.8 && z < 7.6) return 'plate'
      }
      if (b > 6.9) {
        if (z > 9 && z < 11.6) return 'band'
        if (abs(x + 9) < 0.4) return 'seam'
      }
      return 'paint'
    }
    // The cabin is round in front.
    const front = 18.4 - (z > 11 ? (z - 11) * 0.34 : 0) - b * b * 0.035
    if (x < 1 || x > front || b > 7.4 || z < 4.4 || z >= 23.4) return undefined
    if (z < 5.6) return 'black'
    if (z > 21.6) return 'paint'
    const ahead = x > front - 1,
      side = b > 6.8
    if (z > 10) {
      if (side && (x < 2.4 || abs(x - 10) < 0.4))
        return x < 2.4 ? 'paint' : 'black'
      if (driven && z < 19) {
        const head = z > 14.4 ? (z > 17.2 ? 'hair' : 'skin') : 'shirt'
        if (ahead && b < 2.8) return head
        if (side && x > 5 && x < 10)
          return head === 'skin' && x < 6.3 ? 'hair' : head
      }
      if (ahead || side) return z > 19 ? 'glint' : 'glass'
      return 'paint'
    }
    if (ahead && b > 3.6 && b < 6.4 && z > 6.6 && z < 9) return 'lamp'
    if (ahead && b < 2.6 && z > 6 && z < 8) return 'plate'
    return side && z > 8.4 ? 'band' : 'paint'
  })

export const SMALL_SWEEPERS = {
  empty: small(false),
  driven: Array.from({ length: TURNS }, (_, turn) => small(true, turn)),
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

/** Does it have brushes? */
export const isSweeper = (kind: string) =>
  kind === 'sweeper' || kind === 'smallSweeper'
/** Those with a yellow light that flashes while somebody drives them. */
export const FLASHING: ReadonlySet<string> = new Set([
  'sweeper',
  'smallSweeper',
  'cleaner',
])
