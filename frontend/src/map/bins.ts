import { GARBAGE } from '../vehicles/garbage'
import { seenAt } from '../vehicles/squash'
import { GRID, type Ring, type Stop } from './deliveries'
import { doorsOf } from './houses'
import { type GameMap, M } from './map'
import { fits } from './player'
import type { Steps } from './scout'
import { UNNA } from './villages'

interface Spot {
  x: number
  y: number
}

/** The bin of a house that is emptied, and where it stands between the collections. */
export interface Bin {
  /** The number of the house in the world. */
  house: number
  home: Spot
  /**
   * The bins of the map to which it belongs, as the key of the thing; it is the first
   * of them. Without one it stands there by itself.
   */
  group?: string
  /** It has a yellow lid, if it does not hold residual waste. */
  yellow?: true
  /** In a shed it is not seen. */
  hidden?: true
  /** The front door, if there is one. */
  door?: Spot
}

/** A bin that is emptied, and where it is put out. */
export interface Collected extends Bin {
  kerb: Spot
  stop: Stop
}

/** Half the width of a bin and how deep its foot is, with a little room. */
const HALF = 4.5
const DEEP = 4
/** Groups of bins that belong to a house are at most this far from it, in metres. */
const BESIDE = 7
/** A bin is put out at most this far from its house, in units. */
const REACH = 46 * M
/** Between two bins at the street. */
const APART = 12
/** The truck stops so far in front of a bin, so that its rear is beside it. */
const AHEAD = 42
/** The loader stands so far behind the middle of the truck, and beside it. */
export const STEP = { back: 46, side: 9 }
/** The truck stands so far from the railway. */
const TRACKS = 110

/** How wide the groups are, in units. */
const WIDE: Record<string, number> = { bins: 32, bins_three: 24, bins_two: 16 }

export const keyOf = (x: number, y: number) => `${x},${y}`

/**
 * One bin for each house of the villages. It is the first one of those that the map
 * has beside the house, or else there is one of its own at the wall.
 */
export function binsOf(map: GameMap): Bin[] {
  const { buildings, things } = map.world,
    groups = things.filter(
      ([kind, x]) => x >= UNNA && (kind in WIDE || kind === 'bin_shed'),
    ),
    // By squares of 32 metres
    near = new Map<string, typeof groups>(),
    cell = (x: number, y: number) =>
      `${Math.floor(x / 32)},${Math.floor(y / 32)}`
  for (const t of groups) {
    const key = cell(t[1], t[2])
    near.set(key, [...(near.get(key) ?? []), t])
  }
  const taken = new Set<unknown>(),
    out: Bin[] = []
  buildings.forEach((b, house) => {
    if (b.form !== 'haus' || b.wing || b.x < UNNA || b.x + b.w > map.right)
      return
    const foot = b.y + b.h,
      [at] = doorsOf(b),
      door = at === undefined ? undefined : { x: b.x * M + at, y: foot * M + 6 }
    let best: (typeof groups)[number] | undefined,
      least = BESIDE
    for (const dx of [-32, 0, 32])
      for (const dy of [-32, 0, 32])
        for (const t of near.get(cell(b.x + dx, foot + dy)) ?? []) {
          if (taken.has(t)) continue
          const far = Math.max(
            b.x - t[1],
            t[1] - b.x - b.w,
            b.y - t[2],
            t[2] - foot,
          )
          if (far < least) [best, least] = [t, far]
        }
    if (best) {
      taken.add(best)
      const [kind, x, y] = best
      out.push({
        house,
        door,
        group: keyOf(x, y),
        home: {
          x: x * M - (WIDE[kind] ?? 0) / 2 + (kind in WIDE ? 3.5 : 0),
          y: y * M,
        },
        ...(kind === 'bins_two' && { yellow: true }),
        ...(kind === 'bin_shed' && { hidden: true }),
      })
      return
    }
    const home = place(map, b, door)
    if (home) out.push({ house, door, home })
  })
  return out
}

/** A free place at the wall of a house, near the door but not in front of it. */
function place(
  map: GameMap,
  b: GameMap['world']['buildings'][number],
  door: Spot | undefined,
): Spot | null {
  const left = b.x * M,
    right = left + b.w * M,
    foot = (b.y + b.h) * M,
    middle = door?.x ?? (left + right) / 2,
    spots: Spot[] = []
  for (let far = 16; far < b.w * M; far += 6)
    for (const x of [middle + far, middle - far])
      if (x > left + 5 && x < right - 5) spots.push({ x, y: foot + 5 })
  for (let y = foot - 2; y > b.y * M + 8; y -= 8)
    for (const x of [right + 6, left - 6]) spots.push({ x, y })
  const all = doorsOf(b).map((d) => left + d)
  // Neither on the way to the door nor on a drive, unless there is nothing else.
  for (const strict of [true, false])
    for (const { x, y } of spots) {
      if (y > foot && all.some((d) => Math.abs(d - x) < 13)) continue
      if (strict && map.walk(x, y) < 2) continue
      if (free(map, x, y) && map.edge(1, x, y) > 6) return { x, y }
    }
  return null
}

const free = (map: GameMap, x: number, y: number) =>
  [-HALF, 0, HALF].every(
    (dx) => !map.blocked(x + dx, y) && !map.blocked(x + dx, y - DEEP),
  )

/**
 * Where the bins are put out beside the way of the truck, always on its right, and where
 * it stops for each. Bins that it does not come near are left out.
 */
export function* collected(
  map: GameMap,
  lane: Ring,
  bins: readonly Bin[],
  parked: (x: number, y: number) => boolean = () => false,
): Steps<Collected[]> {
  const CELL = 128,
    cells = new Map<string, number[]>(),
    { points } = lane,
    n = points.length,
    key = (x: number, y: number) =>
      `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`
  for (let i = 0; i < n; i += 2) {
    const at = key(points[i].x, points[i].y),
      list = cells.get(at)
    if (list) list.push(i)
    else cells.set(at, [i])
  }
  const put = new Map<string, Spot[]>(),
    around = (x: number, y: number) =>
      [-1, 0, 1].flatMap((a) =>
        [-1, 0, 1].flatMap(
          (b) =>
            put.get(`${Math.floor(x / 32) + a},${Math.floor(y / 32) + b}`) ??
            [],
        ),
      ),
    out: Collected[] = []
  for (const bin of bins) {
    yield 1
    const from = bin.door ?? bin.home,
      near: [far: number, i: number][] = [],
      steps = Math.ceil(REACH / CELL)
    for (let a = -steps; a <= steps; a++)
      for (let b = -steps; b <= steps; b++)
        for (const i of cells.get(key(from.x + a * CELL, from.y + b * CELL)) ??
          []) {
          const far = Math.hypot(points[i].x - from.x, points[i].y - from.y)
          if (far < REACH) near.push([far, i])
        }
    near.sort((a, b) => a[0] - b[0])
    for (const [, i] of near) {
      const kerb = beside(map, lane, i, from)
      if (
        !kerb ||
        !free(map, kerb.x, kerb.y) ||
        parked(kerb.x, kerb.y) ||
        around(kerb.x, kerb.y).some(
          ({ x, y }) => Math.hypot(x - kerb.x, y - kerb.y) < APART,
        )
      )
        continue
      const stop = halt(map, lane, (i * GRID + AHEAD) % lane.long, kerb, bin)
      if (!stop) continue
      const at = `${Math.floor(kerb.x / 32)},${Math.floor(kerb.y / 32)}`
      put.set(at, [...(put.get(at) ?? []), kerb])
      out.push({ ...bin, kerb, stop })
      break
    }
  }
  return out.sort((a, b) => a.stop.far - b.stop.far)
}

/** The edge of the street on the right of a point of the lane, towards a house. */
function beside(map: GameMap, lane: Ring, i: number, house: Spot): Spot | null {
  const { x, y, angle } = lane.at(i * GRID),
    u = -Math.sin(angle),
    v = Math.cos(angle)
  // It is on the other side of the street.
  if ((house.x - x) * u + (house.y - y) * v < 0) return null
  for (let far = 10; far < 44; far += 2) {
    const at = { x: Math.round(x + u * far), y: Math.round(y + v * far) },
      edge = map.edge(1, at.x, at.y)
    // The picture of a bin reaches up from its foot, so below the street there is less room.
    if (edge > 4) return at
  }
  return null
}

/** Where the truck stands for a bin, or null if it would be on the railway. */
function halt(
  map: GameMap,
  lane: Ring,
  far: number,
  kerb: Spot,
  { house }: Bin,
): Stop | null {
  const { x, y, angle } = lane.at(far),
    c = Math.cos(angle),
    s = Math.sin(angle)
  for (let along = -TRACKS; along <= TRACKS; along += 10)
    if (map.onRails(x + c * along, y + s * along)) return null
  const [u, v] = seenAt(
      { x, y, angle, speed: 0 },
      GARBAGE.length,
      -STEP.back,
      STEP.side,
    ),
    from = { x: u, y: v },
    long = Math.hypot(from.x - kerb.x, from.y - kerb.y) || 1,
    // On the side of the truck, one step in front of the bin.
    to = {
      x: kerb.x + ((from.x - kerb.x) / long) * Math.min(7, long),
      y: kerb.y + ((from.y - kerb.y) / long) * Math.min(7, long),
    }
  return { far, from, to, house }
}

/** A place beside something at which somebody can stand, or null. */
export function standing(map: GameMap, { x, y }: Spot): Spot | null {
  for (const [dx, dy] of [
    [0, 8],
    [10, 3],
    [-10, 3],
    [0, 12],
    [14, 8],
    [-14, 8],
    [0, -10],
  ])
    if (fits(map, x + dx, y + dy)) return { x: x + dx, y: y + dy }
  return null
}
