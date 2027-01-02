import type { Look } from '../map/art'
import type { Drive } from './drive'
import { cabin, LORRY, wheels } from './lorry'
import type { Model, Tones } from './model'
import { model } from './parts'
import { clothes } from './rider'

const { abs, cos, hypot, max, sin } = Math

export const GARBAGE: Drive = { ...LORRY, length: 86, speed: 130 }

/** Who empties the bins: an orange jacket with a bright cap. */
export const LOADER: Look = {
  skin: '#d99a70',
  hair: '#3a2418',
  hl: '#5a3a28',
  shirt: '#f58220',
  pants: '#e8862c',
  shoe: '#2a2420',
  hat: '#e0dc3a',
}

/** So many trucks drive through the villages. */
export const TRUCKS = 4

/** So far behind the middle a bin stands that is about to be lifted. */
export const LIFT = 46
/** How far a bin is turned over at each step of the lift. */
const TURNS = [0, 0.75, 1.6, 2.35]
export const STEPS = TURNS.length
/** The bin hangs on this edge: behind the middle and above the ground. */
const HOOK = [-40, 14]
const BIN = { wide: 3.6, deep: 6.4, high: 13 }

/** A bin on the lift, with its lid open as soon as it is turned over. */
const lifted = (step: number, x: number, b: number, z: number) => {
  const turn = TURNS[step],
    up = step * 2,
    u = x - HOOK[0],
    v = z - HOOK[1] - up,
    // Seen from the bin, which stands upright at first
    back = -u * cos(turn) + v * sin(turn),
    h = u * sin(turn) + v * cos(turn)
  if (b > BIN.wide || back < 0) return undefined
  if (h <= 0 && h > -BIN.high && back < BIN.deep)
    return h < -BIN.high + 1.6 && back > 4 ? 'tyre' : 'bin'
  // The lid falls open.
  if (turn > 1) return back < 1.2 && h > 0 && h < 6 ? 'lid' : undefined
  return h > 0 && h < 1.6 && back < BIN.deep + 0.6 ? 'lid' : undefined
}

/**
 * The loader on the step at the rear, who holds on to a handle. His
 * materials are his own, as those of a driver are drawn behind glass.
 */
const rider = (x: number, y: number, z: number) => {
  const a = x + 43,
    c = y - 8,
    r = hypot(a, c)
  if (z > 5 && z < 12 && abs(a) < 1.8 && abs(c) < 3)
    return abs(c) < 0.4 ? undefined : z < 6.6 ? 'shoe' : 'jeans'
  if (z >= 12 && z < 19.4) {
    if (abs(a) < 2.2 && abs(c) < 3.4)
      return z > 14.6 && z < 15.8 ? 'neon' : 'coat'
    // The arm to the handle
    if (a >= 2 && a < 5 && abs(c - 2.4) < 1 && z > 16.4 && z < 18.2)
      return 'coat'
  }
  if (z >= 19.4 && z < 26 && r < 3.7)
    return z > 23.6 ? 'cap' : a < 0 && z > 21.2 ? 'mop' : 'cheek'
  return undefined
}

/**
 * A garbage truck: a round body that gets lower towards the front, and the
 * hopper with the lift behind it. `step` is that of the lift with a bin on it.
 */
const truck = (driven: boolean, rides = false, step = -1): Model => {
  const cab = cabin(driven, 24, 40, 26, 0)
  return model(110, 27, 42, (x, y, z) => {
    const b = abs(y)
    if (step >= 0) {
      const bin = lifted(step, x, b, z)
      if (bin) return bin
    }
    const c = cab(x, y, z) ?? wheels(x, b, z, [32, -10, -20])
    if (c) return c
    if (rides) {
      const man = rider(x, y, z)
      if (man) return man
    }
    // Yellow lights on the cabin and at the rear
    if (abs(x - 31) < 1.6 && b > 4 && b < 7.4 && z >= 26 && z < 28.4)
      return z < 26.6 ? 'black' : 'amber'
    if (abs(x + 31) < 1.4 && b > 6.6 && b < 9 && z >= 33 && z < 35.2)
      return z < 33.6 ? 'black' : 'amber'
    // The body, with ribs and a white stripe
    if (x > -23 && x < 22 && z >= 9 && z < 32) {
      if (hypot(max(0, b - 7), max(0, z - 28)) > 4 || b > 10.6) return undefined
      if (z < 10.4) return 'black'
      if (b > 9.8 && z < 28) {
        if (z > 15 && z < 20) return z > 16 && z < 19 ? 'band' : 'seam'
        if ((x + 90) % 9 < 1) return 'seam'
      }
      return 'paint'
    }
    // The hopper hangs out over the rear; below it slopes back to the axle.
    if (x <= -23 && x > -40 && b < 11) {
      const low = 8 + max(0, x + 31) * 0.1,
        top = x > -32 ? 33 : 33 - (-32 - x) * 1.7
      if (z > low && z < top) {
        const side = b > 10
        // The mouth, in which the rubbish is pressed
        if (!side && x < -31 && z > 13 && z > 22 - (x + 40) * 0.9)
          return x < -34 ? undefined : 'black'
        if (side) {
          if (x < -37.6 && z < 20)
            return ((z + y + 60) | 0) % 6 < 3 ? 'signal' : 'band'
          if (abs(x + 24) < 0.8) return 'seam'
          if (z > 15 && z < 20 && x > -36) return 'band'
        }
        if (x < -39 && z < 12) {
          if (b > 7.4 && z > 9) return 'rear'
          return b < 2.8 && z > 9 && z < 11 ? 'plate' : 'black'
        }
        return 'paint'
      }
    }
    // The rail of the lift, and the steps to both sides
    if (x <= -39.4 && x > -41.4 && b < 9 && abs(z - 13.4) < 0.8) return 'steel'
    if (x <= -39 && x > -46 && b > 5 && b < 11 && z > 4 && z < 5.4)
      return 'steel'
    if (x <= -38 && x > -41 && b > 9.4 && b < 10.6 && z > 5 && z < 24)
      return z > 12 ? 'steel' : undefined
    if (b < 5 && x > -39 && x < 24 && z > 5.5 && z < 9) return 'black'
    return b > 8.6 && b < 9.8 && z > 5 && z < 8 && x > -3 && x < 21
      ? 'steel'
      : undefined
  })
}

export const garbageTruck = {
  empty: truck(false),
  driven: truck(true),
  /** With the loader on the step behind. */
  manned: truck(true, true),
  /** While a bin is lifted and turned over. */
  lift: TURNS.map((_, step) => truck(true, false, step)),
}

export const GARBAGE_TONES: Record<string, Tones> = {
  ...clothes(LOADER).tones,
  paint: ['#ff9a3c', '#ee7414', '#b04e0a'],
  seam: ['#c8650f', '#c05a0c', '#8a3c06'],
  band: ['#ffffff', '#f0eee8', '#c8c6c0'],
  signal: ['#f0503a', '#d42a20', '#9a1c16'],
  rim: ['#f4f6f8', '#dfe3e8', '#b4bac4'],
  bin: ['#5b6068', '#4a4e55', '#33363c'],
  lid: ['#4a4e55', '#33363c', '#24262b'],
  coat: ['#ff9a3c', '#f07c1c', '#c05c10'],
  cheek: ['#e8b08a', '#d99a70', '#b87c54'],
  mop: ['#5a3a28', '#3a2418', '#2a1a10'],
  cap: ['#f2f05a', '#e0dc3a', '#b4b024'],
}
