import type { VillageClock } from '../map/calendar'
import { sunHeight } from '../map/sun'
import { nameOf, type WeatherName, WEATHERS } from '../map/weather'
import { temperatureOf } from './temperature'

/** The weather at a moment. */
export interface Outlook {
  kind: WeatherName
  degrees: number
  night: boolean
}
export interface Hour extends Outlook {
  /** What the clocks show when it begins, see wallClock. */
  clock: Date
  /** How many minutes of it there is rain or snow. */
  wet: number
}
export interface Day {
  clock: Date
  kind: WeatherName
  coldest: number
  warmest: number
  /** How many hours of it there is rain or snow. */
  wet: number
}
/** When rain or snow begins or ends, by the clocks of the village. */
export interface Change {
  begins: boolean
  kind: WeatherName
  clock: Date
  /** So many real minutes from now. */
  minutes: number
}

const HOUR = 36e5
/** So often in an hour the weather is looked up. */
const LOOKS = 12
/** When less of the time than this is wet, the day or hour is not called by it. */
const PART = 0.15
/** So many hours ahead the next change is looked for. */
const AHEAD = 12

/** From the weather that matters least to the one that matters most. */
const WET: WeatherName[] = ['niesel', 'schnee', 'regen', 'gewitter']
const stronger = (a: WeatherName, b: WeatherName) =>
  WET.indexOf(b) > WET.indexOf(a) ? b : a

/** An hour of the village in real milliseconds. */
const hourOf = (clock: VillageClock) => (clock.setting.dayMinutes * 60_000) / 24

/** The weather at a moment, given as in `VillageClock.real`. */
export function outlook(clock: VillageClock, at = clock.real()): Outlook {
  const weather = clock.weatherOf(at),
    time = clock.at(at)
  return {
    kind: nameOf(weather),
    degrees: temperatureOf(
      time,
      clock.seasonAt(at),
      weather,
      clock.snowOf(at) === 'taut',
    ),
    night: sunHeight(time) < 0,
  }
}

/** Sums up the kinds of weather that were seen; a few wet minutes do not count. */
function sumUp(kinds: WeatherName[]): { kind: WeatherName; part: number } {
  const wet = kinds.filter((kind) => WET.includes(kind)),
    part = wet.length / kinds.length
  if (part >= PART) return { kind: wet.reduce(stronger), part }
  const clouds = kinds.filter((kind) => kind !== 'sonne').length
  return { kind: clouds / kinds.length >= PART ? 'wolken' : 'sonne', part }
}

/**
 * The full hours and the days to come. The weather of the village is worked out from the
 * time, so this is not a guess, as long as no admin changes it.
 */
export function forecast(
  clock: VillageClock,
  hours: number,
  days: number,
): { hours: Hour[]; days: Day[] } {
  const now = clock.real(),
    hour = hourOf(clock),
    first = now + (1 - (+clock.at(now) % HOUR) / HOUR) * hour,
    all: (Hour & { kinds: WeatherName[] })[] = [],
    midnight = 24 - clock.at(first + 1).getUTCHours()
  // At midnight a new day begins; the rest of this one is in the hours.
  const before = midnight % 24
  for (let i = 0; i < Math.max(hours, before + 24 * days); i++) {
    const begin = first + i * hour,
      kinds = Array.from({ length: LOOKS }, (_, n) =>
        nameOf(clock.weatherOf(begin + ((n + 0.5) / LOOKS) * hour)),
      ),
      { kind, part } = sumUp(kinds)
    all.push({
      // A little later, because the sum above may end just before the full hour.
      clock: clock.at(begin + hour / 1000),
      kinds,
      kind,
      wet: Math.round(60 * part),
      degrees: outlook(clock, begin).degrees,
      night: sunHeight(clock.at(begin)) < 0,
    })
  }
  return {
    hours: all.slice(0, hours),
    days: Array.from({ length: days }, (_, n) => {
      const its = all.slice(before + 24 * n, before + 24 * (n + 1)),
        warmth = its.map(({ degrees }) => degrees),
        { kind, part } = sumUp(its.flatMap(({ kinds }) => kinds))
      return {
        clock: its[12].clock,
        kind,
        coldest: Math.min(...warmth),
        warmest: Math.max(...warmth),
        wet: Math.round(24 * part),
      }
    }),
  }
}

/** When the rain or snow ends, or else when the next begins; null: not for hours. */
export function nextChange(clock: VillageClock): Change | null {
  const now = clock.real(),
    minute = hourOf(clock) / 60,
    kindAt = (i: number) => nameOf(clock.weatherOf(now + i * minute)),
    first = kindAt(0),
    begins = !WET.includes(first)
  for (let i = 1; i <= AHEAD * 60; i++) {
    let kind = kindAt(i)
    if (WET.includes(kind) !== begins) continue
    const when = {
      clock: clock.at(now + i * minute),
      minutes: (i * minute) / 60_000,
    }
    if (!begins) return { begins, kind: first, ...when }
    // It begins softly, so look how hard it gets.
    for (let n = i + 1; n < i + 60; n++) {
      const later = kindAt(n)
      if (!WET.includes(later)) break
      kind = stronger(kind, later)
    }
    return { begins, kind, ...when }
  }
  return null
}

/** With a real minus, and never "minus nothing". */
export function degrees(warmth: number): string {
  const n = Math.round(warmth)
  return `${n < 0 ? '−' : ''}${Math.abs(n)}°`
}

export const wordFor = ({ kind, night }: Pick<Outlook, 'kind' | 'night'>) =>
  kind === 'sonne' && night ? 'Klar' : WEATHERS[kind]
