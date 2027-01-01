import type { SeasonName } from '../map/art'
import { seasonOf } from '../map/calendar'
import { chance } from '../map/snow'
import type { Weather } from '../map/weather'

const DAY = 864e5

/** The middle of each season, for a village that an admin gave another one than the date. */
const MIDDLE: Record<SeasonName, number> = {
  fruehling: 105,
  sommer: 197,
  herbst: 289,
  winter: 15,
}
/** How much warmer than the mean it is in the afternoon, and colder in the early morning. */
const SWING: Record<SeasonName, number> = {
  fruehling: 4.5,
  sommer: 5.5,
  herbst: 3.5,
  winter: 2.5,
}
/** The warmest hour of the day. */
const WARMEST = 15

/** Warm and cold days, from -1 to 1. It changes slowly from one day to the next. */
function mood(clock: Date): number {
  const days = +clock / DAY,
    day = Math.floor(days),
    part = days - day,
    soft = part * part * (3 - 2 * part),
    a = chance(day, 31),
    b = chance(day + 1, 31)
  return 2 * (a + (b - a) * soft) - 1
}

/** The mean of a day of the year, about as in Unna. */
const mean = (day: number) =>
  10.3 - 8.2 * Math.cos(((day - 20) / 365) * 2 * Math.PI)

/**
 * How warm it is in degrees Celsius. It only depends on the time and the weather, so that
 * everybody in the village reads the same. `clock` holds the local time in its UTC fields.
 */
export function temperatureOf(
  clock: Date,
  season: SeasonName,
  { rain, snow, grey }: Pick<Weather, 'rain' | 'snow' | 'grey'>,
): number {
  const hour = (+clock % DAY) / 36e5,
    year = Date.UTC(clock.getUTCFullYear(), 0, 1),
    day =
      seasonOf(clock.getUTCMonth() + 1) === season
        ? (+clock - year) / DAY
        : MIDDLE[season],
    // The sun hardly gets through the clouds.
    sun =
      SWING[season] *
      (1 - 0.5 * grey) *
      Math.cos(((hour - WARMEST) / 12) * Math.PI)
  let degrees: number
  if (season === 'winter')
    // Snow lies and the lake is frozen all winter, so it never thaws.
    degrees = Math.min(0, -4 + 1.5 * mood(clock) + sun)
  else degrees = mean(day) + 3.5 * mood(clock) + sun
  degrees -= 2 * rain
  // An admin can let it snow in July and rain in January.
  const snows = Math.min(1, snow * 5),
    rains = Math.min(1, rain * 5)
  degrees += (Math.min(0, degrees) - degrees) * snows
  return degrees + (Math.max(1, degrees) - degrees) * rains
}
