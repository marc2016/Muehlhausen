import { Queue } from '../map/footway'
import type { View } from '../map/life'
import { M } from '../map/map'
import type { Corner } from '../map/passers'
import type { Roads, Spot } from '../vehicles/roads'

/** The way of a called vehicle, from out of view to the side of a street. */
export interface Approach {
  /** Its corners; the goal is between the last two. */
  way: Corner[]
  /** Where it sets out, after so many units from the first corner. */
  along: number
  /** How long the way is from there. */
  long: number
  /** Where its front has to be in the end, in the right-hand lane, for `Halts`. */
  end: Spot & { edge: number; part: number }
}

/** It sets out so far out of view, and never nearer to the goal than this. */
const HIDDEN = 12 * M
const LEAST = 25 * M
/** So close to a corner nobody parks, and no way ends. */
const CORNER = 2.5 * M
/** So many streets around the player are tried. */
const TRIES = 16
/** A street on whose right-hand side the player is may be so much further away. */
const SIDE = 2 * M
/** The same for wide streets; and a way along tracks counts so many times. */
const NARROW = 70 * M
const SLOW = 3

export const outside = (view: View, { x, y }: Spot) =>
  Math.max(view.x - x, x - view.x - view.w, view.y - y, y - view.y - view.h)

const far = (a: Spot, b: Spot) => Math.hypot(b.x - a.x, b.y - a.y)
const between = (a: Spot, b: Spot, along: number): Spot => {
  const part = along / (far(a, b) || 1)
  return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part }
}

/** A place where somebody can be let in or out, between two corners. */
export interface Side {
  a: Corner
  b: Corner
  along: number
  /** How far it is from where it should be. */
  off: number
}

/**
 * The sides of the streets near a place, the best first. One of a narrow street may be
 * so much nearer than another.
 */
export function sides(roads: Roads, man: Spot, narrow = NARROW): Side[] {
  const ends: Side[] = []
  for (const [a, list] of roads.open)
    for (const b of list) {
      if (!roads.inside(a) || !roads.inside(b)) continue
      const long = far(a, b)
      if (long < 2 * CORNER) continue
      const u = (b.x - a.x) / long,
        v = (b.y - a.y) / long,
        dx = man.x - a.x,
        dy = man.y - a.y,
        along = Math.max(CORNER, Math.min(long - CORNER, dx * u + dy * v)),
        right = dy * u - dx * v > 0
      ends.push({
        a,
        b,
        along,
        off:
          far(man, between(a, b, along)) +
          (roads.narrow(a, b) ? narrow : right ? 0 : SIDE),
      })
    }
  return ends.sort((p, q) => p.off - q.off).slice(0, TRIES)
}

/** Where a vehicle stops there, at the end of a way of so many corners. */
export function stopAt(roads: Roads, { a, b, along }: Side, corners: number) {
  const long = far(a, b),
    lane = roads.lane(a, b),
    at = between(a, b, along)
  return {
    edge: corners - 2,
    part: along / long,
    x: at.x - ((b.y - a.y) / long) * lane,
    y: at.y + ((b.x - a.x) / long) * lane,
  }
}

/** Finds the way for a vehicle of this length, or null if no street leads there. */
export function approach(
  roads: Roads,
  man: Spot,
  view: View,
  length: number,
  narrow = NARROW,
): Approach | null {
  for (const side of sides(roads, man, narrow)) {
    const { a, b, along } = side,
      way = back(roads, a, b, along, view, HIDDEN + length / 2)
    if (way) return { ...way, end: stopAt(roads, side, way.way.length) }
  }
  return null
}

/** Goes back from the goal between a and b until nobody sees the vehicle set out. */
function back(
  roads: Roads,
  a: Corner,
  b: Corner,
  along: number,
  view: View,
  hidden: number,
) {
  const cost = new Map<Corner, number>([[a, along]]),
    /** How far it really is from each corner. */
    real = new Map<Corner, number>([[a, along]]),
    after = new Map<Corner, Corner>([[a, b]]),
    done = new Set<Corner>(),
    open = new Queue(),
    keys = [a]
  open.push(along, 0)
  /** The last place before `to` that is out of view and far enough from the goal. */
  const start = (from: Corner, to: Corner, left: number) => {
    const long = far(from, to)
    for (let at = long; at >= 0; at -= M)
      if (
        left + long - at >= LEAST &&
        outside(view, between(from, to, at)) > hidden
      )
        return at
    return null
  }
  const found = (from: Corner, to: Corner, left: number) => {
    const at = start(from, to, left)
    if (at === null) return null
    const way = [from]
    for (let c: Corner | undefined = to; c; c = after.get(c)) {
      way.push(c)
      if (c === b) break
    }
    return { way, along: at, long: left + far(from, to) - at }
  }
  for (let top = open.pop(); top; top = open.pop()) {
    const c = keys[top[1]]
    if (done.has(c)) continue
    done.add(c)
    const next = after.get(c)!
    for (const from of roads.open.get(c) ?? []) {
      // It does not turn round on the spot, and has to be able to come from there.
      if (from === next || from === b || done.has(from)) continue
      if (!roads.open.get(from)?.includes(c)) continue
      const way = found(from, c, real.get(c)!)
      if (way) return way
      const sum = top[0] + far(from, c) * (roads.narrow(from, c) ? SLOW : 1)
      if (sum >= (cost.get(from) ?? Infinity)) continue
      cost.set(from, sum)
      real.set(from, real.get(c)! + far(from, c))
      after.set(from, c)
      open.push(sum, keys.push(from) - 1)
    }
  }
  return null
}

/** The part of a street that is nearest to a place. */
export function street(roads: Roads, at: Spot): [Corner, Corner] | null {
  let best: [Corner, Corner] | null = null,
    least = Infinity
  for (const [a, list] of roads.open)
    for (const b of list) {
      const long = far(a, b) || 1,
        along =
          ((at.x - a.x) * (b.x - a.x) + (at.y - a.y) * (b.y - a.y)) / long,
        off = far(at, between(a, b, Math.max(0, Math.min(long, along))))
      if (off < least) [best, least] = [[a, b], off]
    }
  return best
}
