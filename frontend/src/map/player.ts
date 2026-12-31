/** Units per second; eight units are one metre. */
export const SPEED = 78

/** What stops the character: the map, and more if the game adds it. */
export interface Obstacles {
  blocked(x: number, y: number): boolean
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
}

/** Is there room for the character at this point? */
export function fits(map: Obstacles, x: number, y: number): boolean {
  return (
    !map.blocked(x - 5, y - 4) &&
    !map.blocked(x + 5, y - 4) &&
    !map.blocked(x - 5, y) &&
    !map.blocked(x + 5, y)
  )
}

/**
 * Walks for `seconds` in the direction (dx, dy), whose length is at most 1.
 * Against an obstacle the character slides along it.
 */
export function walk(
  map: Obstacles,
  man: Walker,
  dx: number,
  dy: number,
  seconds: number,
) {
  const length = Math.hypot(dx, dy)
  if (length < 0.15) {
    man.step = 0
    return
  }
  const scale = (SPEED * seconds) / Math.max(1, length),
    x = man.x + dx * scale,
    y = man.y + dy * scale
  if (fits(map, x, man.y)) man.x = x
  if (fits(map, man.x, y)) man.y = y
  // On a diagonal the character keeps the side it shows.
  if (Math.abs(dx) > Math.abs(dy) * 1.15) man.side = dx < 0 ? 1 : 2
  else if (Math.abs(dy) > Math.abs(dx) * 1.15) man.side = dy < 0 ? 3 : 0
  man.step += seconds * 8
}
