import { type GroupName, GROUPS } from '../vehicles/groups'
import type { Day, Statistics } from './api'

/** More kinds of vehicles than these count as others. */
const MOST_RIDES = 8

/** Seconds as hours, or as minutes if there are few. */
export function time(seconds: number) {
  const minutes = Math.round(seconds / 60)
  if (!minutes && seconds) return 'unter 1 min'
  return minutes < 60
    ? `${minutes} min`
    : `${(minutes / 60).toLocaleString('de-DE', { maximumFractionDigits: minutes < 600 ? 1 : 0 })} h`
}

/**
 * One entry for each month: what an average day was like, and the accounts at
 * the end. Days before anything was counted do not lower the average.
 */
export function months(days: Day[], since: string | null): Day[] {
  const found = new Map<string, Day[]>()
  for (const day of days) {
    const month = day.day.slice(0, 7)
    found.set(month, [...(found.get(month) ?? []), day])
  }
  return [...found].map(([month, all]) => {
    const counted = all.filter(({ day }) => since && day >= since),
      mean = (of: (day: Day) => number) =>
        counted.reduce((sum, day) => sum + of(day), 0) / (counted.length || 1)
    return {
      day: month,
      players: mean((day) => day.players),
      seconds: mean((day) => day.seconds),
      accounts: all[all.length - 1].accounts,
    }
  })
}

/** The vehicles by name, the rarest together as others. */
export function vehicles(rides: Statistics['rides']) {
  const named = rides.filter(({ kind }) => kind in GROUPS && kind !== 'other'),
    shown = named.slice(0, MOST_RIDES - 1),
    rest = rides
      .filter((ride) => !shown.includes(ride))
      .reduce((sum, { seconds }) => sum + seconds, 0)
  return [
    ...shown.map(({ kind, seconds }) => ({
      name: GROUPS[kind as GroupName],
      value: seconds,
    })),
    ...(rest ? [{ name: GROUPS.other, value: rest }] : []),
  ]
}

/** The smallest handy number for the top of an axis whose half is handy too. */
export function top(most: number) {
  let ten = 1
  while (ten * 10 <= most) ten *= 10
  return (
    [1, 2, 4, 5, 6, 8, 10]
      .map((n) => n * ten)
      .find((n) => n >= most && n > 3) ?? 4
  )
}
