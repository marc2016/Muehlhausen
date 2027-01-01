import type { Motion } from '../vehicles/drive'
import { place, wrap } from '../vehicles/drive'
import type { Tyres } from '../vehicles/tyres'
import { CHUNK, type GameMap } from './map'
import { PX } from './zoom'

/** Pixels on each side of a sheet. */
export const SIDE = CHUNK * PX
/** A fresh print is so deep. */
export const DEEP = 255
/** Between the lugs of a tyre the snow is pressed less. */
const RIB = 90
/** Seconds until wind alone has blown a print away, and until heavy snow has filled it. */
const CALM = 600
const SNOWED = 150
/** Whoever is further away than this after one picture did not go there, in units. */
const LEAP = 60
/** Units between two footprints. */
const STRIDE = 9
/** Samples are so many units apart, so that no pixel is missed. */
const FINE = 0.4
/** So many sheets are kept; those pressed longest ago go first. */
const MOST = 120

/** What lies on the ground in winter. */
export const Ground = {
  Unknown: 0,
  Snow: 1,
  /** Asphalt, which is white only at times. */
  Street: 2,
  None: 3,
} as const

/** The prints on a square of the map. */
export interface Sheet {
  /** Its corner, in units. */
  x: number
  y: number
  /** How deep each pixel is pressed; 0 is untouched. */
  depth: Uint8Array
  /** What each square of one unit is; looked up when somebody first gets there. */
  ground: Uint8Array
  /** How much had been blown away when it was last looked at. */
  settled: number
  pressed: number
  /** The pixels that changed since it was drawn: left, top, right, bottom. */
  dirty: [number, number, number, number] | null
}

type Land = Pick<
  GameMap,
  'paved' | 'walk' | 'water' | 'dirt' | 'cover' | 'railsFrom'
>

interface Step {
  x: number
  y: number
  foot: 1 | -1
  air: boolean
}

/** Tyre tracks and footprints in the snow. They are not kept or told to others:
 * every game makes them from what moves in it. */
export class Prints {
  readonly sheets = new Map<string, Sheet>()
  private readonly map: Land
  private readonly wheels = new WeakMap<
    object,
    { x: number; y: number; angle: number; way: number }
  >()
  private readonly feet = new WeakMap<object, Step>()
  /** How much depth prints have lost since the beginning, and the seconds since. */
  private lost = 0
  private time = 0
  /** The sheet that was used last, as the next pixel is mostly on it, too. */
  private sheet: Sheet | null = null

  constructor(map: Land) {
    this.map = map
  }

  /** Prints fill up; `snow` tells how hard it snows, from 0 to 1. */
  update(seconds: number, snow: number) {
    this.time += seconds
    this.lost += DEEP * seconds * (1 / CALM + snow / SNOWED)
  }

  /** Takes from a sheet what is gone by now. Returns false once nothing is left. */
  settle(sheet: Sheet): boolean {
    const gone = Math.floor(this.lost - sheet.settled)
    if (gone < 1) return true
    sheet.settled += gone
    const { depth } = sheet
    let left = false
    for (let i = 0; i < depth.length; i++) {
      if (!depth[i]) continue
      depth[i] = Math.max(0, depth[i] - gone)
      if (depth[i]) left = true
    }
    return left
  }

  remove(sheet: Sheet) {
    this.sheets.delete(nameOf(sheet.x, sheet.y))
    if (this.sheet === sheet) this.sheet = null
  }

  /** Something on wheels is here now. Call it for every picture. */
  roll(who: object, at: Motion, { aside, wide, axles, lugs, smooth }: Tyres) {
    const last = this.wheels.get(who)
    if (!last) {
      this.wheels.set(who, { x: at.x, y: at.y, angle: at.angle, way: 0 })
      return
    }
    const dx = at.x - last.x,
      dy = at.y - last.y,
      far = Math.hypot(dx, dy),
      turn = wrap(at.angle - last.angle)
    // Short ways add up until the next picture.
    if (far < 0.4 && Math.abs(turn) < 0.03) return
    const ahead = dx * Math.cos(at.angle) + dy * Math.sin(at.angle) < 0 ? -1 : 1
    if (far <= LEAP) {
      const reach = Math.max(...axles.map(Math.abs), ...aside.map(Math.abs)),
        steps = Math.ceil((far + Math.abs(turn) * reach) / FINE),
        // The last tyre over a place leaves its pattern there.
        final = ahead > 0 ? Math.min(...axles) : Math.max(...axles),
        spot = { ...at }
      for (let i = 1; i <= steps; i++) {
        const part = i / steps,
          way = last.way + ahead * far * part
        spot.x = last.x + dx * part
        spot.y = last.y + dy * part
        spot.angle = last.angle + turn * part
        for (const axle of axles)
          for (const middle of aside)
            for (let b = -wide / 2; b <= wide / 2; b += FINE) {
              // Counted along the way, so that all axles leave the same pattern.
              const row = way + axle + 1e4,
                rib = smooth
                  ? false
                  : lugs
                    ? (row + Math.abs(b) * 1.2) % 4 < 1.8
                    : row % 3 < 1 || (wide > 2 && Math.abs(b) < 0.3)
              const [x, y] = place(spot, axle, middle + b)
              this.press(x, y, rib ? RIB : DEEP, axle === final)
            }
      }
    }
    last.x = at.x
    last.y = at.y
    last.angle = at.angle
    last.way += ahead * far
  }

  /** Somebody on foot is here now; `air` while they jump. */
  walk(who: object, x: number, y: number, air = false) {
    const last = this.feet.get(who)
    if (!last) {
      this.feet.set(who, { x, y, foot: 1, air })
      return
    }
    const dx = x - last.x,
      dy = y - last.y,
      far = Math.hypot(dx, dy)
    if (air) {
      last.air = true
      return
    }
    if (far > LEAP) {
      Object.assign(last, { x, y, air })
      return
    }
    if (last.air) {
      // Both feet land at once.
      const angle = far > 1 ? Math.atan2(dy, dx) : Math.PI / 2
      this.foot(x, y, angle, 1)
      this.foot(x, y, angle, -1)
    } else if (far >= STRIDE) {
      last.foot = last.foot === 1 ? -1 : 1
      this.foot(x, y, Math.atan2(dy, dx), last.foot)
    } else return
    Object.assign(last, { x, y, air })
  }

  /** A sole and a heel. */
  private foot(x: number, y: number, angle: number, side: 1 | -1) {
    const at = { x, y, angle, speed: 0 }
    for (let a = -2.2; a <= 2.2; a += FINE) {
      if (a > -0.9 && a < -0.4) continue
      const half = a < 0 ? 0.8 : 1.1
      for (let b = -half; b <= half; b += FINE)
        this.press(...place(at, a, side * 2 + b), DEEP)
    }
  }

  private press(x: number, y: number, deep: number, exact = false) {
    const sheet = this.at(x, y),
      u = x - sheet.x,
      v = y - sheet.y,
      cell = (v | 0) * CHUNK + (u | 0)
    if ((sheet.ground[cell] ||= groundAt(this.map, x, y)) === Ground.None)
      return
    const X = (u * PX) | 0,
      Y = (v * PX) | 0,
      i = Y * SIDE + X
    if (exact ? sheet.depth[i] === deep : sheet.depth[i] >= deep) return
    sheet.depth[i] = deep
    sheet.pressed = this.time
    const d = sheet.dirty
    if (!d) sheet.dirty = [X, Y, X + 1, Y + 1]
    else {
      if (X < d[0]) d[0] = X
      if (Y < d[1]) d[1] = Y
      if (X >= d[2]) d[2] = X + 1
      if (Y >= d[3]) d[3] = Y + 1
    }
  }

  private at(x: number, y: number): Sheet {
    const near = this.sheet
    if (
      near &&
      x >= near.x &&
      y >= near.y &&
      x < near.x + CHUNK &&
      y < near.y + CHUNK
    )
      return near
    const left = Math.floor(x / CHUNK) * CHUNK,
      top = Math.floor(y / CHUNK) * CHUNK,
      name = nameOf(left, top)
    let sheet = this.sheets.get(name)
    if (!sheet) {
      sheet = {
        x: left,
        y: top,
        depth: new Uint8Array(SIDE * SIDE),
        ground: new Uint8Array(CHUNK * CHUNK),
        settled: this.lost,
        pressed: this.time,
        dirty: null,
      }
      this.sheets.set(name, sheet)
      if (this.sheets.size > MOST) this.forget(sheet)
    } else this.settle(sheet)
    return (this.sheet = sheet)
  }

  private forget(but: Sheet) {
    let oldest: Sheet | null = null
    for (const sheet of this.sheets.values())
      if (sheet !== but && (!oldest || sheet.pressed < oldest.pressed))
        oldest = sheet
    if (oldest) this.remove(oldest)
  }
}

const nameOf = (x: number, y: number) => `${x},${y}`

/** Does snow lie here in winter? */
export function groundAt(map: Land, x: number, y: number): number {
  const paved = map.paved(x, y),
    rails = map.railsFrom(x, y)
  // Between the rails of a level crossing nothing stays.
  if (rails < (paved < 0 ? 10 : 19)) return Ground.None
  if (paved < 0) return Ground.Street
  if (map.walk(x, y) < 0) return Ground.Snow
  if (map.water(x, y) < 1) return Ground.None
  if (map.dirt(x, y) < 0) return Ground.Snow
  // The yard of the fire brigade is kept clear.
  return ['gravel', 'forecourt'].includes(map.cover(x, y))
    ? Ground.None
    : Ground.Snow
}
