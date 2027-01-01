import type { Look } from '../map/art'
import type { View } from '../map/life'
import { type GameMap, M } from '../map/map'
import { type Corner, PEOPLE } from '../map/passers'
import { dressed } from '../map/wardrobe'
import { wrap } from '../vehicles/drive'
import type { Fleet } from '../vehicles/fleet'
import { fly, HEIGHT, HELICOPTER } from '../vehicles/helicopter'
import { type Kind, KINDS } from '../vehicles/kinds'
import { AWAY, type Vehicle } from '../vehicles/parked'
import { clothes } from '../vehicles/rider'
import { type Spot, Way } from '../vehicles/roads'
import type { Halts, Traffic } from '../vehicles/traffic'
import { type Flight, flight } from './flight'
import { type Order, type OrderId, ORDERS } from './orders'
import { approach, outside, street } from './route'

/** What is so far out of view may leave its place. */
const HIDDEN = 8 * M
/** Seconds between two looks for the way while the player waits. */
const LOOK = 1.5
/** A helicopter needs so many seconds to come in and land. */
const AIR = 6
/** So much slower than at best the drive is in the long run, plus the parking. */
const PACE = 60
const PARKING = 3
/** Held up so near to the player for so long, the driver gets out right there. */
const CLOSE = 14 * M
const HELD = 2.5
/** Held up in view for so long, longer than any red light, also further away. */
const QUEUE = 16
/** After so many seconds more than planned something has gone wrong. */
const LATE = 45
/** Nobody else drives it away for so many seconds. */
const KEPT = 300
/** The tow truck fetches the last car only from further away than this. */
const WALK = 40 * M
/** So near the player sees it without being told where it is. */
const HERE = 20 * M

const WORDS = ['Bitte schön, dein Wagen!', 'Da bin ich. Gute Fahrt!']
const PILOT = ['Guten Flug!', 'Bitte einsteigen!']

/** It waits, comes, a car is let down, and in the end it stands there. */
export type Phase = 'waits' | 'comes' | 'unloads' | 'there'

interface Call {
  order: Order
  phase: Phase
  /** When it should be there. */
  due: number
  /** When the way is looked for again. */
  look: number
  vehicle: Vehicle | null
  /** What stands there in the end. */
  name: string
  stop: { holds: boolean; there: boolean } | null
  /** The last corner of its way. */
  end: Corner | null
  /** Where the car on the tow truck was. */
  from: { car: Vehicle; x: number; y: number; angle: number } | null
  flight: Flight | null
  pilot: number
}

/** What the list says about one of the orders. */
export interface Offer {
  order: Order
  /** Somebody can bring it. */
  free: boolean
  /** Otherwise the nearest that stands in view. */
  near: Vehicle | null
  /** What would come. */
  sample: Vehicle | null
  /** It brings the car of the player along. */
  brings: boolean
}

interface Village {
  map: GameMap
  fleet: Fleet
  traffic: Traffic
  /** A meadow without anything on it. */
  soft(x: number, y: number): boolean
  alight(
    person: number | Look,
    at: Spot,
    street: [Corner, Corner],
    words: string,
  ): void
  say(text: string): void
  /** What was called is there; `far` if it is not beside the player. */
  arrived(text: string, name: string, vehicle: Vehicle, far: boolean): void
  /** It is no longer the player's. */
  over(): void
  /** Seconds that also go on while the player is in a house. */
  now(): number
  random(): number
}

/** The vehicles that the player calls with the phone, one at a time. */
export class Calls {
  private call: Call | null = null
  /** The car that the player drove last. */
  private last: Vehicle | null = null
  /** What came before comes again. */
  private readonly mine = new Map<OrderId, Vehicle>()
  private readonly village: Village
  private man: Spot = { x: 0, y: 0 }
  private view: View = { x: 0, y: 0, w: 0, h: 0 }

  constructor(village: Village) {
    this.village = village
  }

  /** What is on its way or stands ready. */
  get current() {
    const { call } = this
    if (!call) return null
    const { phase, name, vehicle, order } = call,
      left = Math.ceil(call.due - this.village.now())
    return {
      order,
      phase,
      name,
      vehicle,
      seconds: Math.max(0, left),
      /** Once the player sees it, it is too late to call it off. */
      open: phase === 'waits' || (phase === 'comes' && this.hidden(vehicle!)),
    }
  }

  /** All that can be called, and how. */
  offers(): Offer[] {
    return ORDERS.map((order) => {
      const sample = this.pick(order),
        idle = this.village.fleet.idle(order.kinds),
        near = idle.sort((a, b) => this.far(a) - this.far(b))[0] ?? null
      return {
        order,
        free: !!sample,
        near: sample ? null : near,
        sample: sample ?? near,
        brings: order.id === 'tow' && !!this.fetched(),
      }
    })
  }

  /** Calls something. Whatever was on its way turns back. */
  order(id: OrderId): boolean {
    const { village } = this,
      order = ORDERS.find((one) => one.id === id)!
    if (!this.cancel()) return false
    const kind: Kind = KINDS[order.kinds[0]]
    if (!this.pick(order)) return false
    if (kind.flies ? !this.landing() : !this.way(kind.size.length)) {
      village.say(
        kind.flies
          ? 'Hier ist kein Platz zum Landen. Geh auf eine Wiese.'
          : 'Hierhin führt keine Straße.',
      )
      return false
    }
    this.call = {
      order,
      phase: 'waits',
      due: village.now() + order.wait,
      look: 0,
      vehicle: null,
      name: order.name,
      stop: null,
      end: null,
      from: null,
      flight: null,
      pilot: 0,
    }
    return true
  }

  /** Calls it off. False if the player sees it already. */
  cancel(): boolean {
    const { current, call } = this
    if (!call || !current) return true
    if (call.phase !== 'there') {
      if (!current.open) return false
      this.withdraw(call)
    }
    this.end()
    return true
  }

  update(seconds: number, man: Spot, view: View) {
    this.man = { x: man.x, y: man.y }
    this.view = { x: view.x, y: view.y, w: view.w, h: view.h }
    const { call } = this,
      { fleet } = this.village,
      { driven } = fleet
    if (driven && (KINDS[driven.kind] as Kind).towable) this.last = driven
    if (!call) return
    if (driven && driven === call.vehicle) return this.end()
    if (call.phase === 'waits') this.wait(call)
    else if (call.phase === 'comes') {
      if (call.flight) this.land(call, seconds)
      else this.come(call)
    } else if (call.phase === 'unloads') this.unload(call)
    // Somebody else has it, or nobody wanted it after all.
    else if (
      fleet.moved(call.vehicle!) ||
      call.vehicle!.x <= AWAY / 2 ||
      this.village.now() > call.due + KEPT
    )
      this.end()
  }

  private end() {
    if (this.call?.phase === 'there') this.village.over()
    this.call = null
    this.village.traffic.reserved = null
  }

  private far({ x, y }: Spot) {
    return Math.hypot(x - this.man.x, y - this.man.y)
  }

  private hidden(at: Spot) {
    return outside(this.view, at) > HIDDEN
  }

  /** What would come: what came before, or what is furthest away. */
  private pick({ id, kinds }: Order): Vehicle | null {
    const list = this.village.fleet
        .idle(kinds)
        .filter((v) => this.hidden(v))
        .sort((a, b) => this.far(b) - this.far(a)),
      before = this.mine.get(id)
    return (before && list.includes(before) ? before : list[0]) ?? null
  }

  /** The car that the tow truck would bring. */
  private fetched(): Vehicle | null {
    const { last } = this,
      { fleet } = this.village
    return last &&
      last.x > AWAY / 2 &&
      this.far(last) > WALK &&
      this.hidden(last) &&
      fleet.idle([last.kind]).includes(last)
      ? last
      : null
  }

  private way(length: number) {
    return approach(this.village.traffic.roads, this.man, this.view, length)
  }

  private landing() {
    const { fleet, traffic, soft } = this.village,
      sorted = fleet.sorted()
    return flight(
      {
        blocked: (x, y) => sorted.blocked(x, y),
        road: (x, y) => fleet.road(x, y),
      },
      soft,
      this.man,
      this.view,
      (at) => traffic.roads.inside(at, 6 * M),
    )
  }

  /** It sets out just in time. */
  private wait(call: Call) {
    const now = this.village.now(),
      left = call.due - now,
      { flies, size }: Kind = KINDS[call.order.kinds[0]]
    if (now < call.look) return
    call.look = now + LOOK
    if (flies) {
      if (left > AIR) return
      const flight = this.landing()
      if (flight) return this.takeOff(call, flight)
    } else {
      const way = this.way(size.length)
      if (way) {
        const time = way.long / Math.min(PACE, size.speed * 0.55) + PARKING
        if (left <= time) this.setOut(call, way, time)
        return
      }
    }
    // The player is where nothing gets to, and may come out again.
    call.due = Math.max(call.due, now + AIR)
  }

  private start(call: Call): Vehicle | null {
    const v = this.pick(call.order)
    if (!v) {
      this.village.say(`Gerade ist kein ${call.order.name} frei.`)
      this.end()
      return null
    }
    this.mine.set(call.order.id, v)
    call.vehicle = v
    call.phase = 'comes'
    call.pilot = Math.floor(this.village.random() * PEOPLE.length)
    v.blue = false
    return v
  }

  private setOut(
    call: Call,
    { way, along, end }: NonNullable<ReturnType<typeof approach>>,
    time: number,
  ) {
    const { fleet, traffic, random, now } = this.village,
      car = call.order.id === 'tow' ? this.fetched() : null,
      v = this.start(call)
    if (!v) return
    const stop = { holds: false, there: false },
      halts: Halts = {
        next: null,
        end,
        get holds() {
          return stop.holds
        },
        arrived: () => (stop.there = true),
      }
    call.due = now() + time
    call.stop = stop
    call.end = way[way.length - 1]
    traffic.send(
      v,
      new Way(traffic.roads, way[0], way[1], along, random, (i) => way[i]),
      call.pilot,
      halts,
    )
    traffic.reserved = v
    if (!car) return
    call.from = { car, x: car.x, y: car.y, angle: car.angle }
    fleet.loadUp(v, car)
  }

  /** Nobody has seen it yet, so everything is as it was before. */
  private withdraw({ vehicle, from }: Call) {
    if (!vehicle) return
    this.village.fleet.dismiss(vehicle)
    if (from) {
      const { car, ...place } = from
      Object.assign(car, place)
    }
  }

  private come(call: Call) {
    const { fleet, traffic, now } = this.village,
      v = call.vehicle!,
      stop = call.stop!
    if (!fleet.hired.has(v)) {
      // The player has asked the driver to get out, or another player has it.
      if (!fleet.moved(v)) this.ready(call)
      else this.again(call)
      return
    }
    const late = now() > call.due + LATE
    if (late && this.hidden(v)) {
      this.withdraw(call)
      return this.again(call)
    }
    if (
      !stop.there &&
      !late &&
      (traffic.standing(v) < QUEUE || this.hidden(v)) &&
      (traffic.standing(v) < HELD || this.far(v) > CLOSE)
    )
      return
    if (v.load && fleet.letDown(v)) {
      stop.holds = true
      call.phase = 'unloads'
      return
    }
    traffic.park(v, this.words(WORDS))
    this.ready(call)
  }

  /** Another one comes. */
  private again(call: Call) {
    Object.assign(call, {
      phase: 'waits',
      vehicle: null,
      stop: null,
      flight: null,
      from: null,
      due: this.village.now() + 10,
    })
  }

  /** The car of the player rolls off the tow truck, which then drives on. */
  private unload(call: Call) {
    const { traffic, fleet } = this.village,
      truck = call.vehicle!
    if (truck.load && fleet.hired.has(truck)) return
    if (fleet.hired.has(truck)) {
      call.stop!.holds = false
      // Out of a dead end no villager finds the way.
      if (traffic.roads.next.get(call.end!)?.length) traffic.relieve(truck)
      else traffic.park(truck, this.words(WORDS))
    }
    call.vehicle = call.from!.car
    call.name = 'Auto'
    this.ready(call)
  }

  private takeOff(call: Call, flight: Flight) {
    const v = this.start(call)
    if (!v) return
    const { fleet, map, now } = this.village,
      { pilot } = call
    call.flight = flight
    call.due = now() + AIR
    fleet.hired.set(v, clothes(dressed(PEOPLE[pilot], pilot, map.season)))
    Object.assign(v, flight.from, {
      speed: HELICOPTER.speed * 0.6,
      high: HEIGHT,
      aloft: true,
    })
  }

  /** The helicopter flies to its place, turns as it is to stand, and lands. */
  private land(call: Call, seconds: number) {
    const { fleet, traffic, alight } = this.village,
      v = call.vehicle!,
      { to } = call.flight!
    if (!fleet.hired.has(v)) return this.again(call)
    const dx = to.x - v.x,
      dy = to.y - v.y,
      far = Math.hypot(dx, dy),
      turn = wrap(to.angle - v.angle),
      above = far < 1 && Math.abs(turn) < 0.05
    if (v.high && v.aloft && far > 12) {
      const push = Math.max(
        0.2,
        Math.min(1, Math.sqrt(300 * far) / HELICOPTER.speed),
      )
      fly(fleet, () => true, v, (dx / far) * push, (dy / far) * push, seconds)
      return
    }
    // The last steps it hovers.
    if (v.high && !v.speed) {
      const by = Math.min(1, (20 * seconds) / (far || 1))
      v.x += dx * by
      v.y += dy * by
      v.angle += Math.sign(turn) * Math.min(Math.abs(turn), 2 * seconds)
      if (above && v.aloft) v.aloft = false
    }
    fly(fleet, () => true, v, 0, 0, seconds)
    if (v.high) {
      // Something has got in the way below.
      if (above && v.aloft) {
        const other = this.landing()
        if (other) call.flight = other
      }
      return
    }
    fleet.hired.delete(v)
    const at = fleet.beside(v),
      near = street(traffic.roads, v)
    if (at && near) alight(call.pilot, at, near, this.words(PILOT))
    this.ready(call)
  }

  private ready(call: Call) {
    const { traffic, arrived, now } = this.village,
      v = call.vehicle!,
      far = this.far(v)
    call.phase = 'there'
    call.due = now()
    traffic.reserved = v
    arrived(
      `Dein ${call.name} ist da${far > HERE ? `, ${Math.round(far / M / 10) * 10} m von dir` : ''}.`,
      call.name,
      v,
      far > HERE,
    )
  }

  private words(list: string[]) {
    return list[Math.floor(this.village.random() * list.length)]
  }
}
