import { free as holiday } from './calendar'

/** The stalls that stand now, by their place in metres. */
export type Trading = ReadonlySet<string>

/** A stall of the weekly market in Unna: its middle in units, and the shelf it sells from. */
export interface MarketStall {
  x: number
  y: number
  /** Its place in metres, as in `Trading` */
  at: string
  shelf: 'harvest' | 'flowers'
}

/** Tuesday and Friday, as in the real town */
const DAYS = [2, 5]
/** From seven to two o'clock */
const HOURS = [7, 14]

/** Is it market day, and the market there? `clock` has the local time in its UTC fields. */
export const marketOn = (clock: Date) =>
  DAYS.includes(clock.getUTCDay()) &&
  clock.getUTCHours() >= HOURS[0] &&
  clock.getUTCHours() < HOURS[1] &&
  !holiday(clock)

/** So much room somebody needs beside a stall, in units. */
const ROOM = 7

/** Does somebody at (x, y) stand where the stall comes? `half` and `deep` are its size. */
export const inTheWay = (
  stall: MarketStall,
  [half, deep]: readonly [half: number, deep: number],
  { x, y }: { x: number; y: number },
) =>
  Math.abs(x - stall.x) < half + ROOM &&
  y > stall.y - deep - ROOM &&
  y < stall.y + ROOM

/**
 * Which stalls are there from now on. One that is there stays until the market is over;
 * another waits until its place is free.
 */
export const standingAt = (
  clock: Date,
  stalls: readonly MarketStall[],
  before: Trading,
  free: (stall: MarketStall) => boolean,
): Trading =>
  new Set(
    marketOn(clock)
      ? stalls
          .filter((stall) => before.has(stall.at) || free(stall))
          .map(({ at }) => at)
      : [],
  )
