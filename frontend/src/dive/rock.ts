import { type Canvas, hash, noise, raw, type Rgb } from '../map/art'
import { blend, parts, stepped } from './pixels'
import {
  DEEP,
  landAt,
  type Part,
  partOf,
  plain,
  room,
  type RoomName,
  ROOMS,
  SECRETS,
  SURFACE,
  WIDE,
} from './world'

/** The rock is painted in squares of this size, and only where somebody looks. */
const SIZE = 128
/** So many squares are kept. */
const KEPT = 200
/** Deeper in the rock than this, all is the same dark. */
const DARK = 46
const NIGHT = '#1a141f'

/** The stone of each cave has a tint of its own. */
const TINTS: Partial<Record<RoomName, string>> = {
  crystals: '#5668a8',
  mammoth: '#b09058',
  ammonite: '#c0a068',
  jellies: '#6c58a4',
  spring: '#b4563c',
  catfish: '#56704c',
  village: '#5c8c74',
  garden: '#34908a',
  dripstones: '#c8a478',
  robbers: '#84543c',
  vault: '#b08c34',
}

/** The tint at a place: that of the cave it belongs to. */
function tintAt(x: number, y: number) {
  let best = 1.6,
    tint: string | undefined
  for (const o of ROOMS) {
    const far = Math.hypot((x - o.x) / o.rx, (y - o.y) / o.ry)
    if (far < best) {
      best = far
      tint = TINTS[o.name]
    }
  }
  return tint
}

/** One pixel of the rock: the nearest of scattered stones, lit from the upper left. */
function stoneAt(x: number, y: number, tints: Map<number, string | undefined>) {
  const k = 15,
    r = 11,
    v = Math.floor(y / r)
  let a = 1e9,
    b = 1e9,
    ox = 0,
    oy = 0,
    n0 = 0,
    m0 = 0
  for (let m = v - 1; m <= v + 1; m++) {
    const u = Math.floor((x + (m & 1) * 7) / k)
    for (let n = u - 1; n <= u + 1; n++) {
      const px = (n + 0.2 + hash(n, m, 1) * 0.6) * k - (m & 1) * 7,
        py = (m + 0.2 + hash(n, m, 2) * 0.6) * r,
        q = Math.hypot((x - px) * 0.8, y - py)
      if (q < a) {
        b = a
        a = q
        ox = x - px
        oy = y - py
        n0 = n
        m0 = m
      } else if (q < b) b = q
    }
  }
  if (b - a < 1.4) return parts('#3b3038')
  const id = hash(n0, m0, 3),
    key = n0 * 4096 + m0
  if (!tints.has(key)) tints.set(key, tintAt(n0 * k, m0 * r))
  const tint = tints.get(key)
  let c = blend(
    id < 0.5 ? '#8c7a68' : id < 0.8 ? '#7d7068' : '#9a8468',
    '#54484c',
    0.15 + id * 0.3,
  )
  if (tint) c = blend(c, tint, 0.3 + id * 0.2)
  if (ox + oy < -4) return blend(c, '#d8c4a0', 0.35)
  return ox + oy > 5 ? blend(c, '#3b3038', 0.35) : c
}

/** The land beside the lake: grass or snow on soil. */
function soilAt(x: number, y: number, under: number, winter: boolean): Rgb {
  const g = hash(x, y, 7),
    edge = 7 + hash(x, 5) * 3
  if (under < edge)
    return parts(
      winter
        ? under < 5
          ? '#f2f6fa'
          : '#c8d6e4'
        : under < 1
          ? '#a8dc64'
          : g < 0.3
            ? '#5f9c3a'
            : '#74b446',
    )
  return parts(g < 0.2 ? '#6a432a' : '#85583a')
}

/** Paints a square row by row, so that it can be done a little at a time. */
function* painting(x0: number, y0: number, part: Part, winter: boolean) {
  const [c, g] = raw(SIZE, SIZE),
    image = new ImageData(SIZE, SIZE),
    { data } = image,
    tints = new Map<number, string | undefined>(),
    night = parts(NIGHT)
  for (let j = 0; j < SIZE; j++) {
    const y = y0 + j
    for (let i = 0; i < SIZE; i++) {
      const x = x0 + i,
        land = y - landAt(x)
      if (land < 0) continue
      const free = room(x, y, part)
      if (free > 0) continue
      const deep = -free
      let ink: Rgb
      if (land < 24 + noise(x, y, 14, 9) * 12)
        ink = soilAt(x, y, y > SURFACE + 2 ? 20 : land, winter)
      else if (deep > DARK) ink = night
      else {
        ink = blend(
          stoneAt(x, y, tints),
          night,
          Math.max(0, stepped(Math.min(1, (deep - 12) / 34), 6, x, y)),
        )
        // Sand and moss lie only where nothing is above them.
        if (deep < 9 && y > SURFACE && room(x, y - 11, part) > 0) {
          const much = hash(x, y, 7)
          if (deep < 2 + noise(x, 2, 9, 4) * 6)
            ink = parts(
              deep < 1.4
                ? '#f2dca4'
                : much < 0.15
                  ? '#b8935c'
                  : much < 0.55
                    ? '#dcbc80'
                    : '#cfab6e',
            )
          else if (noise(x, y, 12, 5) > 0.45)
            ink = parts(much < 0.5 ? '#6f9a50' : '#577f42')
        }
      }
      const k = (j * SIZE + i) * 4
      data[k] = ink[0]
      data[k + 1] = ink[1]
      data[k + 2] = ink[2]
      data[k + 3] = 255
    }
    yield null
  }
  g.putImageData(image, 0, 0)
  return c
}

interface Square {
  /** The world as it is, and how it looks as long as nobody knows its secret. */
  open: Canvas | null
  shut: Canvas | null
  work: Generator<null, Canvas>[]
  /** The secret chamber that reaches into it, or -1. */
  secret: number
  used: number
}

export interface View {
  x: number
  y: number
  w: number
  h: number
}

/** All the rock, painted bit by bit before it comes into view. */
export class Rock {
  private readonly squares = new Map<number, Square>()
  private readonly winter: boolean
  private frame = 0

  constructor(winter: boolean) {
    this.winter = winter
  }

  private at(u: number, v: number): Square {
    const key = u * 64 + v
    let one = this.squares.get(key)
    if (!one) {
      const x = u * SIZE,
        y = v * SIZE,
        part = partOf(x - 12, y - 12, SIZE + 24, SIZE + 24),
        secret = part.secrets.length ? SECRETS.indexOf(part.secrets[0]) : -1,
        paint = (of: Part) => painting(x, y, of, this.winter)
      one = {
        open: null,
        shut: null,
        work: secret < 0 ? [paint(part)] : [paint(part), paint(plain(part))],
        secret,
        used: 0,
      }
      this.squares.set(key, one)
    }
    one.used = this.frame
    return one
  }

  /** Goes on with a square until it is done or `until` has come. */
  private work(one: Square, until: number) {
    while (one.work.length) {
      const step = one.work[0].next()
      if (step.done) {
        one.work.shift()
        if (one.open) one.shut = step.value
        else one.open = step.value
      } else if (performance.now() > until) return false
    }
    return true
  }

  /** What is in view is painted at once, and what lies around it within `budget` milliseconds. */
  prepare({ x, y, w, h }: View, budget: number) {
    this.frame++
    const u0 = Math.floor(x / SIZE),
      v0 = Math.floor(y / SIZE),
      u1 = Math.floor((x + w) / SIZE),
      v1 = Math.floor((y + h) / SIZE),
      until = performance.now() + budget,
      each = (by: number, run: (one: Square) => void) => {
        for (let v = Math.max(0, v0 - by); v <= v1 + by; v++)
          for (let u = Math.max(0, u0 - by); u <= u1 + by; u++)
            if (u * SIZE < WIDE && v * SIZE < DEEP) run(this.at(u, v))
      }
    each(0, (one) => this.work(one, Infinity))
    each(1, (one) => {
      if (performance.now() < until) this.work(one, until)
    })
    if (this.squares.size > KEPT)
      for (const [key, one] of this.squares)
        if (one.used < this.frame - 60) this.squares.delete(key)
  }

  /** `veil` says how much each secret chamber still looks like rock. */
  draw(
    g: CanvasRenderingContext2D,
    { x, y, w, h }: View,
    veil: (secret: number) => number,
  ) {
    for (let v = Math.floor(y / SIZE); v * SIZE < y + h; v++)
      for (let u = Math.floor(x / SIZE); u * SIZE < x + w; u++) {
        const left = u * SIZE - x,
          top = v * SIZE - y
        if (v < 0) continue
        const one = this.squares.get(u * 64 + v)
        if (u < 0 || !one?.open) {
          g.fillStyle = NIGHT
          g.fillRect(left, top, SIZE, SIZE)
          continue
        }
        g.drawImage(one.open, left, top)
        const shut = one.shut && one.secret >= 0 ? veil(one.secret) : 0
        if (shut <= 0) continue
        g.globalAlpha = shut
        g.drawImage(one.shut!, left, top)
        g.globalAlpha = 1
      }
  }
}
