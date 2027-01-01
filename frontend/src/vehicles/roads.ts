import { type GameMap, M } from '../map/map'
import type { Corner } from '../map/passers'

/** Cars need so much street on both sides of the centre line, in units. */
const HALF = 2.5 * M
/** The centre line is looked at after so many units. */
const STEP = M / 2
/** How far from the centre line cars drive, at the least and at the most. */
const LANES = [9, 18]
/** Half the width of a track that a single car can use, and of that car. */
const TRACK = 1.2 * M
const BESIDE = 1.4 * M

export interface Spot {
  x: number
  y: number
}

/** The part of the net of streets where cars can drive round without an end. */
export class Roads {
  /** Where to go from each corner. */
  readonly next = new Map<Corner, Corner[]>()
  /**
   * The same with the dead ends, narrow streets and tracks, for whoever does not have
   * to come back.
   */
  readonly open = new Map<Corner, readonly Corner[]>()
  private readonly map: GameMap
  private readonly lanes = new Map<Corner, Map<Corner, number>>()
  private readonly tracks = new Map<Corner, Map<Corner, boolean>>()

  constructor(map: GameMap, net: Corner[]) {
    this.map = map
    for (const c of net)
      this.next.set(
        c,
        c.next.filter((to) => this.wide(c, to)),
      )
    for (const c of net)
      this.open.set(
        c,
        c.next.filter(
          (to) => this.next.get(c)!.includes(to) || this.narrow(c, to),
        ),
      )
    // Nobody turns round in a dead end; at the rim of the map cars drive away.
    const ends = net.filter((c) => this.end(c))
    for (let c = ends.pop(); c; c = ends.pop()) {
      const [only] = this.next.get(c)!
      this.next.set(c, [])
      if (!only) continue
      this.next.set(
        only,
        this.next.get(only)!.filter((to) => to !== c),
      )
      if (this.end(only)) ends.push(only)
    }
  }

  inside({ x, y }: Spot, border = 0) {
    const { map } = this
    return (
      x > map.left * M + border &&
      y > border &&
      x < map.right * M - border &&
      y < map.H * M - border
    )
  }

  /** How far to the right of the centre line cars drive from a to b. */
  lane(a: Corner, b: Corner) {
    return this.lanes.get(a)?.get(b) ?? LANES[0]
  }

  private end(c: Corner) {
    return this.inside(c) && this.next.get(c)!.length < 2
  }

  /** Is it only for whoever has to go there? */
  narrow(a: Corner, b: Corner) {
    let known = this.tracks.get(a)
    if (!known) this.tracks.set(a, (known = new Map()))
    let is = known.get(b)
    if (is === undefined)
      known.set(b, (is = !this.wide(a, b) && this.passable(a, b)))
    return is
  }

  /** Can a single car drive there, in the middle? */
  private passable(a: Corner, b: Corner) {
    const { map } = this,
      long = Math.hypot(b.x - a.x, b.y - a.y),
      u = (b.x - a.x) / long,
      v = (b.y - a.y) / long
    let inside = false
    for (let at = STEP / 2; at < long; at += STEP) {
      const x = a.x + u * at,
        y = a.y + v * at
      if (!this.inside({ x, y }, M)) continue
      inside = true
      if (Math.min(map.edge(1, x, y), map.edge(2, x, y)) > -TRACK) return false
      for (const side of [-BESIDE, 0, BESIDE])
        if (map.blocked(x - v * side, y + u * side)) return false
    }
    if (!inside) return false
    if (!this.lanes.has(a)) this.lanes.set(a, new Map())
    if (!this.lanes.get(a)!.has(b)) this.lanes.get(a)!.set(b, 0)
    return true
  }

  private wide(a: Corner, b: Corner) {
    const long = Math.hypot(b.x - a.x, b.y - a.y),
      halves: number[] = []
    for (let at = STEP / 2; at < long; at += STEP) {
      const x = a.x + ((b.x - a.x) * at) / long,
        y = a.y + ((b.y - a.y) * at) / long
      if (this.inside({ x, y }, M)) halves.push(-this.map.edge(1, x, y))
    }
    // Beyond the map there is nothing to drive on.
    if (!halves.length) return false
    halves.sort((p, q) => p - q)
    // One narrow place, such as on a crossing of the railway, does no harm.
    const half = halves[Math.floor(halves.length * 0.15)]
    if (half < HALF || halves[0] < 0) return false
    const lane = Math.max(LANES[0], Math.min(LANES[1], half * 0.45))
    if (!this.lanes.has(a)) this.lanes.set(a, new Map())
    this.lanes.get(a)!.set(b, lane)
    return true
  }
}

/** The way of a car: the right-hand lane along corners, always known ahead. */
export class Way {
  /** The corners that come next; the car is between the first two. */
  private readonly nodes: Corner[]
  private readonly points: Spot[] = []
  private readonly roads: Roads
  private readonly random: () => number
  /** How far the car has come from the first point. */
  private at: number
  /** A way that is known from the beginning, as that of a bus; it may have an end. */
  private readonly fixed?: (corner: number) => Corner | undefined
  /** So many corners are behind the car. */
  passed = 0

  constructor(
    roads: Roads,
    from: Corner,
    to: Corner,
    along: number,
    random: () => number,
    fixed?: (corner: number) => Corner | undefined,
  ) {
    this.roads = roads
    this.random = random
    this.fixed = fixed
    this.nodes = [from, to]
    this.at = along
  }

  /** How far the car is from the last corner, in units. */
  get along() {
    return this.at
  }

  /** The corners between which the car is. */
  get street(): [Corner, Corner] {
    return [this.nodes[0], this.nodes[1]]
  }

  go(by: number) {
    this.at += by
    for (;;) {
      const [a, b] = [this.point(0), this.point(1)]
      if (!a || !b) return
      const long = Math.hypot(b.x - a.x, b.y - a.y)
      if (this.at < long || this.nodes.length < 3) return
      this.at -= long
      this.nodes.shift()
      this.points.shift()
      this.passed++
    }
  }

  /** The place so far ahead, and the direction there; null after the end. */
  ahead(far: number): (Spot & { u: number; v: number }) | null {
    let left = this.at + far
    for (let i = 0; ; i++) {
      const a = this.point(i),
        b = this.point(i + 1)
      if (!a || !b) return null
      const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
      if (left > long) {
        left -= long
        continue
      }
      const u = (b.x - a.x) / long,
        v = (b.y - a.y) / long
      return { x: a.x + u * left, y: a.y + v * left, u, v }
    }
  }

  /**
   * How far it still is to a place on a way that is known from the beginning: past
   * the corner number `edge` by this part of the street there.
   */
  toward(edge: number, part: number) {
    let left = -this.at
    for (let i = 0; i <= edge - this.passed; i++) {
      const a = this.point(i),
        b = this.point(i + 1)
      if (!a || !b) return left
      const long = Math.hypot(b.x - a.x, b.y - a.y)
      left += i < edge - this.passed ? long : long * part
    }
    return left
  }

  /** The corner number `i`, moved into the lane. */
  private point(i: number): Spot | null {
    const { nodes, points } = this
    if (points[i]) return points[i]
    while (nodes.length < i + 2) {
      const next = this.choose()
      if (!next) break
      nodes.push(next)
    }
    const at = nodes[i],
      before = nodes[i - 1],
      after = nodes[i + 1]
    if (!at) return null
    const sides = [
      before && this.side(before, at),
      after && this.side(at, after),
    ].filter((s) => !!s)
    let x = 0,
      y = 0,
      lane = 0
    for (const s of sides) {
      x += s.x / sides.length
      y += s.y / sides.length
      lane += s.lane / sides.length
    }
    // In a bend the lanes meet further in or out than on a straight street.
    const by = lane / Math.max(0.5, x * x + y * y)
    return (points[i] = { x: at.x + x * by, y: at.y + y * by })
  }

  private side(a: Corner, b: Corner) {
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
    return {
      x: -(b.y - a.y) / long,
      y: (b.x - a.x) / long,
      lane: this.roads.lane(a, b),
    }
  }

  private choose(): Corner | undefined {
    const known = this.fixed?.(this.passed + this.nodes.length)
    if (known) return known
    const [before, at] = this.nodes.slice(-2),
      ways = this.roads.next.get(at)!.filter((c) => c !== before),
      from = this.side(before, at),
      gentle = ways.filter((c) => {
        const to = this.side(at, c)
        return from.x * to.x + from.y * to.y > -0.2
      }),
      list = gentle.length ? gentle : ways
    return list[Math.floor(this.random() * list.length)]
  }
}
