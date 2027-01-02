import type { Line, Spot, Stop } from './lines'

/** The size of the drawing, in its own units. */
export const WIDE = 300
/** Room at the sides, and above and below for the names. */
const SIDE = 20
const TOP = 30
/** Bends that are smaller than this are straightened. */
const PLAIN = 9
/** So far apart lines on the same way are drawn. */
const GAP = 6

const far = (a: Spot, b: Spot) => Math.hypot(b.x - a.x, b.y - a.y)

/** How far a point is from the straight way between two others. */
function beside(p: Spot, a: Spot, b: Spot): number {
  const long = far(a, b),
    along = long
      ? ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / long ** 2
      : 0,
    t = Math.max(0, Math.min(1, along))
  return far(p, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
}

/** The same way with as few corners as possible, never further away than `most`. */
export function plain(way: Spot[], most: number): Spot[] {
  if (way.length < 3) return way
  const a = way[0],
    b = way[way.length - 1]
  let worst = 0,
    off = most
  for (let i = 1; i < way.length - 1; i++) {
    const d = beside(way[i], a, b)
    if (d > off) [worst, off] = [i, d]
  }
  if (!worst) return [a, b]
  return [
    ...plain(way.slice(0, worst + 1), most).slice(0, -1),
    ...plain(way.slice(worst), most),
  ]
}

/** Does a closed way turn to the right, as the hands of a clock? */
const clockwise = (way: Spot[]) =>
  way.reduce((sum, p, i) => {
    const q = way[(i + 1) % way.length]
    return sum + p.x * q.y - q.x * p.y
  }, 0) > 0

/** Moves a closed way to its right-hand side. */
export function shifted(way: Spot[], by: number): Spot[] {
  const n = way.length
  if (!by || n < 3) return way
  return way.map((p, i) => {
    const a = way[(i + n - 1) % n],
      b = way[(i + 1) % n],
      one = far(a, p) || 1,
      two = far(p, b) || 1,
      // The directions to the right of both parts.
      x = -(p.y - a.y) / one - (b.y - p.y) / two,
      y = (p.x - a.x) / one + (b.x - p.x) / two,
      square = x * x + y * y
    // At a sharp corner it does not run far out.
    const more = (2 * by) / Math.max(square, 1)
    return { x: p.x + x * more, y: p.y + y * more }
  })
}

/** The point at a part of a way. */
export function partOf(way: Spot[], part: number): Spot {
  let left = way.slice(1).reduce((sum, p, i) => sum + far(way[i], p), 0) * part
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1],
      b = way[i],
      long = far(a, b)
    if (left <= long && long)
      return {
        x: a.x + ((b.x - a.x) * left) / long,
        y: a.y + ((b.y - a.y) * left) / long,
      }
    left -= long
  }
  return way[way.length - 1]
}

export interface Plan {
  high: number
  /** Each name once, in the order in which the lines come there. */
  stops: Stop[]
  /** The way of each line from stop to stop. */
  ways: Spot[][][]
}

/** Lays the lines out as a simple drawing. North stays above. */
export function planOf(lines: Line[]): Plan {
  // Both sides of a street, or of the tracks, are one stop here.
  const all = lines.flatMap(({ stops }) => stops),
    names = [...new Set(all.map(({ name }) => name))],
    middle = (spots: Spot[], name: string): Stop => ({
      name,
      x: spots.reduce((sum, p) => sum + p.x, 0) / spots.length,
      y: spots.reduce((sum, p) => sum + p.y, 0) / spots.length,
    }),
    spots = [...all, ...lines.flatMap(({ legs }) => legs.flat())],
    edge = (pick: (...n: number[]) => number, axis: 'x' | 'y') =>
      spots.reduce((to, p) => pick(to, p[axis]), spots[0]?.[axis] ?? 0),
    left = edge(Math.min, 'x'),
    top = edge(Math.min, 'y'),
    scale = (WIDE - 2 * SIDE) / (edge(Math.max, 'x') - left || 1),
    at = <T extends Spot>(p: T): T => ({
      ...p,
      x: SIDE + (p.x - left) * scale,
      y: TOP + (p.y - top) * scale,
    }),
    stops = names.map((name) =>
      at(
        middle(
          all.filter((one) => one.name === name),
          name,
        ),
      ),
    ),
    find = (name: string) => stops.find((one) => one.name === name)!,
    straight = lines.map((line) =>
      line.legs.map((leg, i) =>
        plain(
          [
            find(line.stops[i].name),
            ...leg.slice(1, -1).map(at),
            find(line.stops[(i + 1) % line.stops.length].name),
          ],
          PLAIN,
        ),
      ),
    ),
    // Lines that go round the same way lie beside each other, the others on the other side.
    turns = straight.map((legs) => clockwise(legs.flat())),
    beside = turns.map((right, i) => {
      const before = turns
        .slice(0, i)
        .filter((one, k) => one === right && !lines[k].returns).length
      return right ? before : -1 - before
    }),
    // One that comes back on its own way lies outside of them all.
    place = beside.map((n, i) =>
      lines[i].returns
        ? Math.min(0, ...beside.filter((_, k) => !lines[k].returns)) - 1
        : n,
    ),
    centre = lines.length ? (Math.max(...place) + Math.min(...place)) / 2 : 0
  return {
    high: 2 * TOP + (edge(Math.max, 'y') - top) * scale,
    stops,
    ways: straight.map((legs, i) => {
      // The end of each leg is the start of the next one.
      const way = legs.flatMap((leg) => leg.slice(0, -1)),
        by = (place[i] - centre) * GAP * (turns[i] ? 1 : -1),
        // Where no other line stops, it runs through the middle of the stop.
        alone = stops.filter(({ name }) =>
          lines.every(
            (one, k) => k === i || one.stops.every((s) => s.name !== name),
          ),
        ),
        moved = lines[i].returns
          ? way.map((p) => ({
              x: p.x,
              y: alone.some((s) => s.x === p.x && s.y === p.y)
                ? p.y
                : p.y + (centre - place[i]) * GAP,
            }))
          : shifted(way, by)
      let from = 0
      return legs.map((leg) => {
        const to = from + leg.length - 1,
          out = [...moved.slice(from, to), moved[to % moved.length]]
        from = to
        return out
      })
    }),
  }
}
