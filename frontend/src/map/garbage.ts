import { faded } from './cast'
import {
  GARBAGE,
  GARBAGE_TONES,
  garbageTruck,
  LIFT,
  LOADER,
  STEPS,
  TRUCKS,
} from '../vehicles/garbage'
import { headingOf, paint, prepare } from '../vehicles/model'
import { seenAt } from '../vehicles/squash'
import { hash, type Canvas, type SeasonName } from './art'
import { type Bin, binsOf, type Collected, collected, standing } from './bins'
import { Creature } from './creatures'
import { lone } from './decor'
import { type Doing, GRID, Ring } from './deliveries'
import { footway } from './footway'
import { type Air, FAIR, greeting } from './greetings'
import { livesAt } from './households'
import type { View } from './life'
import type { GameMap, Item } from './map'
import { PEOPLE } from './passers'
import type { Walker } from './player'
import { pose } from './poses'
import { Courier, Delivery, type Trade } from './post'
import { GAP, type Round } from './rounds'
import { type Steps, whole } from './scout'
import { dressed } from './wardrobe'

interface Spot {
  x: number
  y: number
}

/** The hours of the village in which the bins are emptied. */
const OPEN = 6
const CLOSE = 20
/** What the loader does with a bin, in seconds: takes it, brings it, has it emptied. */
const TAKES = 0.5
const BRINGS = 1.6
const EMPTIES = 3.2
/** Back again and let go. */
export const HAND = TAKES + BRINGS + EMPTIES + BRINGS + TAKES
/** Bins are put out so many seconds before the truck comes, and taken in after it. */
export const EARLY = [420, 720] as const
export const LATE = [90, 360] as const
/** Units per second with a bin and without one. */
const PULLS = 24
const WALKS = 32
/** A bin rolls so far behind whoever pulls it. */
const BEHIND = 9
/** So far outside the view bins are still cared for. */
const NEAR = 120
/** Ways are looked for in so many steps at the most. */
const SEARCH = 8000

const TRUCK: Trade = {
  name: 'garbage',
  kind: 'garbage',
  size: GARBAGE,
  // Only the driver is in it while the loader is at work.
  empty: garbageTruck.driven,
  driven: [garbageTruck.manned],
  tones: GARBAGE_TONES,
  look: LOADER,
  load: 'tools',
  speed: 130,
  walk: 40,
  out: 14,
  gap: 0,
  words: [
    'Moin! Einmal leer machen.',
    'Ganz schön schwer, die Tonne!',
    'Und die nächste!',
    'Rückwärts? Einer muss winken!',
  ],
  angry: 'Achtung, Müllabfuhr! Lass uns mal durch!',
  sound: 'horn',
  hand: HAND,
}

/** The same round with its points as far apart as a delivery needs them. */
export function ringOf({ x, y, length }: Round): Ring {
  const n = Math.floor((length * GAP) / GRID)
  return new Ring(
    Array.from({ length: n }, (_, i) => {
      const at = (i * length) / n,
        a = Math.floor(at),
        b = (a + 1) % length
      return {
        x: x[a] + (x[b] - x[a]) * (at - a),
        y: y[a] + (y[b] - y[a]) * (at - a),
      }
    }),
  )
}

const mix = (a: Spot, b: Spot, t: number): Spot => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
})

/** What happens to a bin so many seconds after the loader came to it. */
export function tipping(stays: number): {
  /** From the street at 0 to the lift at 1. */
  part: number
  /** The step of the lift, or -1 while the loader has the bin. */
  step: number
} {
  const since = stays - TAKES
  if (since < BRINGS) return { part: Math.max(0, since / BRINGS), step: -1 }
  const up = (since - BRINGS) / EMPTIES
  if (up < 1)
    return {
      part: 1,
      // Up, a moment at the top, and down again
      step: Math.min(
        STEPS - 1,
        Math.floor((1 - Math.abs(up * 2 - 1)) * STEPS * 1.6),
      ),
    }
  return {
    part: Math.max(0, 1 - (since - BRINGS - EMPTIES) / BRINGS),
    step: -1,
  }
}

/** Who rides on the step behind and fetches the bins. */
class Loader extends Courier {
  override look() {
    return `loader${this.side}${this.frame}`
  }
  override draw() {
    return pose(LOADER, this.side, this.frame)
  }
}

/** A garbage truck. All of them drive the same round, one after the other. */
export class Truck extends Delivery {
  private readonly bins: readonly Collected[]
  private readonly luck: () => number
  /** So many seconds it is ahead of the first one. */
  private readonly ahead: number
  /** What it does with the bin where it stands, if it has it. */
  at: { bin: Collected; spot: Spot; step: number } | null = null

  constructor(
    map: GameMap,
    lane: Ring,
    bins: readonly Collected[],
    number: number,
    random: () => number,
    air: Air,
  ) {
    const trade = { ...TRUCK, name: `garbage${number}` }
    super(
      map,
      trade,
      lane,
      bins.map(({ stop }) => stop),
      random,
      air,
      new Loader(map, random, trade, air),
    )
    this.bins = bins
    this.luck = random
    this.ahead = (this.table.period * number) / TRUCKS
  }

  override opens(hour: number) {
    return hour >= OPEN && hour < CLOSE
  }

  override update(
    seconds: number,
    time: number,
    ...rest: [boolean, View, Parameters<Delivery['update']>[4]]
  ) {
    super.update(seconds, time + this.ahead, ...rest)
    if (!this.out || this.driving) this.at = null
    // Nobody opens a door.
    if (this.heard === 'carDoor') this.heard = null
    if (this.at?.step === 1 && !this.lifts) this.heard = 'couple'
    this.lifts = !!this.at && this.at.step > 0
  }
  private lifts = false

  protected override visit({ stop, far, walk }: Doing, arrived: boolean) {
    const { courier } = this,
      bin = this.bins.find((one) => one.stop === stop)!
    this.at = null
    if (arrived && this.luck() < 0.25) courier.tell(this.trade.words, 2.4)
    if (!walk!.door) return
    const { x, y, angle } = this.lane.at(far),
      [u, v] = seenAt({ x, y, angle, speed: 0 }, GARBAGE.length, -LIFT, 0),
      lift = { x: u, y: v },
      { part, step } = tipping(walk!.stays),
      spot = mix(bin.kerb, lift, part)
    this.at = { bin, spot, step }
    // The loader goes ahead of the bin, or stands beside the lift.
    courier.goal = mix(stop.to, { x: lift.x + 11, y: lift.y + 4 }, part)
  }

  /** Seconds since the loader came to the bin with this number; negative before. */
  since(i: number, time: number) {
    const { period, legs } = this.table,
      own =
        this.out && !Number.isNaN(this.clock) ? this.clock : time + this.ahead,
      since = (own - legs[i].hands) % period
    return since > period / 2
      ? since - period
      : since < -period / 2
        ? since + period
        : since
  }

  protected override picture() {
    const step = this.at?.step ?? -1
    if (step < 0) return super.picture()
    const model = garbageTruck.lift[step]
    // Until its shape is known the bin is just gone.
    if (!prepare(model, performance.now() + 2)) return super.picture()
    const heading = headingOf(this),
      key = `lift${step},${heading}`
    let p = this.pictures.get(key)
    if (!p || faded(p))
      this.pictures.set(key, (p = paint(model, heading, this.trade.tones)))
    return p
  }
}

/** Somebody who puts a bin out at the street, or takes it in again. */
export class Bringer extends Creature {
  override girth = 9
  readonly bin: Spot
  private readonly person: number
  private readonly season: SeasonName
  private readonly air: Air
  /** The ways without the bin, with it, and without it again. */
  private readonly ways: Spot[][]
  /** Where the bin is left. */
  private readonly goal: Spot
  /** Does it take the bin in again? */
  private readonly fetches: boolean
  private leg = 0
  private shy = 0
  private behind: Spot = { x: 0, y: -1 }

  constructor(
    map: GameMap,
    random: () => number,
    person: number,
    ways: [Spot[], Spot[], Spot[]],
    from: Spot,
    goal: Spot,
    fetches: boolean,
    air: Air,
  ) {
    super(map, random, ways[0][0].x, ways[0][0].y)
    this.person = person
    this.season = map.season
    this.ways = ways.map((way) => [...way])
    this.bin = { ...from }
    this.goal = goal
    this.fetches = fetches
    this.air = air
  }

  look() {
    return `bringer${this.person}${this.side}${this.frame}${this.season}`
  }
  draw(): Canvas {
    const { person, season, side, frame } = this
    return pose(dressed(PEOPLE[person], person, season), side, frame)
  }

  /** Is it done with the bin, so that this one only goes home? */
  get done() {
    return this.leg > 1
  }

  protected live(seconds: number, man: Walker) {
    this.shy -= seconds
    if (this.shy <= 0 && !this.words && this.distance(man) < 30) {
      this.say(
        greeting(this.air, this.random, {
          own: this.fetches
            ? ['So, die Tonne ist wieder leer!']
            : [
                'Gleich kommt die Müllabfuhr!',
                'Schnell die Tonne rausstellen!',
              ],
        }),
        2.5,
      )
      this.shy = 30
    }
    let left = (this.leg === 1 ? PULLS : WALKS) * seconds
    while (left > 0 && this.leg < this.ways.length) {
      const way = this.ways[this.leg],
        [to] = way
      if (!to) {
        if (this.leg === 1) Object.assign(this.bin, this.goal)
        this.leg++
        continue
      }
      const dx = to.x - this.x,
        dy = to.y - this.y,
        far = Math.hypot(dx, dy),
        go = Math.min(far, left)
      left -= go
      if (go > 0) {
        this.x += (dx / far) * go
        this.y += (dy / far) * go
        this.turn(dx, dy)
        this.step += go * 0.13
        if (this.leg === 1) {
          // It swings round behind them.
          const t = Math.min(1, go * 0.15)
          this.behind = mix(this.behind, { x: dx / far, y: dy / far }, t)
          Object.assign(this.bin, {
            x: this.x - this.behind.x * BEHIND,
            y: this.y - this.behind.y * BEHIND * 0.7,
          })
        }
      }
      if (go >= far) way.shift()
    }
    if (this.leg >= this.ways.length) this.gone = true
  }
}

/** A bin near the view: where it is now, and who has it. */
interface Cared {
  out: boolean
  who: Bringer | null
}

/**
 * The garbage collection: trucks that go round through all streets, and the residents who
 * put out their bins before. When a bin is out follows from the clock alone.
 */
export class Garbage {
  readonly trucks: Truck[] = []
  bins: readonly Bin[] = []
  /** The bins that are emptied, in the order of the round. */
  collected: readonly Collected[] = []
  private readonly numbers = new Map<Bin, number>()
  private readonly squares = new Map<string, Bin[]>()
  private readonly cared = new Map<Bin, Cared>()
  private readonly ways = new Map<Bin, [Spot[], Spot[]] | null>()
  private readonly persons = new Map<number, number>()
  private readonly map: GameMap
  private readonly random: () => number
  private readonly air: Air
  private next = 0
  /** What is left to do before the first round. */
  readonly settling: Steps<void>

  constructor(
    map: GameMap,
    round: Round,
    doors: readonly Spot[] = [],
    parked?: (x: number, y: number) => boolean,
    random: () => number = Math.random,
    air: Air = FAIR,
    later = false,
  ) {
    this.map = map
    this.random = random
    this.air = air
    this.settling = this.begin(round, doors, parked)
    if (!later) whole(this.settling)
  }

  /** Finds a place for every bin. Until it is done there are neither bins nor trucks. */
  private *begin(
    round: Round,
    doors: readonly Spot[],
    parked?: (x: number, y: number) => boolean,
  ): Steps<void> {
    const { map, random, air } = this,
      bins = binsOf(map),
      lane = ringOf(round)
    yield 1
    this.collected = lane.long ? yield* collected(map, lane, bins, parked) : []
    this.bins = bins
    this.collected.forEach((bin, i) => this.numbers.set(bin, i))
    const put = new Map(this.collected.map((bin) => [bin.house, bin])),
      numbers = new Map(doors.map(({ x, y }, i) => [`${x},${y}`, i]))
    for (const one of this.bins) {
      const bin = put.get(one.house) ?? one,
        { door, house } = bin,
        keys = new Set(
          ['kerb' in bin ? (bin.kerb as Spot) : bin.home, bin.home].map(square),
        )
      for (const key of keys) {
        const list = this.squares.get(key)
        if (list) list.push(bin)
        else this.squares.set(key, [bin])
      }
      // Whoever lives there, also in the house itself
      this.persons.set(
        house,
        livesAt((door && numbers.get(`${door.x},${door.y}`)) ?? house),
      )
    }
    if (this.collected.length)
      for (let i = 0; i < TRUCKS; i++)
        this.trucks.push(new Truck(map, lane, this.collected, i, random, air))
  }

  /** Does this bin have to stand at the street now? */
  wanted(bin: Bin, time: number, hour: number): boolean {
    const i = this.numbers.get(bin)
    if (i === undefined || hour < OPEN || hour >= CLOSE) return false
    const luck = (n: number, [a, b]: readonly [number, number]) =>
        a + (b - a) * hash(bin.house, n, 629),
      early = luck(1, EARLY),
      late = luck(2, LATE)
    return this.trucks.some((truck) => {
      const since = truck.since(i, time)
      return since > -early && since < late
    })
  }

  /** `time` is in seconds and the same for all players, `hour` that of the village. */
  update(time: number, hour: number, view: View) {
    for (const [bin, one] of this.cared) {
      if (one.who?.gone) one.who = null
      if (!this.inView(bin, view, NEAR * 2)) this.cared.delete(bin)
    }
    if (time >= this.next || time < this.next - 5) {
      this.next = time + 0.5
      // One way is looked for at a time.
      let looks = 1
      for (const bin of this.around(view)) {
        const out = this.wanted(bin, time, hour),
          one = this.cared.get(bin)
        if (!one) {
          this.cared.set(bin, { out, who: null })
          continue
        }
        if (one.out === out || one.who) continue
        if (!this.inView(bin, view, 30)) {
          one.out = out
          continue
        }
        if (!this.ways.has(bin) && looks-- <= 0) continue
        const who = this.send(bin as Collected, out)
        if (!who) continue
        one.out = out
        one.who = who
      }
    }
    this.map.binsOut = new Set(
      [...this.cared].flatMap(([{ group }, { out, who }]) =>
        group && (out || (who && !who.done)) ? [group] : [],
      ),
    )
  }

  /** Who is on the way with a bin. */
  get people(): Bringer[] {
    return [...this.cared.values()].flatMap(({ who }) =>
      who && !who.gone ? [who] : [],
    )
  }

  /** The bins that are not part of a picture of the map. */
  view(view: View): Item[] {
    const held = new Map(
        this.trucks.flatMap(({ at }) => (at ? [[at.bin as Bin, at]] : [])),
      ),
      snow = this.map.season === 'winter',
      items: Item[] = []
    for (const [bin, { out, who }] of this.cared) {
      const at = held.get(bin)
      // It hangs on the truck.
      if (at && at.step >= 0) continue
      const pulled = who && !who.done ? who.bin : null,
        { x, y } =
          pulled ?? (at ? at.spot : out ? (bin as Collected).kerb : bin.home)
      if (!pulled && !at && !out && (bin.group || bin.hidden)) continue
      if (
        x < view.x - 20 ||
        x > view.x + view.w + 20 ||
        y < view.y - 20 ||
        y > view.y + view.h + 30
      )
        continue
      const c = lone(!!bin.yellow, snow)
      items.push({
        id: bin,
        c,
        x: Math.round((x - c.w / 2) * 2) / 2,
        y: Math.round((y - c.h + 1) * 2) / 2,
        base: y,
      })
    }
    return items
  }

  /** Sends somebody out with a bin, or back with it; null if there is no way. */
  private send(bin: Collected, out: boolean): Bringer | null {
    const { map } = this
    let ways = this.ways.get(bin)
    if (ways === undefined) {
      const home = standing(map, bin.home),
        kerb = standing(map, bin.kerb),
        door = bin.door
      const first =
          home && door && footway(map, { x: door.x, y: door.y }, [home], 2000),
        way = first && kerb && footway(map, home, [kerb], SEARCH)
      ways = way
        ? [
            [door!, ...first],
            [home, ...way],
          ]
        : null
      this.ways.set(bin, ways)
    }
    if (!ways) return null
    const [first, way] = ways,
      turned = (list: Spot[]) => [...list].reverse(),
      // All the way from the door to the street and back
      long = [...first, ...way]
    return new Bringer(
      map,
      this.random,
      this.persons.get(bin.house)!,
      out ? [first, way, turned(long)] : [long, turned(way), turned(first)],
      out ? bin.home : bin.kerb,
      out ? bin.kerb : bin.home,
      !out,
      this.air,
    )
  }

  private inView(bin: Bin, view: View, far: number) {
    return [bin.home, 'kerb' in bin ? (bin.kerb as Spot) : bin.home].some(
      ({ x, y }) =>
        x > view.x - far &&
        x < view.x + view.w + far &&
        y > view.y - far &&
        y < view.y + view.h + far,
    )
  }

  private around(view: View): Set<Bin> {
    const found = new Set<Bin>()
    for (
      let v = Math.floor((view.y - NEAR) / SQUARE);
      v <= (view.y + view.h + NEAR) / SQUARE;
      v++
    )
      for (
        let u = Math.floor((view.x - NEAR) / SQUARE);
        u <= (view.x + view.w + NEAR) / SQUARE;
        u++
      )
        for (const bin of this.squares.get(`${u},${v}`) ?? [])
          if (this.inView(bin, view, NEAR)) found.add(bin)
    return found
  }
}

/** Bins are looked up by squares of this size, in units. */
const SQUARE = 256
const square = ({ x, y }: Spot) =>
  `${Math.floor(x / SQUARE)},${Math.floor(y / SQUARE)}`
