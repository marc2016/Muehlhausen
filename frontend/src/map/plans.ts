import { schoolDay } from '../school/times'
import { hash } from './art'
import { free } from './calendar'
import { doorOf, householdOf, type Villager } from './households'
import type { Activity, Day } from './routine'

/** What somebody does for a living; it decides when they are out of the house. */
export type Job =
  /** Drives to work somewhere else in the morning. */
  | 'commuter'
  /** Works the early or the late shift. */
  | 'early'
  | 'late'
  /** Works in the village and comes home for lunch. */
  | 'local'
  /** Works at a desk at home. */
  | 'desk'
  /** Keeps the house. */
  | 'home'
  | 'retired'
  | 'pupil'

/** One time that somebody is out of the house, in hours of the day. */
export interface Trip {
  why: Activity
  from: number
  to: number
  /** What they say about it on the way there, and on the way home. */
  say?: [out: string[] | null, back: string[] | null]
  /** The work is in the village, such as in the shop. */
  near?: boolean
  /** They go by train, if there is a station near their home. */
  rail?: boolean
}

const DAY = 864e5

/** The people with grey hair in `PEOPLE` no longer work. */
const OLD = new Set([0, 6])

/** The same number from 0 to 1 for somebody, or for a door, on every day or on one. */
const roll = (id: number, n: number, date = 0) => hash(id, date * 64 + n, 661)

/** People look at the clock: everything begins at a full five minutes. */
const five = (hour: number) => Math.round(hour * 12) / 12

export function jobOf({ id, who, child }: Villager): Job {
  if (child) return 'pupil'
  if (OLD.has(who)) return 'retired'
  const r = roll(id, 1)
  return r < 0.42
    ? 'commuter'
    : r < 0.54
      ? 'early'
      : r < 0.64
        ? 'late'
        : r < 0.78
          ? 'local'
          : r < 0.9
            ? 'desk'
            : 'home'
}

const EARLY: Trip['say'] = [['Frühschicht, woll!'], ['Schicht is rum!']]
const LATE: Trip['say'] = [
  ['Ab zur Spätschicht.'],
  ['Spätschicht is rum!', 'Nix wie ins Bett!'],
]
const LUNCH: Trip['say'] = [null, ['Mittagspause!', 'Ma eben wat essen.']]
const AFTER_LUNCH: Trip['say'] = [['Pause is rum, weiter gehts.'], null]
const ROUNDS: Trip['say'][] = [
  [['Morgenrunde mit dem Hund.', 'Der Hund muss ma raus.'], null],
  [['Mittagsrunde mit dem Hund.', 'Der tut nix!'], null],
  [['Abendrunde mit dem Hund.', 'Der Hund muss ma raus.'], null],
  [['Letzte Runde für heute.', 'Noch ma eben mit dem Hund.'], null],
]
const ROLLS: Trip['say'] = [['Brötchen holen!'], ['Frische Brötchen!']]
const DAILY: Trip['say'] = [
  ['Meine Runde dreh ich jeden Tag.', 'Rentner ham nie Zeit!'],
  null,
]
const BREAK: Trip['say'] = [
  ['Kurz raus ausm Homeoffice.'],
  ['Zurück an den Schreibtisch.'],
]
const SUNDAY: Trip['say'] = [['Sonntagsspaziergang!'], null]
const EVENING: Trip['say'] = [
  ['Auf ein Bier zu den Nachbarn.', 'Heute is Doppelkopf!'],
  ['Schön wars!', 'Ab nach Hause!'],
]
const TOWN: Trip['say'] = [
  ['Ab inne Stadt, bummeln!', 'Ich fahr ma nach Unna.'],
  ['Inne Stadt war wat los!', 'Schön gebummelt!'],
]
const PLAY: Trip['say'] = [
  ['Ich geh spielen!', 'Raus an die Luft!'],
  ['Muss nach Hause, gibt Abendbrot.'],
]
const FRIEND: Trip['say'] = [
  ['Ich geh zu nem Freund!', 'Bin verabredet!'],
  ['Muss nach Hause, gibt Abendbrot.'],
]

/** So many of those who work elsewhere go there by train. */
const BY_TRAIN = 0.4

/** When the dog has to go out, and for how long at least. */
const DOG_ROUNDS: [from: number, span: number][] = [
  [6.25, 2.5],
  [12.25, 1.25],
  [17.25, 1.75],
  [20.25, 1.1],
]

const plans = new Map<number, Trip[][]>()
let planned = -1

/**
 * When everybody behind a door is out of the house on a day, and what for; one list
 * for each of `householdOf(door).villagers`. It is the same in every game, and much
 * of it is the same on every day: the hours of work, who walks the dog and when.
 */
export function plansOf(door: number, date: number): Trip[][] {
  // Only a day or two are asked for at a time.
  if (date !== planned) {
    plans.clear()
    planned = date
  }
  let found = plans.get(door)
  if (!found) plans.set(door, (found = make(door, date)))
  return found
}

function make(door: number, date: number): Trip[][] {
  const { villagers, dog } = householdOf(door),
    day = new Date(date * DAY),
    off = free(day),
    saturday = !off && day.getUTCDay() === 6,
    friday = day.getUTCDay() === 5,
    working = !off && !saturday,
    lessons = schoolDay(day),
    // Before a free day the evening may get longer.
    tomorrow = new Date((date + 1) * DAY),
    stayUp = free(tomorrow) || tomorrow.getUTCDay() === 6,
    lists: Trip[][] = villagers.map(() => []),
    adults = villagers.flatMap(({ child }, i) => (child ? [] : [i])),
    children = villagers.flatMap(({ child }, i) => (child ? [i] : [])),
    jobs = villagers.map(jobOf),
    /** The same for this one on every day, and on this day only. */
    always = (i: number, n: number) => roll(villagers[i].id, n),
    today = (i: number, n: number) => roll(villagers[i].id, n, date),
    /** Nobody leaves the house before they are up, or comes home after bedtime. */
    up = (i: number) =>
      villagers[i].child
        ? 7
        : jobs[i] === 'early' && working
          ? 4.5
          : 5.75 + always(i, 2) + (working ? 0 : 1),
    down = (i: number) => (villagers[i].child ? 18.75 : stayUp ? 22.75 : 22.25),
    fits = (i: number, from: number, to: number) =>
      from >= up(i) &&
      to <= down(i) &&
      lists[i].every((t) => to + 0.25 <= t.from || from >= t.to + 0.25),
    put = (i: number, trip: Trip) => {
      const from = five(trip.from),
        to = five(trip.to)
      if (!fits(i, from, to)) return false
      lists[i].push({ ...trip, from, to })
      return true
    },
    work = (i: number) => lists[i].filter(({ why }) => why === 'work')

  // Work and school come first; everything else has to fit around them.
  for (const i of adults) {
    const a = always(i, 3),
      b = always(i, 4),
      at = (from: number, to: number, more: Partial<Trip> = {}) =>
        lists[i].push({ why: 'work', from: five(from), to: five(to), ...more })
    if (working)
      switch (jobs[i]) {
        case 'commuter':
          at(6.25 + 2.75 * a, 6.25 + 2.75 * a + 8.5 + b, {
            rail: always(i, 12) < BY_TRAIN,
          })
          break
        case 'early':
          at(5.2 + 0.4 * a, 14.2 + 0.5 * b, { say: EARLY })
          break
        case 'late':
          at(13.2 + 0.5 * a, 22 + 0.25 * b, { say: LATE })
          break
        case 'local':
          at(7 + a, 12.25 + 0.5 * b, { say: LUNCH, near: true })
          at(13.5 + 0.25 * b, 17 + a, { say: AFTER_LUNCH, near: true })
          break
      }
    // Half of those who work in the village do so on Saturday mornings.
    else if (saturday && jobs[i] === 'local' && a < 0.5)
      at(7.5 + b, 13 + 0.25 * a, { near: true })
  }
  if (lessons)
    for (const i of children)
      lists[i].push({
        why: 'work',
        from: five(7.45 + 0.25 * always(i, 3)),
        // Two of five stay for the afternoon.
        to: five(always(i, 4) < 0.4 ? 16.05 + 0.1 * always(i, 5) : 13.1),
      })

  // The dog goes out four times a day, each round with whoever always does it.
  if (dog !== null && adults.length)
    for (const [round, [from, span]] of DOG_ROUNDS.entries()) {
      const first = Math.floor(roll(door, 10 + round) * adults.length),
        long = 0.35 + 0.25 * roll(door, 20 + round),
        // A little earlier or later from day to day, and later on a free morning.
        wish =
          from +
          span * roll(door, 30 + round) +
          0.15 * (roll(door, 40 + round, date) - 0.5) +
          (round === 0 && !working ? 1 : 0)
      for (let n = 0; n < adults.length; n++) {
        const i = adults[(first + n) % adults.length],
          [job] = work(i),
          // Before work, or right after it.
          times = [
            wish,
            ...(job ? [job.from - long - 0.4, job.to + 0.3] : []),
          ].filter((t) => Math.abs(t - wish) < 1.5)
        if (
          times.some((t) =>
            put(i, { why: 'dog', from: t, to: t + long, say: ROUNDS[round] }),
          )
        )
          break
      }
    }

  // Shopping is done on the same days of every week, by the same one if they can.
  if (adults.length) {
    const first = Math.floor(roll(door, 50) * adults.length),
      keen = roll(door, 51 + day.getUTCDay()),
      long = 0.5 + 0.3 * roll(door, 60, date),
      jitter = roll(door, 61, date)
    for (let n = 0; n < adults.length; n++) {
      const i = adults[(first + n) % adults.length],
        job = work(i).at(-1)
      // On Sundays the shop sells rolls in the morning only.
      if (off) {
        if (keen < 0.35) put(i, rolls(8 + 1.75 * jitter))
        break
      }
      if (keen > (saturday ? 0.65 : 0.5)) break
      const times = saturday
        ? [9 + 2.5 * jitter, 13.5 + jitter]
        : job && job.from < 12
          ? [job.to + 0.3, job.to + 0.8]
          : [8 + 3.5 * jitter, 10 + jitter]
      if (
        times.some(
          (t) =>
            t + long <= 19.75 && put(i, { why: 'shop', from: t, to: t + long }),
        )
      )
        break
    }
  }

  // On free afternoons some households take a walk together, or are invited.
  if (!working) {
    const r = roll(door, 70, date),
      from = 14 + 1.75 * roll(door, 71, date),
      long = 1 + 0.5 * roll(door, 72, date)
    if (r < (off ? 0.35 : 0.2))
      for (const i of villagers.keys())
        put(i, {
          why: 'walk',
          from,
          to: from + long,
          say: off && !villagers[i].child ? SUNDAY : undefined,
        })
    else if (r < (off ? 0.5 : 0.32))
      for (const i of villagers.keys())
        put(i, { why: 'visit', from, to: from + long + 0.75 })
  }

  for (const i of adults) {
    const a = today(i, 6),
      b = today(i, 7),
      c = today(i, 8)
    // Now and then somebody who has the time goes to the shops in the town.
    if (
      !off &&
      (saturday || jobs[i] === 'retired' || jobs[i] === 'home') &&
      today(i, 13) < 0.25
    ) {
      const from = 9 + 5 * today(i, 14)
      put(i, {
        why: 'shop',
        from,
        to: from + 2.75 + today(i, 15),
        say: TOWN,
        rail: true,
      })
    }
    switch (jobs[i]) {
      case 'retired': {
        // In the morning or in the afternoon, whatever they are used to.
        const from =
          always(i, 9) < 0.5
            ? 8.25 + 2.75 * always(i, 10)
            : 14 + 2 * always(i, 10)
        put(i, { why: 'walk', from, to: from + 0.75 + 0.5 * b, say: DAILY })
        if (a < 0.35)
          put(i, { why: 'visit', from: 15 + 0.5 * b, to: 16.75 + 0.5 * c })
        break
      }
      case 'home':
        if (a < 0.45)
          put(i, { why: 'walk', from: 8.5 + 3 * b, to: 9.1 + 3 * b })
        if (c < 0.4) put(i, { why: 'visit', from: 15 + b, to: 16.5 + b })
        break
      case 'desk':
        if (working) {
          const from = 12.2 + 0.5 * always(i, 9)
          put(i, { why: 'walk', from, to: from + 0.5, say: BREAK })
        }
        break
    }
    // After supper some go round the village, and before a free day to friends.
    if (a < (friday || saturday ? 0.35 : 0.12)) {
      const from = 19 + 0.75 * b
      put(i, { why: 'visit', from, to: from + 2 + 0.5 * c, say: EVENING })
    } else if (c < 0.35) {
      const from = 18 + 2.75 * b
      put(i, { why: 'walk', from, to: from + 0.5 + 0.4 * a })
    }
  }

  for (const i of children) {
    const a = today(i, 6),
      b = today(i, 7),
      [school] = work(i)
    if (!school && a < 0.5)
      put(i, { why: 'walk', from: 10 + b, to: 11.25 + b, say: PLAY })
    // After lunch and homework
    const from = Math.max((school?.to ?? 0) + 1, 14.5 + 1.5 * b),
      to = Math.min(18.5, from + 1 + 0.75 * a)
    if (to - from >= 0.75)
      if (today(i, 8) < 0.6) put(i, { why: 'walk', from, to, say: PLAY })
      else if (today(i, 8) < 0.8)
        put(i, { why: 'visit', from, to, say: FRIEND })
  }
  for (const list of lists) list.sort((a, b) => a.from - b.from)
  return lists
}

const rolls = (from: number): Trip => ({
  why: 'shop',
  from,
  to: from + 0.4,
  say: ROLLS,
})

/** What one villager is out of the house for on a day, in the order of the clock. */
export function planOf({ id }: Pick<Villager, 'id'>, date: number): Trip[] {
  const door = doorOf(id)
  return plansOf(door, date)[
    householdOf(door).villagers.findIndex((v) => v.id === id)
  ]
}

/** The time that somebody is out of the house at this hour, if they are. */
export const tripAt = (plan: Trip[], hour: number) =>
  plan.find(({ from, to }) => hour >= from && hour < to) ?? null

/** So long, in hours, somebody is seen on the way to work or the train, and back. */
const ON_THE_WAY = 0.4

/**
 * Where somebody is in a trip: on the way `out`, on the way `back`, or `away` at
 * work, at school or in the town, where nobody sees them.
 */
export function legOf(trip: Trip, hour: number): 'out' | 'away' | 'back' {
  if (trip.why !== 'work' && !trip.rail)
    return hour < (trip.from + trip.to) / 2 ? 'out' : 'back'
  return hour < trip.from + ON_THE_WAY
    ? 'out'
    : hour >= trip.to - ON_THE_WAY
      ? 'back'
      : 'away'
}

/** Is this one out of the house by their plan? While there is a party, nobody knows. */
export const isAway = (villager: Villager, { date, hour }: Day) =>
  !!tripAt(planOf(villager, date), hour)
