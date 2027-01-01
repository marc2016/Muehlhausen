import type { Grips } from './barrow'
import type { Drive } from './drive'
import type { Model } from './model'
import { cab, model, wheel } from './parts'
import { ridden } from './rider'
import { measure, wareAt, WARES } from './wares'

const { abs, ceil, hypot, max } = Math

/** They end at the mast: the fork reaches below what stands in front of it. */
export const FORKLIFT: Drive = {
  length: 25,
  width: 17,
  speed: 78,
  offroad: 60,
  power: 110,
  radius: 15,
}
export const HEAVY_FORKLIFT: Drive = {
  length: 43,
  width: 28,
  speed: 70,
  offroad: 55,
  power: 60,
  radius: 24,
}
export const PALLET_JACK: Drive = {
  length: 24,
  width: 13,
  speed: 76,
  offroad: 62,
  power: 320,
  radius: 12,
  light: true,
}

/** How a vehicle lifts things. */
export interface Fork {
  /** The middle of the load is this far in front of its own. */
  at: number
  /** Does it take containers, or else pallets? */
  containers?: true
  /** Does it take round bales as well? */
  bales?: true
  /** The player can raise it up to this step at any time. */
  top?: number
  /** One step of it is so high; three are as high as what it carries. */
  rise: number
  /** So many can stand on each other. */
  levels: number
  /** `up` is how high the fork is; `ware` is what lies on it, or -1. */
  model(driven: boolean, up: number, ware: number): Model
}

/** The fork is this thick. */
export const THICK = 1.7

/** What lies on the fork, whose top is at `z0`. */
export const load = (
  ware: number,
  at: number,
  x: number,
  y: number,
  z: number,
  z0: number,
) => (ware < 0 ? undefined : wareAt(ware, x - at, y, z - z0))

/** Mast and fork. */
function mast(
  x: number,
  b: number,
  z: number,
  at: number,
  wide: number,
  high: number,
  up: number,
  long: number,
) {
  const d = abs(x - at),
    inner = up * 0.6
  if (d < 1.1 && b > wide - 1.3 && b < wide && z > 1 && z < high + inner)
    return z > high ? 'chrome' : 'black'
  if (
    d < 0.8 &&
    b < wide &&
    (abs(z - high + 1) < 0.8 ||
      abs(z - high * 0.55) < 0.7 ||
      (up > 4 && abs(z - high - inner + 1) < 0.8))
  )
    return 'black'
  if (d < 0.7 && b < 0.9 && z > 2 && z < high - 1 + up * 0.5) return 'chrome'
  // The carriage and the grille behind the load
  if (
    x > at + 1 &&
    x < at + 2.4 &&
    b < wide + 0.6 &&
    z > up + 1.5 &&
    z < up + 11 &&
    (b % 3.2 < 0.8 || z < up + 3.2 || z > up + 10)
  )
    return 'black'
  return x > at + 2 &&
    x < at + long &&
    b > 2.6 &&
    b < 4.4 &&
    z > up + 0.5 &&
    z < up + THICK
    ? 'steel'
    : undefined
}

const small =
  (up: number, ware: number): Model['at'] =>
  (x, y, z) => {
    const b = abs(y),
      on = load(ware, SMALL_FORK.at, x, y, z, up + THICK)
    if (on) return on
    const m = mast(x, b, z, 9.5, 6, 25, up, 17)
    if (m) return m
    for (const [at, r] of [
      [5, 3.6],
      [-8.5, 3],
    ]) {
      const w = wheel(x, b, z, at, r, 5.6, 8.6)
      if (w) return w
    }
    // Counterweight, floor and seat
    if (
      x > -14 &&
      x < -5 &&
      b < 7.6 &&
      z > 2 &&
      z < 12 - max(0, -x - 11) * 0.8
    ) {
      if (x < -13 && b > 5 && z > 7 && z < 9) return 'rear'
      return z < 4 ? 'black' : abs(z - 8.6) < 0.35 ? 'seam' : 'paint'
    }
    if (x >= -5 && x < 8 && b < 6.5 && z > 2.2 && z < 5) return 'black'
    if (x > 6 && x < 8 && b < 6.4 && z > 4 && z < 11)
      return b > 4.6 && z > 8.6 ? 'lamp' : 'paint'
    if (x > -7 && x < -4 && b < 4 && z > 11 && z < 12.5) return 'black'
    // Steering wheel
    const round = hypot((x - 4) * 1.3, y)
    if (round > 1.6 && round < 2.6 && abs(z - 13) < 0.7) return 'black'
    if (abs(x - 5) < 0.6 && b < 0.6 && z > 5 && z < 13) return 'black'
    // The guard above the driver
    if (
      b > 6 &&
      b < 7 &&
      z > 5 &&
      z < 31 &&
      (abs(x - 7 + (z - 11) * 0.06) < 0.7 || abs(x + 10) < 0.7) &&
      !(x < 0 && z < 10)
    )
      return 'black'
    if (z >= 30 && z < 31.5 && x > -11 && x < 6.6 && b < 7.2)
      return b > 6 || x > 5.4 || x < -9.8 || (x + 20) % 3 < 1.1
        ? 'black'
        : undefined
    if (x < -8 && x > -10 && y > 4 && y < 6 && z >= 31.5 && z < 34)
      return 'amber'
    return undefined
  }

/** How high a model is with its mast and its load. */
export const tall = (own: number, mast: number, up: number, ware: number) =>
  ceil(
    max(
      own,
      mast + up * 0.6,
      up + 12,
      ware < 0 ? 0 : up + THICK + measure(ware).high + 1,
    ),
  )

/** An open one for pallets. */
export const SMALL_FORK: Fork = {
  at: 20,
  rise: measure(0).high / 3,
  levels: 3,
  model(driven, up, ware) {
    const at = small(up, ware),
      // Between the wheels at the rear and the far end of the load
      size = model(56, 20, tall(36, 26, up, ware), (x, y, z) => {
        const c = at(x, y, z)
        if (c || driven) return c
        return x > -6 && x < -4.6 && abs(y) < 4 && z > 11 && z < 18
          ? 'black'
          : undefined
      })
    return driven
      ? ridden(size, size.at, {
          x: -3,
          z: 10,
          feet: [
            [8, 5],
            [8, 5],
          ],
          hands: [3.4, 13.4],
        })
      : size
  },
}

/** The heavy one is built around a point that is so far behind its middle. */
const SHIFT = 3.5

/** The heavy one for containers, with a closed cabin. */
export const HEAVY_FORK: Fork = {
  at: 32,
  rise: measure(WARES.indexOf('container_blue')).high / 3,
  containers: true,
  levels: 3,
  model: (driven, up, ware) =>
    model(
      ware < 0 ? 84 : 86,
      ware < 0 ? 30 : 50,
      tall(44, 39, up, ware),
      (x0, y, z) => {
        const x = x0 - SHIFT,
          b = abs(y),
          on = load(ware, HEAVY_FORK.at, x0, y, z, up + THICK)
        if (on) return on
        const m = mast(x, b, z, 17, 9, 38, up, 21)
        if (m) return m
        for (const [at, r] of [
          [11, 6.2],
          [-15, 5.2],
        ]) {
          const w = wheel(x, b, z, at, r, 8.5, 14)
          if (w) return w
        }
        if (
          x > -25 &&
          x < -8 &&
          b < 12 &&
          z > 4 &&
          z < 20 - max(0, -x - 20) * 0.7
        ) {
          if (x < -24 && b > 8 && z > 12 && z < 14.5) return 'rear'
          if (x < -24 && b < 6 && z > 8 && z < 14)
            return ((z * 1.4) | 0) % 2 ? 'black' : 'seam'
          if (b > 11.3 && x < -11 && x > -20 && z > 13 && z < 18)
            return ((x * 1.5 + 90) | 0) % 2 ? 'black' : 'seam'
          return z < 6.5 ? 'black' : 'paint'
        }
        if (x >= -8 && x < 15 && b < 11 && z > 4 && z < 11)
          return z > 9.6 ? 'black' : b > 10.4 && x < 2 ? 'seam' : 'paint'
        const c = cab(driven, x, y, z, -8, 9, 8.5, 11, 36)
        if (c) return c
        if (abs(x + 11) < 1.1 && abs(y - 8) < 1.1 && z > 19 && z < 29)
          return 'chrome'
        if (abs(x + 5) < 1.2 && b < 1.2 && z >= 36 && z < 38.6) return 'amber'
        if (x > 8 && x < 9.6 && b > 5.5 && b < 8 && z > 32 && z < 34.5)
          return 'lamp'
        return undefined
      },
    ),
}

/** A pallet jack; the player pushes it by its handle. */
export const JACK_FORK: Fork = {
  at: 20,
  rise: 1,
  levels: 1,
  model: (_driven, up, ware) =>
    model(56, 18, ware < 0 ? 14 : 20, (x, y, z) => {
      const b = abs(y),
        h = z - up
      const on = load(ware, JACK_FORK.at, x, y, h, 2.2)
      if (on) return on
      if (x > 10 && x < 27 && b > 2.4 && b < 5 && h > 1 && h < 2.2)
        return 'paint'
      if (x > 23.5 && x < 26 && b > 2.8 && b < 4.6 && z <= 1.4) return 'tyre'
      if (x > 6.5 && x <= 10 && b < 5 && z > 1.4 && z < 7.5)
        return z > 5 && b < 2.4 ? 'chrome' : 'paint'
      if (hypot(x - 7.5, z - 1.8) < 1.8 && b < 2.2) return 'tyre'
      // The handle with its grips
      const along = (7 - x) / 17
      if (along > 0 && along < 1 && b < 0.8 && abs(z - 5 - along * 3) < 0.9)
        return 'black'
      if (abs(x + 10) < 0.9 && b < 4 && abs(z - 8) < 0.9)
        return b > 2 ? 'rear' : 'black'
      return undefined
    }),
}
/** Where a pallet jack is held. */
export const JACK_GRIPS: Grips = { along: -10, across: 2.8, high: 8 }
