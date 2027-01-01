import { type Canvas, hash, line, type Look, mk, noise, R } from '../map/art'
import { pose } from '../map/poses'
import type { Drive } from './drive'
import { HEADINGS, type Model, paint, type Picture, type Tones } from './model'
import { GOODS_TONES, type Pile, PILES, SHAPES } from './opentrailer'
import { model } from './parts'
import { ridden } from './rider'

const { abs, hypot, max, min, sqrt } = Math
type At = Model['at']

/** It goes as fast everywhere, a little slower than somebody without one. */
export const BARROW: Drive = {
  length: 40,
  width: 13,
  speed: 72,
  offroad: 72,
  power: 320,
  radius: 12,
  light: true,
}

/** The colour that stands for the old one of wood, which has a shape of its own. */
export const WOODEN = 2
/** So many piles are seen in it at most. */
export const BARROW_PLACES = 4

const METAL: Tones = ['#c4c8d0', '#9a9fa9', '#737986']
const TIMBER: Tones = ['#c98f58', '#a8703e', '#7a4e2a']
const ALWAYS: Record<string, Tones> = {
  ...GOODS_TONES,
  // The helmet of whoever sits in it
  paint: ['#ffe07a', '#f0bc30', '#b88618'],
  grip: ['#4a4854', '#2f2d38', '#22202a'],
  tread: ['#6a5040', '#4a382c', '#382a20'],
}
export const BARROW_COLOURS: Record<string, Tones>[] = [
  {
    ...ALWAYS,
    frame: METAL,
    tub: ['#6fa87c', '#3f7a4e', '#2f5f3c'],
    brim: ['#a6d4ae', '#6fa87c', '#3f7a4e'],
    inside: ['#4b8a5b', '#376d46', '#2a5636'],
  },
  {
    ...ALWAYS,
    frame: METAL,
    tub: ['#ee7a60', '#d2452f', '#98301f'],
    brim: ['#ffb09a', '#ee7a60', '#b03f2e'],
    inside: ['#c8452f', '#a83824', '#842a1c'],
  },
  {
    ...ALWAYS,
    frame: TIMBER,
    tub: ['#d9a066', '#b87a44', '#87552e'],
    brim: ['#e8bc88', '#c98f58', '#8a5f38'],
    inside: ['#a86e3c', '#8f5c32', '#6c4424'],
  },
]

/** The middle of the tub is this far in front of the middle of the whole. */
const AHEAD = 3
const AXLE = 13
const FLOOR = 5.5
const TOP = 13
/** The grips, as seen from the middle, and where whoever pushes it stands. */
const GRIP = { along: -19, across: 5, high: 10 }
const BEHIND = -22

/** How far a point is outside the tub, which gets wider to the top. */
function outside(x: number, y: number, z: number, wooden: boolean) {
  const t = (z - FLOOR) / (TOP - FLOOR)
  if (wooden) return max(x - 6 - t * 3, -8 - t * 0.5 - x, abs(y) - 5 - t * 1.4)
  const round = 2.4,
    front = 3.5 + t * 7 - round,
    rear = -6 - t * 3 + round,
    side = 3.8 + t * 2.8 - round
  return hypot(max(0, x - front, rear - x), max(0, abs(y) - side)) - round
}

function wheelAt(x: number, y: number, z: number, wooden: boolean) {
  const r = wooden ? 4.6 : 4,
    d = hypot(x - AXLE, z - r)
  if (abs(y) >= (wooden ? 0.9 : 1.3) || d >= r) return undefined
  if (d < 0.9) return 'frame'
  if (!wooden) return d > r - 1.6 ? 'tyre' : 'chrome'
  if (d > r - 1) return 'tread'
  return abs(x - AXLE) < 0.6 || abs(z - r) < 0.6 ? 'frame' : undefined
}

const hollow =
  (load: At | undefined, wooden: boolean): At =>
  (a, y, z) => {
    const x = a - AHEAD,
      b = abs(y),
      wheel = wheelAt(x, y, z, wooden)
    if (wheel) return wheel
    // From the axle below the tub to the grips
    const side = x > 5 ? 1.8 + (AXLE - x) * 0.28 : 4.2 + (5 - x) * 0.05,
      high = x > -7 ? 4 + (AXLE - x) * 0.06 : 5.2 + (-7 - x) * 0.33
    if (
      x > -23 &&
      x < AXLE + 0.8 &&
      abs(b - side) < 0.75 &&
      abs(z - high) < 0.8
    )
      return x < -18 ? 'grip' : 'frame'
    if (x < -5 && x > -7 && b > 3.6 && b < 5 && z < 6) return 'frame'
    if (z >= TOP) return load?.(x, y, z)
    if (z < FLOOR - 0.6) return undefined
    const out = outside(x, y, max(FLOOR, z), wooden)
    if (out >= 0) return undefined
    if (z > TOP - 0.9 && out > -1.2) return 'brim'
    if (out > -0.9 || z < FLOOR + 0.5)
      return wooden && ((z * 2) | 0) % 5 === 0 ? 'inside' : 'tub'
    return (
      load?.(x, y, z) ?? (out > -1.3 || z < FLOOR + 1 ? 'inside' : undefined)
    )
  }

/** What is loose lies in a heap that grows with each pile. */
const LOOSE: Partial<Record<Pile, [tones: string[], high: number]>> = {
  leaves: [['leafA', 'leafB', 'leafC', 'leafA', 'leafD'], 6],
  snow: [['snowA', 'snowA', 'snowB'], 5.5],
  dung: [['dungA', 'dungB', 'dungA', 'hayB'], 5],
  straw: [['hayA', 'hayA', 'hayB'], 8],
}
const mound =
  ([tones, high]: [string[], number], part: number): At =>
  (x, y, z) => {
    const u = (x - 0.6) / 9.6,
      v = y / 6.3,
      q = 1 - u * u - v * v * 0.9
    if (q <= 0) return undefined
    const X = Math.round(x * 2),
      Y = Math.round(y * 2),
      top =
        8 +
        (TOP - 9) * part +
        high * part * sqrt(q) +
        (noise(X + 90, Y + 90, 3, 1) - 0.5) * 2.4
    return z < top
      ? tones[
          Math.floor(hash(X >> 1, Y >> 1, 1 + Math.round(z)) * tones.length)
        ]
      : undefined
  }

/** Logs lie along it, so that one sees at once what they are. */
const logs =
  (rows: number): At =>
  (x, y, z) => {
    for (let row = 0; row < rows; row++) {
      const n = [3, 4, 3, 2][row]
      for (let i = 0; i < n; i++) {
        const r = hypot(y - (i - (n - 1) / 2) * 3.3, z - 8 - row * 3),
          end = 8.5 + ((i + row) % 2) * 1.2,
          start = -8 + (i % 2)
        if (r >= 1.8 || x <= start || x >= end) continue
        if (x > end - 0.9 || x < start + 0.8) return r < 0.8 ? 'ring' : 'cut'
        return 'bark'
      }
    }
    return undefined
  }

const moved =
  (shape: At, dx: number, dz: number): At =>
  (x, y, z) =>
    z < dz ? undefined : shape(x - dx, y, z - dz)

/** What lies in it; `piles` are places in `PILES`. */
function load(piles: readonly number[]): At | undefined {
  if (!piles.length) return undefined
  const names = piles.map((n) => PILES[n]).filter((name) => !!name),
    [first] = names,
    loose = LOOSE[first]
  if (loose) return mound(loose, min(1, names.length / BARROW_PLACES))
  if (first === 'wood' && names.every((name) => name === 'wood'))
    return logs(min(4, names.length + 2))
  // One in the rear, one in front, and one on top of them
  const parts = names
    .slice(0, 3)
    .map((name, i) =>
      moved(SHAPES[name], [-3.6, 5, 0.4][i], i === 2 ? 14.5 : 8.5),
    )
  return (x, y, z) => {
    for (const part of parts) {
      const found = part(x, y, z)
      if (found) return found
    }
    return undefined
  }
}

const SIZE = { length: 50, width: 18 }

export const barrow = (piles: readonly number[], wooden: boolean): Model =>
  model(SIZE.length, SIZE.width, 28, hollow(load(piles), wooden))

const taken = [false, true].map((wooden) =>
  ridden({ ...SIZE, height: 31 }, hollow(undefined, wooden), {
    x: -1,
    z: 9.5,
    feet: [
      [10, 3],
      [11, 3.5],
    ],
    hands: [6, 13.5],
  }),
)
/** With somebody who sits in it. */
export const passenger = (wooden: boolean): Model => taken[+wooden]

/** Whoever pushes a vehicle: the figure, and its arms, which are above the grips. */
export interface Pusher {
  /** Where the figure stands, from the middle of the wheelbarrow. */
  x: number
  y: number
  figure: Picture
  arms: Picture
}

/** To which side a figure looks that walks this way. */
export function sideOf(heading: number): number {
  const angle = (heading / HEADINGS) * Math.PI * 2,
    c = Math.cos(angle),
    s = Math.sin(angle)
  return abs(c) > abs(s) - 0.01 ? (c > 0 ? 2 : 1) : s > 0 ? 0 : 3
}

const ARMS = { w: 64, h: 64 }

/** `closer` is for what has its grips nearer to its middle than a wheelbarrow. */
export function pusher(
  look: Look,
  heading: number,
  step: number,
  closer = 0,
): Pusher {
  const angle = (heading / HEADINGS) * Math.PI * 2,
    c = Math.cos(angle),
    s = Math.sin(angle),
    side = sideOf(heading),
    along = side === 1 || side === 2,
    figure = pose(look, side, step),
    grip = GRIP.along + closer,
    behind = BEHIND + closer,
    x = c * behind,
    y = s * behind + (along ? 3 : 2),
    short = look.child ? 5 : 0,
    [arms, g] = mk(ARMS.w, ARMS.h),
    // The grips from the feet of the figure
    grips = [-1, 1]
      .map((k) => [
        c * grip - s * GRIP.across * k - x,
        s * grip + c * GRIP.across * k - GRIP.high - y,
      ])
      .sort((a, b) => (along ? b[1] - a[1] : a[0] - b[0])),
    X = ARMS.w / 2,
    Y = ARMS.h / 2 + 12
  // From the side the other arm is behind the body.
  for (const [i, [u, v]] of (along ? grips.slice(0, 1) : grips).entries()) {
    const from = along ? 0 : (i ? 1 : -1) * 5.5,
      high = 14 - short
    line(g, X + from - 1, Y - high, X + u - 1, Y + v, 2.5, look.shirt)
    R(g, X + u - 1.5, Y + v - 0.5, 3, 2.5, look.gloves ?? look.skin)
  }
  return {
    x,
    y,
    figure: picture(figure, figure.w / 2, figure.h - 1),
    arms: picture(arms, X, Y),
  }
}

const picture = (canvas: Canvas, dx: number, dy: number): Picture => ({
  canvas,
  dx,
  dy,
  rise: dy,
})

const lying = new Map<string, Canvas>()

/** What was tipped out and lies on the ground; its place is at the bottom in the middle. */
export function heapPicture(pile: Pile, count: number): Canvas {
  const loose = LOOSE[pile],
    size = Math.min(4, loose ? count : Math.ceil(count / 3)),
    key = `${pile},${size}`
  let c = lying.get(key)
  if (c) return c
  const shape: At = loose
    ? (x, y, z) => {
        const wide = 6.5 + size * 1.1,
          q = 1 - (x / wide) ** 2 - (y / (wide * 0.72)) ** 2,
          X = Math.round(x * 2),
          Y = Math.round(y * 2)
        if (q <= 0) return undefined
        const top =
          (3.5 + size * 1.2) * sqrt(q) + (noise(X + 90, Y + 90, 3, 4) - 0.5) * 2
        return z < top
          ? loose[0][
              Math.floor(
                hash(X >> 1, Y >> 1, 1 + Math.round(z)) * loose[0].length,
              )
            ]
          : undefined
      }
    : (x, y, z) => {
        for (let i = 0; i < size; i++) {
          const [u, v, up] = [
              [0, -3, 0],
              [-4.6, 4, 0],
              [4.6, 4, 0],
              [0, 0, 6],
            ][i],
            found = z >= up ? SHAPES[pile](x - u, y - v, z - up) : undefined
          if (found) return found
        }
        return undefined
      }
  c = paint(model(28, 24, 18, shape), 0, BARROW_COLOURS[0]).canvas
  lying.set(key, c)
  return c
}
