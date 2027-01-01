import type { Look } from '../map/art'
import type { Fleet } from '../vehicles/fleet'
import type { Vehicle } from '../vehicles/parked'
import { Way } from '../vehicles/roads'
import type { Halts, Traffic } from '../vehicles/traffic'
import type { Approach } from './route'

interface Village {
  fleet: Fleet
  traffic: Traffic
  random(): number
}

/** A villager drives to a place at a street, does something there and drives on. */
export class Visit {
  /** It has come to its goal. */
  there = false
  /** It stays where it is. */
  holds = false
  private left = false
  private readonly village: Village
  readonly vehicle: Vehicle

  constructor(
    village: Village,
    vehicle: Vehicle,
    { way, along, end }: Pick<Approach, 'way' | 'along' | 'end'>,
    person: number | Look,
  ) {
    this.village = village
    this.vehicle = vehicle
    const { traffic, random } = village,
      { roads } = traffic,
      last = way[way.length - 1],
      // Out of a dead end it goes back the way it came.
      back = roads.next.get(last)?.length ? [] : way.slice(0, -1).reverse(),
      all = [...way, ...back],
      goal = () => (this.left ? undefined : end),
      holds = () => this.holds,
      halts: Halts = {
        next: null,
        get end() {
          return goal()
        },
        get holds() {
          return holds()
        },
        arrived: () => (this.there = true),
      }
    traffic.send(
      vehicle,
      new Way(roads, way[0], way[1], along, random, (i) => all[i]),
      person,
      halts,
    )
  }

  /** It drives on, and later stands at its place again. */
  leave(hidden: boolean) {
    const { fleet, traffic } = this.village
    this.holds = false
    this.left = true
    if (hidden) fleet.dismiss(this.vehicle)
    else traffic.relieve(this.vehicle)
  }
}
