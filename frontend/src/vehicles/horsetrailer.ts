import { HORSES } from '../map/creatures'
import type { Drive } from './drive'
import type { Model, Tones } from './model'
import { bar, model, wheel } from './parts'
import { TRAILER } from './trailer'

const { abs, hypot, max, min } = Math

/** Two horses fit into the small ones, four into the large one. */
export const HORSE_BOX: Drive = { ...TRAILER, length: 46, width: 23, eye: 38 }
export const HORSE_VAN: Drive = { ...TRAILER, length: 70, width: 24, eye: 50 }

/** How far the ramp reaches behind the trailer when it is down. */
export const RAMP = 17
/** The height of the floor on which the horses stand. */
const FLOOR = 6

const channel = (colour: string, at: number) =>
  min(255, Math.round(parseInt(colour.slice(at, at + 2), 16) * 1.05 + 6))
    .toString(16)
    .padStart(2, '0')
const lighter = (colour: string) =>
  '#' + [1, 3, 5].map((at) => channel(colour, at)).join('')

/** The colours of all coats: `coat0` and `mane0` are those of the first. */
export const COATS: Record<string, Tones> = Object.fromEntries(
  HORSES.flatMap(([main, shade, mane], i): [string, Tones][] => [
    [`coat${i}`, [lighter(main), main, shade]],
    [`mane${i}`, [mane, mane, mane]],
  ]),
)

/** A horse as small as the drivers in their cars, with its head to the front. */
export function horse(n: number, x: number, y: number, z: number) {
  const b = abs(y),
    coat = `coat${n}`,
    mane = `mane${n}`,
    a = abs(x + 1)
  if (x < -11.4 && x > -13.6 && b < 1.3 && z > 5 && z < 17) return mane
  if (
    a < 10.8 &&
    b < 4 &&
    z > 9 &&
    z < 17.5 &&
    hypot(max(0, a - 8.8), max(0, b - 2.4), max(0, abs(z - 13.2) - 2.6)) < 1.9
  )
    return coat
  if (z < 11 && b > 1 && b < 3.4 && (abs(x + 8.5) < 1.4 || abs(x - 6.5) < 1.4))
    return z < 1.6 ? 'black' : coat
  const neck = x - 6 - (z - 14) * 0.55
  if (z > 13 && z < 25 && abs(neck) < 3 && b < 2.4)
    return neck < -1.6 && b < 1 ? mane : coat
  // The head points down a little.
  const nose = x - 10,
    low = nose * 0.28
  if (
    nose > 0 &&
    nose < 10.5 &&
    z > 20.5 - low &&
    z < 26 - low &&
    b < 2.3 - nose * 0.04
  ) {
    if (x > 18.6) return b > 0.8 && b < 1.6 && z > 20.2 ? 'black' : coat
    if (x > 12.4 && x < 13.8 && b > 1.5 && z > 23 && z < 24.6) return 'eye'
    return x > 13 && b < 0.8 ? mane : coat
  }
  if (x > 9 && x < 11 && b > 0.9 && b < 2.3 && z >= 25 && z < 28) return coat
  if (x > 9 && x < 12 && b < 0.9 && z >= 25 && z < 27) return mane
  return undefined
}

interface Build {
  half: number
  wide: number
  axles: number[]
  /** Where the drawbar ends. */
  eye: number
  /** Where the horses stand: along and across the middle. */
  stalls: [number, number][]
}
/** Which coat stands in each stall, from the first on. */
type Coats = readonly number[]

const inside = (
  { stalls }: Build,
  coats: Coats,
  x: number,
  y: number,
  z: number,
) => {
  for (let i = 0; i < coats.length; i++) {
    const [along, across] = stalls[i],
      part = horse(coats[i], x - along, y - across, z - FLOOR)
    if (part) return part
  }
  return undefined
}

/** Wheels, drawbar, lights and the ramp: what all of them have. */
function chassis(
  { half, wide, axles, eye }: Build,
  open: boolean,
  x: number,
  y: number,
  z: number,
) {
  const b = abs(y)
  for (const at of axles) {
    const part = wheel(x, b, z, at, 4.2, wide - 3, wide + 1.2)
    if (part && (z < FLOOR || b > wide - 0.8))
      return part === 'rim' ? 'chrome' : part
    const guard = hypot(x - at, z - 4.2)
    if (guard > 4.6 && guard < 5.8 && z > 4 && b > wide - 0.8 && b < wide + 1.6)
      return 'black'
  }
  const pole = bar(x, b, z, half - 1, eye, 5)
  if (pole) return pole
  // The small wheel on which it stands alone
  if (abs(x - eye + 6) < 1 && y > 1.2 && y < 2.6 && z < 9)
    return z < 2.4 ? 'tyre' : 'chrome'
  const back = x < -half + 1 && x > -half
  if (back && z > 6 && z < 8.6 && b > wide - 3.4 && b < wide) return 'rear'
  if (!open) return back && z > 6 && z < 8 && b < 2.6 ? 'plate' : undefined
  const far = -half - x,
    high = FLOOR * (1 - far / RAMP) + 0.6
  if (far > -0.5 && far < RAMP && b < wide - 1.4 && z < high && z > high - 1.4)
    return b > wide - 2.4 ? 'paint' : far % 3.4 < 0.8 ? 'log' : 'wood'
  return undefined
}

const BOX: Build = {
  half: 23,
  wide: 11.4,
  axles: [-6, 4],
  eye: HORSE_BOX.eye!,
  stalls: [
    [0, -5],
    [0, 5],
  ],
}
/** Further back, so that they are seen from behind. */
const CLOSED: Build = {
  ...BOX,
  stalls: [
    [-9, -5],
    [-9, 5],
  ],
}
const LONG: Build = {
  half: 35,
  wide: 11.8,
  axles: [-14, -4, 6],
  eye: HORSE_VAN.eye!,
  // The first ones stand at the back, where they are seen.
  stalls: [
    [-21, -5],
    [-21, 5],
    [13, -5],
    [13, 5],
  ],
}
const box = ({ eye }: Build, height: number, at: Model['at']) =>
  model(eye * 2 + 12, 27, height, at)

/** With closed sides and a cover as its roof. */
export const covered = (coats: Coats, open: boolean): Model =>
  box(CLOSED, 38, (x, y, z) => {
    const { half, wide } = CLOSED,
      low = chassis(CLOSED, open, x, y, z)
    if (low) return low
    const b = abs(y),
      slope = max(0, x - 12) * 0.62,
      top = 36 - slope * slope * 0.18,
      side = z > 29 ? wide - (z - 29) * 0.75 : wide,
      front = half - max(0, z - 19) * 0.32
    if (x < -half || x > front || b > side || z < FLOOR - 1 || z > top)
      return undefined
    if (z < FLOOR) return 'black'
    const wall = b > side - 1.8
    if (z > top - 2.2 || (z > 29 && wall)) return 'cream'
    if (x < -half + 1.2) {
      if (z < 18 && !open) return b < 0.4 || z > 17 ? 'seam' : 'paint'
      return b > wide - 1.5 ? 'paint' : undefined
    }
    if (wall) {
      if (z > 20.5 && z < 28 && x > 5 && x < 13.5)
        return x < 5.7 || x > 12.8 || z < 21.2 || z > 27.3 ? 'black' : 'glass'
      if (z > 19) return 'cream'
      return z > 18 ? 'seam' : z > 11.6 && z < 13.4 ? 'cream' : 'paint'
    }
    if (x > front - 1.2)
      return z > 21 && z < 27 && b < 7 ? 'glass' : z < 19 ? 'paint' : 'cream'
    return z < FLOOR + 0.8 ? 'straw' : inside(CLOSED, coats, x, y, z)
  })

/** Of wood and without a roof, so that the horses are always seen. */
export const airy = (coats: Coats, open: boolean): Model =>
  box(BOX, 36, (x, y, z) => {
    const { half, wide } = BOX,
      low = chassis(BOX, open, x, y, z)
    if (low) return low
    const a = abs(x),
      b = abs(y),
      load = () => inside(BOX, coats, x, y, z)
    if (a > half || b > wide || z < FLOOR - 1) return load()
    if (z < FLOOR) return 'black'
    const side = b > wide - 1.1,
      end = a > half - 1.1,
      gate = open && x < 0 && b < wide - 1.4
    if (z < 17 && (side || (end && !gate)))
      return z > 15.8 ? 'seam' : (z | 0) % 4 === 1 ? 'log' : 'wood'
    if (z >= 17 && z < 21) {
      const rail = z > 20
      if (side && (rail || abs(((x + 100) % 11.3) - 5) < 0.7)) return 'paint'
      if (end && x > 0 && (rail || abs(b - 5) < 0.6)) return 'paint'
    }
    return z < FLOOR + 0.8 ? 'straw' : load()
  })

/** Long and of metal, for a whole herd. */
export const large = (coats: Coats, open: boolean): Model =>
  box(LONG, 37, (x, y, z) => {
    const { half, wide } = LONG,
      low = chassis(LONG, open, x, y, z)
    if (low) return low
    const b = abs(y)
    if (abs(x) > half || b > wide || z < FLOOR - 1 || z >= 36) return undefined
    const corner = hypot(max(0, x - half + 5), max(0, b - wide + 5))
    if (corner > 5 || hypot(max(0, z - 33), max(0, b - wide + 3)) > 3)
      return undefined
    if (z < FLOOR) return 'black'
    if (z > 34.6)
      return abs(((x + 100) % 14) - 7) < 1.4 && b < 5 ? 'glass' : 'white'
    if (x < -half + 1.2) {
      if (z < 20 && !open) return b < 0.4 ? 'seam' : 'paint'
      return b > wide - 1.5 || z > 31 ? 'paint' : undefined
    }
    if (b > wide - 1.2 || x > half - 1.2 || corner > 3.9) {
      for (const at of [-20, -4, 12]) {
        const off = abs(x - at)
        if (off < 5 && z > 21 && z < 28.5 && b > wide - 1.2)
          return off > 4.3 || z < 21.7 || z > 27.8 ? 'black' : 'glass'
      }
      if (z > 31.6) return 'white'
      if (z > 16 && z < 18.4) return 'cream'
      return (x + 104) % 16 < 0.5 ? 'seam' : 'paint'
    }
    return z < FLOOR + 0.8 ? 'straw' : inside(LONG, coats, x, y, z)
  })
