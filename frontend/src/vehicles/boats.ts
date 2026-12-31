import { share } from './companion'
import type { Drive } from './drive'
import { type Model, type Tones } from './model'
import { model } from './parts'
import { near, type Pose } from './rider'

const { abs, hypot, max, min, sin, sqrt, PI } = Math

type At = Model['at']

/** The materials that only boats and their trailers have. */
export const BOAT_TONES: Record<string, Tones> = {
  hull: ['#ffffff', '#f1efe6', '#c3c8cc'],
  keel: ['#d9604a', '#b8402f', '#842a22'],
  lining: ['#e9dfc8', '#d3c6a8', '#a99a7c'],
  sail: ['#ffffff', '#fbf6ea', '#dcd8d0'],
  sailSeam: ['#eef1f2', '#d8dee3', '#b0bac4'],
  red: ['#f28a74', '#e0563f', '#b03f2e'],
  beak: ['#ffb04a', '#f08a24', '#c0601a'],
  feather: ['#ffffff', '#f4f3ee', '#cfd6dc'],
  quill: ['#eef1f2', '#d8dee3', '#b0bac4'],
  seat: ['#f6d9a0', '#dcb878', '#b08a50'],
  plank: ['#d9a066', '#b87a44', '#87552e'],
  spar: ['#b87a44', '#9a6236', '#6c4224'],
  rubber: ['#7c828e', '#5c626e', '#434852'],
  rope: ['#f3ead0', '#d8c9a0', '#b0a078'],
  tarp: ['#5f8fc8', '#4274ac', '#2d5480'],
  snow: ['#ffffff', '#eaf2f8', '#c4d4e2'],
  float: ['#ffe07a', '#f6bc34', '#c08a1c'],
  trim: ['#66a8e0', '#3f7fc0', '#2a5690'],
}

const boat = (drive: Omit<Drive, 'offroad'>): Drive => ({
  ...drive,
  // There is no street on the water.
  offroad: drive.speed,
})
export const PEDALO = boat({
  length: 42,
  width: 24,
  speed: 62,
  power: 40,
  radius: 16,
})
export const SWAN = boat({
  length: 44,
  width: 26,
  speed: 62,
  power: 40,
  radius: 18,
})
export const MOTORBOAT = boat({
  length: 58,
  width: 22,
  speed: 170,
  power: 75,
  radius: 42,
})
export const ROWBOAT = boat({
  length: 40,
  width: 18,
  speed: 66,
  power: 45,
  radius: 18,
})
export const SAILBOAT = boat({
  length: 46,
  width: 20,
  speed: 150,
  power: 35,
  radius: 34,
})
export const DINGHY = boat({
  length: 42,
  width: 22,
  speed: 115,
  power: 70,
  radius: 24,
})

const all =
  (...parts: (At | undefined)[]): At =>
  (x, y, z) => {
    for (const part of parts) {
      const found = part?.(x, y, z)
      if (found) return found
    }
    return undefined
  }

/** The clothes of whoever rides along have names of their own. */
const SECOND = ['skin', 'locks', 'shirt', 'jeans', 'scarf', 'shoe']

/**
 * Somebody on a bench, up to the scarf. The figure on bicycles is made for one
 * person, and in a boat there are two.
 */
function torso(
  x: number,
  y: number,
  z: number,
  { x: hip, z: low, ...pose }: Pose,
) {
  const b = abs(y),
    h = z - low,
    a = x - hip
  if (h > 7.8 && h <= 9 && b < 4 && a > -3 && a < 4) return 'scarf'
  if (h >= 0 && h <= 7.8 && b < 4.4 && a > -2.8 && a < 3.2)
    return h < 1.2 ? 'jeans' : 'shirt'
  const { hands, feet } = pose
  if (hands && b > 3.6 && b < 5.6 && near(x, z, hip, low + 6.5, ...hands, 1.2))
    return x > hands[0] - 1 ? 'skin' : 'shirt'
  const [fx, fz] = feet[y < 0 ? 0 : 1],
    foot = hip + fx
  if (b <= 1 || b >= 3.8) return undefined
  if (x > foot - 1.5 && x < foot + 2.6 && z > fz && z < fz + 1.8) return 'shoe'
  return near(x, z, hip, low + 0.5, foot, fz + 1.5, 1.4) ? 'jeans' : undefined
}

/** Somebody without a helmet on a seat at (cx, cy, z0). */
function sitting(
  cx: number,
  cy: number,
  z0: number,
  hands: [number, number],
  feet: Pose['feet'],
  second = false,
): At {
  const pose: Pose = {
    x: 0,
    z: z0,
    feet: [
      [feet[0][0], z0 + feet[0][1]],
      [feet[1][0], z0 + feet[1][1]],
    ],
    hands: [hands[0], z0 + hands[1]],
  }
  return (px, py, z) => {
    const x = px - cx,
      y = py - cy,
      h = z - z0,
      b = abs(y)
    let part: string | undefined
    if (h <= 9) part = torso(x, y, z, pose)
    else if (
      h < 16.6 &&
      max(0, h - 13.6) ** 2 +
        max(0, abs(x - 0.3) - 1.8) ** 2 +
        max(0, b - 2.8) ** 2 <
        7
    ) {
      const hair = x < 0.3 || h > 14.4 || (b > 4 && h > 12.5 && x < 2.4),
        eye = x > 3 && h > 11.4 && h < 13.4 && b > 1.4 && b < 2.6
      part = hair ? 'locks' : eye ? 'eye' : 'skin'
    }
    return part && second && SECOND.includes(part) ? `${part}2` : part
  }
}

/** Half the width of a hull at x: blunt at the back and pointed at the front. */
const beam = (x: number, half: number, wide: number, from: number) => {
  if (abs(x) > half) return -1
  return x < from
    ? wide * (1 - 0.12 * ((from - x) / (half + from)) ** 2)
    : wide * (1 - ((x - from) / (half - from)) ** 2.2)
}

interface Hull {
  half: number
  wide: number
  high: number
  /** How deep it lies in the water. */
  draft: number
  floor: number
  /** From here on it gets narrower to the front. */
  from: number
  /** So much higher is the bow. */
  sheer: number
  /** From here on it is closed at the top. */
  deck?: number
  lining: string
  skin(x: number, z: number, top: number): string
}

const hull =
  ({
    half,
    wide,
    high,
    draft,
    floor,
    from,
    sheer,
    deck = half + 1,
    lining,
    skin,
  }: Hull): At =>
  (x, y, z) => {
    const b = abs(y),
      top = high + sheer * max(0, (x - from) / (half - from)) ** 2
    if (z < -draft || z >= top) return undefined
    const up = min(1, (z + draft) / (draft + high)),
      long = half - (1 - up) * half * 0.22,
      w = beam(x, long, wide * (0.42 + 0.58 * sqrt(up)), from)
    if (b >= w) return undefined
    if (x > deck && z > top - 1) return 'hull'
    if (x < -long + 1 || b > w - 1 || x > deck) return skin(x, z, top)
    return z < floor ? lining : undefined
  }

const between = (value: number, from: number, to: number) =>
  value > from && value < to

/** An outboard engine at the back. */
const outboard =
  (cx: number, z0: number): At =>
  (x, y, z) => {
    const a = x - cx,
      b = abs(y),
      h = z - z0
    if (abs(a) < 3 && b < 2.6 && between(h, 0, 7) && hypot(a, b) < 3.6)
      return between(h, 2.4, 3.6) ? 'red' : 'black'
    return abs(a) < 1.2 && b < 1.1 && h <= 0 && h > -13
      ? h < -10
        ? 'black'
        : 'shade'
      : undefined
  }

/** One boat: its shape for a picture of its movement, up or put away, and who sits in it. */
interface Plan {
  draft: number
  /** Length, width and height of the picture. */
  box: [number, number, number]
  /** What moves with the way: so many pictures. */
  frames: number
  /** The boat itself; `used` is false without anybody in it, `dry` on land. */
  body(frame: number, state: 'used' | 'free' | 'dry'): At
  seats(frame: number): [At, At, At]
  /** The size of its cover: half its length and width, and how high it is. */
  cover: [number, number, number]
}

/** The feet go around on the pedals. */
const pedals = (frame: number): Pose['feet'] => {
  const turn = (frame / 4) * 2 * PI,
    foot = (at: number): [number, number] => [
      9.5 + Math.cos(at) * 1.4,
      -1.6 + sin(at) * 1.5,
    ]
  return [foot(turn), foot(turn + PI)]
}

const pedalo: Plan = {
  draft: 2.5,
  box: [48, 27, 40],
  frames: 4,
  cover: [21, 12, 13],
  seats: (frame) => {
    const at = (side: number, second = false) =>
      sitting(-3, 5 * side, 8, [5, 4], pedals(frame + (second ? 1 : 0)), second)
    return [at(-1), at(-1), at(1, true)]
  },
  body: (frame) => (x, y, z) => {
    const b = abs(y),
      side = b - 8.6,
      w = beam(x, 21, 3.4, 6)
    if (w > 0 && z >= -2.5 && z < 5 && abs(side) < w * (z < 1 ? 0.8 : 1))
      return between(z, 2, 3.2) ? 'hull' : 'float'
    if (between(x, -17, 11) && b < 8 && z >= 3 && z < 5)
      return z > 4 && (x + 40) % 4 < 0.6 ? 'trim' : 'hull'
    if (abs(b - 5.2) < 4 && z >= 5) {
      if (between(x, -7, 0) && z < 8) return 'trim'
      if (between(x, -9, -7) && z < 15) return z > 13.6 ? 'hull' : 'trim'
    }
    // The wheel of paddles in its box, open at the back
    const r = hypot(x + 14.5, z - 4)
    if (between(x, -21, -9) && b < 5 && z >= -2 && r < 6.4) {
      if (b > 4.2) return 'hull'
      const blade =
        (Math.atan2(z - 4, x + 14.5) + (frame / 4) * (PI / 2) + 2 * PI) %
        (PI / 2)
      if (x > -18 && z > 6) return b < 0.7 ? 'hull' : 'float'
      return blade < 0.4 ? 'red' : undefined
    }
    if (between(b, 2.5, 8) && hypot(x - 7, z - 7) < 1.2) return 'chrome'
    // The lever to steer with
    if (b < 0.7 && z >= 5 && z < 11 && abs(x - 2.5 + (z - 8) * 0.2) < 0.7)
      return 'chrome'
    return between(x, 1, 3) && b < 1.6 && z >= 11 && z < 12.4
      ? 'black'
      : undefined
  },
}

const swan: Plan = {
  draft: 3,
  box: [56, 32, 52],
  frames: 4,
  cover: [21, 12.4, 16],
  seats: (frame) => {
    const at = (side: number, second = false) =>
      sitting(
        -5,
        4.8 * side,
        7,
        [7, 4],
        pedals(frame + (second ? 1 : 0)),
        second,
      )
    return [at(-1), at(-1), at(1, true)]
  },
  body: () => (x, y, z) => {
    const b = abs(y)
    // The neck rises from the bow, bends back and then forward again.
    const t = max(0, min(1, (z - 8) / 27)),
      bend = 17.5 + sin(t * 5.4) * 3.6 - t * 2.5
    if (between(z, 6, 36) && hypot(x - bend, y) < 3.5 - t * 0.9)
      return 'feather'
    const hx = x - 18.6,
      hz = z - 37
    if (hypot(hx / 4.7, y / 3.8, hz / 3.9) < 1) {
      if (between(hx, 0.4, 2.4) && b > 2.4 && between(hz, 0, 1.8)) return 'eye'
      return hx > 2.7 ? 'black' : 'feather'
    }
    if (
      between(hx, 3, 10) &&
      b < 2.4 - (hx - 3) * 0.22 &&
      between(hz, -2.4 + (hx - 3) * 0.12, 0.6)
    )
      return 'beak'
    // A wing along each side
    const rim = (long: number) => sqrt(max(0, 1 - (x / long) ** 2)),
      wing = 11 + 9 * max(0, 1 - ((x + 9) / 12) ** 2)
    if (
      abs(x + 5) < 15 &&
      b > 11 * rim(22) - 0.6 &&
      b < 12 * rim(23) + 1.6 &&
      z >= 4 &&
      z < wing
    )
      return (z + x * 0.55 + 60) % 4 < 0.9 ? 'quill' : 'feather'
    const tail = x < -8 ? ((-8 - x) / 13) ** 2 * 7 : 0,
      breast = x > 8 ? ((x - 8) / 13) * 3 : 0,
      edge = 0.86 + 0.14 * min(1, z / 5),
      r = hypot(x / 21, y / 12.4)
    if (z >= -3 && z < 9 + tail + breast && r < edge)
      if (r > edge - 0.14 || z < 4 || abs(x) > 14) return 'feather'
    if (z < 4) return undefined
    if (between(x, -9, -2) && abs(b - 4.6) < 4 && z < 7) return 'red'
    return between(x, -11, -9) && b < 9 && z < 14 ? 'red' : undefined
  },
}

const SPEED_HULL = hull({
  half: 26,
  wide: 10.4,
  high: 8.6,
  draft: 5,
  floor: 2,
  from: 2,
  sheer: 2.4,
  deck: 6,
  lining: 'lining',
  skin: (_x, z, top) => {
    if (z < -0.6) return 'keel'
    return z < top - 1 && between(z, 3, 5.8) ? 'paint' : 'hull'
  },
})
const motorboat: Plan = {
  draft: 5,
  box: [68, 28, 32],
  frames: 1,
  cover: [26, 10.4, 11],
  seats: () => {
    const at = (side: number, second = false) =>
      sitting(
        -5,
        4.6 * side,
        5,
        [7, second ? 3 : 5],
        [
          [7, -2],
          [7, -2],
        ],
        second,
      )
    return [at(-1), at(-1), at(1, true)]
  },
  body: () =>
    all(
      outboard(-28, 6),
      (x, y, z) => {
        const b = abs(y),
          w = beam(x, 26, 10.4, 2),
          pane = 5 + (15 - z) * 0.55
        if (between(z, 8, 15) && b < 8.6 && between(x, pane - 1, pane + 0.4))
          return z > 14 || b < 0.5 ? 'chrome' : 'glass'
        if (
          z > 8 &&
          between(b, 7.8, 8.8) &&
          x > -2 &&
          x <= pane &&
          z < 9 + (x + 2) * 0.55
        )
          return 'glass'
        // The rail around the bow
        if (x > 14 && between(b, w - 1.4, w - 0.4) && between(z, 9, 12.6))
          if (z > 11.8 || x % 4 < 0.8) return 'chrome'
        for (const at of [-5, -17]) {
          const bench = b < 8 && (at < -9 || b > 1.2)
          if (bench && abs(x - at) < 3 && z >= 2 && z < 5) return 'seat'
          if (bench && between(x, at - 4.6, at - 3) && z >= 2 && z < 10)
            return z > 9 ? 'paint' : 'seat'
        }
        return between(hypot(x - 3.4, z - 9), 1.4, 2.4) && abs(y + 4.6) < 2.4
          ? 'black'
          : undefined
      },
      SPEED_HULL,
    ),
}

/** Where the oars are in each picture: how far back, and how high. */
const STROKE = [
  [-6, 0.42],
  [0, 0.42],
  [6, 0.4],
  [0, 0.2],
]
const rowboat: Plan = {
  draft: 4,
  box: [48, 48, 28],
  frames: 4,
  cover: [20, 8.6, 7],
  seats: (frame) => {
    const pull = [8, 6.5, 4.5, 6.5][frame],
      at = (x: number, hands: [number, number], second = false) =>
        sitting(
          x,
          0,
          5.2,
          hands,
          [
            [8, -3],
            [8, -3],
          ],
          second,
        ),
      rows = at(-2, [pull, 3])
    return [rows, rows, at(-13, [6, 1.5], true)]
  },
  body: (frame, state) =>
    all(
      (x, y, z) => {
        const b = abs(y)
        for (const at of [-12, -2, 9])
          if (
            abs(x - at) < 1.8 &&
            b < min(7.6, beam(x, 20, 8, 0) - 0.4) &&
            z >= 4 &&
            z < 5.2
          )
            return 'plank'
        if (state !== 'used')
          // The oars lie on the benches.
          return abs(b - 3) < 0.7 && between(x, -15, 13) && between(z, 5.2, 6.4)
            ? x > 9
              ? 'red'
              : 'rope'
            : undefined
        const [back, dip] = STROKE[frame],
          out = b - 7,
          at = 3 - (out / 14) * back,
          high = 8 - out * dip
        if (between(b, 3, 16) && hypot(x - at, z - high) < 0.9) return 'rope'
        return between(b, 15, 22) &&
          abs(x - at) < 1.7 &&
          abs(z - max(0.7, high)) < 0.8
          ? 'red'
          : undefined
      },
      hull({
        half: 20,
        wide: 8.6,
        high: 7,
        draft: 4,
        floor: 1,
        from: -2,
        sheer: 3,
        lining: 'spar',
        skin: (_x, z, top) =>
          z > top - 1.1 ? 'paint' : (z + 20) % 2.4 < 0.6 ? 'spar' : 'plank',
      }),
    ),
}

/** The mast with its two sails; they swell to one side. */
const rig: At = (x, y, z) => {
  const back = 4 - x,
    part = back / 24,
    swell = part * 7 + sin(min(1, max(0, part)) * PI) * 2
  if (between(back, 0, 23) && between(z, 18, 76 - back * 3))
    if (abs(y - swell) < 0.75)
      return between(z, 46, 54) ? 'red' : z % 13 < 0.5 ? 'sailSeam' : 'sail'
  if (between(back, 0, 23.5) && between(z, 16.4, 18.1) && abs(y - swell) < 0.9)
    return 'spar'
  const ahead = x - 6
  return between(ahead, 0, 17) &&
    between(z, 13 + ahead * 0.1, 60 - ahead * 3.05) &&
    abs(y - 1.5 * sin((ahead / 17) * PI)) < 0.75
    ? 'sail'
    : undefined
}
const sailboat: Plan = {
  draft: 4,
  box: [54, 26, 84],
  frames: 1,
  cover: [23, 9.4, 8],
  seats: () => {
    const at = (side: number, second = false) =>
      sitting(
        second ? -5 : -11,
        3.6 * side,
        5,
        second ? [6, 2] : [-3, 3],
        [
          [7, -2],
          [7, -2],
        ],
        second,
      )
    return [at(-1), at(-1), at(1, true)]
  },
  body: (_, state) =>
    all(
      state === 'dry'
        ? // The mast is down.
          (x, y, z) =>
            between(x, -24, 24) && hypot(y, z - 10) < 1.1
              ? x > 21 || x < -21
                ? 'red'
                : 'spar'
              : between(x, -20, 5) && hypot(y - 2.4, z - 9.6) < 1.6
                ? 'sail'
                : undefined
        : (x, y, z) => {
            const b = abs(y)
            if (hypot(x - 5, y) < 0.9 && z > 0 && z < 83) return 'spar'
            if (between(x, -2, 4.2) && between(z, 78, 82) && b < 0.7)
              return 'red'
            if (state === 'used') return rig(x, y, z)
            // The sail is rolled up on its boom.
            return between(x, -19, 4.2) && hypot(y, z - 17) < 1.9
              ? x % 6 > -0.8 && x % 6 < 0
                ? 'rope'
                : z < 16
                  ? 'spar'
                  : 'sail'
              : undefined
          },
      (x, y, z) =>
        between(x, -13, -9) && abs(y) < 8 && z >= 3 && z < 5
          ? 'plank'
          : undefined,
      hull({
        half: 23,
        wide: 9.4,
        high: 7.6,
        draft: 4,
        floor: 2,
        from: 0,
        sheer: 1.6,
        deck: 7,
        lining: 'plank',
        skin: (_x, z, top) =>
          z > top - 1 || between(z, 3, 5) ? 'hull' : 'paint',
      }),
    ),
}

const dinghy: Plan = {
  draft: 1.5,
  box: [52, 27, 28],
  frames: 1,
  cover: [18, 9.8, 6],
  seats: () => {
    const at = (x: number, second = false) =>
      sitting(
        x,
        second ? 2.5 : -2,
        4.6,
        second ? [6, 1] : [6, 2],
        [
          [8, -3],
          [8, -3],
        ],
        second,
      )
    return [at(-10), at(-10), at(2, true)]
  },
  body: () =>
    all(outboard(-20, 5), (x, y, z) => {
      const b = abs(y),
        nose = max(0, x - 8),
        lift = nose * 0.16,
        h = z - 3.2 - lift
      if (between(x, -21, -18) && hypot(b - 7.2, h) < 3.5 * (1 - (-18 - x) / 5))
        return 'black'
      if (x >= -18 && hypot(hypot(nose, b) - 7.2, h) < 3.5) {
        if (x < 8 && abs(((x + 44) % 12) - 6) < 0.7) return 'black'
        return between(z - lift, 2.5, 3.7) && b > 9 ? 'hull' : 'paint'
      }
      if (between(x, -18, -16.4) && b < 5 && z >= 0 && z < 7) return 'spar'
      if (abs(x - 3) < 1.8 && b < 6 && z >= 4.4 && z < 5.6) return 'plank'
      return hypot(max(0, x - 6), b) < 6.4 &&
        between(x, -17, 14) &&
        z >= 0 &&
        z < 1.2
        ? 'rubber'
        : undefined
    }),
}

/** A cover over a boat, with snow on it. */
function cover([half, wide, high]: Plan['cover']): At {
  return (x, y, z) => {
    const w = beam(x, half + 0.8, wide + 0.9, 2),
      b = abs(y)
    if (w < 0 || b > w || z < high - 6) return undefined
    const top =
      high +
      6 * (1 - (b / (wide + 1)) ** 1.6) * (1 - (abs(x) / (half + 3)) ** 3)
    if (z > top) return undefined
    if (z > top - 1.5 && b < w * (0.72 + 0.12 * sin(x * 0.7))) return 'snow'
    return (x + 60) % 11 < 0.8 ? 'rope' : 'tarp'
  }
}

/** So high above the ground a boat lies on its blocks. */
const BLOCKS = 4

/** All that a boat can look like. */
export interface BoatLook {
  draft: number
  /** On the water without anybody, with the player, and with somebody beside them. */
  empty: Model
  driven: Model[]
  /** Out of the water, with its keel at 0. */
  dry: Model
  /** The same under a cover, and on land with blocks under it. */
  covered: Model
  stored: Model
}

function build({
  draft,
  box,
  frames,
  body,
  seats,
  cover: over,
}: Plan): BoatLook {
  const [length, width, height] = box,
    make = (at: At, more = 0) => model(length, width, height + more, at),
    list = Array.from({ length: frames }, (_, i) => i),
    afloat = (at: At): Model => make((x, y, z) => at(x, y, z)),
    raised = (at: At, by: number): Model =>
      make((x, y, z) => at(x, y, z - by), by),
    dry = body(0, 'dry'),
    tarp = cover(over),
    [half] = over,
    // What stands higher than the cover is taken off.
    under: At = (x, y, z) =>
      tarp(x, y, z) ?? (z < over[2] ? dry(x, y, z) : undefined),
    lies = BLOCKS + draft,
    blocks: At = (x, y, z) =>
      abs(abs(x) - half * 0.5) < 1.6 &&
      abs(y) < 7 &&
      z < BLOCKS + max(0, abs(y) - 3) * 0.8
        ? 'wood'
        : undefined
  return {
    draft,
    empty: afloat(body(0, 'free')),
    driven: list.map((i) => {
      const [alone, first, second] = seats(i),
        shape = body(i, 'used'),
        one = afloat(all(alone, shape))
      share(one, afloat(all(first, second, shape)))
      return one
    }),
    dry: raised(dry, draft),
    covered: raised(under, draft),
    stored: make(
      all((x, y, z) => under(x, y, z - lies), blocks),
      lies + 8,
    ),
  }
}

export const BOATS = {
  pedalo: build(pedalo),
  swan: build(swan),
  motorboat: build(motorboat),
  rowboat: build(rowboat),
  sailboat: build(sailboat),
  dinghy: build(dinghy),
}
