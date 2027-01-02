import { type Side, sides, stopAt } from '../calls/route'
import { Queue } from '../map/footway'
import { M } from '../map/map'
import type { Corner } from '../map/passers'
import { returns, type Roads, type Spot } from '../vehicles/roads'
import type { Place } from '../vehicles/traffic'

/** To turn round is worth a detour of so many units, in a dead end and elsewhere. */
const DEAD_END = 20 * M
const TURN = 120 * M
/** A way along narrow streets counts so many times. */
const SLOW = 3
/** Nobody stops right after setting out. */
const LEAST = 4 * M

/** Which streets a vehicle takes. */
export interface Streets {
  /** Where it may go from a corner. */
  from(at: Corner): readonly Corner[]
  /** How much worse than others the street between two corners is; 1 if it is not. */
  worse(a: Corner, b: Corner): number
  /** It stops in narrow streets just as well. */
  narrow?: boolean
}

/** All streets on the map, and narrow ones where there is no other. */
export const streets = (roads: Roads): Streets => ({
  from: (at) =>
    (roads.open.get(at) ?? []).filter(
      (to) => roads.inside(at) && roads.inside(to),
    ),
  worse: (a, b) => (roads.narrow(a, b) ? SLOW : 1),
})

/** The way of somebody who is driven. */
export interface Journey {
  way: Corner[]
  /** Where the front of the vehicle is in the end, for `Halts`. */
  end: Spot & { edge: number; part: number }
}

const far = (a: Spot, b: Spot) => Math.hypot(b.x - a.x, b.y - a.y)

/** A street on the way, and the one before. */
interface Step {
  a: Corner
  b: Corner
  cost: number
  before?: Step
}

/** All streets that can be reached, the nearest first. */
function* reach(net: Streets, { a, b, along }: Place): Generator<Step> {
  const open = new Queue(),
    steps: Step[] = [],
    done = new Map<Corner, Set<Corner>>(),
    add = (step: Step) => open.push(step.cost, steps.push(step) - 1),
    price = (p: Corner, q: Corner) => far(p, q) * net.worse(p, q)
  add({ a, b, cost: price(a, b) - along })
  if (net.from(b).includes(a)) add({ a: b, b: a, cost: along + TURN })
  for (let top = open.pop(); top; top = open.pop()) {
    const step = steps[top[1]],
      seen = done.get(step.a) ?? new Set()
    if (seen.has(step.b)) continue
    done.set(step.a, seen.add(step.b))
    yield step
    const ways = net.from(step.b)
    for (const to of ways) {
      const back = to === step.a
      // It turns round only where there is no other way.
      if (back && ways.length > 1) continue
      add({
        a: step.b,
        b: to,
        cost: step.cost + price(step.b, to) + (back ? DEAD_END : 0),
        before: step,
      })
    }
  }
}

/** The corners of a way. */
function corners(last: Step): Corner[] {
  const way = [last.b]
  for (let s: Step | undefined = last; s; s = s.before) way.unshift(s.a)
  return way
}

/** The way from a place on the streets to the best place for a goal, or null. */
export function journey(
  roads: Roads,
  from: Place,
  goal: Spot,
  net = streets(roads),
): Journey | null {
  const ends = sides(roads, goal, net.narrow ? 0 : undefined).filter(
      ({ a, b }) => net.from(a).includes(b),
    ),
    found = new Map<Side, Step>()
  for (const step of reach(net, from))
    for (const side of ends) {
      if (side.a !== step.a || side.b !== step.b || found.has(side)) continue
      // On the street where it is, the goal has to be ahead.
      const turned =
        step.a === from.a ? from.along : far(step.a, step.b) - from.along
      if (!step.before && side.along < turned + LEAST) continue
      found.set(side, step)
    }
  const side = ends.find((one) => found.has(one))
  if (!side) return null
  const way = corners(found.get(side)!)
  return { way, end: stopAt(roads, side, way.length) }
}

/** The corners from which a vehicle can drive on for ever, wherever it comes from. */
function loops(net: Streets, all: Iterable<Corner>): Set<Corner> {
  const left = new Set<Corner>(all),
    into = new Map<Corner, Corner[]>(),
    ways = (c: Corner) => net.from(c).filter((to) => left.has(to)),
    // The only way on must not be the one that it came by.
    ends = (c: Corner) => {
      const [on, other] = ways(c)
      return !other && (!on || net.from(on).includes(c))
    }
  for (const c of left)
    for (const to of net.from(c)) {
      const from = into.get(to)
      if (from) from.push(c)
      else into.set(to, [c])
    }
  const gone = [...left].filter(ends)
  for (let c = gone.pop(); c; c = gone.pop())
    // Without it, those who came by here may have no way on either.
    if (left.delete(c)) gone.push(...(into.get(c) ?? []).filter(ends))
  return left
}

const known = new WeakMap<Roads, Set<Corner>>()

/**
 * A way around the village without an end and without a goal. It takes the streets that
 * it has used least, so that it gets everywhere. Tells the corner with each number.
 */
export function cruise(
  roads: Roads,
  from: Place,
  random: () => number,
  net = streets(roads),
  all?: Set<Corner>,
): ((corner: number) => Corner | undefined) | null {
  let round = all ?? known.get(roads)
  if (!round) {
    // Without narrow streets, in which two cannot pass each other.
    const wide: Streets = {
      ...net,
      from: (at) => net.from(at).filter((to) => net.worse(at, to) === 1),
    }
    known.set(roads, (round = loops(wide, roads.open.keys())))
  }
  let way: Corner[] | undefined
  for (const step of reach(net, from))
    if (round.has(step.a) && round.has(step.b)) {
      way = corners(step)
      break
    }
  if (!way) return null
  const list = way,
    used = new Map<Corner, number>()
  return (i) => {
    while (list.length <= i) {
      const [before, at] = list.slice(-2),
        ways = net
          .from(at)
          .filter(
            (to) => to !== before && round.has(to) && net.worse(at, to) === 1,
          ),
        turn = (to: Corner) =>
          ((at.x - before.x) * (to.x - at.x) +
            (at.y - before.y) * (to.y - at.y)) /
          (far(before, at) * far(at, to) || 1),
        gentle = ways.filter((to) => turn(to) > -0.3),
        all = gentle.length ? gentle : ways,
        on = all.filter((to) => !returns(list.slice(-9), to)),
        choice = on.length ? on : all,
        least = Math.min(...choice.map((to) => used.get(to) ?? 0)),
        best = choice.filter((to) => (used.get(to) ?? 0) === least),
        next = best[Math.floor(random() * best.length)]
      if (!next) return undefined
      used.set(next, least + 1)
      list.push(next)
    }
    return list[i]
  }
}
