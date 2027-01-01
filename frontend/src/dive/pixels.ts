import { type Canvas, raw, type Rgb, rgb } from '../map/art'

/** A colour as it is written in the style sheet, or its three parts. */
export type Ink = string | Rgb

const known = new Map<string, Rgb>()
export function parts(ink: Ink): Rgb {
  if (typeof ink !== 'string') return ink
  let c = known.get(ink)
  if (!c) known.set(ink, (c = [...rgb(ink)].slice(0, 3)))
  return c
}

export function blend(a: Ink, b: Ink, t: number): Rgb {
  const p = parts(a),
    q = parts(b),
    k = Math.max(0, Math.min(1, t))
  return p.map((v, i) => v + (q[i] - v) * k)
}

/** The colour at a place between those of a list, each with where it stands. */
export function ramp(stops: readonly [number, string][], v: number): Rgb {
  for (let i = 1; i < stops.length; i++) {
    const [a, from] = stops[i - 1],
      [b, to] = stops[i]
    if (v <= b) return blend(from, to, (v - a) / (b - a))
  }
  return parts(stops.at(-1)![1])
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (v) => (v + 0.5) / 16,
)
/** So much later this pixel changes to the next step of a dithered gradient. */
export const dither = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)]
export const stepped = (v: number, steps: number, x: number, y: number) =>
  Math.floor(v * steps + dither(x, y)) / steps

/** A picture that is made pixel by pixel. */
export class Pixels {
  readonly w: number
  readonly h: number
  readonly data: Uint8ClampedArray<ArrayBuffer>

  constructor(w: number, h: number) {
    this.w = w
    this.h = h
    this.data = new Uint8ClampedArray(w * h * 4)
  }

  static of(c: Canvas) {
    const p = new Pixels(c.width, c.height)
    p.data.set(c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data)
    return p
  }

  set(x: number, y: number, ink: Ink) {
    const u = Math.round(x),
      v = Math.round(y)
    if (u < 0 || v < 0 || u >= this.w || v >= this.h) return
    const i = (v * this.w + u) * 4,
      c = parts(ink)
    this.data[i] = c[0]
    this.data[i + 1] = c[1]
    this.data[i + 2] = c[2]
    this.data[i + 3] = 255
  }

  has(x: number, y: number) {
    return (
      x >= 0 &&
      y >= 0 &&
      x < this.w &&
      y < this.h &&
      this.data[(y * this.w + x) * 4 + 3] > 0
    )
  }

  rect(x: number, y: number, w: number, h: number, ink: Ink) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) this.set(x + i, y + j, ink)
  }

  line(x0: number, y0: number, x1: number, y1: number, ink: Ink, thick = 1) {
    const n = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))),
    )
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n),
        y = Math.round(y0 + ((y1 - y0) * i) / n)
      this.rect(x, y, thick, thick, ink)
    }
  }

  /** An ellipse; `ink` may depend on how far from the middle a pixel is. */
  disc(
    x: number,
    y: number,
    r: number,
    ink: Ink | ((dx: number, dy: number) => Ink | undefined),
    ry = r,
  ) {
    for (let j = -Math.ceil(ry); j <= ry; j++)
      for (let i = -Math.ceil(r); i <= r; i++) {
        if ((i / r) ** 2 + (j / ry) ** 2 > 1) continue
        const c = typeof ink === 'function' ? ink(i, j) : ink
        if (c) this.set(x + i, y + j, c)
      }
  }

  outline(ink: Ink = '#2b1a24') {
    const edge: [number, number][] = []
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (
          !this.has(x, y) &&
          (this.has(x - 1, y) ||
            this.has(x + 1, y) ||
            this.has(x, y - 1) ||
            this.has(x, y + 1))
        )
          edge.push([x, y])
    for (const [x, y] of edge) this.set(x, y, ink)
    return this
  }

  canvas(): Canvas {
    const [c, g] = raw(this.w, this.h)
    g.putImageData(new ImageData(this.data, this.w, this.h), 0, 0)
    return c
  }
}
