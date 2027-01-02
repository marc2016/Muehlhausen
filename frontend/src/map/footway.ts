import { type GameMap, M } from './map'
import { fits, type Obstacles } from './player'
import { type Steps, whole } from './scout'

/** A point of the map in units. */
export interface Spot {
  x: number
  y: number
}

/** Ways are looked for on a grid of half metres. */
const GRID = M / 2
/** So many places are looked at before a way is given up. */
const TRIES = 4000
/** How far from the centre line a way beside a street may be. */
const REACH = 9 * M
/** Above 1 the search is quicker and the way perhaps a little longer. */
const HASTE = 2
/** What a metre costs that is as good as a pavement, and one to be avoided. */
const GOOD = 1
const VERGE = 3
const GRASS = 5
const ROAD = 8
const ZEBRA = 2
/** Only for those who swim; the way around the lake is nearly always better. */
const WATER = 12

/** How little people like to walk here; a pavement costs 1 per metre. */
export function dislike(map: GameMap, x: number, y: number): number {
  if (map.swimmable(x, y)) return WATER
  const road = map.edge(1, x, y)
  if (road < 0) {
    for (const [a, b, u, v, wide] of map.world.zebras) {
      const dx = x / M - a,
        dy = y / M - b
      if (
        Math.abs(dx * u + dy * v) < 2 &&
        Math.abs(dy * u - dx * v) < wide / 2 + 1
      )
        return ZEBRA
    }
    // Without a pavement people walk at the side, but not in the middle.
    return road > -10 ? VERGE + 1 : ROAD
  }
  // Pavements, paths of slabs and dirt roads; not with one foot on the street.
  if (map.walk(x, y) < -2) return road > 5 ? GOOD : VERGE
  if (map.edge(2, x, y) < 0) return GOOD
  // Next to a street there is room to walk; further away gardens begin.
  return road < 10 ? VERGE : GRASS
}

/**
 * Where to walk beside a point of the centre line, which leads in the direction
 * (u, v): the best place on the right and the one on the left, if there is room.
 */
export function sides(
  map: GameMap,
  { x, y }: Spot,
  u: number,
  v: number,
): Spot[] {
  const found: Spot[] = []
  for (const hand of [1, -1]) {
    let least = ROAD,
      best: Spot[] = []
    for (let far = 0; far < REACH; far += 2) {
      const at = { x: x - v * far * hand, y: y + u * far * hand },
        cost = dislike(map, at.x, at.y)
      if (cost > least || !fits(map, at.x, at.y)) continue
      if (cost < least) best = []
      least = cost
      best.push(at)
    }
    // In the middle of the pavement.
    if (best.length) found.push(best[best.length >> 1])
  }
  return found
}

/** Is there room, also for someone who is not exactly on the way? */
export function roomy(map: Obstacles, x: number, y: number) {
  // Closer to each other than a square metre is wide, so that none is missed.
  for (const dy of [-5.5, 1.5])
    for (const dx of [-6.5, 0, 6.5])
      if (map.blocked(x + dx, y + dy)) return false
  return true
}

/** So many places are looked at on the straight way between two others. */
const stepsOf = (a: Spot, b: Spot) =>
  Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3))

/** What the straight way between two places costs, or infinity if it is blocked. */
export function straight(map: GameMap, a: Spot, b: Spot) {
  const long = Math.hypot(b.x - a.x, b.y - a.y),
    n = stepsOf(a, b)
  let sum = 0
  for (let i = 1; i <= n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n,
      y = a.y + ((b.y - a.y) * i) / n
    if (!roomy(map, x, y)) return Infinity
    sum += dislike(map, x, y)
  }
  return (sum / n) * long
}

export const AROUND = [-1, 0, 1].flatMap((dx) =>
  [-1, 0, 1].flatMap((dy) =>
    dx || dy ? [{ dx, dy, long: Math.hypot(dx, dy) }] : [],
  ),
)

/** The places still to look at, the cheapest first. */
export class Queue {
  private readonly items: [number, number][] = []

  push(cost: number, key: number) {
    const { items } = this
    let i = items.length
    while (i) {
      const up = (i - 1) >> 1
      if (items[up][0] <= cost) break
      items[i] = items[up]
      i = up
    }
    items[i] = [cost, key]
  }
  pop() {
    const { items } = this,
      top = items[0],
      last = items.pop()
    if (!last || !items.length) return top
    let i = 0
    for (;;) {
      let next = i * 2 + 1
      if (next >= items.length) break
      if (next + 1 < items.length && items[next + 1][0] < items[next][0]) next++
      if (items[next][0] >= last[0]) break
      items[i] = items[next]
      i = next
    }
    items[i] = last
    return top
  }
}

/**
 * The way on foot to whichever of the goals is easiest to reach. It keeps to the
 * pavement and crosses streets where they are narrow or have a zebra crossing.
 * Null if there is none nearby.
 */
export const footway = (
  map: GameMap,
  from: Spot,
  goals: Spot[],
  tries = TRIES,
): Spot[] | null => whole(search(map, from, goals, tries))

/** The same bit by bit. Each place where it is looked whether there is room costs 1. */
export function* search(
  map: GameMap,
  from: Spot,
  goals: Spot[],
  tries = TRIES,
): Steps<Spot[] | null> {
  const wide = Math.ceil((map.W * M) / GRID) + 1,
    first = Math.floor((map.left * M) / GRID),
    cell = (p: Spot) => [
      Math.round(p.x / GRID) - first,
      Math.round(p.y / GRID),
    ],
    spot = (key: number): Spot => ({
      x: ((key % wide) + first) * GRID,
      y: Math.floor(key / wide) * GRID,
    }),
    ends = goals.map(cell),
    left = (i: number, j: number) => {
      let least = Infinity
      for (const [a, b] of ends)
        least = Math.min(least, Math.hypot(a - i, b - j))
      return least
    },
    open = new Queue(),
    cost = new Map<number, number>(),
    before = new Map<number, number>(),
    done = new Set<number>(),
    // The price of a place, or infinity if there is no room.
    prices = new Map<number, number>(),
    price = (key: number) => {
      let p = prices.get(key)
      if (p === undefined) {
        const { x, y } = spot(key)
        p = roomy(map, x, y) ? dislike(map, x, y) : Infinity
        prices.set(key, p)
      }
      return p
    },
    [i0, j0] = cell(from)
  let asked = 0
  /** What has been spent since the last time. */
  const spent = () => {
    const more = prices.size - asked
    asked = prices.size
    // Also where all is known, it takes a little.
    return more + 0.1
  }
  if (!goals.length) return null
  // Between two fences the nearest point of the grid may have no room.
  for (let b = j0 - 2; b <= j0 + 2; b++)
    for (let a = i0 - 2; a <= i0 + 2; a++) {
      const key = b * wide + a,
        far = Math.hypot(a + first - from.x / GRID, b - from.y / GRID)
      if (a < 1 || b < 1 || a >= wide - 1 || price(key) === Infinity) continue
      cost.set(key, far * VERGE)
      open.push(far * VERGE + left(a, b) * HASTE, key)
    }
  for (let n = 0; n < tries; n++) {
    yield spent()
    const next = open.pop()
    if (!next) return null
    const key = next[1]
    if (done.has(key)) continue
    done.add(key)
    const i = key % wide,
      j = Math.floor(key / wide)
    if (left(i, j) < 1.5) {
      const way = [spot(key)]
      for (let k = before.get(key); k !== undefined; k = before.get(k))
        way.unshift(spot(k))
      return yield* smooth(map, [from, ...way])
    }
    for (const { dx, dy, long } of AROUND) {
      const a = i + dx,
        b = j + dy,
        to = b * wide + a
      if (a < 1 || b < 1 || a >= wide - 1 || done.has(to)) continue
      // Nobody squeezes through between two corners.
      if (dx && dy && price(j * wide + a) + price(b * wide + i) === Infinity)
        continue
      const sum = cost.get(key)! + long * price(to)
      if (sum >= (cost.get(to) ?? Infinity)) continue
      cost.set(to, sum)
      before.set(to, key)
      open.push(sum + left(a, b) * HASTE, to)
    }
  }
  return null
}

/** Leaves out the points between which the straight way is as good. */
function* smooth(map: GameMap, way: Spot[]): Steps<Spot[]> {
  const out: Spot[] = []
  for (let i = 0; i < way.length - 1;) {
    let to = i + 1,
      sum = 0
    for (let k = i + 1; k < way.length; k++) {
      yield stepsOf(way[k - 1], way[k]) + stepsOf(way[i], way[k])
      sum += straight(map, way[k - 1], way[k])
      if (k > i + 1 && !(straight(map, way[i], way[k]) - sum < 0.01)) break
      to = k
    }
    out.push(way[to])
    i = to
  }
  return out
}
