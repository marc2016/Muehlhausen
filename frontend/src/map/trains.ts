import { faded } from './cast'
import type { Drive } from '../vehicles/drive'
import {
  HEADINGS,
  paintFromAbove,
  type Picture,
  prepare,
  trimmed,
} from '../vehicles/model'
import {
  CHIMNEY,
  FREIGHT,
  PASSENGER,
  STEAM,
  type Wagon,
} from '../vehicles/train'
import type { Paint } from '../gear/effects'
import { hash } from './art'
import type { Lamp } from './darkness'
import type { View } from './life'
import { type GameMap, type Item, M, type Point } from './map'
import { type Platform, onPlatform } from './station'
import type { Closing } from './rounds'
import type { Line as Route } from '../timetable/lines'

interface Train {
  wagons: Wagon[]
  /** Units per second. */
  speed: number
  long: number
}
const train = (wagons: Wagon[], speed: number): Train => ({
  wagons,
  speed,
  long: wagons.reduce((sum, w) => sum + w.long, 0),
})
const REGIO = train(PASSENGER, 240),
  GOODS = train(FREIGHT, 170),
  // Not longer than the freight train, and as fast: it takes its place.
  NOSTALGIC = train(STEAM, GOODS.speed)

/** So many seconds the regional train stands at the station. */
export const STAND = 14
/** It slows down and speeds up by so many units per second, each second. */
const BRAKE = 40

/**
 * How a train gets along its track: at an even speed, with a stop wherever its
 * front reaches one of `stops`, in order. Both functions only depend on the
 * time, so all players see the same.
 */
export class Run {
  readonly speed: number
  private readonly stops: number[]
  /** So long it brakes, and so far it gets meanwhile. */
  private readonly slow: number
  private readonly way: number

  constructor(speed: number, stops: number[] = []) {
    this.speed = speed
    this.stops = stops
    this.slow = speed / BRAKE
    this.way = (speed * this.slow) / 2
  }

  /** How far its front has come so many seconds after the start. */
  head(seconds: number): number {
    const { speed, slow } = this
    let even = seconds
    for (const stop of this.stops) {
      const t = even - stop / speed + slow / 2,
        on = t - slow - STAND
      if (t <= 0) break
      if (t < slow) return stop - (BRAKE * (slow - t) ** 2) / 2
      if (on <= 0) return stop
      if (on < slow) return stop + (BRAKE * on ** 2) / 2
      even -= slow + STAND
    }
    return even * speed
  }

  /** When its front reaches a place on the track, or leaves it at a stop. */
  time(head: number): number {
    const { speed, slow, way } = this
    let late = 0
    for (const stop of this.stops) {
      const there = late + stop / speed + slow / 2
      if (head <= stop - way) break
      if (head < stop) return there - Math.sqrt((2 * (stop - head)) / BRAKE)
      if (head < stop + way)
        return there + STAND + Math.sqrt((2 * (head - stop)) / BRAKE)
      late += slow + STAND
    }
    return late + head / speed
  }
}

/** After so many seconds the timetable begins again. */
export const PERIOD = 240
/** Behind the two through tracks follow the loops, and then the ways to and from Hamm. */
const SMALL = 2,
  LARGE = 3,
  BACK = 4,
  FROM_HAMM = 5,
  TO_HAMM = 6,
  // The way of one train: from Unna to Mühlhausen, and back.
  TO_VILLAGE = 7,
  TO_UNNA = 8

interface Line {
  train: Train
  /** Its track. With several it runs along one after the other, and turns round at the end of each. */
  track: number | number[]
  /** When it starts, in seconds after the timetable begins. */
  at: number
  /** In one of `SELDOM` periods, this one, the steam train comes instead. */
  steam?: number
}
const SELDOM = 4
/**
 * When which train starts on which track. The regional trains take players
 * along, so they never leave the map: each goes round a loop once per period,
 * or to Unna and back.
 * The others come in from outside and leave again.
 * The times keep all trains more than half a minute apart wherever their tracks
 * meet or cross; the tests check this.
 */
const TIMETABLE: Line[] = [
  { train: REGIO, track: SMALL, at: 0 },
  { train: REGIO, track: LARGE, at: 190 },
  { train: REGIO, track: BACK, at: 87 },
  { train: GOODS, track: 0, at: 1, steam: 1 },
  // It comes from Unna now, so much earlier that it is in Mühlhausen at the same time as before.
  { train: GOODS, track: 1, at: -15, steam: 3 },
  { train: GOODS, track: FROM_HAMM, at: 206 },
  { train: GOODS, track: TO_HAMM, at: 94 },
  { train: REGIO, track: [TO_VILLAGE, TO_UNNA], at: 125 },
]

/** Half the width of a wagon, and what stays free beside it. */
const SIDE = 13
/** So many seconds before the front arrives, everyone gets off the track. */
const JUMP = 0.12
/** How fast people and vehicles are moved aside at the least. */
const PUSH = 170
/** A crossing is closed so many seconds before and after a train. */
const LEEWAY = 1.5
/** Bogies are so far from the ends of a wagon. */
const BOGIE = 15
/** A train whistles so many seconds before a crossing or the player. */
const WARNING = 2.5
/** The post does not cross the track so many seconds before a train. */
const CLOSING = 6
/** At a crossing the trains on a track so near count too. */
const BESIDE = 62
/** Only what is so near to a track has to do with its trains, whatever its size. */
const NEARBY = 200
/** Squares of this size tell quickly what is far from a track. */
const SQUARE = 256
/** Twice as fine as one pixel at the end of a wagon needs. */
const FINE = 8
/** A steam engine puffs each time it has come so far. */
const PUFF = 56
/** Its brakes are heard below this part of its speed. */
const SQUEALS = 0.35
/** Its smoke is made of small clouds so far apart, which last so many seconds. */
const CLOUD = 13
const DRIFT = 2.6
/** So many pictures are kept, and so far outside the view they are prepared. */
const KEPT = 40
const AHEAD = 260
/** What touches the bridge is drawn above its deck. */
const BRIDGE = 1e6 + 1

/** A part of the track from one bend to the next. */
interface Piece {
  x: number
  y: number
  /** The direction. */
  u: number
  v: number
  /** Where it begins along the track, and its length. */
  at: number
  long: number
}

export class Track {
  readonly pieces: Piece[] = []
  readonly long: number

  /** Does its end lead back to its start? */
  readonly round: boolean
  /** The squares that reach near the track. */
  private readonly squares = new Set<number>()

  constructor(line: Point[], round = false) {
    this.round = round
    let at = 0
    if (round) line = [...line, line[0]]
    for (let i = 1; i < line.length; i++) {
      const [x, y] = line[i - 1].map((n) => n * M),
        [a, b] = line[i].map((n) => n * M),
        long = Math.hypot(a - x, b - y)
      if (!long) continue
      this.pieces.push({ x, y, u: (a - x) / long, v: (b - y) / long, at, long })
      at += long
      this.surround(this.pieces.at(-1)!)
    }
    this.long = at
  }

  private surround({ x, y, u, v, long }: Piece) {
    const steps = Math.ceil(long / SQUARE),
      reach = NEARBY + SQUARE / 2,
      square = (n: number) => Math.floor(n / SQUARE)
    for (let i = 0; i <= steps; i++) {
      const a = x + (u * long * i) / steps,
        b = y + (v * long * i) / steps
      for (let c = square(a - reach); c <= square(a + reach); c++)
        for (let d = square(b - reach); d <= square(b + reach); d++)
          this.squares.add(c * 1e4 + d)
    }
  }

  /**
   * May this place be near the track? It is asked for every vehicle in every
   * frame, so it does not look at the pieces of the track. Whatever is within
   * `NEARBY` is, and some places a bit further away.
   */
  nearby(x: number, y: number): boolean {
    return this.squares.has(
      Math.floor(x / SQUARE) * 1e4 + Math.floor(y / SQUARE),
    )
  }

  /** The point so far along the track. */
  point(at: number): [number, number] {
    if (this.round) at -= Math.floor(at / this.long) * this.long
    const p =
        this.pieces.find((q) => at < q.at + q.long) ?? this.pieces.at(-1)!,
      far = at - p.at
    return [p.x + p.u * far, p.y + p.v * far]
  }

  /** The same place as seen from a train there: on a loop it may be rounds ahead. */
  seen(at: number, from: number): number {
    return this.round
      ? at + Math.round((from - at) / this.long) * this.long
      : at
  }

  /** The nearest place on the track, and how far to the right of it (x, y) is. */
  locate(x: number, y: number) {
    let best = { at: 0, across: Infinity, u: 1, v: 0 },
      least = Infinity
    for (const p of this.pieces) {
      const dx = x - p.x,
        dy = y - p.y,
        along = Math.max(0, Math.min(p.long, dx * p.u + dy * p.v)),
        u = dx - along * p.u,
        v = dy - along * p.v,
        far = u * u + v * v
      if (far >= least) continue
      least = far
      best = {
        at: p.at + along,
        across: dy * p.u - dx * p.v,
        u: p.u,
        v: p.v,
      }
    }
    return { ...best, far: Math.sqrt(least) }
  }
}

/** How fast a train gets so far within one period, with its stops. */
export function pace(long: number, stops: number): number {
  const left = PERIOD - stops * STAND
  return stops
    ? ((left - Math.sqrt(left ** 2 - (4 * stops * long) / BRAKE)) * BRAKE) /
        (2 * stops)
    : long / PERIOD
}

/**
 * Is the place surely further than `reach` from the train, measured along its
 * track? As the crow flies it is never further than along the track.
 */
const away = (run: Running, x: number, y: number, reach: number) => {
  // Asked for every vehicle in every frame, so without a root.
  const dx = x - run.x,
    dy = y - run.y,
    far = run.train.long + reach
  return dx * dx + dy * dy > far * far
}

/** A train on its way; `head` is its front, along the track. */
interface Running {
  key: string
  train: Train
  track: Track
  head: number
  /** Where its front is on the map, and how far it gets before a crossing closes. */
  x: number
  y: number
  ahead: number
  /** Where its front will be after so many more seconds. */
  soon: (seconds: number) => number
  /** From 0, standing, to 1 at full speed. */
  pace: number
  warned: boolean
}

/**
 * A part of the way of a train, on one track. Where the next part begins it
 * turns round: what was its end is now its front.
 */
interface Leg {
  track: Track
  /** The number of this track. */
  n: number
  run: Run
  /** It begins so many seconds after the start of the train, and `run` after so many. */
  from: number
  skip: number
}

/** Where a train of the timetable stops. */
interface Halt {
  /** The station, without the word for it. */
  name: string
  platform: Platform
  /** The track on which it leaves. */
  track: Track
  /** Its front stands there, along the track, */
  head: number
  /** from then on, in seconds after the start of the train. */
  at: number
  /** So far it is from here to the next stop. */
  far: number
}

/** A place in a train: which of the timetable, and so far behind its front. */
export interface Seat {
  readonly line: number
  readonly behind: number
  /** How often the train had turned round when somebody took this seat. */
  readonly turns: number
}

/** A train that leaves a station. */
export interface Departure {
  /** Where it stops next, or where it turns round after that. */
  to: string
  /** So many seconds from now. */
  seconds: number
}

/** A stop of a train at a station, the last one or the one of this moment. */
export interface Call {
  platform: Platform
  to: string
  /** So many seconds ago it came to a stop. */
  since: number
  /** The number of this stop since the beginning of time. */
  round: number
}

/** The doors close so many seconds before a train leaves. */
const SHUT = 0.5
/** News of others may be so old that they are this far behind their place, in units. */
const LATE = 110
/** Whoever is so near to the middle of the track is in the train. */
const MIDDLE = 4

/** A person, or a vehicle with its size and direction. */
export interface Part {
  x: number
  y: number
  angle?: number
  size?: Drive
}

/** Where a part reaches from its middle, seen in the direction (u, v). */
export function reach({ angle = 0, size }: Part, u: number, v: number) {
  if (!size) return [6, 6]
  const c = Math.abs(Math.cos(angle) * u + Math.sin(angle) * v),
    s = Math.abs(Math.sin(angle) * u - Math.cos(angle) * v),
    a = size.length / 2,
    b = size.width / 2
  return [c * a + s * b, s * a + c * b]
}

/**
 * A step to one of two sides, given as ways to the right of the direction
 * (u, v). It goes to the nearer side where there is room.
 */
export function sidestep(
  sides: [number, number],
  u: number,
  v: number,
  seconds: number,
  free: (dx: number, dy: number) => boolean,
): [number, number] | null {
  for (const way of sides.sort((a, b) => Math.abs(a) - Math.abs(b)))
    for (let more = 0; more <= 64; more += 8) {
      const whole = way + Math.sign(way) * more
      if (!free(-v * whole, u * whole)) continue
      const step = Math.max(PUSH, Math.abs(whole) / JUMP) * seconds,
        now = Math.sign(whole) * Math.min(Math.abs(whole), step)
      return [-v * now, u * now]
    }
  return null
}

/** Where the middle of each wagon is, if it is on the map. */
function placed({
  track,
  head,
  train,
}: Pick<Running, 'track' | 'head' | 'train'>) {
  let front = head
  return train.wagons.flatMap((wagon, i) => {
    const middle = front - wagon.long / 2,
      bogie = wagon.long / 2 - BOGIE
    front -= wagon.long
    if (!track.round && (middle < 0 || middle > track.long)) return []
    const [a, b] = track.point(middle + bogie),
      [c, d] = track.point(middle - bogie)
    return {
      i,
      wagon,
      x: (a + c) / 2,
      y: (b + d) / 2,
      angle: Math.atan2(b - d, a - c),
    }
  })
}

/**
 * The trains on the railway line. Where they are follows from the time alone,
 * so that all players see the same.
 */
export class Trains {
  running: Running[] = []
  /** Where a train whistles in this moment. */
  whistles: { x: number; y: number; steam: boolean }[] = []
  /** Where a steam engine puffs in this moment. */
  puffs: { x: number; y: number }[] = []
  /** Where a train brakes hard in this moment, and where one has just come to a stand. */
  brakes: { x: number; y: number; stands: boolean }[] = []
  private time = NaN
  private readonly map: GameMap
  private readonly tracks: Track[]
  /** Where streets cross each track on the level, along it. */
  private readonly crossings: number[][]
  /** How each train of the timetable gets along, part by part. */
  private readonly ways: Leg[][]
  /** Where each of them stops. */
  private readonly halts: Halt[][]
  private readonly pictures = new Map<string, Picture>()
  /** The identity of each wagon for the scene. */
  private readonly ids = new Map<string, object>()

  constructor(map: GameMap) {
    this.map = map
    // The two through tracks come first; the sidings have no trains.
    const { rails, loops = [], through = [], shuttle = [] } = map.world
    this.tracks = [
      ...rails.slice(0, SMALL).map((line) => new Track(line)),
      ...loops.map((line) => new Track(line, true)),
      ...[...through, ...shuttle].map((line) => new Track(line)),
    ]
    this.crossings = this.tracks.map((track) => this.crossed(track))
    this.ways = []
    this.halts = []
    for (const { train, track: n } of TIMETABLE) {
      const turns = Array.isArray(n),
        parts = (turns ? n : [n])
          .filter((n) => this.tracks[n])
          .map((n) => {
            const track = this.tracks[n]
            return {
              n,
              track,
              stops: turns || track.round ? this.stops(track, train) : [],
            }
          }),
        // The last stop of a part is the first one of the next.
        ways = parts.map(({ track, stops }) =>
          turns ? stops.at(-1)!.head - stops[0].head : track.long,
        ),
        count = parts.reduce(
          (sum, { stops }) => sum + stops.length - (turns ? 1 : 0),
          0,
        ),
        speed =
          turns || parts[0]?.track.round
            ? pace(
                ways.reduce((sum, way) => sum + way, 0),
                count,
              )
            : train.speed,
        legs: Leg[] = [],
        halts: Halt[] = []
      // It turns round in the middle of the time that it stands.
      let from = turns ? STAND / 2 : 0
      for (const { n, track, stops } of parts) {
        const run = new Run(
            speed,
            stops.map(({ head }) => head),
          ),
          // At the stop itself `time` tells when it leaves.
          skip = turns ? run.time(stops[0].head) - STAND / 2 : 0
        legs.push({ n, track, run, from, skip })
        stops.slice(0, turns ? -1 : undefined).forEach((stop, i) => {
          const next = stops[i + 1]?.head ?? stops[0].head + track.long
          halts.push({
            ...stop,
            track,
            at: from - skip + run.time(stop.head) - STAND,
            far: next - stop.head,
          })
        })
        if (turns) from += run.time(stops.at(-1)!.head) - STAND / 2 - skip
      }
      this.ways.push(legs)
      this.halts.push(halts)
    }
  }

  /** Where a train stops on a track: its middle at the middle of each platform. */
  private stops(track: Track, train: Train) {
    return (this.map.world.platforms ?? [])
      .map((platform) => {
        const [x0, y0, x1, y1] = platform,
          x = ((x0 + x1) / 2) * M,
          y = ((y0 + y1) / 2) * M
        return { platform, x, y, ...track.locate(x, y) }
      })
      .filter(({ far }) => far < M)
      .map(({ platform, x, y, at }) => ({
        platform,
        name: this.station(x, y),
        head: at + train.long / 2,
      }))
      .sort((a, b) => a.head - b.head)
  }

  /** The name of the nearest station. */
  station(x: number, y: number) {
    let name = '',
      near = Infinity
    for (const p of this.map.world.places ?? []) {
      const far = Math.hypot(p.x * M - x, p.y * M - y)
      if (!p.name.startsWith('Bahnhof ') || far >= near) continue
      near = far
      name = p.name.slice('Bahnhof '.length)
    }
    return name
  }

  /** So many seconds ago a train of the timetable started last. */
  private since(line: number, time = this.time) {
    const all = time - TIMETABLE[line].at
    return all - Math.floor(all / PERIOD) * PERIOD
  }

  /**
   * On which part of its way a train of the timetable is so many seconds after
   * its start, and for how long in the time of that part's `run`.
   */
  private place(line: number, since: number) {
    const legs = this.ways[line],
      leg = legs.findLast(({ from }) => from <= since),
      // Before the first part begins, it still stands at the end of the last one.
      { from, skip } = leg ?? legs.at(-1)!
    return {
      leg: leg ?? legs.at(-1)!,
      seconds: skip + since - from + (leg ? 0 : PERIOD),
    }
  }

  /** How often a train of the timetable has turned round. */
  private turns(line: number): number {
    const legs = this.ways[line],
      since = this.since(line)
    if (legs.length < 2) return 0
    const round = Math.round((this.time - TIMETABLE[line].at - since) / PERIOD)
    return round * legs.length + legs.filter(({ from }) => from <= since).length
  }

  /** The station where a train of the timetable stops after this one. */
  private after(line: number, halt: Halt): string {
    const halts = this.halts[line]
    return halts[(halts.indexOf(halt) + 1) % halts.length].name
  }

  /** Where a train goes from a station: to the next one, or to the end of its line. */
  private goal(line: number, halt: Halt): string {
    const { length } = this.ways[line]
    if (length < 2) return this.after(line, halt)
    const halts = this.halts[line],
      // It turns round where its track ends.
      turn = halts.findIndex(
        ({ track }, i) => i > halts.indexOf(halt) && track !== halt.track,
      )
    return halts[Math.max(0, turn)].name
  }

  /** The station at whose platform somebody stands. */
  at({ x, y }: Part): string | null {
    for (const halts of this.halts)
      for (const { platform, name } of halts)
        if (onPlatform(platform, x, y)) return name
    return null
  }

  /** The next trains that leave a station, the first one first. */
  departures(name: string): Departure[] {
    return this.halts
      .flatMap((halts, line) =>
        halts.flatMap((halt): Departure[] => {
          if (halt.name !== name) return []
          const left = halt.at + STAND - this.since(line)
          return [
            {
              to: this.goal(line, halt),
              seconds: left > 0 ? left : left + PERIOD,
            },
          ]
        }),
      )
      .sort((a, b) => a.seconds - b.seconds)
  }

  /** The last stop of each train that stops at a station. */
  calls(name: string): Call[] {
    // Before the first update nobody knows the time.
    if (Number.isNaN(this.time)) return []
    return this.halts.flatMap((halts, line) =>
      halts.flatMap((halt): Call[] => {
        if (halt.name !== name) return []
        const late = this.since(line) - halt.at,
          since = late - Math.floor(late / PERIOD) * PERIOD
        return [
          {
            platform: halt.platform,
            to: this.goal(line, halt),
            since,
            round: Math.round(
              (this.time - TIMETABLE[line].at - halt.at - since) / PERIOD,
            ),
          },
        ]
      }),
    )
  }

  /** The lines that take people along. `time` tells the seconds as for `update`. */
  lines(time: () => number): Route[] {
    let name = 0
    return this.halts.flatMap((halts, line): Route[] => {
      if (!halts.length) return []
      const half = TIMETABLE[line].train.long / 2,
        spot = (track: Track, at: number) => {
          const [x, y] = track.point(at)
          return { x, y }
        }
      name++
      return [
        {
          name: `${name}`,
          returns: this.ways[line].length > 1,
          stops: halts.map(({ name, track, head }) => ({
            name,
            ...spot(track, head - half),
          })),
          legs: halts.map(({ track, head, far }) => {
            const steps = Math.ceil(far / (8 * M))
            return Array.from({ length: steps + 1 }, (_, n) =>
              spot(track, head - half + (far * n) / steps),
            )
          }),
          now: () => {
            const since = this.since(line, time()),
              { leg: way, seconds } = this.place(line, since),
              // Before its first stop it has come from the last one.
              last = halts.findLastIndex(({ at }) => at <= since),
              leg = last < 0 ? halts.length - 1 : last,
              { track, head, far } = halts[leg],
              // Where it turns round it stands at the end of another track first.
              gone =
                way.track === track
                  ? way.run.head(seconds) - head + (last < 0 ? track.long : 0)
                  : 0
            return {
              seconds: halts.map(({ at }) => {
                const left = at + STAND - since
                return left > 0 ? left : left + PERIOD
              }),
              here: halts.map(({ at }) => since >= at && since < at + STAND),
              on: [{ leg, part: Math.max(0, Math.min(1, gone / far)) }],
            }
          },
        },
      ]
    })
  }

  /** The seat in the train that stands beside somebody on the platform. */
  boards(man: Part): (Seat & { to: string }) | null {
    for (const [line, halts] of this.halts.entries())
      for (const halt of halts) {
        if (
          !this.stands(line, halt) ||
          !onPlatform(halt.platform, man.x, man.y)
        )
          continue
        const { train } = TIMETABLE[line],
          { leg, seconds } = this.place(line, this.since(line)),
          behind = leg.run.head(seconds) - leg.track.locate(man.x, man.y).at
        if (behind < 0 || behind > train.long) continue
        let from = 0
        for (const { long } of train.wagons) {
          if (behind <= from + long)
            return {
              line,
              behind: from + long / 2,
              turns: this.turns(line),
              to: this.goal(line, halt),
            }
          from += long
        }
      }
    return null
  }

  private stands(line: number, { at }: Halt) {
    const since = this.since(line)
    return since >= at && since < at + STAND - SHUT
  }

  /** Where somebody in a train is now, and how fast it goes in units per second. */
  ride({ line, behind, turns }: Seat) {
    const {
        leg: { track, run },
        seconds,
      } = this.place(line, this.since(line)),
      // After an odd number of turns the front is the other end.
      back = (this.turns(line) - turns) % 2,
      at =
        run.head(seconds) -
        (back ? TIMETABLE[line].train.long - behind : behind),
      // As the wagons are placed: between the bogies, also in curves.
      reach = REGIO.wagons[0].long / 2 - BOGIE,
      [a, b] = track.point(at + reach),
      [c, d] = track.point(at - reach)
    return {
      x: (a + c) / 2,
      y: (b + d) / 2,
      speed: (run.head(seconds + 0.05) - run.head(seconds - 0.05)) / 0.1,
    }
  }

  /** The station where a train stands with its doors open, or else its next one. */
  stop({ line }: Seat): { name: string; open: boolean } {
    const halts = this.halts[line],
      since = this.since(line),
      now = halts.find((halt) => this.stands(line, halt)),
      next = halts.find(({ at }) => at > since) ?? halts[0]
    return {
      name: (now ?? next).name,
      open: !!now,
    }
  }

  /** The place on the platform beside a seat, if the train stands there. */
  exit(
    seat: Seat,
    free: (x: number, y: number) => boolean,
  ): { x: number; y: number } | null {
    const halt = this.halts[seat.line].find((h) => this.stands(seat.line, h))
    if (!halt) return null
    const { x, y } = this.ride(seat),
      [x0, y0, x1, y1, side] = halt.platform,
      slope = (y1 - y0) / (x1 - x0)
    // Away from the edge first, then along the platform.
    for (let along = 0; along <= 160; along += 8)
      for (const way of along ? [1, -1] : [1])
        for (const deep of [22, 28, 34]) {
          const p = {
            x: x + along * way,
            y: y + slope * along * way + side * deep,
          }
          if (onPlatform(halt.platform, p.x, p.y) && free(p.x, p.y)) return p
        }
    return null
  }

  /** Is somebody at this place in a passenger train? Others would be moved aside. */
  carries(x: number, y: number): boolean {
    return this.running.some(({ track, train, head }) => {
      if (train !== REGIO || !track.nearby(x, y)) return false
      const { at, far } = track.locate(x, y),
        behind = head - track.seen(at, head - train.long / 2)
      return far < MIDDLE && behind > -LATE / 4 && behind < train.long + LATE
    })
  }

  /** `time` is in seconds and the same for all players. */
  update(time: number, player: Part | null) {
    const passed = time - this.time,
      before = new Map(this.running.map((r) => [r.key, r]))
    this.time = time
    this.whistles = []
    this.puffs = []
    this.brakes = []
    this.running = []
    for (const [i, { train: usual, at, steam }] of TIMETABLE.entries()) {
      if (!this.ways[i].length) continue
      const now = Math.floor((time - at) / PERIOD),
        stays = this.halts[i].length > 0
      // A train from one end of the map to the other may still be on its way when the next one starts.
      for (const round of stays ? [now] : [now - 1, now]) {
        const {
            leg: { n, track, run: way },
            seconds: since,
          } = this.place(i, time - at - round * PERIOD),
          train = round % SELDOM === steam ? NOSTALGIC : usual,
          soon = (seconds: number) => way.head(since + seconds),
          head = soon(0)
        if (!track.round && head - train.long > track.long) continue
        // At each turn another end goes ahead, so the wagons are others.
        const key = `${i},${this.ways[i].length > 1 ? this.turns(i) : round}`,
          last = before.get(key),
          pace = (soon(0.05) - soon(-0.05)) / 0.1 / way.speed,
          [x, y] = track.point(head),
          run: Running = {
            key,
            train,
            track,
            head,
            x,
            y,
            ahead: soon(CLOSING) - head,
            soon,
            pace,
            warned: last?.warned ?? false,
          }
        this.running.push(run)
        // After a pause, as inside a house, nothing is made up for.
        if (!last || passed > 1) continue
        const then = soon(WARNING)
        for (const [limit, stands] of [
          [SQUEALS, false],
          [0.01, true],
        ] as const)
          if (stays && last.pace > limit && pace <= limit) {
            const [x, y] = track.point(head - train.long / 2)
            this.brakes.push({ x, y, stands })
          }
        let whistle = this.crossings[n].some(
          (c) =>
            track.seen(c, then) > last.soon(WARNING) &&
            track.seen(c, then) <= then,
        )
        if (player && !run.warned && !this.below(player)) {
          const { at, far } = track.locate(player.x, player.y),
            on = track.seen(at, head)
          if (far < SIDE + 4 && on > head && on < then)
            whistle = run.warned = true
        }
        if (whistle) {
          const [x, y] = track.point(head)
          this.whistles.push({ x, y, steam: train === NOSTALGIC })
        }
        if (
          train === NOSTALGIC &&
          Math.floor(head / PUFF) > Math.floor(last.head / PUFF)
        )
          this.puffs.push({ x, y })
      }
    }
  }

  /** Does a train pass this place on the street soon, or right now? */
  closed(x: number, y: number): boolean {
    // Most of the time no train is anywhere near; that is quick to tell.
    if (
      this.running.every((run) =>
        away(run, x, y, Math.max(40, run.ahead) + BESIDE + 20),
      )
    )
      return false
    const on = (t: Track) => t.nearby(x, y) && t.locate(x, y).far <= SIDE + 9
    if (!this.tracks.some(on) || this.below({ x, y })) return false
    return this.running.some(({ track, head, soon, train }) => {
      const { at, far } = track.locate(x, y),
        on = track.seen(at, head)
      return far < BESIDE && on > head - train.long - 40 && on < soon(CLOSING)
    })
  }

  /** When trains are at each level crossing, within the timetable. */
  closings(): Closing[] {
    const out: Closing[] = []
    this.crossings.forEach((list, n) => {
      for (const c of list) {
        const [x, y] = this.tracks[n].point(c),
          busy = TIMETABLE.flatMap(({ at, train }, i): [number, number][] =>
            this.ways[i]
              .filter((leg) => leg.n === n)
              .map(({ run, from, skip }) => [
                at + from - skip + run.time(c) - LEEWAY,
                at + from - skip + run.time(c + train.long) + LEEWAY,
              ]),
          ),
          // The other track of the same crossing
          same = out.find((o) => Math.hypot(o.x - x, o.y - y) < 12 * M)
        if (!same) {
          out.push({ x, y, busy, period: PERIOD })
          continue
        }
        same.x = (same.x + x) / 2
        same.y = (same.y + y) / 2
        same.busy.push(...busy)
      }
    })
    return out
  }

  /** How far the nearest train is, and in which direction along x. */
  near({ x, y }: Part): { far: number; dx: number; pace: number } | null {
    let best: { far: number; dx: number; pace: number } | null = null
    for (const { track, head, train, pace } of this.running) {
      const { at } = track.locate(x, y),
        on = track.seen(at, head - train.long / 2),
        [a, b] = track.point(
          track.round
            ? Math.max(head - train.long, Math.min(head, on))
            : Math.max(0, head - train.long, Math.min(head, track.long, on)),
        ),
        far = Math.hypot(a - x, b - y)
      if (!best || far < best.far) best = { far, dx: a - x, pace }
    }
    return best
  }

  /** Is a train so near that something here may have to get out of its way? */
  busy(x: number, y: number): boolean {
    return this.running.some((run) => !away(run, x, y, 2 * NEARBY))
  }

  /**
   * How far something on a track has to move in these `seconds` to get out of
   * the way of a train. Its parts move together. `free` tells if there is room
   * at the end of the way.
   */
  aside(
    parts: Part[],
    seconds: number,
    free: (dx: number, dy: number) => boolean,
  ): [number, number] | null {
    const { x, y } = parts[0]
    if (!this.tracks.some((t) => t.nearby(x, y)) || this.below(parts[0]))
      return null
    for (const run of this.running) {
      const { track, head, soon, train } = run
      if (!track.nearby(x, y) || away(run, x, y, 2 * NEARBY)) continue
      const { u, v, far } = track.locate(x, y)
      if (far > NEARBY) continue
      // The part nearest to each side of the track, and to the train's ends.
      let left = Infinity,
        right = -Infinity,
        rear = Infinity,
        front = -Infinity
      for (const part of parts) {
        const { at: place, across } = track.locate(part.x, part.y),
          at = track.seen(place, head - train.long / 2),
          [a, b] = reach(part, u, v)
        left = Math.min(left, across - b)
        right = Math.max(right, across + b)
        rear = Math.min(rear, at - a)
        front = Math.max(front, at + a)
      }
      if (
        rear > soon(JUMP) ||
        front < head - train.long ||
        left >= SIDE ||
        right <= -SIDE
      )
        continue
      const way = sidestep([SIDE - left, -SIDE - right], u, v, seconds, free)
      if (way) return way
    }
    return null
  }

  /** The headlights in front, and the light behind the windows. */
  lamps(): Lamp[] {
    return this.running.flatMap((run) =>
      placed(run).flatMap(({ i, wagon, x, y, angle }): Lamp[] => {
        const at = (along: number, up: number) => ({
            x: x + Math.cos(angle) * along,
            y: y + Math.sin(angle) * along - up,
          }),
          out: Lamp[] = []
        if (i === 0)
          out.push({
            ...at(wagon.long / 2 - 4, 8),
            size: 260,
            strength: 1,
            angle,
          })
        // Only people need light; coal does not.
        if (PASSENGER.includes(wagon) || STEAM.indexOf(wagon) > 1)
          for (const along of [-42, -14, 14, 42])
            out.push({ ...at(along, 8), size: 40, strength: 0.7 })
        return out
      }),
    )
  }

  /**
   * The smoke of the steam engines in this part of the map. Each cloud stays
   * where the chimney was, rises and fades.
   */
  smoke(view: View, paint: Paint) {
    for (const { train, track, head } of this.running) {
      if (train !== NOSTALGIC) continue
      const chimney = head - train.wagons[0].long / 2 + CHIMNEY.along,
        [a, b] = track.point(chimney)
      if (
        a < view.x - 500 ||
        a > view.x + view.w + 500 ||
        b < view.y - 500 ||
        b > view.y + view.h + 500
      )
        continue
      const last = Math.floor(chimney / CLOUD)
      // The oldest ones first, so that the fresh ones are above them.
      for (let i = Math.ceil((DRIFT * train.speed) / CLOUD); i >= 0; i--) {
        const n = last - i,
          age = (chimney - n * CLOUD) / train.speed / DRIFT
        if (n < 0 || n * CLOUD > track.long || age >= 1) continue
        const [x, y] = track.point(n * CLOUD),
          luck = hash(n, 5),
          size = 7 + age * 26 + luck * 5,
          left = x + (luck - 0.5) * 18 * age + 14 * age - size / 2,
          top = y - CHIMNEY.up - size / 2 - 58 * age ** 0.7,
          colour = n % 3 ? (n % 3 > 1 ? 0xe9e6ea : 0xd2ced6) : 0xb5b0bc,
          alpha = 0.8 * (1 - age)
        // Two boxes look rounder than one.
        paint(left, top + size / 5, size, (size * 3) / 5, colour, alpha)
        paint(left + size / 5, top, (size * 3) / 5, size, colour, alpha)
      }
    }
  }

  /** The wagons in this part of the map. */
  view(view: View): Item[] {
    const items: Item[] = []
    let ready = true
    for (const { key, track, head, train } of this.running) {
      for (const { i, wagon, x, y, angle } of placed({ track, head, train })) {
        const far =
          Math.max(
            view.x - x,
            x - view.x - view.w,
            view.y - y,
            y - view.y - view.h,
          ) - wagon.long
        if (far > AHEAD) continue
        const all = HEADINGS * FINE,
          turn = angle / (Math.PI * 2),
          heading = (Math.round(turn * all) + all) % all
        // Those that only come later are drawn one by one.
        if (far > 0 && !ready) continue
        if (!this.pictures.has(this.name(wagon, heading))) {
          ready = false
          if (far > 0 && !prepare(wagon.model, performance.now() + 4)) continue
        }
        const p = this.picture(wagon, heading)
        if (far > 0) continue
        const name = `${key},${i}`
        let id = this.ids.get(name)
        if (!id) this.ids.set(name, (id = {}))
        items.push({
          id,
          c: p.canvas,
          x: x - p.dx,
          y: y - p.dy,
          base: this.onBridge(x, y, wagon.long / 2) ? BRIDGE + y / 1e4 : y,
        })
      }
    }
    for (const name of this.ids.keys())
      if (!this.running.some(({ key }) => name.startsWith(`${key},`)))
        this.ids.delete(name)
    return items
  }

  private onBridge(x: number, y: number, reach: number) {
    return this.map.world.railBridges.some(
      ([a, b, north, south]) =>
        x > a * M - reach &&
        x < b * M + reach &&
        (north === undefined
          ? // The loop passes the same street far away from the bridge.
            this.tracks.slice(0, SMALL).some((t) => t.locate(x, y).far < 40 * M)
          : y > (north - 8) * M && y < (south! + 8) * M),
    )
  }

  /** On the street below the bridge? */
  private below({ x, y }: Part) {
    return this.onBridge(x, y, 0)
  }

  private crossed(track: Track) {
    const out: number[] = []
    for (const lines of Object.values(this.map.world.streets))
      for (const line of lines)
        for (let i = 1; i < line.length; i++) {
          const [x, y] = line[i - 1].map((n) => n * M),
            [a, b] = line[i].map((n) => n * M)
          for (const p of track.pieces) {
            // How far both ends of the street are to the right of the track
            const from = (y - p.y) * p.u - (x - p.x) * p.v,
              to = (b - p.y) * p.u - (a - p.x) * p.v
            if (from * to > 0 || from === to) continue
            const part = from / (from - to),
              q = { x: x + (a - x) * part, y: y + (b - y) * part },
              far = (q.x - p.x) * p.u + (q.y - p.y) * p.v
            // An end that lies on the track belongs to one of two parts only.
            if (part < 1 && far >= 0 && far < p.long && !this.below(q))
              out.push(p.at + far)
          }
        }
    return out
  }

  private name = ({ model }: Wagon, heading: number) =>
    `${PASSENGER.concat(FREIGHT, STEAM).findIndex((w) => w.model === model)},${heading}`

  private picture(wagon: Wagon, heading: number) {
    const name = this.name(wagon, heading),
      kept = this.pictures.get(name),
      at = heading / FINE,
      p =
        (kept && !faded(kept) ? kept : undefined) ??
        trimmed(paintFromAbove(wagon.model, at, wagon.colours), wagon.model, at)
    // The one used last is at the end.
    this.pictures.delete(name)
    this.pictures.set(name, p)
    if (this.pictures.size > KEPT)
      this.pictures.delete(this.pictures.keys().next().value!)
    return p
  }
}
