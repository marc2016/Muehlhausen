import { sunAt } from './sun'

/** Where shadows fall: so far to the east and south per unit of height. */
export interface Cast {
  x: number
  y: number
  /** Tells it from all others. */
  key: string
}

/** Shadows turn in steps of so many degrees, as each step is drawn anew. */
const TURN = 10
/** The same for their length, per unit of height. */
const LONGER = 0.1

/**
 * How long a shadow is per unit of height. In winter a real one is four times as long
 * as a house is high, and the whole village would lie in the shade; so long shadows
 * grow more slowly here and never reach much further than the thing is high.
 */
export const lengthOf = (height: number) => {
  const real = 1 / Math.tan((Math.max(1, height) * Math.PI) / 180)
  return (1.25 * real) / (1 + real)
}

/** Where shadows fall at a time in the village, or null while the sun is down. */
export function sunCast(clock: Date): Cast | null {
  const { height, azimuth } = sunAt(clock)
  if (height <= 0) return null
  const turn = Math.round(azimuth / TURN) * TURN,
    long = Math.round(lengthOf(height) / LONGER) * LONGER,
    angle = (turn * Math.PI) / 180
  // Seen from above with the north at the top: in the morning to the west, at noon up.
  return {
    x: -Math.sin(angle) * long,
    y: Math.cos(angle) * long,
    key: `${turn},${long.toFixed(1)}`,
  }
}

/** How clear shadows are, from 0 to 1: low sun and clouds (`grey`) take them away. */
export const clearness = (height: number, grey: number) =>
  Math.max(0, Math.min(1, height / 7)) * Math.max(0, 1 - grey * 1.3)

/** Without sun there is only a little shade right beside what stands there. */
export const DULL: Cast = { x: 0.12, y: 0.1, key: 'dull' }
/** A map that shows no time has an afternoon in summer. */
export const AFTERNOON: Cast = { x: 0.6, y: -0.2, key: 'afternoon' }
/** How dark shadows are when the sun shines clearly. */
export const SUNNY = 0.36
/** And without sun. */
export const OVERCAST = 0.16
/** As long as nobody has set the sun, for pictures outside the village. */
let now: Cast = { x: 0.35, y: 0.2, key: '' }

/** The shadows that are drawn into pictures, such as those of vehicles, fall so now. */
export const falling = () => now
export function shine(cast: Cast) {
  now = cast
}

/** So many milliseconds pass between two old pictures that are drawn anew. */
const REST = 40
let last = 0

/**
 * Is a picture to be drawn again because the sun has moved on? Only now and then, so
 * that they do not all get their turn in the same frame.
 */
export function faded({ cast }: { cast?: string }): boolean {
  if (cast === undefined || cast === now.key) return false
  const time = performance.now()
  if (time < last + REST) return false
  last = time
  return true
}
