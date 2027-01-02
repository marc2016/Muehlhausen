import { hash } from '../map/art'
import { doorsOf, windowsOf } from '../map/houses'
import { type Building, type GameMap, M } from '../map/map'
import { FELLABLE } from '../marks/kinds'
import { fits } from '../map/player'
import { tunnelled, tunnelsOf } from '../map/tunnel'
import { UNNA } from '../map/villages'
import { besideStreets, type Spot } from '../play/spots'

// Where the village gets untidy. All of it follows from the map and a number, so
// that every player gets the same.

export type Finder = (n: number) => Spot | undefined

/** A hole keeps so far from the kerb, and from what stands around, in units. */
const KERB = 10
const ROOM = 4 * M
/** So many places are tried for one. */
const TRIES = 200
/** What the land with stones on it is called. */
const STONES = new Set(['paving', 'cobbles'])

/** Do weeds find a joint between stones here? */
export const jointed = (map: GameMap, x: number, y: number) =>
  map.edge(1, x, y) > 1 &&
  map.edge(0, x, y) > 0 &&
  (map.walk(x, y) < -1 || STONES.has(map.cover(x, y))) &&
  !map.blocked(x, y)

/** Places in the asphalt of the streets, away from tracks and parked vehicles. */
export function inStreets(
  map: GameMap,
  parked: readonly Spot[],
  town: boolean,
): Finder {
  const parts: [ax: number, ay: number, bx: number, by: number][] = [],
    ends: number[] = [],
    tunnels = tunnelsOf(map.world)
  let length = 0
  for (const lines of Object.values(map.world.streets))
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const [ax, ay] = line[i - 1],
          [bx, by] = line[i]
        if (Math.min(ax, bx) < UNNA !== town) continue
        parts.push([ax, ay, bx, by])
        ends.push((length += Math.hypot(bx - ax, by - ay)))
      }
  const suits = (x: number, y: number) =>
    [-KERB, 0, KERB].every((u) =>
      [-KERB, 0, KERB].every((v) => map.edge(1, x + u, y + v) < 0),
    ) &&
    map.edge(0, x, y) > 0 &&
    !STONES.has(map.cover(x, y)) &&
    fits(map, x, y) &&
    !map.onRails(x, y) &&
    !tunnelled(tunnels, x, y) &&
    !map.hides(x, y, y) &&
    parked.every((p) => Math.hypot(p.x - x, p.y - y) > ROOM)
  return (n) => {
    for (let k = 0; k < TRIES; k++) {
      const at = hash(n, k, 501) * length,
        part = parts[ends.findIndex((end) => end >= at)]
      if (!part) return undefined
      const [ax, ay, bx, by] = part,
        t = hash(n, k, 502),
        long = Math.hypot(bx - ax, by - ay) || 1,
        // In one of the lanes, where the wheels are.
        side = (1 + hash(n, k, 503)) * (hash(n, k, 504) < 0.5 ? -1 : 1),
        x = Math.round((ax + (bx - ax) * t - ((by - ay) / long) * side) * M),
        y = Math.round((ay + (by - ay) * t + ((bx - ax) / long) * side) * M)
      if (suits(x, y)) return { x, y }
    }
    return undefined
  }
}

const rounded =
  (place: Finder): Finder =>
  (n) => {
    const spot = place(n)
    return spot && { x: Math.round(spot.x), y: Math.round(spot.y) }
  }

/** Places beside the streets where somebody has dropped something. */
export const atStreets = (map: GameMap, town: boolean): Finder =>
  rounded(
    besideStreets(
      map,
      511,
      4,
      7,
      // In the grass nobody would find it.
      ({ x, y }) =>
        (map.walk(x, y) < 0 || STONES.has(map.cover(x, y))) &&
        !map.hides(x, y, y) &&
        !map.onRails(x, y),
      town,
    ),
  )

/** Places with joints between stones, where weeds grow. */
export const inJoints = (map: GameMap, town: boolean): Finder =>
  rounded(
    besideStreets(
      map,
      521,
      3,
      14,
      ({ x, y }) =>
        jointed(map, Math.round(x), Math.round(y)) && !map.hides(x, y, y),
      town,
    ),
  )

/** So far from a street or pavement stones come loose at most, in units. */
const OFF = 40 * M

/** Places on the squares and in the yards of the town where stones have come loose. */
export function inPaving(map: GameMap): Finder {
  const wide = [-LOOSE.w / 2, 0, LOOSE.w / 2],
    tall = [-LOOSE.h / 2, 0, LOOSE.h / 2],
    stones = (x: number, y: number) =>
      STONES.has(map.cover(x, y)) &&
      map.edge(1, x, y) > 1 &&
      map.walk(x, y) > 1,
    suits = (x: number, y: number) =>
      stones(x, y) &&
      wide.every((u) =>
        tall.every((v) => stones(x + u, y + v) && !map.blocked(x + u, y + v)),
      ) &&
      !map.hides(x, y, y) &&
      // One gets there on foot from a street.
      [0, 1, 2, 3, 4, 5, 6, 7].some((i) => {
        const u = Math.cos((i * Math.PI) / 4),
          v = Math.sin((i * Math.PI) / 4)
        for (let far = 0; far < OFF; far += 3) {
          const [a, b] = [x + u * far, y + v * far]
          if (!fits(map, a, b)) return false
          if (map.edge(1, a, b) < 0 || map.walk(a, b) < 0) return true
        }
        return false
      }),
    // The stones of the ground repeat after so many units.
    grid = (v: number) => Math.round(v / 5) * 5
  return (n) => {
    for (let k = 0; k < 2000; k++) {
      const x = grid(
          (INNER.left + hash(n, k, 551) * (INNER.right - INNER.left)) * M,
        ),
        y = grid((INNER.top + hash(n, k, 552) * (INNER.bottom - INNER.top)) * M)
      if (suits(x, y)) return { x, y }
    }
    return undefined
  }
}
/** The size of such a place, in units. */
export const LOOSE = { w: 30, h: 20 }

/** The inner city of Unna, in metres. */
const INNER = { left: -3130, top: 1280, right: -2250, bottom: 2000 }

/** The bins of the inner city. */
export const binsOf = (map: GameMap): Spot[] =>
  map.world.things.flatMap(([kind, x, y]) =>
    kind === 'waste_basket' &&
    x > INNER.left &&
    x < INNER.right &&
    y > INNER.top &&
    y < INNER.bottom
      ? [{ x: x * M, y: y * M }]
      : [],
  )

/** The size of a picture on the wall of a hall, and on that of a garage. */
export const LARGE = { w: 36, h: 18 }
export const SMALL = { w: 18, h: 14 }

/** A bare piece of wall: its middle, where somebody stands in front of it. */
export interface Wall extends Spot {
  large: boolean
}
/** So far in front of the wall one stands, in units. */
export const BEFORE = 7

/** The middle of the first piece without doors and windows on the ground floor. */
function gapOf(b: Building, id: number): number | undefined {
  const taken = [
    ...windowsOf(b, id)
      .filter(({ f }) => f === 0)
      .map(({ x, wide }) => [x - wide / 2 - 3, x + wide / 2 + 3]),
    // The letterbox hangs on the right of a door.
    ...doorsOf(b).map((x) => [x - 11, x + 17]),
    [b.w * M - 2, Infinity],
  ].sort(([a], [c]) => a - c)
  let from = 3
  for (const [start, end] of taken) {
    if (start - from >= SMALL.w + 4) return (from + start) / 2
    from = Math.max(from, end)
  }
  return undefined
}

/** Where there is room on the front of a building, from its left edge. */
function bare(b: Building, id: number): number | undefined {
  if (b.look || b.pub || b.shop || b.wing || b.rear) return undefined
  if (b.form === 'haus') return gapOf(b, id)
  const w = b.w * M,
    hall = b.form === 'halle'
  if (!hall && (b.form !== 'garage' || !b.back)) return undefined
  // Left of the first gate of a hall, or of the small window in the back of a garage.
  const room = hall ? w / Math.max(1, Math.floor(w / 90)) / 2 - 16 : w / 2 - 8
  return room >= (hall ? LARGE : SMALL).w + 2 ? room / 2 : undefined
}

/** Walls that the sprayers choose: those of halls, and others close to a street. */
export function wallsOf(map: GameMap): Wall[] {
  const walls = map.world.buildings.flatMap((b, id) => {
    const at = bare(b, id)
    if (at === undefined) return []
    const large = b.form === 'halle',
      x = Math.round(b.x * M + at),
      y = (b.y + b.h) * M + BEFORE
    return fits(map, x, y) &&
      // Nobody has to climb into the gardens behind the houses.
      (large || [0, 6, 12].some((m) => map.street(x, y + m * M))) &&
      !map.hides(x, y - BEFORE - 8, y)
      ? [{ x, y, large }]
      : []
  })
  // A tree in front of it hides the wall.
  const trees = map.world.things.filter(([kind]) => FELLABLE.has(kind))
  return walls.filter(({ x, y }) =>
    trees.every(([, u, v]) => {
      const down = v * M - y
      return Math.abs(u * M - x) > 34 || down < -2 || down > 60
    }),
  )
}

/** Takes one of the walls for each number. */
export const onWalls = (walls: readonly Wall[], town: boolean): Finder => {
  const list = walls.filter(({ x }) => x < UNNA * M === town)
  return (n) => list[Math.floor(hash(n, 0, 541) * list.length)]
}
