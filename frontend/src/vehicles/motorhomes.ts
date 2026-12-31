import { build, type Shape } from './body'
import type { Model } from './model'
import { model } from './parts'

const { abs, hypot, max } = Math

/** What players can walk into, and where the door is along its right side. */
export interface Living {
  door: number
}

/** The living part behind the driver, in units. */
interface Box {
  from: number
  to: number
  wide: number
  top: number
  axle: number
  door: number
  /** Where the windows are, and half their widths. */
  windows: [at: number, half: number][]
}

/** The front of a van, from which two of the three are made. */
const front = (half: number): Shape => ({
  half,
  wide: 10.6,
  belt: 12,
  roof: 20.5,
  axles: [half - 9.5, -half + 12.5],
  r: 4.4,
  clear: 2.8,
  fall: 0.4,
  front: half - 5.5,
  back: -half + 1,
  lean: [7, 0.4, 0.8],
  posts: [],
  doors: [half - 11, half - 21],
  round: 3,
})

/** Is this inside a box with rounded corners? */
const rounded = (a: number, b: number, long: number, wide: number, r: number) =>
  hypot(max(0, a - long + r), max(0, b - wide + r)) <= r

function onRoof({ from, to, top }: Box, x: number, y: number, z: number) {
  const along = x - (from + to) / 2,
    b = abs(y),
    up = z - top,
    hatch = abs(along - 9)
  if (hatch < 3.4 && b < 3.4 && up < 1.6)
    return hatch < 2.6 && b < 2.6 ? 'glint' : 'shade'
  if (abs(along + 13) < 3 && b < 3 && up < 1.4) return 'shade'
  if (abs(along + 2) < 6.4 && b < 7 && up < 0.9)
    return abs((along + 2) % 3.2) < 0.3 || abs(y % 3.4) < 0.3
      ? 'chrome'
      : 'solar'
  return undefined
}

/** The door, the windows and the stripes along a side. */
function onSide(s: Box, x: number, y: number, z: number) {
  const door = abs(x - s.door)
  if (y > 0 && door < 3.9 && z < 21) {
    if (door > 3.4 || z > 20.4) return 'shade'
    if (door < 2.1 && z > 13.5 && z < 18.6) return 'glint'
    if (x > s.door + 1.9 && x < s.door + 2.9 && z > 11 && z < 12.2)
      return 'black'
    return 'white'
  }
  for (const [at, half] of s.windows) {
    // On the right the door takes the place of a window.
    if (y > 0 && abs(at - s.door) < half + 5) continue
    const u = abs(x - at)
    if (u >= half || z <= 13.4 || z >= 19.4) continue
    if (u > half - 0.7 || z < 14 || z > 18.8) return 'black'
    return u > half - 2 ? 'curtain' : z > 17 ? 'glint' : 'glass'
  }
  if (z > 8.6 && z < 11.4) return 'band'
  if (z > 11.9 && z < 12.6) return 'paint'
  if (y < 0 && abs(x - s.axle - 9) < 2.6 && z > 5.6 && z < 8.2) return 'shade'
  return 'white'
}

/** The door at the back with its window, the lamps and the number plate. */
function onBack({ wide }: Box, y: number, z: number) {
  const b = abs(y)
  if (z > 5 && z < 21 && ((b > 6 && b < 6.8) || (b < 6.8 && z > 20.2)))
    return 'shade'
  if (y > 3 && y < 5 && z > 11.6 && z < 12.8) return 'black'
  if (b < 5.6 && z > 14 && z < 19.4)
    return b > 5 || z < 14.6 || z > 18.8 ? 'black' : 'glass'
  if (b > wide - 3 && z > 6.4 && z < 10.4) return 'rear'
  if (b < 3 && z > 6 && z < 8.4) return 'plate'
  return z > 8.6 && z < 11.4 ? 'band' : 'white'
}

function living(s: Box, x: number, y: number, z: number): string | undefined {
  const b = abs(y)
  if (z >= s.top) return onRoof(s, x, y, z)
  const d = hypot(x - s.axle, z - 4.4)
  if (d < 4.4 && b > s.wide - 4 && b < s.wide - 0.2)
    return b > s.wide - 0.9 && d < 2.3 ? 'chrome' : 'tyre'
  if ((d < 5.2 && b > s.wide - 4) || z < 3) return undefined
  // The awning, rolled up over the door
  if (y > s.wide)
    return y < s.wide + 1.6 &&
      x > s.door - 15 &&
      x < s.door + 9 &&
      z > s.top - 4 &&
      z < s.top - 2
      ? 'shade'
      : undefined
  if (b > s.wide) return undefined
  if (z < 5) return 'black'
  if (x < s.from + 0.8) return onBack(s, y, z)
  return b > s.wide - 0.7 ? onSide(s, x, y, z) : 'white'
}

const ALCOVE_BOX: Box = {
  from: -29,
  to: 9,
  wide: 11.6,
  top: 27,
  axle: -16.5,
  door: -1,
  windows: [
    [-22, 4],
    [-10.5, 4],
    [3, 3.6],
  ],
}
/** With a bed in the nose over the driver. */
export const alcove = (driven: boolean): Model => {
  const cab = build(front(29), driven),
    s = ALCOVE_BOX
  return model(66, 28, 30, (x, y, z) => {
    const b = abs(y)
    if (x < 9)
      return z >= s.top || y > s.wide || rounded(-x, b, 29, s.wide, 2)
        ? living(s, x, y, z)
        : undefined
    const end = 25.5 - max(0, z - 24) * 0.7,
      low = 18.6 + max(0, x - 20) * 0.35
    if (z > low && z < s.top && x < end && rounded(x, b, end, s.wide, 4)) {
      if (b > 10.9 && x > 13 && x < 20 && z > 20.6 && z < 24.6)
        return x < 13.7 || x > 19.3 || z < 21.2 || z > 24 ? 'black' : 'glint'
      return z > 19.6 && z < 21 && b > 9.6 ? 'band' : 'white'
    }
    return z > 18.4 ? undefined : cab.at(x, y, z)
  })
}

const SLEEK_BOX: Box = {
  from: -28.5,
  to: 7,
  wide: 11.2,
  top: 24.5,
  axle: -16,
  door: -2,
  windows: [
    [-21, 4],
    [-11.5, 3.6],
    [4, 2.2],
  ],
}
/** Low, with a roof that falls in one line to the windscreen. */
export const sleek = (driven: boolean): Model => {
  const cab = build(front(28.5), driven),
    s = SLEEK_BOX
  return model(66, 28, 28, (x, y, z) => {
    const b = abs(y)
    if (x < 7)
      return z >= s.top || y > s.wide || rounded(-x, b, 28.5, s.wide, 2)
        ? living(s, x, y, z)
        : undefined
    const t = (x - 7) / 11,
      roof = s.top - t * t * 5.2
    if (t < 1 && z > 18.6 && z < roof && b < s.wide - t * 1.6)
      return z > roof - 1.6 && t > 0.25 && t < 0.7 && b < 6 ? 'glint' : 'white'
    return z > 20.5 ? undefined : cab.at(x, y, z)
  })
}

const LINER_BOX: Box = {
  from: -34,
  to: 30,
  wide: 12,
  top: 27,
  axle: -18,
  door: 9,
  windows: [
    [-26, 4.4],
    [-12, 5],
    [0, 4],
    [15, 4],
  ],
}
/** The front of the liner, all of one piece with a large windscreen. */
function face(driven: boolean, nose: number, x: number, y: number, z: number) {
  const b = abs(y)
  if (z < 3) return undefined
  if (z < 5) return 'black'
  if (x > nose - 1.1) {
    if (b > 7.5 && z > 6.4 && z < 9.4) return 'lamp'
    if (b < 3 && z > 5 && z < 7.2) return 'plate'
    if (b < 6 && z > 8 && z < 9.6) return 'black'
    if (z > 12.4 && z < 22.4) {
      if (b > 11 || z < 13 || z > 21.8) return 'black'
      if (driven && y < -3 && y > -8 && z < 19.4)
        return z < 15 ? 'shirt' : z > 17.6 ? 'hair' : 'skin'
      return z > 19.5 ? 'glint' : 'glass'
    }
    return z > 9.8 && z < 12.4 ? 'band' : 'paint'
  }
  if (b > 11.3 && x > 24.6 && x < 30.6 && z > 13.4 && z < 20.4)
    return x < 25.2 || z < 14 || z > 19.8 ? 'black' : 'glass'
  return b > 11.3 && z > 8.6 && z < 11.4 ? 'band' : 'paint'
}
/** As large as a small coach. */
export const liner = (driven: boolean): Model => {
  const s = LINER_BOX
  return model(74, 30, 30, (x, y, z) => {
    const b = abs(y)
    if (z >= s.top || (y > s.wide && x < 25)) return living(s, x, y, z)
    // Mirrors
    if (x > 30 && x < 32 && b > 12 && b < 14 && z > 17 && z < 22) return 'black'
    const nose = 34 - max(0, z - 12) * 0.16 - b * b * 0.012
    if (x > nose || b > s.wide || (x < 0 && !rounded(-x, b, 34, s.wide, 2)))
      return undefined
    const d = hypot(x - 21, z - 4.4)
    if (d < 4.4 && b > 8 && b < 11.8)
      return b > 11 && d < 2.3 ? 'chrome' : 'tyre'
    if (d < 5.2 && b > 8) return undefined
    return x < 24 ? living(s, x, y, z) : face(driven, nose, x, y, z)
  })
}

export const LIVING = {
  alcove: { door: ALCOVE_BOX.door },
  sleek: { door: SLEEK_BOX.door },
  liner: { door: LINER_BOX.door },
  // The small van, whose model is among the cars, has a sliding door.
  camper: { door: -0.5 },
} satisfies Record<string, Living>
export type MotorhomeKind = keyof typeof LIVING
