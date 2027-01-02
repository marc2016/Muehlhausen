import type { Look } from '../map/art'
import { bubble } from '../map/creatures'
import { SAID, type View } from '../map/life'
import type { Item } from '../map/map'
import type { Corner } from '../map/passers'
import { distance, type Drive } from './drive'
import type { Fleet } from './fleet'
import { AWAY, type Vehicle } from './parked'
import type { Spot } from './roads'
import type { Helper } from './traffic'
import { ANSWER, ASK, FULL, HANDOVER, YES } from './talk'

/** From so far away somebody can ask, and beyond this they have walked away. */
const REACH = 20
const GONE = 60
/** What nobody uses any more is fetched after so many seconds. */
const REST = 300
const HIDDEN = 100
/** After so many seconds the driver tries again to get there. */
const AGAIN = 20
const BACK = ['So, weiter geht’s!', 'Na, da steht er ja!']

/** Something that drives by timetable and can be lent, such as the parcel van. */
export interface Regular {
  /** Its name in `Fleet.regulars`. */
  readonly name: string
  /** Is it on the map? Its place is known even if not. */
  readonly here: boolean
  readonly x: number
  readonly y: number
  readonly angle: number
  readonly speed: number
  readonly size: Pick<Drive, 'length' | 'width'>
  /** Who drives it, and where they are if they have got off. */
  readonly look: Look
  readonly walker: Spot | null
  /** Keeps it where it is for a moment, if it may stand there. */
  hold(): void
  /** While somebody else has it, it is missing from the timetable. */
  away: boolean
}

interface Request {
  what: Regular
  words: string
  /** Seconds since it stands, and since the driver has got out. */
  stood: number
  handed: number | null
}

/** Lets somebody get out, with their own look. */
type Alight = (
  look: Look,
  at: Spot,
  street: [Corner, Corner],
  words: string,
) => void

/** How the drivers get their vehicles back. */
export interface Returning {
  /** The driver sets out from out of view. */
  fetch(look: Look, to: Spot, view: View, words: string): Helper | null
  /** Has got in and drives on through the streets. False if there is none. */
  drive(helper: Helper, v: Vehicle, look: Look): boolean
}

/** Lends the player what drives by timetable, and brings it back later. */
export class Loans {
  private request: Request | null = null
  /** The driver has something to say instead of getting out. */
  private no: { what: Regular; left: number } | null = null
  /** For how long nobody has used what stands around. */
  private readonly idle = new Map<Vehicle, number>()
  private readonly pictures = new Map<string, ReturnType<typeof bubble>>()
  private readonly said = [{}, {}]
  private readonly fleet: Fleet
  private readonly net: readonly Corner[]
  private readonly alight: Alight
  private readonly random: () => number
  private readonly returning?: Returning
  /** The drivers on their way back, and seconds until the next one tries. */
  private readonly coming = new Map<
    Vehicle,
    { helper: Helper | null; wait: number }
  >()

  constructor(
    fleet: Fleet,
    net: readonly Corner[],
    alight: Alight,
    random: () => number = Math.random,
    returning?: Returning,
  ) {
    this.fleet = fleet
    this.net = net
    this.alight = alight
    this.random = random
    this.returning = returning
  }

  /** What the player can ask for from here, if nothing else is nearer. */
  near(regulars: Regular[], man: Spot): Regular | undefined {
    const other = this.fleet.near(man)
    let best: Regular | undefined,
      least = other ? distance(other, other.size, man.x, man.y) : REACH
    for (const r of regulars) {
      if (!r.here || r.away) continue
      const far = distance(r, r.size, man.x, man.y)
      if (far < least) [best, least] = [r, far]
    }
    return best
  }

  ask(what: Regular) {
    if (this.request) return
    this.request = { what, words: this.pick(ASK), stood: 0, handed: null }
  }

  update(regulars: Regular[], seconds: number, man: Spot | null, view: View) {
    const { fleet, request } = this,
      hidden = (at: Spot) => outside(view, at) > HIDDEN
    if (this.no && (this.no.left -= seconds) <= 0) this.no = null
    if (request) {
      const { what } = request
      if (request.handed !== null) request.handed += seconds
      // The driver goes on if nobody is there any more.
      else if (
        !man ||
        !what.here ||
        what.away ||
        !regulars.includes(what) ||
        distance(what, what.size, man.x, man.y) > GONE
      )
        this.request = null
      else {
        what.hold()
        request.stood = what.speed ? 0 : request.stood + seconds
        if (request.stood > ANSWER) this.handOver(request)
      }
    }
    for (const [name, v] of fleet.regulars) {
      const r = regulars.find((one) => one.name === name)
      if (v.x > AWAY / 2) {
        const waits = this.request?.what === r && !!r,
          left = fleet.moved(v) || waits ? 0 : (this.idle.get(v) ?? 0) + seconds
        this.idle.set(v, left)
        if (left <= REST) this.stay(v)
        else if (hidden(v)) {
          this.stay(v)
          fleet.dismiss(v)
        } else if (r) this.fetch(r, v, seconds, view)
      }
      // Its return to the round is not seen either.
      if (r) r.away = v.x > AWAY / 2 || (r.away && !hidden(r))
    }
  }

  /** Somebody uses it again, or it is gone. */
  private stay(v: Vehicle) {
    this.coming.get(v)?.helper?.release()
    this.coming.delete(v)
  }

  /** The driver walks to the vehicle and drives on with it. */
  private fetch(r: Regular, v: Vehicle, seconds: number, view: View) {
    let one = this.coming.get(v)
    if (!one) this.coming.set(v, (one = { helper: null, wait: 0 }))
    one.wait -= seconds
    const { helper } = one
    if (helper?.state === 'there') {
      this.coming.delete(v)
      if (this.returning!.drive(helper, v, r.look)) return
      helper.release()
      this.coming.set(v, { helper: null, wait: AGAIN })
    } else if (helper?.state === 'lost' || (helper && one.wait < -AGAIN)) {
      helper.release()
      one.helper = null
      one.wait = AGAIN
    } else if (!helper && one.wait <= 0) {
      const door = this.fleet.beside(v)
      one.helper =
        (door && this.returning?.fetch(r.look, door, view, this.pick(BACK))) ??
        null
      one.wait = AGAIN
    }
  }

  /** What the player gets now, once. */
  handed(): Vehicle | null {
    const { request } = this
    if (!request || (request.handed ?? 0) < HANDOVER) return null
    this.request = null
    return this.fleet.regulars.get(request.what.name)!
  }

  private handOver(request: Request) {
    const { what } = request,
      { fleet } = this,
      { x, y, angle, walker } = what,
      from = walker && { x: walker.x, y: walker.y },
      v = fleet.regulars.get(what.name)
    if (!v) return void (this.request = null)
    what.away = true
    Object.assign(v, { x, y, angle, speed: 0 })
    const at = from ?? fleet.beside(v)
    if (!at) {
      fleet.dismiss(v)
      what.away = false
      this.request = null
      this.no = { what, left: 3 }
      return
    }
    this.idle.set(v, 0)
    request.handed = 0
    this.alight(what.look, at, this.street(at), this.pick(YES))
  }

  /** The street that is nearest to a place. */
  private street({ x, y }: Spot): [Corner, Corner] {
    let best: [Corner, Corner] | undefined,
      least = Infinity
    for (const a of this.net)
      for (const b of a.next) {
        const u = b.x - a.x,
          v = b.y - a.y,
          t = ((x - a.x) * u + (y - a.y) * v) / (u * u + v * v || 1),
          s = Math.max(0, Math.min(1, t)),
          far = Math.hypot(a.x + u * s - x, a.y + v * s - y)
        if (far < least) [best, least] = [[a, b], far]
      }
    return best!
  }

  /** What the player and the drivers say. */
  view(man: Spot): Item[] {
    const { request, no } = this,
      items: Item[] = []
    if (request && request.handed === null)
      items.push(this.speech(0, request.words, man.x, man.y - 30))
    if (no) items.push(this.speech(1, FULL, no.what.x, no.what.y - 30))
    return items
  }

  private speech(who: number, words: string, x: number, y: number): Item {
    let c = this.pictures.get(words)
    if (!c) this.pictures.set(words, (c = bubble(words)))
    return { id: this.said[who], c, x: x - c.w / 2, y: y - c.h, base: SAID }
  }

  private pick<T>(list: T[]): T {
    return list[Math.floor(this.random() * list.length)]
  }
}

const outside = (view: View, { x, y }: Spot) =>
  Math.max(view.x - x, x - view.x - view.w, view.y - y, y - view.y - view.h)
