import type { FreightNews } from '../online/connection'
import type { Walker } from '../map/player'
import { type Carrier, isCarrier, pilesOf } from '../play/freight'
import type { Game } from '../play/game'
import { distance, hasRoom, place } from './drive'
import type { Fleet } from './fleet'
import { seen } from './haul'
import { type Kind, KINDS } from './kinds'
import { behind, RAMP, stowedSpot } from './opentrailer'
import type { Vehicle } from './parked'

/** From this far beside a trailer the player reaches into it. */
const BESIDE = 16
/** From this far away of the ramp the player pushes something up or down. */
const REACH = 44
/** So far from the ramp something can stand that is to go up. */
const ROUND = 52
/** How long that takes, in seconds. */
const TIME = 1.4

/** What the player can do with an open trailer here. */
export interface Deed {
  label: string
  /** It goes before getting into the vehicle that stands here too. */
  first: boolean
  run(): void
}

type Other = { freight?: FreightNews }
type Point = { x: number; y: number }

const placesOf = (v: Vehicle) => (KINDS[v.kind] as Kind).piles?.places ?? 0
const isDeck = (v: Vehicle) => !!(KINDS[v.kind] as Kind).deck

/**
 * Loads open trailers: things from the bag, which stay the player's own whoever pulls
 * the trailer, and small vehicles, which belong to nobody.
 */
export class Freighter {
  private readonly fleet: Fleet
  private readonly game: () => Game
  /** Shows the bag and the trailer side by side. */
  private readonly open: (carrier: Carrier) => void
  /** The deck that the player changed last. */
  private touched: Vehicle | null = null
  /** It was just let down, so the player wants to ride it and not to load it again. */
  private fresh: Vehicle | null = null
  /** What was heard of the decks of others last. */
  private readonly heard = new Map<number, FreightNews>()
  /** The trailer that the player looks into. */
  private inside: Vehicle | null = null

  constructor(
    fleet: Fleet,
    game: () => Game,
    open: (carrier: Carrier) => void,
  ) {
    this.fleet = fleet
    this.game = game
    this.open = open
  }

  /** What can be done here on foot; the first is the most likely. */
  deeds(man: Walker): Deed[] {
    const { fleet } = this
    if (fleet.ridden) return []
    const near = fleet.near(man),
      least = near ? distance(near, near.size, man.x, man.y) : Infinity,
      deck = this.deck(man),
      out: Deed[] = []
    if (deck) {
      const ride = this.loadable(deck)
      if (ride)
        out.push({
          label: 'Aufladen',
          first: true,
          run: () => this.push(deck, ride),
        })
      const last = this.on(deck).at(-1)
      if (last && this.clear(deck, last))
        out.push({
          label: 'Abladen',
          first: !near,
          run: () => this.letDown(deck, last),
        })
    }
    const carrier = this.beside(man)
    if (carrier)
      out.push({
        label: 'Beladen',
        first: distance(carrier, carrier.size, man.x, man.y) <= least,
        run: () => {
          this.inside = carrier
          this.open(carrier.kind as Carrier)
        },
      })
    return out
  }

  /** Can the player still reach what they look into? */
  reaches(man: Walker) {
    return !!this.inside && this.beside(man) === this.inside
  }

  private beside({ x, y }: Point) {
    return this.fleet.vehicles.find(
      (v) =>
        placesOf(v) &&
        !this.fleet.moved(v) &&
        distance(v, v.size, x, y) < BESIDE,
    )
  }

  private deck({ x, y }: Point) {
    return this.fleet.vehicles.find((v) => {
      if (!isDeck(v) || this.fleet.moved(v)) return false
      const [a, b] = place(v, -v.size.length / 2 - RAMP / 2, 0)
      return Math.hypot(a - x, b - y) < REACH
    })
  }

  /** What stands on this deck or is on its way up. */
  private on(deck: Vehicle) {
    return [...this.fleet.stowed]
      .filter(([, { trailer, up }]) => trailer === deck && up)
      .map(([ride]) => ride)
  }

  /** The place for it on the deck: a wide one needs all of it. */
  private slot(deck: Vehicle, ride: Vehicle): number | null {
    const taken = [...this.fleet.stowed.values()]
      .filter(({ trailer }) => trailer === deck)
      .map(({ slot }) => slot)
    if (ride.size.width > 10) return taken.length ? null : 0
    return taken.includes(0)
      ? null
      : ([1, 2].find((slot) => !taken.includes(slot)) ?? null)
  }

  /** The closest vehicle at the ramp that fits. */
  private loadable(deck: Vehicle): Vehicle | undefined {
    const [x, y] = place(deck, -deck.size.length / 2 - RAMP, 0)
    let best: Vehicle | undefined,
      least = ROUND
    for (const v of this.fleet.vehicles) {
      if (!(KINDS[v.kind] as Kind).stows || v === this.fresh) continue
      const away = Math.hypot(v.x - x, v.y - y)
      if (away >= least || !this.fleet.waits(v) || this.fleet.carried(v))
        continue
      if (this.slot(deck, v) === null) continue
      best = v
      least = away
    }
    return best
  }

  /** Is there room behind the ramp? */
  private clear(deck: Vehicle, ride: Vehicle) {
    const { along, across } = behind(ride.size),
      [x, y] = place(deck, along, across)
    return hasRoom(this.fleet, { x, y, angle: deck.angle, speed: 0 }, ride.size)
  }

  private push(deck: Vehicle, ride: Vehicle) {
    const slot = this.slot(deck, ride)
    if (slot === null) return
    this.touched = deck
    this.fleet.stowed.set(ride, {
      trailer: deck,
      slot,
      part: 0,
      up: true,
      ground: seen(deck, ride),
    })
  }

  private letDown(deck: Vehicle, ride: Vehicle) {
    this.touched = deck
    this.fresh = ride
    this.lower(ride)
  }

  private lower(ride: Vehicle) {
    const stowed = this.fleet.stowed.get(ride)!
    stowed.up = false
    stowed.ground = behind(ride.size)
  }

  update(seconds: number, man: Walker, others: Map<number, Other>) {
    const { fleet, fresh } = this
    this.hear(others)
    if (
      fresh &&
      (fleet.ridden ||
        (!fleet.stowed.has(fresh) &&
          Math.hypot(fresh.x - man.x, fresh.y - man.y) > ROUND))
    )
      this.fresh = null
    for (const [ride, stowed] of fleet.stowed) {
      const by = fleet.moved(stowed.trailer) ? 1 : seconds / TIME
      stowed.part = Math.max(
        0,
        Math.min(1, stowed.part + (stowed.up ? by : -by)),
      )
      const { along, across, turn } = stowedSpot(stowed, ride.size),
        [x, y] = place(stowed.trailer, along, across)
      Object.assign(ride, {
        x,
        y,
        angle: stowed.trailer.angle + turn,
        speed: 0,
      })
      if (!stowed.up && !stowed.part) fleet.stowed.delete(ride)
    }
    const deck = fleet.ridden ? undefined : this.deck(man)
    for (const v of fleet.vehicles) {
      const places = placesOf(v)
      if (places) v.piles = this.pilesIn(v, places, others)
      if (isDeck(v))
        v.open =
          !fleet.moved(v) &&
          ((v === deck && (!!this.on(v).length || !!this.loadable(v))) ||
            [...fleet.stowed.values()].some(
              ({ trailer, part }) => trailer === v && part < 1,
            ))
    }
  }

  /** What is seen in a trailer: the player's own things and those of others. */
  private pilesIn(v: Vehicle, places: number, others: Map<number, Other>) {
    const own = isCarrier(v.kind) ? pilesOf(this.game(), v.kind, places) : [],
      n = this.fleet.vehicles.indexOf(v),
      theirs = [...others.values()].flatMap(({ freight }) =>
        (freight?.loads ?? [])
          .filter(({ trailer }) => trailer === n)
          .flatMap(({ piles }) => piles),
      )
    return [...own, ...theirs].slice(0, places)
  }

  /** What the others have to know. */
  get news(): FreightNews | undefined {
    const { fleet } = this,
      loads = fleet.vehicles.flatMap((v, trailer) => {
        const places = placesOf(v)
        if (!places || !isCarrier(v.kind)) return []
        const piles = pilesOf(this.game(), v.kind, places)
        return piles.length ? [{ trailer, piles }] : []
      }),
      pulled = fleet.driven?.tows,
      deck = pulled && isDeck(pulled) ? pulled : this.touched
    if (!loads.length && !deck) return undefined
    return {
      ...(loads.length && { loads }),
      ...(deck && {
        deck: fleet.vehicles.indexOf(deck),
        rides: this.on(deck).map((v) => fleet.vehicles.indexOf(v)),
      }),
    }
  }

  /** Takes over only what others have changed, so that an old message undoes nothing. */
  private hear(others: Map<number, Other>) {
    for (const who of this.heard.keys())
      if (!others.get(who)?.freight) this.heard.delete(who)
    for (const [who, { freight }] of others) {
      const before = this.heard.get(who)
      if (!freight || freight === before) continue
      this.heard.set(who, freight)
      const { deck, rides = [] } = freight
      if (
        deck !== undefined &&
        (deck !== before?.deck || rides.join() !== before.rides?.join())
      )
        this.fill(this.fleet.vehicles[deck], rides)
    }
  }

  private fill(deck: Vehicle | undefined, rides: readonly number[]) {
    const { fleet } = this
    if (!deck || !isDeck(deck) || deck === fleet.driven?.tows) return
    if (this.touched === deck) this.touched = null
    const now = rides.map((n) => fleet.vehicles[n])
    for (const ride of this.on(deck)) if (!now.includes(ride)) this.lower(ride)
    for (const ride of now) {
      if (!ride || !(KINDS[ride.kind] as Kind).stows || fleet.moved(ride))
        continue
      const old = fleet.stowed.get(ride)
      if (old?.trailer === deck) {
        old.up = true
        continue
      }
      if (old) fleet.stowed.delete(ride)
      const slot = this.slot(deck, ride)
      if (slot === null) continue
      const ground = seen(deck, ride)
      fleet.stowed.set(ride, {
        trailer: deck,
        slot,
        // From far away it did not come here in this game.
        part: Math.hypot(ground.along, ground.across) < 2 * ROUND ? 0 : 1,
        up: true,
        ground,
      })
    }
  }
}
