import { share } from './companion'
import type { Drive } from './drive'
import { horse } from './horsetrailer'
import type { Model, Tones } from './model'
import { bare, limbs, near, type Pose } from './rider'

const { abs, hypot, max, min, sin, atan2, PI } = Math
type At = Model['at']

/** Horses in front of a vehicle. Each is a picture of its own, as is the pole. */
export interface Team {
  /** Where the horses are, along and across the middle of it all. */
  horses: [along: number, across: number][]
  /** Where the middle of the pictures of the carriage and of the pole is. */
  body: number
  pole: { at: number; model: Model }
  /** The coats of the horses, for each colour of the carriage. */
  coats: number[][]
  /** What it looks like when snow lies, if it has runners then. */
  sled?: { empty: Model; driven: Model; coached: Model }
  /** With a coachman on the box. */
  coached: Model
}

/** So much larger horses are here than in the trailers, beside people on the box. */
const TALL = 1.12
/** How far the two horses of a pair are from the middle. */
const ASIDE = 8
/** So many pictures make up one stride, and so far a horse gets with each. */
export const GAITS = 4
export const STRIDE = 9

export const LANDAU: Drive = {
  length: 112,
  width: 27,
  speed: 120,
  offroad: 90,
  power: 55,
  radius: 42,
}
export const PRAIRIE: Drive = {
  ...LANDAU,
  length: 116,
  speed: 105,
  offroad: 80,
  power: 45,
}
export const GIG: Drive = {
  length: 84,
  width: 26,
  speed: 145,
  offroad: 110,
  power: 80,
  radius: 26,
}

const plain = (...tones: [string, string, string]): Tones => tones
/** What does not depend on the colour of the carriage. */
export const CARRIAGE_TONES: Record<string, Tones> = {
  strap: plain('#4a3026', '#35211a', '#241612'),
  spoke: plain('#d9a860', '#b9813f', '#85592b'),
  hide: plain('#b8483c', '#93322b', '#66211f'),
  gold: plain('#ffe28a', '#e0b040', '#a87c26'),
  canvas: plain('#fff8e6', '#efe2c2', '#cdb98f'),
  hoop: plain('#efe2c2', '#d8c59c', '#b39e74'),
}

/** A horse in its harness; its legs swing in each but the first picture. */
const harnessed = (coat: number, stride: number): Model => ({
  length: 56,
  width: 13,
  height: 34,
  at(x, y, z) {
    const b = abs(y)
    // The reins lie above the back and end at the bridle.
    if (abs(b - 2.6) < 0.5 && near(x, z, -20, 23.5, 15, 26.5, 0.6))
      return 'strap'
    const a = x / TALL,
      h = z / TALL
    let along = a
    if (h < 11 && stride) {
      const at = a < 0 ? 0 : 2.4,
        phase = ((stride - 1) / GAITS) * 2 * PI + 0.6
      along -= sin(phase + at + (y > 0 ? PI : 0)) * (11 - h) * 0.34
    }
    const part = horse(coat, along, y / TALL, h)
    if (!part?.startsWith('coat')) return part
    // Collar, girth and trace, and the noseband
    const neck = a - 6 - (h - 14) * 0.55,
      wide = b / TALL
    if (h > 10 && h < 22 && a > 4 && abs(neck - 0.2 - (18 - h) * 0.1) < 1)
      return 'strap'
    if (h > 9 && h < 17.5 && abs(a + 0.5) < 0.7) return 'strap'
    if (wide > 3.4 && abs(h - 13) < 0.6) return 'strap'
    return a > 16 && a < 17 ? 'strap' : part
  },
})
const stable = new Map<string, Model>()
/** The model of a horse: 0 stands, the others follow each other as it trots. */
export function teamHorse(coat: number, stride: number): Model {
  const key = `${coat},${stride}`
  let model = stable.get(key)
  if (!model) stable.set(key, (model = harnessed(coat, stride)))
  return model
}

/** A wheel of wood, through which one sees. */
function spoked(x: number, b: number, z: number, cx: number, r: number) {
  if (b > 13.2) return undefined
  const d = hypot(x - cx, z - r)
  // The axle
  if (b < 11.6) return d < 1 ? 'tyre' : undefined
  if (d >= r) return undefined
  if (d > r - 0.9) return 'tyre'
  if (d > r - 2 || d < 1.7) return 'spoke'
  const turn = ((atan2(z - r, x - cx) + PI) / (PI / 4)) % 1
  return min(turn, 1 - turn) * (PI / 4) * d < 0.6 ? 'spoke' : undefined
}

/** A runner from `from`, which bends up after `to`. */
function runner(x: number, b: number, z: number, from: number, to: number) {
  if (b < 9.5 || b > 10.9 || x < from) return undefined
  const up = max(0, x - to) ** 2 * 0.16
  if (x < to + 8 && abs(z - 1 - up) < 1) return 'spoke'
  return z < 9 && (abs(x - from - 8) < 0.8 || abs(x - to + 4) < 0.8)
    ? 'tyre'
    : undefined
}

/** The box on which the driver sits, with its footboard. */
function box(x: number, b: number, z: number, at: number, top: number) {
  if (b >= 9) return undefined
  if (x > at - 5 && x < at + 4) {
    if (z > top - 2.4 && z < top) return 'hide'
    if (z > top - 9 && z <= top - 2.4) return 'paint'
  }
  if (x > at - 6 && x < at - 4.6 && z >= top && z < top + 6) return 'hide'
  const rise = max(0, x - at - 8) * 1.1
  return x >= at + 4 && x < at + 12 && abs(z - top + 9 - rise) < 0.8
    ? 'paint'
    : undefined
}

/** Two benches that face each other, between low sides. */
const landau =
  (sled: boolean): At =>
  (x, y, z) => {
    const b = abs(y),
      low = sled
        ? runner(x, b, z, -52, 4)
        : (spoked(x, b, z, -43, 10) ?? spoked(x, b, z, -3, 7.6))
    if (low) return low
    const guard = hypot(x + 43, z - 10)
    if (!sled && guard > 11 && guard < 12.2 && z > 13 && b > 10.4 && b < 13.5)
      return 'black'
    const seat = box(x, b, z, -6, 21)
    if (seat) return seat
    if (abs(x + 12) < 1.5 && b > 10.6 && b < 13.4 && z > 17 && z < 24)
      return z > 22.6 || z < 18.2 ? 'gold' : 'lamp'
    // The sides are low in the middle, where the door is.
    const u = (x + 32) / 20,
      top = 17 + u * u * 6,
      floor = 8 + u * u * 4,
      wide = 11 - max(0, 12 - z) * 0.5
    if (abs(u) > 1 || z < floor || b > wide) return undefined
    if (abs(u) > 0.94 && z < top + 5)
      return z > top + 3.6
        ? 'gold'
        : b < wide - 1.4 && z > 14
          ? 'hide'
          : 'paint'
    if (z > top) return undefined
    if (b > wide - 1.3) {
      if (z > top - 1 || (z > floor + 4 && z < floor + 4.8)) return 'gold'
      return abs(abs(x + 32) - 5) < 0.4 ? 'seam' : 'paint'
    }
    if (z < floor + 1.4) return 'paint'
    return abs(u) > 0.55 && z < 15.6 ? 'hide' : undefined
  }

/** Of wood, with a cloth over hoops. */
const prairie: At = (x, y, z) => {
  const b = abs(y),
    low =
      spoked(x, b, z, -46, 9.4) ??
      spoked(x, b, z, -4, 7.6) ??
      box(x, b, z, -4, 20)
  if (low) return low === 'paint' ? 'wood' : low
  if (x < -58 || x > -10 || z < 9) return undefined
  const wide = 11.2
  if (z < 20) {
    if (b > wide) return undefined
    if (z < 10.4) return 'wood'
    if (b > wide - 1.3 || x < -57 || x > -11)
      return z > 18.8 || (z - 10.4) % 3.2 < 0.6 ? 'log' : 'wood'
    return z < 15 && b > wide - 5 ? 'hide' : undefined
  }
  const r = z < 22 ? b : hypot(b, (z - 22) * (wide / 20)),
    hoop = (x + 58) % 11.9 < 1.2
  return r < wide && r > wide - 1.1 ? (hoop ? 'hoop' : 'canvas') : undefined
}

/** Small, with a folded hood. */
const gig: At = (x, y, z) => {
  const b = abs(y),
    low = spoked(x, b, z, -8, 11.5)
  if (low) return low
  if (b < 9 && x > -18 && x < 2) {
    if (z > 11 && z < 17) return b > 8 && z > 16 ? 'gold' : 'paint'
    if (z >= 17 && z < 19.4 && x > -15) return 'hide'
  }
  if (b < 9 && x > -19 && x < -16.6 && z >= 17 && z < 27) return 'hide'
  if (b > 8 && b < 9 && x > -17 && x < -6 && z >= 17 && z < 22) return 'paint'
  if (b < 10 && x <= -16.6 && x > -26 && abs(z - 29.25 - x * 0.25) < 2.6)
    return (x + 30) % 3 < 0.8 ? 'seam' : 'black'
  const rise = max(0, x - 8) * 1.6
  if (b < 8 && x >= 2 && x < 12 && abs(z - 11.6 - rise) < 0.9) return 'paint'
  if (abs(x + 2) < 1.3 && b > 9 && b < 11 && z > 15 && z < 21)
    return z > 19.8 || z < 16 ? 'gold' : 'lamp'
  return undefined
}

const sits = (x: number, z: number, hands = true): Pose => ({
  x,
  z,
  feet: [
    [7, z - 7],
    [7, z - 7],
  ],
  ...(hands && { hands: [x + 7, z + 5] }),
})
/** So much higher is somebody with a top hat. */
const HAT = 5
/** So far from the middle two people sit who share the box. */
const BESIDE = 4.7

interface Plan {
  shape: At
  /** From where to where the carriage reaches, without the horses. */
  from: number
  to: number
  height: number
  /** Where the driver sits. */
  seat: [along: number, high: number]
  /** Where a second person sits, if not beside the driver. */
  bench?: [along: number, high: number]
}

/** The pictures of a carriage: empty, and with its driver, alone or not. */
function looks({ shape, from, to, height, seat, bench }: Plan) {
  const length = to - from,
    middle = (from + to) / 2,
    size = { length, width: 28, height },
    [x, z] = seat,
    pose = sits(x - middle, z),
    /** The reins as far as the horses. */
    reins = (a: number, y: number, h: number, across: number) =>
      abs(abs(y - across) - 3) < 0.5 &&
      near(a, h, pose.hands![0], pose.hands![1], length / 2, 24.5, 0.6)
        ? 'strap'
        : undefined,
    empty: Model = { ...size, at: (a, y, h) => shape(a + middle, y, h) },
    manned = (across: number, hat: boolean): Model => ({
      ...size,
      height: height + (hat ? HAT : 0),
      at: (a, y, h) =>
        empty.at(a, y, h) ??
        limbs(a, y - across, h, pose) ??
        reins(a, y, h, across),
      figure: bare(pose, across, hat),
    }),
    guest = bench
      ? sits(bench[0] - middle, bench[1], false)
      : sits(x - middle, z, false),
    drawn = (hat: boolean) => {
      const alone = manned(0, hat),
        beside = manned(bench ? 0 : -BESIDE, hat)
      share(alone, {
        ...beside,
        at(a, y, h) {
          const part = beside.at(a, y, h)
          if (part || bench) return part
          const limb = limbs(a, y - BESIDE, h, guest, true)
          return limb && `${limb}2`
        },
        guest: bare(guest, bench ? 0 : BESIDE),
      })
      return alone
    }
  return { empty, driven: drawn(false), coached: drawn(true), middle }
}

/** The pole between two horses, from the carriage on, with the bar for the traces. */
const pole = (from: number, to: number): Model => ({
  length: to - from,
  width: 28,
  height: 18,
  at(a, y, z) {
    const x = a + (to - from) / 2,
      b = abs(y)
    if (b < 0.8 && abs(z - 10 - x * 0.05) < 0.8) return 'spoke'
    if (b < 13 && abs(x - 5) < 0.8 && abs(z - 11) < 0.8) return 'spoke'
    return [3, 13].some((at) => abs(b - at) < 0.5) &&
      near(x, z, 5, 11, 22, 14, 0.5)
      ? 'strap'
      : undefined
  },
})
/** The two shafts beside a single horse. */
const shafts = (from: number, to: number): Model => ({
  length: to - from,
  width: 15,
  height: 18,
  at: (a, y, z) =>
    abs(abs(y) - 6.1) < 0.7 &&
    near(a, z, (from - to) / 2, 11, (to - from) / 2, 15, 0.8)
      ? 'spoke'
      : undefined,
})

/** Moves the plan of a carriage so that the middle with its horses is at 0. */
function carriage(
  plan: Plan,
  by: number,
  at: number,
  front: Model,
  start: number,
  pair: boolean,
  coats: number[][],
  sled?: At,
) {
  const { empty, driven, coached, middle } = looks(plan),
    runners = sled && looks({ ...plan, shape: sled }),
    team: Team = {
      horses: pair
        ? [
            [at + by, -ASIDE],
            [at + by, ASIDE],
          ]
        : [[at + by, 0]],
      body: middle + by,
      pole: { at: start + front.length / 2 + by, model: front },
      coats,
      coached,
      ...(runners && { sled: runners }),
    }
  return { empty, driven: [driven], team }
}

export const CARRIAGES = {
  landau: carriage(
    {
      shape: landau(false),
      from: -56,
      to: 20,
      height: 40,
      seat: [-7, 21],
      bench: [-46, 15],
    },
    -1,
    34,
    pole(6, 46),
    6,
    true,
    [
      [0, 0],
      [3, 3],
    ],
    landau(true),
  ),
  prairie: carriage(
    { shape: prairie, from: -60, to: 22, height: 44, seat: [-5, 20] },
    0,
    36,
    pole(8, 48),
    8,
    true,
    [[2, 2]],
  ),
  gig: carriage(
    { shape: gig, from: -28, to: 18, height: 40, seat: [-9, 19.5] },
    -15,
    34,
    shafts(8, 43),
    8,
    false,
    [[1]],
  ),
}
