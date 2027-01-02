import type { Drive } from './drive'
import type { Model } from './model'
import { model, wheel } from './parts'

const { abs, hypot, max, cos, sin } = Math
type At = Model['at']

/** A cab over the engine, as on European lorries; its front is at x1. */
export const cabin =
  (
    driven: boolean,
    x0: number,
    x1: number,
    roof: number,
    spoiler: number,
  ): At =>
  (x, y, z) => {
    const b = abs(y),
      w = 10
    // Mirrors
    if (x > x1 - 3 && x < x1 - 1 && b > w && b < w + 1.8 && z > 17 && z < 23)
      return 'black'
    // The spoiler on the roof, which leads the wind over the load
    if (
      z >= roof &&
      z < roof + spoiler &&
      b < w - 0.8 &&
      x > x0 + 0.5 &&
      x < x1 - 2 - (z - roof) * 1.5
    )
      return 'paint'
    if (
      spoiler &&
      z >= roof &&
      z < roof + 1.4 &&
      x > x1 - 3 &&
      x < x1 - 1.4 &&
      b < 7 &&
      b % 3 > 1
    )
      return 'amber'
    if (x < x0 || x > x1 || b > w || z < 3 || z >= roof) return undefined
    if (x > x1 - 1.2 && b > w - 1.2) return undefined
    const ahead = x > x1 - 1,
      side = b > w - 0.7
    // Arches above the wheels
    if (hypot(x - (x1 - 8), z - 4.8) < 5.8 && b > 5) return undefined
    if (z < 5) return 'black'
    if (ahead) {
      if (z > 16 && z < 24.5) {
        if (b > 8.4) return 'black'
        if (driven && y < -2 && y > -7 && z < 22.6)
          return z < 18 ? 'shirt' : z > 21 ? 'hair' : 'skin'
        return z > 22.4 ? 'glint' : 'glass'
      }
      if (z >= 24.5 && z < 26) return 'black'
      if (b > 5.6 && b < 8.8 && z > 6 && z < 8.8) return 'lamp'
      if (b < 2.8 && z > 5 && z < 6.8) return 'plate'
      if (b < 6.4 && z > 9.4 && z < 15)
        return ((z * 2) | 0) % 3 ? 'black' : 'chrome'
    }
    if (side) {
      if (x > x1 - 8 && x < x1 - 2 && z > 16 && z < 23.5) {
        if (driven && y < 0 && x < x1 - 3 && x > x1 - 7.5 && z < 22.2)
          return z < 18 ? 'shirt' : z > 21 || x < x1 - 6.4 ? 'hair' : 'skin'
        return z > 21.8 ? 'glint' : 'glass'
      }
      if (abs(x - (x1 - 9.4)) < 0.4 && z > 6) return 'seam'
      if (z > 13.2 && z < 14.2 && x > x1 - 8.6 && x < x1 - 6.4) return 'chrome'
    }
    return 'paint'
  }
/** Clods in the soil. */
const lump = (x: number, y: number) =>
  abs(
    sin(Math.floor(x / 1.5) * 12.9898 + Math.floor(y / 1.5) * 78.233) * 43758.5,
  ) % 1
export const wheels = (x: number, b: number, z: number, at: number[]) => {
  for (const c of at) {
    const w = wheel(x, b, z, c, 4.8, 6, 10.2)
    if (w) return w
  }
  return undefined
}
const frame = (
  x: number,
  b: number,
  z: number,
  from: number,
  to: number,
  high = 9,
) => {
  if (b < 5 && x > from && x < to && z > 5.5 && z < high) return 'black'
  if (x > from - 1 && x < from + 0.6 && b < 10 && z > 5 && z < 8)
    return b > 6 ? 'rear' : b < 3 ? 'plate' : 'black'
  return undefined
}

export const LORRY: Drive = {
  length: 81,
  width: 21,
  speed: 145,
  offroad: 45,
  power: 60,
  radius: 48,
}

/** A lorry with a box and a lift at its rear. */
export const boxLorry = (driven: boolean): Model => {
  const cab = cabin(driven, 24, 40, 27, 4)
  return model(90, 26, 34, (x, y, z) => {
    const b = abs(y),
      c = cab(x, y, z) ?? wheels(x, b, z, [32, -14, -24])
    if (c) return c
    if (x > -41 && x < 22 && b < 10.6 && z >= 9.5 && z < 32) {
      if (b > 9.8 || x < -40.2 || x > 21.2 || z > 31.2) {
        if (x < -40.2)
          return z < 21
            ? abs(z - 20) < 0.5
              ? 'black'
              : 'shade'
            : b < 0.4
              ? 'shade'
              : 'white'
        if (z < 11 || (b > 9.8 && z > 30.6)) return 'shade'
        // A stripe in the colour of the cab, with a parcel as the sign
        if (b > 9.8 && z < 31) {
          const u = x + 10,
            h = z - 21
          if (abs(u) < 6 && abs(h) < 5)
            return abs(u) < 0.8 || abs(h - 1) < 0.6 ? 'log' : 'leather'
          if (z > 13.5 && z < 17) return 'paint'
        }
      }
      return 'white'
    }
    if (b > 8.6 && b < 9.8 && z > 5 && z < 8 && x > -8 && x < 22) return 'steel'
    return frame(x, b, z, -40, 24)
  })
}

export const DUMPER: Drive = {
  length: 71,
  width: 21,
  speed: 135,
  offroad: 70,
  power: 60,
  radius: 46,
}
/** So fast it goes at most while its body is up. */
export const RAISED_SPEED = 24
/** The body is drawn in so many steps between down and up, and its soil in so many. */
export const TIP_STEPS = 6
export const SOIL_STEPS = 4

/**
 * A tipper with four axles. `up` from 0 to 1 raises its body, and `soil` is how
 * much is left in it.
 */
export const dumper = (driven: boolean, up = 0, soil = 1): Model => {
  const cab = cabin(driven, 20, 36, 27, 0),
    a = up * 0.75
  return model(80, 26, up ? Math.ceil(32 + 30 * up) : 32, (x, y, z) => {
    const b = abs(y),
      c = cab(x, y, z) ?? wheels(x, b, z, [28, 17, -14, -25])
    if (c) return c
    // The body turns about its rear end.
    const dx = x + 33,
      dz = z - 10.5,
      u = dx * cos(a) + dz * sin(a) - 33,
      h = dz * cos(a) - dx * sin(a) + 10.5
    if (h >= 10.5 && u > -35 && u < 18 && b < 10.6 && h < 23) {
      // The gate at the rear hangs from its upper edge and opens.
      if (u < -34 && up) return h > 21 && h < 22.4 ? 'black' : undefined
      if (h < 11.8 || b > 9.4 || u > 16.8 || u < -34) {
        if (b > 9.4)
          return abs(((u + 90) % 8) - 4) < 0.6 || h > 21.8 ? 'seam' : 'paint'
        return h < 11.8 && u < 16.8 ? 'steel' : 'paint'
      }
      // What slides out is missing at the front first.
      const top =
        11.8 +
        soil * 11 +
        (lump(y, u) > 0.7 ? 0.5 : 0) -
        up * max(0, u + 20) * 0.2
      return h < top ? (lump(u, y) > 0.24 ? 'dirt' : 'mud') : undefined
    }
    // A shield of the body above the cab
    if (h >= 23 && h < 29 && u > 16 && u < 18 && b < 9) return 'paint'
    if (h >= 28 && h < 29.4 && u > 16 && u < 27 && b < 9) return 'paint'
    if (up && b < 1.6 && x > 8 && x < 11 && z > 8 && h < 10.5) return 'chrome'
    return frame(x, b, z, -33, 20, 10)
  })
}

/** The soil that a tipper leaves. */
export const HEAP = model(30, 26, 12, (x, y, z) =>
  z < 11 * (1 - hypot(x / 14, y / 12)) + lump(x, y) * 1.4 - 0.7
    ? lump(y, x) > 0.24
      ? 'dirt'
      : 'mud'
    : undefined,
)

/** Where the plate for the trailer is on the tractor unit. */
const PLATE = -11
export const UNIT: Drive = {
  length: 48,
  width: 21,
  speed: 160,
  offroad: 50,
  power: 75,
  radius: 38,
  hitch: PLATE,
  plate: true,
}
/** With a trailer it is slower and needs more room in curves. */
export const COUPLED = { speed: 145, offroad: 40, power: 50, radius: 67 }

const CABS = [false, true].map((driven) =>
  model(54, 26, 36, cabin(driven, 7, 24, 29, 3)),
)
/** The cabin, and what of the tractor unit is under a trailer. */
export const unitCab = (driven: boolean) => CABS[+driven]
export const unitFrame = model(54, 26, 30, (x, y, z) => {
  const b = abs(y),
    w = wheels(x, b, z, [16, PLATE])
  if (w) return w
  if (hypot(x - PLATE, y) < 5.6 && z > 8.5 && z < 10)
    return x < PLATE - 1 && b < 1.2 ? undefined : 'steel'
  if (b > 5.5 && b < 9.6 && x > -4 && x < 6.5 && z > 4 && z < 9)
    return abs(x - 1) < 0.5 ? 'black' : 'chrome'
  // Exhausts behind the cabin
  if (x > 4.6 && x < 6.4 && abs(b - 7.5) < 1 && z >= 9 && z < 28)
    return 'chrome'
  return frame(x, b, z, -23, 7, 8.5)
})
/** A tractor unit for semi-trailers, which lie on the plate above its rear axle. */
export const unit = (driven: boolean): Model =>
  model(
    54,
    26,
    36,
    (x, y, z) => unitCab(driven).at(x, y, z) ?? unitFrame.at(x, y, z),
  )

/** The middle of a semi-trailer is so far in front of its axles. */
const AXLE = 24
/**
 * Its pin is `eye` in front of its middle. It turns about a place a little in
 * front of the real axles, or it would not get around the corners in the village.
 */
export const SEMI: Drive = {
  length: 100,
  width: 21,
  speed: 0,
  offroad: 0,
  power: 0,
  radius: 1,
  eye: 40,
  axle: -14,
  plate: true,
}
/** So much of a semi-trailer has room for a tractor unit under it. */
export const NECK = 28

/** Wheels, legs and frame of a semi-trailer. */
const under: At = (x, y, z) => {
  const b = abs(y),
    w = wheels(x, b, z, [-10.5, 0, 10.5])
  if (w) return w
  if (x > 42 && x < 45 && b > 6 && b < 8 && z > 5 && z < 10) return 'steel'
  if (
    x > 17 &&
    x < 40 &&
    b > 9 &&
    b < 10 &&
    z > 4.5 &&
    z < 9 &&
    ((z * 1.2) | 0) % 2
  )
    return 'steel'
  return frame(x, b, z, -25, 50, 10)
}
const trailer = (high: number, body: At): Model =>
  model(
    104,
    26,
    high,
    (x, y, z) => body(x + AXLE, y, z) ?? under(x + AXLE, y, z),
  )
/** A semi-trailer on the plate of its tractor unit, both straight ahead and as one. */
export const coupled = (trailer: Model): Model =>
  model(
    134,
    26,
    36,
    (x, y, z) => CAB_AND_FRAME.at(x - 38, y, z) ?? trailer.at(x + 13, y, z),
  )
const CAB_AND_FRAME = unit(true)
export const curtain = trailer(34, (x, y, z) => {
  const b = abs(y)
  if (x < -26 || x > 74 || b > 10.6 || z < 10 || z >= 32.5) return undefined
  if (z < 11.6) return (x + 100) % 12 < 4 && b > 9.8 ? 'amber' : 'black'
  if (x < -25.2) return b < 0.4 || b > 9.8 || z > 31.4 ? 'steel' : 'white'
  if (b > 9.8) {
    if (z > 31.4 || x > 73 || x < -24.4) return 'steel'
    // The wave as a sign, and folds
    const wave = 21 + 3.4 * sin((x - 24) / 11)
    if (abs(z - wave) < 2.2 && x > -16 && x < 64) return 'white'
    return (x + 100) % 6 < 0.6 ? 'seam' : 'paint'
  }
  return (x + 100) % 12 < 0.6 && z > 32 ? 'seam' : 'paint'
})
export const container = trailer(34, (x, y, z) => {
  const b = abs(y)
  if (x < -26 || x > 72 || b > 10 || z < 10.5 || z >= 32) return undefined
  const end = x < -25.2 || x > 71.2
  if (b > 9 && (z > 30.8 || z < 11.7 || x < -24.8 || x > 70.8)) return 'seam'
  if (x < -25.2)
    return abs(b - 3) < 0.5 || abs(b - 6.5) < 0.5 || b < 0.4 ? 'steel' : 'paint'
  if (b > 9.2 && x > 44 && x < 64 && z > 20 && z < 27) return 'white'
  if (b > 9.2) return (x + 100) % 3 < 1 ? 'seam' : 'paint'
  return !end && z > 31 && (x + 100) % 3 < 1 ? 'seam' : 'paint'
})
export const tank = trailer(36, (x, y, z) => {
  const b = abs(y)
  if (x < -26 || x > 73) return undefined
  const cap = max(0, x - 70, -23 - x),
    d = hypot(y / 10.3, (z - 20) / 9.6)
  if (d < 1 - cap * cap * 0.02) {
    if (cap > 1) return 'steel'
    if ((x + 101) % 24 < 1.2) return 'chrome'
    return d > 0.9 && z > 17.4 && z < 21 ? 'paint' : z > 25 ? 'white' : 'white'
  }
  if (
    b < 2.6 &&
    [-8, 16, 40, 62].some((at) => hypot(x - at, y) < 2.6) &&
    z < 31.4 &&
    z > 28
  )
    return 'steel'
  if (
    abs(b - 4.5) < 0.5 &&
    x > -14 &&
    x < 66 &&
    z > 28 &&
    z < 33 &&
    (z > 32 || (x + 100) % 10 < 1)
  )
    return 'chrome'
  if (abs(x + 24) < 0.7 && abs(b - 3) < 0.6 && z > 9 && z < 31) return 'chrome'
  if (abs(x + 24) < 0.7 && b < 3 && z > 9 && z < 31 && z % 3 < 1)
    return 'chrome'
  return undefined
})
export const timber = trailer(30, (x, y, z) => {
  const b = abs(y)
  if (x < -26 || x > 74) return undefined
  if (b < 10.6 && z >= 10 && z < 12)
    return b > 9.6 || x < -25 ? 'paint' : 'wood'
  if (x > 72.6 && b < 10.4 && z < 26 && z >= 12)
    return b > 9.4 || z > 25 || b % 5 < 0.8 ? 'steel' : 'paint'
  if (b > 9.6 && b < 10.6 && (x + 101) % 20 < 1.3 && z >= 12 && z < 27)
    return 'steel'
  // Two stacks of logs
  for (const [from, to] of [
    [-22, 21],
    [26, 69],
  ])
    if (x > from && x < to) {
      for (const [cy, cz] of [
        [-6.4, 15],
        [0, 15],
        [6.4, 15],
        [-3.2, 20.4],
        [3.2, 20.4],
        [0, 25.6],
      ]) {
        const r = hypot(y - cy, z - cz)
        if (r < 3.2)
          return x < from + 1 || x > to - 1
            ? r < 1 || (r > 1.8 && r < 2.4)
              ? 'wood'
              : 'grain'
            : ((x * 0.7 + cy * 9 + 90) | 0) % 5
              ? 'log'
              : 'wood'
      }
    }
  return undefined
})
