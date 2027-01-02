import { place } from '../vehicles/drive'
import type { Fleet } from '../vehicles/fleet'
import { type Kind, KINDS } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import { CHUNK, type Item } from './map'
import { seenAt } from '../vehicles/squash'
import { spray } from './service'

/** For so many seconds a cleared place is remembered; then all is white again. */
const KEPT = 1400
/** The blade clears from here on to the left, and pushes the snow as far right. */
const LEFT = -14
const RIGHT = 20
/** A step that is longer than this was none, in units. */
const LEAP = 60
/** The yellow lights take turns after so many seconds. */
const FLASH = 0.35

interface Sheet {
  /** When each square of one unit was cleared, in seconds since `since`. */
  times: Float32Array
  last: number
}

/** Where on its sheet a place is. West of the old edge of the map, x is below 0. */
const squareOf = (x: number, y: number) => {
  const u = Math.floor(x),
    v = Math.floor(y)
  return (
    (v - Math.floor(v / CHUNK) * CHUNK) * CHUNK +
    (u - Math.floor(u / CHUNK) * CHUNK)
  )
}

/** The snow that players clear while they drive a plough themselves. */
export class Clearing {
  private readonly sheets = new Map<string, Sheet>()
  private readonly before = new Map<
    Vehicle,
    { x: number; y: number; salt: object; snow: object; moves: number }
  >()
  /** Small numbers only, as they are kept with little precision. */
  private readonly since: number
  private now: number

  constructor(now: number) {
    this.since = this.now = now
  }

  /** `now` is in seconds. */
  update(fleet: Fleet, now: number) {
    this.now = now
    const out = new Set(fleet.clearing())
    for (const v of this.before.keys()) if (!out.has(v)) this.before.delete(v)
    for (const v of out) {
      let old = this.before.get(v)
      if (!old) {
        old = { x: v.x, y: v.y, salt: {}, snow: {}, moves: -9 }
        this.before.set(v, old)
      }
      const dx = v.x - old.x,
        dy = v.y - old.y,
        far = dx * Math.cos(v.angle) + dy * Math.sin(v.angle)
      if (Math.hypot(dx, dy) < 1) continue
      Object.assign(old, { x: v.x, y: v.y })
      // Backwards the blade clears nothing.
      if (far <= 0) continue
      old.moves = now
      this.stamp(v, Math.min(far, LEAP) === far ? far : 0)
    }
    for (const [key, { last }] of this.sheets)
      if (now - last > KEPT) this.sheets.delete(key)
  }

  private stamp(v: Vehicle, far: number) {
    const { blade } = (KINDS[v.kind] as Kind).snow!
    for (let across = LEFT; across < RIGHT; across += 0.7) {
      const front = blade - across * 0.24
      for (let along = front - far - 3; along < front; along += 0.7) {
        const [x, y] = place(v, along, across),
          key = `${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)}`
        let sheet = this.sheets.get(key)
        if (!sheet) {
          sheet = {
            times: new Float32Array(CHUNK * CHUNK).fill(-Infinity),
            last: this.now,
          }
          this.sheets.set(key, sheet)
        }
        sheet.last = this.now
        sheet.times[squareOf(x, y)] = this.now - this.since
      }
    }
  }

  /** How many seconds ago a place was cleared; infinite if never. */
  age(x: number, y: number) {
    const sheet = this.sheets.get(
      `${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)}`,
    )
    if (!sheet) return Infinity
    return this.now - this.since - sheet.times[squareOf(x, y)]
  }

  /** The ploughs that are being driven. */
  get ploughs(): Iterable<{ x: number; y: number }> {
    return this.before.keys()
  }

  /** The salt and the snow that fly while they move. */
  view(busy: boolean): Item[] {
    return [...this.before].flatMap(([v, old]) => {
      if (this.now - old.moves > 0.3) return []
      const { blade, disc } = (KINDS[v.kind] as Kind).snow!
      return spray(
        old,
        (along, across) => seenAt(v, v.size.length, along, across),
        disc,
        busy ? blade + 4 : null,
        this.now,
      )
    })
  }

  /** The yellow lights that shine at this moment, in units. */
  beacons(): [number, number][] {
    const side = Math.floor(this.now / FLASH) % 2 ? 5.5 : -5.5
    return [...this.before.keys()].map((v) => {
      const [along, high] = (KINDS[v.kind] as Kind).amber!,
        [x, y] = seenAt(v, v.size.length, along, side)
      return [x, y - high]
    })
  }
}
