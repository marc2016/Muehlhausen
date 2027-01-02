import { UNNA } from '../map/villages'
import { hash } from '../map/art'
import { doorsOf } from '../map/houses'
import { type GameMap, M } from '../map/map'
import { fits } from '../map/player'
import { FINDS } from './things'

// Where things lie and who gives errands. All of it follows from the map and
// a number, so that every player gets the same.

/** A point in the units of the map. */
export interface Spot {
  x: number
  y: number
}

/** How many of each kind lie in the village. */
export const EACH = 8

/** Can the player walk the straight way between two points? */
function free(map: GameMap, a: Spot, b: Spot): boolean {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2)
  for (let i = 0; i <= steps; i++) {
    const t = i / (steps || 1)
    if (!fits(map, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false
  }
  return true
}

/**
 * Finds places beside the streets that can be reached on foot: `near` metres from the
 * middle and up to `wide` further. The same number always gives the same place.
 */
export function besideStreets(
  map: GameMap,
  salt: number,
  near: number,
  wide: number,
  suits: (spot: Spot) => boolean,
  /** In the town of Unna instead of the villages. */
  town = false,
): (n: number) => Spot | undefined {
  const parts: { ax: number; ay: number; bx: number; by: number }[] = [],
    ends: number[] = []
  let length = 0
  for (const lines of Object.values(map.world.streets))
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const [ax, ay] = line[i - 1],
          [bx, by] = line[i]
        if (Math.min(ax, bx) < UNNA !== town) continue
        parts.push({ ax, ay, bx, by })
        ends.push((length += Math.hypot(bx - ax, by - ay)))
      }
  return (n) => {
    for (let k = 0; k < 400; k++) {
      const at = hash(n, k, salt) * length,
        part = parts[ends.findIndex((end) => end >= at)]
      if (!part) return undefined
      const { ax, ay, bx, by } = part,
        t = hash(n, k, salt + 1),
        long = Math.hypot(bx - ax, by - ay) || 1,
        far =
          (near + hash(n, k, salt + 2) * wide) *
          (hash(n, k, salt + 3) < 0.5 ? -1 : 1),
        from = { x: (ax + (bx - ax) * t) * M, y: (ay + (by - ay) * t) * M },
        to = {
          x: from.x - ((by - ay) / long) * far * M,
          y: from.y + ((bx - ax) / long) * far * M,
        }
      if (map.edge(1, to.x, to.y) > 0 && suits(to) && free(map, from, to))
        return to
    }
    return undefined
  }
}

/** The place of every find; the kind is the number modulo the kinds. */
export const findSpots = (map: GameMap) => scatter(map, FINDS.length * EACH)

/** How many deposit bottles lie around on one day. */
export const BOTTLES = 20
/** Where they lie; every day in other places, but the same for everybody. */
export const bottleSpots = (map: GameMap, day: number) =>
  scatter(map, BOTTLES, (1 + (day % 10_000)) * 1000)

/** Free places near the streets; another `first` number gives others. */
function scatter(map: GameMap, count: number, first = 0): Spot[] {
  const spots: Spot[] = [],
    place = besideStreets(map, 101, 7, 21, (to) =>
      spots.every((s) => Math.hypot(s.x - to.x, s.y - to.y) > 20 * M),
    )
  for (let n = first; n < first + count; n++) {
    const spot = place(n)
    // A number without a place would move the kinds of all that follow.
    if (!spot) break
    spots.push(spot)
  }
  return spots
}

/** Someone's front door. */
export interface Door extends Spot {
  street: string
}

/** The doors of all homes of the villages at a street with a name. */
export const homes = (map: GameMap): Door[] =>
  doorsWhere(map, ({ x }) => x >= UNNA)

/** The same in the town of Unna, up to so many units from a place. */
export const townHomes = (map: GameMap, from: Spot, most: number): Door[] =>
  doorsWhere(
    map,
    ({ x, y }) =>
      x < UNNA && Math.hypot(x * M - from.x, y * M - from.y) < most + 40 * M,
  )

function doorsWhere(map: GameMap, suits: (house: Spot) => boolean): Door[] {
  const doors: Door[] = []
  for (const b of map.world.buildings) {
    if (
      b.form !== 'haus' ||
      !suits(b) ||
      b.pizzeria ||
      map.world.places.some(
        (p) => p.x >= b.x && p.x <= b.x + b.w && Math.abs(p.y - b.y - b.h) <= 1,
      )
    )
      continue
    for (const d of doorsOf(b).slice(0, 1)) {
      const x = b.x * M + d,
        y = (b.y + b.h) * M + 6
      if (!fits(map, x, y) || !fits(map, x, y + M)) continue
      const street = [0, 6, 12].reduce(
        (name, m) => name || map.street(x, y + m * M),
        '',
      )
      if (street) doors.push({ x, y, street })
    }
  }
  return doors
}

export interface Errand {
  from: Door
  to: Door
  /** What is said and carried: a number for the texts. */
  story: number
}

/** The errand that an offer has after `done` completed ones. */
export function errand(
  doors: Door[],
  start: Spot,
  offer: number,
  done: number,
): Errand | null {
  if (doors.length < 2) return null
  const pick = (from: Door[], salt: number) =>
      from[Math.floor(hash(offer, done, salt) * from.length)],
    far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y) / M,
    // The very first errand is close to where every game begins.
    from =
      offer === 0 && done === 0
        ? doors.reduce((a, b) => (far(b, start) < far(a, start) ? b : a))
        : pick(doors, 201),
    others = doors.filter((d) => d !== from),
    near = others.filter((d) => far(d, from) > 80 && far(d, from) < 500)
  return {
    from,
    to: pick(near.length ? near : others, 202),
    story: Math.floor(hash(offer, done, 203) * 1000),
  }
}
