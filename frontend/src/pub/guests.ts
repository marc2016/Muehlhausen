import { hash, type Look } from '../map/art'
import { indoors } from '../map/households'
import { PEOPLE } from '../map/passers'
import type { Seat } from '../map/pub'
import { fullness } from './hours'

/** Who sits in the pub, which everybody sees alike. */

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
  /** So many of the seats are taken, from 0 to 1. */
  full = fullness(clock),
): Guest[] {
  const date = Math.floor(+clock / 864e5),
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
