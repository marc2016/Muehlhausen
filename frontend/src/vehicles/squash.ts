import { type Motion, place } from './drive'

// Vehicles are hardly seen from above: what is long on the map looks short once it
// points up or down the screen. Here is where things on them are seen then.

/** So much of the depth is seen of a vehicle that points to the sine `s`. */
export const tilt = (s: number) => 0.12 + 0.18 * Math.abs(s)
/** So much closer together is what stands in a row up or down the screen. */
export const NEAR = 0.3
/** What is not longer than twice this stays in its middle, in units. */
const SHORT = 16

/**
 * How far down the screen the middle of a vehicle is seen from where it is. Its front
 * stays where it is, so that a long one still comes close to what it drives up to.
 */
export const lead = (length: number, s: number) =>
  s * (1 - tilt(s)) * Math.max(0, length / 2 - SHORT)

/** Where a place on a vehicle is seen, on the ground below it. */
export function seenAt(
  at: Motion,
  length: number,
  along: number,
  across: number,
): [x: number, y: number] {
  const [x, y] = place(at, along, across)
  return [x, at.y + lead(length, Math.sin(at.angle)) + (y - at.y) * NEAR]
}

/** The place on the ground of a vehicle that is seen at (x, y). */
export function meant(
  { y: middle, angle }: Motion,
  length: number,
  y: number,
): number {
  const s = Math.sin(angle)
  return (
    middle + (y - middle - lead(length, s)) / (1 - (1 - NEAR) * Math.abs(s))
  )
}
