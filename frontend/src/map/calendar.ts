import type { SeasonName } from './art'
import { type Light, lightOf, sunHeight } from './sun'

/** What the date means for the village. */
export interface Moment {
  season: SeasonName
  /** Houses and firs wear their Christmas lights. */
  advent: boolean
  /** Rockets per second in view. */
  rockets: number
  /** From 0 for day to 1 for night. */
  night: number
  /** The colour of the light under the open sky. */
  light: Light
  /** What the clocks show. */
  time: string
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

/** How many minutes a real day has. */
export const REAL_DAY = 24 * 60

/** What an admin set. */
export interface Setting {
  /** What the village looks like; null: as the date says. */
  season: SeasonName | null
  /** What the clocks showed at the instant `since`; null: the real time. */
  start: number | null
  since: number | null
  /** How long a day in the village lasts, in real minutes. */
  dayMinutes: number
}

/** What the server says about the time; `now` is its own clock. */
export interface TimeNews {
  now: number
  clock: Setting
}

const REAL: Setting = {
  season: null,
  start: null,
  since: null,
  dayMinutes: REAL_DAY,
}

/**
 * The clock of the village. For trying things out, `?datum=2026-12-31T23:59` in
 * the address starts it at another time, whatever the server says.
 */
export class VillageClock {
  setting: Setting = REAL
  /** How far the clock of this device is behind that of the server. */
  private behind = 0
  private ownTime = false

  constructor(search = '') {
    const wanted = Date.parse(
      (new URLSearchParams(search).get('datum') ?? '').replace(
        /^(\d{4}-\d\d-\d\d)(T\d\d:\d\d)?$/,
        (_, day: string, time?: string) => `${day}${time ?? 'T12:00'}Z`,
      ),
    )
    if (Number.isNaN(wanted)) return
    this.set(null, wanted, REAL_DAY)
    this.ownTime = true
  }

  /** The local time in the UTC fields, see wallClock. */
  now(): Date {
    return this.at(this.real())
  }

  /** The same at another moment, given as in `real`. */
  at(at: number): Date {
    const { start, since, dayMinutes } = this.setting
    return start === null
      ? wallClock(new Date(at))
      : new Date(start + ((at - since!) * REAL_DAY) / dayMinutes)
  }

  /** The real time in milliseconds, the same for all players of a server. */
  real(): number {
    return Date.now() + this.behind
  }

  moment(): Moment {
    return momentOf(this.now(), this.setting.season)
  }

  /** The server told the time. */
  hear({ now, clock }: TimeNews) {
    if (this.ownTime) return
    this.behind = now - Date.now()
    this.setting = clock
  }

  /** Sets the time in this game only. */
  set(season: SeasonName | null, start: number | null, dayMinutes: number) {
    this.ownTime = false
    const since = start === null ? null : Date.now() + this.behind
    this.setting = { season, start, since, dayMinutes }
  }
}

/** The seasons of the weather service: each begins with a month. */
function seasonOf(month: number): SeasonName {
  if (month >= 3 && month <= 5) return 'fruehling'
  if (month >= 6 && month <= 8) return 'sommer'
  return month >= 9 && month <= 11 ? 'herbst' : 'winter'
}

/** `clock` holds the local time in its UTC fields, see wallClock. */
export function momentOf(
  clock: Date,
  season: SeasonName | null = null,
): Moment {
  const month = clock.getUTCMonth() + 1,
    day = clock.getUTCDate(),
    hour = clock.getUTCHours() + clock.getUTCMinutes() / 60,
    eve = month === 12 && day === 31,
    newYear = month === 1 && day === 1,
    sun = sunHeight(clock)
  const moment: Moment = {
    season: season ?? seasonOf(month),
    advent: month === 12 || (month === 1 && day <= 6),
    rockets: 0,
    ...lightOf(sun),
    time: clock.toISOString().slice(11, 16),
    greeting: '',
  }
  if (eve) {
    moment.greeting = 'Silvester'
    moment.rockets = hour < 17 ? 0.12 : hour < 23 ? 0.5 : 1
  } else if (newYear) {
    moment.greeting = `Frohes neues Jahr ${clock.getUTCFullYear()}!`
    moment.rockets = hour < 0.75 ? 4 : hour < 2 ? 1 : 0.06
  } else if (month === 12 && day >= 24 && day <= 26)
    moment.greeting = 'Frohe Weihnachten!'
  else if (month === 12 && day < 24) moment.greeting = 'Advent'
  return moment
}
