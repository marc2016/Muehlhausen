import { sinceEaster } from './calendar'

/** What takes people out of their houses. */
export type Activity = 'work' | 'dog' | 'walk' | 'shop' | 'visit'
export const ACTIVITIES: Activity[] = ['work', 'dog', 'walk', 'shop', 'visit']

/** What the villagers do at a time of day. */
export interface Day {
  /** The time on the clocks, in hours. */
  hour: number
  /** How many of those who may be outside are, from 0 to 1. */
  share: number
  /** How likely somebody is out for this. */
  why: Record<Activity, number>
  /** How many of them are already on their way home, from 0 to 1. */
  back: Record<Activity, number>
  /** The day itself, as a number. */
  date: number
  /** Do most people work at this time, and are the children at school? */
  work: boolean
  school: boolean
  party: boolean
  /** So many of the villagers' cars are on the streets near the player. */
  cars: number
}

type Row = [
  /** This holds from this hour on. */
  from: number,
  share: number,
  cars: number,
  work: number,
  dog: number,
  walk: number,
  shop: number,
  visit: number,
]

const WEEKDAY: Row[] = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 0.2, 1, 3, 1, 0, 0, 0],
  [6, 0.5, 3, 4, 3, 0, 0, 0],
  [7, 1, 5, 5, 2, 0, 1, 0],
  [8, 0.9, 5, 2, 2, 1, 3, 0],
  [9, 0.8, 4, 0, 1, 2, 5, 1],
  [12, 0.7, 4, 1, 1, 2, 2, 1],
  [14, 0.9, 5, 0, 2, 4, 3, 2],
  [16, 1, 5, 4, 3, 3, 3, 1],
  [18, 0.8, 4, 2, 3, 2, 2, 2],
  [19, 0.6, 3, 0, 3, 2, 0, 3],
  [21, 0.3, 2, 0, 3, 0, 0, 2],
  [22, 0.1, 1, 0, 1, 0, 0, 0],
  [23, 0, 1, 0, 0, 0, 0, 0],
]
const SATURDAY: Row[] = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [6, 0.1, 1, 1, 2, 0, 0, 0],
  [7, 0.4, 2, 1, 3, 0, 2, 0],
  [9, 1, 5, 0, 2, 2, 6, 1],
  [13, 0.9, 5, 0, 2, 4, 3, 2],
  [18, 0.7, 4, 0, 3, 2, 1, 3],
  [20, 0.5, 3, 0, 2, 1, 0, 4],
  [22, 0.2, 2, 0, 1, 0, 0, 3],
  [23, 0, 1, 0, 0, 0, 0, 0],
]
/** On Sundays the shop sells rolls in the morning only. */
const SUNDAY: Row[] = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [7, 0.2, 1, 0, 3, 0, 0, 0],
  [8, 0.6, 2, 0, 3, 1, 5, 0],
  [11, 0.7, 4, 0, 2, 4, 0, 2],
  [14, 1, 4, 0, 3, 6, 0, 3],
  [18, 0.6, 3, 0, 3, 2, 0, 3],
  [20, 0.4, 2, 0, 3, 1, 0, 2],
  [22, 0.1, 1, 0, 1, 0, 0, 0],
  [23, 0, 1, 0, 0, 0, 0, 0],
]

/** Good Friday, Easter, Ascension Day, Whitsun and Corpus Christi. */
const MOVABLE = [-2, 0, 1, 39, 49, 50, 60]
const FIXED = ['01-01', '05-01', '10-03', '11-01', '12-25', '12-26']

/** Does nobody work and no shop open? As in North Rhine-Westphalia. */
export const free = (clock: Date) =>
  clock.getUTCDay() === 0 ||
  FIXED.includes(clock.toISOString().slice(5, 10)) ||
  MOVABLE.includes(sinceEaster(clock))

/**
 * What the villagers do at a time, given with the local time in its UTC fields. In
 * the dark, from 0 to 1, few take a walk. While they `party` they stay up.
 */
export function dayOf(clock: Date, dark = 0, party = false): Day {
  const hour = clock.getUTCHours() + clock.getUTCMinutes() / 60,
    rows = free(clock) ? SUNDAY : clock.getUTCDay() === 6 ? SATURDAY : WEEKDAY,
    [, share, cars, work, dog, walk, shop, visit] = rows.findLast(
      ([from]) => hour >= from,
    )!,
    late = hour >= 20 || hour < 5,
    week = !free(clock) && clock.getUTCDay() !== 6,
    always = {
      hour,
      party,
      date: Math.floor(+clock / 864e5),
      work: week && hour >= 8 && hour < 16,
      school: week && hour >= 8 && hour < 13,
    }
  if (party)
    return {
      ...always,
      share: 1,
      cars: 2,
      why: { work: 0, dog: 0, walk: 2, shop: 0, visit: 3 },
      back: { work: 1, dog: 0.5, walk: 0.3, shop: 1, visit: 0.3 },
    }
  return {
    ...always,
    share,
    cars,
    why: { work, dog, walk: walk * (1 - 0.7 * dark), shop, visit },
    back: {
      work: hour < 12 ? 0 : 1,
      dog: 0.4,
      walk: 0.4,
      shop: 0.5,
      visit: late ? 0.9 : 0.3,
    },
  }
}

/** An afternoon in the week. */
export const AFTERNOON: Day = dayOf(new Date(Date.UTC(2026, 6, 10, 15)))
