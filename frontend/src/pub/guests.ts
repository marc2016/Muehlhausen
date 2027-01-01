import { hash, type Look } from '../map/art'
import { indoors } from '../map/households'
import { PEOPLE } from '../map/passers'
import type { Seat } from '../map/pub'
import { free } from '../map/routine'

/** Who sits in the pub, which everybody sees alike. */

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

export interface Guest {
  seat: Seat
  look: Look
  words: string
}

const WORDS = [
  'Prost!',
  'Tach!',
  'Setz dich dazu!',
  'Trumpf!',
  'Lecker hier!',
  'Na, auch da?',
  'Einer geht noch!',
]

const GREEK = [
  'Jamas!',
  'Tach!',
  'Setz dich dazu!',
  'Der Salat ist gut!',
  'Lecker hier!',
  'Na, auch da?',
  'Nimm das Gyros!',
]

/** Those who are there now. `salt` tells the rooms apart. */
export function guestsAt(
  seats: readonly Seat[],
  clock: Date,
  salt = 0,
): Guest[] {
  const date = Math.floor(+clock / 864e5),
    full = fullness(clock),
    first = Math.floor(hash(date, salt, 211) * PEOPLE.length)
  return seats.flatMap((seat, n) =>
    hash(date + n * 17, salt, 223) < full
      ? {
          seat,
          look: indoors({
            who: (first + n + salt * 8) % PEOPLE.length,
            child: false,
          }),
          words: (salt === 2 ? GREEK : WORDS)[
            Math.floor(hash(date, n, 227 + salt) * WORDS.length)
          ],
        }
      : [],
  )
}
