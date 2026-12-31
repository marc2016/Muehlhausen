import type { Canvas } from '../map/art'
import type { Stop } from '../map/deliveries'
import { type Item, M } from '../map/map'
import { type Delivery, letter, parcel } from '../map/post'
import type { Fleet } from '../vehicles/fleet'
import type { Vehicle } from '../vehicles/parked'
import { mark } from '../play/things'
import type { Job, Trade } from './jobs'
import { newId, type Village } from './places'

type Spot = { x: number; y: number }

/** So many houses get something in one round. */
const HOUSES = 5
/** So near at a door the parcel is handed over. */
const TOUCH = 14
/** So far from the vehicle the player carries what is for a house. */
const CARRY = 45 * M
/** The next house is not closer to the last one than this. */
const APART = 25 * M

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y)

const pictures: { parcel?: Canvas; letter?: Canvas } = {}
const picture = (what: 'parcel' | 'letter') =>
  (pictures[what] ??= what === 'parcel' ? parcel() : letter())

/** The nearest houses, one after the other, that are not next to each other. */
export function route(stops: readonly Stop[], from: Spot): Stop[] {
  const out: Stop[] = []
  let at = from
  while (out.length < HOUSES) {
    const next = stops
      .filter((s) => !out.includes(s) && far(s.to, at) >= APART)
      .sort((a, b) => far(a.to, at) - far(b.to, at))[0]
    if (!next) break
    out.push(next)
    at = next.to
  }
  return out
}

/** A job: things from the parcel van or the postman's bicycle for some houses. */
export class ParcelRound implements Job {
  readonly id: string
  readonly title: string
  readonly thanks = 'Alles verteilt, danke dir!'
  private served = 0
  /** Was the player told that the vehicle is too far away? */
  private told = false
  private readonly hand = {}
  private readonly sign = {}
  private readonly vehicle: Vehicle
  private readonly what: 'parcel' | 'letter'
  private readonly stops: Stop[]
  private readonly village: Village
  private readonly fleet: Fleet

  constructor(village: Village, fleet: Fleet, vehicle: Vehicle, stops: Stop[]) {
    this.id = newId('parcel')
    this.vehicle = vehicle
    this.stops = stops
    this.village = village
    this.fleet = fleet
    this.what = vehicle.kind === 'parcelVan' ? 'parcel' : 'letter'
    this.title =
      this.what === 'parcel' ? 'Pakete ausliefern' : 'Briefe austragen'
  }

  /** The door that waits for something. */
  get at(): Spot {
    return this.stops[Math.min(this.served, this.stops.length - 1)].to
  }

  get text() {
    const { at, served, stops, what } = this
    let street = '',
      least = Infinity
    for (const door of this.village.doors) {
      const way = far(door, at)
      if (way < least) [street, least] = [door.street, way]
    }
    return `${what === 'parcel' ? 'Paket' : 'Brief'} ${Math.min(served + 1, stops.length)} von ${stops.length}: ${street}`
  }

  /** Call it for every frame: whoever stands at the door hands over. */
  state(): 'open' | 'done' | 'gone' {
    const { fleet, vehicle, stops, what } = this,
      { man } = this.village
    if (this.served === stops.length) return 'done'
    if (fleet.driven === vehicle) return 'open'
    // The driver has it back, or another player.
    if (!fleet.waits(vehicle)) return 'gone'
    if (fleet.driven || far(man, this.at) > TOUCH) return 'open'
    if (far(vehicle, man) > CARRY) {
      if (!this.told)
        this.village.say(
          `Das ist noch ${what === 'parcel' ? 'im Wagen' : 'am Fahrrad'}. Stell es näher ab.`,
        )
      this.told = true
      return 'open'
    }
    this.told = false
    this.served++
    if (this.served < stops.length) this.village.sound('thanks')
    return this.served === stops.length ? 'done' : 'open'
  }

  /** The sign above the door, what lies at doors, and what the player carries. */
  items(): Item[] {
    const { stops, served, what, at, vehicle, fleet } = this,
      { man } = this.village,
      items: Item[] =
        what === 'letter'
          ? []
          : stops.slice(0, served).map((stop) => {
              const c = picture('parcel')
              return {
                id: stop,
                c,
                x: stop.to.x + 12 - c.w / 2,
                y: stop.to.y - 3 - c.h,
                base: stop.to.y - 3,
              }
            })
    if (served === stops.length) return items
    const sign = mark('goal')
    items.push({
      id: this.sign,
      c: sign,
      x: Math.floor(at.x - sign.w / 2),
      y: at.y - 34 - sign.h,
      base: 1e6,
    })
    if (fleet.driven || far(man, at) > CARRY || far(man, vehicle) > CARRY)
      return items
    const c = picture(what)
    items.push({
      id: this.hand,
      c,
      x: man.x - c.w / 2 + [0, -6, 6, 0][man.side],
      y: man.y - 7 - c.h,
      // Whoever turns the back hides it.
      base: man.y + (man.side === 3 ? -0.05 : 0.05),
    })
    return items
  }
}

/** What the parcel van and the postman's bicycle have to do. */
export const parcels = (
  village: Village,
  fleet: Fleet,
  rounds: () => readonly Delivery[],
): Trade => ({
  name: 'parcel',
  kinds: ['parcelVan', 'postBike'],
  next(from) {
    const vehicle = fleet.driven,
      name = vehicle?.kind === 'parcelVan' ? 'van' : 'bike',
      round = rounds().find((r) => r.name === name)
    if (!vehicle || !round) return null
    const stops = route(round.stops, from)
    return stops.length ? new ParcelRound(village, fleet, vehicle, stops) : null
  },
})
