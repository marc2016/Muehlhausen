import { hash } from '../map/art'

// Paper lanterns that a tea light lifts into the sky. Each game works out from the place
// and the age of a lantern where it is, so all players see the same.

/** The colours of the paper. Messages name them by their place, so new ones go to the end. */
export const PAPERS = [
  '#fff0cf',
  '#ffc94f',
  '#ff9a3f',
  '#f2604a',
  '#f79ac0',
  '#8fc4f2',
] as const

/** Seconds until a lantern is gone, as in marks.ts and Marks.java. */
export const FLIGHT = 240
/** Seconds in which it burns out at the end. */
const FADE = 25
/** How high above the feet it leaves the hand, in units. */
export const HAND = 30
/** Units per second that the wind carries it to the east, as it does the snow. */
const WIND = 2.5

export interface Flying {
  /** Where its lower rim is seen. */
  x: number
  y: number
  /** From 1 in the hand to about a half high up. */
  size: number
  /** From 0 to 1. */
  seen: number
}

/** Where a lantern is so many seconds after it left the hand at (x, y), or null when it is over. */
export function flightOf(
  { x, y }: { x: number; y: number },
  age: number,
): Flying | null {
  if (age >= FLIGHT) return null
  const t = Math.max(0, age),
    /** Chance from the place, which all games know. */
    luck = (n: number) => hash(Math.round(x * 10), Math.round(y * 10), n),
    // It hesitates before the warm air carries it.
    along = (t * t) / (t + 2.5),
    top = 150 + luck(1) * 90,
    risen = 1 - Math.exp(-along / 22),
    sway = Math.min(1, t / 6) * (3 + luck(2) * 4)
  return {
    x:
      x +
      along * WIND * (0.75 + luck(3) * 0.5) +
      Math.sin(t * 0.5 + luck(4) * 6.28) * sway,
    y: y - HAND - top * risen - along * (luck(5) - 0.35) * 1.2,
    size: 1 - 0.5 * risen,
    seen: Math.min(1, (FLIGHT - t) / FADE),
  }
}
