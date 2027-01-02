import { bubble, type Car } from '../map/creatures'
import { type Life, SAID, type View } from '../map/life'
import { dislike } from '../map/footway'
import { type GameMap, type Item, M } from '../map/map'
import { type Corner, type Passer, PEOPLE } from '../map/passers'
import { fits } from '../map/player'
import { type Motion, place } from './drive'
import type { Fleet } from './fleet'
import { KINDS } from './kinds'
import {
  type BusLine,
  type BusStop,
  type Call,
  calls,
  LINES,
  reached,
  route,
  stopsOf,
  whole,
} from './line'
import type { Line, Service as Served } from '../timetable/lines'
import type { Vehicle } from './parked'
import { type Spot, Way } from './roads'
import type { Halts, Traffic } from './traffic'

/** The front door is for getting on, the other one for getting off. */
const DOORS = { on: 38, off: -4 }
/** So near to the view people wait at a stop, and so far away no more. */
const NEAR = 6 * M
const FAR = 40 * M
/** The most who wait at a stop, and the most in a bus. */
const WAIT = 4
const SEATS = 24
/** From so far passers-by come to a stop, and one tries it each second. */
const COME = 14 * M
const LUCK = 0.12
/** The doors are open at least and at most so long, in seconds. */
const SHORT = 4
const LONG = 16
/** Out of sight a bus waits so long at a stop if another is shortly ahead. */
const PAUSE = 40
/** Between two who get off. */
const NEXT = 0.9
/** Whoever gets on rides so many stops at the most. */
const RIDE = 5
/** A bus that nobody uses drives its line again after so many seconds. */
const BACK = 45
const ALONE = 60 * M
/** What the player reads stays so long. */
const READ = 3.5
/** How fast a bus gets on in the long run, in units, and how long each stop takes. */
const PACE = 75
const HALT = 7

const THANKS = ['Danke!', 'Tschüss!', 'Bis die Tage!', 'Schönen Tag noch!']
const DRIVEN = ['Danke fürs Mitnehmen!', 'Gut gefahren!', 'Tschüss, danke!']

interface Rider {
  person: number
  /** So many stops are left. */
  left: number
}

/** A stop with those who wait there. */
interface Shelter {
  stop: BusStop
  street: [Corner, Corner]
  /** Where there is room to wait, and which side people look to. */
  spots: Spot[]
  side: 0 | 1 | 2 | 3
  waiting: Passer[]
  awake: boolean
}

/** One direction of a line. */
interface Service {
  line: BusLine
  way: Corner[]
  calls: Call[]
}

/** What a bus shows in front, such as "Linie 2" and "nach Uelzen". */
export interface Sign {
  line: string
  goal: string | null
}

/** The doors are open. */
interface Opening {
  shelter: Shelter
  time: number
  next: number
}

class Bus implements Halts {
  readonly car: Vehicle
  readonly riders: Rider[] = []
  service?: Service
  way?: Way
  /** The corner of the line at which its way began. */
  from = 0
  call = 0
  opening: Opening | null = null
  /** It has just been at the stop here and is not to open its doors again. */
  served: BusStop | null = null
  idle = 0
  words = ''
  read = 0

  constructor(car: Vehicle) {
    this.car = car
  }

  get next() {
    const call = this.service?.calls[this.call]
    // Not right after it at the same one, where a line has a single stop.
    if (!call || (call.stop === this.served && this.corner < this.left + 2))
      return null
    return call.front
  }
  get holds() {
    return !!this.opening
  }
  /** So many corners are behind it, and were when it left the last stop. */
  get corner() {
    return this.way?.passed ?? 0
  }
  left = 0
  /** Which part of the line is behind it. */
  get part() {
    const n = this.service?.way.length ?? 1
    return ((this.from + this.corner) % n) / n
  }
  /** Set by the traffic when it stands at the next stop. */
  there = false
  arrived() {
    this.there = true
  }
}

const outside = (view: View, { x, y }: Spot) =>
  Math.max(view.x - x, x - view.x - view.w, view.y - y, y - view.y - view.h)

/** The buses of the lines, their stops and their passengers. */
export class Buses {
  readonly services: Service[] = []
  readonly shelters: Shelter[] = []
  /** All stops of the map, also those at which no line stops. */
  private readonly stops: BusStop[]
  private readonly all: Bus[]
  private second = 0
  private readonly map: GameMap
  private readonly fleet: Fleet
  private readonly traffic: Traffic
  private readonly life: Life
  private readonly random: () => number
  private readonly pictures = new Map<string, ReturnType<typeof bubble>>()
  /** The doors of a bus near the player open. */
  onOpen: (at: Spot) => void = () => {}

  constructor(
    map: GameMap,
    fleet: Fleet,
    traffic: Traffic,
    life: Life,
    random: () => number = Math.random,
    lines = LINES,
  ) {
    this.map = map
    this.fleet = fleet
    this.traffic = traffic
    this.life = life
    this.random = random
    // Those that stand somewhere from the beginning take people along, too.
    this.all = fleet.vehicles
      .filter(({ kind }) => kind === 'bus')
      .map((car) => new Bus(car))
    const stops = stopsOf(map),
      { roads } = traffic
    this.stops = stops
    for (const line of stops.length ? lines : [])
      for (const via of line.ways) {
        const way = route(roads, via)
        if (way.length)
          this.services.push({ line, way, calls: calls(roads, way, stops) })
      }
    for (const { way, calls: list } of this.services)
      for (const { stop, edge } of list)
        if (!this.shelters.some((s) => s.stop === stop))
          this.shelters.push(
            this.shelter(stop, [way[edge], way[(edge + 1) % way.length]]),
          )
    this.mine.forEach((bus, i) => {
      const duty = this.duty(i)
      if (!duty) return
      const { service, turn } = duty
      this.start(bus, service, (turn + this.random() / 3) / service.line.buses)
    })
  }

  /** Which way the bus with this number drives, and the how manieth of them it is. */
  private duty(number: number): { service: Service; turn: number } | null {
    let left = number
    const { services } = this
    // First one in each direction of every line, then the second ones, and so on.
    for (let turn = 0; ; turn++) {
      const round = services.filter(({ line }) => line.buses > turn)
      if (!round.length) return null
      if (left < round.length) return { service: round[left], turn }
      left -= round.length
    }
  }

  /** The buses of the lines; the others only stand somewhere. */
  private get mine() {
    return this.all.filter(({ car }) => this.fleet.buses.includes(car))
  }

  /** Those who wait or are on their way to a door. */
  get waiting(): Passer[] {
    return this.shelters.flatMap((s) => s.waiting)
  }

  /** The buses that are on their way with a driver. */
  get out(): Car[] {
    return this.mine
      .filter(({ car }) => this.fleet.hired.has(car))
      .map(({ car }) => car)
  }

  /**
   * The stop that is nearest to a place, and in how many seconds the next bus is
   * likely to be there; null if none is on its way.
   */
  next(at: Spot): {
    stop: BusStop
    seconds: number | null
    /** Which bus that is, such as "Linie 2 zum See". */
    name: string | null
  } | null {
    const far = ({ stop }: Shelter) => Math.hypot(stop.x - at.x, stop.y - at.y)
    if (!this.shelters.length) return null
    const { stop } = this.shelters.reduce((a, b) => (far(b) < far(a) ? b : a))
    let seconds: number | null = null,
      name: string | null = null
    for (const bus of this.mine) {
      if (!bus.service || !bus.way || !this.traffic.serves(bus.car)) continue
      const { calls: list } = bus.service,
        i = list.findIndex(
          (_, k) => list[(bus.call + k) % list.length].stop === stop,
        )
      if (i < 0) continue
      const time = this.until(bus, i)
      if (seconds === null || time < seconds) {
        seconds = time
        const { line, goal } = this.sign(
          bus.service,
          (bus.call + i) % list.length,
        )
        name = goal ? `${line} ${goal}` : line
      }
    }
    return { stop, seconds, name }
  }

  /** Which line it is, and where the bus goes when it leaves the stop with this number. */
  private sign({ line, calls: list }: Service, call: number): Sign {
    let goal: string | null = null
    for (let k = 1; k <= list.length && !goal; k++) {
      const { name } = list[(call + k) % list.length].stop
      // It does not say that it goes to where it is, unless it goes nowhere else.
      if (k < list.length && name === list[call].stop.name) continue
      goal = line.towards.find(({ stop }) => stop === name)?.words ?? null
    }
    return { line: `Linie ${line.name}`, goal }
  }

  /** The line and the direction of a bus with a driver. */
  title(car: Vehicle): Sign | null {
    const bus = this.all.find((one) => one.car === car)
    if (!bus?.service?.calls.length || !this.traffic.serves(car)) return null
    const { length } = bus.service.calls
    // Between two stops it shows what it showed at the last one.
    return this.sign(
      bus.service,
      bus.opening ? bus.call : (bus.call + length - 1) % length,
    )
  }

  /** In how many seconds a bus is likely to be at the stop after so many others. */
  private until(bus: Bus, others: number): number {
    const { way, calls: list } = bus.service!,
      call = list[(bus.call + others) % list.length],
      long = whole(way),
      there = reached(way, call.edge, call.along),
      // Its front wheels may be a little past the sign while it stands there.
      left = Math.max(
        0,
        ((there - this.place(bus) + 8 * M + long) % long) - 8 * M,
      )
    return left / PACE + others * HALT
  }

  /** How far a bus has come on its line, in units. */
  private place({ service, from, corner, way }: Bus) {
    const { length } = service!.way
    return reached(service!.way, (from + corner) % length, way!.along)
  }

  /** The line in both directions. */
  lines(): Line[] {
    return this.services.map((service) => {
      const { way, calls: list } = service,
        long = whole(way),
        at = list.map(({ edge, along }) => reached(way, edge, along)),
        /** How far it is from a stop to a place ahead, and from stop to stop. */
        ahead = (i: number, to: number) => (to - at[i] + long) % long,
        next = (i: number) => (i + 1) % list.length
      return {
        name: service.line.name,
        stops: list.map(({ stop }) => stop),
        legs: list.map(({ edge, front }, i) => {
          const { edge: end, front: to } = list[next(i)],
            n = (end - edge + way.length) % way.length,
            between = Array.from(
              { length: n },
              (_, k) => way[(edge + 1 + k) % way.length],
            )
          return [front, ...between, to].map(({ x, y }) => ({ x, y }))
        }),
        now: () => {
          const out = this.mine.filter(
            (bus) =>
              bus.service === service &&
              bus.way &&
              this.traffic.serves(bus.car),
          )
          return {
            seconds: list.map((_, i) =>
              out.length
                ? Math.min(
                    ...out.map((bus) =>
                      this.until(
                        bus,
                        (i - bus.call + list.length) % list.length,
                      ),
                    ),
                  )
                : null,
            ),
            here: list.map(({ stop }) =>
              out.some(({ opening }) => opening?.shelter.stop === stop),
            ),
            on: out.map((bus) => {
              const leg = (bus.call + list.length - 1) % list.length,
                whole = ahead(leg, at[bus.call]) || long,
                gone = ahead(leg, this.place(bus))
              // It may stand a little before or past a stop.
              return {
                leg,
                part: gone > long - 16 * M ? 0 : Math.min(1, gone / whole),
              }
            }),
          }
        },
      }
    })
  }

  /** The stop whose sign is at most so far from a place, in units. */
  stopAt(at: Spot, reach: number): BusStop | undefined {
    const far = ({ x, y }: BusStop) => Math.hypot(x - at.x, y - at.y)
    return this.stops
      .filter((stop) => far(stop) <= reach)
      .sort((a, b) => far(a) - far(b))[0]
  }

  /** What stops at the sign of a stop: each direction of each line by itself. */
  servedAt(stop: BusStop): Served[] {
    const lines = this.lines(),
      names = [...new Set(lines.map(({ name }) => name))]
    return this.services.flatMap((service, n) => {
      const { way, calls: list, line } = service,
        call = list.findIndex((one) => one.stop === stop)
      if (call < 0) return []
      const long = whole(way),
        at = ({ edge, along }: Call) => reached(way, edge, along),
        out = this.mine.filter(
          (bus) =>
            bus.service === service && bus.way && this.traffic.serves(bus.car),
        ),
        after: Served['after'] = []
      for (let k = 1; k < list.length; k++) {
        const next = list[(call + k) % list.length]
        if (next.stop === stop) break
        after.push({
          name: next.stop.name,
          seconds:
            ((at(next) - at(list[call]) + long) % long) / PACE + k * HALT,
        })
      }
      return [
        {
          name: line.name,
          number: names.indexOf(line.name),
          goal: this.sign(service, call).goal,
          seconds: out
            .map((bus) =>
              bus.opening?.shelter.stop === stop
                ? 0
                : this.until(
                    bus,
                    (call - bus.call + list.length) % list.length,
                  ),
            )
            .sort((a, b) => a - b),
          here: out.some(({ opening }) => opening?.shelter.stop === stop),
          after,
          line: lines[n],
        },
      ]
    })
  }

  /** The next stops of a bus with a driver, each once; the first is the one it is at. */
  ahead(car: Vehicle): string[] {
    const bus = this.all.find((one) => one.car === car)
    if (!bus?.service || !this.traffic.serves(car)) return []
    const { calls: list } = bus.service
    return [
      ...new Set(
        list.map((_, k) => list[(bus.call + k) % list.length].stop.name),
      ),
    ]
  }

  /** The stops ahead, as above, and the whole way of the line there and back. */
  course(car: Vehicle): { stops: BusStop[]; way: Spot[] } | null {
    const bus = this.all.find((one) => one.car === car),
      names = this.ahead(car)
    if (!bus?.service || !names.length) return null
    const { calls: list, way } = bus.service,
      next = list.map((_, k) => list[(bus.call + k) % list.length].stop)
    return {
      stops: names.map((name) => next.find((stop) => stop.name === name)!),
      way: [...way, way[0]],
    }
  }

  /** The name of the stop where its doors are open. */
  open(car: Vehicle): string | null {
    const bus = this.all.find((one) => one.car === car)
    return bus?.opening?.shelter.stop.name ?? null
  }

  /** The stop at which a bus stands, and whether people get on or off just now. */
  standsAt(car: Vehicle): { stop: BusStop; busy: boolean } | null {
    const stop = Math.abs(car.speed) < 4 ? this.beside(car) : undefined
    return (
      (stop && {
        stop,
        busy: !!this.all.find((one) => one.car === car)?.opening,
      }) ??
      null
    )
  }

  /**
   * For each direction of each line, the stops that a player can serve, with the place
   * for the front of the bus.
   */
  tours(): { line: string; calls: readonly Call[]; way: readonly Corner[] }[] {
    return this.services.map(({ line, calls, way }) => ({
      line: line.name,
      way,
      // Some signs stand too far from the lane, where only a driver of the line stops.
      calls: calls.filter(({ stop, edge, front }) => {
        const a = way[edge],
          b = way[(edge + 1) % way.length],
          at = { ...front, angle: Math.atan2(b.y - a.y, b.x - a.x), speed: 0 },
          [x, y] = place(at, -KINDS.bus.size.length / 2, 0)
        return this.beside({ ...at, x, y }) === stop
      }),
    }))
  }

  /** How many passengers are in it? */
  riders(car: Vehicle) {
    return this.all.find((bus) => bus.car === car)?.riders.length ?? 0
  }

  update(seconds: number, view: View) {
    this.second += seconds
    const chance = this.second >= 1
    if (chance) this.second = 0
    for (const shelter of this.shelters) this.gather(shelter, view, chance)
    for (const bus of this.all) this.run(bus, seconds, view)
  }

  private shelter(stop: BusStop, street: [Corner, Corner]): Shelter {
    const [a, b] = street,
      long = Math.hypot(b.x - a.x, b.y - a.y) || 1,
      u = (b.x - a.x) / long,
      v = (b.y - a.y) / long,
      spots: Spot[] = []
    // Beside the sign and not too close to each other; where it stands on the grass,
    // nearer to the street.
    for (const along of [-14, -28, 14, -42, 28, -56, 42, -70])
      for (const out of [2, 0, 4, -2, 6, -4, -8, -12, -16, -20, -24]) {
        const x = stop.x + u * along - v * out,
          y = stop.y + v * along + u * out
        if (spots.length >= WAIT) break
        // On the pavement or the verge, not in somebody's garden.
        if (this.map.edge(1, x, y) < 2 || dislike(this.map, x, y) > 3) continue
        if (!fits(this.fleet, x, y)) continue
        spots.push({ x, y })
        break
      }
    const side = Math.abs(v) > Math.abs(u) ? (v > 0 ? 2 : 1) : u > 0 ? 3 : 0
    return { stop, street, spots, side, waiting: [], awake: false }
  }

  /** People come to the stop, unless nobody is near enough to see it. */
  private gather(shelter: Shelter, view: View, chance: boolean) {
    const { stop, spots, street, waiting } = shelter,
      far = outside(view, stop)
    for (const p of waiting.filter((one) => one.gone))
      waiting.splice(waiting.indexOf(p), 1)
    if (far > FAR) {
      waiting.length = 0
      shelter.awake = false
      return
    }
    if (!shelter.awake && far < FAR / 1.5) {
      shelter.awake = true
      // Nobody waits there in the middle of the night.
      const n = Math.min(
        spots.length,
        Math.ceil((1 + this.random() * spots.length) * this.life.day.share),
      )
      for (let i = 0; i < n; i++) {
        const p = this.life.stranger(street, waiting)
        Object.assign(p, spots[i])
        p.await(spots[i], shelter.side, true)
        waiting.push(p)
      }
    }
    if (!chance || waiting.length >= spots.length || this.random() > LUCK)
      return
    const p = far < NEAR * 3 && this.life.recruit(stop, COME)
    if (!p) return
    waiting.push(p)
    this.line(shelter)
  }

  /** Everybody goes to a place of their own. */
  private line({ waiting, spots, side }: Shelter) {
    const free = [...spots]
    for (const p of waiting) {
      const i = free.reduce(
          (a, s, k) => (p.distance(s) < p.distance(free[a]) ? k : a),
          0,
        ),
        [spot] = free.splice(i, 1)
      if (spot) p.await(spot, side)
    }
  }

  private start(bus: Bus, service: Service, part: number) {
    const { way, calls: list } = service
    let left = (part % 1) * whole(way),
      from = 0
    for (; ; from = (from + 1) % way.length) {
      const a = way[from],
        b = way[(from + 1) % way.length],
        long = Math.hypot(b.x - a.x, b.y - a.y)
      if (left < long) break
      left -= long
    }
    const at = (i: number) => way[(from + i) % way.length]
    bus.service = service
    bus.from = from
    bus.way = new Way(this.traffic.roads, at(0), at(1), left, this.random, at)
    bus.call = Math.max(
      0,
      list.findIndex(
        ({ edge, along }) =>
          edge > from || (edge === from && along > left + bus.car.size.length),
      ),
    )
    bus.opening = null
    bus.there = false
    bus.served = null
    bus.idle = 0
    this.traffic.send(
      bus.car,
      bus.way,
      Math.floor(this.random() * PEOPLE.length),
      bus,
    )
  }

  private run(bus: Bus, seconds: number, view: View) {
    const { car } = bus,
      { fleet } = this,
      own = car === fleet.driven,
      hired = !own && fleet.hired.has(car) && this.traffic.serves(car)
    bus.read -= seconds
    if (!hired) bus.there = false
    if (hired) {
      this.follow(bus)
      bus.idle = 0
      if (bus.there && !bus.opening)
        this.unlock(bus, bus.service!.calls[bus.call].stop, view)
    } else if (own) {
      const stop = Math.abs(car.speed) < 4 ? this.beside(car) : undefined
      if (!stop) {
        if (bus.opening) this.close(bus)
        if (Math.abs(car.speed) > 20) bus.served = null
      } else if (!bus.opening && bus.served !== stop) {
        this.unlock(bus, stop, view)
        this.tell(bus, stop.name)
      } else if (!bus.opening) {
        // Someone has come to the stop in the meantime.
        const shelter = this.shelters.find((s) => s.stop === stop)!
        if (shelter.waiting.some((p) => p.arrived) && bus.riders.length < SEATS)
          this.unlock(bus, stop, view)
      }
    } else {
      if (bus.opening) this.close(bus)
      // Left somewhere: once nobody is near, a driver fetches it.
      const alone =
        fleet.buses.includes(car) &&
        !fleet.moved(car) &&
        outside(view, car) > ALONE
      bus.idle = alone ? bus.idle + seconds : 0
      if (bus.idle > BACK && this.services.length) this.resume(bus, view)
    }
    if (bus.opening) this.serve(bus, seconds, own)
  }

  /** Puts a bus back on the line where nobody sees it, away from the others. */
  private resume(bus: Bus, view: View) {
    const service =
        this.duty(this.mine.indexOf(bus))?.service ?? this.services[0],
      part = this.random(),
      long = whole(service.way)
    let left = part * long
    for (const [i, a] of service.way.entries()) {
      const b = service.way[(i + 1) % service.way.length]
      left -= Math.hypot(b.x - a.x, b.y - a.y)
      if (left > 0) continue
      const free = this.out.every((o) => Math.hypot(o.x - a.x, o.y - a.y) > FAR)
      if (outside(view, a) > ALONE && free) this.start(bus, service, part)
      return
    }
  }

  /** Looks for the next stop once the bus has passed one without stopping. */
  private follow(bus: Bus) {
    const { way, service, from } = bus,
      n = service!.way.length,
      call = service!.calls[bus.call]
    if (!call || bus.opening) return
    const edge = (from + way!.passed) % n,
      behind = (edge - call.edge + n) % n
    if (behind > 0 && behind < 6) this.skip(bus)
  }

  private skip(bus: Bus) {
    bus.call = (bus.call + 1) % bus.service!.calls.length
    bus.there = false
  }

  /** The stop that is beside the doors of a bus, on their side. */
  private beside(car: Motion): BusStop | undefined {
    const c = Math.cos(car.angle),
      s = Math.sin(car.angle)
    return this.shelters.find(({ stop }) => {
      const dx = stop.x - car.x,
        dy = stop.y - car.y,
        along = dx * c + dy * s,
        right = dy * c - dx * s
      return along > -40 && along < 75 && right > 8 && right < 44
    })?.stop
  }

  private unlock(bus: Bus, stop: BusStop, view: View) {
    const shelter = this.shelters.find((s) => s.stop === stop)!
    bus.opening = { shelter, time: 0, next: 1 }
    if (bus.served !== stop || !!bus.there)
      for (const rider of bus.riders) rider.left--
    bus.served = stop
    if (outside(view, bus.car) < NEAR) this.onOpen(bus.car)
  }

  /** The doors close; who is not in yet waits for the next bus. */
  private close(bus: Bus) {
    const { shelter } = bus.opening!
    bus.opening = null
    bus.left = bus.corner
    if (bus.there) this.skip(bus)
    this.line(shelter)
  }

  private serve(bus: Bus, seconds: number, own: boolean) {
    const { car, riders } = bus,
      opening = bus.opening!,
      { shelter } = opening,
      { waiting, street } = shelter
    opening.time += seconds
    if (!shelter.awake) return this.unseen(bus)
    const off = riders.findIndex(({ left }) => left <= 0)
    if (off >= 0) {
      if (opening.time < opening.next) return
      opening.next = opening.time + NEXT
      const [rider] = riders.splice(off, 1),
        list = own ? DRIVEN : THANKS,
        words = list[Math.floor(this.random() * list.length)]
      this.life.alight(rider.person, this.step(car, DOORS.off), street, words)
      if (own) this.count(bus)
      return
    }
    if (opening.time < 1) return
    const door = this.step(car, DOORS.on)
    let coming = false
    for (const p of waiting) {
      if (p.gone || riders.length >= SEATS) continue
      // Whoever is still far away does not make it.
      if (p.distance(door) > 12 * M) continue
      coming = true
      p.await(door, 0, true)
      if (!p.arrived) continue
      p.gone = true
      riders.push({
        person: p.person,
        left: 1 + Math.floor(this.random() * RIDE),
      })
      if (own) this.count(bus)
    }
    if (own) {
      if (!coming && opening.time > SHORT) this.close(bus)
    } else if ((!coming && opening.time > SHORT) || opening.time > LONG)
      this.close(bus)
  }

  /** Is another bus of the same direction shortly ahead? */
  private follows(bus: Bus) {
    return this.mine.some((other) => {
      if (other === bus || other.service !== bus.service) return false
      const ahead = (other.part - bus.part + 1) % 1
      return (
        this.fleet.hired.has(other.car) && ahead < 0.5 / bus.service!.line.buses
      )
    })
  }

  /** Nobody sees who gets on and off. */
  private unseen(bus: Bus) {
    const { riders } = bus,
      { time } = bus.opening!
    // Right behind another bus it lets some time pass.
    if (time < (this.follows(bus) ? PAUSE : SHORT * 1.5)) return
    for (let i = riders.length; i--;)
      if (riders[i].left <= 0) riders.splice(i, 1)
    for (let n = Math.floor(this.random() * 3); n > 0; n--)
      if (riders.length < SEATS)
        riders.push({
          person: Math.floor(this.random() * PEOPLE.length),
          left: 1 + Math.floor(this.random() * RIDE),
        })
    this.close(bus)
  }

  /** In front of a door. */
  private step(car: Vehicle, along: number): Spot {
    const [x, y] = place(car, along, car.size.width / 2 + 7)
    return { x, y }
  }

  private tell(bus: Bus, words: string) {
    bus.words = words
    bus.read = READ
  }
  private count(bus: Bus) {
    const n = bus.riders.length
    this.tell(bus, n === 1 ? '1 Fahrgast' : `${n || 'Keine'} Fahrgäste`)
  }

  /** What the player reads above the bus. */
  view(): Item[] {
    return this.all.flatMap((bus) => {
      if (bus.read <= 0 || bus.car !== this.fleet.driven) return []
      let c = this.pictures.get(bus.words)
      if (!c) this.pictures.set(bus.words, (c = bubble(bus.words)))
      const { x, y } = bus.car
      return [{ id: bus, c, x: x - c.w / 2, y: y - 46 - c.h, base: SAID }]
    })
  }
}
