import { type Look, rgb, SCALE } from '../map/art'
import type { Figure, Model, Tones } from './model'

/** From the feet to the hips of somebody who stands as on foot, in units. */
export const LEGS = 6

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

const { abs } = Math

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
    head: visor ? 'visor' : 'helmet',
  },
})

/** Head and body without a helmet, `across` to the right of the middle. */
export const bare = ({ x, z }: Pose, across: number, hat = false): Figure => ({
  x: x * 2,
  y: across * 2,
  z: Math.round(z * 2),
  head: hat ? 'topHat' : 'own',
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
