import type { Drive } from './drive'
import { type Fork, load, tall, THICK } from './forklift'
import { cab, model, wheel } from './parts'
import { measure } from './wares'

const { abs, hypot, max } = Math

/** A tractor with four pairs of large wheels. */
export const giant = (driven: boolean) =>
  model(62, 42, 36, (x, y, z) => {
    const b = abs(y)
    for (const at of [15, -14]) {
      const w =
        wheel(x, b, z, at, 10, 7, 11.5) ?? wheel(x, b, z, at, 10, 13.5, 18)
      if (w) return w
      if (b < 13 && hypot(x - at, z - 10) < 1.8) return 'black'
      const r = hypot(x - at, z - 10)
      if (b > 6 && b < 12 && r > 10.6 && r < 11.8 && z > 14) return 'paint'
    }
    if (b < 5 && abs(x) < 27 && z > 6 && z < 12) return 'black'
    if (b < 1 && x < -26 && x > -30 && z > 6 && z < 8) return 'chrome'
    if (
      b < 6.4 &&
      x > 4 &&
      x < 28 &&
      z >= 11 &&
      z < 22.5 - max(0, x - 21) * 0.4
    ) {
      if (x > 27.2)
        return b > 3.5 && z > 15 && z < 18
          ? 'lamp'
          : b < 4 && ((z * 2) | 0) % 2
            ? 'black'
            : 'paint'
      if (b > 5.8 && x > 9 && x < 24 && z > 14 && z < 19)
        return ((x * 1.4) | 0) % 2 ? 'black' : 'seam'
      return b < 0.5 && z > 20 ? 'seam' : 'paint'
    }
    if (hypot(x - 7, y - 7.5) < 1.1 && z > 14 && z < 31) return 'chrome'
    if (b < 7 && x > -26 && x < -9 && z > 11 && z < 14.5) return 'paint'
    const c = cab(driven, x, y, z, -10, 4, 8.5, 13, 34)
    if (c) return c
    if (x > 2 && x < 4 && b > 4 && b < 7 && z >= 34)
      return z < 35.3 ? 'lamp' : undefined
    return undefined
  })
export const GIANT: Drive = {
  length: 58,
  width: 36,
  speed: 125,
  offroad: 115,
  power: 80,
  radius: 38,
  hitch: -30,
}

/** A forage harvester; `up` lifts its header. */
export const chopper = (driven: boolean, up = 0) =>
  model(76, 52, 46, (x, y, z) => {
    const b = abs(y)
    // Header for maize with pointed dividers
    if (x > 18) z -= up
    if (b < 24 && x > 18 && x < 34) {
      const p = abs(((b + 4) % 8) - 4)
      if (x < 24 && z > 2 && z < 11 - (x - 18) * 0.4)
        return b > 23 || p < 0.6 ? 'seam' : x < 20 ? 'paint' : 'black'
      if (x >= 24 && p < (34 - x) * 0.32 && z > 1 && z < 2 + (34 - x) * 0.55)
        return 'paint'
    }
    for (const [at, r, q0, q1] of [
      [6, 9.5, 8.5, 14],
      [-22, 6.5, 8, 12],
    ]) {
      const w = wheel(x, b, z, at, r, q0, q1)
      if (w) return w
    }
    if (b < 8.5 && (hypot(x - 6, z - 9.5) < 2 || hypot(x + 22, z - 6.5) < 2))
      return 'black'
    if (x > 9 && x < 19 && b < 6 && z > 4 && z < 13) return 'seam'
    const top = x < -8 ? 22 : 24
    if (x > -31 && x < 5 && b < 10.5 && z > 8 && z < top) {
      if (hypot(x - 6, z - 9.5) < 10.4 && b > 8.5) return undefined
      if (hypot(x + 22, z - 6.5) < 7.4 && b > 8) return undefined
      if (x < -30.2)
        return b > 7 && z > 14 && z < 17
          ? 'rear'
          : b < 6 && z > 11 && z < 20 && ((z * 2) | 0) % 2
            ? 'black'
            : 'paint'
      if (b > 9.9) {
        if (x < -13 && x > -27 && z > 14 && z < 20)
          return ((x * 1.5) | 0) % 2 ? 'black' : 'seam'
        if (abs(x + 11) < 0.5 || abs(x + 3) < 0.4) return 'seam'
        if (z > 11 && z < 12.4) return 'rim'
      }
      return 'paint'
    }
    const c = cab(driven, x, y, z, 1, 14, 8.5, 15, 33)
    if (c) return c
    // The spout rises behind the cabin and bends over to the left.
    if (hypot(x + 5, y) < 3 && z >= 24 && z < 27) return 'black'
    const s = -y / 24,
      arc = 37 - (s * 3.6 - 1.5) ** 2 * 1.05 + 1
    if (hypot(x + 5, y) < 2.1 && z >= 27 && z < 37) return 'paint'
    if (abs(x + 5) < 1.9 && y < 1 && y > -24 && abs(z - arc) < 1.5)
      return y < -21.5 ? 'black' : 'paint'
    return undefined
  })
export const CHOPPER: Drive = {
  length: 68,
  width: 46,
  speed: 95,
  offroad: 75,
  power: 55,
  radius: 36,
}

/** A beet harvester with a bunker full of beets. */
export const beet = (driven: boolean, up = 0) =>
  model(94, 40, 44, (x, y, z) => {
    const b = abs(y)
    for (const [at, r] of [
      [16, 8.5],
      [-12, 9.5],
      [-32, 9.5],
    ]) {
      const w = wheel(x, b, z, at, r, 9, 15)
      if (w) return w
    }
    if (b < 18 && x > 30 && x < 44) {
      z -= up
      if (z > 7 && z < 11 && x < 40) return b % 6 < 0.7 ? 'seam' : 'paint'
      if (hypot(x - 41, z - 4) < 3.6 && b % 6 > 1.5 && b % 6 < 4)
        return 'chrome'
      if (x > 32 && x < 38 && b % 6 > 2 && b % 6 < 3.4 && z < 7) return 'black'
    }
    if (b < 6 && x > 20 && x < 31 && z > 6 && z < 11) return 'black'
    if (b < 9 && x > -42 && x < 26 && z > 8 && z < 14) return 'black'
    const c = cab(driven, x, y, z, 17, 30, 9, 14, 34)
    if (c) return c
    if (x > -26 && x < 15 && b < 15.5 && z >= 17 && z < 33) {
      const slope = b < 15.5 - max(0, 22 - z) * 0.9
      if (!slope) return undefined
      const wall = x < -25 || x > 14 || b > 14.5 - max(0, 22 - z) * 0.9
      if (wall) return z > 32 || (x + 100) % 8 < 0.8 ? 'seam' : 'paint'
      const top = 27.5 + 4.5 * (1 - ((x + 5) / 20) ** 2) * (1 - (y / 15) ** 2)
      if (z < top)
        return hypot(
          ((x + 100) % 3) - 1.5,
          ((y + 100 + (((x + 100) / 3) | 0) * 1.5) % 3) - 1.5,
        ) < 1.25
          ? 'beet'
          : 'dirt'
      return undefined
    }
    if (x > -44 && x < -26 && b < 13 && z > 14 && z < 27) {
      if (x < -43.2)
        return b > 9 && z > 17 && z < 20
          ? 'rear'
          : b < 8 && ((z * 1.4) | 0) % 2
            ? 'black'
            : 'paint'
      if (b > 12.3 && x < -29 && x > -40 && z > 19 && z < 25)
        return ((x * 1.5) | 0) % 2 ? 'black' : 'seam'
      return 'paint'
    }
    return undefined
  })
export const BEET: Drive = {
  length: 88,
  width: 36,
  speed: 80,
  offroad: 65,
  power: 45,
  radius: 48,
}

/** Where the arm of a telescopic loader turns, and where the carriage of its fork is. */
const PIVOT = [-18, 20] as const
const CARRIAGE = 28
/** The first part of the arm is this long; the others come out of it. */
const FIRST = 32

/** What is at a place of the arm while its fork is `up` above the ground. */
function arm(x: number, y: number, z: number, up: number) {
  if (y <= 1.8 || y >= 6.2) return undefined
  const u = CARRIAGE - PIVOT[0],
    v = up + 7 - PIVOT[1],
    long = hypot(u, v),
    dx = x - PIVOT[0],
    dz = z - PIVOT[1],
    along = (dx * u + dz * v) / long,
    off = abs(dz * u - dx * v) / long
  if (along > -2 && along < FIRST && off < 2.2)
    return along > FIRST - 1.4 ? 'black' : 'paint'
  const second = FIRST + (long - FIRST) * 0.55,
    inner = abs(y - 4)
  if (along >= FIRST && along < second && off < 1.7 && inner < 1.8)
    return along > second - 1 ? 'black' : 'chrome'
  if (along >= second && along < long && off < 1.3 && inner < 1.4)
    return 'steel'
  // The ram that lifts it, from the frame to the end of the first part
  const ax = 2,
    az = 11,
    rx = PIVOT[0] + (u * 28) / long - ax,
    rz = PIVOT[1] + (v * 28) / long - az,
    far = hypot(rx, rz),
    at = ((x - ax) * rx + (z - az) * rz) / far
  return at > 0 &&
    at < far &&
    inner < 1 &&
    abs((z - az) * rx - (x - ax) * rz) / far < 0.9
    ? 'chrome'
    : undefined
}

/** A telescopic loader with a fork for pallets and bales. */
export const TELE_FORK: Fork = {
  at: 37,
  rise: measure(0).high / 3,
  bales: true,
  levels: 3,
  top: 12,
  model: (driven, up, ware) =>
    model(92, 26, tall(34, 0, up, ware), (x, y, z) => {
      const b = abs(y),
        on = load(ware, TELE_FORK.at, x, y, z, up + THICK)
      if (on) return on
      for (const at of [11, -12]) {
        const w = wheel(x, b, z, at, 6.6, 6.5, 11)
        if (w) return w
      }
      if (b < 7 && x > -21 && x < 18 && z > 5 && z < 11) return 'black'
      if (y > 3.5 && y < 10.5 && x > -5 && x < 4.5 && z > 5 && z < 14)
        return ((z * 2) | 0) % 3 ? 'paint' : 'seam'
      if (b < 9.5 && x > -22 && x < -5 && z > 11 && z < 16.5)
        return x < -21.2 && b > 6 && z < 14 ? 'rear' : 'paint'
      const c = cab(driven, x, y, z, -8, 6, 5, 9, 29, -4.5)
      if (c) return c
      const part = arm(x, y, z, up)
      if (part) return part
      // The carriage with its grille, and the two tines
      if (
        x > CARRIAGE - 0.5 &&
        x < CARRIAGE + 1.5 &&
        b < 8 &&
        z > up + 1 &&
        z < up + 12 &&
        (b % 3.6 < 0.9 || z < up + 3 || z > up + 10.8)
      )
        return 'black'
      return x > CARRIAGE &&
        x < 45 &&
        b > 2.6 &&
        b < 4.4 &&
        z > up + 0.4 &&
        z < up + THICK
        ? 'steel'
        : undefined
    }),
}
export const TELEHANDLER: Drive = {
  length: 56,
  width: 22,
  speed: 110,
  offroad: 90,
  power: 75,
  radius: 24,
}
