import type { Drive } from './drive'
import { type Spot } from './haul'
import type { Model } from './model'
import { type Rider, type Stowed } from './opentrailer'
import { bar, model, wheel } from './parts'
import { TRAILER } from './trailer'

const { abs, hypot } = Math

/** Which boats fit: a large trailer carries small ones, too. */
export type Berth = 'small' | 'large'

export const SMALL_BOAT_TRAILER: Drive = {
  ...TRAILER,
  length: 42,
  width: 24,
  eye: 38,
}
export const LARGE_BOAT_TRAILER: Drive = {
  ...TRAILER,
  length: 54,
  width: 24,
  eye: 46,
}

/** The height of the keel of a boat on its trailer. */
const KEEL = 6

interface Frame {
  half: number
  axles: number[]
  eye: number
}
const FRAMES: Record<Berth, Frame> = {
  small: { half: 20, axles: [-3], eye: SMALL_BOAT_TRAILER.eye! },
  large: { half: 26, axles: [-8, 2], eye: LARGE_BOAT_TRAILER.eye! },
}
const WIDE = 9.6

/** Two beams with rollers, and a winch in front. */
function frame(
  { half, axles, eye }: Frame,
  x: number,
  y: number,
  z: number,
): string | undefined {
  const b = abs(y)
  for (const at of axles) {
    const part = wheel(x, b, z, at, 4.4, WIDE, WIDE + 3)
    if (part) return part === 'rim' ? 'chrome' : part
    const guard = hypot(x - at, z - 4.4)
    if (guard > 4.9 && guard < 5.9 && z > 4.6 && b > WIDE && b < WIDE + 3.2)
      return 'black'
    if (abs(x - at) < 0.9 && b < WIDE && abs(z - 4.4) < 0.9) return 'shade'
  }
  if (bar(x, b, z, half - 1, eye, 5)) return 'shade'
  // The small wheel on which it stands alone
  if (abs(x - eye + 7) < 1 && y > 1.2 && y < 2.6 && z < 9)
    return z < 2.4 ? 'tyre' : 'chrome'
  const winch = x - half - 2.5
  if (hypot(winch, z - KEEL - 13) < 1.8 && b < 1.8)
    return b < 1 ? 'float' : 'black'
  if (abs(winch) < 0.9 && b < 1 && z > 5 && z < KEEL + 12) return 'shade'
  if (z > 4.4 && z < 6) {
    if (abs(x) < half && abs(b - 6) < 0.9) return 'shade'
    for (const at of [1 - half, -half * 0.35, half * 0.35, half - 1])
      if (abs(x - at) < 0.9 && b < 6.8) return 'shade'
  }
  for (const at of [3 - half, 0, half - 4])
    if (hypot(x - at, z - 5) < 1.1 && b < 2) return 'black'
  // The pads on which the hull rests
  if (
    abs(b - 5.4) < 0.9 &&
    x > 2 - half &&
    x < half * 0.5 &&
    z >= 6 &&
    z < KEEL + 2.6
  )
    return z > KEEL + 1.4 ? 'rubber' : abs(x % 9) < 1 ? 'shade' : undefined
  if (x < 1 - half && x > -half && z > 4 && z < 6.6 && b < WIDE + 2)
    return b > WIDE - 1.6 ? 'rear' : b < 2.8 ? 'plate' : 'black'
  return undefined
}

export const boatTrailer =
  (berth: Berth) =>
  (riders: readonly Rider[]): Model => {
    const plan = FRAMES[berth],
      [rider] = riders
    return model(
      plan.eye * 2 + 8,
      32,
      KEEL + Math.max(16, rider?.shape.height ?? 0),
      (x, y, z) => {
        const part = rider?.shape.at(x, y, z - KEEL)
        if (part && z >= KEEL)
          return part in rider.own ? `rider0:${part}` : part
        return frame(plan, x, y, z)
      },
    )
  }

/** Where a boat is on its way up or down, and how high above the water. */
export function slidingSpot(
  { part, ground }: Stowed,
  draft: number,
): Spot & { high: number } {
  const left = 1 - part * part * (3 - 2 * part)
  return {
    along: ground.along * left,
    across: ground.across * left,
    turn: ground.turn * left,
    // It leaves the water in the second half of the way.
    high: (KEEL + draft) * Math.max(0, 1 - left * 1.6),
  }
}
