import { free } from './calendar'
import { hash } from './art'

const DAY = 864e5

/** Until this hour it is still the night of the evening before. */
const NOON = 12

/** The evening to which a time belongs, as the number of its day, and the hours since its midnight. */
export const eveningOf = (date: number, hour: number) =>
  hour < NOON ? { evening: date - 1, t: hour + 24 } : { evening: date, t: hour }

/**
 * When the last one in a house goes to bed on an evening, and when the first one gets
 * up again, in hours since the midnight before that evening. `home` is the number of
 * the building. Before a free day both are later, and on New Year's Eve all stay up.
 */
export function nightOf(home: number, evening: number) {
  const today = new Date(evening * DAY),
    next = new Date((evening + 1) * DAY),
    off = free(next) || next.getUTCDay() === 6,
    bed = hash(home, evening, 651),
    rise = hash(home, evening, 652)
  return {
    bed:
      today.getUTCMonth() === 11 && today.getUTCDate() === 31
        ? 26 + 1.5 * bed
        : 21.75 + 2 * bed + (off ? 0.75 : 0),
    rise: 24 + (off ? 7 : 5.5) + 2 * rise,
  }
}
