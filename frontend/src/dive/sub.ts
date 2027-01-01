import { depthOf, room, START, SURFACE } from './world'

/** Units per second. */
const SPEED = 118
/** How fast it gets there; the water is thick. */
const PUSH = 2.6
/** So many seconds the air lasts. */
export const AIR = 300
/** So many seconds until the tanks are full again. */
const FILLING = 6
/** At this height it floats on the surface. */
export const AFLOAT = START.y

export interface Sub {
  x: number
  y: number
  vx: number
  vy: number
  left: boolean
  /** From 1, full, to 0. */
  air: number
  /** Turns while it moves. */
  turn: number
}

export const newSub = (): Sub => ({
  ...START,
  vx: 0,
  vy: 0,
  left: false,
  air: 1,
  turn: 0,
})

/** The hull as circles: how far to the front and down their middles are, and how large. */
const HULL = [
  [-38, 0, 15],
  [-14, 0, 22],
  [14, 0, 22],
  [32, 2, 19],
  [-4, -30, 15],
  [0, 20, 10],
] as const

/** Out of the rock again, along the shortest way, and no faster towards it. */
function keepOff(sub: Sub, free: (x: number, y: number) => number) {
  const ahead = sub.left ? -1 : 1
  for (const [dx, dy, r] of HULL) {
    const x = sub.x + dx * ahead,
      y = sub.y + dy
    // Above the surface there is no rock in the way of the tower.
    if (y < SURFACE) continue
    const inside = r - free(x, y)
    if (inside <= 0) continue
    const nx = free(x + 3, y) - free(x - 3, y),
      ny = free(x, y + 3) - free(x, y - 3),
      n = Math.hypot(nx, ny)
    if (n < 0.01) continue
    const ux = nx / n,
      uy = ny / n,
      by = Math.min(4, inside)
    sub.x += ux * by
    sub.y += uy * by
    const into = sub.vx * ux + sub.vy * uy
    if (into < 0) {
      sub.vx -= ux * into
      sub.vy -= uy * into
    }
  }
}

/**
 * Moves the submarine for a moment. `x` and `y` are where it shall go, at most 1 long.
 * Returns how hard it bumped into the rock, in units per second.
 */
export function steer(
  sub: Sub,
  x: number,
  y: number,
  seconds: number,
  free: (x: number, y: number) => number = room,
): number {
  const part = 1 - Math.exp(-PUSH * seconds)
  sub.vx += (x * SPEED - sub.vx) * part
  sub.vy += (y * SPEED * 0.85 - sub.vy) * part
  if (Math.abs(x) > 0.2) sub.left = x < 0
  sub.x += sub.vx * seconds
  sub.y += sub.vy * seconds
  const before = Math.hypot(sub.vx, sub.vy)
  for (let n = 0; n < 3; n++) keepOff(sub, free)
  if (sub.y < AFLOAT) {
    sub.y = AFLOAT
    sub.vy = Math.max(0, sub.vy)
  }
  sub.turn += seconds * (2 + Math.hypot(sub.vx, sub.vy) * 0.16)
  return Math.max(0, before - Math.hypot(sub.vx, sub.vy))
}

/** Air is used below and filled again at the surface and in the bubbles. */
export function breathe(sub: Sub, seconds: number, fresh: boolean) {
  const filling = fresh || depthOf(sub.y) < 2.5
  sub.air = Math.max(
    0,
    Math.min(1, sub.air + (filling ? seconds / FILLING : -seconds / AIR)),
  )
  return filling
}
