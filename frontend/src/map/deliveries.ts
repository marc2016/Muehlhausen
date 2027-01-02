import { doorsOf } from './houses'
import { type GameMap, M } from './map'
import type { Corner } from './passers'
import { fits } from './player'

/** So many units are between two points of a lane. */
export const GRID = 6
/** Over so many points to both sides a corner is rounded off. */
const ROUND = 4
/** Houses further from the street than this get nothing. */
const REACH = 28 * M
/** Seconds to get in or out, and at the door. */
const DOOR = 0.7
const HAND = 2.6
/** A parcel lies at the door for so many seconds. */
const LEFT = 180

/** A closed way with points at equal distances. */
export class Ring {
  readonly points: readonly { x: number; y: number }[]
  readonly long: number

  constructor(points: { x: number; y: number }[]) {
    this.points = points
    this.long = points.length * GRID
  }

  /** The place and the direction so far along the lane, which is a closed ring. */
  at(far: number) {
    const { points } = this,
      n = points.length,
      i = Math.floor(far / GRID),
      part = far / GRID - i,
      p = (k: number) => points[(((i + k) % n) + n) % n],
      [a, b, c, d] = [p(-1), p(0), p(1), p(2)]
    return {
      x: b.x + (c.x - b.x) * part,
      y: b.y + (c.y - b.y) * part,
      angle: Math.atan2(
        (c.y - a.y) * (1 - part) + (d.y - b.y) * part,
        (c.x - a.x) * (1 - part) + (d.x - b.x) * part,
      ),
    }
  }
}

/** Where somebody who delivers drives, on the right-hand side of the street. */
export class Lane extends Ring {
  /** `half` is half the width of the vehicle, `out` how far from the middle it goes. */
  constructor(map: GameMap, corners: Corner[], half: number, out: number) {
    const raw: { x: number; y: number }[] = [],
      points: { x: number; y: number }[] = []
    let left = 0
    for (let i = 1; i < corners.length; i++) {
      const a = corners[i - 1],
        b = corners[i],
        long = Math.hypot(b.x - a.x, b.y - a.y),
        u = (b.x - a.x) / long,
        v = (b.y - a.y) / long
      for (; left < long; left += GRID) {
        const x = a.x + u * left,
          y = a.y + v * left
        const best = Math.max(0, Math.min(out, -map.edge(1, x, y) - half - 2)),
          free = (side: number) =>
            [-half - 2, 0, half + 2].every(
              (k) => !map.blocked(x - v * (side + k), y + u * (side + k)),
            )
        let side = best
        // Between hedges there may only be room further to the left.
        while (!free(side) && side > -out) side -= 2
        if (side <= -out) side = 0
        raw.push({ x: x - v * side, y: y + u * side })
      }
      left -= long
    }
    const n = raw.length
    for (let i = 0; i < n; i++) {
      let x = 0,
        y = 0
      for (let k = -ROUND; k <= ROUND; k++) {
        const p = raw[(i + k + n) % n]
        x += p.x
        y += p.y
      }
      const all = 2 * ROUND + 1
      points.push({ x: x / all, y: y / all })
    }
    super(points)
  }
}

export interface Stop {
  /** Where on the lane the vehicle stops. */
  far: number
  /** The way of the courier, from beside the vehicle to the door. */
  from: { x: number; y: number }
  to: { x: number; y: number }
  /** The number of the house in the world, if `to` is its door. */
  house?: number
}

/** The houses that can be reached from a lane without a detour, in its order. */
export function stopsOn(map: GameMap, lane: Lane): Stop[] {
  const out: Stop[] = [],
    xs = lane.points.map(({ x }) => x),
    ys = lane.points.map(({ y }) => y),
    // `Math.min(...xs)` would put thousands of numbers on the stack.
    least = (all: number[]) => all.reduce((a, b) => Math.min(a, b), Infinity),
    most = (all: number[]) => all.reduce((a, b) => Math.max(a, b), -Infinity),
    west = least(xs) - REACH,
    east = most(xs) + REACH,
    north = least(ys) - REACH,
    south = most(ys) + REACH
  for (const [house, b] of map.world.buildings.entries()) {
    // Behind these is the street; one would walk through the garden.
    if (b.form !== 'haus' || b.back) continue
    const [door] = doorsOf(b)
    if (door === undefined) continue
    const to = { x: b.x * M + door, y: (b.y + b.h) * M + 5 }
    // Most houses are in another part of the map.
    if (to.x < west || to.x > east || to.y < north || to.y > south) continue
    let best = -1,
      least = REACH
    // Every fourth point is near enough, about three metres apart.
    for (let i = 0; i < lane.points.length; i += 4) {
      const dx = lane.points[i].x - to.x,
        dy = lane.points[i].y - to.y
      if (Math.abs(dx) >= least || Math.abs(dy) >= least) continue
      const far = Math.hypot(dx, dy)
      if (far >= least) continue
      least = far
      best = i
    }
    if (best < 0 || least < 24) continue
    const { x, y } = lane.points[best],
      u = (to.x - x) / least,
      v = (to.y - y) / least,
      from = { x: x + u * 16, y: y + v * 16 }
    let free = true
    for (let far = 16; free && far <= least; far += 4)
      free = fits(map, x + u * far, y + v * far)
    if (free && fits(map, to.x, to.y))
      out.push({ far: best * GRID, from, to, house })
  }
  return out.sort((a, b) => a.far - b.far)
}

/** Leaves so much way between two stops. */
export function spaced(stops: Stop[], gap: number): Stop[] {
  let last = -Infinity
  return stops.filter(({ far }) => {
    if (far - last < gap) return false
    last = far
    return true
  })
}

/** What the vehicle and the courier do at one moment. */
export interface Doing {
  /** How far along the lane the vehicle is. */
  far: number
  /** The stop that comes next, or where it stands, and how far away the last one is. */
  stop: Stop
  since: number
  /** On foot: where, with something in the hands or not. */
  walk: {
    x: number
    y: number
    full: boolean
    /** Right in front of the door. */
    door: boolean
    /** So many seconds ago the courier came to the door; negative before. */
    stays: number
  } | null
}

interface Leg {
  stop: Stop
  /** Where the drive begins, and when. */
  far: number
  since: number
  /** When the vehicle stands, when the courier is at the door and when all is done. */
  stands: number
  hands: number
  ends: number
}

/**
 * A round as a timetable. It says for every second what is going on, so that
 * all players see the same without a word from the server.
 */
export class Timetable {
  readonly legs: Leg[] = []
  /** How long the whole round takes, in seconds. */
  readonly period: number
  private readonly speed: number
  private readonly power: number
  private readonly walk: number
  /** Seconds at the door. */
  private readonly hand: number

  /** The way is as long as `lane`, which may be several rounds. */
  constructor(
    lane: Pick<Ring, 'long'>,
    stops: Stop[],
    {
      speed,
      power,
      walk,
      hand = HAND,
    }: { speed: number; power: number; walk: number; hand?: number },
  ) {
    this.hand = hand
    this.speed = speed
    this.power = power
    this.walk = walk
    let time = 0,
      far = stops.length ? stops.at(-1)!.far - lane.long : 0
    for (const stop of stops) {
      const { from, to } = stop,
        stands = time + this.lasts(stop.far - far),
        way = Math.hypot(to.x - from.x, to.y - from.y) / walk,
        hands = stands + DOOR + way,
        ends = hands + hand + way + DOOR
      this.legs.push({ stop, far, since: time, stands, hands, ends })
      far = stop.far
      time = ends
    }
    this.period = time
  }

  /** The seconds for so much way from a stop to the next. */
  private lasts(way: number) {
    const { speed, power } = this
    return way > speed ** 2 / power
      ? way / speed + speed / power
      : 2 * Math.sqrt(way / power)
  }

  /** The way after `time` seconds of `whole`, with gas at first and brakes at last. */
  private gone(time: number, whole: number, way: number) {
    const { speed, power } = this,
      gas = Math.min(speed / power, whole / 2)
    if (time < gas) return (power * time * time) / 2
    if (time > whole - gas) return way - (power * (whole - time) ** 2) / 2
    return (power * gas * gas) / 2 + (time - gas) * power * gas
  }

  /** `time` has to be from 0 to the period. */
  at(time: number): Doing {
    const leg = this.legs.find(({ ends }) => time < ends) ?? this.legs.at(-1)!,
      { stop, since, stands, hands, ends } = leg,
      { from, to } = stop
    if (time < stands) {
      const way = stop.far - leg.far
      const gone = this.gone(time - since, stands - since, way)
      return { far: leg.far + gone, stop, since: gone, walk: null }
    }
    if (time < stands + DOOR || time > ends - DOOR)
      return { far: stop.far, stop, since: stop.far - leg.far, walk: null }
    const long = Math.hypot(to.x - from.x, to.y - from.y),
      way =
        time < hands
          ? (time - stands - DOOR) * this.walk
          : Math.min(long, (ends - DOOR - time) * this.walk),
      part = long ? way / long : 1
    return {
      far: stop.far,
      stop,
      since: stop.far - leg.far,
      walk: {
        x: from.x + (to.x - from.x) * part,
        y: from.y + (to.y - from.y) * part,
        full: time < hands + this.hand / 2,
        door: time >= hands && time < hands + this.hand,
        stays: time - hands,
      },
    }
  }

  /** The doors at which something was put down a short while ago. */
  left(time: number): Stop[] {
    return this.legs
      .filter(({ hands }) => {
        const since = time - hands - this.hand / 2
        return (
          (since + this.period) % this.period < Math.min(LEFT, this.period / 2)
        )
      })
      .map(({ stop }) => stop)
  }
}
