/** Units per second; eight units are one metre. */
export const SPEED = 78

/** What stops the character: the map, and more if the game adds it. */
export interface Obstacles {
  blocked(x: number, y: number): boolean
  /**
   * The same for the picture that is being made, so that not each of the many
   * questions has to look at every vehicle.
   */
  sorted?(): Obstacles
}

/** The side the character shows: front, left, right or back. */
export type Side = 0 | 1 | 2 | 3

export interface Walker {
  /** The point between the feet, in units. */
  x: number
  y: number
  side: Side
  /** Counts the steps; its whole part modulo four is the picture to show. */
  step: number
  /** Seconds until the next jump is possible; missing or 0 on the ground. */
  air?: number
  /** Where they stand on a ladder or a roof: how far beside `x` and above `y`. */
  lift?: { x: number; y: number; base?: number }
  /** They hold feed in hand, to which deer come. */
  lures?: boolean
}

/** How long a jump takes, in seconds. */
export const JUMP = 0.45
/** After landing. Others hear ten times a second that the feet are down. */
const REST = 0.15
/** How high a jump goes, in units. */
const HIGH = 11

/** Jumps off, unless the last jump is not over yet. */
export function jump(man: Walker) {
  if (!man.air) man.air = JUMP + REST
}

/** Goes on with a jump. */
export function fall(man: Walker, seconds: number) {
  if (man.air) man.air = Math.max(0, man.air - seconds)
}

/** How high the feet are above the ground, in units. */
export function height({ air = 0, lift }: Walker) {
  const part = (air - REST) / JUMP
  return (part > 0 ? 4 * HIGH * part * (1 - part) : 0) + (lift?.y ?? 0)
}

/** Are the feet off the ground, or just about to be? */
export const jumping = ({ air = 0 }: Walker) => air > REST

/** Is there room for the character at this point? */
export function fits(map: Obstacles, x: number, y: number): boolean {
  return (
    !map.blocked(x - 5, y - 4) &&
    !map.blocked(x + 5, y - 4) &&
    !map.blocked(x - 5, y) &&
    !map.blocked(x + 5, y) &&
    // A post is thinner than the character is wide.
    !map.blocked(x, y - 4) &&
    !map.blocked(x, y)
  )
}

/**
 * Turns to the direction (dx, dy) and makes steps. Whoever does not want to go
 * anywhere stands still, and the answer is false.
 */
export function stride(
  man: Walker,
  dx: number,
  dy: number,
  seconds: number,
  pace: number,
): boolean {
  if (Math.hypot(dx, dy) < 0.15) {
    man.step = 0
    return false
  }
  // On a diagonal the character keeps the side it shows.
  if (Math.abs(dx) > Math.abs(dy) * 1.15) man.side = dx < 0 ? 1 : 2
  else if (Math.abs(dy) > Math.abs(dx) * 1.15) man.side = dy < 0 ? 3 : 0
  // In the air the legs keep still.
  if (!jumping(man)) man.step += seconds * 8 * pace
  return true
}

/**
 * Moves the character so far. Against an obstacle it slides along it. Tells whether
 * the way was free across and up or down.
 */
export function shift(
  map: Obstacles,
  man: Walker,
  dx: number,
  dy: number,
): [across: boolean, along: boolean] {
  const x = man.x + dx,
    y = man.y + dy,
    across = fits(map, x, man.y)
  if (across) man.x = x
  const along = fits(map, man.x, y)
  if (along) man.y = y
  return [across, along]
}

/**
 * Walks for `seconds` in the direction (dx, dy), whose length is at most 1,
 * `pace` times as fast as normal.
 */
export function walk(
  map: Obstacles,
  man: Walker,
  dx: number,
  dy: number,
  seconds: number,
  pace = 1,
) {
  if (!stride(man, dx, dy, seconds, pace)) return
  const scale = (SPEED * pace * seconds) / Math.max(1, Math.hypot(dx, dy))
  shift(map, man, dx * scale, dy * scale)
}
