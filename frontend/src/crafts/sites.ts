import { UNNA } from '../map/villages'
import type { Lane, Stop } from '../map/deliveries'
import { hash } from '../map/art'
import { roofOf } from '../map/houses'
import { type GameMap, M } from '../map/map'
import { corners } from '../map/passers'
import { fits, type Side } from '../map/player'
import type { Craft } from './trades'

// Where craftspeople find something to do, and how they move while they do it. All of
// this follows from the map alone, so that all players see the same.

interface Spot {
  x: number
  y: number
}
/** A place on the ground or, `up` units above it, on a ladder or a roof. */
export interface Place extends Spot {
  up: number
}

export type Kind =
  | 'roof'
  | 'sweep'
  | 'paint'
  | 'joiner'
  | 'bush'
  | 'lawn'
  | 'lamp'
  | 'pipe'
  | 'litter'
  | 'weeds'

export const WORKER: Record<Kind, Craft> = {
  roof: 'roofer',
  sweep: 'sweep',
  paint: 'painter',
  joiner: 'joiner',
  bush: 'gardener',
  lawn: 'gardener',
  lamp: 'electrician',
  pipe: 'plumber',
  litter: 'picker',
  weeds: 'weeder',
}

/** What somebody does at a moment of their work. */
export interface Doing extends Place {
  side: Side
  /** Is the tool in use, or only carried? */
  busy: boolean
}

export interface Site {
  kind: Kind
  /** Where on the lane the van stops, and the way to where the work begins. */
  stop: Stop
  /** What is worked on: a bush, a lamp, a hole, or the middle of the front of a house. */
  at: Spot
  /** The places on the way from `stop.to` to the work, in order. */
  way: Place[]
  /** What happens at the part `p` of the work, from 0 to 1. */
  work(p: number): Doing
  /** The foot of the ladder and how far up it reaches. */
  ladder?: Spot & { high: number }
  /** Where the roof is open: its upper left corner and its size. */
  patch?: { x: number; y: number; w: number; h: number }
  /** The front of the house: from where to where, its foot and its storeys. */
  /** What lies or grows there, in the order in which it is removed. */
  pieces?: Spot[]
  front?: { left: number; right: number; foot: number; floors: number }
}

/** Somebody at a house stays so far in front of its wall. */
const BEFORE = 5
/** The upper storey is painted from a scaffold of this height. */
export const SCAFFOLD = 23
/** Houses whose walls can be painted. */
export const PLASTERED = ['weiss', 'creme', 'grau']

/** Can one walk straight from one place to the other? */
export function straight(map: GameMap, a: Spot, b: Spot) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4))
  for (let i = 0; i <= n; i++)
    if (!fits(map, mix(a.x, b.x, i / n), mix(a.y, b.y, i / n))) return false
  return true
}

const on = ({ x, y }: Spot, up = 0): Place => ({ x, y, up })
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** What can be done at the house of a stop. */
export function sitesAt(map: GameMap, stop: Stop): Site[] {
  const id = stop.house!,
    b = map.world.buildings[id],
    door = stop.to,
    left = b.x * M,
    right = left + b.w * M,
    foot = (b.y + b.h) * M,
    y = foot + BEFORE,
    out: Site[] = [],
    roof = roofOf(b, id),
    /** The end of the front that one reaches from the door. */
    end = [right - 9, left + 9].find(
      (x) => Math.abs(x - door.x) > 20 && straight(map, door, { x, y }),
    )
  if (
    roof &&
    roof.w &&
    b.shape === 'gabled' &&
    b.floors < 3 &&
    !b.shop &&
    end !== undefined
  ) {
    const ladder = { x: end, y, high: y - roof.low + 9 },
      climb = (to: Place): Place[] => [
        on(ladder),
        on(ladder, y - roof.low + 4),
        to,
      ],
      top = roof.y - roof.h / 2
    // Above the dormers and roof windows, or where there are none.
    if (
      !b.solar &&
      (roof.h >= 50 || (roof.h >= 30 && hash(id, 5, 77) >= 0.72))
    ) {
      const patch = {
          x: Math.round(roof.x - roof.w * 0.26),
          y: Math.round(top) + 6,
          w: 36,
          h: 18,
        },
        stands = on({ x: patch.x + patch.w + 10, y }, y - patch.y - patch.h - 1)
      out.push({
        kind: 'roof',
        stop,
        at: { x: patch.x, y: foot },
        way: climb(stands),
        work: (p) => ({
          ...stands,
          // Each row of tiles begins further up.
          up: stands.up + Math.floor(p * 3) * 3,
          side: 1,
          busy: true,
        }),
        ladder,
        patch,
      })
    }
    if (roof.chimney) {
      const { chimney } = roof,
        stands = on({ x: chimney.x - 13, y }, y - chimney.y - 11)
      out.push({
        kind: 'sweep',
        stop,
        at: { x: chimney.x, y: chimney.y },
        way: climb(stands),
        work: () => ({ ...stands, side: 2, busy: true }),
        ladder,
      })
    }
  }
  if (
    PLASTERED.includes(b.wall) &&
    !b.upper &&
    b.form === 'haus' &&
    b.ridge === 'side' &&
    b.floors < 3 &&
    !b.shop &&
    !b.rear &&
    b.shape !== 'flat'
  ) {
    const from = { x: left + 8, y },
      to = { x: right - 8, y }
    if (straight(map, door, from) && straight(map, from, to)) {
      const two = b.floors > 1
      out.push({
        kind: 'paint',
        stop,
        at: { x: (left + right) / 2, y: foot },
        way: two ? [on(from), on(from, SCAFFOLD)] : [on(from)],
        // First the upper storey to the right, then the lower one back to the left.
        work(p) {
          const upper = two && p < 0.5,
            part = two ? (p * 2) % 1 : p,
            x =
              two && !upper ? mix(to.x, from.x, part) : mix(from.x, to.x, part)
          return { x, y, up: upper ? SCAFFOLD : 0, side: 3, busy: true }
        },
        front: { left, right, foot, floors: b.floors },
      })
    }
  }
  for (const way of [1, -1]) {
    const at = { x: door.x + way * 26, y: foot + 16 }
    if (
      straight(map, door, at) &&
      straight(map, at, { x: at.x + 20, y: at.y + 5 })
    ) {
      out.push({
        kind: 'joiner',
        stop,
        at: { x: at.x + 15, y: at.y + 2 },
        way: [on(at)],
        work: () => ({ ...on(at), side: 2, busy: true }),
      })
      break
    }
  }
  const lawn = lawnAt(map, door)
  if (lawn) {
    const { from, to } = lawn
    out.push({
      kind: 'lawn',
      stop,
      at: { x: (from.x + to.x) / 2, y: from.y },
      way: [on(from)],
      // Up and down, each time a bit further to the front.
      work(p) {
        const lane = Math.min(7, Math.floor(p * 8)),
          part = p * 8 - lane,
          back = lane % 2 === 1
        return {
          x: back ? mix(to.x, from.x, part) : mix(from.x, to.x, part),
          y: mix(from.y, to.y, lane / 7),
          up: 0,
          side: back ? 1 : 2,
          busy: true,
        }
      },
    })
  }
  return out
}

/** Grass near a door that is large enough for a mower. */
function lawnAt(map: GameMap, door: Spot): { from: Spot; to: Spot } | null {
  const grass = (x: number, y: number) =>
    fits(map, x, y) && map.edge(1, x, y) > 9 && map.walk(x, y) > 6
  for (const far of [14, 26, 38])
    for (const dx of [14, -62, 30, -78, 46, -94]) {
      const from = { x: door.x + dx, y: door.y + far },
        to = { x: from.x + 48, y: from.y + 14 }
      let free = true
      for (let x = from.x; free && x <= to.x; x += 6)
        for (let y = from.y; free && y <= to.y; y += 7) free = grass(x, y)
      if (free && straight(map, door, from)) return { from, to }
    }
  return null
}

/** The bushes beside which a gardener can stand, and the way from the stop to them. */
export function bushSites(map: GameMap, stops: readonly Stop[]): Site[] {
  const bushes = map.world.things.filter(
      ([kind]) => kind === 'bush' || kind === 'hydrangea',
    ),
    // Thousands of bushes are compared with hundreds of doors: plain numbers are quicker.
    xs = Float64Array.from(bushes, ([, x]) => x * M),
    ys = Float64Array.from(bushes, ([, , y]) => y * M)
  return stops.flatMap((stop) => {
    const door = stop.to
    for (let n = 0; n < xs.length; n++) {
      if (Math.abs(xs[n] - door.x) > 90 || Math.abs(ys[n] - door.y) > 70)
        continue
      const at = { x: xs[n], y: ys[n] }
      for (const way of [-1, 1] as const) {
        const stands = { x: at.x + way * 17, y: at.y + 2 }
        if (!straight(map, door, stands)) continue
        const site: Site = {
          kind: 'bush',
          stop,
          at,
          way: [on(stands)],
          work: () => ({ ...on(stands), side: way < 0 ? 2 : 1, busy: true }),
        }
        return [site]
      }
    }
    return []
  })
}

/** So far from the lane the van still stops for a lamp, and so far before it. */
const LAMP = 14 * M
const SHORT = 48
/** Somebody gets out so far in front of the middle of the van. */
const FRONT = 34

/** Street lamps that can be reached from the lane. */
export function lampSites(map: GameMap, lane: Lane, grid: number): Site[] {
  const nearest = nearestOf(lane)
  return map.world.things.flatMap(([kind, tx, ty]) => {
    if (kind !== 'street_lamp') return []
    const at = { x: tx * M, y: ty * M },
      to = { x: at.x + 9, y: at.y + 4 },
      i = nearest(to, LAMP)
    if (i < 0) return []
    const far = (i * grid - SHORT + lane.long) % lane.long,
      from = before(lane, far)
    if (!straight(map, from, to)) return []
    const site: Site = {
      kind: 'lamp',
      stop: { far, from, to },
      at,
      way: [on(to), on(to, 12)],
      work: () => ({ ...on(to, 12), side: 1, busy: true }),
      ladder: { ...to, high: 32 },
    }
    return [site]
  })
}

/** Where somebody gets out of a van that stands on the lane. */
function before(lane: Lane, far: number): Spot {
  const { x, y, angle } = lane.at(far),
    c = Math.cos(angle),
    s = Math.sin(angle)
  return { x: x + c * FRONT - s * 6, y: y + s * FRONT + c * 6 }
}

/** Finds the number of the nearest point of the lane, or -1 if none is closer than `most`. */
function nearestOf({ points }: Lane) {
  // Every lamp is compared with every second point: plain numbers are quicker.
  const half = points.filter((_, k) => k % 2 === 0),
    xs = Float64Array.from(half, ({ x }) => x),
    ys = Float64Array.from(half, ({ y }) => y)
  return ({ x, y }: Spot, most: number) => {
    let least = most,
      i = -1
    for (let k = 0; k < xs.length; k++) {
      const dx = xs[k] - x,
        dy = ys[k] - y
      if (Math.abs(dx) >= least || Math.abs(dy) >= least) continue
      const far = Math.hypot(dx, dy)
      if (far < least) [least, i] = [far, k * 2]
    }
    return i
  }
}

/** A burst pipe is so far in front of the van. */
const AHEAD = 66
/** And so far from the level crossings. */
const TRACKS = 50 * M
/** At a junction nobody could get around it. */
const JUNCTION = 9 * M

/** Places at the side of a street where a pipe may burst. */
export function pipeSites(map: GameMap, lane: Lane): Site[] {
  const out: Site[] = [],
    junctions = corners(map).filter(
      ({ next, x }) => next.length > 2 && x >= UNNA * M,
    )
  for (let far = 300; far < lane.long - 300; far += 420) {
    const a = lane.at(far),
      b = lane.at(far + AHEAD)
    // Only on a straight street that is wide enough to drive past.
    if (Math.abs(Math.sin(a.angle - b.angle)) > 0.06) continue
    if (map.edge(1, b.x, b.y) > -12) continue
    // Neither the hole nor the van may be there.
    if (
      junctions.some((c) =>
        [a, b].some((p) => Math.hypot(c.x - p.x, c.y - p.y) < JUNCTION),
      )
    )
      continue
    if (
      (map.world.gates ?? []).some(
        ([x, y]) => Math.hypot(x * M - b.x, y * M - b.y) < TRACKS,
      )
    )
      continue
    const c = Math.cos(b.angle),
      s = Math.sin(b.angle),
      at = { x: b.x - s * 6, y: b.y + c * 6 },
      // Beside the hole, where one is seen from the front or from the side.
      to = { x: at.x - c * 20 - s * 4, y: at.y - s * 20 + c * 4 },
      from = before(lane, far)
    if (!straight(map, from, to) || !fits(map, at.x, at.y)) continue
    out.push({
      kind: 'pipe',
      stop: { far, from, to },
      at,
      way: [],
      work: () => ({
        ...on(to),
        side:
          Math.abs(at.x - to.x) > 6
            ? at.x < to.x
              ? 1
              : 2
            : at.y < to.y
              ? 3
              : 0,
        busy: true,
      }),
    })
  }
  return out
}

/** Every so many units of the lane somebody may clean the pavement. */
const SWEPT = 170
/** From one piece to the next, and how many there are. */
const PIECE = 9
const PIECES = 6
/** The pavement is at most so far from the lane, in units. */
const ASIDE = 4.5 * M
/** Rarer places get their turn first, so few with litter leave room for the weeds. */
const LITTER = 0.14
/** So far beside a piece one stands. */
const ARM = 11

/** Pavements along the lane where litter lies or weeds grow. */
export function cleaningSites(map: GameMap, lane: Lane): Site[] {
  const out: Site[] = [],
    open = (x: number, y: number) =>
      map.walk(x, y) < -1 &&
      map.edge(1, x, y) > 1 &&
      fits(map, x, y) &&
      !map.onRails(x, y)
  for (let n = 0, far = 300; far < lane.long - 300; n++, far += SWEPT) {
    const from = before(lane, far),
      { angle } = lane.at(far),
      c = Math.cos(angle),
      s = Math.sin(angle)
    for (let aside = 6; aside < ASIDE; aside += 3) {
      const first = { x: from.x - s * aside, y: from.y + c * aside }
      if (!open(first.x, first.y)) continue
      const pieces = Array.from({ length: PIECES }, (_, i) => ({
          x: Math.round(first.x + c * i * PIECE),
          y: Math.round(first.y + s * i * PIECE),
        })),
        to = { x: pieces[0].x - ARM, y: pieces[0].y },
        last = pieces[PIECES - 1]
      if (
        !pieces.every(({ x, y }) => open(x, y) && !map.hides(x, y, y)) ||
        !straight(map, from, to) ||
        !straight(map, to, { x: last.x - ARM, y: last.y })
      )
        break
      out.push({
        kind: hash(n, 0, 561) < LITTER ? 'litter' : 'weeds',
        stop: { far, from, to },
        at: pieces[0],
        way: [],
        work(p) {
          const { x, y } = pieces[Math.min(PIECES - 1, Math.floor(p * PIECES))]
          return { ...on({ x: x - ARM, y }), side: 2, busy: true }
        },
        pieces,
      })
      break
    }
  }
  return out
}

/** Seconds at the door before the work begins. */
const GREETS = 3.5
/** Units per second on the ground and on a ladder. */
const WALK = 30
const CLIMB = 15

/** What somebody does at a site, second by second. */
export class Routine {
  readonly site: Site
  /** When the work begins and ends, in seconds after getting to the door. */
  readonly starts: number
  readonly stops: number
  private readonly legs: {
    from: Place
    to: Place
    start: number
    end: number
  }[]

  constructor(site: Site, lasts: number) {
    this.site = site
    const way = [on(site.stop.to), ...site.way],
      first = site.work(0),
      last = site.work(1),
      legs: Routine['legs'] = [],
      walk = (places: Place[], start: number) => {
        let time = start
        for (let i = 1; i < places.length; i++) {
          const from = places[i - 1],
            to = places[i],
            level = Math.hypot(to.x - from.x, to.y - from.y),
            long = Math.max(level / WALK, Math.abs(to.up - from.up) / CLIMB)
          if (long) legs.push({ from, to, start: time, end: (time += long) })
        }
        return time
      },
      back = [last, ...[...way].reverse()]
    // Whoever paints ends on the ground, and need not climb again.
    if (site.kind === 'paint') back.splice(1, site.way.length)
    this.starts = walk([...way, first], GREETS)
    const returns = walk(back, 0)
    // The way back was only measured; it ends when the time is over.
    const late = lasts - returns
    for (const leg of legs)
      if (legs.indexOf(leg) >= legs.length - this.count(back)) {
        leg.start += late
        leg.end += late
      }
    this.stops = late
    this.legs = legs
  }

  private count(places: Place[]) {
    let n = 0
    for (let i = 1; i < places.length; i++) {
      const a = places[i - 1],
        b = places[i]
      if (a.x !== b.x || a.y !== b.y || a.up !== b.up) n++
    }
    return n
  }

  /** How much of the work is done, from 0 to 1. */
  done(since: number) {
    return Math.max(
      0,
      Math.min(1, (since - this.starts) / (this.stops - this.starts)),
    )
  }

  /** Where somebody is and what they do; null at the door. */
  at(since: number): (Place & { side: Side | null; busy: boolean }) | null {
    if (since < GREETS) return null
    if (since >= this.starts && since < this.stops)
      return this.site.work(this.done(since))
    const leg = this.legs.find((l) => since >= l.start && since < l.end)
    if (!leg) return null
    const { from, to, start, end } = leg,
      t = (since - start) / (end - start)
    return {
      x: mix(from.x, to.x, t),
      y: mix(from.y, to.y, t),
      up: mix(from.up, to.up, t),
      // On a ladder one sees the back.
      side: from.up !== to.up && from.x === to.x ? 3 : null,
      busy: false,
    }
  }
}

/** What the walls of houses are painted with. */
export const COLOURS = ['gelb', 'weiss', 'blau', 'creme', 'rosa', 'gruen']
/** The colour that a house gets when its turn comes for the `n`th time. */
export function colourOf(house: number, n: number): string {
  const all = COLOURS.length,
    first = Math.floor(hash(house, 1, 731) * all),
    // Five of six steps lead to another colour every time.
    step = hash(house, 2, 731) < 0.5 ? 1 : all - 1
  return COLOURS[(first + (n % (all * 1000)) * step) % all]
}
