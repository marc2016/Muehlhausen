import { bubble } from '../map/creatures'
import { SAID, type View } from '../map/life'
import { type GameMap, type Item, lightOf, M } from '../map/map'
import { type Corner, PEOPLE } from '../map/passers'
import { covers, distance, type Ground, hasRoom } from './drive'
import type { Fleet } from './fleet'
import type { Vehicle } from './parked'
import { clothes } from './rider'
import { Roads, type Spot, Way } from './roads'

/** So many cars are on their way near the player by day, and at night. */
const DAY = 7
const NIGHT = 3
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
/** After so many seconds cars look again for a way around what stands there. */
const LOOK = 0.2
/** How far aside they drive around it, what is best first. */
const ASIDE = [0, -7, 7, -14, -21, -28]
/** A driver waits so long after the last one has left the street. */
const PATIENCE = 1.2
/** Nobody is hit who is this near to the car. */
const TOUCH = 9
/** How far a whistle is heard, and how long drivers wait then, in seconds. */
export const HEARD = 34 * M
const HALT = 9
/** The driver answers, gets out, and then the player gets in. */
const ANSWER = 1.3
const HANDOVER = 0.8
/** Out of sight, whoever is stuck for so long is gone. */
const STUCK = 12

const ASK = ['Darf ich mal fahren?', 'Leihst du mir dein Auto?']
const YES = [
  'Klar, gerne!',
  'Na sicher, viel Spaß!',
  'Mach, ich lauf ein Stück!',
]
const FULL = 'Hier kann ich nicht raus!'
const WAITING = ['Na, willste mit?', 'Alles klar bei dir?', 'Lass dir Zeit!']

/** Tells where a train is about to cross the street. */
export interface Crossing {
  closed(x: number, y: number): boolean
}

/** Somebody on foot; `player` keeps the cars waiting on the whole street. */
export interface Being extends Spot {
  player?: boolean
}

interface Trip {
  car: Vehicle
  way: Way
  /** Who drives: a number in `PEOPLE`. */
  person: number
  /** How far aside from the lane the car is, and wants to be. */
  aside: number
  wanted: number
  /** How far the street is free of what stands there, from the wheel on. */
  free: number
  look: number
  /** Seconds that the driver still waits, and has been standing. */
  halt: number
  stood: number
  /** The player asked for the car; counts the seconds since it stands. */
  asked: number | null
  words: string
  speaking: number
  /** The identity of what the driver says. */
  id: object
}

/** Lets somebody get out; the life of the village takes over from there. */
export type Alight = (
  person: number,
  at: Spot,
  street: [Corner, Corner],
  words: string,
) => void

/** Cars that villagers drive through the streets near the player. */
export class Traffic {
  readonly roads: Roads
  private trips: Trip[] = []
  private readonly corners: Corner[]
  private opened = false
  /** The car that was handed over, and how long the player still waits. */
  private given: { car: Vehicle; wait: number } | null = null
  private request = { words: '', left: 0 }
  private readonly pictures = new Map<string, ReturnType<typeof bubble>>()
  private readonly map: GameMap
  private readonly fleet: Fleet
  private readonly alight: Alight
  private readonly random: () => number

  constructor(
    map: GameMap,
    fleet: Fleet,
    net: Corner[],
    alight: Alight,
    random: () => number = Math.random,
  ) {
    this.map = map
    this.fleet = fleet
    this.alight = alight
    this.random = random
    this.roads = new Roads(map, net)
    this.corners = net.filter((c) => this.roads.next.get(c)!.length)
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
    night: number,
    trains?: Crossing,
  ) {
    const { fleet } = this,
      beings = man ? [{ x: man.x, y: man.y, player: true }, ...others] : others
    this.request.left -= seconds
    // Another player may have taken the car.
    this.trips = this.trips.filter((trip) => {
      if (!fleet.hired.has(trip.car)) return false
      const far = outside(view, trip.car),
        gone =
          far > FAR * 1.5 ||
          (far > trip.car.size.length && trip.stood > STUCK) ||
          !trip.way.ahead(WHEEL)
      if (gone) fleet.dismiss(trip.car)
      return !gone
    })
    this.invite(view, Math.round(DAY + (NIGHT - DAY) * night), beings)
    for (const trip of this.trips) this.run(trip, seconds, beings, trains)
    // Those who handed over their car are no longer on the way.
    this.trips = this.trips.filter(({ car }) => fleet.hired.has(car))
    if (this.given) this.given.wait -= seconds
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
      ({ car }) => Math.hypot(car.x - x, car.y - y) < HEARD,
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
    if (this.trips.length < wanted) {
      const start = this.corners.filter((c) => {
        const far = outside(view, c)
        return far < FAR && (!this.opened || far > NEAR)
      })
      // One attempt for each picture is enough, but at first all at once.
      for (let i = this.opened ? 1 : wanted * 2; i > 0 && start.length; i--) {
        if (this.trips.length >= wanted) break
        const from = this.pick(start),
          to = this.pick(roads.next.get(from)!),
          long = Math.hypot(to.x - from.x, to.y - from.y),
          way = new Way(roads, from, to, this.random() * long, this.random),
          at = way.ahead(0)
        if (!at || (this.opened && outside(view, at) < NEAR)) continue
        if (beings.some((b) => Math.hypot(b.x - at.x, b.y - at.y) < 12 * M))
          continue
        const car = fleet.hire(
          clothes(PEOPLE[0]),
          { x: at.x, y: at.y, angle: Math.atan2(at.v, at.u) },
          (left) => outside(view, left) > FAR,
        )
        if (!car) continue
        const person = Math.floor(this.random() * PEOPLE.length)
        fleet.hired.set(car, clothes(PEOPLE[person]))
        way.go(WHEEL)
        this.trips.push({
          car,
          way,
          person,
          aside: 0,
          wanted: 0,
          free: 0,
          look: 0,
          halt: 0,
          stood: 0,
          asked: null,
          words: '',
          speaking: 0,
          id: {},
        })
      }
    }
    this.opened = true
  }

  /** Moves one car on. */
  private run(trip: Trip, seconds: number, beings: Being[], trains?: Crossing) {
    const { car, way } = trip
    trip.look -= seconds
    trip.halt -= seconds
    trip.speaking -= seconds
    if (trip.look <= 0) {
      trip.look = LOOK
      this.plan(trip)
    }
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
    if (car.speed) trip.stood = 0
    else trip.stood += seconds
    if (trip.asked === null || car.speed) return
    trip.asked += seconds
    if (trip.asked > ANSWER) this.handOver(trip)
  }

  private roll(trip: Trip, seconds: number, beings: Being[]): boolean {
    const { car, way } = trip,
      far = car.speed * seconds,
      drift = Math.min(Math.abs(trip.wanted - trip.aside), far * 0.45),
      aside = trip.aside + Math.sign(trip.wanted - trip.aside) * drift
    // The wheel stays ahead of the car, which is drawn behind it.
    let by = 0,
      at = way.ahead(0)
    const goal = () => at && { x: at.x - at.v * aside, y: at.y + at.u * aside }
    let to = goal()
    for (; to && Math.hypot(to.x - car.x, to.y - car.y) < WHEEL + far;) {
      by += 1
      at = way.ahead(by)
      to = goal()
    }
    if (!to) return false
    const angle = Math.atan2(to.y - car.y, to.x - car.x),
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
    trip.aside = aside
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
      still = fleet.vehicles.filter(
        (v) =>
          Math.abs(v.x - car.x) < 260 &&
          Math.abs(v.y - car.y) < 260 &&
          !fleet.moved(v),
      ),
      ground: Ground = {
        road: () => true,
        blocked: (x, y) =>
          (roads.inside({ x, y }) && map.blocked(x, y)) ||
          still.some((v) => covers(v, v.size, x, y)),
      },
      size = { ...car.size, width: car.size.width + 4 }
    let best = 0,
      most = -1
    for (const aside of ASIDE) {
      let k = -2
      for (; k < SIGHT; k++) {
        const at = this.spot(trip, k, aside)
        if (!at) break
        const pose = { ...at, angle: Math.atan2(at.v, at.u), speed: 0 }
        if (!hasRoom(ground, pose, size)) break
      }
      const all = k === SIGHT || !this.spot(trip, k, aside),
        // Into the other lane only if nobody comes there.
        clear = aside > -10 || trip.aside < -10 || !this.oncoming(trip)
      if (!clear) continue
      if (all) {
        best = aside
        most = SIGHT * 10
        break
      }
      if (k > most) {
        most = k
        best = aside
      }
    }
    trip.wanted = best
    // Half of the car is in front of its middle, which may come so far.
    trip.free = most * STEP + WHEEL - 14
  }

  /** Does somebody come on the other lane? */
  private oncoming(trip: Trip) {
    const { fleet } = this
    for (let k = 3; k < SIGHT * 2; k++) {
      const at = this.spot(trip, k, -24)
      if (!at) return false
      if (
        this.moving(trip.car).some(
          (v) =>
            fleet.moved(v) &&
            Math.cos(v.angle) * at.u + Math.sin(v.angle) * at.v < 0 &&
            distance(v, v.size, at.x, at.y) < 10,
        )
      )
        return true
    }
    return false
  }

  /** All other vehicles that somebody drives near this one. */
  private moving(car: Vehicle) {
    const { fleet } = this
    return fleet.vehicles.filter(
      (v) =>
        v !== car &&
        Math.abs(v.x - car.x) < 320 &&
        Math.abs(v.y - car.y) < 320 &&
        !v.high &&
        fleet.moved(v),
    )
  }

  /** How far the car may go before it has to stand, in units. */
  private room(trip: Trip, beings: Being[], trains?: Crossing): number {
    const { car } = trip,
      half = car.size.length / 2,
      wide = car.size.width / 2,
      others = this.moving(car),
      near = beings
        .filter((b) => Math.hypot(b.x - car.x, b.y - car.y) < 200)
        .map((b) => ({
          ...b,
          reach:
            b.player && this.map.edge(1, b.x, b.y) < 0 ? 3.2 * M : wide + 5,
        })),
      stop = (k: number, gap: number) => WHEEL + k * STEP - half - gap
    let best = trip.free
    for (let k = 0; k < SIGHT; k++) {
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
      }
      for (const v of others) {
        const far = distance(v, v.size, at.x, at.y)
        if (far > wide + 3 || !this.yields(trip, v)) continue
        const meets = Math.cos(car.angle - v.angle) < -0.5
        best = Math.min(best, stop(k, meets ? 26 : 8))
      }
      // On the crossing itself it only gets off as fast as it can.
      if (stop(k, 0) > 0) {
        if (trains?.closed(at.x, at.y)) best = Math.min(best, stop(k, 14))
        for (const [x, y, u, v, , number] of this.map.world.lights)
          if (
            lightOf(number) !== 2 &&
            at.u * u + at.v * v > 0.7 &&
            Math.abs((x * M - at.x) * at.u + (y * M - at.y) * at.v) < STEP &&
            Math.hypot(x * M - at.x, y * M - at.y) < 6 * M
          )
            best = Math.min(best, stop(k, 4))
      }
    }
    return best
  }

  /** Two that wait for each other: the one that set out first goes on. */
  private yields(trip: Trip, other: Vehicle) {
    if (trip.stood < 2.5) return true
    const i = this.trips.findIndex((t) => t.car === other),
      its = this.trips[i]
    return !its || its.stood < 2.5 || i < this.trips.indexOf(trip)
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

const outside = (view: View, { x, y }: Spot) =>
  Math.max(view.x - x, x - view.x - view.w, view.y - y, y - view.y - view.h)
