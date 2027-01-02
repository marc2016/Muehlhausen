import { faded } from '../map/cast'
import { hash } from '../map/art'
import type { Lamp } from '../map/darkness'
import type { View } from '../map/life'
import { type GameMap, type Item, M, type Point } from '../map/map'
import { distance, type Drive } from './drive'
import { type Kind, type KindName, KINDS } from './kinds'
import { UNIT } from './lorry'
import {
  HEADINGS,
  type Model,
  painting,
  type Picture,
  prepare,
  type Tones,
} from './model'
import { seenAt } from './squash'

/**
 * The traffic on the motorway. Where everybody is follows from the time alone, so all players
 * see the same, nothing is sent, and it costs next to nothing where nobody looks. Some leave
 * for the rest areas, wait there and go on. There they look out for who is in their way and
 * then come a little later than planned.
 */

/** What tools/map/restareas.py writes, in metres. */
export interface HighwayPlan {
  /** The northern and the southern carriageway in the direction in which they are driven. */
  ways: Point[][]
  /** The lanes beside them on which one slows down, as `World.motorway`. */
  closed: [number, Point[]][]
  /** Cars that anybody can take, with their direction in degrees. */
  cars: [x: number, y: number, angle: number][]
  rests: {
    /** From the slow lane to a parking place, and from there to the other slow lane. */
    stops: [Point[], Point[]][]
    /** Who stays there: the kind, the place, the direction in degrees and the colour. */
    parked: [string, number, number, number, number][]
  }[]
}

interface Spot {
  x: number
  y: number
}
interface Place extends Spot {
  angle: number
}

/** After so many seconds everything on a lane comes again, with other vehicles. */
export const PERIOD = 160
/** Lorries and those who are not in a hurry, and those who overtake, in units per second. */
const SLOW = 176
const FAST = 240
/** So many places a lane has for vehicles; some of them stay empty. */
const SLOTS = { slow: 80, fast: 72 }
/** Vehicles drift so far to and fro in their place, in units. */
const DRIFT = 16
/** From the middle of the carriageway to the right, on the ground and on a viaduct. */
const LANES = { slow: [20, 8], fast: [-20, -24], aside: [60, 60] }
/** On so many units it gets from one to the other. */
const BLEND = 240
/** A line has a point every so many units, and bends evenly over some of them. */
const STEP = 16
const EVEN = 6
/** So far before and behind its ramps somebody changes to the slow lane, and how long that takes. */
const ASIDE = 1120
const CHANGE = 280
/** Speeds at a rest area, and how they slow down, speed up and take bends. */
const CALM = 64
const BRAKES = 32
const POWER = 24
const GRIP = 42
/** What drives there looks so far ahead, and stops so far before others. */
const ROOM = 14
/** Another one has the right of way no longer than this, or both would wait forever. */
const PATIENCE = 5
/** So near to a rest area the player has to be for that to matter. */
const WATCHED = 130 * M
/** Who is so late for the gap that was meant for them waits for another one. */
const LATE = 0.4
const GAP = 190
/** There are so many pictures for each step between two headings. */
const FINE = 3
/** Milliseconds of each frame for new pictures, or more where there are fewer frames. */
const BUDGET = 3
const LONGEST = 10
const SHARE = 0.12
/** Until a picture is there, one that is turned by so many steps does as well. */
const NEARLY = 4
/** More pictures are not kept. */
const KEPT = 500
/** Pictures are drawn before they are needed: so far around the view. */
const AHEAD = 700
/** They lie so far above the deck of a viaduct, whose pieces differ a little in height. */
const ON_DECK = 40
/** From the middle of a carriageway to the foot of the viaduct, as in viaduct.ts. */
const FOOT = 74

/* Who drives there */

/** As long as a tractor unit with its trailer, which are drawn as one. */
const LONG: Drive = { ...UNIT, length: 130 }

/** One that drives on the motorway; `kind` tells what it sounds like. */
interface Driver {
  name: string
  kind: KindName
  model: Model
  size: Drive
  colours: Record<string, Tones>[]
}
const plain = (kind: KindName): Driver => {
  const { driven, size, colours }: Kind = KINDS[kind]
  return { name: kind, kind, model: driven[0], size, colours }
}
const semi = (kind: 'curtain' | 'container' | 'tank' | 'timber'): Driver => ({
  name: kind,
  kind: 'unit',
  model: KINDS[kind].coupled,
  size: LONG,
  colours: KINDS.unit.colours,
})
export const DRIVERS = {
  car: plain('car'),
  estate: plain('estate'),
  saloon: plain('saloon'),
  tiny: plain('tiny'),
  van: plain('van'),
  offroader: plain('offroader'),
  sport: plain('sport'),
  camper: plain('camper'),
  lorry: plain('lorry'),
  bus: plain('bus'),
  semi: semi('curtain'),
  boxes: semi('container'),
  tanker: semi('tank'),
  logs: semi('timber'),
} satisfies Record<string, Driver>
type Name = keyof typeof DRIVERS

const CARS: Name[] = ['car', 'estate', 'saloon', 'van', 'estate', 'tiny', 'saloon', 'offroader', 'car', 'sport'] // prettier-ignore
const HEAVY: Name[] = ['semi', 'boxes', 'semi', 'lorry', 'tanker', 'semi', 'logs', 'bus', 'boxes', 'lorry'] // prettier-ignore
/** At the rest areas they get around the corners. */
const GUESTS: Name[] = ['estate', 'van', 'car', 'camper', 'saloon', 'lorry', 'offroader'] // prettier-ignore

const pick = (from: Name[], luck: number) =>
  from[Math.floor(luck * from.length)]

/* Where they drive */

/** A line that is measured; `deck` is above zero where it is on a viaduct. */
export class Path {
  readonly long: number
  private readonly at: Float64Array
  private readonly points: readonly Spot[]

  constructor(points: readonly Spot[]) {
    this.points = points
    this.at = new Float64Array(points.length)
    for (let i = 1; i < points.length; i++)
      this.at[i] =
        this.at[i - 1] +
        Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
    this.long = this.at[points.length - 1]
  }

  place(s: number): Place {
    const { at, points } = this
    let low = 0,
      high = at.length - 1
    while (high - low > 1) {
      const mid = (low + high) >> 1
      if (at[mid] <= s) low = mid
      else high = mid
    }
    const a = points[low],
      b = points[high],
      t = (s - at[low]) / (at[high] - at[low] || 1)
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      angle: Math.atan2(b.y - a.y, b.x - a.x),
    }
  }

  /** Which place of the line is the nearest. */
  nearest({ x, y }: Spot) {
    let best = 0,
      least = Infinity
    this.points.forEach((p, i) => {
      const far = Math.hypot(p.x - x, p.y - y)
      if (far < least) {
        least = far
        best = this.at[i]
      }
    })
    return best
  }
}

/** Points at even distances along a line, each the mean of those around it. */
function even(path: Path, step: number, around: number): Spot[] {
  const n = Math.max(2, Math.round(path.long / step)),
    raw = Array.from({ length: n + 1 }, (_, i) =>
      path.place((i / n) * path.long),
    )
  return raw.map((p, i) => {
    const reach = Math.min(around, i, n - i)
    let x = 0,
      y = 0
    for (let k = i - reach; k <= i + reach; k++) {
      x += raw[k].x
      y += raw[k].y
    }
    return reach
      ? { x: x / (2 * reach + 1), y: y / (2 * reach + 1) }
      : { x: p.x, y: p.y }
  })
}

const units = (line: Point[]): Spot[] =>
  line.map(([x, y]) => ({ x: x * M, y: y * M }))

/** How long a way takes from a standstill or to one: the time at every `GRAIN` units. */
const GRAIN = 4
export class Ride {
  readonly seconds: number
  readonly path: Path
  private readonly times: Float64Array

  /** `calm` tells where one drives slowly. */
  constructor(path: Path, arrives: boolean, calm: (s: number) => boolean) {
    this.path = path
    const n = Math.ceil(path.long / GRAIN),
      most = new Float64Array(n + 1)
    for (let i = 0; i <= n; i++) {
      const s = i * GRAIN,
        // The bend is measured over the length of a car.
        from = path.place(Math.max(0, s - 16)).angle,
        to = path.place(Math.min(path.long, s + 16)).angle,
        turn = Math.abs(Math.atan2(Math.sin(to - from), Math.cos(to - from)))
      most[i] = Math.min(
        SLOW,
        calm(s) ? CALM : SLOW,
        Math.sqrt((GRIP * 32) / Math.max(turn, 1e-3)),
      )
    }
    if (arrives) most[n] = 0
    else most[0] = 0
    for (let i = n - 1; i >= 0; i--)
      most[i] = Math.min(most[i], Math.hypot(most[i + 1], Math.sqrt(2 * BRAKES * GRAIN))) // prettier-ignore
    for (let i = 1; i <= n; i++)
      most[i] = Math.min(most[i], Math.hypot(most[i - 1], Math.sqrt(2 * POWER * GRAIN))) // prettier-ignore
    this.times = new Float64Array(n + 1)
    for (let i = 1; i <= n; i++)
      this.times[i] =
        this.times[i - 1] + (2 * GRAIN) / Math.max(1, most[i] + most[i - 1])
    this.seconds = this.times[n]
  }

  /** How far one is after so many seconds. */
  far(seconds: number) {
    const { times, path } = this
    let low = 0,
      high = times.length - 1
    while (high - low > 1) {
      const mid = (low + high) >> 1
      if (times[mid] <= seconds) low = mid
      else high = mid
    }
    const t = Math.max(0, Math.min(1, (seconds - times[low]) / (times[high] - times[low]))) // prettier-ignore
    return Math.min(path.long, (low + t) * GRAIN)
  }
}

/** Somebody who leaves the motorway at a place on the slow lane and comes back at another. */
interface Visit {
  slot: number
  /** In every second round of its place, beginning with this one. */
  odd: number
  into: Ride
  out: Ride
  /** Seconds after entering the map. */
  leaves: number
  stands: number
  starts: number
  returns: number
  back: number
  /** So far along both ways the rest area begins and ends. */
  from: number
  to: number
}

/** Somebody at a rest area who is later than planned. */
interface Delay {
  lag: number
  /** How fast time goes on: 0 while they wait. */
  rate: number
  waits: number
}

interface Side {
  slow: Path
  fast: Path
  visits: Visit[]
  /** The places of the slow lane that belong to them. */
  taken: Set<number>
}

/** Somebody who is on the motorway at this moment. */
export interface Runner extends Place {
  id: object
  driver: Driver
  colour: number
  speed: number
}

interface Looks {
  driver: Driver
  colour: number
}

const mod = (a: number, n: number) => ((a % n) + n) % n
const outside = (view: View, { x, y }: Spot) =>
  Math.max(view.x - x, x - view.x - view.w, view.y - y, y - view.y - view.h)

const headingOf = ({ angle }: Place) =>
  mod(Math.round((angle / Math.PI / 2) * HEADINGS * FINE), HEADINGS * FINE)
const nameOf = ({ name, colours }: Driver, colour: number, heading: number) =>
  `${name},${colour % colours.length},${heading}`

export class Highway {
  private readonly sides: Side[]
  private readonly still: Runner[] = []
  private readonly rests: Spot[]
  private readonly delays = new Map<string, Delay>()
  private readonly ids = new Map<string, object>()
  private readonly pictures = new Map<string, Picture>()
  private begun?: {
    name: string
    looks: Looks
    go: (until: number) => Picture | undefined
  }
  /** Of whom there are pictures, and who comes along as one of them. */
  private readonly looks: Looks[] = []
  private readonly stand = new Map<object, Looks>()
  private drawnAt = 0
  /** From where to where viaducts reach, and how far down their pictures do. */
  private readonly decks: {
    from: number
    to: number
    foot: (x: number) => number
  }[]
  private time = 0
  private shown: Runner[] = []
  /** Who stands at a rest area now. */
  private resting: Runner[] = []
  /** How much of the usual traffic there is at a time in seconds. */
  private readonly busy: (time: number) => number

  constructor(map: GameMap, busy: (time: number) => number = () => 1) {
    const { highway, viaducts = [] } = map.world
    this.busy = busy
    this.decks = viaducts.map(([a, b]) => {
      const line = new Path(units(b))
      return {
        from: Math.max(a[0][0], b[0][0]) * M,
        to: Math.min(a.at(-1)![0], b.at(-1)![0]) * M,
        foot: (x) => {
          const first = line.place(0),
            last = line.place(line.long)
          // Evenly is near enough, and then the order never jumps.
          let s = ((x - first.x) / (last.x - first.x || 1)) * line.long
          s = Math.max(0, Math.min(line.long, s))
          return line.place(s).y + FOOT
        },
      }
    })
    this.sides = (highway?.ways ?? []).map((way, i) =>
      this.side(way, highway!.rests[i]?.stops ?? []),
    )
    this.rests = (highway?.rests ?? []).map(({ stops }) => {
      const [x, y] = stops[stops.length >> 1][0].at(-1)!
      return { x: x * M, y: y * M }
    })
    for (const { parked } of highway?.rests ?? [])
      for (const [name, x, y, angle, colour] of parked)
        this.still.push({
          id: {},
          driver: DRIVERS[name as Name],
          x: x * M,
          y: y * M,
          angle: (angle / 180) * Math.PI,
          colour,
          speed: 0,
        })
    map.guests = (x, y) => this.blocked(x, y)
  }

  /** How far a place is from the next viaduct, along x. */
  private offDeck(x: number) {
    return Math.min(
      Infinity,
      ...this.decks.map(({ from, to }) => Math.max(0, from - x, x - to)),
    )
  }

  private side(way: Point[], stops: [Point[], Point[]][]): Side {
    const middle = new Path(even(new Path(units(way)), STEP, EVEN)),
      // So many units to the right of the middle
      lane = ([ground, deck]: number[]) => {
        const points: Spot[] = []
        for (let s = 0; s <= middle.long; s += STEP) {
          const { x, y, angle } = middle.place(s),
            t = Math.min(1, this.offDeck(x) / BLEND),
            by = deck + (ground - deck) * t
          points.push({
            x: x - Math.sin(angle) * by,
            y: y + Math.cos(angle) * by,
          })
        }
        return new Path(points)
      },
      slow = lane(LANES.slow),
      fast = lane(LANES.fast),
      aside = lane(LANES.aside),
      visits = stops.map(([to, on], i): Visit => {
        /** The slow lane, and over to the one beside it, in the direction of the traffic. */
        const change = (from: number, until: number, over: boolean) => {
          const points: Spot[] = [],
            a = slow.place(from),
            start = aside.nearest(a)
          for (let s = 0; from + s <= until; s += STEP) {
            const p = slow.place(from + s),
              q = aside.place(start + s),
              part = over ? s / CHANGE : (until - from - s) / CHANGE,
              t = Math.max(0, Math.min(1, part)),
              even = t * t * (3 - 2 * t)
            points.push({
              x: p.x + (q.x - p.x) * even,
              y: p.y + (q.y - p.y) * even,
            })
          }
          return points
        }
        const first = units(to),
          last = units(on),
          off = slow.nearest(first[0]) - ASIDE,
          back = slow.nearest(last.at(-1)!) + ASIDE,
          before = change(off, off + ASIDE - STEP, true),
          behind = change(back - ASIDE + STEP, back, false),
          smooth = (line: Spot[]) => even(new Path(line), 8, 3),
          into = new Path(smooth([...before, ...first])),
          out = new Path(smooth([...last, ...behind])),
          from = into.long - new Path(first).long,
          til = new Path(last).long,
          // From the ramp on they are slow; before it they have a whole lane for that.
          arrive = new Ride(into, true, (s) => s > from + 160),
          depart = new Ride(out, false, (s) => s < til - 160),
          leaves = off / SLOW,
          returns = back / SLOW + PERIOD
        return {
          slot: Math.floor(((i + 0.5) * SLOTS.slow) / stops.length),
          odd: i % 2,
          into: arrive,
          out: depart,
          leaves,
          stands: leaves + arrive.seconds,
          starts: returns - depart.seconds,
          returns,
          back,
          from,
          to: til,
        }
      })
    return { slow, fast, visits, taken: new Set(visits.map((v) => v.slot)) }
  }

  /** When the vehicle in a place of a lane comes onto the map, before it does so again. */
  private start(seed: number, slot: number, slots: number) {
    return ((slot + 0.3 * hash(slot, seed, 741)) * PERIOD) / slots
  }

  /** Everybody on the lanes at this moment, or at another one. */
  *lanes(time = this.time): Generator<Runner & { s: number; side: number }> {
    for (const [i, { slow, fast, taken }] of this.sides.entries())
      for (const quick of [false, true]) {
        const path = quick ? fast : slow,
          speed = quick ? FAST : SLOW,
          slots = quick ? SLOTS.fast : SLOTS.slow,
          seed = i * 2 + +quick
        for (let slot = 0; slot < slots; slot++) {
          if (!quick && taken.has(slot)) continue
          const since = time - this.start(seed, slot, slots),
            round = Math.floor(since / PERIOD),
            s =
              (since - round * PERIOD) * speed +
              DRIFT * Math.sin(time / 7 + slot * 2.4)
          if (s < 0 || s > path.long) continue
          const turn = mod(round, 1 << 20),
            luck = (n: number) => hash(slot + turn * 977, seed, n)
          if (luck(742) > 0.9 * this.busy(time - s / speed)) continue
          const heavy = !quick && luck(743) < 0.45
          yield {
            id: this.id(`${seed},${slot}`),
            driver: DRIVERS[pick(heavy ? HEAVY : CARS, luck(744))],
            colour: Math.floor(luck(745) * 4),
            speed,
            s,
            side: i,
            ...path.place(s),
          }
        }
      }
  }

  /** Those who stop at the rest areas, wherever they are now. */
  private *guests(): Generator<
    Runner & {
      key: string
      visit: Visit
      side: number
      /** Seconds since it came onto the map, as planned for where it is. */
      at: number
      /** How far along its way at the rest area it is. */
      s: number
    }
  > {
    for (const [i, { slow, visits }] of this.sides.entries())
      for (const visit of visits) {
        const since = this.time - this.start(i * 2, visit.slot, SLOTS.slow),
          now = Math.floor(since / PERIOD)
        // One may still be on its way out when the next one comes in.
        for (const round of [now, now - 1, now - 2]) {
          if (mod(round, 2) !== visit.odd) continue
          const key = `${i},${visit.slot},${round}`,
            at = since - round * PERIOD - (this.delays.get(key)?.lag ?? 0),
            luck = (n: number) =>
              hash(visit.slot + mod(round, 1 << 20) * 977, i, n)
          let s = 0,
            speed = SLOW,
            place: Place
          if (at < visit.leaves || at >= visit.returns) {
            s =
              at < visit.leaves
                ? at * SLOW
                : visit.back + (at - visit.returns) * SLOW
            if (s > slow.long) continue
            place = slow.place(s)
          } else if (at < visit.starts) {
            const { into } = visit,
              t = at - visit.leaves
            s = into.far(t)
            speed = (into.far(t + 0.1) - s) * 10
            place = into.path.place(s)
          } else {
            const { out } = visit,
              t = at - visit.starts
            s = out.far(t)
            speed = (out.far(t + 0.1) - s) * 10
            place = out.path.place(s)
          }
          yield {
            id: this.id(key),
            driver: DRIVERS[pick(GUESTS, luck(746))],
            colour: Math.floor(luck(747) * 4),
            speed,
            key,
            visit,
            side: i,
            at,
            s,
            ...place,
          }
        }
      }
  }

  private id(name: string) {
    let id = this.ids.get(name)
    if (!id) this.ids.set(name, (id = {}))
    return id
  }

  /**
   * `time` is in seconds and the same for all players. `taken` tells whether somebody or
   * something is at a place of a rest area.
   */
  update(
    time: number,
    seconds: number,
    man: Spot,
    taken: (x: number, y: number) => boolean = () => false,
  ) {
    this.time = time
    const guests = [...this.guests()]
    this.resting = guests.filter(
      ({ at, visit }) => at >= visit.stands && at < visit.starts,
    )
    const keys = new Set(guests.map(({ key }) => key))
    for (const key of this.delays.keys())
      if (!keys.has(key)) this.delays.delete(key)
    for (const key of this.ids.keys())
      if (key.split(',').length > 2 && !keys.has(key)) this.ids.delete(key)
    for (const one of guests) {
      const { at, visit, key, side } = one
      if (at < visit.leaves || at >= visit.returns) continue
      let delay = this.delays.get(key)
      const watched =
        Math.hypot(this.rests[side].x - man.x, this.rests[side].y - man.y) <
        WATCHED
      if (!watched && !delay) continue
      if (!delay) this.delays.set(key, (delay = { lag: 0, rate: 1, waits: 0 }))
      const stands = at >= visit.stands && at < visit.starts,
        held = watched && this.hindered(one, guests, man, taken, delay.waits)
      delay.waits = held ? delay.waits + seconds : 0
      if (stands && at + seconds < visit.starts) {
        // Whoever came late does not stay as long.
        delay.lag = Math.max(0, delay.lag - seconds)
        delay.rate = 1
        continue
      }
      delay.rate = held
        ? Math.max(0, delay.rate - seconds * 3)
        : Math.min(1, delay.rate + seconds)
      delay.lag += seconds * (1 - delay.rate)
    }
  }

  /** Is somebody in the way of a guest, or no gap on the motorway? */
  private hindered(
    one: Runner & { visit: Visit; at: number; s: number; side: number },
    all: Runner[],
    man: Spot,
    taken: (x: number, y: number) => boolean,
    waits: number,
  ) {
    const { visit, at, s, driver, speed } = one,
      leaving = at >= visit.starts - 1,
      { path } = leaving ? visit.out : visit.into,
      here = leaving && at < visit.starts ? 0 : s,
      begins = leaving ? 0 : visit.from,
      ends = leaving ? visit.to : path.long
    if (at >= visit.stands && !leaving) return false
    // At the end of the rest area the one who is late looks for a gap.
    const late = this.delays.get(this.keyOf(one))?.lag ?? 0
    if (leaving && late > LATE && here > ends - 60 && here < ends - 20)
      if (!this.gap(one.side, this.time + visit.returns - at, visit.back))
        return true
    const front = driver.size.length / 2,
      far = front + ROOM + speed ** 2 / (2 * 50)
    for (let d = front; d <= far; d += 8) {
      const on = here + d
      if (on < begins || on > ends) continue
      const p = path.place(on)
      if (Math.hypot(p.x - man.x, p.y - man.y) < 18) return true
      if (taken(p.x, p.y)) return true
      if (waits > PATIENCE) continue
      for (const other of all)
        if (
          other !== one &&
          Math.abs(other.x - p.x) < 60 &&
          distance(other, other.driver.size, p.x, p.y) < 8
        )
          return true
    }
    return false
  }

  private keyOf(one: object) {
    return (one as { key: string }).key
  }

  /** Is there room on the slow lane at a place and a time? */
  private gap(side: number, time: number, s: number) {
    for (const one of this.lanes(time))
      if (one.side === side && one.speed === SLOW && Math.abs(one.s - s) < GAP)
        return false
    return true
  }

  /** Does somebody stand here who rests? */
  private blocked(x: number, y: number) {
    if (
      !this.rests.some(
        (r) => Math.abs(r.x - x) < 90 * M && Math.abs(r.y - y) < 40 * M,
      )
    )
      // prettier-ignore
      return false
    const on = (one: Runner) =>
      Math.abs(one.x - x) < 70 && distance(one, one.driver.size, x, y) <= 0
    return this.still.some(on) || this.resting.some(on)
  }

  /** Everybody near the view: on the lanes, at the rest areas and on the way there. */
  *near(view: View, border: number): Generator<Runner> {
    const first = this.sides[0]?.slow,
      sees = (one: Spot) => outside(view, one) < border
    if (!first) return
    // Most of the map is far away from it.
    let low = Infinity,
      high = -Infinity
    for (const { slow } of this.sides)
      for (let s = 0; s <= slow.long; s += slow.long / 24) {
        const { y } = slow.place(s)
        low = Math.min(low, y)
        high = Math.max(high, y)
      }
    if (view.y > high + 1200 || view.y + view.h < low - 1200) return
    for (const one of this.still) if (sees(one)) yield one
    for (const one of this.lanes()) if (sees(one)) yield one
    for (const one of this.guests()) if (sees(one)) yield one
  }

  /** The engines that run, for the ears. */
  running() {
    return this.shown
      .filter(({ speed }) => speed > 0)
      .map(({ id, driver, x, y, speed }) => ({
        who: id,
        kind: driver.kind,
        x,
        y,
        speed,
      }))
  }

  lamps(): Lamp[] {
    return this.shown
      .filter(({ speed }) => speed > 4)
      .flatMap(({ x, y, angle, driver }) => {
        const { length } = driver.size,
          at = { x, y, angle, speed: 0 },
          [a, b] = seenAt(at, length, length / 2 - 2, 0),
          [, foot] = seenAt(at, length, 0, 0)
        return [
          {
            x: a,
            y: b - 6,
            size: 230,
            strength: 0.85,
            angle,
          },
          { x, y: foot - 8, size: 50, strength: 0.4 },
        ]
      })
  }

  /** Is somebody on a viaduct? */
  onDeck = new Set<object>()

  view(view: View): Item[] {
    const start = performance.now(),
      until =
        start +
        Math.max(BUDGET, Math.min(LONGEST, (start - this.drawnAt) * SHARE)),
      items: Item[] = [],
      later: Runner[] = [],
      seen = new Set<object>()
    this.drawnAt = start
    this.shown = []
    this.onDeck.clear()
    // Cars first: their pictures are soon there, and others can come along as one of them.
    const all = [...this.near(view, AHEAD)].sort(
      (a, b) => a.driver.size.length - b.driver.size.length,
    )
    for (const one of all) {
      const far = outside(view, one) - one.driver.size.length / 2 - 10
      if (far < 20 * M) this.shown.push(one)
      if (far > 0) {
        later.push(one)
        continue
      }
      seen.add(one.id)
      const picture = this.picture(one, until) ?? this.instead(one)
      if (!picture) continue
      const deck = this.decks.find(
        ({ from, to }) => one.x > from - 70 && one.x < to + 70,
      )
      // At the seam it is above the deck, too.
      if (deck) this.onDeck.add(one.id)
      items.push({
        id: one.id,
        c: picture.canvas,
        x: one.x - picture.dx,
        y: one.y - picture.dy,
        base: deck
          ? deck.foot(one.x) + ON_DECK + one.y / 1e4
          : one.y + picture.lead!,
      })
    }
    for (const id of this.stand.keys()) if (!seen.has(id)) this.stand.delete(id)
    // What is about to come into view takes the time that is left.
    for (const one of later) {
      if (performance.now() > until) break
      this.picture(one, until)
    }
    return items
  }

  private kept({ driver, colour }: Looks, heading: number) {
    const all = HEADINGS * FINE
    for (let off = 0; off <= NEARLY; off++)
      for (const side of off ? [off, -off] : [0]) {
        const p = this.pictures.get(
          nameOf(driver, colour, mod(heading + side, all)),
        )
        if (p) return p
      }
    return undefined
  }

  /**
   * Somebody whose picture is not ready comes along as another one of which there is
   * a picture, and stays that one as long as they are in view. Nobody knows the difference.
   */
  private instead(one: Runner): Picture | undefined {
    const heading = headingOf(one),
      before = this.stand.get(one.id) ?? this.kept(one, heading)
    if (before) return 'canvas' in before ? before : this.kept(before, heading)
    if (!one.speed || one.speed < SLOW) return undefined
    const long = one.driver.size.length > 60,
      others = this.looks.filter(
        (l) => l.driver.size.length > 60 === long && this.kept(l, heading),
      )
    if (!others.length) return undefined
    const looks = others[one.colour % others.length]
    this.stand.set(one.id, looks)
    return this.kept(looks, heading)
  }

  /** The picture of somebody, if it is ready; one at a time is drawn. */
  private picture(one: Runner, until: number): Picture | undefined {
    const looks = this.stand.get(one.id) ?? one,
      { driver, colour } = looks,
      heading = headingOf(one),
      name = nameOf(driver, colour, heading),
      kept = this.pictures.get(name)
    if ((kept && !faded(kept)) || performance.now() > until) return kept
    if (this.begun && this.begun.name !== name && !this.finish(until))
      return kept
    if (!this.begun) {
      if (!prepare(driver.model, until)) return kept
      const at = heading / FINE,
        tones = driver.colours[colour % driver.colours.length]
      this.begun = {
        name,
        looks,
        go: painting(driver.model, at, tones),
      }
    }
    return this.finish(until) ?? kept
  }

  /** Goes on with the picture that was begun. */
  private finish(until: number): Picture | undefined {
    const { name, looks, go } = this.begun!,
      p = go(until)
    if (!p) return undefined
    this.pictures.set(name, p)
    if (this.pictures.size > KEPT)
      this.pictures.delete(this.pictures.keys().next().value!)
    if (
      !this.looks.some(
        (l) => l.driver === looks.driver && l.colour === looks.colour,
      )
    )
      // prettier-ignore
      this.looks.push({ driver: looks.driver, colour: looks.colour })
    this.begun = undefined
    return p
  }
}
