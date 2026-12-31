import type { SeasonName } from './art'

/** What the date means for the village. */
export interface Moment {
  season: SeasonName
  /** Houses and firs wear their Christmas lights. */
  advent: boolean
  /** Rockets per second in view. */
  rockets: number
  /** From 0 for day to 1 for night. */
  night: number
  /** What the player reads on a special day. */
  greeting: string
}

/**
 * The time on the clocks of a zone as a Date whose UTC fields hold it, so that
 * everybody in the game has the same day, wherever they are.
 */
export function wallClock(at: Date, timeZone = 'Europe/Berlin'): Date {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(at)
  const get = (type: string) => +parts.find((p) => p.type === type)!.value
  return new Date(
    Date.UTC(
      get('year'),
      get('month') - 1,
      get('day'),
      get('hour'),
      get('minute'),
      get('second'),
    ),
  )
}

/**
 * The clock of the game. For trying things out, `?datum=2026-12-31T23:59` in
 * the address starts it at another time.
 */
export function createClock(search: string): () => Date {
  const wanted = Date.parse(
      (new URLSearchParams(search).get('datum') ?? '').replace(
        /^(\d{4}-\d\d-\d\d)(T\d\d:\d\d)?$/,
        (_, day: string, time?: string) => `${day}${time ?? 'T12:00'}Z`,
      ),
    ),
    begin = Date.now()
  return Number.isNaN(wanted)
    ? () => wallClock(new Date())
    : () => new Date(wanted + Date.now() - begin)
}

/** The seasons of the weather service: each begins with a month. */
function seasonOf(month: number): SeasonName {
  if (month >= 3 && month <= 5) return 'fruehling'
  if (month >= 6 && month <= 8) return 'sommer'
  return month >= 9 && month <= 11 ? 'herbst' : 'winter'
}

/** `clock` holds the local time in its UTC fields, see wallClock. */
export function momentOf(clock: Date): Moment {
  const month = clock.getUTCMonth() + 1,
    day = clock.getUTCDate(),
    hour = clock.getUTCHours() + clock.getUTCMinutes() / 60,
    eve = month === 12 && day === 31,
    newYear = month === 1 && day === 1,
    ramp = (from: number, to: number) =>
      Math.max(0, Math.min(1, (hour - from) / (to - from)))
  const moment: Moment = {
    season: seasonOf(month),
    advent: month === 12 || (month === 1 && day <= 6),
    rockets: 0,
    night: 0,
    greeting: '',
  }
  if (eve) {
    moment.greeting = 'Silvester'
    moment.night = ramp(16, 17.5)
    moment.rockets = hour < 17 ? 0.12 : hour < 23 ? 0.5 : 1
  } else if (newYear) {
    moment.greeting = `Frohes neues Jahr ${clock.getUTCFullYear()}!`
    moment.night = 1 - ramp(7, 8.5)
    moment.rockets = hour < 0.75 ? 4 : hour < 2 ? 1 : 0.06
  } else if (month === 12 && day >= 24 && day <= 26)
    moment.greeting = 'Frohe Weihnachten!'
  else if (month === 12 && day < 24) moment.greeting = 'Advent'
  return moment
}
