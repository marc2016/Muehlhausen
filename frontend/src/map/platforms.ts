import { hash } from './art'
import { roomy, type Spot } from './footway'
import type { Life, View } from './life'
import { type GameMap, M } from './map'
import type { Place } from './outings'
import type { Passer } from './passers'
import type { Platform } from './station'
import { type Call, STAND, type Trains } from './trains'

// The villagers at the small stations: they wait on the platforms, get into the trains
// and come back with them. The station of Unna has travellers of its own.

const TOWN = 'Unna'
/** So near to the view people are on a platform, and so far away no more. */
const NEAR = 27 * M
const FAR = 40 * M
/** From so far away people walk to the train. */
const REACH = 700 * M
/** So many doors around a station are asked who comes home by train. */
const ASKED = 120
/** So far from the middle of the track people walk along the platform. */
const BEHIND = 22
/** There they get in and out. Nearer to it the train would push them aside. */
const EDGE = 19.5
/** The doors of a train, and where people wait, beside the middle of the platform. */
const DOORS = [-149, -101, -24, 24, 101, 149]
const PLACES = [
  -121, 62, -52, 118, 8, -88, 92, 34, -150, 145, -22, -170, 170, 48, -70,
]
const ROOM = 8
/** At either end of a platform people may come onto it. */
const ENDS = [-200, 200]
/** So many wait on a platform by day, and so many get out of a train, at the most. */
const WAIT = 4
const OUT = 3
/** People get in so many seconds after the train has come, and then no more. */
const OPEN = 2.5
const SHUT = STAND - 1
/** The first one gets out after so many seconds, and the next ones after that. */
const FIRST = 0.8
const NEXT = 0.9
/** In each so many seconds one more may set out for the train. */
const EVERY = 4

/** One platform, and who is there. */
interface Stand {
  station: string
  platform: Platform
  /** Where people may come onto it. */
  ends: Spot[]
  /** How many of its ends have been looked at, and the better one. */
  tried: number
  entry: Place | null
  /** Where there is room to wait. */
  spots: Spot[]
  waiting: Passer[]
  /** The numbers of the doors from which people come here. */
  homes: number[] | null
  awake: boolean
  /** A train is here; so many people get out of it, and so many have. */
  here: boolean
  many: number
  out: number
  /** The ways from the doors of a train to the end of the platform. */
  ways: Map<number, Spot[] | null>
}

const outside = (view: View, { x, y }: Spot) =>
  Math.max(view.x - x, x - view.x - view.w, view.y - y, y - view.y - view.h)

const long = (way: Spot[]) =>
  way
    .slice(1)
    .reduce((sum, p, i) => sum + Math.hypot(p.x - way[i].x, p.y - way[i].y), 0)

/** A place on a platform, `along` from its middle and `off` from that of its track. */
export function beside(
  [x0, y0, x1, y1, side]: Platform,
  along: number,
  off: number,
): Spot {
  const x = ((x0 + x1) / 2) * M + along,
    y = (y0 + ((y1 - y0) * (x / M - x0)) / (x1 - x0)) * M
  return { x, y: y + side * off }
}

/** Is a place on the same side of the track as the platform? */
export const onSide = (platform: Platform, { x, y }: Spot) =>
  (y - beside(platform, x - middleOf(platform), 0).y) * platform[4] > 0

const middleOf = ([x0, , x1]: Platform) => ((x0 + x1) / 2) * M

export class Platforms {
  readonly stands: Stand[]
  private readonly map: GameMap
  private readonly trains: Trains
  private readonly life: Life
  private rest = 0

  constructor(map: GameMap, trains: Trains, life: Life) {
    this.map = map
    this.trains = trains
    this.life = life
    this.stands = (map.world.platforms ?? []).flatMap((platform) => {
      const { x, y } = beside(platform, 0, 0),
        station = trains.station(x, y)
      return station && station !== TOWN
        ? {
            station,
            platform,
            ends: ENDS.map((along) => beside(platform, along, BEHIND)),
            tried: 0,
            entry: null,
            spots: [],
            waiting: [],
            homes: null,
            awake: false,
            here: false,
            many: 0,
            out: 0,
            ways: new Map(),
          }
        : []
    })
    life.stations = this
  }

  /** Those who wait or are on their way to a door of the train. */
  get waiting(): Passer[] {
    return this.stands.flatMap((s) => s.waiting)
  }

  /** Is the station of somebody who lives here in view, so that they come by train? */
  awake(home: Spot): boolean {
    return this.around(home).some((s) => s.awake)
  }

  /**
   * Where somebody who lives here takes the train: the place at the street from which
   * they get onto the platform. Null if there is no station near, and undefined as long
   * as the way has to be looked for, which is done once in each picture at the most.
   */
  goal(home: Spot, id: number): Place | null | undefined {
    const stands = this.around(home)
    if (!stands.length) return null
    const stand = stands[id % stands.length]
    if (!this.ready(stand)) return undefined
    return stand.entry
  }

  /** The platforms of the nearest station, if it is near enough to walk. */
  private around(home: Spot): Stand[] {
    let best = REACH,
      name = ''
    for (const { platform, station } of this.stands) {
      const at = beside(platform, 0, 0),
        far = Math.hypot(at.x - home.x, at.y - home.y)
      if (far < best) [best, name] = [far, station]
    }
    return this.stands.filter((s) => s.station === name)
  }

  /** Looks for the way from the street to a platform, one end of it at a time. */
  private ready(stand: Stand): boolean {
    const { platform, tried } = stand
    if (tried >= ENDS.length) return true
    if (!stand.spots.length)
      stand.spots = PLACES.flatMap(
        (along) =>
          [BEHIND + 2, BEHIND, BEHIND + 6]
            .map((off) => beside(platform, along, off))
            .find(({ x, y }) => roomy(this.map, x, y)) ?? [],
      ).slice(0, ROOM)
    const place = this.life.way(stand.ends[tried])
    if (place === undefined) return false
    stand.tried++
    // Nobody is to cross the track on the way.
    if (
      place?.path?.every((p) => onSide(platform, p)) &&
      (!stand.entry || long(place.path) < long(stand.entry.path!))
    )
      stand.entry = { ...place, platform: true }
    return stand.tried >= ENDS.length
  }

  update(seconds: number, view: View) {
    const { life } = this
    // Whoever has come to the end of a platform finds a place on it.
    for (const p of life.boarders()) {
      const stand = this.stands.find(
        ({ entry }) => entry && p.distance(entry.door!) < 2 * M,
      )
      if (!stand) continue
      stand.waiting.push(p)
      this.line(stand)
    }
    this.rest -= seconds
    const turn = this.rest <= 0
    if (turn) this.rest = EVERY
    for (const stand of this.stands) {
      const { platform } = stand,
        half = ((platform[2] - platform[0]) / 2) * M,
        middle = beside(platform, 0, 0),
        far = outside(
          { ...view, x: view.x - half, w: view.w + 2 * half },
          middle,
        )
      if (far > FAR) {
        stand.waiting = []
        stand.awake = false
        continue
      }
      if (!this.ready(stand) || !stand.entry) continue
      const call = this.call(stand)
      if (!stand.awake) {
        if (far > NEAR) continue
        stand.awake = true
        this.fill(stand)
        // Whoever has come with the train that stands there is gone already.
        Object.assign(stand, { here: !!call, many: 0 })
      }
      // Somebody may have been sent away, such as by a train on the other track.
      stand.waiting = stand.waiting.filter((p) => !p.gone)
      if (call) this.serve(stand, call)
      else {
        stand.here = false
        // Those who were too late for the train go back to their places.
        if (stand.waiting.some((p) => p.leaving)) this.line(stand)
        if (turn && stand.waiting.length < this.most(stand))
          life.depart(stand.entry, view, this.homes(stand))
      }
    }
  }

  /** The doors nearest to a station. */
  private homes(stand: Stand): number[] {
    const { platform, station } = stand
    if (!stand.homes) {
      const at = beside(platform, 0, 0),
        far = (d: Spot) => Math.hypot(d.x - at.x, d.y - at.y),
        { doors } = this.life
      stand.homes = doors
        .flatMap((d, i) =>
          far(d) < 1.1 * REACH && this.around(d)[0]?.station === station
            ? [i]
            : [],
        )
        .sort((a, b) => far(doors[a]) - far(doors[b]))
        .slice(0, ASKED)
    }
    return stand.homes
  }

  /** So many wait here for the next train; at night nobody does. */
  private most(stand: Stand) {
    const { share, date, hour } = this.life.day,
      luck = hash(
        this.stands.indexOf(stand),
        Math.floor(hour * 12),
        date % 1000,
      )
    return Math.min(WAIT, Math.round((1 + luck * WAIT) * share))
  }

  /** The train that stands at this platform just now. */
  private call({ station, platform }: Stand): Call | null {
    return (
      this.trains
        .calls(station)
        .find((c) => c.platform === platform && c.since < STAND) ?? null
    )
  }

  /** When the player comes near, some people wait there already. */
  private fill(stand: Stand) {
    const n = Math.min(this.most(stand), stand.spots.length)
    while (stand.waiting.length < n) {
      const p = this.life.waiter(
          stand.entry!,
          this.homes(stand),
          stand.waiting,
        ),
        spot = stand.spots[stand.waiting.length]
      Object.assign(p, { x: spot.x, y: spot.y })
      p.await(spot, this.facing(stand), true)
      stand.waiting.push(p)
    }
  }

  /** People look at the track. */
  private facing({ platform }: Stand) {
    return platform[4] > 0 ? 3 : 0
  }

  /** Everybody goes to a place of their own. */
  private line(stand: Stand) {
    const { waiting, spots } = stand
    if (!spots.length) return
    let free = [...spots]
    const has = (p: Passer) => (spots.some((s) => p.awaits(s)) ? 0 : 1)
    // Whoever has a place keeps it.
    for (const p of [...waiting].sort((a, b) => has(a) - has(b))) {
      p.leaving = false
      // In a crowd two stand together.
      if (!free.length) free = [...spots]
      const own = free.findIndex((s) => p.awaits(s)),
        i =
          own >= 0
            ? own
            : free.reduce(
                (a, s, k) => (p.distance(s) < p.distance(free[a]) ? k : a),
                0,
              ),
        [spot] = free.splice(i, 1)
      p.await(spot, this.facing(stand))
    }
  }

  /** People get out of the train first, and then others get in. */
  private serve(stand: Stand, call: Call) {
    const { platform, waiting } = stand,
      { since, round } = call
    if (!stand.here) {
      stand.here = true
      stand.out = 0
      const luck = hash(round % 1000, this.stands.indexOf(stand), 71)
      stand.many = Math.max(
        Math.round(OUT * Math.min(1, this.life.day.share * 1.5) * luck),
        // Whoever comes home by train does so with the next one.
        this.life.returns(this.homes(stand)) ? 1 : 0,
      )
    }
    if (
      stand.out < stand.many &&
      since >= FIRST + stand.out * NEXT &&
      since < SHUT &&
      this.alight(stand, (round + stand.out * 2 + 1) % DOORS.length)
    )
      stand.out++
    if (since < OPEN) return
    for (const p of waiting) {
      if (!p.leaving && since < SHUT - 4) {
        const door = DOORS.map((along) => beside(platform, along, EDGE)).reduce(
          (a, b) => (p.distance(b) < p.distance(a) ? b : a),
        )
        // Whoever has only just come onto the platform takes the next one.
        if (p.distance(door) > 10 * M) continue
        p.leaving = true
        p.await(door, this.facing(stand), true)
      }
      if (p.leaving && p.arrived && since < SHUT) p.gone = true
    }
    stand.waiting = waiting.filter((p) => !p.gone)
  }

  /**
   * Somebody gets out at a door and goes home, or to whoever they visit. False as long
   * as their way is looked for.
   */
  private alight(stand: Stand, number: number): boolean {
    const { platform, entry, ways } = stand,
      door = beside(platform, DOORS[number], EDGE),
      step = beside(platform, DOORS[number], BEHIND + 2),
      way = ways.get(number)
    if (way === undefined) {
      this.life.trail(step, entry!.door!, (found) => ways.set(number, found))
      return false
    }
    if (!way) return true
    return this.life.arrive(
      { ...entry!, door, path: [step, ...way, ...entry!.path!] },
      this.homes(stand),
    )
  }
}
