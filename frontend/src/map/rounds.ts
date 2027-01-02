import { UNNA } from './villages'
import { open as unclosed } from './closures'
import { type GameMap, M, type Point } from './map'
import { allowed, wrongWay } from './oneways'

/** So many units lie between two points of a round. */
export const GAP = 4
/** How far from the middle of the street a vehicle drives, at the least and the most. */
const LANE = [8, 16] as const
/** Streets that end this far outside the map are cut off there, in units. */
const OUTSIDE = 160
/** Streets with a gap up to this long are joined if it is paved, in metres. */
const JOIN = 45
/** They turn round so far before a closed place, in metres. */
const TURNS = 9
/** The slowest speed in a bend, compared with that on a straight street. */
const SLOWEST = 0.28

type Pair = [number, number]

/** A street between two of its points, in one direction. */
interface Way {
  from: number
  to: number
  /** The same street in the other direction. */
  back: number
  angle: number
}

/** When something else is on the way: from and to in seconds, within `period`. */
export interface Closing {
  x: number
  y: number
  busy: Pair[]
  period: number
}

/** The turn from one direction to another, from -PI to PI; right is positive. */
const turn = (from: number, to: number) => {
  const d = (to - from) % (2 * Math.PI)
  return d > Math.PI ? d - 2 * Math.PI : d <= -Math.PI ? d + 2 * Math.PI : d
}

/** A part of the map, in metres, and the names of streets there that are left out. */
export interface District {
  left: number
  top: number
  right: number
  bottom: number
  without: readonly string[]
}

/** The connected paved streets as points and the ways between them. */
function network(map: GameMap, district?: District) {
  const points: Pair[] = [],
    ids = new Map<string, number>(),
    ways: Way[] = [],
    known = new Set<string>()
  const id = ([x, y]: Point) => {
    const key = `${x.toFixed(1)},${y.toFixed(1)}`
    let i = ids.get(key)
    if (i === undefined) ids.set(key, (i = points.push([x * M, y * M]) - 1))
    return i
  }
  const paved = (x: number, y: number) =>
    (!district &&
      (x < Math.max(map.left, UNNA) * M ||
        y < 0 ||
        x > map.right * M ||
        y > map.H * M)) ||
    map.edge(1, x, y) < -8
  const solid = ([ax, ay]: Pair, [bx, by]: Pair) => {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 16) + 1
    for (let k = 1; k < n; k++)
      if (!paved(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n))
        return false
    return true
  }
  const add = (a: number, b: number) => {
    const key = `${Math.min(a, b)},${Math.max(a, b)}`
    if (a === b || known.has(key)) return
    known.add(key)
    const angle = Math.atan2(
        points[b][1] - points[a][1],
        points[b][0] - points[a][0],
      ),
      n = ways.length
    ways.push({ from: a, to: b, back: n + 1, angle })
    ways.push({ from: b, to: a, back: n, angle: angle + Math.PI })
  }
  const w = map.right * M,
    // The town of Unna is too far away for the vehicles of the villages.
    left = Math.max(map.left, UNNA) * M,
    h = map.H * M,
    out = ([x, y]: Pair) => Math.max(left - x, -y, x - w, y - h) - OUTSIDE
  for (const [name, lines] of Object.entries(map.world.streets)) {
    if (district?.without.includes(name)) continue
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const at = (p: Point): Pair => [p[0] * M, p[1] * M],
          part = unclosed(map.world.closures, line[i - 1], line[i], TURNS)
        if (!part) continue
        let a = at(part[0]),
          b = at(part[1])
        if (
          district &&
          ![a, b].every(([x, y]) => inside(district, x / M, y / M))
        )
          continue
        if (!district && out(a) > 0 && out(b) > 0) continue
        // Cut off what is far outside.
        const cut = (far: Pair, near: Pair): Pair => {
          for (let t = 0; t < 1; t += 0.02) {
            const p: Pair = [
              far[0] + (near[0] - far[0]) * t,
              far[1] + (near[1] - far[1]) * t,
            ]
            if (out(p) <= 0) return p
          }
          return near
        }
        if (!district && out(a) > 0) a = cut(a, b)
        if (!district && out(b) > 0) b = cut(b, a)
        if (!solid(a, b)) continue
        add(id([a[0] / M, a[1] / M]), id([b[0] / M, b[1] / M]))
      }
  }
  // Which points are connected
  const group = points.map((_, i) => i),
    top = (i: number): number =>
      group[i] === i ? i : (group[i] = top(group[i]))
  for (const { from, to } of ways) group[top(from)] = top(to)
  const joins = ([ax, ay]: Pair, [bx, by]: Pair) => {
    const part = unclosed(
      map.world.closures,
      [ax / M, ay / M],
      [bx / M, by / M],
      0,
    )
    return !!part && part[1][0] === bx / M && part[0][0] === ax / M
  }
  const near: [number, number, number][] = []
  for (let a = 0; a < points.length; a++)
    for (let b = 0; b < a; b++) {
      if (top(a) === top(b)) continue
      const far = Math.hypot(
        points[a][0] - points[b][0],
        points[a][1] - points[b][1],
      )
      if (far < JOIN * M && joins(points[a], points[b])) near.push([far, a, b])
    }
  for (const [, a, b] of near.sort((p, q) => p[0] - q[0])) {
    if (top(a) === top(b) || !solid(points[a], points[b])) continue
    add(a, b)
    group[top(a)] = top(b)
  }
  // Only the largest part can be driven through.
  const size = new Map<number, number>()
  for (const { from, to } of ways) {
    const long = Math.hypot(
      points[from][0] - points[to][0],
      points[from][1] - points[to][1],
    )
    size.set(top(from), (size.get(top(from)) ?? 0) + long)
  }
  const [main] = [...size].reduce((a, b) => (b[1] > a[1] ? b : a), [-1, 0])
  return { points, ways, used: ways.map(({ from }) => top(from) === main) }
}

const inside = (d: District, x: number, y: number) =>
  x > d.left && x < d.right && y > d.top && y < d.bottom

/** One closed way that takes every street once in each direction. */
function circuit({ ways, used }: ReturnType<typeof network>): number[] {
  const into = new Map<number, number[]>()
  ways.forEach((w, i) => {
    if (!used[i]) return
    const list = into.get(w.to)
    if (list) list.push(i)
    else into.set(w.to, [i])
  })
  // From each way on to the next one around the junction, sharpest right first.
  const next = new Map<number, number>()
  for (const list of into.values())
    for (const i of list) {
      let best = ways[i].back,
        most = -Infinity
      for (const j of list) {
        const on = ways[j].back
        if (on === ways[i].back) continue
        const right = turn(ways[i].angle, ways[on].angle)
        if (right > most) {
          most = right
          best = on
        }
      }
      next.set(i, best)
    }
  const round = new Map<number, number>()
  const mark = () => {
    round.clear()
    let n = 0
    for (const first of next.keys()) {
      if (round.has(first)) continue
      for (let i = first; !round.has(i); i = next.get(i)!) round.set(i, n)
      n++
    }
    return n
  }
  // Two rounds that meet become one when they swap their ways out. Without
  // turning around if possible, else it has to be.
  let left = mark()
  for (const strict of [true, false])
    for (let again = true; again && left > 1;) {
      again = false
      for (const list of into.values())
        for (const i of list)
          for (const j of list) {
            if (round.get(i) === round.get(j)) continue
            const a = next.get(i)!,
              b = next.get(j)!
            if (strict && (b === ways[i].back || a === ways[j].back)) continue
            next.set(i, b)
            next.set(j, a)
            left = mark()
            again = true
          }
    }
  // Begin where a street leaves the map or ends, away from the others.
  const start =
      [...next.keys()].find((i) => into.get(ways[i].from)!.length === 1) ??
      next.keys().next().value!,
    out = [start]
  for (let i = next.get(start)!; i !== start; i = next.get(i)!) out.push(i)
  return out
}

/** The same round, but not against one-way streets. */
function lawful(
  map: GameMap,
  { points, ways }: ReturnType<typeof network>,
  list: number[],
): number[] {
  const corners = points.map(([x, y]) => ({ x, y, next: [] as number[] }))
  if (!ways.some((w) => wrongWay(map, corners[w.from], corners[w.to])))
    return list
  const number = new Map<string, number>()
  ways.forEach((w, i) => {
    corners[w.from].next.push(w.to)
    number.set(`${w.from},${w.to}`, i)
  })
  const id = new Map(corners.map((c, i) => [c, i])),
    way = allowed(
      map,
      [ways[list[0]].from, ...list.map((i) => ways[i].to)].map(
        (i) => corners[i],
      ),
      (c) => c.next.map((i) => corners[i]),
    )
  return way
    .slice(1)
    .map((c, i) => number.get(`${id.get(way[i])},${id.get(c)}`)!)
}

/** Where a vehicle is at a moment of its round. */
export interface Spot {
  x: number
  y: number
  angle: number
  /** Units per second. */
  speed: number
}

/** The way through all streets, and when a vehicle is where on it. */
export class Round {
  /** The points of the way, `GAP` apart, and the time in seconds at each. */
  readonly x: Float32Array
  readonly y: Float32Array
  readonly time: Float32Array
  /** The direction at each point. */
  readonly angle: Float32Array

  /** How long the whole way takes, in seconds. */
  readonly period: number

  /** `lasts` says how long the whole way takes, from its length in units. */
  constructor(
    map: GameMap,
    lasts: (length: number) => number,
    closings: Closing[] = [],
    district?: District,
  ) {
    const net = network(map, district)
    if (!net.used.includes(true)) {
      this.period = lasts(0)
      this.x = this.y = this.time = this.angle = new Float32Array(0)
      return
    }
    const line = smooth(even(lane(map, net, lawful(map, net, circuit(net)))))
    this.x = Float32Array.from(line, (p) => p[0])
    this.y = Float32Array.from(line, (p) => p[1])
    const n = line.length,
      at = (i: number) => line[(i + n) % n]
    this.period = lasts(n * GAP)
    this.angle = Float32Array.from(line, (_, i) =>
      Math.atan2(at(i + 3)[1] - at(i - 3)[1], at(i + 3)[0] - at(i - 3)[0]),
    )
    this.time = this.timetable(closings)
  }

  get length() {
    return this.x.length
  }

  /** The index of the last point that a vehicle has reached at this time. */
  index(time: number) {
    let low = 0,
      high = this.length - 1
    while (low < high) {
      const middle = (low + high + 1) >> 1
      if (this.time[middle] <= time) low = middle
      else high = middle - 1
    }
    return low
  }

  /** `time` is from 0 up to the period. */
  at(time: number): Spot {
    const i = this.index(time),
      j = (i + 1) % this.length,
      long = (j ? this.time[j] : this.period) - this.time[i],
      part = Math.min(1, (time - this.time[i]) / long),
      // Waiting is one long step: only its last part is driven.
      drive = Math.min(long, 0.3),
      t = long > 1 ? Math.max(0, 1 - ((1 - part) * long) / drive) : part
    return {
      x: this.x[i] + (this.x[j] - this.x[i]) * t,
      y: this.y[i] + (this.y[j] - this.y[i]) * t,
      angle: this.angle[i] + turn(this.angle[i], this.angle[j]) * t,
      speed: long > 1 && t === 0 ? 0 : GAP / Math.min(long, drive),
    }
  }

  private timetable(closings: Closing[]) {
    const n = this.length,
      bend = new Float32Array(n)
    for (let i = 0; i < n; i++)
      bend[i] =
        1 /
        Math.max(
          SLOWEST,
          1 -
            0.75 *
              Math.abs(
                turn(this.angle[(i - 4 + n) % n], this.angle[(i + 4) % n]),
              ),
        )
    // Braking and speeding up take a while.
    let slow = bend
    for (let pass = 0; pass < 3; pass++)
      slow = slow.map((_, i) => {
        let sum = 0
        for (let k = -5; k <= 5; k++) sum += slow[(i + k + n) % n]
        return sum / 11
      })
    const whole = slow.reduce((a, b) => a + b, 0),
      // What is left over is for waiting.
      step = (this.period * 0.97) / whole,
      time = new Float32Array(n)
    const inside = (i: number) =>
      closings.find(
        ({ x, y }) => Math.hypot(this.x[i] - x, this.y[i] - y) < CLEAR,
      )
    let now = 0,
      before: Closing | undefined
    for (let i = 0; i < n; i++) {
      const closing = inside(i)
      if (closing && !before) {
        let long = 0
        for (let k = i; k < n && inside(k); k++) long += slow[k] * step
        for (
          let tries = 0;
          tries < closing.period && !open(closing, now, long);
          tries++
        )
          now++
        // The wait is before this point.
      }
      before = closing
      time[i] = now
      now += slow[i] * step
    }
    return time
  }
}

/** A vehicle is wholly off a crossing this far from its middle. */
export const CLEAR = 90

/** Is there nothing on the way for so many seconds? */
export function open({ busy, period }: Closing, from: number, long: number) {
  return busy.every(([a, b]) => {
    const wait = (((from - a) % period) + period) % period
    // Either still in there, or it begins before the end.
    return wait > b - a && period - wait > long
  })
}

/** The right-hand lane along these ways; on a one-way street also the other one. */
function lane(
  map: GameMap,
  { points, ways }: ReturnType<typeof network>,
  list: number[],
): Pair[] {
  const out: Pair[] = [],
    spot = (i: number) => ({ x: points[i][0], y: points[i][1] }),
    driven = new Set<number>()
  list.forEach((i, n) => {
    const way = ways[i],
      // The second time they take the left half of a one-way street.
      left =
        driven.has(i) && wrongWay(map, spot(way.to), spot(way.from)) ? -1 : 1,
      before = ways[list[(n - 1 + list.length) % list.length]],
      after = ways[list[(n + 1) % list.length]],
      [ax, ay] = points[way.from],
      [bx, by] = points[way.to],
      long = Math.hypot(bx - ax, by - ay),
      u = (bx - ax) / long,
      v = (by - ay) / long,
      side = (x: number, y: number) => {
        const half = -map.edge(1, x, y) / 2
        return left * Math.max(LANE[0], Math.min(LANE[1], half))
      },
      // The inside of a bend to the right is cut short.
      short = (bend: number) =>
        bend > 0.2 && bend < 3
          ? Math.min(long * 0.45, LANE[1] * Math.tan(Math.min(bend, 2.4) / 2))
          : 0,
      from = short(turn(before.angle, way.angle)),
      to = long - short(turn(way.angle, after.angle)),
      steps = Math.max(1, Math.round((to - from) / GAP))
    driven.add(i)
    for (let k = 0; k <= steps; k++) {
      const t = from + ((to - from) * k) / steps,
        x = ax + u * t,
        y = ay + v * t,
        far = side(x, y)
      out.push([x - v * far, y + u * far])
    }
    if (after === ways[way.back]) {
      // Around the end of the street
      const far = side(bx, by)
      for (let k = 1; k < 8; k++) {
        const a = way.angle + Math.PI / 2 - (Math.PI * k) / 8
        out.push([bx + Math.cos(a) * far, by + Math.sin(a) * far])
      }
    }
  })
  return out
}

/** The same closed line with points at equal distances. */
function even(line: Pair[]): Pair[] {
  let whole = 0
  const next = (i: number) => line[(i + 1) % line.length],
    long = line.map(([x, y], i) => {
      const d = Math.hypot(next(i)[0] - x, next(i)[1] - y)
      whole += d
      return d
    }),
    n = Math.round(whole / GAP),
    out: Pair[] = []
  let i = 0,
    begin = 0
  for (let k = 0; k < n; k++) {
    const at = (whole * k) / n
    while (i < line.length - 1 && begin + long[i] <= at) begin += long[i++]
    const t = long[i] ? (at - begin) / long[i] : 0
    out.push([
      line[i][0] + (next(i)[0] - line[i][0]) * t,
      line[i][1] + (next(i)[1] - line[i][1]) * t,
    ])
  }
  return out
}

function smooth(line: Pair[]): Pair[] {
  const n = line.length
  for (let pass = 0; pass < 2; pass++)
    line = line.map((_, i) => {
      let x = 0,
        y = 0
      for (let k = -2; k <= 2; k++) {
        const p = line[(i + k + n) % n]
        x += p[0]
        y += p[1]
      }
      return [x / 5, y / 5]
    })
  return line
}
