import type { Vehicle } from '../vehicles/parked'
import type { KindName } from '../vehicles/kinds'
import { type GameMap, M } from '../map/map'
import type { Walker } from '../map/player'
import { besideStreets, type Door, type Spot } from '../play/spots'
import type { Effect } from '../sound/effects'

/** What the jobs need from the village. */
export interface Village {
  map: GameMap
  man: Walker
  /** The front doors of all homes. */
  doors: readonly Door[]
  vehicles: readonly Vehicle[]
  /** Is the player on foot, or else in a vehicle? */
  walking(): boolean
  /** Is this open ground without a road, water, crop or vehicle? */
  free(x: number, y: number): boolean
  sound(effect: Effect, volume?: number): void
  say(text: string): void
  /** Has the player not taken it on, so that no sign leads there? */
  unmarked?(): boolean
  /** Somebody who was called does it, and has brought the tools along. */
  helped?(): boolean
  random(): number
}

/** Jobs begin so far away from the player, in units. */
export const NEAR = 120 * M
export const FAR = 600 * M

export const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y)

const ways = new WeakMap<
  GameMap,
  Map<number, (n: number) => Spot | undefined>
>()

/** A place beside a street that can be reached on foot, or null if none was found. */
export function beside(
  { map, random }: Village,
  from: Spot,
  /** How many metres from the middle of the street, and up to how many more. */
  [near, wide]: readonly [near: number, wide: number],
  suits: (spot: Spot) => boolean,
): Spot | null {
  // Reading the streets takes long, so it is done once for each distance.
  let known = ways.get(map)
  if (!known) ways.set(map, (known = new Map()))
  let look = known.get(near),
    ask = asked.get(map)
  if (!ask) asked.set(map, (ask = { suits }))
  if (!look) {
    const current = ask
    look = besideStreets(map, 501, near, wide, (spot) => current.suits(spot))
    known.set(near, look)
  }
  ask.suits = (spot) => {
    const far = distance(spot, from)
    return far > NEAR && far < FAR && suits(spot) && byRoad(map, spot)
  }
  for (let i = 0; i < 4; i++) {
    const spot = look(Math.floor(random() * 1e6))
    if (spot) return { x: Math.round(spot.x), y: Math.round(spot.y) }
  }
  return null
}

/** Is there a road for cars close by? Many paths can only be walked. */
export function byRoad(map: GameMap, { x, y }: Spot) {
  for (const far of [6, 10, 14, 18])
    for (let turn = 0; turn < 16; turn++)
      if (
        map.edge(
          1,
          x + Math.cos((turn * Math.PI) / 8) * far * M,
          y + Math.sin((turn * Math.PI) / 8) * far * M,
        ) <
        -1.5 * M
      )
        return true
  return false
}

const asked = new WeakMap<GameMap, { suits: (spot: Spot) => boolean }>()

/** A front door that is not too close to a place and not too far away. */
export function someDoor(
  { doors, random }: Village,
  from: Spot,
  most = FAR,
): Door | null {
  const list = doors.filter((door) => {
    const far = distance(door, from)
    return far > NEAR && far < most
  })
  return list[Math.floor(random() * list.length)] ?? null
}

/** The nearest vehicle of these kinds that stands close enough to a place. */
export function close(
  { vehicles }: Village,
  kinds: readonly KindName[],
  at: Spot,
  most: number,
): Vehicle | undefined {
  return vehicles
    .filter((v) => kinds.includes(v.kind) && distance(v, at) < most)
    .sort((a, b) => distance(a, at) - distance(b, at))[0]
}

let count = 0
/** A name that no other job has. */
export const newId = (kind: string) => `${kind}-${++count}`
