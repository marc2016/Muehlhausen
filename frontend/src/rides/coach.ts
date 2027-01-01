import { AROUND, Queue } from '../map/footway'
import { type GameMap, M } from '../map/map'
import { type Corner, corners } from '../map/passers'
import { Roads, type Spot } from '../vehicles/roads'
import type { Place } from '../vehicles/traffic'
import type { Streets } from './way'

/** A street with so many halls so near to it belongs to the town. */
const HALLS = 2
const NEAR = 60 * M
/** Smaller halls stand on farms, in square metres. */
const LARGE = 1000
/** A coachman prefers tracks; a way along a street counts so many times. */
const STREET = 1.6
/** So far across a meadow a carriage gets to the next way, if there is one. */
const ACROSS = 60 * M
/** Half the room that it needs there, and how often that is looked at. */
const HALF = 1.75 * M
const STEP = M / 2
/** So fine is the grid on which that way is looked for. */
const GRID = M

type Blocked = (x: number, y: number) => boolean

/** Where a carriage with a coachman goes: the streets and the tracks through the fields. */
export interface Country {
  roads: Roads
  /** To a goal: rather along tracks. */
  ways: Streets
  /** Without a goal all ways are as good. */
  around: Streets
  /** From where somebody has left a carriage to the nearest way. */
  start(car: Spot, blocked: Blocked): Place | undefined
}

/** A way between two corners. */
interface Joint {
  a: Corner
  b: Corner
}

/** The place between two corners that is nearest to another one. */
function nearest({ x, y }: Spot, a: Spot, b: Spot): Spot {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    part = ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1),
    at = Math.max(0, Math.min(1, part))
  return { x: a.x + dx * at, y: a.y + dy * at }
}

/** Tells whether there is room on the straight way between two places. */
const clear = (blocked: Blocked) => (a: Spot, b: Spot) => {
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1,
    u = (b.x - a.x) / long,
    v = (b.y - a.y) / long
  // What is at the start is there already.
  for (let at = STEP; at <= long; at += STEP)
    for (let side = -HALF; side <= HALF; side += STEP)
      if (blocked(a.x + u * at - v * side, a.y + v * at + u * side))
        return false
  return true
}

/** The shortest way from a place to one of the joints, around all that stands there. */
function across(
  car: Spot,
  joints: Joint[],
  free: (a: Spot, b: Spot) => boolean,
): (Joint & { way: Spot[] }) | undefined {
  const spot = (i: number, j: number) => ({
      x: car.x + i * GRID,
      y: car.y + j * GRID,
    }),
    key = (i: number, j: number) => `${i},${j}`,
    steps: { i: number; j: number; cost: number; before?: number }[] = [
      { i: 0, j: 0, cost: 0 },
    ],
    done = new Set<string>(),
    open = new Queue()
  open.push(0, 0)
  for (let top = open.pop(); top; top = open.pop()) {
    const { i, j, cost } = steps[top[1]],
      here = spot(i, j)
    if (done.has(key(i, j))) continue
    done.add(key(i, j))
    for (const { a, b } of joints) {
      const end = nearest(here, a, b)
      if (Math.hypot(end.x - here.x, end.y - here.y) > GRID) continue
      const way = [end]
      for (let s: number | undefined = top[1]; s !== undefined;) {
        way.unshift(spot(steps[s].i, steps[s].j))
        s = steps[s].before
      }
      // Without the corners of the grid
      const short = [way[0]]
      for (let at = 0; at < way.length - 1;) {
        let to = way.length - 1
        while (to > at + 1 && !free(way[at], way[to])) to--
        short.push(way[(at = to)])
      }
      return { a, b, way: short }
    }
    for (const { dx, dy, long } of AROUND) {
      const to = spot(i + dx, j + dy)
      if (done.has(key(i + dx, j + dy))) continue
      if (Math.hypot(to.x - car.x, to.y - car.y) > ACROSS) continue
      if (!free(here, to)) continue
      const sum = cost + long
      steps.push({ i: i + dx, j: j + dy, cost: sum, before: top[1] })
      open.push(sum, steps.length - 1)
    }
  }
  return undefined
}

/** All ways outside the town, without the main road, which may only be crossed. */
export function country(map: GameMap): Country {
  const { world } = map,
    roads = new Roads(map, corners(map, world.fieldWays)),
    key = (x: number, y: number) => `${Math.round(x)},${Math.round(y)}`,
    main = new Set(
      world.mainRoads.flatMap((line) =>
        line.map(([x, y]) => key(x * M, y * M)),
      ),
    ),
    halls = world.buildings.filter(
      (b) => b.hall || (b.form === 'halle' && b.w * b.h > LARGE),
    ),
    isMain = ({ x, y }: Corner) => main.has(key(x, y)),
    large = (x: number, y: number) =>
      halls.filter((h) => {
        const dx = Math.max(h.x * M - x, 0, x - (h.x + h.w) * M),
          dy = Math.max(h.y * M - y, 0, y - (h.y + h.h) * M)
        return Math.hypot(dx, dy) < NEAR
      }).length >= HALLS,
    town = (a: Corner, b: Corner) => {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / NEAR)
      for (let i = 0; i <= n; i++)
        if (large(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n))
          return true
      return false
    },
    known = new WeakMap<Corner, Corner[]>(),
    from = (at: Corner) => {
      let list = known.get(at)
      if (!list)
        known.set(
          at,
          (list = (roads.open.get(at) ?? []).filter(
            (to) =>
              roads.inside(at) &&
              roads.inside(to) &&
              !(isMain(at) && isMain(to)) &&
              !town(at, to),
          )),
        )
      return list
    },
    start = (car: Spot, blocked: Blocked): Place | undefined => {
      const near: Joint[] = []
      for (const a of roads.open.keys())
        for (const b of from(a)) {
          const at = nearest(car, a, b)
          if (Math.hypot(at.x - car.x, at.y - car.y) < ACROSS)
            near.push({ a, b })
        }
      const found = near.length && across(car, near, clear(blocked))
      if (!found) return undefined
      const { a, b, way } = found,
        at = way.at(-1)!,
        ends = from(b).includes(a) ? [a, b] : [b],
        line: Corner[] = way.map(({ x, y }) => ({
          x,
          y,
          lively: false,
          next: [],
        }))
      line.forEach((c, i) => {
        // It may meet the way right at a corner, and goes on as from there.
        const on = ends.find((e) => Math.hypot(e.x - at.x, e.y - at.y) < M)
        known.set(c, i < line.length - 1 ? [line[i + 1]] : on ? from(on) : ends)
      })
      const rough = way
        .slice(1)
        .reduce((n, q, i) => n + Math.hypot(q.x - way[i].x, q.y - way[i].y), 0)
      return { a: line[0], b: line[1], along: 0, rough }
    }
  return {
    start,
    roads,
    ways: {
      from,
      worse: (a, b) => (roads.narrow(a, b) ? 1 : STREET),
      narrow: true,
    },
    around: { from, worse: () => 1, narrow: true },
  }
}
