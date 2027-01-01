import type { Gully } from '../map/gullies'
import type { View } from '../map/life'
import { M } from '../map/map'
import { type Corner, PEOPLE } from '../map/passers'
import type { Fleet } from '../vehicles/fleet'
import type { Vehicle } from '../vehicles/parked'
import { type Roads, type Spot, Way } from '../vehicles/roads'
import type { Halts, Traffic } from '../vehicles/traffic'
import { approach, outside } from './route'

/** Only what the player is this near to can be reported. */
export const NEAR = 60 * M
/** What is so far out of view may leave its place. */
const HIDDEN = 8 * M
/** So many seconds after the call the sweeper sets out. */
const WAIT = 8
/** Its front stops so far behind the gully, which is then below the brushes. */
const BEYOND = 8
/** So many seconds after it has stopped the gully is free in any case. */
const WORK = 4
/** Held up so near to the gully for so long, it gets by from there. */
const CLOSE = 9 * M
const HELD = 5
/** It asks the player to let it by from so near. */
const ROOM = 9 * M
/** After so many seconds something has gone wrong. */
const LATE = 120
/** A gully so far to the left of the lane is at the other side of the street. */
const OTHER = 20

interface Village {
  fleet: Fleet
  traffic: Traffic
  gullies: {
    nearest(at: Spot): Gully | null
    isBlocked(id: number): boolean
    clear(id: number): void
  }
  /** Has the player freed it without waiting for the sweeper? */
  freed(id: number): boolean
  /** What the player has reported is done. */
  thank(id: number): void
  say(text: string): void
  /** In seconds. */
  now(): number
  random(): number
}

interface Call {
  gully: Gully
  /** Since when it has been waiting, driving or working. */
  since: number
  phase: 'waits' | 'comes' | 'works'
  vehicle: Vehicle | null
  stop: { holds: boolean; there: boolean; leaves: boolean; asked: boolean }
}

/** The player reports a blocked gully with the phone, and a sweeper comes to free it. */
export class SweeperCall {
  private readonly village: Village
  private call: Call | null = null
  private man: Spot = { x: 0, y: 0 }
  private view: View = { x: 0, y: 0, w: 0, h: 0 }

  constructor(village: Village) {
    this.village = village
  }

  /** What the player has reported. */
  get current() {
    const { call } = this
    if (!call) return null
    const { gully, phase, vehicle } = call
    return {
      phase,
      /** How far the sweeper still has to go, once it is on its way. */
      far: vehicle && Math.hypot(vehicle.x - gully.x, vehicle.y - gully.y),
      /** Once the player sees it, it is too late to call it off. */
      open: !vehicle || this.hidden(vehicle),
    }
  }

  /** The sweeper while a villager drives it to the gully. */
  get vehicle(): Vehicle | null {
    return this.call?.vehicle ?? null
  }

  /** The nearest blocked gully, and the sweeper that would come. */
  offer() {
    const gully = this.village.gullies.nearest(this.man),
      idle = this.idle(),
      sweeper = idle.find((v) => this.hidden(v)) ?? null
    return {
      gully,
      near: !!gully && this.far(gully) <= NEAR,
      sweeper,
      /** Otherwise one that stands right here, for the player to use. */
      here: sweeper ? null : (idle[0] ?? null),
    }
  }

  /** Reports the nearest gully. */
  report(): boolean {
    if (this.call) return false
    const { gully, near, sweeper } = this.offer()
    if (!gully || !near || !sweeper) return false
    if (!this.way(gully, sweeper)) {
      this.village.say('Dahin kommt die Kehrmaschine nicht.')
      return false
    }
    this.call = {
      gully,
      since: this.village.now(),
      phase: 'waits',
      vehicle: null,
      stop: { holds: false, there: false, leaves: false, asked: false },
    }
    return true
  }

  /** Calls it off. False if the player sees the sweeper already. */
  cancel(): boolean {
    const { call, current } = this
    if (!call) return true
    if (!current!.open) return false
    if (call.vehicle) this.village.fleet.dismiss(call.vehicle)
    this.call = null
    return true
  }

  update(man: Spot, view: View) {
    this.man = { x: man.x, y: man.y }
    this.view = { x: view.x, y: view.y, w: view.w, h: view.h }
    const { call } = this
    if (!call) return
    const { fleet, traffic, gullies, now, freed, thank, say } = this.village,
      { gully, vehicle: v, stop } = call,
      passed = now() - call.since
    if (v && !fleet.hired.has(v)) {
      // Another player has it, or this one, who can free the gully now.
      this.call = null
      if (v !== fleet.driven && gullies.isBlocked(gully.id))
        say('Die Kehrmaschine wird woanders gebraucht.')
      return
    }
    if (!gullies.isBlocked(gully.id)) {
      // It was right to call, even if the one on its round was faster.
      if (!freed(gully.id)) thank(gully.id)
      return this.leave(call)
    }
    if (call.phase === 'waits') {
      if (passed >= WAIT) this.setOut(call)
    } else if (call.phase === 'comes') {
      const near = Math.hypot(v!.x - gully.x, v!.y - gully.y) < CLOSE
      if (stop.there || (near && traffic.standing(v!) > HELD)) {
        stop.holds = true
        call.phase = 'works'
        call.since = now()
      } else if (
        !stop.asked &&
        this.far(v!) < ROOM &&
        traffic.standing(v!) > HELD
      ) {
        stop.asked = true
        say('Die Kehrmaschine wartet auf dich. Mach ihr bitte Platz.')
      } else if (passed > LATE) {
        say('Die Kehrmaschine kommt nicht durch.')
        this.leave(call)
      }
    } else if (passed >= WORK) gullies.clear(gully.id)
  }

  /** Those on the round would be missing there. */
  private idle() {
    const { fleet } = this.village,
      regulars = new Set(fleet.regulars.values())
    return fleet.idle(['sweeper']).filter((v) => !regulars.has(v))
  }

  private far({ x, y }: Spot) {
    return Math.hypot(x - this.man.x, y - this.man.y)
  }

  private hidden(at: Spot) {
    return outside(this.view, at) > HIDDEN
  }

  private way(gully: Gully, { size }: Vehicle) {
    const { roads } = this.village.traffic,
      found = approach(roads, gully, this.view, size.length)
    if (!found) return null
    const { way, end, ...rest } = found,
      [a, b] = way.slice(-2),
      side = (gully.y - end.y) * (b.x - a.x) - (gully.x - end.x) * (b.y - a.y),
      long = Math.hypot(b.x - a.x, b.y - a.y)
    // A dead end can be entered only on one side; then it turns round at its end.
    return side / long < -OTHER
      ? {
          ...rest,
          way: [...way, a],
          end: stopAt(roads, b, a, end.edge + 1, gully),
        }
      : { ...rest, way, end: stopAt(roads, a, b, end.edge, gully) }
  }

  private setOut(call: Call) {
    const { traffic, random, now, say } = this.village,
      v = this.idle().find((one) => this.hidden(one)),
      found = v && this.way(call.gully, v)
    if (!found) {
      say('Gerade ist keine Kehrmaschine frei.')
      this.call = null
      return
    }
    const { way, along, end } = found,
      { roads } = traffic,
      { stop } = call,
      last = way[way.length - 1],
      // Out of a dead end it goes back the way it came.
      back = roads.next.get(last)?.length ? [] : way.slice(0, -1).reverse(),
      all = [...way, ...back],
      halts: Halts = {
        next: null,
        get end() {
          return stop.leaves ? undefined : end
        },
        get holds() {
          return stop.holds
        },
        arrived: () => (stop.there = true),
      }
    Object.assign(call, {
      vehicle: v,
      phase: 'comes',
      since: now(),
    })
    traffic.send(
      v,
      new Way(roads, way[0], way[1], along, random, (i) => all[i]),
      Math.floor(random() * PEOPLE.length),
      halts,
    )
  }

  /** The sweeper drives on, and later stands at its place again. */
  private leave({ vehicle, stop }: Call) {
    this.call = null
    if (!vehicle) return
    const { fleet, traffic } = this.village
    stop.holds = false
    stop.leaves = true
    if (this.hidden(vehicle)) fleet.dismiss(vehicle)
    else traffic.relieve(vehicle)
  }
}

/** Where the front of the sweeper stops in the lane from a to b. */
function stopAt(roads: Roads, a: Corner, b: Corner, edge: number, at: Spot) {
  const long = Math.hypot(b.x - a.x, b.y - a.y),
    u = (b.x - a.x) / long,
    v = (b.y - a.y) / long,
    along = Math.max(
      0,
      Math.min(long, (at.x - a.x) * u + (at.y - a.y) * v + BEYOND),
    ),
    lane = roads.lane(a, b)
  return {
    edge,
    part: along / long,
    x: a.x + u * along - v * lane,
    y: a.y + v * along + u * lane,
  }
}
