import { hash, noise } from '../map/art'
import { type GameMap, M } from '../map/map'
import type { Mark, Marks } from '../marks/marks'

// Toy ducks and paper boats that drift down the streams. Each game works out from the
// place and the age of a toy where it is, so all players see the same.

export interface Point {
  x: number
  y: number
}

export type ToyKind = 'duck' | 'boat'
export type Hat = 'captain' | 'crown' | 'shades' | 'santa'
export interface ToyLook {
  kind: ToyKind
  name: string
  colour: string
  hat?: Hat
  /** Folded from a newspaper. */
  printed?: true
  flag?: true
}

const YELLOW = '#ffd24a'
/** Messages name a toy by its place in the list, so new ones go to the end. */
export const TOYS: ToyLook[] = [
  { kind: 'duck', name: 'Gelb', colour: YELLOW },
  { kind: 'duck', name: 'Rot', colour: '#d9483a' },
  { kind: 'duck', name: 'Blau', colour: '#5fb0ea' },
  { kind: 'duck', name: 'Grün', colour: '#7cc850' },
  { kind: 'duck', name: 'Rosa', colour: '#f08cb4' },
  { kind: 'duck', name: 'Kapitän', colour: YELLOW, hat: 'captain' },
  { kind: 'duck', name: 'Krone', colour: YELLOW, hat: 'crown' },
  { kind: 'duck', name: 'Sonnen\u00adbrille', colour: YELLOW, hat: 'shades' },
  { kind: 'duck', name: 'Nikolaus', colour: YELLOW, hat: 'santa' },
  { kind: 'boat', name: 'Weiß', colour: '#fbf8f0' },
  { kind: 'boat', name: 'Zeitung', colour: '#e9e4d6', printed: true },
  { kind: 'boat', name: 'Orange', colour: '#f2b03c', flag: true },
  { kind: 'boat', name: 'Blau', colour: '#7ec4e8', flag: true },
  { kind: 'boat', name: 'Rosa', colour: '#f09ab8', flag: true },
]
export const firstOf = (kind: ToyKind) =>
  TOYS.findIndex((toy) => toy.kind === kind)

/** Where the race on the Mühlbach starts and ends, in metres. */
const START: [number, number] = [701, 802]
const FINISH: [number, number] = [627, 756]
/** Beside the start, on the bank. */
export const RACE_AT = [START[0] + 2, START[1] - 4] as const
/** Who puts a toy in up to so far above the start takes part, in units. */
const ZONE = 24 * M
/** Seconds from the first toy at the start until all of them go. */
export const GATHER = 20
/** So many wait beside each other, and how far apart the rows are. */
const ROW = 2
const BEHIND = 14

/** Units per second. */
const PACE = 9
/** Every so many units a toy may choose another lane: a part of the free water. */
const STEP = 16
const LANES = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1]
/** Every so many units the banks are measured, and so far to each side. */
const PIECE = 4
const ASIDE = 14
/** Half the width of a boat on the water, and its height, in units. */
const WIDE = 6.5
const TALL = 10
/** A toy goes from one stream into another that is so close to its end. */
const JOIN = 6 * M

const smooth = (t: number) => {
  const part = Math.max(0, Math.min(1, t))
  return part * part * (3 - 2 * part)
}

/** The way of the water from the beginning of a stream to the edge of the map. */
export class Course {
  readonly points: Point[]
  /** How far down each point is. */
  private readonly sums: number[] = [0]

  constructor(points: Point[]) {
    this.points = points
    for (let i = 1; i < points.length; i++)
      this.sums.push(
        this.sums[i - 1] +
          Math.hypot(
            points[i].x - points[i - 1].x,
            points[i].y - points[i - 1].y,
          ),
      )
  }

  get long() {
    return this.sums[this.sums.length - 1]
  }

  /** The point so far down. */
  point(at: number): Point {
    const { points, sums } = this
    let low = 1,
      high = points.length - 1
    while (low < high) {
      const middle = (low + high) >> 1
      if (sums[middle] < at) low = middle + 1
      else high = middle
    }
    const a = points[low - 1],
      b = points[low],
      part = (at - sums[low - 1]) / (sums[low] - sums[low - 1] || 1),
      t = Math.max(0, Math.min(1, part))
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
  }

  /** The direction of the water; it turns gently where the line has a corner. */
  flow(at: number): Point {
    const a = this.point(at - 12),
      b = this.point(at + 12),
      far = Math.hypot(b.x - a.x, b.y - a.y) || 1
    return { x: (b.x - a.x) / far, y: (b.y - a.y) / far }
  }

  /** A place so far down and so far to the side. */
  place(at: number, side: number): Point {
    const { x, y } = this.point(at),
      flow = this.flow(at)
    return { x: x - flow.y * side, y: y + flow.x * side }
  }

  /** How far down a place is, how far to the side, and how far from the line. */
  find({ x, y }: Point) {
    let best = { at: 0, side: 0, far: Infinity }
    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1],
        b = this.points[i],
        long = this.sums[i] - this.sums[i - 1] || 1,
        u = (b.x - a.x) / long,
        v = (b.y - a.y) / long,
        t = Math.max(0, Math.min(long, (x - a.x) * u + (y - a.y) * v)),
        far = Math.hypot(x - a.x - u * t, y - a.y - v * t)
      if (far >= best.far) continue
      const side = (y - a.y) * u - (x - a.x) * v
      best = { at: this.sums[i - 1] + t, side: side < 0 ? -far : far, far }
    }
    return best
  }

  /** What is left of it from a place on. */
  rest(at: number): Point[] {
    return [this.point(at), ...this.points.filter((_, i) => this.sums[i] > at)]
  }
}

/** All streams of the map, and the lanes in them that are free of stones. */
export class Streams {
  readonly map: GameMap
  private readonly lines: Course[]
  private readonly courses = new Map<number, Course>()
  private readonly rooms = new WeakMap<Course, Map<string, Room>>()

  constructor(map: GameMap) {
    this.map = map
    this.lines = (map.world.streams ?? []).map(
      ([, line]) => new Course(line.map(([x, y]) => ({ x: x * M, y: y * M }))),
    )
  }

  /** The way that a toy takes from here, or null away from the streams. */
  from(place: Point): { course: Course; at: number; side: number } | null {
    let near = -1,
      far = 4 * M
    this.lines.forEach((line, i) => {
      const found = line.find(place)
      if (found.far < far) [near, far] = [i, found.far]
    })
    if (near < 0) return null
    const course = this.course(near),
      { at, side } = this.lines[near].find(place)
    return { course, at, side }
  }

  private course(n: number): Course {
    let course = this.courses.get(n)
    if (course) return course
    const seen = new Set([n])
    let { points } = this.lines[n]
    for (;;) {
      const end = points[points.length - 1]
      let next = -1,
        from = 0,
        far = JOIN
      this.lines.forEach((line, i) => {
        if (seen.has(i)) return
        const found = line.find(end)
        // The end of another stream leads nowhere.
        if (found.far < far && found.at < line.long - M)
          [next, from, far] = [i, found.at, found.far]
      })
      if (next < 0) break
      seen.add(next)
      points = [...points, ...this.lines[next].rest(from)]
    }
    this.courses.set(n, (course = new Course(points)))
    return course
  }

  /**
   * How far to the left and to the right a toy can be without its picture reaching over
   * the bank, and whether there is water at all.
   */
  room(course: Course, at: number): Room {
    let rooms = this.rooms.get(course)
    if (!rooms) this.rooms.set(course, (rooms = new Map()))
    const n = Math.floor(at / PIECE),
      a = this.eased(course, n, rooms),
      b = this.eased(course, n + 1, rooms),
      t = at / PIECE - n
    return {
      low: a.low + (b.low - a.low) * t,
      high: a.high + (b.high - a.high) * t,
      wet: a.wet + (b.wet - a.wet) * t,
    }
  }

  /** The narrowest of the places around, eased, so that no toy jumps aside. */
  private eased(course: Course, n: number, rooms: Map<string, Room>): Room {
    const key = `eased${n}`
    let room = rooms.get(key)
    if (room) return room
    room = { low: 0, high: 0, wet: 0 }
    for (let i = n - EASE; i <= n + EASE; i++) {
      let low = -Infinity,
        high = Infinity
      for (let k = i - EASE; k <= i + EASE; k++) {
        const one = this.measured(course, k, rooms)
        low = Math.max(low, one.low)
        high = Math.min(high, one.high)
      }
      if (low > high) low = high = this.measured(course, i, rooms).middle
      const part = 1 / (2 * EASE + 1)
      room.low += low * part
      room.high += high * part
      room.wet += this.measured(course, i, rooms).wet * part
    }
    rooms.set(key, room)
    return room
  }

  private measured(course: Course, n: number, rooms: Map<string, Room>) {
    const key = `${n}`
    let room = rooms.get(key) as Measured | undefined
    if (room) return room
    const at = Math.max(0, Math.min(course.long, n * PIECE)),
      { map } = this
    let least = Infinity,
      middle = 0,
      best: number[] = [],
      run: number[] = []
    for (let side = -ASIDE; side <= ASIDE; side++) {
      const { x, y } = course.place(at, side),
        over = map.ashoreBy(x, y, WIDE, TALL)
      if (over < least || (over === least && Math.abs(side) < Math.abs(middle)))
        [least, middle] = [over, side]
      if (over) run = []
      else run.push(side)
      if (run.length > best.length) best = [...run]
    }
    if (best.length) middle = (best[0] + best[best.length - 1]) / 2
    const { x, y } = course.point(at)
    room = {
      low: best[0] ?? middle,
      high: best[best.length - 1] ?? middle,
      middle,
      wet: map.water(x, y) < 0 ? 1 : 0,
    }
    rooms.set(key, room)
    return room
  }

  /** The lane for a toy at one of the steps of its course, from 0 to 1. */
  lane(course: Course, step: number, seed: number): number {
    const at = step * STEP,
      wish = noise(step * 3, seed * 997, 11, 71) * 1.6 - 0.3,
      { x, y } = course.point(at),
      { low, high } = this.room(course, at),
      stones = [...this.map.stones(x, y, 40)]
    let best = 0,
      least = Infinity
    for (const lane of LANES) {
      const p = course.place(at, low + (high - low) * lane)
      let cost = Math.abs(lane - wish) * 12
      for (const stone of stones) {
        const near = stone.big + 9 - Math.hypot(stone.x - p.x, stone.y - p.y)
        if (near > 0) cost += near * 3
      }
      if (cost < least) [best, least] = [lane, cost]
    }
    return best
  }
}

/** The free water at a place of a course, as distances to the right of its line. */
interface Room {
  low: number
  high: number
  /** From 0, none, to 1. */
  wet: number
}
interface Measured extends Room {
  middle: number
}
/** Over so many pieces to each side the room for the toys is eased. */
const EASE = 2

/** Where a toy is now. */
export interface Swimming extends Point {
  /** From 0, not at all, to 1. */
  seen: number
  /** Where it looks, in radians. */
  angle: number
  flow: Point
}

/** The toys that wait at the start or have started together. */
export interface Race {
  /** When they go, by the clock of this device. */
  go: number
  trips: Trip[]
}

/** One toy on its way. */
export class Trip {
  readonly mark: Mark
  readonly look: ToyLook
  readonly course: Course
  mine = false
  race?: Race
  /** Seconds that it waits at the start. */
  private wait = 0
  /** Seconds from the start to the finish. */
  took = Infinity
  private slot: { at: number; lane: number } | null = null
  private readonly streams: Streams
  private readonly from: { at: number; side: number }
  private readonly seed: number
  private readonly lanes = new Map<number, number>()

  constructor(
    streams: Streams,
    mark: Mark,
    way: { course: Course; at: number; side: number },
  ) {
    this.streams = streams
    this.mark = mark
    this.look = TOYS[mark.sort]
    this.course = way.course
    this.from = way
    // Not the number of the mark: without a server that may change.
    this.seed = hash(Math.round(mark.x * 10), Math.round(mark.y * 10), 73)
  }

  /** Takes its place at the start; `finish` is how far down the race ends. */
  enter(race: Race, start: number, finish: number) {
    const n = race.trips.length
    this.race = race
    race.trips.push(this)
    this.wait = Math.max(0, (race.go - this.mark.born) / 1000)
    this.slot = {
      at: start - 10 - Math.floor(n / ROW) * BEHIND,
      lane: n % ROW,
    }
    let low = 0,
      high = 600
    for (let i = 0; i < 30; i++) {
      const middle = (low + high) / 2
      if (this.slot.at + this.way(middle) < finish) low = middle
      else high = middle
    }
    this.took = high
  }

  /** The place in the race, 1 for the first. */
  get rank() {
    return 1 + this.race!.trips.filter((other) => other.took < this.took).length
  }

  /** How far the water carries it in so many seconds. It never goes backwards. */
  private way(seconds: number) {
    const { seed } = this,
      pace = PACE * (0.93 + 0.14 * hash(seed * 9999, 1, 74)),
      a = seed * 6.28
    return pace * seconds + 9 * (Math.sin(seconds * 0.27 + a) - Math.sin(a))
  }

  private lane(step: number) {
    let lane = this.lanes.get(step)
    if (lane === undefined)
      this.lanes.set(
        step,
        (lane = this.streams.lane(this.course, step, this.seed)),
      )
    return lane
  }

  /** Where it is so many seconds after it was put in; null once it has gone. */
  at(age: number): Swimming | null {
    const { course, slot, from, seed, streams } = this,
      begin = slot ?? from,
      run = Math.max(0, age - this.wait),
      down = this.way(run),
      // Which part of the free water a place is in
      laneOf = ({ at, side }: { at: number; side: number }) => {
        const { low, high } = streams.room(course, at)
        return Math.max(0, Math.min(1, (side - low) / (high - low || 1)))
      }
    let at = begin.at + down,
      lane = slot?.lane ?? laneOf(from)
    if (at >= course.long) return null
    if (slot && age < this.wait) {
      // To its place at the start
      const part = smooth(age / 3)
      at = from.at + (slot.at - from.at) * part
      lane = laneOf(from) + (slot.lane - laneOf(from)) * part
    } else {
      const step = Math.floor(at / STEP),
        next =
          this.lane(step) +
          (this.lane(step + 1) - this.lane(step)) * smooth(at / STEP - step)
      lane += (next - lane) * smooth(down / 40)
    }
    const { low, high, wet } = streams.room(course, at),
      place = course.place(at, low + (high - low) * lane),
      flow = course.flow(at),
      // Boats keep their bow ahead, ducks look around.
      swing = this.look.kind === 'boat' ? 0.45 : 1,
      turn =
        run > 0
          ? swing *
            (1.5 * Math.sin(at * 0.021 + seed * 40) +
              0.7 * Math.sin(at * 0.047 + seed * 90))
          : 0
    return {
      ...place,
      flow,
      angle: Math.atan2(flow.y, flow.x) + turn * smooth(down / 60),
      // In a pipe, before the edge of the map and at its end it fades.
      seen: wet * Math.min(1, (course.long - at) / (3 * M)),
    }
  }
}

/** What the toys tell the player. */
export interface Listener {
  /** The player's toy takes part; `seconds` until the start. */
  entered(trip: Trip, seconds: number, others: number): void
  started(race: Race): void
  finished(trip: Trip): void
}

/** All toys in the water. */
export class Toys {
  readonly streams: Streams
  private readonly marks: Marks
  private readonly listener: Listener
  private readonly trips = new Map<number, Trip>()
  private races: Race[] = []
  /** What this player has put in, until it is heard of. */
  private launched: { sort: number; x: number; y: number }[] = []
  private readonly told = new WeakSet<object>()

  constructor(map: GameMap, marks: Marks, listener: Listener) {
    this.streams = new Streams(map)
    this.marks = marks
    this.listener = listener
  }

  /** Puts a toy on the water. Returns false where no stream carries it. */
  launch(sort: number, { x, y }: Point): boolean {
    if (!this.streams.from({ x, y })) return false
    // Only so many can be unheard of, if the server did not want them.
    this.launched = [...this.launched.slice(-9), { sort, x, y }]
    this.marks.add('toy', x, y, sort)
    this.update()
    return true
  }

  update() {
    const all = this.marks.all().filter((mark) => mark.kind === 'toy')
    if (!all.length && !this.trips.size) return
    const ids = new Set(all.map(({ id }) => id))
    for (const id of this.trips.keys()) if (!ids.has(id)) this.trips.delete(id)
    const fresh = all.filter(({ id }) => !this.trips.has(id))
    for (const mark of fresh.sort((a, b) => a.born - b.born)) this.start(mark)
    this.watch()
  }

  /** All that can be seen, with where they are. */
  *swimming(): Generator<[Trip, Swimming]> {
    for (const trip of this.trips.values()) {
      const at = trip.at(this.age(trip))
      if (at?.seen) yield [trip, at]
    }
  }

  private age({ mark }: Trip) {
    return this.marks.age(mark) / 1000
  }

  private start(mark: Mark) {
    const way = TOYS[mark.sort] && this.streams.from(mark)
    // From a newer game, or from another map.
    if (!way) return
    const trip = new Trip(this.streams, mark, way),
      own = this.launched.findIndex(
        ({ sort, x, y }) => sort === mark.sort && x === mark.x && y === mark.y,
      )
    this.trips.set(mark.id, trip)
    if (own >= 0) {
      trip.mine = true
      this.launched.splice(own, 1)
    }
    const track = trackOf(way.course)
    if (!track || way.at > track.start || way.at < track.start - ZONE) return
    let race = this.races.find(({ go }) => go > mark.born)
    if (!race)
      this.races.push(
        (race = { go: mark.born + GATHER * 1000, trips: [] as Trip[] }),
      )
    trip.enter(race, track.start, track.finish)
    const left = GATHER - (mark.born + GATHER * 1000 - race.go) / 1000
    if (trip.mine) this.listener.entered(trip, left, race.trips.length - 1)
  }

  /** Tells of the start and of the player's toys that arrive. */
  private watch() {
    const { told, listener } = this
    this.races = this.races.filter((race) =>
      race.trips.some(({ mark }) => this.trips.has(mark.id)),
    )
    for (const race of this.races) {
      const since = this.marks.age(race.trips[0].mark) / 1000 - GATHER
      if (since < 0) continue
      if (!told.has(race)) {
        told.add(race)
        // Whoever comes later has missed it.
        if (since < 2) listener.started(race)
      }
      for (const trip of race.trips) {
        if (!trip.mine || told.has(trip) || since < trip.took) continue
        told.add(trip)
        if (since < trip.took + 5) listener.finished(trip)
      }
    }
  }
}

const tracks = new WeakMap<Course, { start: number; finish: number } | null>()

/** Where the race begins and ends on a course, if it leads along there. */
export function trackOf(course: Course) {
  let track = tracks.get(course)
  if (track === undefined) {
    const [start, finish] = [START, FINISH].map(([x, y]) =>
      course.find({ x: x * M, y: y * M }),
    )
    track =
      start.far < 3 * M && finish.far < 3 * M && start.at < finish.at
        ? { start: start.at, finish: finish.at }
        : null
    tracks.set(course, track)
  }
  return track
}

const startOf = (streams: Streams) =>
  streams.from({ x: START[0] * M, y: START[1] * M })

/** Is the stream of the race on this map? */
export function hasRace(map: GameMap) {
  const way = startOf(new Streams(map))
  return !!way && !!trackOf(way.course)
}

/** The two lines of the race: their middle, the water below, and what is on the sign. */
export function linesOf(streams: Streams) {
  const way = startOf(streams),
    track = way && trackOf(way.course)
  if (!track) return []
  return (['START', 'ZIEL'] as const).map((text, i) => {
    const at = i ? track.finish : track.start
    return { text, ...way.course.point(at), flow: way.course.flow(at) }
  })
}

/** Where the water is that a player reaches from the bank. */
export function reachOf(
  water: (x: number, y: number) => boolean,
  { x, y }: Point,
  [u, v]: readonly [number, number],
): Point | null {
  for (let far = 8; far <= 34; far += 2)
    for (const turn of [0, 0.4, -0.4, 0.8, -0.8]) {
      const a = Math.atan2(v, u) + turn,
        at = { x: x + Math.cos(a) * far, y: y + Math.sin(a) * far }
      // Not right at the edge
      if (
        water(at.x, at.y) &&
        water(at.x + Math.cos(a) * 4, at.y + Math.sin(a) * 4)
      )
        return at
    }
  return null
}
