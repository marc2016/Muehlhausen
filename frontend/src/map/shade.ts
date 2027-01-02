import { type Canvas, hash, raw } from './art'
import type { Cast } from './cast'
import type { Item } from './map'
import { PX } from './zoom'

/** Strips of shade: row, from, to; in units from the foot of what throws them. */
type Stamp = Int16Array

/** How a thing stands there, which decides how its picture becomes a shadow. */
export type Manner =
  /** Round all about, as the crown of a tree. */
  | 'round'
  /** A tree without leaves. */
  | 'bare'
  /** Upright and thin, as a sign. */
  | 'upright'

/** No shadow of a thing reaches further than this, in units. */
export const LONGEST = 130

const COLOUR = [26, 32, 64]
/** How dark the shadows of those are who move; the same as those of vehicles. */
const FAINT = 62

/** For each row of a picture, from the top: from where to where something is, in units. */
function runsOf(c: Canvas): [from: number, to: number][][] {
  const { width, height } = c,
    fine = width / c.w,
    { data } = c.getContext('2d')!.getImageData(0, 0, width, height),
    rows: [number, number][][] = []
  for (let y = 0; y < Math.floor(c.h); y++) {
    const line = Math.min(height - 1, Math.floor((y + 0.5) * fine)) * width,
      row: [number, number][] = []
    let from = -1
    for (let x = 0; x <= width; x++) {
      // Shadows in the picture itself throw none.
      const solid = x < width && data[(line + x) * 4 + 3] > 140
      if (solid && from < 0) from = x
      else if (!solid && from >= 0) {
        row.push([from / fine, x / fine])
        from = -1
      }
    }
    rows.push(row)
  }
  return rows
}

/** The shadow of a picture whose foot is at (`foot`, its lower edge), `deep` units deep. */
function stamp(
  c: Canvas,
  foot: number,
  deep: number,
  manner: Manner,
  cast: Cast,
): Stamp {
  const rows = runsOf(c),
    far = Math.hypot(cast.x, cast.y),
    most = far ? LONGEST / far : Infinity,
    // For each row of ground the strips that are in the shade.
    strips = new Map<number, [number, number][]>(),
    lay = (y: number, a: number, b: number) => {
      const row = Math.round(y),
        from = Math.round(a),
        to = Math.max(from + 1, Math.round(b)),
        list = strips.get(row)
      if (list) list.push([from, to])
      else strips.set(row, [[from, to]])
    }
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y],
      // What stands on deep ground is seen from above, too.
      up = Math.max(0, rows.length - 1 - y - deep)
    if (!row.length || up > most) continue
    const dx = cast.x * up - foot,
      dy = cast.y * up - deep / 2
    if (manner === 'round') {
      // Every second one is enough, they overlap.
      if (y % 2) continue
      const a = row[0][0],
        b = row[row.length - 1][1],
        half = (b - a) / 2,
        flat = half * 0.6
      for (let v = Math.ceil(-flat); v <= flat; v++) {
        const wide = half * Math.sqrt(1 - (v / (flat || 1)) ** 2)
        lay(dy + v, (a + b) / 2 - wide + dx, (a + b) / 2 + wide + dx)
      }
    } else if (manner === 'bare')
      for (const [a, b] of row) {
        // Branches reach to the front and the back as far as to the sides.
        const aside = ((a + b) / 2 - foot) * 0.55,
          v = dy + aside * (hash(y >> 2, a, 7) < 0.5 ? 1 : -1)
        lay(v, a + dx, b + dx)
      }
    else {
      const thick = Math.max(2, deep * 0.8)
      for (const [a, b] of row)
        for (let v = 0; v < thick; v++) lay(dy + v - thick / 2, a + dx, b + dx)
    }
  }
  const out: number[] = []
  for (const [row, list] of strips) {
    list.sort((one, other) => one[0] - other[0])
    let [from, to] = list[0]
    for (const [a, b] of list)
      if (a <= to) to = Math.max(to, b)
      else {
        out.push(row, from, to)
        from = a
        to = b
      }
    out.push(row, from, to)
  }
  return Int16Array.from(out)
}

let stamps = new WeakMap<Canvas, Stamp>(),
  stamped = ''

/** A square of ground on which shadows fall. Where several meet, it gets no darker. */
export class Shade {
  private readonly ox: number
  private readonly oy: number
  private readonly n: number
  /** So many pixels a unit has. */
  private readonly fine: number
  private readonly dark: Uint8Array

  constructor(ox: number, oy: number, span: number, n: number) {
    this.ox = ox
    this.oy = oy
    this.n = n
    this.fine = n / span
    this.dark = new Uint8Array(n * n)
  }

  /** From `a` to `b` in the row of pixels `y`, all as they are counted here. */
  private row(y: number, a: number, b: number) {
    if (y < 0 || y >= this.n) return
    const from = Math.max(0, Math.round(a)),
      to = Math.min(this.n, Math.round(b))
    if (to > from) this.dark.fill(1, y * this.n + from, y * this.n + to)
  }

  /** The shadow of a thing with this picture, whose foot is at (x, y) and in it at `foot`. */
  thing(
    c: Canvas,
    x: number,
    y: number,
    foot: number,
    deep: number,
    manner: Manner,
    cast: Cast,
  ) {
    if (stamped !== cast.key) {
      stamps = new WeakMap()
      stamped = cast.key
    }
    let s = stamps.get(c)
    if (!s) stamps.set(c, (s = stamp(c, foot, deep, manner, cast)))
    const { fine } = this,
      a = (x - this.ox) * fine,
      b = Math.floor((y - this.oy) * fine)
    for (let i = 0; i < s.length; i += 3)
      this.row(
        b + Math.floor(s[i] * fine),
        a + s[i + 1] * fine,
        a + s[i + 2] * fine,
      )
  }

  /** An ellipse. */
  disc(x: number, y: number, rx: number, ry: number) {
    const { fine } = this,
      a = (x - this.ox) * fine,
      b = (y - this.oy) * fine,
      high = ry * fine
    for (let j = Math.ceil(b - high); j <= b + high; j++) {
      const wide = rx * fine * Math.sqrt(Math.max(0, 1 - ((j - b) / high) ** 2))
      this.row(j, a - wide, a + wide)
    }
  }

  /** Everything between these points, without any dent. */
  hull(points: [x: number, y: number][]) {
    const { ox, oy, fine, n } = this,
      at = points.map(([x, y]) => [(x - ox) * fine, (y - oy) * fine])
    let top = Infinity,
      low = -Infinity,
      left = Infinity,
      right = -Infinity
    for (const [x, y] of at) {
      top = Math.min(top, y)
      low = Math.max(low, y)
      left = Math.min(left, x)
      right = Math.max(right, x)
    }
    if (right < 0 || left > n) return
    const first = Math.max(0, Math.floor(top)),
      last = Math.min(n - 1, Math.floor(low))
    for (let j = first; j <= last; j++) {
      const y = Math.max(top, Math.min(low, j + 0.5))
      let a = Infinity,
        b = -Infinity
      // A line between any two of them is inside, so the widest ones are the edge.
      for (let i = 0; i < at.length; i++)
        for (let k = 0; k < i; k++) {
          const [x0, y0] = at[i],
            [x1, y1] = at[k]
          if ((y0 < y && y1 < y) || (y0 > y && y1 > y)) continue
          const x = y0 === y1 ? x0 : x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)
          a = Math.min(a, x, y0 === y1 ? x1 : x)
          b = Math.max(b, x, y0 === y1 ? x1 : x)
        }
      this.row(j, a, Math.max(b, a + 1))
    }
  }

  /** What is `high` and stands on the line from a to b. */
  upright(
    [ax, ay]: readonly [number, number],
    [bx, by]: readonly [number, number],
    high: number,
    cast: Cast,
    thick = 2,
  ) {
    const x = cast.x * high,
      y = cast.y * high,
      t = thick / 2
    this.hull([
      [ax, ay - t],
      [ax, ay + t],
      [bx, by - t],
      [bx, by + t],
      [ax + x, ay + y - t],
      [ax + x, ay + y + t],
      [bx + x, by + y - t],
      [bx + x, by + y + t],
    ])
  }

  /** The picture of it, which the game shows half transparent. */
  picture(span: number, alpha = 255): Canvas {
    const { n, dark } = this,
      [c, g] = raw(n, n),
      id = g.createImageData(n, n),
      colour = [...COLOUR, alpha]
    for (let i = 0; i < dark.length; i++)
      if (dark[i]) id.data.set(colour, i * 4)
    g.putImageData(id, 0, 0)
    c.w = c.h = span
    return c
  }
}

const people = new Map<string, Canvas>()
let peopled = ''

/**
 * The shadow of somebody who is `wide` and `high`, in units, with the foot in the
 * middle of the picture. Everybody of about this size shares it.
 */
export function shadeOf(wide: number, high: number, cast: Cast): Canvas {
  if (peopled !== cast.key) {
    people.clear()
    peopled = cast.key
  }
  const w = Math.max(2, Math.round(wide / 3) * 3),
    h = Math.max(3, Math.round(high / 4) * 4),
    key = `${w},${h}`
  let c = people.get(key)
  if (c) return c
  const size = 2 * Math.ceil(h * Math.hypot(cast.x, cast.y) + w / 2 + 3),
    // In the fine pixels of whoever throws it.
    shade = new Shade(-size / 2, -size / 2, size, size * PX)
  for (let up = 0; up <= h; up++) {
    // Narrower at the legs and at the head of whoever walks upright.
    const r =
      (w / 2) * (h > w ? (up < h * 0.4 ? 0.7 : up > h * 0.68 ? 0.8 : 1) : 1)
    shade.disc(
      cast.x * up,
      cast.y * up,
      r,
      Math.max(1.2, Math.min(r * 0.55, 4)),
    )
  }
  c = shade.picture(size, FAINT)
  people.set(key, c)
  return c
}

/**
 * Gives the people and things among these pictures a shadow by their size; what floats
 * above the map, such as words, gets none.
 */
export const upright = (item: Item): Item => {
  const { w, h } = item.c
  if (item.base <= 0 || item.base > 1e5 || h < 20 || w > 120) return item
  return {
    ...item,
    casts:
      h > w
        ? { wide: Math.min(11, w * 0.6), high: h * 0.9, up: 0 }
        : { wide: w * 0.75, high: h * 0.7, up: 0 },
  }
}
