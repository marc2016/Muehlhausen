import { type Canvas, mk, raw } from './art'
import { type Cast, DULL } from './cast'
import type { Item } from './map'
import { PX } from './zoom'

/** Strips of shade: row, from, to; in pixels from the foot of what throws them. */
type Stamp = Int16Array

/** How a thing stands there, which decides how its picture becomes a shadow. */
export type Manner =
  /**
   * From all sides it looks about as it does from the front, as a tree, a lamp or a
   * person. So its outline lies on the ground and turns with the sun.
   */
  | 'turning'
  /** It stands along the picture, as a bench or a shed: each part is moved by its height. */
  | 'still'

/** No shadow of a thing reaches further than this, in units. */
export const LONGEST = 130

const COLOUR = [26, 32, 64]
/** How dark the shadows of those are who move; the same as those of vehicles. */
const FAINT = 62

/** What is clearly higher than wide. */
export const mannerOf = ({ w, h }: Canvas): Manner =>
  h > w * 1.4 ? 'turning' : 'still'

/** Which pixels of a picture are solid; shadows in the picture itself throw none. */
function solidOf(c: Canvas, fine: number) {
  const { width, height } = c,
    w = Math.round(c.w * fine),
    h = Math.round(c.h * fine),
    { data } = c.getContext('2d')!.getImageData(0, 0, width, height),
    solid = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    const line = Math.floor(((y + 0.5) * height) / h) * width
    for (let x = 0; x < w; x++)
      if (data[(line + Math.floor(((x + 0.5) * width) / w)) * 4 + 3] > 140)
        solid[y * w + x] = 1
  }
  return { solid, w, h }
}

/**
 * The shadow of a picture whose foot is `foot` from its left edge and on its lower one.
 * The thing is `deep`, and the picture empty for `under` at its lower edge; all in
 * units, which have `fine` pixels each.
 */
function stamp(
  c: Canvas,
  foot: number,
  deep: number,
  manner: Manner,
  cast: Cast,
  fine: number,
  under = 0,
): Stamp {
  const { solid, w, h: all } = solidOf(c, fine),
    h = all - Math.round(under * fine),
    far = Math.hypot(cast.x, cast.y),
    most = (far ? LONGEST / far : Infinity) * fine,
    left = Math.round(foot * fine),
    out: number[] = []
  if (manner === 'turning') {
    // Without sun the outline lies flat right behind the foot.
    const dull = cast.key === DULL.key,
      [lx, ly] = dull ? [0.04, -0.2] : [cast.x, cast.y],
      [ax, ay] = dull ? [1, 0] : [-ly / far, lx / far],
      det = ax * ly - ay * lx,
      high = Math.min(h, most),
      corners = [-left, w - left].flatMap((d) =>
        [0, high].map((k) => [d * ax + k * lx, d * ay + k * ly]),
      ),
      xs = corners.map(([x]) => x),
      ys = corners.map(([, y]) => y),
      x0 = Math.floor(Math.min(...xs)),
      x1 = Math.ceil(Math.max(...xs))
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      let from = NaN
      for (let x = x0; x <= x1 + 1; x++) {
        // Which place of the picture throws its shadow here?
        const px = x + 0.5,
          py = y + 0.5,
          u = Math.floor((px * ly - py * lx) / det) + left,
          k = Math.floor((ax * py - ay * px) / det),
          dark =
            u >= 0 && u < w && k >= 0 && k < high && solid[(h - 1 - k) * w + u]
        if (dark && Number.isNaN(from)) from = x
        else if (!dark && !Number.isNaN(from)) {
          out.push(y, from, x)
          from = NaN
        }
      }
    }
    return Int16Array.from(out)
  }
  const depth = deep * fine,
    thick = Math.max(2 * fine, depth * 0.8),
    strips = new Map<number, [number, number][]>()
  for (let y = 0; y < h; y++) {
    // What stands on deep ground is seen from above, too.
    const up = Math.max(0, h - 1 - y - depth)
    if (up > most) continue
    const dx = Math.round(cast.x * up) - left,
      dy = cast.y * up - depth / 2 - thick / 2
    let from = -1
    for (let x = 0; x <= w; x++) {
      const on = x < w && solid[y * w + x]
      if (on && from < 0) from = x
      else if (!on && from >= 0) {
        for (let v = 0; v < thick; v++) {
          const row = Math.round(dy + v),
            list = strips.get(row)
          if (list) list.push([from + dx, x + dx])
          else strips.set(row, [[from + dx, x + dx]])
        }
        from = -1
      }
    }
  }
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
    if (!s) stamps.set(c, (s = stamp(c, foot, deep, manner, cast, 1)))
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
  picture(span: number): Canvas {
    const { n, dark } = this,
      [c, g] = raw(n, n),
      id = g.createImageData(n, n),
      colour = [...COLOUR, 255]
    for (let i = 0; i < dark.length; i++)
      if (dark[i]) id.data.set(colour, i * 4)
    g.putImageData(id, 0, 0)
    c.w = c.h = span
    return c
  }
}

interface Figure {
  c: Canvas
  /** Where the foot is in it, in units. */
  dx: number
  dy: number
  /** So much of the picture of who throws it is empty below the feet. */
  under: number
}
let figures = new WeakMap<Canvas, Figure>(),
  figured = ''

/**
 * People stand on narrow feet, also with a hammer or a torch in the outstretched hand,
 * which makes their picture wide. Animals seen from the side stand on a wide one.
 */
function stance(c: Canvas): { manner: Manner; under: number } {
  const { solid, w, h } = solidOf(c, 1)
  let top = h,
    low = 0
  for (let i = 0; i < solid.length; i++)
    if (solid[i]) {
      const y = Math.floor(i / w)
      top = Math.min(top, y)
      low = y
    }
  const high = low + 1 - top
  let left = w,
    right = 0
  for (let y = Math.max(0, Math.floor(low + 1 - high * 0.2)); y <= low; y++)
    for (let x = 0; x < w; x++)
      if (solid[y * w + x]) {
        left = Math.min(left, x)
        right = Math.max(right, x + 1)
      }
  return {
    manner: high > (right - left) * 1.4 ? 'turning' : 'still',
    under: Math.max(0, h - 1 - low),
  }
}

/** The shadow of somebody who moves, from their own picture; `foot` is above its lower edge. */
export function shadeOf(picture: Canvas, foot: number, cast: Cast): Figure {
  if (figured !== cast.key) {
    figures = new WeakMap()
    figured = cast.key
  }
  let f = figures.get(picture)
  if (f) return f
  const { manner, under } = stance(picture),
    s = stamp(
      picture,
      picture.w / 2,
      manner === 'still' ? picture.h * 0.25 : 0,
      manner,
      cast,
      PX,
      under,
    )
  let x0 = 0,
    y0 = 0,
    x1 = 1,
    y1 = 1
  for (let i = 0; i < s.length; i += 3) {
    y0 = Math.min(y0, s[i])
    y1 = Math.max(y1, s[i] + 1)
    x0 = Math.min(x0, s[i + 1])
    x1 = Math.max(x1, s[i + 2])
  }
  const [c, g] = mk((x1 - x0) / PX, (y1 - y0) / PX),
    id = g.createImageData(c.width, c.height)
  for (let i = 0; i < s.length; i += 3)
    for (let x = s[i + 1]; x < s[i + 2]; x++)
      id.data.set([...COLOUR, FAINT], ((s[i] - y0) * c.width + x - x0) * 4)
  g.putImageData(id, 0, 0)
  f = { c, dx: -x0 / PX, dy: foot - y0 / PX, under }
  figures.set(picture, f)
  return f
}

/**
 * Gives the people and things among these pictures a shadow of their own; what floats
 * above the map, such as words, gets none.
 */
export const upright = (item: Item): Item => {
  const { w, h } = item.c
  if (item.base <= 0 || item.base > 1e5 || h < 20 || w > 120) return item
  return { ...item, casts: 0 }
}
