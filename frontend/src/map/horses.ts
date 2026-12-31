import type { HorseNews } from '../online/connection'
import { distance, place } from '../vehicles/drive'
import { RAMP } from '../vehicles/horsetrailer'
import { type Kind, KINDS } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import { Horse } from './animals'
import type { Life } from './life'
import type { GameMap } from './map'
import { fits, type Obstacles, SPEED, type Walker } from './player'

interface Point {
  x: number
  y: number
}
/** Where horses graze that are not on their pasture, by their numbers. */
export type Places = Partial<Record<string, readonly [number, number]>>

/** So far behind whoever leads it a horse walks, in units. */
const REIN = 30
/** Whoever is further away than this has not walked there. */
const LOST = 150
/** From this far away a horse can be loaded or let out. */
const REACH = 44
/** From this far away the player sees the ramp come down. */
const OPEN = 60
/** A horse goes up the ramp and to its meadow this fast, in units per second. */
const PACE = 45

const roomIn = (v: Vehicle) => (KINDS[v.kind] as Kind).horses?.room ?? 0
const isFull = (v: Vehicle) => (v.horses?.length ?? 0) >= roomIn(v)
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
/** Where the end of the ramp is, or a place on it. */
const rampOf = (v: Vehicle, along = RAMP): Point => {
  const [x, y] = place(v, -v.size.length / 2 - along, 0)
  return { x, y }
}

/** A horse on the way: it follows somebody, or goes to a place. */
export class LedHorse extends Horse {
  /** The player can walk through it, or it would push them away. */
  override girth = 0
  /** The way still to go; the last point is where the one who leads it stands. */
  private trail: Point[] = []

  constructor(map: GameMap, id: number, at: Point) {
    super(map, Math.random, at, id)
    this.grazing = false
  }

  /** Behind whoever leads it the horse takes the same way, so it gets through gates. */
  follow(man: Walker, seconds: number) {
    const last = this.trail.at(-1)
    if (!last || far(last, man) > 2) this.trail.push({ x: man.x, y: man.y })
    let left = -REIN,
      from: Point = { x: this.x, y: this.y }
    for (const to of this.trail) {
      left += far(from, to)
      from = to
    }
    this.walk(Math.min(left, SPEED * 2 * seconds), seconds)
  }

  /** Goes straight to a place; returns whether it is there. */
  approach(to: Point, seconds: number) {
    this.trail = [to]
    this.walk(PACE * seconds, seconds)
    return far(this, to) < 1
  }

  stand() {
    this.trail = []
    this.step = 0
  }

  private walk(way: number, seconds: number) {
    if (way <= 0.01) {
      this.step = 0
      return
    }
    const { x, y } = this
    for (let left = way; left > 0 && this.trail.length;) {
      const [to] = this.trail,
        long = far(this, to)
      if (long <= left) {
        Object.assign(this, to)
        this.trail.shift()
      } else {
        this.x += ((to.x - this.x) / long) * left
        this.y += ((to.y - this.y) / long) * left
      }
      left -= long
    }
    const dx = this.x - x,
      dy = this.y - y
    if (dx || dy) this.turn(dx, dy)
    this.step += Math.max(seconds * 4, (way / SPEED) * 10)
  }

  /** It is moved by whoever leads it, and cars wait for that one. */
  override update() {}
}

/** What the player can do with a horse here. */
export interface Deed {
  label: string
  run(): void
}

/** What horses and trailers are asked for; the game has more of both. */
interface Vehicles extends Obstacles {
  readonly vehicles: Vehicle[]
  readonly driven: Vehicle | null
  readonly ridden: Vehicle | null
  moved(v: Vehicle): boolean
}

/** Somebody else, and what they do with horses. */
type Other = Walker & { horses?: HorseNews }

/**
 * Leads horses, takes them into trailers and lets them out again. A horse is in one
 * place only: on its pasture, with somebody, in a trailer or on another meadow.
 */
export class Horses {
  private readonly map: GameMap
  private readonly life: Life
  private readonly fleet: Vehicles
  /** Keeps where the horses are that the player has moved. */
  private readonly keep: (places: Places) => void
  private readonly say: (text: string) => void
  private own: LedHorse | null = null
  /** Those that other players lead, by the player. */
  private readonly guests = new Map<number, LedHorse>()
  /** What was heard of each player last. */
  private readonly heard = new Map<number, HorseNews>()
  /** Horses that go to a place by themselves, and what happens there. */
  private readonly going = new Map<
    LedHorse,
    { to: Point; into?: Vehicle; mine: boolean }
  >()
  /** Those that stand where there is no meadow, until nobody sees them. */
  private readonly waiting = new Set<LedHorse>()
  /** The trailer whose horses the player changed last. */
  private touched: Vehicle | null = null
  private places: Places = {}

  constructor(
    map: GameMap,
    life: Life,
    fleet: Vehicles,
    keep: (places: Places) => void = () => {},
    say: (text: string) => void = () => {},
  ) {
    this.map = map
    this.life = life
    this.fleet = fleet
    this.keep = keep
    this.say = say
  }

  get leading() {
    return !!this.own
  }

  /** Who holds which horse, to draw the reins. */
  *reins(
    man: Walker,
    others: Map<number, Walker>,
  ): Iterable<[Walker, LedHorse]> {
    if (this.own) yield [man, this.own]
    for (const [id, horse] of this.guests) {
      const other = others.get(id)
      if (other) yield [other, horse]
    }
  }

  /** What the others have to know. */
  get news(): HorseNews | undefined {
    const pulled = this.fleet.driven?.tows,
      trailer = pulled && roomIn(pulled) ? pulled : this.touched
    if (!this.own && !trailer) return undefined
    return {
      ...(this.own && { lead: this.own.id }),
      ...(trailer && {
        trailer: this.fleet.vehicles.indexOf(trailer),
        inside: [
          ...(trailer.horses ?? []),
          ...[...this.going]
            .filter(([, { into }]) => into === trailer)
            .map(([{ id }]) => id),
        ],
      }),
    }
  }

  /** Puts the horses where a saved game has them. */
  load(places: Places = {}) {
    if (places === this.places) return
    const before = this.places
    this.places = places
    for (const id of Object.keys(before).map(Number))
      if (!places[id] && !this.busy(id)) this.life.sendHome(id)
    for (const [id, at] of Object.entries(places))
      if (at && before[id]?.join() !== at.join() && !this.busy(Number(id)))
        this.life.graze(Number(id), { x: at[0], y: at[1] })
  }

  /** Is it with somebody or in a trailer? */
  private busy(id: number) {
    return (
      [
        this.own,
        ...this.guests.values(),
        ...this.going.keys(),
        ...this.waiting,
      ].some((horse) => horse?.id === id) ||
      this.fleet.vehicles.some((v) => v.horses?.includes(id))
    )
  }

  /** What can be done here on foot; the first is the most likely. */
  deeds(man: Walker): Deed[] {
    if (this.fleet.ridden) return []
    const { own } = this
    if (own) {
      const trailer = this.trailer(man, (v) => !isFull(v)),
        meadow = this.life.meadow(own)
      return [
        ...(trailer
          ? [{ label: 'Einladen', run: () => this.board(trailer) }]
          : []),
        {
          label: 'Loslassen',
          run: () => {
            this.release()
            if (!meadow)
              this.say('Hier ist keine Wiese. Das Pferd geht nach Hause.')
          },
        },
      ]
    }
    const trailer = this.trailer(man, (v) => !!v.horses?.length),
      horse = this.reachable(man)
    return [
      ...(trailer && fits(this.fleet, rampOf(trailer).x, rampOf(trailer).y)
        ? [{ label: 'Ausladen', run: () => this.unload(trailer) }]
        : []),
      ...(horse
        ? [{ label: 'Pferd führen', run: () => this.lead(horse) }]
        : []),
    ]
  }

  private trailer(man: Point, fit: (v: Vehicle) => boolean) {
    let best: Vehicle | undefined,
      least = REACH
    for (const v of this.fleet.vehicles) {
      if (!roomIn(v) || this.fleet.moved(v) || !fit(v)) continue
      const away = far(rampOf(v, RAMP / 2), man)
      if (away < least) [best, least] = [v, away]
    }
    return best
  }

  private reachable(man: Walker): Horse | undefined {
    const near = this.life.pettable(man)
    if (near instanceof Horse) return near
    return [...this.waiting].find((horse) => horse.canBePetted(man))
  }

  /** The horse is no longer where it was, but here. */
  private fetch(id: number, at: Point): LedHorse {
    this.forget(id)
    this.life.take(id)
    return new LedHorse(this.map, id, at)
  }

  /** Whatever was going on with this horse is over. */
  private forget(id: number) {
    for (const list of [this.waiting, this.going])
      for (const horse of list.keys()) if (horse.id === id) list.delete(horse)
    for (const [who, horse] of this.guests)
      if (horse.id === id) this.guests.delete(who)
    for (const v of this.fleet.vehicles)
      if (v.horses?.includes(id)) v.horses = v.horses.filter((n) => n !== id)
  }

  private note(id: number, at: Point | null) {
    const { [id]: before, ...places } = this.places
    if (!before && !at) return
    if (at) places[id] = [Math.round(at.x), Math.round(at.y)]
    this.keep((this.places = places))
  }

  private lead(horse: Horse) {
    const { id, x, y, side } = horse
    this.own = this.fetch(id, { x, y })
    this.own.side = side
    this.note(id, null)
  }

  private release() {
    if (!this.own) return
    this.drop(this.own, true)
    this.own = null
  }

  /** Lets a horse go: on a meadow it stays, elsewhere it goes home later. */
  private drop(horse: LedHorse, mine: boolean) {
    const to = this.life.meadow(horse)
    horse.stand()
    if (to) this.going.set(horse, { to, mine })
    else this.waiting.add(horse)
  }

  private board(trailer: Vehicle) {
    const { own } = this
    if (!own) return
    this.own = null
    this.touched = trailer
    this.going.set(own, { to: rampOf(trailer, 0), into: trailer, mine: true })
  }

  private unload(trailer: Vehicle) {
    const id = trailer.horses!.at(-1)!,
      horse = this.fetch(id, rampOf(trailer))
    this.touched = trailer
    // On the street it stays with the player.
    if (this.life.meadow(horse)) this.drop(horse, true)
    else this.own = horse
  }

  /** `hidden` tells whether nobody sees a place. */
  update(
    seconds: number,
    man: Walker,
    others: Map<number, Other>,
    hidden: (at: Point) => boolean,
  ) {
    this.hear(others)
    const { own, life, fleet } = this
    if (own) {
      if (fleet.ridden || far(own, man) > LOST) this.release()
      else own.follow(man, seconds)
    }
    for (const [who, horse] of this.guests) {
      const other = others.get(who)!
      if (far(horse, other) > LOST)
        Object.assign(horse, { x: other.x, y: other.y })
      horse.follow(other, seconds)
    }
    for (const [horse, { to, into, mine }] of this.going) {
      const there =
        horse.approach(into ? rampOf(into, 0) : to, seconds) ||
        // Whoever drives off already has it with them.
        (into && fleet.moved(into)) ||
        hidden(horse)
      if (!there) continue
      this.going.delete(horse)
      if (into) into.horses = [...(into.horses ?? []), horse.id]
      else {
        life.graze(horse.id, to)
        if (mine) this.note(horse.id, to)
      }
    }
    for (const horse of this.waiting)
      if (hidden(horse)) {
        this.waiting.delete(horse)
        life.sendHome(horse.id)
      }
    this.openRamps(man)
    life.led = [
      ...(this.own ? [this.own] : []),
      ...this.guests.values(),
      ...this.going.keys(),
      ...this.waiting,
    ]
  }

  private openRamps(man: Walker) {
    const boarding = new Set([...this.going.values()].map(({ into }) => into))
    for (const v of this.fleet.vehicles) {
      if (!roomIn(v)) continue
      v.open =
        !this.fleet.moved(v) &&
        (boarding.has(v) ||
          (!this.fleet.ridden &&
            distance(v, v.size, man.x, man.y) < OPEN &&
            far(rampOf(v), man) < OPEN &&
            (this.own ? !isFull(v) : !!v.horses?.length)))
    }
  }

  /** Takes over what the other players do with horses. */
  private hear(others: Map<number, Other>) {
    for (const [who, before] of this.heard) {
      if (others.get(who)?.horses) continue
      this.heard.delete(who)
      if (before.lead !== undefined) this.leave(who)
    }
    for (const [who, { horses, x, y }] of others) {
      const before = this.heard.get(who)
      if (!horses || horses === before) continue
      this.heard.set(who, horses)
      const { lead, trailer, inside = [] } = horses
      if (
        trailer !== undefined &&
        (trailer !== before?.trailer || inside.join() !== before.inside?.join())
      )
        this.fill(this.fleet.vehicles[trailer], inside)
      if (lead === before?.lead) continue
      this.leave(who)
      // Whoever has it already keeps it.
      if (lead === undefined || lead === this.own?.id) continue
      const from =
        this.life.creatures.find((c) => c instanceof Horse && c.id === lead) ??
        ({ x, y } as Point)
      this.guests.set(who, this.fetch(lead, { x: from.x, y: from.y }))
    }
  }

  /** Another player has let go of their horse, unless it is in a trailer now. */
  private leave(who: number) {
    const horse = this.guests.get(who)
    this.guests.delete(who)
    if (horse) this.drop(horse, false)
  }

  /** Another player has changed which horses are in a trailer. */
  private fill(trailer: Vehicle | undefined, inside: readonly number[]) {
    if (!trailer || !roomIn(trailer)) return
    const before = trailer.horses ?? [],
      now = inside.filter((id) => id !== this.own?.id).slice(0, roomIn(trailer))
    if (this.touched === trailer) this.touched = null
    for (const id of now)
      if (!before.includes(id)) {
        this.forget(id)
        this.life.take(id)
      }
    trailer.horses = now
    for (const id of before)
      if (!now.includes(id) && !this.busy(id))
        this.drop(this.fetch(id, rampOf(trailer)), false)
  }
}
