import { build, type Shape } from './body'
import { CAR } from './car'
import { share } from './companion'
import type { Drive } from './drive'
import type { Model } from './model'
import { model } from './parts'
import { bare, limbs, type Pose } from './rider'

const { abs, hypot, max } = Math

/** The room that a car takes, and how it drives other than the small one. */
export const sized = ({ half, wide }: Shape, other: Partial<Drive>): Drive => ({
  ...CAR,
  length: Math.round(half * 2 - 1),
  width: Math.round(wide * 2 - 1),
  ...other,
})

export const TINY: Shape = {
  half: 16.5,
  wide: 9.4,
  belt: 11.5,
  roof: 19,
  axles: [10.5, -10.5],
  r: 4,
  clear: 2.6,
  fall: 0.25,
  front: 12,
  back: -15.8,
  lean: [6, 2.5, 1.4],
  posts: [-3.5],
  doors: [6, -4.5],
  round: 4.5,
  lamps: 'round',
}
export const ESTATE: Shape = {
  half: 24.5,
  wide: 10,
  belt: 11,
  roof: 17.4,
  axles: [15, -14.5],
  r: 4,
  clear: 2.4,
  fall: 0.1,
  front: 10.5,
  back: -24,
  lean: [6.5, 4, 1.4],
  posts: [-3, -12.5],
  doors: [7.5, -3, -11.5],
  extra: (x, y, z) => {
    const b = abs(y)
    return b > 6 &&
      b < 7 &&
      x > -18 &&
      x < 1 &&
      ((z > 18 && z < 18.9) ||
        (z >= 17.4 && z <= 18 && (x < -17 || x > 0 || abs(x + 8.5) < 0.6)))
      ? 'chrome'
      : undefined
  },
}
export const SALOON: Shape = {
  half: 24.5,
  wide: 10,
  belt: 11,
  roof: 17,
  axles: [15, -14.5],
  r: 4,
  clear: 2.4,
  fall: 0.1,
  front: 9.5,
  back: -17.5,
  lean: [6.5, 6.5, 1.4],
  posts: [-3.5],
  doors: [7, -3.5, -11.5],
  lamps: 'slim',
}
export const OFFROAD: Shape = {
  half: 21.5,
  wide: 10.6,
  belt: 14,
  roof: 23,
  axles: [13.5, -13],
  r: 5.4,
  clear: 4.4,
  fall: 0.03,
  front: 9,
  back: -20.5,
  lean: [2.6, 0.8, 0.9],
  posts: [-2.5, -11.5],
  doors: [7, -2.5, -10.5],
  round: 1.6,
  lamps: 'round',
  extra: (x, y, z) => {
    const b = abs(y)
    // Spare wheel, bull bar, roof rack and step
    if (x < -21.4 && x > -24.2) {
      const d = hypot(y, z - 11.5)
      return d < 5 ? (d < 2.4 ? 'chrome' : 'tyre') : null
    }
    if (x > 21.4 && x < 23.2)
      return (b < 7 && z > 9.8 && z < 11.2) ||
        (abs(b - 5) < 0.8 && z > 5 && z < 11) ||
        (b < 9 && z > 4.6 && z < 7)
        ? 'black'
        : null
    if (z > 23 && x > -18 && x < 4)
      return (b > 8 && b < 9 && z > 24 && z < 25) ||
        ((x > 3 || x < -17) && b < 9 && z > 24 && z < 25) ||
        (z < 24.6 && b < 8.4 && abs(((x + 40) % 4) - 2) < 0.6)
        ? 'black'
        : null
    if (abs(x) < 7 && b > 10 && b < 11.4 && z > 4 && z < 5.4) return 'black'
    return undefined
  },
}
export const PICKUP: Shape = {
  half: 27,
  wide: 10.4,
  belt: 12.6,
  roof: 20.4,
  axles: [17, -16],
  r: 4.9,
  clear: 3.6,
  fall: 0.06,
  front: 12,
  back: -7.5,
  lean: [5, 1, 1.2],
  posts: [],
  doors: [9, -5],
  round: 2,
  extra: (x, y, z) => {
    const b = abs(y)
    // The bed with a few logs in it
    if (x < -8.5 && x > -25.6 && b < 8.8 && z > 7.5) {
      if (z < 8) return 'black'
      for (const [cy, cz] of [
        [-5.4, 10],
        [-1.3, 10],
        [2.8, 10],
        [-3.3, 13.3],
        [0.8, 13.3],
      ]) {
        const d = hypot(y - cy, z - cz)
        if (d < 2.1 && x > -24.5 && x < -10 + (cy % 1))
          return x < -24 ? (d < 1.4 ? 'straw' : 'wood') : 'log'
      }
      return null
    }
    return undefined
  },
}
export const VAN: Shape = {
  half: 27,
  wide: 10.4,
  belt: 12,
  roof: 23.5,
  axles: [17.5, -15.5],
  r: 4.4,
  clear: 2.8,
  fall: 0.32,
  front: 21.5,
  back: -26.8,
  lean: [9.5, 0.4, 0.6],
  posts: [],
  doors: [16, 6, -7],
  blind: 5.5,
  round: 2,
  extra: (x, y, z) => {
    // A ladder on the roof
    if (z > 23.5)
      return (x > -23 &&
        x < 7 &&
        (abs(y - 1) < 0.6 || abs(y - 6) < 0.6) &&
        z > 24.4 &&
        z < 25.6) ||
        (x > -23 &&
          x < 7 &&
          y > 1 &&
          y < 6 &&
          abs(((x + 60) % 3.6) - 1.8) < 0.5 &&
          z > 24.6 &&
          z < 25.4)
        ? 'wood'
        : (abs(x + 18) < 0.6 || abs(x) < 0.6) && abs(y) < 8.6 && z < 24.4
          ? 'black'
          : null
    if (x < -26 && x > -27 && abs(y) < 0.4 && z > 4.5 && z < 22) return 'seam'
    if (abs(y) > 9 && abs(y) < 10.4 && x > -21 && x < 3 && z > 9.5 && z < 11)
      return 'band'
    // Sheet metal between the rear windows and below
    if (
      x < -25.3 &&
      x > -26.9 &&
      z > 12 &&
      (z < 14.5 || z > 20 || abs(y) < 1.4 || abs(y) > 7.6) &&
      abs(y) < 9
    )
      return 'paint'
    return undefined
  },
}
export const CABRIO: Shape = {
  half: 21,
  wide: 10,
  belt: 10.8,
  roof: 16.4,
  axles: [13.2, -12.5],
  r: 4,
  clear: 2.3,
  fall: 0.12,
  front: 8.5,
  back: -11.5,
  lean: [5, 0, 1.2],
  posts: [],
  doors: [6.5, -5],
  round: 4.5,
  lamps: 'round',
}
/** How the two in an open car sit; only one of them holds the wheel. */
const AT_THE_WHEEL: Pose = {
  x: -1.6,
  z: 7,
  feet: [
    [6, 3],
    [6, 3],
  ],
  hands: [3.6, 11],
}
const BESIDE: Pose = { ...AT_THE_WHEEL, hands: undefined }
/** They sit so far from the middle. */
const ASIDE = 4

export const cabrio = (driven: boolean): Model => {
  const car = open()
  if (!driven) return car
  const alone: Model = {
    ...car,
    height: 24,
    at: (x, y, z) => car.at(x, y, z) ?? limbs(x, y + ASIDE, z, AT_THE_WHEEL),
    figure: bare(AT_THE_WHEEL, -ASIDE),
  }
  share(alone, {
    ...alone,
    at(x, y, z) {
      const limb = limbs(x, y - ASIDE, z, BESIDE, true)
      return alone.at(x, y, z) ?? (limb && `${limb}2`)
    },
    guest: bare(BESIDE, ASIDE),
  })
  return alone
}

/** The open car without anybody in it. */
const open = (): Model => {
  const closed = build(CABRIO, false)
  return model(closed.length, closed.width, 20, (x, y, z) => {
    const b = abs(y)
    if (x < 7.4 && x > -11.5 && b < 8.4 && z > 6) {
      // Dashboard, wheel and seats
      if (x > 5 && z < 11) return 'black'
      if (
        hypot(y + 4, (z - 11) * 1.1) < 2.4 &&
        hypot(y + 4, (z - 11) * 1.1) > 1.5 &&
        abs(x - 3.8) < 0.5
      )
        return 'black'
      for (const at of [-5.2, -11.2])
        if (
          abs(b - 4) < 3 &&
          x > at &&
          x < at + 2.4 &&
          z < (at < -9 ? 12.4 : 13.6)
        )
          return 'leather'
      if (z < 7.5) return 'leather'
      if (z < 12.4 || x < 1) return undefined
    }
    // The folded roof
    if (x <= -11.5 && x > -15 && b < 8.2 && z >= 10.8 && z < 13) return 'black'
    const t = (z - 10.8) / 5.6,
      f = 8.5 - t * 5
    if (z >= 10.8) {
      if (x > 4.5 && x < 6.5 && b > 8.5 && b < 11 && z < 12.8) return 'paint'
      if (t > 1 || x > f || x < f - 1.3 || b > 9 - t) return undefined
      return b > 8 - t || t > 0.88 ? 'chrome' : 'pane'
    }
    return closed.at(x, y, z)
  })
}
export const SPORT: Shape = {
  half: 23,
  wide: 10.8,
  belt: 9.3,
  roof: 14.6,
  axles: [14.5, -14],
  r: 4.2,
  clear: 1.7,
  fall: 0.06,
  front: 7.5,
  back: -20,
  lean: [8.5, 11, 2.2],
  posts: [-5],
  doors: [6, -6],
  round: 4,
  lamps: 'slim',
  blind: -9,
  extra: (x, y, z) => {
    const b = abs(y)
    // Spoiler, stripes and air intakes
    if (x < -18.5 && x > -22.5 && b < 10 && z > 12.4 && z < 13.6) return 'black'
    if (x < -19.5 && x > -21.5 && abs(b - 6) < 0.7 && z >= 9 && z <= 12.4)
      return 'black'
    if (b > 10.2 && b < 10.8 && x < -5.5 && x > -8.6 && z > 4.5 && z < 8)
      return 'black'
    return undefined
  },
}
export const CLASSIC: Shape = {
  half: 22,
  wide: 9,
  belt: 11.6,
  roof: 18.4,
  axles: [13.5, -13],
  r: 4.4,
  clear: 3,
  fall: 0.12,
  front: 7,
  back: -15,
  lean: [4.5, 5.5, 2],
  posts: [-3.5],
  doors: [6, -4.5],
  round: 5,
  lamps: 'round',
  roofed: 'cream',
  extra: (x, y, z) => {
    const b = abs(y)
    // Wings that arch over the wheels, chrome bumpers, whitewall tyres
    for (const at of [13.5, -13]) {
      const d = hypot(x - at, z - 4.4)
      if (d < 4.4 && b > 6 && b < 10.4)
        return b < 9.8 ? 'tyre' : d < 1.8 ? 'chrome' : d < 3 ? 'white' : 'tyre'
      if (d < 5 && b > 6) return null
      const e = hypot((x - at + 0.6) / 8.4, (z - 3) / 8.6)
      if (e < 1 && b > 6 && b < 11 - max(0, e - 0.72) * 6 && z > 3) {
        if (x > at + 6 && at > 0 && z > 5 && hypot(b - 8.4, z - 7.4) < 1.9)
          return 'lamp'
        return 'paint'
      }
    }
    if (hypot((x - 19.5) / 1.8, (b - 7.8) / 2.1, (z - 9) / 2.1) < 1)
      return x > 19.6 ? 'lamp' : 'chrome'
    const bump = abs(x) - 21.6 + b * b * 0.02
    if (bump > 0 && bump < 1.5 && b < 9.6 && z > 4 && z < 5.8) return 'chrome'
    if (x > 21 && x < 22.4 && b < 3.6 && z > 6.5 && z < 9.6)
      return ((z * 1.2) | 0) % 2 ? 'chrome' : 'black'
    if (b > 8.4 && b < 9.2 && abs(x) < 6.5 && z > 8.6 && z < 9.3)
      return 'chrome'
    if (b > 8 && b < 9.6 && abs(x) < 6 && z > 3 && z < 4.2) return 'black'
    return undefined
  },
}
export const CAMPER: Shape = {
  half: 26,
  wide: 10.6,
  belt: 12.6,
  roof: 23,
  axles: [16.5, -15.5],
  r: 4.4,
  clear: 2.8,
  fall: 0.35,
  front: 21,
  back: -25.6,
  lean: [7, 1.2, 1],
  posts: [5, -5.5, -15],
  doors: [15.5, 5, -6],
  round: 3,
  lamps: 'round',
  roofed: 'cream',
  extra: (x, y, z) => {
    const b = abs(y)
    // The raised roof, open at the front, with cloth between
    if (z >= 23 && x > -21 && x < 8 && b < 8) {
      const up = 23.8 + (x + 21) * 0.24
      if (z > up + 1.3) return null
      if (z > up) return 'cream'
      return b > 7.2 || x > 7
        ? ((x + 60) | 0) % 4
          ? 'cloth'
          : 'clothDark'
        : 'cloth'
    }
    if (z > 11.4 && z < 12.6 && x < 21) return undefined
    // Curtains, and a table with a rolled-up awning on the right
    if (
      z > 12.6 &&
      z < 20 &&
      b > 8.6 &&
      b < 9.7 &&
      [4, -6.5, -16].some((p) => x < p && x > p - 1.8)
    )
      return 'curtain'
    if (y > 9.7 && y < 11.6 && x > -20 && x < 4 && z > 21 && z < 22.8)
      return 'curtain'
    return undefined
  },
}
