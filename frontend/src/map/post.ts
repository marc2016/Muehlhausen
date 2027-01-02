import { faded } from './cast'
import type { KindName } from '../vehicles/kinds'
import { type Air, FAIR, greeting } from './greetings'
import { distance, type Drive } from '../vehicles/drive'
import {
  BIKE_TONES,
  DRIVER,
  PARCEL_VAN,
  parcelVan,
  POST_BIKE,
  postBike,
  POSTMAN,
  VAN_TONES,
} from '../vehicles/delivery'
import type { Regular } from '../vehicles/loans'
import {
  headingOf,
  type Model,
  paint,
  type Picture,
  prepare,
  shownAngle,
  type Tones,
} from '../vehicles/model'
import { type Canvas, type Look, mk, outline, person, put, R } from './art'
import { bubble, type Car, Creature, seenFrom } from './creatures'
import type { Lamp } from './darkness'
import {
  type Doing,
  Lane,
  type Ring,
  spaced,
  type Stop,
  stopsOn,
  Timetable,
} from './deliveries'
import { SAID, type View } from './life'
import type { GameMap, Item } from './map'
import type { Corner } from './passers'
import type { Walker } from './player'
import { allowed } from './oneways'
import { round } from './round'
import { seenAt } from '../vehicles/squash'

/** The hours of the village in which the post is out. */
const OPEN = 7
const CLOSE = 20
/** Nobody appears or vanishes closer to the view than this, in units. */
const HIDDEN = 90
/** So much faster than planned someone makes up for lost time. */
const HASTE = 1.4
/** Someone in the way is told so after this many seconds, and again later. */
const ANGRY = 4
const AGAIN = 9
/** Past something that stands around it goes after so many seconds. */
const PATIENCE = 1.2
/** The ways past it, to the right of the lane, and how fast they are taken. */
const WAYS = [-26, -34, 26]
const SWERVE = 34
/**
 * Two that wait for each other so close together: after so many seconds the later one
 * in the list, such as the bicycle, squeezes past, for which it has so long.
 */
const TOUCH = 150
const STUCK = 6
const SQUEEZE = 3
/** A foot of the pedals after so many units. */
const STEP = 7

/** What it looks like when someone delivers something. */
export interface Trade {
  /** What it drives. */
  kind: KindName
  /** Its name in `Fleet.regulars`. */
  name: string
  size: Pick<Drive, 'length' | 'width'>
  empty: Model
  driven: Model[]
  tones: Record<string, Tones>
  look: Look
  /** What is carried to the door. */
  load: 'parcel' | 'letter' | 'tools'
  /** Units per second on the street and on foot. */
  speed: number
  walk: number
  /** How far from the middle of the street it drives, and between two stops. */
  out: number
  gap: number
  words: string[]
  /** When someone is in the way. */
  angry: string
  sound: 'horn' | 'bell'
  /** Seconds at the door, and after how many rounds everything begins again. */
  hand?: number
  laps?: number
}

const VAN: Trade = {
  name: 'van',
  kind: 'parcelVan',
  size: PARCEL_VAN,
  empty: parcelVan.empty,
  driven: [parcelVan.driven],
  tones: VAN_TONES,
  look: DRIVER,
  load: 'parcel',
  speed: 150,
  walk: 46,
  out: 14,
  gap: 900,
  words: ['Paket für Sie!', 'Paket ist da!', 'Einmal unterschreiben!'],
  angry: 'Lass mich mal durch!',
  sound: 'horn',
}
const BIKE: Trade = {
  name: 'bike',
  kind: 'postBike',
  size: POST_BIKE,
  empty: postBike.empty,
  driven: postBike.driven,
  tones: BIKE_TONES,
  look: POSTMAN,
  load: 'letter',
  speed: 95,
  walk: 38,
  out: 19,
  gap: 500,
  words: ['Post ist da!', 'Heute nur Rechnungen!', 'Ein Brief für Sie!'],
  angry: 'Klingeling! Platz da!',
  sound: 'bell',
}

const outside = (view: View, { x, y }: { x: number; y: number }) =>
  Math.max(view.x - x, x - view.x - view.w, view.y - y, y - view.y - view.h)

export function parcel(): Canvas {
  const [c, g] = mk(10, 9)
  R(g, 0, 0, 10, 9, '#c8934f')
  R(g, 0, 0, 10, 3, '#deb070')
  R(g, 4, 0, 2, 9, '#f0dcb0')
  R(g, 6.5, 4.5, 2.5, 2, '#fff')
  R(g, 1, 5, 2, 1, '#d40511')
  return outline(c)
}
export function letter(): Canvas {
  const [c, g] = mk(7, 5)
  R(g, 0, 0, 7, 5, '#fffdf4')
  for (const [x, y] of [
    [1, 1],
    [2, 2],
    [4, 2],
    [5, 1],
  ])
    R(g, x, y, 1, 0.5, '#a9a596')
  R(g, 3, 2.5, 1, 0.5, '#a9a596')
  return outline(c)
}

/** Who gets off and walks to the door. Someone in the way makes them wait. */
export class Courier extends Creature {
  override girth = 9
  override gone = true
  /** Where to be now. */
  goal = { x: 0, y: 0 }
  full = false
  atDoor = false
  /** Seconds until this one greets again. */
  private shy = 0
  protected readonly trade: Trade
  private readonly air: Air

  constructor(map: GameMap, random: () => number, trade: Trade, air: Air) {
    super(map, random, 0, 0)
    this.trade = trade
    this.air = air
  }

  look() {
    return `post${this.trade.load}${this.side}${this.frame}${this.full}`
  }
  draw() {
    const { side, full, trade } = this,
      body = person(trade.look, side, this.frame)
    if (!full) return body
    const load = trade.load === 'parcel' ? parcel() : letter(),
      [c, g] = mk(body.w + 12, body.h),
      x =
        c.w / 2 -
        load.w / 2 +
        [
          trade.load === 'letter' ? 4 : 0,
          -5,
          5,
          trade.load === 'letter' ? 5 : 0,
        ][side]
    // Whoever turns the back hides most of it.
    if (side === 3) put(g, load, x, 12)
    put(g, body, 6, 0)
    if (side !== 3) put(g, load, x, 13)
    return c
  }

  /** How far from where the timetable wants them. */
  get late() {
    return this.gone ? 0 : this.distance(this.goal)
  }

  tell(list: string[], seconds: number) {
    this.say(list[Math.floor(this.random() * list.length)], seconds)
  }

  protected live(seconds: number, man: Walker) {
    this.shy -= seconds
    if (!this.atDoor && !this.words && this.shy <= 0)
      if (this.distance(man) < 26) {
        this.say(greeting(this.air, this.random), 2)
        this.shy = 25
      }
    const dx = this.goal.x - this.x,
      dy = this.goal.y - this.y,
      left = Math.hypot(dx, dy)
    if (left < 0.05) {
      this.step = 0
      if (this.atDoor) this.side = 3
      return
    }
    // A bit faster than planned, to catch up after a detour.
    const way = Math.min(left, this.trade.walk * 1.7 * seconds)
    this.x += (dx / left) * way
    this.y += (dy / left) * way
    this.turn(dx, dy)
    this.step += way * 0.13
  }
}

/** What is around a vehicle of the post. */
export interface Around {
  /** Is there a vehicle at this place? */
  taken(x: number, y: number): boolean
  /** Passers-by and animals that are not to be run over. */
  walkers: { x: number; y: number }[]
  /** The players on foot, for whom it stops as long as they stand there. */
  players: { x: number; y: number }[]
  /** Is a train about to pass this place? */
  closed(x: number, y: number): boolean
}

/** One vehicle of the post and who drives it. */
export class Delivery implements Car, Regular {
  readonly trade: Trade
  readonly size: Pick<Drive, 'length' | 'width'>
  readonly courier: Courier
  readonly table: Timetable
  x = 0
  y = 0
  angle = 0
  speed = 0
  /** Is it out at all? */
  out = false
  /** What it is heard with in this moment. */
  heard: 'horn' | 'bell' | 'carDoor' | 'couple' | null = null
  words = ''
  /** Its own place in the timetable, behind the real one if it was held up. */
  protected clock = NaN
  /** The real one at the last update. */
  protected due = NaN
  protected far = 0
  protected driving = false
  protected way = 0
  /** How far it is beside its lane, and wants to be. */
  private aside = 0
  private wish = 0
  private held = 0
  /** Seconds that it still may pass the other vehicle of the post closely. */
  private squeeze = 0
  /** Seconds that a whistle still keeps it where it is. */
  halt = 0
  private taken = false
  protected readonly map: GameMap
  readonly lane: Ring
  /** The doors on its round. */
  readonly stops: readonly Stop[]
  protected readonly pictures = new Map<string, Picture>()
  private readonly said = {}
  private readonly left = new Map<Stop, object>()
  private load?: Canvas

  constructor(
    map: GameMap,
    trade: Trade,
    lane: Ring,
    stops: Stop[],
    random: () => number,
    air: Air,
    courier = new Courier(map, random, trade, air),
  ) {
    this.map = map
    this.trade = trade
    this.size = trade.size
    this.lane = lane
    this.stops = stops
    this.table = new Timetable({ long: lane.long * (trade.laps ?? 1) }, stops, {
      speed: trade.speed,
      power: 90,
      walk: trade.walk,
      hand: trade.hand,
    })
    this.courier = courier
  }

  get kind() {
    return this.trade.kind
  }
  get name() {
    return this.trade.name
  }
  get look() {
    return this.trade.look
  }
  get here() {
    return this.out
  }
  /** Who is at a door meanwhile. */
  get walker() {
    return this.courier.gone ? null : this.courier
  }
  hold() {
    this.halt = Math.max(this.halt, 0.5)
  }

  /** Does somebody else have the vehicle? Then the round goes on without it. */
  get away() {
    return this.taken
  }
  set away(is) {
    if (is === this.taken) return
    this.taken = is
    if (!is) return
    this.out = false
    this.words = ''
    this.courier.gone = true
    this.clock = NaN
    this.speed = 0
  }

  /** `time` is in seconds and the same for all players; `open`: is it a time to work? */
  update(
    seconds: number,
    time: number,
    open: boolean,
    view: View,
    around: Around,
  ) {
    const { period } = this.table,
      { courier } = this
    this.heard = null
    this.halt -= seconds
    if (!period) return
    const due = time % period,
      passed = (due - this.due + period) % period,
      there = this.lane.at(this.table.at(due).far),
      // Where it is and where it should be: does the player see any of it?
      seen =
        (this.out && outside(view, this) < HIDDEN) ||
        outside(view, there) < HIDDEN
    this.due = due
    if (this.taken) {
      // Whoever looks for a place to give it back sees where it would be.
      Object.assign(this, there)
      return
    }
    if (this.out ? !open && !seen : open && !seen) this.out = open
    // At the start and after a pause, as inside a house, nothing is made up for.
    const jump = !seen || Number.isNaN(this.clock) || passed > 1
    if (Number.isNaN(this.clock) || passed > 1) this.out = open
    if (!this.out) {
      courier.gone = true
      this.words = ''
      return
    }
    if (jump) {
      this.clock = due
      this.aside = this.wish = this.held = 0
      this.words = ''
    } else {
      const behind = (due - this.clock + period) % period
      // Ahead of time, as after the clock was set back: it just waits.
      if (behind < period / 2 && this.free(seconds, around))
        this.clock = (this.clock + Math.min(behind, seconds * HASTE)) % period
    }
    this.place(jump)
  }

  /** Is it out at this hour of the village? */
  opens(hour: number) {
    return hour >= OPEN && hour < CLOSE
  }
  /** How far to the side it pulls over at this moment. */
  protected pull(_doing: Doing) {
    return 0
  }
  /** What the courier does at the door, `stays` seconds after getting there. */
  protected visit(_doing: Doing, arrived: boolean) {
    if (arrived) this.courier.tell(this.trade.words, 2.4)
  }

  /** Puts everything where it has to be at this time. */
  private place(jump: boolean) {
    const { courier, table, trade } = this,
      doing = table.at(this.clock),
      { far, walk } = doing,
      aside = this.aside + this.pull(doing),
      { x, y, angle } = this.lane.at(far),
      was = courier.gone,
      gone = jump ? 0 : Math.max(0, far - this.far)
    this.way += gone
    this.speed = gone ? trade.speed : 0
    this.driving = !walk
    this.far = far
    this.angle = angle
    this.x = x - Math.sin(angle) * aside
    this.y = y + Math.cos(angle) * aside
    if (!walk) {
      courier.gone = true
      if (!was && !jump && trade.load !== 'letter') this.heard = 'carDoor'
      return
    }
    courier.goal = { x: walk.x, y: walk.y }
    courier.gone = false
    if (was || jump) {
      courier.x = walk.x
      courier.y = walk.y
      if (!jump) this.heard = trade.load === 'letter' ? 'bell' : 'carDoor'
    }
    courier.full = walk.full
    const arrived = walk.door && !courier.atDoor
    courier.atDoor = walk.door
    this.visit(doing, arrived)
  }

  /** Can it go on, or is there something in the way? */
  private free(seconds: number, around: Around): boolean {
    const { courier, trade } = this
    if (!this.driving) {
      this.held = 0
      return courier.late < 12
    }
    if (this.halt > 0) return false
    this.steer(seconds, around)
    if (!this.blocked(around)) {
      this.held = 0
      this.words = ''
      return true
    }
    const before = this.held
    this.held += seconds
    if (this.closing(around)) {
      this.held = 0
      return false
    }
    const since = this.held - ANGRY,
      now = since % AGAIN,
      calls = since >= 0 && now < seconds
    if (calls) this.heard = trade.sound
    this.words = since >= 0 && now < 2.5 ? trade.angry : ''
    // Around a parked car, but not around a player who wants it to stop.
    if (
      (calls || (before < PATIENCE && this.held >= PATIENCE)) &&
      !around.players.some((p) => this.meets(p))
    )
      this.wish = WAYS.find((way) => this.clear(way, around)) ?? this.wish
    return false
  }

  /** Moves beside the lane, and back as soon as it is clear. */
  private steer(seconds: number, around: Around) {
    if (this.wish && this.clear(0, around)) this.wish = 0
    const left = this.wish - this.aside,
      step = Math.min(Math.abs(left), SWERVE * seconds)
    this.aside += Math.sign(left) * step
  }

  /** Is there room beside the lane, along the vehicle and for a while ahead? */
  private clear(aside: number, around: Around) {
    const { length, width } = this.size
    for (let far = -length; far < length + 60; far += 8) {
      const { x, y, angle } = this.lane.at(this.far + far)
      for (const across of [-width / 2 - 3, 0, width / 2 + 3]) {
        const a = x - Math.sin(angle) * (aside + across),
          b = y + Math.cos(angle) * (aside + across)
        if (around.taken(a, b)) return false
        if (aside && this.map.blocked(a, b)) return false
        for (const w of [...around.walkers, ...around.players])
          if (Math.hypot(w.x - a, w.y - b) < 9) return false
      }
    }
    return true
  }

  private blocked(around: Around) {
    if (this.closing(around)) return true
    const { x, y, angle, size } = this,
      c = Math.cos(angle),
      s = Math.sin(angle),
      half = size.width / 2
    for (const far of [4, 12, 20]) {
      const a = size.length / 2 + far
      for (const b of [-half, 0, half])
        if (around.taken(x + c * a - s * b, y + s * a + c * b)) return true
    }
    return [...around.walkers, ...around.players].some((w) => this.meets(w))
  }

  /** Is someone right in front of it? */
  private meets(who: { x: number; y: number }) {
    const { x, y, angle, size } = this,
      { ahead, beside } = seenFrom({ x, y, angle, size, speed: 1 }, who)
    return ahead > -8 && ahead < 22 && Math.abs(beside) < size.width / 2 + 6
  }

  /** It waits in front of the railway, but never on it. */
  private closing({ closed }: Around) {
    const { x, y, angle, size } = this,
      at = (far: number) =>
        [x + Math.cos(angle) * far, y + Math.sin(angle) * far] as const
    return closed(...at(size.length / 2 + 34)) && !closed(...at(0))
  }

  /** Does it push past one of these, which will not get out of the way? */
  passes(seconds: number, others: readonly Delivery[]) {
    if (
      this.held > STUCK &&
      others.some(
        (other) =>
          other.held > 0 &&
          Math.hypot(other.x - this.x, other.y - this.y) < TOUCH,
      )
    )
      this.squeeze = SQUEEZE
    else this.squeeze -= seconds
    return this.squeeze > 0
  }

  /** Is this place inside the vehicle? */
  covers(x: number, y: number) {
    return this.out && distance(this, this.size, x, y) <= 0
  }

  lamps(): Lamp[] {
    if (!this.out || !this.driving) return []
    const { x, y, size, trade } = this,
      // Its picture does not have every direction.
      angle = shownAngle(headingOf(this)),
      on = (along: number, across: number) =>
        seenAt({ x, y, angle, speed: 0 }, size.length, along, across),
      at = (across: number) => {
        const [a, b] = on(size.length / 2 - 2, across)
        return { x: a, y: b - 6 }
      },
      side = trade.load === 'letter' ? [0] : [-8, 8]
    return [
      ...side.map((across) => ({
        ...at(across),
        size: 170,
        strength: 0.7,
        angle,
      })),
      { x, y: on(0, 0)[1] - 8, size: 50, strength: 0.4 },
    ]
  }

  /** The vehicle, what its driver says, and the parcels in front of the doors. */
  view(view: View): Item[] {
    const { trade, x, y } = this,
      items: Item[] = []
    if (!this.out) return items
    const far = outside(view, this),
      // Drawing it for the first time takes long, so that begins before it is seen.
      until = performance.now() + (far <= 0 ? 4 : far < 250 ? 2 : 0.5),
      { empty, driven } = trade
    if (
      far < 800 &&
      [empty, ...driven].every((model) => prepare(model, until)) &&
      far < HIDDEN
    ) {
      const p = this.picture()
      items.push({
        id: this,
        c: p.canvas,
        x: x - p.dx,
        y: y - p.dy,
        base: y + p.lead!,
      })
      if (this.words) {
        const c = bubble(this.words)
        items.push({
          id: this.said,
          c,
          x: x - c.w / 2,
          y: y - trade.empty.height - 24 - c.h,
          base: SAID,
        })
      }
    }
    if (trade.load !== 'parcel') return items
    const c = (this.load ??= parcel())
    for (const stop of this.table.left(this.clock)) {
      const at = { x: stop.to.x + 12, y: stop.to.y - 3 }
      if (outside(view, at) > 20) continue
      let id = this.left.get(stop)
      if (!id) this.left.set(stop, (id = {}))
      items.push({ id, c, x: at.x - c.w / 2, y: at.y - c.h, base: at.y })
    }
    return items
  }

  protected picture() {
    const heading = headingOf(this),
      { empty, driven, tones } = this.trade,
      pose = this.driving ? Math.floor(this.way / STEP) % driven.length : -1,
      key = `${pose},${heading}`
    let p = this.pictures.get(key)
    if (!p || faded(p))
      this.pictures.set(
        key,
        (p = paint(pose < 0 ? empty : driven[pose], heading, tones)),
      )
    return p
  }
}

/** The parcel van and the postman on their rounds through the village. */
export class Post {
  readonly deliveries: Delivery[] = []
  /** The lane of the van, along which others can drive, too. */
  readonly lane?: Lane

  constructor(
    map: GameMap,
    random: () => number = Math.random,
    air: Air = FAIR,
  ) {
    const corners = round(map)
    if (!corners.length) return
    const way = (list: Corner[]) => allowed(map, list, (c) => c.next)
    // One goes round the other way, so that they meet instead of following each other.
    const van = new Lane(map, way(corners), VAN.size.width / 2, VAN.out),
      bike = new Lane(
        map,
        way([...corners].reverse()),
        BIKE.size.width / 2,
        BIKE.out,
      )
    this.lane = van
    for (const [trade, lane] of [
      [VAN, van],
      [BIKE, bike],
    ] as const) {
      const stops = spaced(stopsOn(map, lane), trade.gap)
      if (stops.length)
        this.deliveries.push(new Delivery(map, trade, lane, stops, random, air))
    }
  }

  get couriers(): Courier[] {
    return this.deliveries.map(({ courier }) => courier)
  }

  /** `hour` is that of the village. */
  update(
    seconds: number,
    time: number,
    hour: number,
    view: View,
    around: Around,
  ) {
    for (const [i, d] of this.deliveries.entries()) {
      const before = this.deliveries.slice(0, i),
        later = this.deliveries.slice(i + 1),
        others = d.passes(seconds, before) ? later : [...before, ...later]
      d.update(seconds, time, d.opens(hour), view, {
        ...around,
        taken: (x, y) =>
          around.taken(x, y) || others.some((other) => other.covers(x, y)),
        walkers: [
          ...around.walkers,
          ...this.couriers.filter((c) => !c.gone && c !== d.courier),
        ],
      })
    }
  }

  covers(x: number, y: number) {
    return this.deliveries.some((d) => d.covers(x, y))
  }

  /** Those that are on their way now. */
  get out() {
    return this.deliveries.filter((d) => d.out)
  }

  lamps(): Lamp[] {
    return this.deliveries.flatMap((d) => d.lamps())
  }

  view(view: View): Item[] {
    return this.deliveries.flatMap((d) => d.view(view))
  }
}
