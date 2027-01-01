import { type Catch, FISH, POND_FISH } from '../gear/catches'
import { wintry, hash } from './art'
import type { Dot } from './insects'
import type { View } from './life'
import { GameMap, M } from './map'

// Fish in the ponds and streams. Most of the time they are faint shapes below the
// surface, painted as a few rows of points like the insects.

interface Point {
  x: number
  y: number
}

/** How long each kind is in units, its back and its sides, and whether it jumps. */
const BODIES: Partial<
  Record<Catch, { long: number; back: number; side: number; jumps?: true }>
> = {
  minnow: { long: 5, back: 0x5a6a3c, side: 0xa8b070 },
  stickleback: { long: 5, back: 0x4e6468, side: 0xb4c0c0 },
  gudgeon: { long: 6, back: 0x6a5c44, side: 0xb8a884 },
  bullhead: { long: 6, back: 0x4a3c2c, side: 0x8a7050 },
  trout: { long: 10, back: 0x6a5230, side: 0xc89a58, jumps: true },
  rudd: { long: 8, back: 0x6e7a3e, side: 0xd8b860, jumps: true },
  perch: { long: 9, back: 0x4a5c30, side: 0x9aa858 },
  tench: { long: 12, back: 0x3c4a28, side: 0x7c8444 },
  carp: { long: 16, back: 0x6a4c26, side: 0xc08a44, jumps: true },
  pike: { long: 19, back: 0x47592f, side: 0x93a45c },
}
/** What a fish looks like deep down, whatever its kind. */
const SHADE = 0x0e2c40

/** Every square of this many metres may hold a few fish. */
const CELL = 5
const POND = 0.42
const LAKE = 0.06
const STREAM = 0.5
/** Fish live in the squares up to this many around the view. */
const MARGIN = 2
/** From so many units away a fish comes to the float. */
export const LURED = 9 * M
/** Seconds of a jump, and until a ring on the water has gone. */
const JUMP = 0.7
const RING = 1.6

/** Is the water deep and open enough for a fish? */
export const swims = (map: GameMap, x: number, y: number) =>
  map.water(x, y) < -4 &&
  !map.ice(x, y) &&
  // Not where the northern bank hides the water.
  map.water(x, y - 8) < -1 &&
  map.edge(1, x, y) > 6 &&
  map.edge(2, x, y) > 5 &&
  map.walk(x, y) > 6

/** Is this a pond? A stream is not wider than four metres to each side. */
export function still(map: GameMap, x: number, y: number) {
  const lines = map.world.streams.map((s) => s[1]),
    near = map.near(lines, x, y, 0, 0, 32)
  return !near.length || Math.abs(GameMap.flow(near, x, y)[0]) >= 32
}

const pick = <T>(list: T[], random: () => number) =>
  list[Math.floor(random() * list.length)]

/** One of the kinds that live here. */
const kindAt = (map: GameMap, { x, y }: Point, random: () => number) =>
  pick(still(map, x, y) ? POND_FISH : FISH, random)

export class Fish {
  x: number
  y: number
  readonly what: Catch
  /** How well it is seen: 0 not at all, 1 as ever. */
  seen = 1
  /** 0 is deep down, 1 at the surface. */
  up = 0
  /** Seconds that are left of a jump. */
  jump = 0
  /** Where its head points. */
  heading: number
  private goal: Point
  private rest = 0
  private speed = 0
  private next: number
  private rising = 0
  private hurry = 0
  private readonly beat: number
  private time = 0
  private readonly map: GameMap
  private readonly random: () => number

  constructor(map: GameMap, random: () => number, at: Point, what: Catch) {
    this.map = map
    this.random = random
    this.x = at.x
    this.y = at.y
    this.what = what
    this.goal = { ...at }
    this.heading = random() * Math.PI * 2
    this.next = 2 + random() * 16
    this.beat = random() * 9
  }

  get body() {
    return BODIES[this.what]!
  }

  /** Returns whether it breaks the surface in this moment. */
  update(seconds: number, float: Point | null, biting: boolean): boolean {
    const cold = wintry(this.map.season) ? 0.6 : 1
    this.time += seconds
    this.seen = Math.min(1, this.seen + seconds * 0.8)
    this.hurry -= seconds
    if (float) return this.come(seconds, float, biting)

    let broke = false
    if (this.jump > 0) {
      this.jump = Math.max(0, this.jump - seconds)
      if (!this.jump) broke = true
    }
    this.next -= seconds * cold
    if (this.next <= 0) {
      this.next = 9 + this.random() * 22
      this.rising = 3
      if (this.body.jumps && cold === 1 && this.random() < 0.2) {
        this.jump = JUMP
        this.rising = 0
        broke = true
      }
    }
    if (this.rising > 0) {
      const before = this.up
      this.rising -= seconds
      this.up = Math.min(1, this.up + seconds * 1.2)
      if (before < 1 && this.up === 1) broke = true
    } else this.up = Math.max(0, this.up - seconds * 0.7)

    const far = Math.hypot(this.goal.x - this.x, this.goal.y - this.y)
    if (far < 3) {
      this.rest -= seconds
      if (this.rest <= 0) {
        this.wander(this.hurry > 0)
        this.rest = this.random() * 4
      }
    }
    const pace = this.hurry > 0 ? 46 : far < 3 ? 0 : 9 * cold
    this.swim(pace, seconds)
    return broke
  }

  /** Swims to the float, noses about it, and pulls it down. */
  private come(seconds: number, float: Point, biting: boolean) {
    const a = this.time * 0.7 + this.beat,
      circle = biting ? 0 : 7 + Math.sin(this.time * 1.3) * 4,
      nose = this.body.long / 2,
      spot = {
        x: float.x + Math.cos(a) * circle,
        y: float.y + Math.sin(a) * circle * 0.7,
      }
    this.goal = swims(this.map, spot.x, spot.y) ? spot : float
    const dx = this.goal.x - this.x,
      dy = this.goal.y - this.y,
      far = Math.hypot(dx, dy)
    this.up += ((biting ? 1 : 0.35) - this.up) * Math.min(1, seconds * 4)
    if (biting) {
      // It holds the hook in its mouth, wherever it was just now.
      const part = Math.min(1, seconds * 9)
      this.turn(Math.atan2(float.y - this.y, float.x - this.x), seconds * 9)
      this.x += (float.x - Math.cos(this.heading) * nose - this.x) * part
      this.y += (float.y - Math.sin(this.heading) * nose - this.y) * part
      this.speed = 40
    } else this.swim(Math.min(30, 4 + far * 1.4), seconds)
    return false
  }

  /** Frightened, it hurries away from here. */
  flee() {
    this.hurry = 1.6
    this.rest = 0
    this.rising = 0
    this.wander(true)
  }

  private turn(to: number, most: number) {
    const by = Math.atan2(
      Math.sin(to - this.heading),
      Math.cos(to - this.heading),
    )
    this.heading += Math.max(-most, Math.min(most, by))
  }

  private swim(pace: number, seconds: number) {
    const { map, goal } = this
    this.speed += (pace - this.speed) * Math.min(1, seconds * 3)
    if (pace)
      this.turn(
        Math.atan2(goal.y - this.y, goal.x - this.x),
        seconds * (pace > 12 ? 6 : 2.2),
      )
    const x = this.x + Math.cos(this.heading) * this.speed * seconds,
      y = this.y + Math.sin(this.heading) * this.speed * seconds
    if (swims(map, x, y)) {
      this.x = x
      this.y = y
    } else {
      // The bank: it turns on the spot and looks for another way.
      this.speed = 0
      if (this.random() < seconds * 3) this.wander(false)
    }
  }

  /** Looks for a place to swim to with nothing but water in between. */
  private wander(far: boolean) {
    for (let i = 0; i < 8; i++) {
      const a = this.random() * Math.PI * 2,
        way = (far ? 40 : 12) + this.random() * 40,
        u = Math.cos(a),
        v = Math.sin(a)
      let free = 0
      while (
        free < way &&
        swims(this.map, this.x + u * (free + 5), this.y + v * (free + 5))
      )
        free += 5
      if (free < 8) continue
      this.goal = { x: this.x + u * free, y: this.y + v * free }
      return
    }
  }

  /** Paints it as rows of points, each only once, since they are see-through. */
  draw(dot: Dot) {
    const { long, back, side } = this.body,
      air = this.jump > 0 ? Math.sin((1 - this.jump / JUMP) * Math.PI) : 0,
      lift = air * long * 0.9
    if (air) {
      // The jump: a bright arc above its shadow.
      this.rows(1, dot, SHADE, 0.2, 0)
      this.rows(1, dot, side, 1, lift)
      this.rows(0.5, dot, back, 1, lift + 0.5)
      return
    }
    const { up, seen } = this
    // Its shadow falls a little beside it, so that it stands out on any water.
    this.rows(1, dot, SHADE, 0.45 * seen, -1.5 - up)
    this.rows(1, dot, side, (0.32 + up * 0.4) * seen, 0)
    if (up > 0.05) this.rows(0.5, dot, back, up * 0.75 * seen, 0)
  }

  private rows(
    part: number,
    dot: Dot,
    colour: number,
    alpha: number,
    lift: number,
  ) {
    const { long } = this.body,
      u = Math.cos(this.heading),
      v = Math.sin(this.heading),
      rows = new Map<number, [number, number]>(),
      wag = Math.sin(this.time * (3 + this.speed * 0.35) + this.beat)
    for (let i = 0; i <= long * 2; i++) {
      const t = i / (long * 2),
        // From the nose over the shoulders to the thin end of the tail, and its fin
        thick =
          t < 0.8
            ? 0.12 * long * Math.sin(Math.PI * (0.14 + t * 0.98)) + 0.3
            : (0.2 + (t - 0.8) * 3.2) * long * 0.12 + 0.2,
        half = Math.max(0.25, thick * part),
        off = wag * t * t * long * 0.13,
        x = this.x + u * (0.5 - t) * long - v * off,
        y = this.y + v * (0.5 - t) * long * 0.9 + u * off - lift,
        from = Math.round((x - half) * 2),
        to = Math.round((x + half) * 2)
      for (
        let row = Math.round((y - half) * 2);
        row < Math.round((y + half) * 2);
        row++
      ) {
        const kept = rows.get(row)
        if (!kept) rows.set(row, [from, to])
        else {
          kept[0] = Math.min(kept[0], from)
          kept[1] = Math.max(kept[1], to)
        }
      }
    }
    for (const [row, [from, to]] of rows)
      if (to > from) dot(from / 2, row / 2, (to - from) / 2, 0.5, colour, alpha)
  }
}

/** All fish near the view, and the rings that they leave on the water. */
export class Shoals {
  private readonly map: GameMap
  private readonly random: () => number
  private readonly cells = new Map<string, Fish[]>()
  private window = ''
  /** The fish that is after the hook, and where that is. */
  private hooked: { fish: Fish; at: Point } | null = null
  private rings: (Point & { time: number; size: number })[] = []

  constructor(map: GameMap, random: () => number = Math.random) {
    this.map = map
    this.random = random
  }

  get fish(): Fish[] {
    return [...this.cells.values()].flat()
  }

  update(seconds: number, view: View, biting = false) {
    this.gather(view)
    const { hooked } = this
    for (const fish of this.fish) {
      const mine = hooked?.fish === fish
      if (
        fish.update(seconds, mine ? hooked.at : null, mine && biting) &&
        this.rings.length < 40
      )
        this.rings.push({ x: fish.x, y: fish.y, time: 0, size: fish.body.long })
    }
    for (const ring of this.rings) ring.time += seconds
    this.rings = this.rings.filter(({ time }) => time < RING)
  }

  /** Calls a fish to the float. `near` says whether one was swimming there. */
  lure(at: Point): { what: Catch; near: boolean } {
    this.release()
    let best: Fish | undefined,
      least = LURED
    for (const fish of this.fish) {
      const far = Math.hypot(fish.x - at.x, fish.y - at.y)
      if (far < least) [best, least] = [fish, far]
    }
    const near = !!best
    if (!best) {
      // One comes up from below.
      const what = kindAt(this.map, at, this.random)
      best = new Fish(this.map, this.random, at, what)
      for (let i = 0; i < 12; i++) {
        const a = this.random() * Math.PI * 2,
          x = at.x + Math.cos(a) * 26,
          y = at.y + Math.sin(a) * 26
        if (!swims(this.map, x, y)) continue
        best.x = x
        best.y = y
        break
      }
      best.seen = 0
      const key = this.key(best)
      this.cells.set(key, [...(this.cells.get(key) ?? []), best])
    }
    this.hooked = { fish: best, at: { ...at } }
    return { what: best.what, near }
  }

  /** The line is out of the water, or the fish was faster. */
  release(caught = false) {
    const { hooked } = this
    this.hooked = null
    if (!hooked) return
    if (!caught) return hooked.fish.flee()
    for (const [key, list] of this.cells)
      this.cells.set(
        key,
        list.filter((fish) => fish !== hooked.fish),
      )
    this.rings.push({
      ...hooked.at,
      time: 0,
      size: hooked.fish.body.long * 1.5,
    })
  }

  draw(dot: Dot, { x: left, y: top, w, h }: View) {
    for (const fish of this.fish)
      if (
        fish.x > left - 16 &&
        fish.x < left + w + 16 &&
        fish.y > top - 16 &&
        fish.y < top + h + 24
      )
        fish.draw(dot)
    for (const { x, y, time, size } of this.rings)
      for (const late of [0, 0.35]) {
        const age = (time - late) / (RING - 0.35)
        if (age <= 0 || age >= 1) continue
        const r = 2 + age * (4 + size * 0.7),
          n = Math.ceil(r * 5)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2,
            px = x + Math.cos(a) * r,
            py = y + Math.sin(a) * r * 0.5
          if (this.map.water(px, py) < -2)
            dot(px, py, 1, 0.5, 0xe6f7fc, 0.7 * (1 - age))
        }
      }
  }

  private key({ x, y }: Point) {
    return `${Math.floor(x / M / CELL)},${Math.floor(y / M / CELL)}`
  }

  /** Lets fish live in the squares near the view and forgets those far away. */
  private gather(view: View) {
    const size = CELL * M,
      left = Math.floor(view.x / size) - MARGIN,
      top = Math.floor(view.y / size) - MARGIN,
      right = Math.floor((view.x + view.w) / size) + MARGIN,
      bottom = Math.floor((view.y + view.h) / size) + MARGIN,
      window = `${left},${top},${right},${bottom}`
    if (window === this.window) return
    this.window = window
    for (const key of this.cells.keys()) {
      const [u, v] = key.split(',').map(Number)
      if (
        (u < left - 1 || u > right + 1 || v < top - 1 || v > bottom + 1) &&
        !this.cells.get(key)!.includes(this.hooked?.fish as Fish)
      )
        this.cells.delete(key)
    }
    for (let v = top; v <= bottom; v++)
      for (let u = left; u <= right; u++)
        if (!this.cells.has(`${u},${v}`)) this.settle(u, v)
  }

  /** The fish of one square: always the same place and kind, one to three of them. */
  private settle(u: number, v: number) {
    const { map } = this,
      size = CELL * M,
      list: Fish[] = []
    this.cells.set(`${u},${v}`, list)
    // In a narrow stream the first place is often on land.
    for (let i = 0; i < 5; i++) {
      const at = {
        x: (u + hash(u, v, 301 + i)) * size,
        y: (v + hash(u, v, 311 + i)) * size,
      }
      if (!swims(map, at.x, at.y)) continue
      // Far out on a lake there are fewer; nobody could tell them apart there.
      const share = map.deep(at.x, at.y)
        ? LAKE
        : still(map, at.x, at.y)
          ? POND
          : STREAM
      if (hash(u, v, 321) > share) return
      const what = kindAt(map, at, () => hash(u, v, 322)),
        // Only small ones swim together.
        many = BODIES[what]!.long < 9 ? 1 + Math.floor(hash(u, v, 323) * 3) : 1
      for (let n = 0; n < many; n++) {
        const x = at.x + (hash(u, v, 330 + n) - 0.5) * 16,
          y = at.y + (hash(u, v, 340 + n) - 0.5) * 12
        list.push(
          new Fish(map, this.random, swims(map, x, y) ? { x, y } : at, what),
        )
      }
      return
    }
  }
}
