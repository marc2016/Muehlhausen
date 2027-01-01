import { free } from '../map/calendar'

/** How many guests the pub has; the map asks too, because of the lights. */

/** From these hours on so many of the seats are taken, from 0 to 1. */
const WEEK = [
  [0, 0.3],
  [1, 0],
  [11, 0.3],
  [14, 0.15],
  [17, 0.5],
  [19, 0.8],
  [23, 0.5],
] as const
const WEEKEND = [
  [0, 0.7],
  [2, 0],
  [11, 0.5],
  [14, 0.35],
  [17, 0.7],
  [19, 1],
] as const

/** How full the pub is, with the local time in the UTC fields. */
export function fullness(clock: Date): number {
  const hour = clock.getUTCHours(),
    day = clock.getUTCDay(),
    // The evening before a free day counts as well, and the hours after midnight.
    late = free(clock) || day === 5 || day === 6
  return (late ? WEEKEND : WEEK).findLast(([from]) => hour >= from)![1]
}
