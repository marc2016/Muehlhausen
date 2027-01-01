import type { FreightNews } from '../online/connection'
import { fits, type Walker } from '../map/player'
import { type Carrier, isCarrier, pilesOf } from '../play/freight'
import type { Game } from '../play/game'
import { distance, hasRoom, place } from './drive'
import { type Fleet, onTheWay } from './fleet'
import { seen, type Spot } from './haul'
import { type Kind, KINDS } from './kinds'
import { behind, isPallet, PALLET, RAMP } from './opentrailer'
import type { Vehicle } from './parked'

/** From this far beside a trailer the player reaches into it. */
const BESIDE = 16
/** From this far away of the ramp the player pushes something up or down. */
const REACH = 44
/** So far from the ramp something can stand that is to go up. */
const ROUND = 52
/** How long that takes, in seconds. */
const TIME = 1.4
const SLIDE = 2.4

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
const berthOf = (v: Vehicle) => (KINDS[v.kind] as Kind).berth
const boatOf = (v: Vehicle) => (KINDS[v.kind] as Kind).boat
/** From this far away of a boat trailer the player reaches its winch. */
const WINCH = 24
/** The rope of the winch reaches a boat this far from where it would lie behind it. */
const ROPE = 56
/** Whoever is so far from a boat that they launched has left it. */
const LEFT = 250
/** Slower than this a car or a boat stands still enough. */
const STILL = 12
/** Does it belong on this deck at all? */
const suits = (deck: Vehicle, ride: Vehicle) => {
  const berth = berthOf(deck),
    boat = boatOf(ride)
  return berth
    ? !!boat && (berth === 'large' || boat.berth === 'small')
    : !!(KINDS[ride.kind] as Kind).stows
}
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
    const trailer = fleet.vehicles.find(
      (v) =>
        berthOf(v) &&
        !fleet.moved(v) &&
        distance(v, v.size, man.x, man.y) < WINCH,
    )
    if (trailer) out.push(...this.boating(trailer))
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

  /**
   * What can be done with a boat trailer from the seat of the car that pulls it, or
   * from a boat behind one.
   */
  slip(man: Walker): Deed | null {
    const { fleet } = this,
      { driven } = fleet
    if (!driven || Math.abs(driven.speed) > STILL) return null
    if (boatOf(driven)) {
      const deck = fleet.vehicles.find(
          (v) =>
            berthOf(v) &&
            !fleet.moved(v) &&
            suits(v, driven) &&
            this.slot(v, driven) !== null &&
            this.away(v, driven) < ROPE,
        ),
        at = deck && this.standing(deck)
      return deck && at
        ? {
            label: 'Aufladen',
            first: true,
            run: () => {
              fleet.land(man, at)
              this.push(deck, driven)
            },
          }
        : null
    }
    const { tows } = driven
    return tows && berthOf(tows) ? (this.boating(tows)[0] ?? null) : null
  }

  /** Launching from this trailer, or pulling up onto it. */
  private boating(deck: Vehicle): Deed[] {
    const last = this.on(deck).at(-1)
    if (last)
      return this.clear(deck, last)
        ? [
            {
              label: 'Abladen',
              first: true,
              run: () => this.letDown(deck, last),
            },
          ]
        : []
    const boat = this.loadable(deck)
    return boat
      ? [{ label: 'Aufladen', first: true, run: () => this.push(deck, boat) }]
      : []
  }

  /** How far a boat is from where it would lie right behind the trailer. */
  private away(deck: Vehicle, boat: Vehicle) {
    const [x, y] = place(deck, -(deck.size.length + boat.size.length) / 2, 0)
    return Math.hypot(boat.x - x, boat.y - y)
  }

  /** A place to stand beside a trailer, near its winch. */
  private standing(deck: Vehicle): Point | null {
    const { length, width } = deck.size
    for (const along of [length / 2, length / 4, 0, length / 2 + 14])
      for (const side of [-1, 1]) {
        const [x, y] = place(deck, along, side * (width / 2 + 9))
        if (fits(this.fleet, x, y)) return { x, y }
      }
    return null
  }

  /** The nearest water behind the trailer in which all of the boat floats. */
  private launch(deck: Vehicle, boat: Vehicle): Spot | null {
    const { water } = this.fleet,
      first = (deck.size.length + boat.size.length) / 2
    // The trailer itself may stand in the water by a little.
    for (let far = first - 12; far < first + ROPE; far += 3) {
      const [x, y] = place(deck, -far, 0),
        at = { x, y, angle: deck.angle, speed: 0 }
      if (hasRoom(water, at, boat.size))
        return { along: -far, across: 0, turn: 0 }
    }
    return null
  }

  /** Can the player still reach what they look into? */
  reaches(man: Walker) {
    return !!this.inside && this.beside(man) === this.inside
  }

  private beside({ x, y }: Point) {
    return this.fleet.vehicles.find(
      (v) =>
        placesOf(v) &&
        // Between pallets there is no room for anything from the bag.
        !v.pallets?.length &&
        !v.piles?.some(isPallet) &&
        !this.fleet.moved(v) &&
        distance(v, v.size, x, y) < BESIDE,
    )
  }

  private deck({ x, y }: Point) {
    return this.fleet.vehicles.find((v) => {
      if (!isDeck(v) || berthOf(v) || this.fleet.moved(v)) return false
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
    if (ride.size.width > 10 || berthOf(deck)) return taken.length ? null : 0
    return taken.includes(0)
      ? null
      : ([1, 2].find((slot) => !taken.includes(slot)) ?? null)
  }

  /** The closest vehicle at the ramp that fits. */
  private loadable(deck: Vehicle): Vehicle | undefined {
    const boats = !!berthOf(deck),
      [x, y] = place(deck, -deck.size.length / 2 - RAMP, 0)
    let best: Vehicle | undefined,
      least = boats ? ROPE : ROUND
    for (const v of this.fleet.vehicles) {
      if (!suits(deck, v) || v === this.fresh) continue
      const away = boats ? this.away(deck, v) : Math.hypot(v.x - x, v.y - y)
      if (boats && !this.fleet.floats(v)) continue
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
    if (boatOf(ride)) return !!this.launch(deck, ride)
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
    stowed.ground = boatOf(ride)
      ? (this.launch(stowed.trailer, ride) ?? {
          along: -(stowed.trailer.size.length + ride.size.length) / 2,
          across: 0,
          turn: 0,
        })
      : behind(ride.size)
  }

  update(seconds: number, man: Walker, others: Map<number, Other>) {
    const { fleet, fresh } = this
    this.hear(others)
    if (fresh && !fleet.stowed.has(fresh) && this.isOver(fresh, man))
      this.fresh = null
    for (const [ride, stowed] of fleet.stowed) {
      const { x: a, y: b } = stowed.trailer,
        // A trailer that drives on does not wait for it.
        went =
          stowed.at && Math.hypot(a - stowed.at[0], b - stowed.at[1]) > 0.5,
        by = went ? 1 : seconds / (boatOf(ride) ? SLIDE : TIME)
      stowed.at = [a, b]
      stowed.part = Math.max(
        0,
        Math.min(1, stowed.part + (stowed.up ? by : -by)),
      )
      const { along, across, turn } = onTheWay(ride, stowed),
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
      if (isDeck(v) && !berthOf(v))
        v.open =
          !fleet.moved(v) &&
          ((v === deck && (!!this.on(v).length || !!this.loadable(v))) ||
            [...fleet.stowed.values()].some(
              ({ trailer, part }) => trailer === v && part < 1,
            ))
    }
  }

  /** Can what was let down be loaded again? Not while the player is still at it. */
  private isOver(ride: Vehicle, man: Point) {
    const { fleet, touched } = this,
      gone = Math.hypot(ride.x - man.x, ride.y - man.y)
    if (!boatOf(ride)) return !!fleet.ridden || gone > ROUND
    return (
      fleet.ridden === ride ||
      gone > LEFT ||
      !touched ||
      this.away(touched, ride) > ROPE
    )
  }

  /** What is seen in a trailer: the player's own things and those of others. */
  private pilesIn(v: Vehicle, places: number, others: Map<number, Other>) {
    const own = v.pallets?.length
        ? v.pallets.map((ware) => PALLET + ware)
        : isCarrier(v.kind)
          ? pilesOf(this.game(), v.kind, places)
          : [],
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
      const { deck, rides = [] } = freight
      if (
        deck === undefined ||
        (deck === before?.deck && rides.join() === before.rides?.join()) ||
        this.fill(this.fleet.vehicles[deck], rides)
      )
        this.heard.set(who, freight)
    }
  }

  /** Returns false if it has to be tried again, because somebody still drives one. */
  private fill(deck: Vehicle | undefined, rides: readonly number[]): boolean {
    const { fleet } = this
    if (!deck || !isDeck(deck) || deck === fleet.driven?.tows) return true
    let done = true
    if (this.touched === deck) this.touched = null
    const now = rides.map((n) => fleet.vehicles[n])
    for (const ride of this.on(deck)) if (!now.includes(ride)) this.lower(ride)
    for (const ride of now) {
      if (!ride || !suits(deck, ride)) continue
      if (fleet.moved(ride)) {
        done = done && ride === fleet.driven
        continue
      }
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
    return done
  }
}
