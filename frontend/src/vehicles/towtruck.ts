import type { Drive } from './drive'
import type { Model } from './model'
import { model, wheel } from './parts'

export const TOW: Drive = {
  length: 76,
  width: 21,
  speed: 140,
  offroad: 60,
  power: 75,
  radius: 58,
}

/** How far the bed slides back, and where its two ends are while it is up. */
export const SLIDE = 22
const HEAD = 13
/** The head of the bed goes less far than its foot, which comes down. */
const HEAD_SLIDE = 19
export const FOOT = -38
/** The height of the bed, and where along the truck it bends to the ground. */
const HIGH = 8
const BEND = -29
/** Where along the truck the middle of a loaded car is. */
const LOADED = -14
/** Where the rope leaves the winch: along the truck and above the ground. */
export const WINCH: [number, number] = [9, 10]
/** The bed is drawn in so many steps between up and down. */
export const STEPS = 4

const { abs, max } = Math

/** The height of the bed at a place along the truck, `out` from 0 to 1. */
const surface = (x: number, out: number) =>
  max(0.8, HIGH - max(0, BEND - x) * 0.24 * out)

/** Where a loaded car is while the bed is `out`. */
export const onBed = (out: number) => LOADED - HEAD_SLIDE * out

/** How high a car stands whose middle is at x, half of it on each axle. */
export function lift(x: number, out: number) {
  const foot = FOOT - SLIDE * out,
    axle = (at: number) => (at < foot ? 0 : surface(at, out))
  return (axle(x - 12) + axle(x + 12)) / 2
}

/**
 * A tow truck with a flat bed. The bed slides back until its end lies on the
 * ground, and a winch pulls a car up.
 */
export const towTruck = (driven: boolean, out = 0): Model =>
  model(80 + 2 * SLIDE * out, 25, 28, (x, y, z) => {
    const b = abs(y),
      end = 34
    for (const at of [24, -14, -24]) {
      const w = wheel(x, b, z, at, 4.6, 6.6, 10.4)
      if (w) return w === 'rim' ? 'chrome' : w
    }
    if (b < 5 && x > -30 && x < end - 2 && z > 4 && z < 6.6) return 'black'
    // Yellow lights on the cabin
    if (abs(x - 24) < 1.6 && b < 8 && z >= 23 && z < 25.2)
      return z < 23.5 || b < 2 ? 'black' : 'amber'
    if (x > end - 6 && x < end - 4 && b > 9.8 && b < 12 && z > 12 && z < 17)
      return 'black'
    // The bed, with a rail along both sides
    const front = HEAD - HEAD_SLIDE * out,
      back = FOOT - SLIDE * out,
      high = surface(x, out)
    if (x < front && x > back && b < 10.6) {
      if (z > high - 1.2 && z < high)
        return b > 9.6 ? 'paint' : (x + 200) % 6 < 0.8 ? 'seam' : 'steel'
      if (b > 9.6 && z >= high && z < high + 1.6) return 'paint'
      if (x < back + 0.9 && z >= high - 2 && z < high)
        return ((y + 60) | 0) % 5 < 2 ? 'rear' : 'white'
    }
    // Winch and rope
    if (x > 9 && x < 13 && b < 4 && z > 8 && z < 13)
      return b > 3 ? 'black' : 'chrome'
    if (
      x > 13 &&
      x < 14.4 &&
      b < 9.4 &&
      z > 6 &&
      z < 21 &&
      (b > 8.4 || z > 19.8)
    )
      return 'black'
    // Cabin
    if (x < 15 || x > end || b > 9.8 || z < 3 || z >= 23) return undefined
    if (z < 5) return 'black'
    const ahead = x > end - 1
    if (z > 12.5 && z < 20.5) {
      if (ahead) {
        if (b > 8.8) return 'black'
        if (driven && y < -2 && y > -7 && z < 19)
          return z < 14.6 ? 'shirt' : z > 17.2 ? 'hair' : 'skin'
        return z > 18.3 ? 'glint' : 'glass'
      }
      if (b > 9.2 && x > 20 && x < end - 2) {
        if (driven && y < 0 && x > 23 && x < 28 && z < 19)
          return z < 14.6 ? 'shirt' : z > 17.2 || x < 24.4 ? 'hair' : 'skin'
        return z > 18.3 ? 'glint' : 'glass'
      }
      return 'paint'
    }
    if (ahead) {
      if (b > 5.8 && b < 9 && z > 6 && z < 8.6) return 'lamp'
      if (b < 2.8 && z > 5.2 && z < 7) return 'plate'
      if (b < 6 && z > 8.6 && z < 11.4)
        return ((z * 2) | 0) % 2 ? 'black' : 'seam'
    }
    if (b > 9.2 && abs(x - 19.6) < 0.4) return 'seam'
    return z > 9 && z < 10.4 && b > 9.2 ? 'white' : 'paint'
  })

const LOAD = 'load:'

/** The tones of a load, under names of their own beside those of the truck. */
export const loadTones = <T>(tones: Record<string, T>): Record<string, T> =>
  Object.fromEntries(
    Object.entries(tones).map(([name, tone]) => [LOAD + name, tone]),
  )

/**
 * The truck with a car on its bed as one shape, so that the cabin hides what is
 * behind it. `own` are the materials that the car has in colours of its own.
 */
export function laden(
  truck: Model,
  car: Model,
  own: Record<string, unknown>,
  turned: boolean,
  out: number,
): Model {
  const at = onBed(out),
    up = lift(at, out),
    way = turned ? -1 : 1
  return {
    ...truck,
    height: max(truck.height, Math.ceil(up + car.height)),
    at(x, y, z) {
      const what = z < up ? undefined : car.at((x - at) * way, y * way, z - up)
      if (!what) return truck.at(x, y, z)
      return what in own ? LOAD + what : what
    },
  }
}
