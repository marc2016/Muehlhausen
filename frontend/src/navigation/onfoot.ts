import {
  AROUND,
  dislike,
  Queue,
  roomy,
  type Spot,
  straight,
} from '../map/footway'
import { type GameMap, M } from '../map/map'

/** What a metre through a fence or a house costs: any way around it is better. */
const WALL = 60_000
/** Above 1 the search is quicker and the way perhaps a little longer. */
const HASTE = 1.6
/** After so many places the search lets the game go on. */
const REST = 400
/** The straight parts of a way are at most this many metres long. */
const PIECE = 24
/** From here both neighbouring metres are free if there is room in between. */
const DOWN = 6

export interface Found {
  way: Spot[]
  /** The way ends at a fence or a stream; one cannot get closer to the goal. */
  short: boolean
}

/**
 * Looks for the way on foot between any two places of the map. It can take a
 * second, so this is done bit by bit: it yields whenever the game may go on.
 *
 * The search begins at the goal. If that lies in a closed garden, it is soon clear,
 * and the way ends at the fence.
 */
export function* onFoot(
  village: GameMap,
  from: Spot,
  goal: Spot,
): Generator<void, Found> {
  // Whoever swims in the lake is led ashore.
  const map = village.forSwimmers,
    { W, H, left } = map,
    wide = W + 1,
    size = wide * (H + 1),
    cost = new Float32Array(size).fill(Infinity),
    // In which direction one gets there from the goal, plus one.
    next = new Uint8Array(size),
    done = new Uint8Array(size),
    prices = new Float32Array(size),
    open = new Queue(),
    spot = (key: number): Spot => ({
      x: ((key % wide) + left) * M,
      y: Math.floor(key / wide) * M + DOWN,
    }),
    cell = ({ x, y }: Spot) => [
      Math.max(1, Math.min(W - 1, Math.round(x / M) - left)),
      Math.max(1, Math.min(H - 2, Math.round((y - DOWN) / M))),
    ],
    price = (key: number) => {
      if (!prices[key]) {
        const { x, y } = spot(key)
        prices[key] = roomy(map, x, y) ? dislike(map, x, y) : WALL
      }
      return prices[key]
    },
    [a, b] = cell(from),
    [i0, j0] = cell(goal),
    end = b * wide + a,
    start = j0 * wide + i0
  cost[start] = 0
  open.push(0, start)
  for (let n = 1; !done[end]; n++) {
    if (n % REST === 0) yield
    const top = open.pop()
    if (!top) return { way: [], short: true }
    const key = top[1]
    if (done[key]) continue
    done[key] = 1
    const i = key % wide,
      j = Math.floor(key / wide)
    for (let k = 0; k < AROUND.length; k++) {
      const { dx, dy, long } = AROUND[k],
        u = i + dx,
        v = j + dy,
        to = v * wide + u
      if (u < 1 || v < 1 || u >= W || v >= H - 1 || done[to]) continue
      let each = price(to)
      // Nobody squeezes through between two corners.
      if (dx && dy)
        each = Math.max(
          each,
          price(j * wide + u) === WALL || price(v * wide + i) === WALL
            ? WALL
            : 0,
        )
      const sum = cost[key] + long * each
      if (sum >= cost[to]) continue
      cost[to] = sum
      next[to] = k + 1
      open.push(sum + Math.hypot(u - a, v - b) * HASTE, to)
    }
  }
  const way: Spot[] = [{ x: from.x, y: from.y }]
  let short = false
  for (let key = end; key !== start;) {
    const { dx, dy } = AROUND[next[key] - 1]
    key -= dy * wide + dx
    if (price(key) === WALL) {
      short = true
      break
    }
    way.push(spot(key))
  }
  if (!short) way.push(goal)
  return { way: yield* smooth(map, way), short }
}

/** Leaves out the points between which the straight way is as good. */
function* smooth(map: GameMap, way: Spot[]): Generator<void, Spot[]> {
  const out = [way[0]]
  for (let i = 0; i < way.length - 1;) {
    let to = i + 1,
      sum = 0
    for (let k = i + 1; k < way.length && k <= i + PIECE; k++) {
      sum += straight(map, way[k - 1], way[k])
      if (k > i + 1 && !(straight(map, way[i], way[k]) - sum < M / 2)) break
      to = k
    }
    out.push(way[to])
    i = to
    yield
  }
  return out
}
