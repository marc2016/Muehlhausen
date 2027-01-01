import type { SeasonName } from './art'
import { type Lying, LYING, snowAt } from './snow'
import { type Light, lightOf, sunHeight } from './sun'
import {
  type Chosen,
  lasts,
  type Weather,
  weatherAt,
  WEATHERS,
  type WeatherName,
} from './weather'

/** What the date means for the village. */
export interface Moment {
  season: SeasonName
  /** The last snow lies in patches; `season` is `kahl` then. */
  thaw: boolean
  /** Houses and firs wear their Christmas lights. */
  advent: boolean
  /** Father Christmas is on his way, on Christmas Eve only. */
  santa: boolean
  /** Rockets per second in the sky of the title; in the village people light them. */
  rockets: number
  /** How many villagers a second come out alone in view to light something. */
  alone: number
  /** Which share of the groups is outside that light rockets in the village. */
  groups: number
  /** How many rockets each of them lights in a second. */
  lit: number
  /** From the afternoon of New Year's Eve until the night is over, people celebrate. */
  party: boolean
  /** From 0 for day to 1 for night. */
  night: number
  /** The colour of the light under the open sky. */
  light: Light
  /** What the clocks show. */
  time: string
  /** What the player reads on a special day. */
  greeting: string
}

const zones = new Map<string, Intl.DateTimeFormat>()

/** To build one takes far longer than to use it, and a forecast asks a thousand times. */
function partsIn(timeZone: string): Intl.DateTimeFormat {
  let format = zones.get(timeZone)
  if (!format) {
    format = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
    zones.set(timeZone, format)
  }
  return format
}

/**
 * The time on the clocks of a zone as a Date whose UTC fields hold it, so that
 * everybody in the game has the same day, wherever they are.
 */
export function wallClock(at: Date, timeZone = 'Europe/Berlin'): Date {
  const parts = partsIn(timeZone).formatToParts(at)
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
  /** Whether snow lies in winter; null or missing: it comes and goes by itself. */
  snow?: Lying | null
}

/** What the server says about the time and the weather; `now` is its own clock. */
export interface TimeNews {
  now: number
  clock: Setting
  /** What an admin chose; null: it changes by itself. */
  weather?: Chosen | null
}

const REAL: Setting = {
  season: null,
  start: null,
  since: null,
  dayMinutes: REAL_DAY,
  snow: null,
}

/**
 * The clock of the village. For trying things out, `?datum=2026-12-31T23:59` in
 * the address starts it at another time, whatever the server says, and
 * `?wetter=gewitter` sets the weather, `?schnee=taut` the snow on the ground.
 */
export class VillageClock {
  setting: Setting = REAL
  /** How far the clock of this device is behind that of the server. */
  private behind = 0
  private ownTime = false
  private weather: Chosen | null = null
  private ownWeather = false
  /** What the address says about the snow. */
  private ownSnow: Lying | null = null

  constructor(search = '') {
    const kind = new URLSearchParams(search).get('wetter') ?? ''
    if (Object.hasOwn(WEATHERS, kind)) {
      this.choose(kind as WeatherName, null)
      this.ownWeather = true
    }
    const snow = new URLSearchParams(search).get('schnee') ?? ''
    if (Object.hasOwn(LYING, snow)) this.ownSnow = snow as Lying
    const wanted = Date.parse(
      (new URLSearchParams(search).get('datum') ?? '').replace(
        /^(\d{4}-\d\d-\d\d)(T\d\d:\d\d)?$/,
        (_, day: string, time?: string) => `${day}${time ?? 'T12:00'}Z`,
      ),
    )
    if (Number.isNaN(wanted)) return
    this.setting = { ...REAL, start: wanted, since: Date.now() }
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

  /**
   * Like `now`, but it goes on as fast as the real time also when days are shorter.
   * Otherwise a shower would last only seconds then.
   */
  steady(at = this.real()): Date {
    const { start, since } = this.setting
    return start === null ? this.at(at) : new Date(start + at - since!)
  }

  /** The weather that was or will be meant at a moment, given as in `real`. */
  weatherOf(at: number): Weather {
    const { weather } = this
    return weatherAt(
      this.steady(at),
      this.seasonAt(at),
      weather && at >= weather.since ? weather : null,
      at,
    )
  }

  /** Whether snow lies at a moment, given as in `real`; null: it is not winter then. */
  snowOf(at: number): Lying | null {
    const clock = this.at(at),
      { weather, setting, ownSnow } = this
    if ((setting.season ?? seasonOf(clock)) !== 'winter') return null
    // What an admin lets fall stays on the ground.
    if (weather?.kind === 'schnee' && at >= weather.since && lasts(weather, at))
      return 'liegt'
    return ownSnow ?? setting.snow ?? snowAt(clock)
  }

  /** The season of the village at a moment, given as in `real`; `kahl`: winter without snow. */
  seasonAt(at: number): SeasonName {
    const snow = this.snowOf(at)
    if (snow) return snow === 'liegt' ? 'winter' : 'kahl'
    return this.setting.season ?? seasonOf(this.at(at))
  }

  /** Changes whenever somebody sets the time or the weather. */
  get version(): string {
    return JSON.stringify([this.setting, this.weather, this.ownSnow])
  }

  /** The weather that an admin chose, as long as it lasts. */
  get chosen(): Chosen | null {
    return lasts(this.weather, this.real()) ? this.weather : null
  }

  /** Sets the weather in this game only; null: it changes by itself. */
  choose(kind: WeatherName | null, minutes: number | null) {
    this.ownWeather = false
    this.weather = kind && {
      kind,
      since: this.real(),
      until: minutes === null ? null : this.real() + minutes * 60_000,
    }
  }

  /** The real time in milliseconds, the same for all players of a server. */
  real(): number {
    return Date.now() + this.behind
  }

  moment(): Moment {
    const real = this.real()
    return momentOf(this.at(real), this.setting.season, this.snowOf(real))
  }

  /** The server told the time and the weather. */
  hear({ now, clock, weather }: TimeNews) {
    if (!this.ownWeather) this.weather = weather ?? null
    if (this.ownTime) return
    this.behind = now - Date.now()
    this.setting = clock
  }

  /** Sets the time in this game only. */
  set(
    season: SeasonName | null,
    start: number | null,
    dayMinutes: number,
    snow: Lying | null = null,
  ) {
    this.ownTime = false
    this.ownSnow = null
    const since = start === null ? null : Date.now() + this.behind
    this.setting = { season, start, since, dayMinutes, snow }
  }
}

/** Easter Sunday of a year, as a Date at midnight in its UTC fields. */
export function easter(year: number): Date {
  // The rule of Gauss, as Meeus, Jones and Butcher wrote it down.
  const a = year % 19,
    b = Math.floor(year / 100),
    c = year % 100,
    d = Math.floor((8 * b + 13) / 25),
    h = (19 * a + b - Math.floor(b / 4) - d + 15) % 30,
    l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    n = h + l - 7 * m + 114
  return new Date(Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1))
}

/** So many days have passed since Easter Sunday of this year; before it, less than 0. */
export const sinceEaster = (clock: Date) =>
  Math.floor((+clock - +easter(clock.getUTCFullYear())) / 864e5)

/** The seasons of the weather service: each begins with a month. */
export function seasonOf(clock: Date): SeasonName {
  const month = clock.getUTCMonth() + 1
  if (month >= 3 && month <= 5) return 'fruehling'
  if (month >= 6 && month <= 8) return 'sommer'
  return month >= 9 && month <= 11 ? 'herbst' : 'winter'
}

/** `clock` holds the local time in its UTC fields, see wallClock. */
export function momentOf(
  clock: Date,
  season: SeasonName | null = null,
  snow: Lying | null = null,
): Moment {
  const month = clock.getUTCMonth() + 1,
    day = clock.getUTCDate(),
    hour = clock.getUTCHours() + clock.getUTCMinutes() / 60,
    eve = month === 12 && day === 31,
    newYear = month === 1 && day === 1,
    sun = sunHeight(clock),
    look = season ?? seasonOf(clock),
    lies = look === 'winter' ? (snow ?? snowAt(clock)) : null
  const moment: Moment = {
    season: lies && lies !== 'liegt' ? 'kahl' : look,
    thaw: lies === 'taut',
    advent: month === 12 || (month === 1 && day <= 6),
    santa: month === 12 && day === 24,
    rockets: 0,
    alone: 0,
    groups: 0,
    lit: 0,
    party: (eve && hour >= 17) || (newYear && hour < 2),
    ...lightOf(sun),
    time: clock.toISOString().slice(11, 16),
    greeting: '',
  }
  if (eve) {
    moment.greeting = 'Silvester'
    moment.rockets =
      hour < 21 ? 0.015 : hour < 22 ? 0.04 : hour < 23 ? 0.12 : 0.4
    // Until late in the evening only about one a minute, and none while all sleep.
    moment.alone =
      hour < 8
        ? 0
        : hour < 21
          ? 0.015
          : hour < 22
            ? 0.04
            : hour < 23
              ? 0.08
              : 0.15
    // They gather before the clock strikes twelve, and not everybody can wait.
    if (hour >= 23.5) Object.assign(moment, { alone: 0, groups: 1, lit: 0.04 })
  } else if (newYear) {
    moment.greeting = `Frohes neues Jahr ${clock.getUTCFullYear()}!`
    moment.rockets = hour < 0.75 ? 4 : hour < 2 ? 1 : 0.06
    // In the night of the feast all are outside, and later only some of them.
    moment.groups = hour < 2 ? 1 : 0.5
    moment.lit = hour < 0.75 ? 0.9 : hour < 2 ? 0.3 : 0.1
  } else if (month === 12 && day >= 24 && day <= 26)
    moment.greeting = 'Frohe Weihnachten!'
  else if (month === 12 && day < 24) moment.greeting = 'Advent'
  else if (month === 10 && day === 31) moment.greeting = 'Halloween'
  else if ([0, 1].includes(sinceEaster(clock)))
    moment.greeting = 'Frohe Ostern!'
  return moment
}

/** Good Friday, Easter, Ascension Day, Whitsun and Corpus Christi. */
const MOVABLE = [-2, 0, 1, 39, 49, 50, 60]
const FIXED = ['01-01', '05-01', '10-03', '11-01', '12-25', '12-26']

/** Does nobody work and no shop open? As in North Rhine-Westphalia. */
export const free = (clock: Date) =>
  clock.getUTCDay() === 0 ||
  FIXED.includes(clock.toISOString().slice(5, 10)) ||
  MOVABLE.includes(sinceEaster(clock))
