import { Queue, type Spot } from '../map/footway'
import { type GameMap, M } from '../map/map'
import { wrongWay } from '../map/oneways'
import type { Corner } from '../map/passers'
import { forDrivers } from '../map/tunnel'
import { type Roads, ways } from '../vehicles/roads'

/** To turn round is worth a detour of so many units. */
const TURN = 60 * M
/** A unit from the street to the goal is as bad as so many units by car. */
const WALK = 4
/** How much worse than a street a narrow path is, and one with something in the way. */
const NARROW = 3
const SHUT = 20
/** The same against a one-way street. */
const AGAINST = 30
/** So far the edge of a street has to be from its centre line, in units. */
const ROOM = 1.5 * M

/** A place on the centre line between two corners. */
interface On extends Spot {
  a: Corner
  b: Corner
  /** How far it is from the place that was asked for. */
  far: number
}

const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y)

/** The nearest place on each part of the streets inside the map. */
function* near(roads: Roads, net: readonly Corner[], at: Spot): Generator<On> {
  for (const a of net) {
    if (!roads.inside(a)) continue
    for (const b of ways(a)) {
      if (!roads.inside(b)) continue
      const u = b.x - a.x,
        v = b.y - a.y,
        t = Math.max(
          0,
          Math.min(
            1,
            ((at.x - a.x) * u + (at.y - a.y) * v) / (u * u + v * v || 1),
          ),
        ),
        x = a.x + u * t,
        y = a.y + v * t
      yield { a, b, x, y, far: distance(at, { x, y }) }
    }
  }
}

const known = new WeakMap<Corner, Map<Corner, number>>()
/** What a unit from one corner to the next costs a car. */
function price(map: GameMap, a: Corner, b: Corner) {
  let costs = known.get(a)
  if (!costs) known.set(a, (costs = new Map()))
  let cost = costs.get(b)
  if (cost) return cost
  const long = distance(a, b),
    n = Math.ceil(long / M) || 1
  let narrow = 0
  cost = 1
  for (let i = 0; i < n; i++) {
    const x = a.x + ((b.x - a.x) * (i + 0.5)) / n,
      y = a.y + ((b.y - a.y) * (i + 0.5)) / n
    if (map.blocked(x, y)) cost = SHUT
    if (Math.min(map.edge(1, x, y), map.edge(2, x, y)) > -ROOM) narrow++
  }
  if (narrow > n / 4) cost = Math.max(cost, NARROW)
  if (wrongWay(map, a, b)) cost = AGAINST
  costs.set(b, cost)
  return cost
}

/**
 * The way by car along the right-hand lane to the place on the streets that is best
 * for the goal, or null if there are no streets. (u, v) is where the car heads.
 */
export function byCar(
  map: GameMap,
  roads: Roads,
  net: readonly Corner[],
  from: Spot,
  goal: Spot,
  { u, v }: { u: number; v: number },
): Spot[] | null {
  map = forDrivers(map)
  let start: On | undefined
  for (const on of near(roads, net, from))
    if (!start || on.far < start.far) start = on
  if (!start) return null
  const cost = new Map<Corner, number>(),
    before = new Map<Corner, Corner>(),
    open = new Queue(),
    keys: Corner[] = [],
    reach = (c: Corner, sum: number, by?: Corner) => {
      if (sum >= (cost.get(c) ?? Infinity)) return
      cost.set(c, sum)
      if (by) before.set(c, by)
      else before.delete(c)
      open.push(sum, keys.push(c) - 1)
    },
    /** What it costs to set off from the start towards a corner. */
    off = (to: Spot) =>
      (to.x - start.x) * u + (to.y - start.y) * v < 0 ? TURN : 0
  for (const c of [start.a, start.b])
    reach(
      c,
      distance(start, c) * price(map, c === start.a ? start.b : start.a, c) +
        off(c),
    )
  const done = new Set<Corner>()
  for (let top = open.pop(); top; top = open.pop()) {
    const c = keys[top[1]]
    if (done.has(c)) continue
    done.add(c)
    for (const to of ways(c))
      if (roads.inside(to))
        reach(to, cost.get(c)! + distance(c, to) * price(map, c, to), c)
  }
  let best = Infinity,
    end: On | undefined
  for (const on of near(roads, net, goal)) {
    // The same part of the street the other way round comes up as well.
    const same = on.a === start.a && on.b === start.b,
      sum =
        on.far * WALK +
        (same
          ? distance(start, on) * price(map, on.a, on.b) + off(on)
          : (cost.get(on.a) ?? Infinity) +
            distance(on.a, on) * price(map, on.a, on.b))
    if (sum < best) {
      best = sum
      end = on
    }
  }
  if (!end) return null
  const corners: Corner[] = []
  if (end.a !== start.a || end.b !== start.b)
    for (let c: Corner | undefined = end.a; c; c = before.get(c))
      corners.unshift(c)
  return inLane(roads, [start, ...corners, end], start, end)
}

/** Moves the way from the centre line into the right-hand lane. */
function inLane(roads: Roads, line: Spot[], start: On, end: On): Spot[] {
  const points = line.filter((p, i) => !i || distance(p, line[i - 1]) > 1),
    corner = (p: Spot, other: On, next: Spot) =>
      p !== other ? (p as Corner) : next === other.a ? other.b : other.a,
    side = (p: Spot, q: Spot) => {
      const long = distance(p, q) || 1,
        a = p === start ? corner(p, start, q) : (p as Corner),
        b = q === end ? corner(q, end, p) : (q as Corner)
      return {
        x: -(q.y - p.y) / long,
        y: (q.x - p.x) / long,
        lane: roads.lane(a, b),
      }
    }
  return points.map((p, i) => {
    const sides = [
        i > 0 && side(points[i - 1], p),
        i < points.length - 1 && side(p, points[i + 1]),
      ].filter((s) => !!s),
      n = sides.length || 1,
      x = sides.reduce((sum, s) => sum + s.x, 0) / n,
      y = sides.reduce((sum, s) => sum + s.y, 0) / n,
      lane = sides.reduce((sum, s) => sum + s.lane, 0) / n,
      // In a bend the lanes meet further in or out than on a straight street.
      by = lane / Math.max(0.5, x * x + y * y)
    return { x: p.x + x * by, y: p.y + y * by }
  })
}
