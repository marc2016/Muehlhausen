import { Queue, search, sides, type Spot } from './footway'
import { type GameMap, M } from './map'
import type { Corner } from './passers'
import type { Activity } from './routine'
import { type Scout, type Steps, whole } from './scout'

/** Somewhere at a street, `along` units from one corner towards the next. */
export interface Place {
  from: Corner
  to: Corner
  along: number
  /** The door there, if it is a house, and the way from it to the side of the street. */
  door?: Spot
  path?: Spot[]
  /** Instead of a door there is a platform. */
  platform?: boolean
}

/** Where somebody goes, and for how many seconds. */
export interface Stop {
  place: Place
  stay: number
}

/** What somebody has left the house for; the last stop is mostly their home. */
export interface Outing {
  why: Activity
  stops: Stop[]
  /** What they say about it on the way there, and on the way home. */
  words?: [out: string[] | null, back: string[] | null]
  /** They are on the way home from the start. */
  back?: boolean
  /** The last stop is where they work, not their home. */
  away?: boolean
  /** They take the train, or have come with it. */
  rail?: boolean
}

/** So far from its street a house may be. */
const REACH = 40 * M

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y)

/** Some houses are far from the street; the way is looked for only once. */
const SEARCH = 14000
/** To look for the places at both sides of a street costs as much as so many steps. */
const SIDES = 80

/** The point in the middle of the street. */
const spotOf = ({ from, to, along }: Place): Spot => {
  const part = along / (far(from, to) || 1)
  return {
    x: from.x + (to.x - from.x) * part,
    y: from.y + (to.y - from.y) * part,
  }
}

/** Knows the way along the streets from everywhere to everywhere. */
export class Ways {
  private readonly net: readonly Corner[]
  private readonly numbers: Map<Corner, number>
  private readonly known = new Map<Spot, Place | null>()

  constructor(net: readonly Corner[]) {
    this.net = net
    this.numbers = new Map(net.map((c, i) => [c, i]))
  }

  /** The nearest place of each street that is not too far away, the closest first. */
  private streets(at: Spot, reach: number): { place: Place; off: number }[] {
    const list: { place: Place; off: number }[] = []
    for (const from of this.net)
      // Every street is in the net in both directions.
      for (const to of from.next) {
        if (this.numbers.get(from)! > this.numbers.get(to)!) continue
        const long = far(from, to) || 1,
          u = (to.x - from.x) / long,
          v = (to.y - from.y) / long,
          along = Math.max(
            0,
            Math.min(long, (at.x - from.x) * u + (at.y - from.y) * v),
          ),
          off = Math.hypot(from.x + u * along - at.x, from.y + v * along - at.y)
        if (off < reach) list.push({ place: { from, to, along }, off })
      }
    return list.sort((a, b) => a.off - b.off)
  }

  /** The place at the street nearest to a point, if one is close. */
  near(at: Spot): Place | null {
    return this.streets(at, REACH)[0]?.place ?? null
  }

  /** Has the way from this door been looked for? */
  knows(door: Spot) {
    return this.known.has(door)
  }

  /**
   * The place at the street that is reached first on foot from a door. The nearest
   * one may be behind the house. Null if there is no way to any.
   */
  door(map: GameMap, door: Spot): Place | null {
    const known = this.known.get(door)
    return known === undefined ? whole(this.leave(map, door)) : known
  }

  /** Has the place found bit by bit; later `door` knows it. */
  ask(map: GameMap, door: Spot, scout: Scout) {
    scout.look(this.leave(map, door), () => {})
  }

  private *leave(map: GameMap, door: Spot): Steps<Place | null> {
    const list: { place: Place; spot: Spot }[] = []
    for (const { place } of this.streets(door, 2 * REACH)) {
      const { from, to } = place,
        long = far(from, to) || 1,
        u = (to.x - from.x) / long,
        v = (to.y - from.y) / long
      for (const spot of sides(map, spotOf(place), u, v))
        list.push({ place, spot })
      yield SIDES
    }
    const path = yield* search(
        map,
        door,
        list.map(({ spot }) => spot),
        SEARCH,
      ),
      end = path?.at(-1)
    let place: Place | null = null
    if (path && end) {
      const best = list.reduce((a, b) =>
        far(b.spot, end) < far(a.spot, end) ? b : a,
      )
      place = { ...best.place, door, path }
    }
    this.known.set(door, place)
    return place
  }

  /**
   * The shortest way from one place to another: how it begins, the corners after
   * that, and how far to go behind the last but one. Null if the streets do not meet.
   */
  way(
    start: Place,
    goal: Place,
  ): { place: Place; route: Corner[]; last: number } | null {
    const long = far(goal.from, goal.to),
      turned = ({ from, to, along }: Place): Place => ({
        from: to,
        to: from,
        along: Math.max(0, far(from, to) - along),
      })
    for (const place of [start, turned(start)])
      if (place.from === goal.from && place.to === goal.to) {
        if (goal.along >= place.along)
          return { place, route: [], last: goal.along }
      } else if (place.from === goal.to && place.to === goal.from) {
        if (long - goal.along >= place.along)
          return { place, route: [], last: long - goal.along }
      }
    const { net, numbers } = this,
      open = new Queue(),
      cost = new Map<number, number>(),
      before = new Map<number, number>(),
      done = new Set<number>(),
      first = numbers.get(start.from)!,
      second = numbers.get(start.to)!,
      ends = new Map([
        [numbers.get(goal.from)!, goal.along],
        [numbers.get(goal.to)!, long - goal.along],
      ]),
      reach = (n: number, sum: number, from?: number) => {
        if (sum >= (cost.get(n) ?? Infinity)) return
        cost.set(n, sum)
        if (from !== undefined) before.set(n, from)
        open.push(sum + (ends.get(n) ?? 0), n)
      }
    reach(first, start.along)
    reach(second, far(start.from, start.to) - start.along)
    let best = Infinity,
      end = -1
    for (;;) {
      const next = open.pop()
      if (!next || next[0] >= best) break
      const n = next[1]
      if (done.has(n)) continue
      done.add(n)
      const rest = ends.get(n)
      if (rest !== undefined && cost.get(n)! + rest < best)
        [best, end] = [cost.get(n)! + rest, n]
      for (const to of net[n].next)
        reach(numbers.get(to)!, cost.get(n)! + far(net[n], to), n)
    }
    if (end < 0) return null
    const route: Corner[] = []
    for (let n: number | undefined = end; n !== undefined; n = before.get(n))
      route.unshift(net[n])
    const place = route[0] === start.to ? start : turned(start),
      last = net[end] === goal.from ? goal.along : long - goal.along
    // The first corner is where the place at the beginning leads to.
    route.shift()
    route.push(net[end] === goal.from ? goal.to : goal.from)
    return { place, route, last }
  }
}
