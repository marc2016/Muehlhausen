import { approach, outside } from '../calls/route'
import type { Look } from '../map/art'
import type { View } from '../map/life'
import { M } from '../map/map'
import { type Corner, PEOPLE } from '../map/passers'
import type { Buses } from '../vehicles/buses'
import { distance } from '../vehicles/drive'
import type { Fleet } from '../vehicles/fleet'
import { type Kind, type KindName, KINDS } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import { type Spot, Way } from '../vehicles/roads'
import type { Halts, Place, Traffic } from '../vehicles/traffic'
import type { Country } from './coach'
import { cruise, journey } from './way'

/** What a ride costs in Taler: at first, and for each part of the way, in metres. */
export const FARE = { start: 2, each: 400 }
export const TAXIS: readonly KindName[] = ['taxi', 'taxiVan']

/** How somebody can be driven around. */
export type RideKind = 'taxi' | 'bus' | 'carriage'

/** With horses, and so with a coachman. */
const coached = (v: Vehicle) => !!(KINDS[v.kind] as Kind).team

/** What is so far out of view may leave its place. */
const HIDDEN = 8 * M
/** So many seconds after the call the taxi sets out. */
const WAIT = 8
/** Whoever is further away than this does not want to get in any more, in units. */
const GONE = 60
/** So slow somebody can get in. */
const SLOW = 4
/** A taxi that has to stand so near to its goal for so long stays there. */
const CLOSE = 25 * M
const STUCK = 12
/** It waits so many seconds, unless the player is so far away. */
const KEPT = 300
const AWAY = 45 * M
/** After so many seconds on the way to the player something has gone wrong. */
const LATE = 150
/** A bus that stands for so long in a jam lets people out there. */
const JAM = 12

/** What a taxi does on its way; it can change at any time. */
class Plan implements Halts {
  readonly next = null
  readonly end?: Halts['end']
  holds = false
  stands = false
  there = false

  constructor(end?: Halts['end']) {
    this.end = end
  }

  arrived() {
    this.there = true
  }

  /** It waits at the side of the street. */
  wait() {
    this.holds = this.stands = true
  }
}

type Goal = Spot & { name: string }

interface Taxi {
  vehicle: Vehicle | null
  person: number | Look
  phase: 'called' | 'comes' | 'drives' | 'stands'
  /** When this began. */
  since: number
  plan: Plan
  goal: Goal | null
  /** Was the player in it a moment ago, and how far did it take them, in units? */
  inside: boolean
  way: number
}

interface Village {
  fleet: Fleet
  traffic: Traffic
  buses: Buses
  /** Where carriages go. */
  country(): Country
  /** The player sits in one of them now, and may choose where to go. */
  choose(what: RideKind): void
  /** They are out again. */
  out(): void
  /** Pays at most what the player has, and tells how much that is. */
  pay(price: number): number
  /** The player is out at their goal, which is still so many metres away. */
  walk(goal: Goal): void
  say(text: string): void
  /** In seconds. */
  now(): number
  random(): number
}

/** What a ride of so many metres costs. */
export const fare = (metres: number) =>
  FARE.start + Math.floor(metres / FARE.each)

const taler = (n: number) => `${n} Taler`

/** The player calls a taxi, and is driven around in taxis, buses and carriages. */
export class Rides {
  private readonly village: Village
  private taxi: Taxi | null = null
  /** The bus in which the player is, and where they want to get out. */
  private bus: {
    vehicle: Vehicle
    goal: string | null
    /** They want to get out as soon as it stops. */
    wants: boolean
    next: string | undefined
  } | null = null
  /** What the player wants to get into once it stands. */
  private request: Vehicle | null = null
  private man: Spot = { x: 0, y: 0 }
  private view: View = { x: 0, y: 0, w: 0, h: 0 }

  constructor(village: Village) {
    this.village = village
  }

  /** What the app says about the taxi that the player has called. */
  get current() {
    const { taxi } = this
    if (!taxi) return null
    const { vehicle, phase, inside, goal } = taxi
    return {
      vehicle,
      phase,
      inside,
      goal,
      far: vehicle && this.far(vehicle),
      /** Once the player sees it, it is too late to call it off. */
      open: !inside && (!vehicle || this.hidden(vehicle)),
    }
  }

  /** The taxi that would come, or else one that stands right here. */
  offer() {
    const idle = this.village.fleet.idle(TAXIS),
      free = idle.filter((v) => this.hidden(v))
    return {
      free: free.length > 0,
      near: free.length ? null : (idle[0] ?? null),
    }
  }

  /** Calls a taxi. */
  call(): boolean {
    if (this.taxi || !this.offer().free) return false
    this.taxi = this.hired(null, 'called', this.driver())
    return true
  }

  /** Calls it off. False if the player sees it already. */
  cancel(): boolean {
    const { taxi, current } = this
    if (!taxi) return true
    if (!current!.open) return false
    if (taxi.vehicle) this.village.fleet.dismiss(taxi.vehicle)
    this.taxi = null
    return true
  }

  /** Can the player ride along with a villager in it? */
  takes(v: Vehicle): RideKind | null {
    const { fleet, traffic } = this.village
    if (fleet.joinable(v)) return null
    if (TAXIS.includes(v.kind)) return 'taxi'
    if (coached(v)) return 'carriage'
    return v.kind === 'bus' && traffic.serves(v) ? 'bus' : null
  }

  /** The player wants to ride along; they get in as soon as it stands. */
  ask(v: Vehicle) {
    if (this.takes(v)) this.request = v
  }

  /** What the player is driven around in. */
  get inside(): RideKind | null {
    const v = this.village.fleet.chauffeured
    if (!v) return null
    return v.kind === 'bus' ? 'bus' : coached(v) ? 'carriage' : 'taxi'
  }

  /** Where the taxi takes the player. */
  get goal(): Goal | null {
    return this.taxi?.inside ? this.taxi.goal : null
  }

  /** The stops to which the bus can take the player. */
  get stops(): string[] {
    const { bus } = this,
      { buses } = this.village
    if (!bus) return []
    const at = buses.open(bus.vehicle)
    return buses.ahead(bus.vehicle).filter((name) => name !== at)
  }

  /** The stop where the player gets out. */
  get stop(): string | null {
    return this.bus?.goal ?? null
  }

  /** The bus takes the player to this stop, or just along. */
  rideTo(stop: string | null) {
    const { bus, village } = this
    if (!bus) return
    bus.goal = stop
    bus.wants = false
    village.fleet.rideWith(bus.vehicle)
    village.say(
      stop ? `Der Bus bringt dich zur Haltestelle ${stop}.` : 'Gute Fahrt!',
    )
  }

  /** The taxi or the carriage takes the player to this place. */
  driveTo(name: string, at: Spot): boolean {
    const { say } = this.village,
      v = this.taxi?.vehicle,
      net = v && this.net(v),
      from = v && this.place(v),
      found = net && from && journey(net.roads, from, at, net.ways)
    if (!found) {
      say(
        v && coached(v)
          ? 'Dahin fährt die Kutsche nicht. Sie meidet die Stadt und die B1.'
          : 'Dahin führt von hier keine Straße.',
      )
      return false
    }
    this.setOff(found.way.at.bind(found.way), new Plan(found.end))
    this.taxi!.goal = { name, x: at.x, y: at.y }
    say(`Es geht los: ${name}.`)
    return true
  }

  /** It drives around without a goal. */
  driveAround(): boolean {
    const way = this.around()
    if (!way) {
      this.village.say('Von hier geht es nicht weiter.')
      return false
    }
    this.setOff(way, new Plan())
    this.village.say('Dann fahren wir einfach ein bisschen herum.')
    return true
  }

  /** Lets the player out: a taxi anywhere, a bus at its next stop. */
  getOut() {
    const { taxi, bus } = this,
      { fleet, buses, traffic, say } = this.village
    if (taxi?.inside) taxi.plan.holds = true
    else if (
      bus &&
      !buses.open(bus.vehicle) &&
      traffic.standing(bus.vehicle) < JAM
    ) {
      bus.wants = true
      const [next] = buses.ahead(bus.vehicle)
      return say(`Du steigst an der nächsten Haltestelle aus: ${next}.`)
    }
    fleet.stop()
  }

  /** Call it for every frame in which the player is outside. */
  update(seconds: number, man: Spot, view: View) {
    this.man = { x: man.x, y: man.y }
    this.view = { x: view.x, y: view.y, w: view.w, h: view.h }
    this.board()
    if (this.taxi) this.drive(this.taxi, seconds)
    if (this.bus) this.travel(this.bus)
  }

  private board() {
    const { request } = this,
      { fleet, traffic } = this.village
    if (!request) return
    if (
      fleet.ridden ||
      !this.takes(request) ||
      distance(request, request.size, this.man.x, this.man.y) > GONE
    ) {
      this.request = null
      return
    }
    traffic.hail(request)
    if (Math.abs(request.speed) >= SLOW) return
    this.request = null
    const what = this.takes(request)!
    if (what === 'bus')
      this.bus = {
        vehicle: request,
        goal: null,
        wants: false,
        next: this.village.buses.ahead(request)[0],
      }
    else if (!this.take(request)) return
    fleet.rideWith(request)
    this.village.choose(what)
  }

  /** The player gets into this taxi, which waits for what they say. */
  private take(v: Vehicle): boolean {
    const { traffic, say, now } = this.village
    if (this.taxi?.vehicle !== v) {
      const from = this.place(v),
        person = traffic.driver(v) ?? this.driver(),
        plan = new Plan()
      plan.wait()
      const way = from && this.around(v, from)
      if (
        !way ||
        !traffic.lead(v, person, way, plan, this.net(v).roads, from.rough)
      ) {
        say(
          coached(v)
            ? 'Von hier findet der Kutscher keinen Weg. Lenk sie selbst.'
            : 'Von hier kommt das Taxi mit Fahrer nicht weg. Fahr es selbst.',
        )
        return false
      }
      // The one that was called is not needed any more.
      if (this.taxi) this.release(this.taxi)
      this.taxi = { ...this.hired(v, 'stands', person), plan }
    }
    const taxi = this.taxi!
    Object.assign(taxi, {
      phase: 'stands',
      since: now(),
      inside: true,
      way: 0,
      goal: null,
    })
    taxi.plan.wait()
    return true
  }

  private hired(
    vehicle: Vehicle | null,
    phase: Taxi['phase'],
    person: Taxi['person'],
  ): Taxi {
    return {
      vehicle,
      person,
      phase,
      since: this.village.now(),
      plan: new Plan(),
      goal: null,
      inside: false,
      way: 0,
    }
  }

  private driver() {
    return Math.floor(this.village.random() * PEOPLE.length)
  }

  private around(v = this.taxi?.vehicle, from = v && this.place(v)) {
    if (!v || !from) return null
    const { roads, around } = this.net(v)
    return cruise(roads, from, this.village.random, around)
  }

  /** The streets that it takes. */
  private net(v: Vehicle): Pick<Country, 'roads'> & Partial<Country> {
    const { country, traffic } = this.village
    return coached(v) ? country() : { roads: traffic.roads }
  }

  /** Where it can set out. A carriage may have been left far from any street. */
  private place(v: Vehicle): Place | undefined {
    const { traffic, country } = this.village
    if (!coached(v)) return traffic.place(v)
    const { roads, start } = country()
    return traffic.on(v, roads)
      ? traffic.place(v, roads)
      : start(v, traffic.obstacles(v))
  }

  private setOff(way: (corner: number) => Corner | undefined, plan: Plan) {
    const { taxi } = this,
      { traffic, fleet, now } = this.village,
      v = taxi!.vehicle!
    traffic.lead(v, taxi!.person, way, plan, this.net(v).roads)
    Object.assign(taxi!, { plan, phase: 'drives', since: now(), goal: null })
    // Whoever wanted to get out a moment ago has changed their mind.
    fleet.rideWith(v)
  }

  private drive(taxi: Taxi, seconds: number) {
    const { fleet, traffic, now, say, out } = this.village,
      { vehicle: v, plan, phase } = taxi,
      passed = now() - taxi.since
    if (!v) {
      if (passed >= WAIT) this.come(taxi)
      return
    }
    const inside = fleet.chauffeured === v
    if (inside) taxi.way += Math.abs(v.speed) * seconds
    else if (taxi.inside) {
      taxi.inside = false
      out()
      this.settle(taxi)
      plan.wait()
      if (taxi.phase === 'stands' && taxi.goal) this.village.walk(taxi.goal)
      Object.assign(taxi, { phase: 'stands', since: now(), goal: null })
      if (fleet.hired.has(v)) return
    }
    if (!fleet.hired.has(v)) {
      // The player drives it now, or another one.
      this.taxi = null
      return
    }
    const stood = traffic.standing(v)
    if (phase === 'comes') {
      const far = this.far(v)
      if (plan.there || (far < CLOSE && stood > STUCK)) {
        plan.wait()
        Object.assign(taxi, { phase: 'stands', since: now() })
        say('Dein Taxi ist da.')
      } else if (passed > LATE) {
        say('Das Taxi kommt nicht durch.')
        this.release(taxi)
      }
    } else if (phase === 'drives') {
      const { goal } = taxi
      if (!goal) return
      const near = Math.hypot(v.x - goal.x, v.y - goal.y) < CLOSE
      if (!plan.there && !(near && stood > STUCK)) return
      plan.wait()
      Object.assign(taxi, { phase: 'stands', since: now() })
      say(
        `Wir sind da: ${goal.name}. ${coached(v) ? 'Die Kutsche' : 'Das Taxi'} bleibt hier stehen.`,
      )
    } else if (
      phase === 'stands' &&
      !inside &&
      (passed > KEPT || this.far(v) > AWAY)
    )
      this.release(taxi)
  }

  /** The player pays for the way, at most what they have. */
  private settle(taxi: Taxi) {
    const { pay, say } = this.village,
      metres = taxi.way / M
    taxi.way = 0
    // In and out again costs nothing.
    if (metres < 5) return
    const price = fare(metres),
      paid = pay(price)
    say(
      paid === price
        ? `Das macht ${taler(price)}. Danke fürs Mitfahren!`
        : `Das macht ${taler(price)}. Du hast nur ${taler(paid)}? Passt schon!`,
    )
  }

  /** It comes to the player from out of view. */
  private come(taxi: Taxi) {
    const { fleet, traffic, now, say, random } = this.village,
      free = fleet.idle(TAXIS).filter((v) => this.hidden(v)),
      v = free[Math.floor(random() * free.length)],
      found = v && approach(traffic.roads, this.man, this.view, v.size.length)
    if (!found) {
      say('Gerade kann kein Taxi zu dir kommen.')
      this.taxi = null
      return
    }
    const { way, along, end } = found,
      plan = new Plan(end)
    traffic.send(
      v,
      new Way(traffic.roads, way[0], way[1], along, random, (i) => way[i]),
      taxi.person,
      plan,
    )
    Object.assign(taxi, { vehicle: v, plan, phase: 'comes', since: now() })
  }

  /** It drives on, and later stands at its place again. */
  private release({ vehicle: v, person }: Taxi) {
    const { fleet, traffic } = this.village
    this.taxi = null
    if (!v || !fleet.hired.has(v)) return
    const way = this.hidden(v) ? null : this.around(v)
    if (way && traffic.lead(v, person, way, new Plan(), this.net(v).roads))
      traffic.relieve(v)
    else fleet.dismiss(v)
  }

  private travel(bus: NonNullable<Rides['bus']>) {
    const { fleet, buses, say, out } = this.village,
      { vehicle: v } = bus
    if (fleet.chauffeured !== v) {
      this.bus = null
      out()
      return
    }
    const at = buses.open(v)
    if (at) {
      if (at === bus.goal) say(`Du bist da: Haltestelle ${at}.`)
      if (at === bus.goal || bus.wants) {
        bus.goal = null
        bus.wants = true
        fleet.stop()
      }
      return
    }
    const [next] = buses.ahead(v)
    if (next === bus.next) return
    bus.next = next
    if (next) say(`Nächster Halt: ${next}.`)
  }

  private far({ x, y }: Spot) {
    return Math.hypot(x - this.man.x, y - this.man.y)
  }

  private hidden(at: Spot) {
    return outside(this.view, at) > HIDDEN
  }
}
