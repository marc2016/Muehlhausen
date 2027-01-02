import type { Look } from '../map/art'
import { bubble, type Car } from '../map/creatures'
import { SAID, type View } from '../map/life'
import { type GameMap, type Item, lightOf, M } from '../map/map'
import { type Corner, PEOPLE } from '../map/passers'
import { dressed } from '../map/wardrobe'
import { distance, type Ground, hasRoom } from './drive'
import { forDrivers, type Tunnel, tunnelled, tunnelsOf } from '../map/tunnel'
import { type Fleet, heavy } from './fleet'
import { carry } from './haul'
import type { Vehicle } from './parked'
import { clothes } from './rider'
import { Roads, type Spot, Way } from './roads'
import { ANSWER, ASK, FULL, HANDOVER, YES } from './talk'

/** How far outside the view they start, and how far they may go. */
const NEAR = 8 * M
const FAR = 55 * M
/** The speed in the village, about 40 km/h, and in a tight bend. */
const SPEED = 88
const BEND = 40
const BRAKES = 150
const POWER = 60
/** The wheel is held at the lane so far in front of the middle of the car. */
const WHEEL = 24
/** The way ahead is looked at in steps, as far as this. */
const STEP = 8
const SIGHT = 15
/** Others on their way are seen from further off. */
const WIDE = 26
/** The other lane has to be free as far as this. */
const CLEAR = 45
/**
 * So far before an obstacle they wait until they can drive around it; the
 * longer the car, the more.
 */
const swing = ({ length }: { length: number }) =>
  40 + 2 * Math.max(0, length - 42)
/** After so many seconds cars look again for a way around what stands there. */
const LOOK = 0.2
/** Besides the way that the wheel needs to get aside, the tail needs so much. */
const TAIL = 14
/** Somebody who waits stays so much further away than they have to. */
const SPARE = 8
/** How fast a car changes to the side, for each unit on its way. */
const DRIFT = 0.45
/** How far aside they drive around it, what is best first. */
const ASIDE = [0, -7, 7, -14, -21, -28, -35]
/** A driver waits so long after the last one has left the street. */
const PATIENCE = 1.2
/** Nobody is hit who is this near to the car. */
const TOUCH = 9
/** How far a whistle is heard, and how long drivers wait then, in seconds. */
export const HEARD = 34 * M
export const HALT = 9
/** Whoever is held up so long honks, and drives around a player's vehicle. */
const HONK = 3.5
/** Of two that wait for each other one goes on for so many seconds. */
const PUSH = 4
/** Room for someone who has to get back into the other lane. */
const MEET = 120
/** Where others are after so many seconds counts, too. */
const SOON = 0.6
/** Out of sight, whoever is stuck for so long is gone. */
const STUCK = 12
/** So near to the view a bus looks around, and so far away no more. */
const LOOKS = 25 * M
const GLIDES = 40 * M
/** For how long it goes on without a look around when it was stuck. */
const PAST = 4
/** After so many seconds in a jam a bus does not wait for other cars. */
const SQUEEZE = 40
/**
 * Who stands too near to something to drive around it, as when a pipe bursts right in
 * front of a car, goes back after so many seconds, so far and so fast.
 */
const STUCK_FOR = 4
const BACK = 44
const SLOWLY = 20
/** Nobody sets out with less room in front than this. */
const ROOM = 64
/** Standing askew beside something, it gets away from it after so many seconds. */
const WEDGED = 10
/** It is at its stop when so little is left. */
const THERE = 4
/** What keeps others waiting for so many seconds is driven away by somebody. */
const JAM = 12
/** Nobody has come after so long: then somebody else is asked. */
const COMING = 40
/** What nobody can drive away is gone after so long, out of sight. */
const TIDY = 25
/** How far around it somebody looks for the way to a street. */
const ROUND = 70 * M
/** A car turns by one radian on a way of so many units, or on a longer one. */
const TURN = 14

const TOOT = 'Tuut!'
const HELP = ['Ich fahr den mal weg!', 'Wer parkt denn hier?']
const WAITING = ['Na, willste mit?', 'Alles klar bei dir?', 'Lass dir Zeit!']

/** Tells where a train is about to cross the street. */
export interface Crossing {
  closed(x: number, y: number): boolean
}

/** Somebody on foot; `player` keeps the cars waiting on the whole street. */
export interface Being extends Spot {
  player?: boolean
}

/** What someone with a fixed way does on it, such as a bus at its stops. */
export interface Halts {
  /** Where the front of the vehicle has to be at the next stop. */
  readonly next: Spot | null
  /** The doors are open, so it stands. */
  readonly holds: boolean
  /** It waits at the side of the street, so that others drive around it. */
  readonly stands?: boolean
  /** The way ends there, at the side of the street; `edge` and `part` as for `Way`. */
  readonly end?: Spot & { edge: number; part: number }
  arrived(): void
}

interface Trip {
  car: Vehicle
  /** How far its front wheels are before its middle. */
  wheel: number
  line?: Halts
  /** How far it is to the next stop, if that is in sight. */
  left: number
  /** Out of sight it goes on without a look around, at least for so long. */
  glides: number
  way: Way
  /** Who drives: a number in `PEOPLE`, or what somebody wears at work. */
  person: number | Look
  /** How far aside from the lane the car is, and wants to be. */
  aside: number
  wanted: number
  /** How far the street is free of what stands there, from the wheel on. */
  free: number
  /** For whom it waits or slows down at the moment. */
  behind: Car | null
  /** Who comes towards it while it waits to drive around something. */
  meets: Car | null
  look: number
  /** Seconds that the driver still waits, and has been standing. */
  halt: number
  stood: number
  /** Seconds left of not giving way to other cars, and of going round. */
  push: number
  pass: number
  /** How far it still has to go back, and from when on it tries to. */
  back: number
  tries: number
  /** Seconds left of not minding what its tail swings past. */
  wedged: number
  /** The same for so many units on the way out of a yard or a meadow. */
  rough: number
  /** The player asked for the car; counts the seconds since it stands. */
  asked: number | null
  words: string
  speaking: number
  /** The identity of what the driver says. */
  id: object
}

/** A place between two corners, so many units after the first. */
export interface Place {
  a: Corner
  b: Corner
  along: number
  /** So many units it is from there to the first street. */
  rough?: number
}

/** Lets somebody get out; the life of the village takes over from there. */
export type Alight = (
  person: number | Look,
  at: Spot,
  street: [Corner, Corner],
  words: string,
) => void

/** Somebody on foot who comes to drive away what is in the way. */
export interface Helper {
  readonly person: number
  readonly state: 'walks' | 'there' | 'lost'
  /** It is no longer needed. */
  release(): void
}

/** Where helpers come from. */
export interface Helpers {
  find(to: Spot, view: View, words: string): Helper | null
  /** Has got into the car. */
  board(helper: Helper): void
}

/** What keeps others waiting: for how long, and who is on the way to it. */
interface Jam {
  since: number
  /** Seconds since somebody was last held up by it; others may come. */
  calm: number
  helper: Helper | null
  coming: number
}

/** Cars that villagers drive through the streets near the player. */
export class Traffic {
  readonly roads: Roads
  private trips: Trip[] = []
  private readonly corners: Corner[]
  private opened = false
  /** The car that was handed over, and how long the player still waits. */
  private given: { car: Vehicle; wait: number } | null = null
  private request = { words: '', left: 0 }
  /** What drives by itself, but is not one of the vehicles: the post. */
  private post: Car[] = []
  private readonly pictures = new Map<string, ReturnType<typeof bubble>>()
  private readonly map: GameMap
  private readonly tunnels: readonly Tunnel[]
  private readonly fleet: Fleet
  private readonly alight: Alight
  private readonly random: () => number
  private readonly helpers?: Helpers
  private readonly jams = new Map<Vehicle, Jam>()
  /** Who honks in this moment. */
  honks: Vehicle[] = []
  /** Nobody drives this away: the player has called it and is about to get in. */
  reserved: Vehicle | null = null

  constructor(
    map: GameMap,
    fleet: Fleet,
    net: readonly Corner[],
    alight: Alight,
    random: () => number = Math.random,
    helpers?: Helpers,
  ) {
    // Cars are down in the tunnel where others walk above it.
    this.map = forDrivers(map)
    this.tunnels = tunnelsOf(map.world)
    this.fleet = fleet
    this.alight = alight
    this.random = random
    this.helpers = helpers
    this.roads = new Roads(map, net)
    this.corners = net.filter((c) => this.roads.next.get(c)!.length)
  }

  /** What people and animals look out for; those held up honk at them. */
  get pushing(): Car[] {
    return this.trips.map(({ car, stood, halt }) => ({
      x: car.x,
      y: car.y,
      angle: car.angle,
      size: car.size,
      speed: stood > HONK && halt <= 0 ? 40 : car.speed,
    }))
  }

  /** The cars that are on their way. */
  get cars(): Vehicle[] {
    return this.trips.map(({ car }) => car)
  }

  update(
    seconds: number,
    man: Spot | null,
    others: Being[],
    view: View,
    /** So many cars are on their way near the player. */
    wanted: number,
    trains?: Crossing,
    post: Car[] = [],
  ) {
    this.post = post
    this.honks = []
    const { fleet } = this,
      all = man ? [{ x: man.x, y: man.y, player: true }, ...others] : others,
      // Those on the square above the tunnel are not on the street.
      beings = this.tunnels.length
        ? all.filter(({ x, y }) => !tunnelled(this.tunnels, x, y))
        : all
    this.request.left -= seconds
    // Another player may have taken the car.
    this.trips = this.trips.filter((trip) => {
      if (!fleet.hired.has(trip.car)) return false
      const far = outside(view, trip.car),
        gone =
          !trip.line &&
          (far > FAR * 1.5 ||
            (far > trip.car.size.length && trip.stood > STUCK) ||
            !trip.way.ahead(WHEEL))
      if (gone) fleet.dismiss(trip.car)
      return !gone
    })
    fleet.settle((at) => outside(view, at) > NEAR)
    this.invite(view, wanted, beings)
    for (const trip of this.trips)
      if (trip.line && this.unseen(trip, view, seconds))
        this.glide(trip, seconds, trains)
      else this.run(trip, seconds, beings, trains)
    // Those who handed over their car are no longer on the way.
    this.trips = this.trips.filter(({ car }) => fleet.hired.has(car))
    if (this.given) this.given.wait -= seconds
    this.dissolve(seconds, man, view)
  }

  /** Has what stands in the way for long driven away. */
  private dissolve(seconds: number, man: Spot | null, view: View) {
    const { fleet, jams, helpers } = this
    for (const trip of this.trips) {
      if (trip.stood < 2 || trip.halt > 0 || trip.asked !== null) continue
      // At a red light or in a queue nothing has to be moved.
      const v = trip.free < 6 && this.obstacle(trip)
      if (!v || v === this.reserved || fleet.kept.has(v)) continue
      const jam = jams.get(v)
      if (jam) jam.calm = 0
      else jams.set(v, { since: 0, calm: 0, helper: null, coming: 0 })
    }
    for (const [v, jam] of jams) {
      if (jam.calm < 3) jam.since += seconds
      jam.calm += seconds
      jam.coming += seconds
      const { helper } = jam
      // Others may have found a way around it, or somebody has it again.
      if (fleet.moved(v) || jam.calm > COMING) {
        helper?.release()
        jams.delete(v)
        continue
      }
      if (helper?.state === 'there') {
        if (this.takeOver(v, helper.person)) helpers!.board(helper)
        else helper.release()
        jams.delete(v)
        continue
      }
      if (helper && (helper.state === 'lost' || jam.coming > COMING)) {
        helper.release()
        jam.helper = null
        jam.coming = 0
      }
      if (jam.since > TIDY && outside(view, v) > v.size.length) {
        for (const one of [v, v.tows]) if (one) fleet.dismiss(one)
        v.tows = undefined
        jam.helper?.release()
        jams.delete(v)
        continue
      }
      // Nobody takes it from under the player's nose.
      if (jam.helper || jam.since < JAM || !fleet.loose(v)) continue
      if (jam.coming < 3 || (man && close(v, man, 4 * M))) continue
      const door = fleet.beside(v)
      jam.coming = 0
      jam.helper = (door && helpers?.find(door, view, this.pick(HELP))) ?? null
    }
  }

  /** What stands on the lane right in front of a car that cannot go on. */
  private obstacle(trip: Trip): Vehicle | null {
    const { car } = trip,
      reach = car.size.width / 2 + 3,
      near = this.fleet.vehicles.filter(
        (v) =>
          !own(car, v) &&
          close(car, v, 200) &&
          !v.high &&
          !this.above(v) &&
          !this.fleet.moved(v),
      )
    if (!near.length) return null
    for (let k = 0; k < SIGHT; k++) {
      const at = this.spot(trip, k, 0)
      if (!at) return null
      const v = near.find((one) => distance(one, one.size, at.x, at.y) < reach)
      // A trailer goes with what pulls it.
      if (v) return this.fleet.vehicles.find(({ tows }) => tows === v) ?? v
    }
    return null
  }

  /** Somebody drives on with a car that stands somewhere, if there is a street. */
  takeOver(car: Vehicle, person: number | Look): boolean {
    const { roads } = this
    // Out of a dead end, too, where nobody drives otherwise.
    const best = this.nearest(car, roads.next) ?? this.nearest(car, roads.open)
    if (!best) return false
    const { a, b, along } = best,
      way = new Way(roads, a, b, along, this.random)
    return this.pullOut(car, way, person)
  }

  /** Sets out from where the vehicle stands, beside the beginning of the way. */
  private pullOut(car: Vehicle, way: Way, person: number | Look) {
    const at = way.ahead(0)
    if (!at) return false
    const trip = this.setOut(car, way, person)
    trip.aside = (car.y - at.y) * at.u - (car.x - at.x) * at.v
    // The others let it out.
    trip.push = 2 * PUSH
    way.go(trip.wheel)
    return true
  }

  /** The street beside which a vehicle stands, best in the direction it heads. */
  private nearest(
    car: Vehicle,
    streets: ReadonlyMap<Corner, readonly Corner[]>,
  ): Place | undefined {
    let best: Place | undefined,
      least = 12 * M
    for (const [a, list] of streets)
      for (const b of list) {
        const long = Math.hypot(b.x - a.x, b.y - a.y) || 1,
          u = (b.x - a.x) / long,
          v = (b.y - a.y) / long,
          along = (car.x - a.x) * u + (car.y - a.y) * v,
          at = Math.max(0, Math.min(long, along)),
          off = Math.hypot(a.x + u * at - car.x, a.y + v * at - car.y),
          // Better a bit further off than to turn around on the spot.
          turn = 1 - Math.cos(car.angle) * u - Math.sin(car.angle) * v,
          far = off + turn * 30
        if (far < least) [best, least] = [{ a, b, along: at }, far]
      }
    return best
  }

  /** Does somebody drive it along these streets? */
  on(car: Vehicle, roads: Roads) {
    return this.trips.some((t) => t.car === car && t.way.roads === roads)
  }

  /** Where a vehicle is on the streets, whether somebody drives it or not. */
  place(car: Vehicle, roads = this.roads): Place | undefined {
    const trip = this.trips.find((t) => t.car === car)
    if (trip?.way.roads !== roads) return this.nearest(car, roads.open)
    const [a, b] = trip.way.street
    return { a, b, along: trip.way.along }
  }

  /**
   * A villager drives on from where the vehicle is, along a way that begins with the
   * street there or with the same one the other way round.
   */
  lead(
    car: Vehicle,
    person: number | Look,
    way: (corner: number) => Corner | undefined,
    line: Halts,
    roads = this.roads,
    /** As in `Place`. */
    rough = 0,
  ): boolean {
    const old = this.trips.find((t) => t.car === car),
      [a, b] = [way(0), way(1)]
    if (!a || !b) return false
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1,
      on = old?.way.street,
      straight = on?.[0] === a && on[1] === b
    this.trips = this.trips.filter((t) => t !== old)
    if (old && straight) {
      const next = new Way(roads, a, b, 0, this.random, way),
        from = next.ahead(0)!,
        wheel = old.way.ahead(0) ?? from
      next.go(
        Math.max(0, (wheel.x - from.x) * from.u + (wheel.y - from.y) * from.v),
      )
      this.trips.push({ ...old, way: next, line, left: Infinity, look: 0 })
      return true
    }
    const along =
        ((car.x - a.x) * (b.x - a.x) + (car.y - a.y) * (b.y - a.y)) / long,
      { speed } = car,
      done = this.pullOut(
        car,
        new Way(
          roads,
          a,
          b,
          Math.max(0, Math.min(long, along)),
          this.random,
          way,
        ),
        person,
      )
    car.speed = speed
    if (done)
      Object.assign(this.trips.at(-1)!, {
        line,
        rough: rough && rough + car.size.length,
      })
    return done
  }

  /** Who drives it, if it is on its way. */
  driver(car: Vehicle): number | Look | undefined {
    return this.trips.find((t) => t.car === car)?.person
  }

  /** It stops for somebody who wants to get in. */
  hail(car: Vehicle) {
    const trip = this.trips.find((t) => t.car === car)
    if (trip) trip.halt = Math.max(trip.halt, PATIENCE)
  }

  private setOut(car: Vehicle, way: Way, person: number | Look): Trip {
    this.fleet.hired.set(
      car,
      clothes(
        typeof person === 'number'
          ? dressed(PEOPLE[person], person, this.map.season)
          : person,
      ),
    )
    const trip: Trip = {
      car,
      // A long one is held further ahead of its middle.
      wheel: Math.max(WHEEL, car.size.length * 0.42),
      left: Infinity,
      glides: 0,
      way,
      person,
      aside: 0,
      wanted: 0,
      free: 0,
      behind: null,
      meets: null,
      look: 0,
      halt: 0,
      stood: 0,
      push: 0,
      pass: 0,
      back: 0,
      tries: STUCK_FOR,
      wedged: 0,
      rough: 0,
      asked: null,
      words: '',
      speaking: 0,
      id: {},
    }
    this.trips.push(trip)
    return trip
  }

  /** Asks the driver to get out. */
  ask(car: Vehicle) {
    const trip = this.trips.find((t) => t.car === car)
    if (!trip || trip.asked !== null) return
    trip.asked = 0
    this.request = { words: this.pick(ASK), left: ANSWER + 1 }
  }

  /** Has the player asked, and is the car not theirs yet? */
  get asking() {
    return !!this.given || this.trips.some((t) => t.asked !== null)
  }

  /** The car whose driver has got out for the player, once. */
  handed(): Vehicle | null {
    if (!this.given || this.given.wait > 0) return null
    const { car } = this.given
    this.given = null
    return car
  }

  /** Everyone who hears the whistle stops. Returns how many do. */
  whistle({ x, y }: Spot): number {
    const heard = this.trips.filter(
      ({ car }) =>
        Math.hypot(car.x - x, car.y - y) < HEARD &&
        !tunnelled(this.tunnels, car.x, car.y),
    )
    for (const trip of heard) trip.halt = HALT
    return heard.length
  }

  /** What the drivers and the player say to each other. */
  view(man: Spot): Item[] {
    const items = this.trips.flatMap(({ car, words, speaking, id }) =>
      speaking > 0 ? [this.said(id, words, car.x, car.y - 24)] : [],
    )
    if (this.request.left > 0)
      items.push(this.said(this.request, this.request.words, man.x, man.y - 30))
    return items
  }

  private said(id: object, words: string, x: number, y: number): Item {
    let c = this.pictures.get(words)
    if (!c) this.pictures.set(words, (c = bubble(words)))
    return { id, c, x: x - c.w / 2, y: y - c.h, base: SAID }
  }

  private pick<T>(list: T[]): T {
    return list[Math.floor(this.random() * list.length)]
  }

  private say(trip: Trip, words: string, seconds: number) {
    trip.words = words
    trip.speaking = seconds
  }

  /** Lets cars set out, out of view once the map is open. */
  private invite(view: View, wanted: number, beings: Being[]) {
    const { roads, fleet } = this
    const busy = () => this.trips.filter((t) => !t.line).length
    if (busy() < wanted) {
      const start = this.corners.filter((c) => {
        const far = outside(view, c)
        if (far < FAR) return !this.opened || far > NEAR
        // On a long street they may set out on the way here.
        return roads.next.get(c)!.some((to) => outside(view, to) < FAR)
      })
      // One attempt for each picture is enough, but at first all at once.
      for (let i = this.opened ? 1 : wanted * 2; i > 0 && start.length; i--) {
        if (busy() >= wanted) break
        const from = this.pick(start),
          to = this.pick(roads.next.get(from)!),
          long = Math.hypot(to.x - from.x, to.y - from.y),
          way = new Way(roads, from, to, this.random() * long, this.random),
          at = way.ahead(0)
        if (!at || outside(view, at) > FAR) continue
        if (this.opened && outside(view, at) < NEAR) continue
        if (beings.some((b) => Math.hypot(b.x - at.x, b.y - at.y) < 12 * M))
          continue
        const car = fleet.hire(
          clothes(PEOPLE[0]),
          { x: at.x, y: at.y, angle: Math.atan2(at.v, at.u) },
          (left) => outside(view, left) > FAR,
        )
        if (!car) continue
        const person = Math.floor(this.random() * PEOPLE.length)
        const trip = this.setOut(car, way, person)
        way.go(trip.wheel)
        this.plan(trip)
        if (trip.free > ROOM) continue
        // Not right in front of something that it cannot get around.
        this.trips.pop()
        fleet.dismiss(car)
      }
    }
    this.opened = true
  }

  /** Puts a vehicle with a fixed way on the street. */
  send(car: Vehicle, way: Way, person: number | Look, line: Halts) {
    const at = way.ahead(0)
    if (!at) return
    Object.assign(car, {
      x: at.x,
      y: at.y,
      angle: Math.atan2(at.v, at.u),
      speed: 0,
    })
    const trip = this.setOut(car, way, person)
    trip.line = line
    trip.glides = PAST
    way.go(trip.wheel)
  }

  /** Does a driver of the line have it, not somebody who drives it away? */
  serves(car: Vehicle) {
    return this.trips.some((t) => t.car === car && !!t.line)
  }

  /** For how many seconds has it been standing with somebody on their way? */
  standing(car: Vehicle) {
    return this.trips.find((t) => t.car === car)?.stood ?? 0
  }

  /** From now on it drives through the village like all others. */
  relieve(car: Vehicle) {
    const trip = this.trips.find((t) => t.car === car)
    if (trip) trip.line = undefined
  }

  /** The driver gets out and leaves it standing. */
  park(car: Vehicle, words: string) {
    const trip = this.trips.find((t) => t.car === car),
      at = this.fleet.beside(car)
    this.fleet.hired.delete(car)
    this.trips = this.trips.filter((t) => t !== trip)
    car.speed = 0
    if (trip && at) this.alight(trip.person, at, trip.way.street, words)
  }

  /** Is a bus so far away that nobody sees how it gets along? */
  private unseen(trip: Trip, view: View, seconds: number) {
    const { car } = trip,
      far = outside(view, car)
    if (trip.glides > 0) {
      trip.glides -= seconds
      const room = () =>
        hasRoom(
          { road: () => true, blocked: (x, y) => this.others(car, x, y) },
          car,
          car.size,
        )
      if (far < car.size.length || (far < LOOKS && trip.glides <= 0 && room()))
        trip.glides = 0
      else trip.glides = Math.max(trip.glides, 0.01)
    } else if (far > GLIDES || (far > car.size.length && trip.stood > STUCK))
      trip.glides = PAST
    return trip.glides > 0
  }

  /** All that stands around it, such as for a way out of a yard. */
  obstacles(car: Vehicle): (x: number, y: number) => boolean {
    const near = this.fleet.vehicles.filter(
      (v) => !own(car, v) && !v.high && !this.above(v) && close(car, v, ROUND),
    )
    return (x, y) =>
      this.map.blocked(x, y) ||
      near.some(
        (v) => close({ x, y }, v, 120) && distance(v, v.size, x, y) <= 0,
      )
  }

  /** Is another vehicle at this place? */
  private others(car: Vehicle, x: number, y: number) {
    return this.fleet.vehicles.some(
      (v) =>
        !own(car, v) &&
        close(car, v, 260) &&
        !this.above(v) &&
        distance(v, v.size, x, y) <= 0,
    )
  }

  /** Along the lane at an even speed; only trains and stops matter. */
  private glide(trip: Trip, seconds: number, trains?: Crossing) {
    const { car, way, line, wheel } = trip,
      at = way.ahead(0)
    trip.aside = trip.wanted = trip.stood = trip.look = 0
    trip.halt = trip.push = trip.pass = trip.speaking = 0
    trip.behind = trip.meets = null
    car.speed = 0
    if (!at || line!.holds) return
    const { next, end } = line!,
      nose = car.size.length / 2 - wheel
    if (end && way.toward(end.edge, end.part) <= nose) return line!.arrived()
    if (next) {
      const left = (next.x - at.x) * at.u + (next.y - at.y) * at.v
      if (left <= nose && left > nose - 3 * M && beside(next, at) < 3 * M)
        return line!.arrived()
    }
    const front = way.ahead(nose + 20)
    if (
      front &&
      trains?.closed(front.x, front.y) &&
      !trains.closed(car.x, car.y)
    )
      return
    car.speed = Math.min(SPEED, car.size.speed * 0.7) * 0.85
    way.go(car.speed * seconds)
    const to = way.ahead(0)
    if (!to) return
    car.angle = Math.atan2(to.y - car.y, to.x - car.x)
    car.x = to.x - Math.cos(car.angle) * wheel
    car.y = to.y - Math.sin(car.angle) * wheel
    if (car.load) carry(car, car.load)
  }

  /** Moves one car on. */
  private run(trip: Trip, seconds: number, beings: Being[], trains?: Crossing) {
    const { car, way } = trip
    trip.look -= seconds
    trip.halt -= seconds
    trip.speaking -= seconds
    trip.push -= seconds
    trip.pass -= seconds
    trip.wedged -= seconds
    if (trip.look <= 0) {
      trip.look = LOOK
      this.plan(trip)
    }
    if (this.near(trip)) {
      trip.back = this.helps(trip)
      if (!trip.back) trip.tries = trip.stood + STUCK_FOR
    }
    if (trip.back > 0) return this.reverse(trip, seconds, beings)
    const top = Math.min(SPEED, car.size.speed * 0.7),
      bend = way.ahead(4 * STEP),
      turned = bend
        ? Math.abs(Math.sin(car.angle) * bend.u - Math.cos(car.angle) * bend.v)
        : 0,
      cruise = top + (Math.min(top, BEND) - top) * Math.min(1, turned * 1.4),
      room = this.room(trip, beings, trains),
      goal =
        trip.halt > 0 || trip.asked !== null
          ? 0
          : Math.min(cruise, Math.sqrt(2 * BRAKES * 0.7 * Math.max(0, room)))
    // Off the pedal it brakes as hard as it has to.
    car.speed =
      goal < car.speed
        ? Math.max(goal, car.speed - BRAKES * seconds)
        : Math.min(goal, car.speed + POWER * seconds)
    if (goal < 1.5 && car.speed < 1.5) car.speed = 0
    if (car.speed && !this.roll(trip, seconds, beings)) car.speed = 0
    if (car.speed) {
      trip.stood = 0
      trip.tries = STUCK_FOR
    } else {
      trip.stood += seconds
      if (trip.stood > HONK) trip.pass = 6
      // Others may leave it no way for ever; then it squeezes past.
      if (trip.line && trip.stood > SQUEEZE) trip.push = PUSH
      if (trip.line?.holds) trip.stood = 0
      else if (trip.left < THERE) trip.line?.arrived()
    }
    if (trip.asked === null || car.speed) return
    trip.asked += seconds
    if (trip.asked > ANSWER) this.handOver(trip)
  }

  /** Has it been standing too near to something to get around it? */
  private near(trip: Trip) {
    const { car, stood, tries, free, meets, halt, asked, line, back } = trip
    return (
      back <= 0 &&
      stood > tries &&
      free <= STEP &&
      // It may also have begun to swing out before it saw who comes. That one then
      // waits for it, and the next ones too, so it gets back into its lane.
      (!meets || this.trips.some((t) => t.car === meets && t.behind === car)) &&
      halt <= 0 &&
      asked === null &&
      !line?.holds
    )
  }

  /** How far back it has to go to get around what is there, or 0 if that does not help. */
  private helps(trip: Trip): number {
    const { car, way } = trip,
      { x, y } = car
    let far = BACK,
      does = false
    for (; far <= 2 * BACK && !does; far += STEP) {
      car.x = x - Math.cos(car.angle) * far
      car.y = y - Math.sin(car.angle) * far
      way.go(-far)
      this.plan(trip)
      does = trip.free === Infinity || !!trip.meets
      way.go(far)
    }
    Object.assign(car, { x, y })
    this.plan(trip)
    // One step more than it needs, which the loop has added already.
    return does ? far : 0
  }

  /** Goes back a bit; who stands behind it in the queue does the same. */
  private reverse(trip: Trip, seconds: number, beings: Being[]) {
    const { car } = trip,
      far = SLOWLY * seconds,
      c = Math.cos(car.angle),
      s = Math.sin(car.angle),
      half = car.size.length / 2,
      across = car.size.width / 2,
      next = { ...car, x: car.x - c * far, y: car.y - s * far },
      tail = [-across, 0, across].map((b) => ({
        x: next.x - c * (half + 2) - s * b,
        y: next.y - s * (half + 2) + c * b,
      })),
      there = [...this.fleet.all, ...this.post].filter(
        (v) =>
          !own(car, v) &&
          close(car, v, 200) &&
          !this.above(v) &&
          tail.some(({ x, y }) => distance(v, v.size, x, y) <= 2),
      )
    car.speed = 0
    trip.back -= far
    for (const { car: other, ...its } of this.trips)
      if (there.includes(other) && Math.cos(other.angle - car.angle) > 0.5)
        if (its.back <= 0) this.trips.find((t) => t.car === other)!.back = BACK
    if (
      there.length ||
      tail.some(({ x, y }) => this.map.blocked(x, y)) ||
      beings.some(
        (b) =>
          distance(next, car.size, b.x, b.y) < TOUCH &&
          (b.x - car.x) * c + (b.y - car.y) * s < 0,
      )
    ) {
      // It waits for those behind it, and tries again later.
      trip.back -= far
      trip.stood += seconds
      if (trip.back <= 0) trip.tries = trip.stood + STUCK_FOR
      return
    }
    car.x = next.x
    car.y = next.y
    if (car.load) carry(car, car.load)
    trip.way.go(-far)
    trip.stood = 0
    trip.free += far
    trip.look = 0
  }

  private roll(trip: Trip, seconds: number, beings: Being[]): boolean {
    const { car, way } = trip,
      far = car.speed * seconds,
      drift = Math.min(Math.abs(trip.wanted - trip.aside), far * DRIFT),
      aside = trip.aside + Math.sign(trip.wanted - trip.aside) * drift
    // The wheel stays ahead of the car, which is drawn behind it.
    let by = 0,
      at = way.ahead(0)
    const goal = () => at && { x: at.x - at.v * aside, y: at.y + at.u * aside }
    let to = goal()
    for (; to && Math.hypot(to.x - car.x, to.y - car.y) < trip.wheel + far;) {
      by += 1
      at = way.ahead(by)
      to = goal()
    }
    if (!to) return false
    const left = Math.atan2(to.y - car.y, to.x - car.x) - car.angle,
      turn = Math.atan2(Math.sin(left), Math.cos(left)),
      most = far / TURN,
      angle = car.angle + Math.max(-most, Math.min(most, turn)),
      next = {
        ...car,
        angle,
        x: car.x + Math.cos(angle) * far,
        y: car.y + Math.sin(angle) * far,
      }
    for (const b of beings) {
      const near = distance(next, car.size, b.x, b.y)
      // Whoever is already behind it does not keep it from going.
      if (
        near < TOUCH &&
        near < distance(car, car.size, b.x, b.y) &&
        (b.x - car.x) * Math.cos(angle) + (b.y - car.y) * Math.sin(angle) > 0
      )
        return false
    }
    car.x = next.x
    car.y = next.y
    car.angle = angle
    if (car.load) carry(car, car.load)
    trip.aside = aside
    trip.free -= far
    trip.rough -= far
    way.go(by)
    return true
  }

  /** Where the car is after `k` steps from the wheel, `aside` from its lane. */
  private spot({ way }: Trip, k: number, aside: number) {
    const at = way.ahead(k * STEP)
    if (!at) return null
    return {
      x: at.x - at.v * aside,
      y: at.y + at.u * aside,
      u: at.u,
      v: at.v,
    }
  }

  /** Looks for a way around all that stands on the street. */
  private plan(trip: Trip) {
    const { map, fleet, roads } = this,
      { car } = trip,
      still: Car[] = []
    // Its way there goes around everything.
    if (trip.rough > 0) {
      trip.wanted = 0
      trip.meets = null
      trip.free = Infinity
      return
    }
    for (const list of [fleet.all, this.post])
      for (const v of list)
        if (
          close(car, v, 260) &&
          !own(car, v) &&
          !this.above(v) &&
          !this.moves(trip, v)
        )
          still.push(v)
    // No point of a vehicle is further from its middle than this.
    const round = still.map((v) => (v.size.length + v.size.width) / 2),
      ground: Ground = {
        road: () => true,
        blocked: (x, y) =>
          (roads.inside({ x, y }) && map.blocked(x, y)) ||
          still.some(
            (v, i) =>
              Math.abs(x - v.x) <= round[i] &&
              Math.abs(y - v.y) <= round[i] &&
              distance(v, v.size, x, y) <= 0,
          ),
      },
      wide = { ...car.size, width: car.size.width + 4 },
      // Shoved against something, as by a snow plough, it first has to get off.
      free = (far: number) =>
        hasRoom(
          ground,
          {
            ...car,
            x: car.x + Math.cos(car.angle) * far,
            y: car.y + Math.sin(car.angle) * far,
          },
          car.size,
        )
    // It does not turn on the spot, so with room ahead it can always leave.
    // With less than a step left it stands as well, unless another vehicle is in front.
    if (
      trip.stood > WEDGED &&
      trip.free < STEP &&
      !trip.meets &&
      free(STEP) &&
      (trip.free < 0 || !this.obstacle(trip))
    )
      trip.wedged = PUSH
    const off = trip.wedged <= 0 && free(0) ? 0 : 5,
      /** How many steps along this way there is room; all are `SIGHT`. */
      steps = (to: number) => {
        const pose = { ...car }
        let { aside } = trip
        for (let k = 0; k < SIGHT; k++) {
          const left = to - aside
          aside += Math.sign(left) * Math.min(Math.abs(left), STEP * DRIFT)
          const wheel = this.spot(trip, k + 1, aside)
          if (!wheel) break
          // The car is pulled behind its wheel, as in `roll`.
          pose.angle = Math.atan2(wheel.y - pose.y, wheel.x - pose.x)
          pose.x = wheel.x - Math.cos(pose.angle) * trip.wheel
          pose.y = wheel.y - Math.sin(pose.angle) * trip.wheel
          if (k >= off && !hasRoom(ground, pose, k < 4 ? car.size : wide))
            return k
        }
        return SIGHT
      }
    /** So far before the obstacle it has to begin to drive around it. */
    const needs = (aside: number) =>
        Math.max(
          swing(car.size) - SPARE,
          Math.abs(aside - trip.aside) / DRIFT + TAIL,
        ),
      /** So far it still goes, even if it brakes now. */
      stops = car.speed ** 2 / (2 * BRAKES * 0.7)
    let best = 0,
      most = -1,
      before = 0,
      waits: Car | null = null
    for (const aside of [...this.kerb(trip), ...ASIDE]) {
      const k = steps(aside)
      if (k <= most) continue
      // Into the other lane only if nobody comes there. Who is too near to swing
      // out later does it now.
      if (
        aside < -10 &&
        trip.aside > -10 &&
        most * STEP - stops >= needs(aside)
      ) {
        const other = this.oncoming(trip)
        if (other) {
          waits = other
          before = Math.max(before, needs(aside) + SPARE)
          continue
        }
      }
      best = aside
      most = k
      if (k === SIGHT) break
    }
    trip.wanted = best
    trip.meets = waits
    trip.free =
      most === SIGHT ? Infinity : most * STEP - (waits ? before : STEP)
  }

  /** How far aside to park, what is best first: half on the pavement, if it is close. */
  private kerb({ line, left }: Trip): number[] {
    const end = left < SIGHT * STEP && line?.end
    if (!end) return []
    const far = Math.min(20, -this.map.edge(1, end.x, end.y) - 2)
    return far > 4 ? [far, far / 2] : []
  }

  /** Who comes on the other lane? */
  private oncoming(trip: Trip): Car | null {
    const { trips } = this,
      others = this.moving(trip).filter((v) => {
        // Where both wait for each other to get around something, one goes.
        const i = trips.findIndex((t) => t.car === v)
        return i <= trips.indexOf(trip) || trips[i].meets !== trip.car
      })
    for (let k = 3; k < CLEAR; k++) {
      const at = this.spot(trip, k, -24)
      if (!at) return null
      const found = others.find(
        (v) =>
          Math.cos(v.angle) * at.u + Math.sin(v.angle) * at.v < 0 &&
          distance(v, v.size, at.x, at.y) < 10,
      )
      if (found) return found
    }
    return null
  }

  /** Is it on the square above the tunnel, where no car ever is? */
  private above(v: Car) {
    return !heavy(v) && tunnelled(this.tunnels, v.x, v.y)
  }

  /** Is it on its way, or does it only stand there? */
  private moves(trip: Trip, v: Car | Vehicle) {
    const { fleet } = this
    if (!('kind' in v)) return v.speed > 0
    if (fleet.hired.has(v))
      return !this.trips.some((t) => t.car === v && t.line?.stands)
    return trip.pass <= 0 && fleet.moved(v)
  }

  /** All others that are on their way near this one. */
  private moving(trip: Trip): Car[] {
    const { car } = trip,
      out: Car[] = []
    // Asked for every car in every picture, so nothing is copied on the way.
    for (const list of [this.fleet.all, this.post])
      for (const v of list)
        if (
          close(car, v, 400) &&
          !own(car, v) &&
          !('high' in v && v.high) &&
          !this.above(v) &&
          this.moves(trip, v)
        )
          out.push(v)
    return out
  }

  /** How far the car may go before it has to stand, in units. */
  private room(trip: Trip, beings: Being[], trains?: Crossing): number {
    const { car } = trip,
      half = car.size.length / 2,
      wide = car.size.width / 2,
      others = this.moving(trip),
      near = beings
        .filter((b) => Math.hypot(b.x - car.x, b.y - car.y) < 200)
        .map((b) => ({
          ...b,
          reach:
            b.player && this.map.edge(1, b.x, b.y) < 0 ? 3.2 * M : wide + 5,
        })),
      stop = (k: number, gap: number) => trip.wheel + k * STEP - half - gap,
      next = trip.line?.next
    let best = trip.free,
      behind = trip.meets
    trip.left = Infinity
    if (trip.line?.holds) return 0
    if (trip.line?.end) {
      const { edge, part } = trip.line.end
      trip.left = stop(0, 0) + trip.way.toward(edge, part)
      best = Math.min(best, trip.left)
    }
    for (let k = 0; k < WIDE; k++) {
      const at = this.spot(trip, k, trip.wanted)
      if (!at || stop(k, 0) > best) break
      // What is next to the car or behind it is not in its way.
      const ahead = (x: number, y: number) =>
        (x - car.x) * Math.cos(car.angle) + (y - car.y) * Math.sin(car.angle) >
        half - 4
      for (const b of near) {
        if (!ahead(b.x, b.y)) continue
        if (Math.hypot(b.x - at.x, b.y - at.y) > b.reach) continue
        best = Math.min(best, stop(k, 2))
        if (b.player && car.speed < 5) this.wait(trip)
        else if (trip.stood > HONK && trip.speaking < -6) {
          this.say(trip, TOOT, 1.5)
          this.honks.push(car)
        }
      }
      for (const v of others) {
        if (!this.crosses(trip, v, at, wide + 3)) continue
        if (!this.yields(trip, v)) continue
        // It has to get back into its lane first, if it can still do so.
        const meets =
          Math.cos(car.angle - v.angle) < -0.5 && Math.abs(trip.wanted) < 10
        const room = stop(k, meets ? MEET : 8)
        if (room >= best) continue
        best = room
        behind = v
      }
      if (next && beside(next, at) < 4 * M) {
        const along = (next.x - at.x) * at.u + (next.y - at.y) * at.v
        if (Math.abs(along) <= STEP / 2 + 0.1) {
          trip.left = stop(k, 0) + along
          best = Math.min(best, trip.left)
        }
      }
      // On the crossing itself it only gets off as fast as it can.
      if (stop(k, 0) > 0) {
        if (trains?.closed(at.x, at.y)) best = Math.min(best, stop(k, 14))
        for (const [x, y, u, v, , number] of this.map.world.lights)
          if (
            at.u * u + at.v * v > 0.7 &&
            Math.abs((x * M - at.x) * at.u + (y * M - at.y) * at.v) < STEP &&
            Math.hypot(x * M - at.x, y * M - at.y) < 6 * M &&
            lightOf(number) !== 2
          )
            best = Math.min(best, stop(k, 4))
      }
    }
    trip.behind = behind
    return best
  }

  /** Is the other here, or is it soon? Of two only one looks ahead. */
  private crosses(trip: Trip, v: Car, at: Spot, reach: number) {
    if (distance(v, v.size, at.x, at.y) <= reach) return true
    const { trips } = this,
      i = trips.findIndex((t) => t.car === v)
    if (i > trips.indexOf(trip) || v.speed < 20) return false
    const soon = {
      angle: v.angle,
      x: v.x + Math.cos(v.angle) * v.speed * SOON,
      y: v.y + Math.sin(v.angle) * v.speed * SOON,
    }
    return distance(soon, v.size, at.x, at.y) <= reach
  }

  /** Where all wait for each other in a circle, one goes on. */
  private yields(trip: Trip, other: Car) {
    if (trip.push > 0) return false
    if (trip.stood < 2.5) return true
    const { trips } = this,
      circle = [trip]
    let next: Car | null = other
    for (let i = 0; i < 8; i++) {
      const its = trips.find((t) => t.car === next)
      if (!its || its.stood < 2.5) return true
      if (its === trip) {
        // Best who is on the other lane already, and not one that has something in
        // its way.
        const out = circle.filter((t) => t.aside < -10 && t.free > STEP),
          free = out.length ? out : circle.filter((t) => !t.meets),
          first = Math.min(
            ...(free.length ? free : circle).map((t) => trips.indexOf(t)),
          )
        if (trips[first] === trip) trip.push = PUSH
        return trip.push <= 0
      }
      circle.push(its)
      next = its.behind
    }
    return true
  }

  /** The player stands in the way. */
  private wait(trip: Trip) {
    if (trip.halt <= 0 && trip.stood > 1.5 && trip.speaking < -12)
      this.say(trip, this.pick(WAITING), 3)
    trip.halt = Math.max(trip.halt, PATIENCE)
  }

  private handOver(trip: Trip) {
    const { car } = trip,
      at = this.fleet.beside(car)
    if (!at) {
      this.say(trip, FULL, 3)
      trip.asked = null
      trip.halt = 0
      return
    }
    this.fleet.hired.delete(car)
    this.given = { car, wait: HANDOVER }
    this.alight(trip.person, at, trip.way.street, this.pick(YES))
  }
}

/** How far a place is from the line through `at` in its direction. */
const beside = (p: Spot, at: Spot & { u: number; v: number }) =>
  Math.abs((p.y - at.y) * at.u - (p.x - at.x) * at.v)

/** Is it the vehicle itself or what it carries? */
const own = (car: Vehicle, v: object) => v === car || v === car.load?.car

const close = (a: Spot, b: Spot, far: number) =>
  Math.abs(a.x - b.x) < far && Math.abs(a.y - b.y) < far

const outside = (view: View, { x, y }: Spot) =>
  Math.max(view.x - x, x - view.x - view.w, view.y - y, y - view.y - view.h)
