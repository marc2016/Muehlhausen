import type { Air } from './greetings'
import { hash, type Look } from './art'
import { CHILDREN } from './children'
import { eveningOf, nightOf } from './bedtime'
import { DOGS } from './creatures'
import { PEOPLE } from './passers'
import type { Day } from './routine'

/** Somebody who has a home in the village; all of them are invented. */
export interface Villager {
  /** The same number in every game. */
  id: number
  /** The number of the look, for a child in `CHILDREN`, otherwise in `PEOPLE`. */
  who: number
  child: boolean
}

/** Who lives together behind one door. */
export interface Household {
  villagers: Villager[]
  /** The coat of their dog, if they have one. */
  dog: number | null
}

/** Somebody who is at home when the player comes in. */
export interface AtHome {
  look: Look
  child: boolean
  asleep: boolean
}

/** What the player finds behind a door. */
export interface Company {
  people: AtHome[]
  /** How many children live there, at home or not. */
  children: number
  dog: number | null
  /** The time and the weather when the player comes in. */
  air: Air
}

/** Homes without a front door of their own at a street are counted from here. */
export const OTHERS = 10_000
/** So many people live behind a door at the most. */
const MOST = 8

/** The number of the door behind which somebody lives. */
export const doorOf = (villager: number) => Math.floor(villager / MOST)

/** Who opens the door with this number, and clears the snow in front of it. */
export const livesAt = (door: number) => (door * 5 + 3) % PEOPLE.length

/** Who lives behind a door; always the same people. */
export function householdOf(door: number): Household {
  const r = (n: number) => hash(door, n, 631),
    first = livesAt(door),
    villagers: Villager[] = [],
    add = (who: number, child: boolean) =>
      villagers.push({ id: door * MOST + villagers.length, who, child })
  add(first, false)
  const couple = r(0) < 0.7
  if (couple)
    add(
      (first + 1 + Math.floor(r(1) * (PEOPLE.length - 1))) % PEOPLE.length,
      false,
    )
  const children = r(2) < (couple ? 0.55 : 0.25) ? (r(3) < 0.5 ? 1 : 2) : 0,
    eldest = Math.floor(r(4) * CHILDREN.length)
  for (let i = 0; i < children; i++)
    add((eldest + i * 2) % CHILDREN.length, true)
  return {
    villagers,
    dog: r(5) < 0.5 ? Math.floor(r(6) * DOGS.length) : null,
  }
}

/** Is this one out of the village or somewhere in it? It changes every two hours. */
export function isAway({ id, child }: Villager, day: Day): boolean {
  const { work, school, share, hour, date } = day,
    busy = child ? school : work,
    part = busy ? 50 : Math.floor(hour / 2),
    // Who is out at eleven in the evening comes home late.
    chance = busy ? (child ? 0.95 : 0.6) : 0.35 * share
  return hash(id, date * 64 + part, 632) < chance
}

/**
 * Does somebody in the building with this number sleep? Children go to bed earlier, and
 * the grown-ups when the last light goes out. Nobody sleeps while there is a party.
 */
export function sleeps(child: boolean, { hour, date, party }: Day, home = 0) {
  if (party) return false
  const { evening, t } = eveningOf(date, hour),
    { bed, rise } = nightOf(home, evening)
  return child ? t >= 20.5 && t < Math.max(30.5, rise) : t >= bed && t < rise
}

/** What they wear indoors: no hat, no scarf and no jacket, whatever the weather. */
const clothes = new Map<Look, Look>()
export function indoors({ who, child }: Pick<Villager, 'who' | 'child'>): Look {
  const look = (child ? CHILDREN : PEOPLE)[who]
  let worn = clothes.get(look)
  if (!worn)
    clothes.set(
      look,
      (worn = {
        ...look,
        hat: undefined,
        headgear: undefined,
        scarf: undefined,
      }),
    )
  return worn
}
