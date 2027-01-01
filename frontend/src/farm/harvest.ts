import { M } from '../map/map'
import type { Spot } from '../play/spots'
import type { Effect } from '../sound/effects'
import { type Kind, type KindName, KINDS } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import { BALES } from '../vehicles/trailer'
import { type Crop, CROPS, type Done, type Fields, type Job } from './fields'

/** The six farms of the village, in metres: where a tractor can stop. */
export const FARMS: readonly [name: string, x: number, y: number][] = [
  ['Milchhof', 876, 618],
  ['Hof an der Heerener Straße', 752, 632],
  ['Hof am Mühlpfad', 720, 912],
  ['Hof an der Dorfstraße', 593, 904],
  ['Hof an der Nußbredde', 911, 1004],
  ['Hof am Mühlhauser Berg', 1030, 230],
]

/** Who collects what it reaps, and how many squares fill it. */
const ROOM: Partial<Record<KindName, number>> = {
  combine: 24_000,
  chopper: 24_000,
  beet: 24_000,
  wagon: 3000,
}
const TANKS: readonly KindName[] = ['combine', 'chopper', 'beet']
/** So near one is at a farm, in units, and so slow. */
const YARD = 25 * M
const SLOW = 30
/** Where a tipper has to be beside a harvester: along it, and from where to where beside it. */
const ALONG = 46
const BESIDE = [20, 64] as const
/** So much flows over in a second. */
const FLOW = 0.25
/** So near a trailer picks up a bale. */
const GRAB = 22
/** Seconds between two messages to the server. */
const PAUSE = 0.5
/** As good as full, and as good as nothing. */
const FULL = 0.999
const LEAST = 0.02
/** Each tenth is paid. */
const PAID = 10

export interface HaulNews {
  loads: { vehicle: number; what: number; amount: number }[]
}

interface Load {
  crop: Crop
  amount: number
  /** What the server has not been told. */
  unsent: number
}

interface Surroundings {
  fields: Pick<Fields, 'bales'>
  fleet: {
    vehicles: readonly Vehicle[]
    driven: Vehicle | null
    /** What others move right now. */
    moved(v: Vehicle): boolean
  }
  /** Tells the server; returns whether it heard that. */
  send(vehicle: number, what: number, by: number): boolean
  /** Counts so many tenths and returns how many Taler there are for them. */
  earn(tenths: number): number
  say(text: string): void
  sound(effect: Effect, volume?: number): void
  /** Leads the player there, unless they go somewhere else already. */
  lead(name: string, to: Spot): void
}

/** Grain that flows from a harvester into a tipper, in units. */
export interface Stream {
  from: Spot
  to: Spot
  crop: Crop
}

const NAMES: Record<Crop, string> = {
  grain: 'Korn',
  maize: 'Mais',
  beets: 'Rüben',
  grass: 'Gras',
  straw: 'Stroh',
}

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y)
const stepsOf = ({ kind }: Vehicle) => (KINDS[kind] as Kind).harvest?.steps ?? 0

/** Takes the harvest from the fields over the trailers to the farms. */
export class Harvest {
  readonly farms: readonly (Spot & { name: string })[] = FARMS.map(
    ([name, x, y]) => ({ name, x: x * M, y: y * M }),
  )
  /** What flows right now. */
  streams: Stream[] = []
  /** What the own player has done so far, in squares, and how many bales were fetched. */
  private readonly total = new Map<Job | 'fetch', number>()
  private readonly loads = new Map<Vehicle, Load>()
  private readonly around: Surroundings
  /** What was handed over and not paid yet. */
  private handed = 0
  private pause = 0
  /** Of what the player knows that it is full. */
  private told?: Vehicle | null

  constructor(around: Surroundings) {
    this.around = around
  }

  done(job: Job | 'fetch') {
    return this.total.get(job) ?? 0
  }

  amount(v: Vehicle | null | undefined) {
    return (v && this.loads.get(v)?.amount) ?? 0
  }

  hear({ loads }: HaulNews) {
    for (const { vehicle, what, amount } of loads) {
      const v = this.around.fleet.vehicles[vehicle],
        crop = CROPS[what]
      if (!v || !crop) continue
      const old = this.loads.get(v)
      // The old load is gone; this game has put in something else meanwhile.
      if (!amount && old && old.crop !== crop) continue
      const unsent = old?.crop === crop ? old.unsent : 0
      this.loads.set(v, { crop, amount: inside(amount + unsent), unsent })
      this.show(v)
    }
  }

  /** Call it for every picture with what the machines have done. */
  update(seconds: number, work: readonly Done[], own: (v: unknown) => boolean) {
    const { driven, vehicles } = this.around.fleet
    for (const { at, job, count, picked, crop } of work) {
      if (!own(at)) continue
      this.total.set(job, this.done(job) + count)
      const v = at as Vehicle,
        room = ROOM[v.kind]
      if (crop && room) this.put(v, crop, picked / room)
    }
    this.streams = []
    for (const v of vehicles)
      if (
        TANKS.includes(v.kind) &&
        (v === driven || this.around.fleet.moved(v))
      )
        this.pour(v, seconds, v === driven)
    this.fetch()
    this.warn(driven)
    this.pause -= seconds
    if (this.pause <= 0) this.tell()
  }

  /** Has a trailer for bales room for one more of these? */
  takesBale(v: Vehicle, crop: Crop) {
    return v.kind === 'bales' && this.room(v, crop) >= 0.5 / BALES
  }

  /** What the bales on a trailer are of, or undefined if there is none. */
  baleOn(v: Vehicle): Crop | undefined {
    return v.kind === 'bales' && this.amount(v) >= 0.5 / BALES
      ? this.loads.get(v)!.crop
      : undefined
  }

  /** A loader puts a bale on a trailer, or takes one off. */
  moveBale(v: Vehicle, crop: Crop, by: 1 | -1) {
    this.put(v, crop, by / BALES)
    this.total.set('fetch', Math.max(0, this.done('fetch') + by))
  }

  /** What the player can unload here, or undefined. */
  get deliverable(): { trailer: Vehicle; farm: string } | undefined {
    const { driven } = this.around.fleet,
      trailer = driven?.tows
    if (!driven || !trailer || !stepsOf(trailer)) return undefined
    if (this.amount(trailer) < LEAST || Math.abs(driven.speed) > SLOW)
      return undefined
    const farm = this.farms.find((farm) => far(farm, driven) < YARD)
    return farm && { trailer, farm: farm.name }
  }

  /** The farm takes everything. */
  deliver() {
    const { deliverable, around } = this
    if (!deliverable) return
    const { trailer } = deliverable,
      { crop, amount } = this.loads.get(trailer)!,
      coins = around.earn(Math.max(1, Math.round(amount * PAID)))
    this.put(trailer, crop, -amount)
    this.tell()
    around.sound(crop === 'beets' ? 'clatter' : 'strew')
    around.say(`${NAMES[crop]} abgeliefert. Danke! +${coins} Taler`)
  }

  /** The bar above a vehicle: how full it is, or undefined if it takes nothing. */
  level(v: Vehicle | null | undefined): number | undefined {
    if (!v || (ROOM[v.kind] === undefined && !stepsOf(v))) return undefined
    return this.amount(v)
  }

  nearestFarm(to: Spot) {
    return [...this.farms].sort((a, b) => far(a, to) - far(b, to))[0]
  }

  /** Puts something in, or takes it out. Returns how much of it. */
  private put(v: Vehicle, crop: Crop, by: number): number {
    let load = this.loads.get(v)
    if (!load || (load.crop !== crop && load.amount < LEAST)) {
      // The server has to forget the rest of the old crop first.
      if (load?.amount) this.send(v, load, -1)
      this.loads.set(v, (load = { crop, amount: 0, unsent: 0 }))
    }
    if (load.crop !== crop) return 0
    const before = load.amount
    load.amount = inside(before + by)
    load.unsent += load.amount - before
    this.show(v)
    return load.amount - before
  }

  private room(v: Vehicle, crop: Crop) {
    const load = this.loads.get(v)
    if (!load || load.amount < LEAST) return 1
    return load.crop === crop ? 1 - load.amount : 0
  }

  /** A harvester fills the tipper beside it. Only the game of its driver counts that. */
  private pour(v: Vehicle, seconds: number, own: boolean) {
    const load = this.loads.get(v)
    if (!load || load.amount < 1e-6) return
    const c = Math.cos(v.angle),
      s = Math.sin(v.angle),
      tipper = this.around.fleet.vehicles.find((other) => {
        if (other.kind !== 'tipper') return false
        const dx = other.x - v.x,
          dy = other.y - v.y,
          side = Math.abs(dy * c - dx * s)
        return (
          Math.abs(dx * c + dy * s) < ALONG &&
          side > BESIDE[0] &&
          side < BESIDE[1] &&
          this.room(other, load.crop) > 1 - FULL
        )
      })
    if (!tipper) return
    this.streams.push({ from: v, to: tipper, crop: load.crop })
    if (!own) return
    const flows = Math.min(
      FLOW * seconds,
      load.amount,
      this.room(tipper, load.crop),
    )
    this.put(v, load.crop, -flows)
    this.handed += this.put(tipper, load.crop, flows)
    const tenths = Math.floor(this.handed * PAID + 1e-6)
    if (!tenths) return
    this.handed -= tenths / PAID
    this.around.earn(tenths)
  }

  /** Trailers pick up the bales that they pass. */
  private fetch() {
    const { fields, fleet } = this.around
    if (!fields.bales.length) return
    for (const v of fleet.vehicles) {
      if (!v.tows || v.tows.kind !== 'bales') continue
      const own = v === fleet.driven
      if (!own && !fleet.moved(v)) continue
      const trailer = v.tows,
        i = fields.bales.findIndex(
          (bale) =>
            far(bale, trailer) < GRAB + trailer.size.width / 2 ||
            far(bale, v) < GRAB + v.size.length / 2,
        ),
        bale = fields.bales[i]
      if (!bale || this.room(trailer, bale.crop) < 0.5 / BALES) continue
      fields.bales.splice(i, 1)
      if (!own) continue
      this.put(trailer, bale.crop, 1 / BALES)
      this.total.set('fetch', this.done('fetch') + 1)
      this.around.sound('land')
    }
  }

  /** Says once what to do when something is full. */
  private warn(driven: Vehicle | null) {
    const { around } = this,
      full = [driven, driven?.tows].find(
        (v) => this.level(v) !== undefined && this.amount(v) >= FULL,
      )
    if (full === this.told) return
    this.told = full
    if (!full || !driven) return
    if (stepsOf(full)) {
      const farm = this.nearestFarm(driven)
      around.say('Der Anhänger ist voll. Bring die Ernte zu einem Hof.')
      around.lead(farm.name, farm)
      return
    }
    const crop = this.loads.get(full)!.crop,
      tipper = around.fleet.vehicles
        .filter((v) => v.kind === 'tipper' && this.room(v, crop) > 0.1)
        .sort((a, b) => far(a, driven) - far(b, driven))[0]
    around.say('Der Tank ist voll. Fahr dicht neben einen Anhänger.')
    if (tipper) around.lead('Anhänger für die Ernte', tipper)
  }

  private tell() {
    this.pause = PAUSE
    for (const [v, load] of this.loads)
      if (Math.abs(load.unsent) > 1e-4) this.send(v, load, load.unsent)
  }

  private send(v: Vehicle, load: Load, by: number) {
    this.around.send(
      this.around.fleet.vehicles.indexOf(v),
      CROPS.indexOf(load.crop),
      by,
    )
    // Without a connection this game alone knows it.
    load.unsent = 0
  }

  private show(v: Vehicle) {
    const steps = stepsOf(v),
      load = this.loads.get(v)
    if (!steps || !load) return
    const step =
      load.amount < LEAST ? 0 : Math.max(1, Math.round(load.amount * steps))
    if (v.harvest?.step !== step || v.harvest.crop !== load.crop)
      v.harvest = { step, crop: load.crop }
  }
}

const inside = (amount: number) =>
  amount < 1e-6 ? 0 : amount > 1 - 1e-6 ? 1 : amount
