import { type Fields, isCrop, type Soil } from '../farm/fields'
import { hash, type SeasonName } from '../map/art'
import { type GameMap, M } from '../map/map'
import type { Marks } from '../marks/marks'
import { CLEARED, YARD } from '../marks/tools'
import type { Treasures } from '../marks/treasures'
import { SLOTS } from '../play/game'
import type { Door, Spot } from '../play/spots'
import type { Task } from './todo'

/** What the chores need from the village. */
export interface Village {
  map: Pick<GameMap, 'left' | 'W' | 'H' | 'cover' | 'edge' | 'walk' | 'street'>
  marks: Pick<Marks, 'all'>
  treasures: Pick<Treasures, 'at'>
  fields: Pick<Fields, 'at'>
  doors: readonly Door[]
  season(): SeasonName
  /** The time in seconds, the same for all players. */
  now(): number
}

const MINUTE = 60
/**
 * How long a chore waits for somebody, in seconds, and when it changes. Each kind
 * changes at another time, so that the list does not become new all at once.
 */
const TURNS = {
  snowA: [40 * MINUTE, 0],
  snowB: [40 * MINUTE, 20 * MINUTE],
  treasure: [60 * MINUTE, 10 * MINUTE],
  field: [90 * MINUTE, 35 * MINUTE],
} as const

/** So many numbers are tried to find a place that suits. */
const TRIES = 200
/** A rumour is wrong by up to so many units. */
const VAGUE = 12 * M
/** What is looked at of a field: places in a ring around its middle, in units. */
const RING: Spot[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({
  x: Math.round(Math.cos((i * Math.PI) / 4) * 8 * M),
  y: Math.round(Math.sin((i * Math.PI) / 4) * 8 * M),
}))
/** The field is done when so many of them are. */
const WORKED = 5

/** What there is to do on the fields in each season. */
const WORK: Partial<
  Record<
    SeasonName,
    { land: string; soils: Soil[]; title: string; text: string }
  >
> = {
  fruehling: {
    land: 'furrow',
    soils: ['sown'],
    title: 'Acker einsäen',
    text: 'Häng die Sämaschine an einen Traktor und senk sie.',
  },
  sommer: {
    land: 'wheat',
    soils: ['stubble', 'ploughed', 'fine', 'sown'],
    title: 'Getreide dreschen',
    text: 'Das Korn ist reif. Nimm den Mähdrescher.',
  },
  herbst: {
    land: 'beet',
    soils: ['fine', 'ploughed', 'sown'],
    title: 'Rüben ernten',
    text: 'Die Rüben müssen raus. Nimm den Rübenroder.',
  },
}

/**
 * Chores that turn up in the village and go away again after a while, because
 * somebody else has done them by then. Which ones follows from the time alone, so
 * that all players have the same.
 */
export class Chores {
  private readonly village: Village
  private readonly known = new Map<string, unknown>()

  constructor(village: Village) {
    this.village = village
  }

  tasks(): Task[] {
    const { snowA, snowB, treasure, field } = TURNS
    return [
      this.snow(0, this.turn(snowA)),
      this.snow(1, this.turn(snowB)),
      this.field(this.turn(field)),
      this.treasure(this.turn(treasure)),
    ].flatMap((task) => task ?? [])
  }

  private turn([lasts, after]: readonly [number, number]) {
    return Math.floor((this.village.now() - after) / lasts)
  }

  /** Finds something out only once. */
  private once<T>(key: string, find: () => T): T {
    if (!this.known.has(key)) this.known.set(key, find())
    return this.known.get(key) as T
  }

  /** Snow in front of a door, as long as nobody has cleared it. */
  private snow(slot: number, turn: number): Task | undefined {
    const { doors, marks, season } = this.village
    if (season() !== 'winter') return undefined
    const id = `snow-${slot}-${turn}`,
      door = this.once(id, () => {
        for (let k = 0; k < TRIES && doors.length; k++) {
          const one =
            doors[Math.floor(hash(turn, k, 411 + slot) * doors.length)]
          if (this.clearable(one)) return one
        }
        return undefined
      })
    if (!door) return undefined
    const cleared = marks
      .all()
      .filter(
        ({ kind, x, y }) =>
          kind === 'cleared' && Math.hypot(x - door.x, y - door.y) < YARD,
      ).length
    if (cleared >= CLEARED) return undefined
    return {
      id,
      title: 'Schnee schippen',
      text: `Vor einer Haustür, ${door.street}. ${
        cleared
          ? `${cleared} von ${CLEARED} Stellen sind frei.`
          : 'Nimm die Schneeschippe.'
      }`,
      at: door,
    }
  }

  /** Is there enough pavement or street in front of this door for the shovel? */
  private clearable(door: Door) {
    const { map } = this.village
    let places = 0
    for (let y = 0; y < YARD; y += 10)
      for (let x = -YARD; x <= YARD; x += 10)
        if (
          Math.hypot(x, y) < YARD - 4 &&
          (map.edge(1, door.x + x, door.y + y) < 0 ||
            map.walk(door.x + x, door.y + y) < 0)
        )
          places++
    return places >= 2 * CLEARED
  }

  private field(turn: number): Task | undefined {
    const { map, fields, season } = this.village,
      name = season(),
      work = WORK[name]
    if (!work) return undefined
    const id = `field-${name}-${turn}`,
      at = this.once(id, () => {
        for (let k = 0; k < TRIES * 10; k++) {
          const x = Math.floor((map.left + hash(turn, k, 421) * map.W) * M),
            y = Math.floor(hash(turn, k, 422) * map.H * M)
          if (
            [{ x: 0, y: 0 }, ...RING].every(
              (p) =>
                map.cover(x + p.x, y + p.y) === work.land &&
                ([0, 1, 2] as const).every(
                  (e) => map.edge(e, x + p.x, y + p.y) >= 2,
                ),
            )
          )
            return { x, y }
        }
        return undefined
      })
    if (!at) return undefined
    // What was sown goes on growing and is done as well.
    const suits = (soil: Soil) =>
      work.soils.includes(isCrop(soil) ? 'sown' : soil)
    const done = RING.filter((p) =>
      suits(fields.at(at.x + p.x, at.y + p.y).soil),
    ).length
    return done < WORKED
      ? { id, title: work.title, text: work.text, at }
      : undefined
  }

  /** A rumour about one of the player's treasures. */
  private treasure(turn: number): Task | undefined {
    const { map, treasures } = this.village,
      slot = Math.floor(hash(turn, 0, 431) * SLOTS),
      { dug } = treasures.at(slot),
      first = this.once(`treasure-${turn}`, () => ({
        dug,
        spot: treasures.at(slot).spot,
      }))
    // The next one there is not what people talk about.
    if (!first.spot || dug !== first.dug) return undefined
    const angle = hash(turn, 1, 431) * 2 * Math.PI,
      far = hash(turn, 2, 431) * VAGUE,
      at = {
        x: first.spot.x + Math.cos(angle) * far,
        y: first.spot.y + Math.sin(angle) * far,
      },
      street = map.street(first.spot.x, first.spot.y)
    return {
      id: `treasure-${turn}-${dug}`,
      title: 'Schatz suchen',
      text: `${street ? `${street}: ` : ''}Hier in der Nähe soll etwas vergraben sein. Nimm Metallsucher und Schaufel.`,
      at,
    }
  }
}

/** On New Year's Eve, from the evening on, as long as there are rockets in the bag. */
export function partyTasks(party: boolean, clock: Date, left: number): Task[] {
  if (!party) return []
  // The night belongs to the evening before it.
  const evening = Math.floor((clock.getTime() / 3.6e6 - 12) / 24)
  return left
    ? [
        {
          id: `rockets-${evening}`,
          title: 'Raketen steigen lassen',
          text: `Es ist Silvester. Du hast noch ${left} in der Tasche.`,
        },
      ]
    : []
}

/** `left` deposit bottles still lie around today. */
export function bottleTasks(now: number, left: number): Task[] {
  return left > 0
    ? [
        {
          id: `bottles-${Math.floor(now / 864e5)}`,
          title: 'Pfandflaschen sammeln',
          text: `${left === 1 ? 'Eine liegt' : `${left} liegen`} heute noch an den Straßen.`,
        },
      ]
    : []
}
