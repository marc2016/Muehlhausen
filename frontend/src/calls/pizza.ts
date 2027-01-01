import type { View } from '../map/life'
import { M } from '../map/map'
import type { GoodName } from '../play/goods'
import type { Fleet } from '../vehicles/fleet'
import type { Vehicle } from '../vehicles/parked'
import type { Spot } from '../vehicles/roads'
import { COURIER } from '../vehicles/scooter'
import type { Traffic } from '../vehicles/traffic'
import { approach, outside } from './route'
import { Visit } from './visit'

/** What is so far out of view may leave its place. */
const HIDDEN = 8 * M
/** So many seconds the pizza is in the oven. */
const BAKE = 15
/** The ride to somebody far away takes longer, up to a limit: metres in a second. */
const PACE = 20
const LONGEST = 60
/** Whoever is so near to the scooter gets the pizza. */
const REACH = 5 * M
/** Held up by the player for so long, the courier hands it over there. */
const HELD = 1.5
/** Stuck in the traffic so near to the player, the courier waits there. */
const CLOSE = 25 * M
const STUCK = 8
/** So many seconds the courier waits for the player. */
const PATIENCE = 90
/** After so many seconds on the street something has gone wrong. */
const LATE = 120

interface Village {
  fleet: Fleet
  traffic: Traffic
  /** The door of the pizzeria. */
  door: Spot
  /** Takes the price and puts the pizza in the bag. False if there are too few Taler. */
  pay(pizza: GoodName): boolean
  say(text: string): void
  /** Seconds that go by outside. */
  now(): number
  /** Seconds that go by everywhere, for the oven. */
  clock(): number
  random(): number
}

interface Order {
  pizza: GoodName
  /** When the scooter sets out, by the clock. */
  ready: number
  /** Since when it has been driving or waiting. */
  since: number
  phase: 'bakes' | 'comes' | 'waits'
  visit: Visit | null
}

/** The player orders a pizza with the phone, and the scooter of the pizzeria brings it. */
export class PizzaCall {
  private readonly village: Village
  private order: Order | null = null
  private man: Spot = { x: 0, y: 0 }
  private view: View = { x: 0, y: 0, w: 0, h: 0 }

  constructor(village: Village) {
    this.village = village
  }

  /** What the player has ordered. */
  get current() {
    const { order } = this
    if (!order) return null
    const { pizza, phase, ready, visit } = order,
      vehicle = visit?.vehicle ?? null
    return {
      pizza,
      phase,
      /** Until the scooter sets out. */
      seconds: Math.max(0, Math.ceil(ready - this.village.clock())),
      vehicle,
      far: vehicle && this.far(vehicle),
      /** Once the player sees it, it is too late to call it off. */
      open: !vehicle || this.hidden(vehicle),
    }
  }

  /** Can the scooter come, and how long would it take until it sets out? */
  offer() {
    const scooter = this.idle()
    return {
      free: !!scooter && this.hidden(scooter),
      /** It stands where the player sees it, so the door is not far. */
      here: !!scooter && !this.hidden(scooter),
      seconds: this.wait(),
      door: this.village.door,
    }
  }

  take(pizza: GoodName): boolean {
    if (this.order || !this.offer().free) return false
    this.order = {
      pizza,
      ready: this.village.clock() + this.wait(),
      since: 0,
      phase: 'bakes',
      visit: null,
    }
    return true
  }

  /** Calls it off. False if the player sees the scooter already. */
  cancel(): boolean {
    const { order, current } = this
    if (!order) return true
    if (!current!.open) return false
    if (order.visit) this.village.fleet.dismiss(order.visit.vehicle)
    this.order = null
    return true
  }

  /** Call it for every frame in which the player is outside. */
  update(man: Spot, view: View) {
    this.man = { x: man.x, y: man.y }
    this.view = { x: view.x, y: view.y, w: view.w, h: view.h }
    const { order } = this
    if (!order) return
    const { fleet, traffic, now, clock, say } = this.village,
      { visit } = order
    if (!visit) {
      if (clock() >= order.ready) this.setOut(order)
      return
    }
    const { vehicle } = visit,
      near = this.far(vehicle) < REACH,
      passed = now() - order.since
    if (!fleet.hired.has(vehicle)) {
      this.order = null
      say('Der Roller ist weg, und deine Pizza auch. Du zahlst nichts.')
      return
    }
    if (order.phase === 'comes') {
      const stood = traffic.standing(vehicle)
      if (
        visit.there ||
        (near && stood > HELD) ||
        (this.far(vehicle) < CLOSE && stood > STUCK)
      ) {
        visit.holds = true
        order.phase = 'waits'
        order.since = now()
        if (!near) say('Deine Pizza ist da. Hol sie dir am Roller ab.')
      } else if (passed > LATE) {
        say('Der Pizzabote kommt nicht durch. Du zahlst nichts.')
        this.leave(order)
      }
    } else if (near) {
      if (!this.village.pay(order.pizza))
        say('Dir fehlen Taler. Der Bote nimmt die Pizza wieder mit.')
      this.leave(order)
    } else if (passed > PATIENCE) {
      say('Der Pizzabote ist wieder gefahren. Du zahlst nichts.')
      this.leave(order)
    }
  }

  private wait() {
    return (
      BAKE +
      Math.min(LONGEST, Math.round(this.far(this.village.door) / M / PACE))
    )
  }

  private idle(): Vehicle | undefined {
    return this.village.fleet.idle(['scooter'])[0]
  }

  private far({ x, y }: Spot) {
    return Math.hypot(x - this.man.x, y - this.man.y)
  }

  private hidden(at: Spot) {
    return outside(this.view, at) > HIDDEN
  }

  private setOut(order: Order) {
    const { traffic, now, say } = this.village,
      scooter = this.idle(),
      found =
        scooter &&
        this.hidden(scooter) &&
        approach(traffic.roads, this.man, this.view, scooter.size.length)
    if (!found) {
      say('Der Pizzabote kann gerade nicht kommen. Du zahlst nichts.')
      this.order = null
      return
    }
    order.visit = new Visit(this.village, scooter, found, COURIER)
    order.phase = 'comes'
    order.since = now()
  }

  private leave({ visit }: Order) {
    this.order = null
    visit?.leave(this.hidden(visit.vehicle))
  }
}
