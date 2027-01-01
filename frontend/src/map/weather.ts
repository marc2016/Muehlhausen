import { ofYear, type SeasonName } from './art'
import { chance, snowfall } from './snow'
import type { Light } from './sun'

/** What the weather can be, as admins choose it. */
export const WEATHERS = {
  sonne: 'Sonne',
  wolken: 'Wolken',
  niesel: 'Niesel',
  regen: 'Regen',
  gewitter: 'Gewitter',
  schnee: 'Schnee',
} as const
export type WeatherName = keyof typeof WEATHERS

/** What an admin chose, and from when until when in real time; null: until it is changed. */
export interface Chosen {
  kind: WeatherName
  since: number
  until: number | null
}

/** The weather in numbers from 0 to 1. */
export interface Weather {
  rain: number
  snow: number
  /** How much the clouds take of the light. */
  grey: number
  /** Lightning, thunder and wind. */
  storm: number
  /** How far the puddles are filled. */
  wet: number
}

const CLEAR: Weather = { rain: 0, snow: 0, grey: 0, storm: 0, wet: 0 }
const KINDS: Record<WeatherName, Weather> = {
  sonne: CLEAR,
  wolken: { ...CLEAR, grey: 0.35 },
  niesel: { ...CLEAR, rain: 0.3, grey: 0.5, wet: 0.5 },
  regen: { ...CLEAR, rain: 0.7, grey: 0.95, wet: 1 },
  gewitter: { rain: 1, snow: 0, grey: 1, storm: 1, wet: 1 },
  schnee: { ...CLEAR, snow: 0.9 },
}

const MINUTE = 60_000
/** Each of these stretches of time has one shower of rain at the most. */
const STRETCH = 60 * MINUTE
/** So long it takes until a shower is at its full strength, and to end. */
const RAMP = 2 * MINUTE
/** Clouds come before the rain and stay as long after it. */
const CLOUDS = 4 * MINUTE
/** So long the puddles need to dry. */
const DRYING = 10 * MINUTE

const clamp = (n: number) => Math.max(0, Math.min(1, n))

/** Which shower it is: storms belong to the summer. */
function kindOf(season: SeasonName, die: number): WeatherName {
  const storms = { fruehling: 0.1, sommer: 0.35, herbst: 0.05, winter: 0 }
  if (die < storms[ofYear(season)]) return 'gewitter'
  return die < 0.6 ? 'regen' : 'niesel'
}

/**
 * The weather that comes by itself. It only depends on the time, so that everybody
 * sees the same without a message. `clock` holds the local time in its UTC fields.
 */
export function ownWeather(clock: Date, season: SeasonName): Weather {
  if (season === 'winter') return { ...CLEAR, snow: snowfall(clock, season) }
  const stretch = Math.floor(clock.getTime() / STRETCH),
    now = clock.getTime() - stretch * STRETCH
  if (chance(stretch, 11) > 0.5) return CLEAR
  const long = (12 + 18 * chance(stretch, 12)) * MINUTE,
    begin = CLOUDS + (STRETCH - CLOUDS - long - DRYING) * chance(stretch, 13),
    end = begin + long,
    full = KINDS[kindOf(season, chance(stretch, 14))],
    part = clamp(Math.min(now - begin, end - now) / RAMP)
  return {
    rain: full.rain * part,
    snow: 0,
    grey:
      full.grey *
      clamp(Math.min(now - begin + CLOUDS, end + CLOUDS - now) / CLOUDS),
    storm: full.storm * part,
    wet:
      full.wet *
      clamp(now < end ? (now - begin) / RAMP : 1 - (now - end) / DRYING),
  }
}

/** `real` is the real time in milliseconds, the same for all players. */
export function weatherAt(
  clock: Date,
  season: SeasonName,
  chosen: Chosen | null,
  real: number,
): Weather {
  return lasts(chosen, real) ? KINDS[chosen.kind] : ownWeather(clock, season)
}

export const lasts = (chosen: Chosen | null, real: number): chosen is Chosen =>
  !!chosen && (chosen.until === null || real < chosen.until)

/** What the weather is called, for the menu. */
export function nameOf({ rain, snow, grey, storm }: Weather): WeatherName {
  if (storm > 0.2) return 'gewitter'
  if (snow > 0) return 'schnee'
  if (rain > 0.35) return 'regen'
  if (rain > 0) return 'niesel'
  return grey > 0.1 ? 'wolken' : 'sonne'
}

/**
 * Moves the weather that is shown towards the one that is meant, so that it does not
 * change at a stroke when an admin chooses another one.
 */
export function drift(shown: Weather, meant: Weather, seconds: number) {
  const step = (key: keyof Weather, up: number, down = up) => {
    const by = meant[key] - shown[key]
    shown[key] += Math.max(-seconds / down, Math.min(seconds / up, by))
  }
  step('rain', 6)
  step('snow', 6)
  step('grey', 6)
  step('storm', 6)
  // Puddles fill quickly and dry slowly.
  step('wet', 15, DRYING / 1000)
}

const RAINY: Light = [165, 178, 206]
const STORMY: Light = [120, 132, 178]

/** The light that the clouds leave of that of the sky; lightning brings it back. */
export function clouded(
  sky: Light,
  { grey, storm }: Weather,
  flash = 0,
): Light {
  return sky.map((v, i) => {
    const day = 255 + (RAINY[i] - 255) * grey,
      dull = (v * (day + (STORMY[i] - day) * storm)) / 255
    return dull + (245 - dull) * flash
  }) as unknown as Light
}

/** A stroke of lightning. */
export interface Strike {
  id: number
  /** When, in real time. */
  at: number
  /** Where in the view, from 0 on the left to 1. */
  u: number
  /** How far away, from 0 to 1. */
  far: number
}
/** There is one stroke in each of these stretches at the most. */
const PAUSE = 9000

/** The last stroke before `real`, or null if none came in this stretch. */
export function strikeAt(real: number): Strike | null {
  const id = Math.floor(real / PAUSE),
    at = (id + 0.5 * chance(id, 21)) * PAUSE
  if (chance(id, 22) > 0.75 || real < at) return null
  return { id, at, u: 0.1 + 0.8 * chance(id, 23), far: chance(id, 24) }
}

/** How bright it is so many milliseconds after a stroke: it flickers once, then fades. */
export function flashOf(age: number): number {
  if (age < 0 || age > 900) return 0
  if (age < 100) return 1
  return age < 220 ? 0.35 : 0.8 * (1 - (age - 220) / 680)
}

/** Sound needs its time. */
export const thunderAfter = ({ far }: Strike) => 200 + far * 3500
