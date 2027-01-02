import { fullness } from '../pub/hours'
import { shut } from '../school/times'
import { hash } from './art'
import { eveningOf, nightOf } from './bedtime'
import { free } from './calendar'
import { hasGate, windowsOf } from './houses'
import type { Building } from './map'

/** Which lights are on: those of the whole building, or of each window of `windowsOf`. */
export type Lit = boolean | readonly boolean[]

const MINUTE = 60_000
const DAY = 864e5

/** The lights only change at these moments; `clock` has the local time in its UTC fields. */
export const minuteOf = (clock: Date) => Math.floor(+clock / MINUTE) * MINUTE

/** In so many of the houses somebody is up for a moment in each half hour of the night. */
const RESTLESS = 0.05
/** So many of the halls work through the night, and so many until late in the evening. */
const NIGHT_SHIFT = 0.12
const LATE_SHIFT = 0.35

/** When the shops are open: on weekdays, on Saturdays, and on Sundays and holidays. */
const SHOPS: Record<number, [from: number, to: number][]> = {
  1: [
    [7, 20],
    [7, 18],
    [8, 11],
  ],
  // They bake before the first customers come.
  2: [
    [4, 18],
    [4, 14],
    [6, 11],
  ],
  3: [
    [8, 19],
    [8, 16],
    [8, 11],
  ],
  // At the market place of Unna; ice cream is wanted on Sundays most of all.
  4: [
    [10, 22],
    [10, 22],
    [10, 22],
  ],
  5: [
    [9, 18.5],
    [9, 16],
    [0, 0],
  ],
  6: [
    [8, 18.5],
    [8, 15],
    [10, 12],
  ],
  // Breakfast until the last beer
  7: [
    [8, 24],
    [8, 24],
    [8, 24],
  ],
  // The supermarket, until the last till is counted
  8: [
    [6.5, 21.5],
    [6.5, 21.5],
    [0, 0],
  ],
}

/** The same for the known buildings of Unna, by their signs; those without one are churches and a tower. */
const TOWN: [RegExp, [from: number, to: number], everyDay?: boolean][] = [
  [/RATHAUS|KREISHAUS|POST/, [7, 18]],
  // Courses and clubs go on in the evening.
  [/ZIB|SPORTHALLE/, [8, 22], true],
  [/STADTHALLE|BRAUEREI/, [10, 24], true],
]
/** When the churches are lit, on every day. */
const CHURCH = [7, 22]

/** Is somebody there who needs light? For buildings where nobody lives. */
function inUse(b: Building, id: number, clock: Date): boolean {
  const hour = clock.getUTCHours() + clock.getUTCMinutes() / 60,
    week = !free(clock) && clock.getUTCDay() !== 6
  switch (b.look) {
    case 'school':
      return !shut(clock)
    case 'kita':
      return week && hour >= 7 && hour < 17
    case 'parish':
    case 'club':
    case 'changing':
      return hour >= 8 && hour < 22
    case 'shed':
    case 'byre':
      return hour >= 5 && hour < 22
    case 'town': {
      const { sign } = b.town!
      if (!sign) return hour >= CHURCH[0] && hour < CHURCH[1]
      if (/SCHUL|GYMNASIUM/.test(sign)) return !shut(clock)
      const times = TOWN.find(([name]) => name.test(sign))
      // The police, the ambulance, the hospital, the hotel and the station never close.
      if (!times) return true
      const [, [from, to], everyDay] = times
      return (everyDay || week) && hour >= from && hour < to
    }
    case 'market':
      // Its shelters and the petrol station are lit all night.
      return b.shop ? !free(clock) && hour >= 6.5 && hour < 21.5 : true
    case 'mall':
      // The car park in the shopping centre is open longer than the shops, on every day.
      return hour >= 6 && hour < 22
    case 'hall':
    case 'rotunda': {
      const shift = hash(id, 0, 653)
      return (
        shift < NIGHT_SHIFT ||
        (week && hour >= 6 && hour < (shift < LATE_SHIFT ? 22 : 18.5))
      )
    }
    default:
      // At the station, the fire station and the rest areas somebody may come at any time.
      return true
  }
}

/** The windows of each building, as all are asked for every minute. */
const windowsKnown = new WeakMap<Building, ReturnType<typeof windowsOf>>()
function windowsIn(b: Building, id: number) {
  let all = windowsKnown.get(b)
  if (!all) windowsKnown.set(b, (all = windowsOf(b, id)))
  return all
}

/**
 * Which lights of a building are on at a time, as `minuteOf` gives it. In the evening the
 * windows of a home go dark one after another until all are in bed, at night hardly one
 * is lit, and in the morning they come on again.
 */
export function litAt(b: Building, id: number, at: number): Lit {
  if (!b.look && (b.form === 'garage' || b.form === 'halle' || hasGate(b)))
    return false
  const clock = new Date(at)
  if (b.look && b.look !== 'club') return inUse(b, id, clock)
  const windows = windowsIn(b, id)
  const all = (on: boolean) => windows.map(({ lit }) => lit && on),
    hour = clock.getUTCHours() + clock.getUTCMinutes() / 60
  if (b.look) return all(inUse(b, id, clock))
  if (b.pizzeria) return all(hour >= 11 && hour < 23)
  // The pub never closes: a single light says so when no guest is there.
  if (b.pub && fullness(clock) > 0) return all(true)
  const order = windows.map(({ i, f }) => hash(id, i + f * 9, 654)),
    homely = windows.flatMap(({ lit, f }, n) =>
      lit && !(b.shop && f === 0) ? [n] : [],
    ),
    last = homely.reduce((a, n) => (order[n] < order[a] ? n : a), homely[0])
  if (b.pub) return windows.map((_, n) => n === last)
  const { evening, t } = eveningOf(Math.floor(at / DAY), hour),
    { bed, rise } = nightOf(id, evening),
    half = Math.floor(t * 2),
    awake =
      hash(id, evening * 48 + half, 655) < RESTLESS
        ? homely[Math.floor(hash(id, half, 656) * homely.length)]
        : -1,
    [from, to] =
      SHOPS[b.shop ?? 1][free(clock) ? 2 : clock.getUTCDay() === 6 ? 1 : 0]
  return windows.map(({ lit, f }, n) => {
    if (b.shop && f === 0) return hour >= from && hour < to
    if (!lit) return false
    if (t >= bed && t < rise) return n === awake
    const later = order[n] - order[last]
    return t < bed ? t < bed - later * 1.8 : t >= rise + later
  })
}

/** Do two states of a building look the same? */
export const same = (a: Lit, b: Lit) =>
  a === b ||
  (typeof a === 'object' &&
    typeof b === 'object' &&
    a.every((on, n) => on === b[n]))
