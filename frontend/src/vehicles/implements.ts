import type { Drive } from './drive'
import type { Crop } from '../farm/fields'
import { GOODS } from './trailer'
import { bar, folded, lifted, model, mount, wheel } from './parts'

const { abs, hypot, max } = Math

/** What a tractor pulls or carries: only its size and where it is hitched. */
const towed = (length: number, width: number, eye: number): Drive => ({
  length,
  width,
  speed: 0,
  offroad: 0,
  power: 0,
  radius: 1,
  eye,
})

/** A reversible plough with five shares. */
export const plough = model(50, 26, 24, (x, y, z) => {
  const beam = (18 - x) * 0.36 - 6.5
  if (abs(x) < 19 && abs(y - beam) < 1.4 && z > 10 && z < 12.8) return 'paint'
  if (x > 17 && x < 20 && abs(y) < 4 && z > 5 && z < 15) return 'seam'
  const w = wheel(x, abs(y - 9), z, -20, 4.5, -1, 1.6)
  if (w) return w
  if (abs(x + 20) < 0.8 && abs(y - 7) < 0.9 && z > 4 && z < 12) return 'black'
  for (let i = 0; i < 5; i++) {
    const X = x - (15 - i * 7.6),
      Y = y - ((3 + i * 7.6) * 0.36 - 6.5)
    for (const up of [1, -1]) {
      const h = up > 0 ? 11.4 - z : z - 11.4
      if (h < 1 || h > 11) continue
      if (h < 7 && abs(X) < 0.8 && abs(Y) < 0.8) return 'paint'
      if (
        h > 5 &&
        abs(X) < 3.6 &&
        abs(X + Y * 1.1 - (h - 8) * 0.35) < 0.9 &&
        abs(Y) < 3.6
      )
        return h > 9.6 ? 'black' : 'chrome'
    }
  }
  return undefined
})
export const PLOUGH = towed(42, 20, 22)

/** Two rows of discs and a roller. */
export const harrow = model(48, 40, 18, (x, y, z) => {
  const b = abs(y)
  const m = mount(x, b, z, 18)
  if (m) return m
  if (b < 1.6 && x > -12 && x < 18 && z > 8 && z < 10.5) return 'paint'
  for (const [cx, tilt] of [
    [8, 0.3],
    [-3, -0.3],
  ]) {
    if (b < 18 && abs(x - cx) < 1.3 && z > 8 && z < 10.5)
      return b > 17 ? 'seam' : 'paint'
    const p = (y + 100 + tilt * (x - cx)) % 4
    if (b < 18 && hypot(x - cx, z - 4) < 4 && p < 1.1)
      return hypot(x - cx, z - 4) > 3 ? 'chrome' : 'seam'
    if (b < 18 && p > 1 && p < 1.8 && abs(x - cx - 1) < 0.7 && z > 4 && z < 8)
      return 'black'
  }
  const r = hypot(x + 14, z - 4.2)
  if (b < 17.5 && r < 4.2)
    return r > 3.1
      ? ((Math.atan2(z - 4.2, x + 14) / Math.PI) * 5 + 10 + y * 0.12) % 1 < 0.5
        ? 'black'
        : 'seam'
      : undefined
  if (b > 16 && b < 18 && x > -15 && x < -2 && z > 6 && z < 8.6) return 'paint'
  return undefined
})
export const HARROW = towed(38, 36, 20)

/** Sows in rows; the seed lies in the hopper. */
export const drill = model(44, 42, 26, (x, y, z) => {
  const b = abs(y)
  const m = mount(x, b, z, 18)
  if (m) return m
  const w = wheel(x, b, z, 7, 6, 15.5, 19)
  if (w) return w
  if (b < 1.6 && x > 5 && x < 18 && z > 7 && z < 10) return 'paint'
  if (b < 15 && z >= 11 && z < 22) {
    const half = 3 + (z - 11) * 0.45
    if (abs(x - 5) < half) {
      if (z > 20.6 && abs(x - 5) < half - 1 && b < 14)
        return b % 7 < 0.6 ? 'seam' : 'grain'
      return b > 14.2 || (abs(x - 5) > half - 0.8 && b % 7 < 0.6)
        ? 'seam'
        : 'paint'
    }
  }
  if (b < 15 && abs(x - 4) < 2 && z > 7 && z < 11) return 'black'
  const p = (y + 100) % 3.2
  // Tubes that lead the seed to the discs
  if (
    b < 14.5 &&
    p < 0.9 &&
    z > 3 &&
    z < 11 &&
    abs(x - (2 - (11 - z) * 1)) < 0.9
  )
    return 'tube'
  if (b < 14.5 && p < 1 && hypot(x + 7, z - 3) < 3) return 'chrome'
  if (b < 15 && abs(x + 6) < 1 && z > 6 && z < 8) return 'seam'
  if (b < 15 && abs(x + 14) < 0.7 && z > 4 && z < 5.4) return 'black'
  if (
    b < 14.5 &&
    p < 0.6 &&
    x < -13 &&
    x > -17 &&
    abs(z - (17 + x) * 1.1) < 0.8
  )
    return 'chrome'
  if (b > 13 && b < 14.4 && x < -6 && x > -14 && z > 5 && z < 6.5)
    return 'black'
  return undefined
})
export const DRILL = towed(38, 38, 20)

/** A tank with a boom of 16 metres; `on` shows the spray. */
const spraying = (on: boolean) =>
  model(72, 136, 30, (x, y, z) => {
    const b = abs(y)
    const w = wheel(x, b, z, -2, 9.5, 8, 11.5)
    if (w) return w
    const d = bar(x, b, z, 14, 35)
    if (d) return d
    if (hypot(y, z - 17) < 8.6 && x > -13 && x < 14) {
      if (abs(x - 6) < 0.6 || abs(x + 6) < 0.6) return 'seam'
      if (z > 24.5 && hypot(x, y) < 2.5) return 'black'
      return 'white'
    }
    if (b < 7 && x > -20 && x < 17 && z > 7 && z < 10) return 'paint'
    if (x > 14 && x < 19 && b < 6 && z > 9 && z < 20)
      return b < 3 && z > 14 ? 'black' : 'paint'
    if (x > -20 && x < -17 && b < 7 && z > 5 && z < 21 && (b > 5.5 || z > 19))
      return 'paint'
    // Booms: a girder that gets thinner to its ends
    if (b < 65 && abs(x + 21) < 0.9) {
      const top = 14 - b * 0.055
      if (z > 7.5 && z < 8.8) return b % 16 < 1 ? 'black' : 'paint'
      if (abs(z - top) < 0.6) return 'paint'
      if (z > 8 && z < top && abs(((b + z) % 6) - 1) < 0.5) return 'seam'
    }
    if (
      on &&
      b < 65 &&
      x < -21 &&
      x > -23 - (7.5 - z) * 0.4 &&
      z < 7.5 &&
      b % 4 < 0.4 + (7.5 - z) * 0.13 &&
      ((z * 2 + x * 2) | 0) % 2
    )
      return 'spray'
    return undefined
  })
export const sprayer = spraying(false)
export const sprayerOn = spraying(true)
/** The booms lie along both sides of the tank. */
export const sprayerFolded = model(74, 32, 30, (x, y, z) => {
  const b = abs(y),
    along = x + 21 + 8
  if (b > 12.2 && b < 14 && along > 8 && along < 64)
    return sprayer.at(-21 + (b - 13.1), along, z - 9)
  return x > -20.2 || b < 8 ? sprayer.at(x, y, z) : undefined
})
export const SPRAYER = towed(56, 24, 34)
export const SPRAYER_WIDE: Drive = { ...SPRAYER, length: 56, width: 128 }

/** A tank with drag hoses. */
export const slurry = model(84, 48, 30, (x, y, z) => {
  const b = abs(y)
  for (const at of [-11, 3]) {
    const w = wheel(x, b, z, at, 6.8, 7.5, 11.5)
    if (w) return w
  }
  const d = bar(x, b, z, 20, 41)
  if (d) return d
  const end = max(0, abs(x + 1) - 21) * 0.9
  const r = hypot(y, z - 16.5)
  if (abs(x + 1) < 24 && r < 9.6 - end) {
    if (abs(x + 1) < 21 && (x + 101) % 10.5 < 0.9) return 'seam'
    if (z > 22 && b < 0.9) return 'black'
    if (abs(z - 16.5) < 1 && abs(x + 1) < 21) return 'paint'
    return 'chrome'
  }
  if (hypot(x - 8, y) < 2.6 && z > 25 && z < 28) return 'black'
  if (b < 6 && x > -24 && x < 22 && z > 5 && z < 9) return 'paint'
  // The drag hoses that lay the slurry down in rows
  if (x < -25 && x > -29 && b < 22 && z > 10 && z < 12.5) return 'paint'
  if (x < -23 && x > -29 && b < 5 && z > 8 && z < 17) return 'seam'
  if (
    b < 22 &&
    (y + 100) % 3.6 < 1.1 &&
    z < 10.5 &&
    abs(x + 28 + (10 - z) * 0.55) < 0.9
  )
    return 'tyre'
  return undefined
})
export const slurryFolded = model(84, 30, 30, (x, y, z) =>
  x < -22 && abs(y) > 11 ? undefined : slurry.at(x, y, z),
)
export const SLURRY = towed(54, 23, 40)
export const SLURRY_WIDE: Drive = { ...SLURRY, length: 56, width: 45 }

/** A box of dung with two augers at the rear. */
export const spreader = model(80, 28, 28, (x, y, z) => {
  const b = abs(y)
  const w = wheel(x, b, z, -5, 8.4, 8.5, 12.5)
  if (w) return w
  const d = bar(x, b, z, 18, 39)
  if (d) return d
  if (x > -20 && x < 20 && b < 8.5 && z >= 8 && z < 21) {
    if (b > 7.6 || x > 19)
      return z > 20 || (b > 7.6 && (x + 100) % 6.5 < 0.8) ? 'seam' : 'paint'
    if (z < 9) return 'black'
    const top = 19 + 3 * (1 - (x / 21) ** 2)
    return z < top
      ? (((x * 3) | 0) + ((y * 2) | 0) * 3) % 5 === 0
        ? 'straw'
        : 'dung'
      : undefined
  }
  if (x > -18 && x < 18 && b < 6 && z >= 21 && z < 24 - hypot(x / 9, y / 3.4))
    return (((x * 3) | 0) + ((y * 2) | 0) * 3) % 5 === 0 ? 'straw' : 'dung'
  // Two standing augers throw it out.
  for (const at of [-4, 4]) {
    const r = hypot(x + 23, y - at),
      turn = (Math.atan2(y - at, x + 23) / Math.PI / 2 + z / 5 + 10) % 1
    if (z > 7 && z < 23 && (r < 1 || (r < 3.8 && turn < 0.35)))
      return r < 1 ? 'black' : 'reel'
  }
  if (x < -20 && x > -28 && b < 8.5 && z > 23 && z < 24.5) return 'paint'
  if (x < -20 && x > -28 && b > 7.6 && b < 8.6 && z > 7 && z < 9) return 'paint'
  return undefined
})
export const SPREADER = towed(50, 25, 38)

/** Two mowers, one on each side. */
export const mower = model(36, 84, 20, (x, y, z) => {
  const b = abs(y)
  const m = mount(x, b, z, 16)
  if (m) return m
  if (b < 41 && x > 6 && x < 9 && abs(z - 11 + abs(b - 14) * 0.12) < 1.2)
    return 'seam'
  if (b < 3 && x > 5 && x < 16 && z > 8 && z < 14) return 'paint'
  if (b > 11 && b < 40) {
    // A cover of cloth over the discs
    const X = abs(x - 0)
    if (X < 7 && z > 6.4 - max(0, X - 5) && z < 8.4 - max(0, X - 5))
      return (b - 11) % 9.6 < 0.7 ? 'seam' : 'paint'
    if (X > 6.2 && X < 7.2 && z > 2.2 && z < 6)
      return ((b * 2) | 0) % 7 === 0 ? 'seam' : 'paint'
    if ((b < 11.9 || b > 39.1) && X < 7 && z > 2 && z < 7) return 'seam'
    if (z > 1 && z < 2 && X < 6) return 'chrome'
  }
  return undefined
})
export const MOWER = towed(22, 28, 18)
export const MOWER_WIDE: Drive = { ...MOWER, length: 22, width: 82 }

/** Two rotors that rake the grass together. */
export const rake = model(64, 74, 20, (x, y, z) => {
  const b = abs(y)
  const d = bar(x, b, z, 12, 31)
  if (d) return d
  if (b < 1.6 && x > -16 && x < 14 && z > 9 && z < 12) return 'paint'
  if (abs(x) < 1.5 && b < 18 && z > 10 && z < 12.5) return 'paint'
  const w = wheel(x, b, z, -16, 5, 3, 5.5)
  if (w) return w
  if (b < 4 && abs(x + 16) < 1.2 && z > 4 && z < 10) return 'black'
  const r = hypot(x, b - 18)
  if (r < 3 && z > 6 && z < 13) return 'paint'
  if (r < 17) {
    const turn = ((Math.atan2(b - 18, x) / Math.PI / 2 + 1) * 11) % 1,
      wide = turn * r * 0.57
    if (wide < 1.1 && z > 6.5 && z < 7.8 && r < 15) return 'seam'
    if (r > 11 && wide < 1.3 && z < 7) return 'reel'
  }
  for (const s of [-6, 6])
    if (hypot(x - s, z - 2.4) < 2.4 && abs(b - 18) < 1.2) return 'tyre'
  return undefined
})
export const RAKE = towed(36, 28, 30)
export const RAKE_WIDE: Drive = { ...RAKE, length: 36, width: 70 }

/** Makes round bales. */
export const baler = model(64, 30, 32, (x, y, z) => {
  const b = abs(y)
  const w = wheel(x, b, z, -4, 7, 9.5, 13.5)
  if (w) return w
  const d = bar(x, b, z, 12, 31)
  if (d) return d
  // Pick-up with springy tines
  const p = hypot(x - 11, z - 4)
  if (b < 11 && p < 3.6)
    return b % 2.4 < 0.7 ? 'reel' : p < 2.4 ? 'black' : undefined
  if (b > 10.6 && b < 11.8 && p < 4) return 'paint'
  const r = hypot(x + 6, z - 16)
  if (
    b < 9.5 &&
    (r < 12.6 || (x > -6 && x < 10 && z > 7 && z < 22 - (x - 2) * 0.5))
  ) {
    if (b > 8.8) {
      if (r > 11.4 && r < 12.6) return 'seam'
      if (r < 2) return 'chrome'
      if (r < 9 && r > 8) return 'seam'
      if (abs(x + 6) < 0.5) return 'black'
      return 'paint'
    }
    return r > 11.6 && x < -6 ? (b % 4 < 0.6 ? 'black' : 'tyre') : 'paint'
  }
  if (x > 6 && x < 12 && b < 5 && z > 12 && z < 20) return 'white'
  return undefined
})
export const BALER = towed(40, 26, 30)

/** A wagon that picks up grass, with so much of it inside. */
export const wagon = (step = 0, crop: Crop = 'grass') =>
  model(92, 28, 34, (x, y, z) => {
    const b = abs(y)
    for (const at of [-14, -1]) {
      const w = wheel(x, b, z, at, 6.2, 7.5, 11.5)
      if (w) return w
    }
    const d = bar(x, b, z, 26, 45)
    if (d) return d
    const p = hypot(x - 21, z - 4)
    if (b < 10 && p < 3.6)
      return b % 2.4 < 0.7 ? 'reel' : p < 2.4 ? 'black' : undefined
    if (abs(x) < 30 && b < 10.5 && z >= 9 && z < 30) {
      const out = b > 9.6 || abs(x) > 29.1
      if (z < 11) return 'seam'
      if (out) {
        if (z < 18) return (abs(x) + 1) % 8 < 0.8 ? 'seam' : 'paint'
        if (z > 28.8 || (abs(x) + 1) % 8 < 1.2 || (abs(x) > 29.1 && b > 9))
          return 'paint'
        if (abs(z - 23.5) < 0.5) return 'seam'
        return undefined
      }
      const top = 11 + step * 3.5 + 3 * (1 - (x / 30) ** 2)
      if (x > 24) return z > 18 ? undefined : 'black'
      return step && z < top
        ? GOODS[crop][(((x * 2.6 + y * 5) | 0) + ((z * 2) | 0)) % 4 ? 0 : 1]
        : undefined
    }
    return undefined
  })
export const WAGON = towed(62, 23, 44)

export const mowerFolded = folded(mower, 6, 9)
export const rakeFolded = folded(rake, 2, 13)
export const ploughUp = lifted(plough, 4)
export const harrowUp = lifted(harrow, 4)
export const drillUp = lifted(drill, 4)
