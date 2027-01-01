import { type Look, rgb, SCALE } from '../map/art'
import type { Figure, Model, Tones } from './model'

/** How somebody sits or stands on a vehicle. */
export interface Pose {
  /** Where the hips are. */
  x: number
  z: number
  /** The feet: how far in front of the hips and how high, left and right. */
  feet: [[number, number], [number, number]]
  /** Where the hands reach to; without it the arms are spread. */
  hands?: [number, number]
}

/** Is the point within `r` of the line from a to b? All in the plane x, z. */
const near = (
  x: number,
  z: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  r: number,
) => {
  const u = bx - ax,
    v = bz - az,
    t = Math.max(
      0,
      Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1)),
    )
  return Math.hypot(ax + t * u - x, az + t * v - z) < r
}
export { near }

const { abs, hypot, max } = Math

/** A round shape of a figure: is the point in it? */
const round = (a: number, b: number, long: number, wide: number, r: number) =>
  hypot(max(0, abs(a) - long + r), max(0, abs(b) - wide + r)) < r

/** The brim, the band and the crown. */
const topHat = (a: number, y: number, h: number) => {
  if (h < 17.8) return round(a, y, 7.2, 7.2, 5) ? 'hatSide' : undefined
  if (h >= 25 || !round(a, y, 4.6, 4.6, 3.4)) return undefined
  return h < 19.6 ? 'scarf' : h > 23 ? 'hatTop' : 'hatSide'
}

/** Head and body with the measures of a figure on foot, from the hips up. */
const upper = (visor: boolean, helmet = true, hat = false): Model => ({
  length: 13,
  width: 13,
  height: hat ? 26 : 21,
  at(a, y, h) {
    if (hat && h > 16.4) return topHat(a, y, h)
    const b = abs(y),
      low = visor ? 9 : a < -2 ? 14.5 : 16,
      dome = 6 - max(0, h - 17.5) ** 2 * 0.2
    if (h > low && round(a, b, dome, dome, 3.5)) {
      if (visor && h > 11.5 && h < 17 && a > 1.5)
        return h > 16 ? 'visorEdge' : h > 14.8 ? 'visorTop' : 'visor'
      if (!helmet) return 'crown'
      if (b < 1) return 'stripe'
      if (h < low + 1 || a < -3) return h > 19 ? 'helmTop' : 'helmLow'
      return h > 19 ? 'helmTop' : h > 16.8 || visor ? 'helm' : 'helmLow'
    }
    if (h > 9 && h < 18 && round(a, b, 5.5, 5.5, 3))
      return a < 0 || h > 15.4 ? 'locks' : 'face'
    if (h > 7.6 && h <= 9.2 && round(a, b, 5, 5.5, 3)) return 'scarf'
    if (h > 4 && h <= 7.6 && a > 3.4 && a < 4.8 && y > 0.6 && y < 3.6)
      return 'scarf'
    if (h <= 7.6 && round(a, b, 4.2, 5.5, 3))
      return h < 1.6 ? 'jeans' : h < 2.1 ? 'belt' : 'shirt'
    return undefined
  },
})
/** How much shorter the body of a child is on wheels; the legs reach the pedals. */
const LESS = 2.5
/** The same with a shorter body. */
const small = (model: Model): Model => ({
  ...model,
  height: model.height - LESS,
  at: (a, y, h) => model.at(a, y, h < 3 ? h : h + LESS),
})
/** As small as the figures on foot are. */
const scaled = ({ length, width, height, at }: Model): Model => ({
  length: Math.ceil(length * SCALE),
  width: Math.ceil(width * SCALE),
  height: Math.round(height * SCALE),
  at: (a, y, h) => at(a / SCALE, y / SCALE, h / SCALE),
})
const UPPER = {
  helmet: scaled(upper(false)),
  visor: scaled(upper(true)),
  bare: scaled(upper(false, false)),
  hat: scaled(upper(false, false, true)),
}

const SMALL = {
  helmet: scaled(small(upper(false))),
  visor: scaled(small(upper(true))),
  bare: scaled(small(upper(false, false))),
  hat: scaled(small(upper(false, false, true))),
}
/** So many half units a child is lower. */
const LOWER = (UPPER.helmet.height - SMALL.helmet.height) * 2

/** Arms and legs. They reach for the vehicle and are drawn along with it. */
export function limbs(
  x: number,
  y: number,
  z: number,
  pose: Pose,
  /** The hands rest in the lap. */
  rests = false,
) {
  const b = abs(y),
    h = (z - pose.z) / SCALE,
    a = x - pose.x
  if (rests) {
    if (b > 3.6 && b < 5.4 && near(a, h, -0.5, 6, 4, 1.5, 1.4))
      return a > 2.6 ? 'skin' : 'shirt'
  } else if (pose.hands) {
    if (
      b > 4.6 * SCALE &&
      b < 7.2 * SCALE &&
      near(x, z, pose.x, pose.z + 6.2 * SCALE, ...pose.hands, 1.4)
    )
      return x > pose.hands[0] - 1.6 ? 'skin' : 'shirt'
  } else if (
    b > 5 &&
    b < 9.5 &&
    abs(a) < 1.4 &&
    abs(h - 5.8 + (b - 5) * 0.6) < 1.4
  )
    return b > 8 ? 'skin' : 'shirt'
  if (b < 0.8 || b > 4.4) return undefined
  const [fx, fz] = pose.feet[y < 0 ? 0 : 1],
    foot = pose.x + fx
  if (x > foot - 1.8 && x < foot + 3 && z > fz && z < fz + 2) return 'shoe'
  return near(x, z, pose.x, pose.z + 0.5, foot, fz + 2, 1.8)
    ? 'jeans'
    : undefined
}

/**
 * Somebody on a vehicle, who looks like the character on foot with a helmet.
 * The model has to be 17 units higher than the hips.
 */
export const ridden = (
  size: Pick<Model, 'length' | 'width' | 'height'>,
  vehicle: Model['at'],
  pose: Pose,
  visor = false,
): Model => ({
  ...size,
  at: (x, y, z) => vehicle(x, y, z) ?? limbs(x, y, z, pose),
  figure: {
    x: pose.x * 2,
    z: Math.round(pose.z * 2),
    model: visor ? UPPER.visor : UPPER.helmet,
    child: visor ? SMALL.visor : SMALL.helmet,
    less: LOWER,
    face: !visor,
  },
})

/** Head and body of whoever sits behind glass. */
export const behindGlass = (child: boolean, helmet: boolean) =>
  (child ? SMALL : UPPER)[helmet ? 'helmet' : 'bare']

/** Head and body without a helmet, `across` to the right of the middle. */
export const bare = ({ x, z }: Pose, across: number, hat = false): Figure => ({
  x: x * 2,
  y: across * 2,
  z: Math.round(z * 2),
  model: hat ? UPPER.hat : UPPER.bare,
  child: hat ? SMALL.hat : SMALL.bare,
  less: LOWER,
  face: true,
})

/** The same model higher above the ground, as in a jump. */
export const lifted = (model: Model, by: number): Model => ({
  ...model,
  height: model.height + by,
  at: (x, y, z) => model.at(x, y, z - by),
  figure: model.figure && { ...model.figure, z: model.figure.z + by * 2 },
})

/** The colours of somebody in or on a vehicle. */
export interface Clothes {
  key: string
  /** Whose they are, for what is drawn from the side. */
  look?: Look
  tones: Record<string, Tones>
}

/** Lighter or darker, from -1 to 1. */
const shade = (colour: string, by: number) =>
  '#' +
  [...rgb(colour)]
    .slice(0, 3)
    .map((v) =>
      Math.round(by > 0 ? v + (255 - v) * by : v * (1 + by))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
const tones = (colour: string, top = shade(colour, 0.2)): Tones => [
  top,
  colour,
  shade(colour, -0.22),
]

/** Dresses a rider like a figure on foot. */
export function clothes(look: Look): Clothes {
  const { skin, hair, hl, shirt, pants, shoe, scarf = shirt, hat } = look,
    { beard, moustache, whiskers, beardHair, eyes, mark, ears, glasses } = look,
    face = [beard, moustache, whiskers, beardHair, eyes, mark, ears, glasses],
    bald = look.cut === 'bald',
    top = hat ?? (bald ? skin : hair)
  return {
    key: [
      skin,
      hair,
      shirt,
      pants,
      shoe,
      scarf,
      hat,
      bald,
      look.child,
      ...face,
    ].join(),
    look,
    tones: {
      skin: tones(skin),
      hair: hat || bald ? tones(top) : tones(hair, hl),
      crown: tones(top),
      locks: tones(bald ? skin : hair),
      shirt: tones(shirt),
      scarf: tones(scarf),
      jeans: tones(pants),
      shoe: tones(shoe),
    },
  }
}
