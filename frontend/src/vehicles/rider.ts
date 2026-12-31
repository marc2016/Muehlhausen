import { type Look, rgb } from '../map/art'
import type { Model, Tones } from './model'

/** The player as others see them on a bicycle or a skateboard. */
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

/** Drawn like the character on foot, with the same large head and a helmet on it. */
export function rider(x: number, y: number, z: number, pose: Pose) {
  const b = Math.abs(y),
    h = z - pose.z,
    a = x - pose.x
  // Head, round at the top
  const over =
    Math.max(0, h - 14) ** 2 +
    Math.max(0, Math.abs(a - 0.3) - 1.8) ** 2 +
    Math.max(0, b - 2.8) ** 2
  // It sits a little wider than the head and comes down at the back.
  if (h > (a < -1.4 ? 12 : 13.8) && h < 17.2 && over < 9.5)
    return b < 0.8 || h < (a < -1.4 ? 12.6 : 14.4) ? 'white' : 'paint'
  if (h > 9 && h < 17 && over < 6) {
    // The strap
    if (b > 4 && a > 0.4 && a < 1.6) return 'black'
    if (a < 0.3 || (b > 4 && h > 12.5 && a < 2.4)) return 'locks'
    if (a > 3 && h > 11.4 && h < 13.4 && b > 1.4 && b < 2.6) return 'eye'
    return 'skin'
  }
  // Scarf and shirt
  if (h > 7.8 && h <= 9 && b < 4 && a > -3 && a < 4) return 'scarf'
  if (h >= 0 && h <= 7.8 && b < 4.4 && a > -2.8 && a < 3.2)
    return h < 1.2 ? 'jeans' : 'shirt'
  // Arms
  if (pose.hands) {
    if (
      b > 3.6 &&
      b < 5.6 &&
      near(x, z, pose.x, pose.z + 6.5, ...pose.hands, 1.2)
    )
      return x > pose.hands[0] - 1 ? 'skin' : 'shirt'
  } else if (
    b > 4 &&
    b < 9.5 &&
    Math.abs(a) < 1.2 &&
    Math.abs(h - 6.4 + (b - 4) * 0.3) < 1.2
  )
    return b > 8 ? 'skin' : 'shirt'
  // Legs
  const [fx, fz] = pose.feet[y < 0 ? 0 : 1]
  if (b > 1 && b < 3.8) {
    const foot = pose.x + fx
    if (x > foot - 1.5 && x < foot + 2.6 && z > fz && z < fz + 1.8)
      return 'shoe'
    if (near(x, z, pose.x, pose.z + 0.5, foot, fz + 1.5, 1.4)) return 'jeans'
  }
  return undefined
}

/** The same model higher above the ground, as in a jump. */
export const lifted = (model: Model, by: number): Model => ({
  ...model,
  height: model.height + by,
  at: (x, y, z) => model.at(x, y, z - by),
})

/** The colours of somebody in or on a vehicle. */
export interface Clothes {
  key: string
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
    bald = look.cut === 'bald',
    top = hat ?? (bald ? skin : hair)
  return {
    key: [skin, hair, shirt, pants, shoe, scarf, hat, bald].join(),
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
