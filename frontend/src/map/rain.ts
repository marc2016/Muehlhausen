import { type Canvas, disc, mk, R } from './art'
import type { Area } from './fireworks'
import { type GameMap, type Item, M } from './map'
import { type Brush, chance } from './snow'

const NEAR = 0xe1eeff
const FAR = 0xb0c8eb
/** The picture of a layer of rain has so many pixels each way and repeats. */
export const TILE = 256
/** So many pixels of it have one drop in the hardest rain. */
const ROOM = 360
/** The art has so many pixels per unit; a drop is one of them wide. */
const FINE = 2

const wrap = (n: number) => n - Math.floor(n)

/** The rain is drawn in so few strengths and winds that a new picture is rare. */
export const steady = (strength: number, wind: number) => ({
  strength: Math.ceil(strength * 8) / 8,
  wind: Math.round(wind * 20) / 20,
})

/**
 * The drops of one layer as a picture that repeats in both directions, four
 * numbers for each pixel. The near ones are longer and brighter. In weaker rain
 * the same drops are there, only fewer of them.
 */
export function shower(
  strength: number,
  wind: number,
  near: boolean,
): Uint8ClampedArray<ArrayBuffer> {
  const data = new Uint8ClampedArray(TILE * TILE * 4),
    most = (TILE * TILE) / ROOM / 2,
    [r, g, b] = [16, 8, 0].map((shift) => ((near ? NEAR : FAR) >> shift) & 255)
  for (let i = 0; i < most * strength; i++) {
    const seed = i * 2 + (near ? 1 : 0),
      depth = (near ? 0.5 : 0) + 0.5 * chance(seed, 71),
      long = (3 + 12 * strength) * (0.6 + 0.6 * depth) * FINE,
      steps = Math.max(2, Math.ceil(long * wind)),
      x = chance(seed, 72) * TILE,
      y = chance(seed, 73) * TILE,
      alpha = Math.min(1, most * strength - i) * (0.45 + 0.45 * depth)
    // Slanted lines are stairs of pixels; the lower end is brighter.
    for (let k = 0; k < steps; k++) {
      const u = Math.floor(wrap((x - (k * long * wind) / steps) / TILE) * TILE),
        top = Math.round(y + (k * long) / steps),
        bottom = Math.max(top + 1, Math.round(y + ((k + 1) * long) / steps)),
        a = 255 * alpha * (0.5 + (0.5 * (k + 1)) / steps)
      for (let v = top; v < bottom; v++) {
        const o = ((v % TILE) * TILE + u) * 4
        if (data[o + 3] >= a) continue
        data.set([r, g, b, a], o)
      }
    }
  }
  return data
}

/** How fast the far and the near drops fall, in units per second. */
const FALL = [282, 348]

/**
 * Where the two layers of rain are. They stay in the village when the view
 * moves. The places are in pixels of their pictures, from 0 to `TILE`.
 */
export class Rain {
  readonly layers = FALL.map((speed) => ({ speed, x: 0, y: 0 }))
  private last = { x: 0, y: 0 }

  /**
   * `grain` is how many units one pixel of the rain covers, times `FINE`;
   * `wind` is how far a drop is carried for each unit that it falls.
   */
  update(seconds: number, view: Area, grain: number, wind: number) {
    const dx = ((view.x - this.last.x) * FINE) / grain,
      dy = ((view.y - this.last.y) * FINE) / grain
    this.last = { x: view.x, y: view.y }
    for (const layer of this.layers) {
      const fall = layer.speed * seconds * FINE
      layer.x = wrap((layer.x + dx + fall * wind) / TILE) * TILE
      layer.y = wrap((layer.y + dy - fall) / TILE) * TILE
    }
  }
}

interface Splash {
  x: number
  y: number
  age: number
}
interface Spray extends Splash {
  dx: number
  /** Upwards, and how far up it is. */
  dy: number
  up: number
}
const SPLASHES = 90
const LIFE = 0.32
const GRAVITY = 190

/** Where drops hit the ground, and what sprays from a puddle. */
export class Splashes {
  private readonly random: () => number
  private readonly hits: Splash[] = []
  private spray: Spray[] = []

  constructor(random: () => number = Math.random) {
    this.random = random
    for (let i = 0; i < SPLASHES; i++)
      this.hits.push({ x: 0, y: -1e9, age: random() * LIFE })
  }

  /** Somebody steps or jumps into a puddle; `strength` from 0 to 1. */
  burst(x: number, y: number, strength: number) {
    const { random } = this
    for (let i = 0; i < 4 + 14 * strength; i++)
      this.spray.push({
        x: x + (random() - 0.5) * 8,
        y: y + (random() - 0.5) * 3,
        age: 0,
        dx: (random() - 0.5) * (30 + 60 * strength),
        dy: 20 + random() * (15 + 45 * strength),
        up: 0,
      })
  }

  update(seconds: number, view: Area) {
    for (const hit of this.hits) {
      hit.age += seconds
      if (hit.age < LIFE) continue
      hit.age %= LIFE
      hit.x = view.x + this.random() * view.w
      hit.y = view.y + this.random() * view.h
    }
    for (const s of this.spray) {
      s.x += s.dx * seconds
      s.up += s.dy * seconds
      s.dy -= GRAVITY * seconds
    }
    this.spray = this.spray.filter((s) => s.up >= 0)
  }

  /** On the ground, below everything that stands on it. */
  draw(strength: number, pixel: number, brush: Brush) {
    const count = SPLASHES * strength
    this.hits.forEach(({ x, y, age }, i) => {
      if (i >= count) return
      const part = age / LIFE,
        alpha = 0.75 * (1 - part)
      if (part < 0.3) {
        brush(x, y - 1.5, pixel, 1.5, NEAR, alpha)
        for (const dx of [-1.5, 1.5])
          brush(x + dx, y - 1, pixel, pixel, NEAR, alpha)
        return
      }
      const w = 1 + 2.5 * part,
        h = w * 0.45
      for (const side of [-1, 1]) {
        brush(x - w / 2, y + side * h, w, pixel, NEAR, alpha)
        brush(x + side * w, y - h / 2, pixel, h, NEAR, alpha)
      }
    })
  }

  drawSpray(pixel: number, brush: Brush) {
    for (const { x, y, up } of this.spray)
      brush(x, y - up, pixel * 2, pixel * 2, 0xdff1ff, 0.95)
  }
}

/** At most one puddle lies in a square with sides of so many units. */
const CELL = 5 * M
const SIZES = [6, 9, 12, 15]

export interface Puddle {
  x: number
  y: number
  /** Half its width. */
  r: number
  c: Canvas
}

function picture(r: number): Canvas {
  const [c, g] = mk(r * 3.2, r * 1.2),
    x = r * 1.6,
    y = r * 0.55
  for (const [colour, size, edge] of [
    ['#3d4a68', 1, 0.5],
    ['#5f80b0', 0.9, 0],
  ] as const)
    for (const [u, v, s] of [
      [0, 0, 1],
      [0.6, 0.12, 0.62],
      [-0.65, -0.1, 0.5],
    ])
      disc(
        g,
        x + u * r,
        y + v * r,
        r * s * size + edge,
        r * 0.36 * s * size + edge,
        colour,
      )
  R(g, x - r * 0.4, y - r * 0.12, r * 0.55, 0.5, '#a9c4e6')
  R(g, x + r * 0.35, y + r * 0.08, r * 0.4, 0.5, '#a9c4e6')
  return c
}

/** The places on streets and paths where water stays after the rain. */
export class Puddles {
  private readonly map: GameMap
  private readonly cells = new Map<string, Puddle | null>()
  private readonly pictures = new Map<number, Canvas>()

  constructor(map: GameMap) {
    this.map = map
  }

  private cell(u: number, v: number): Puddle | null {
    const key = `${u},${v}`
    let puddle = this.cells.get(key)
    if (puddle === undefined) this.cells.set(key, (puddle = this.find(u, v)))
    return puddle
  }

  private find(u: number, v: number): Puddle | null {
    const seed = u * 7919 + v,
      r = SIZES[Math.floor(chance(seed, 31) * SIZES.length)],
      x = Math.round((u + chance(seed, 32)) * CELL),
      y = Math.round((v + chance(seed, 33)) * CELL)
    if (chance(seed, 34) > 0.5) return null
    const firm = (x: number, y: number) =>
      this.map.paved(x, y) < -1 || this.map.dirt(x, y) < -1
    // Both ends lie on the street too, or it would flow over the kerb.
    for (const dx of [-1.2, 0, 1.2])
      for (const dy of [-0.4, 0.5])
        if (!firm(x + dx * r, y + dy * r)) return null
    let c = this.pictures.get(r)
    if (!c) this.pictures.set(r, (c = picture(r)))
    return { x, y, r, c }
  }

  private in(view: Area): Puddle[] {
    const all: Puddle[] = []
    for (
      let v = Math.floor(view.y / CELL) - 1;
      v * CELL < view.y + view.h + CELL;
      v++
    )
      for (
        let u = Math.floor(view.x / CELL) - 1;
        u * CELL < view.x + view.w + CELL;
        u++
      ) {
        const puddle = this.cell(u, v)
        if (puddle) all.push(puddle)
      }
    return all
  }

  /** The pictures; `base` is their depth. */
  view(view: Area, base: number): Item[] {
    return this.in(view).map((p) => ({
      id: p,
      c: p.c,
      x: p.x - p.c.w / 2,
      y: p.y - p.c.h / 2,
      base,
    }))
  }

  /** Does someone at this place stand in a puddle? */
  at(x: number, y: number): boolean {
    return this.in({ x, y, w: 0, h: 0 }).some(
      (p) =>
        ((x - p.x) / (p.r * 1.2)) ** 2 + ((y - p.y) / (p.r * 0.5)) ** 2 < 1,
    )
  }
}

/** Draws a stroke of lightning from the top of the view, always the same for a seed. */
export function drawStrike(
  view: Area,
  grain: number,
  u: number,
  seed: number,
  alpha: number,
  brush: Brush,
) {
  const end = view.y + view.h * (0.3 + 0.25 * chance(seed, 41)),
    lines: [number, number, number, number, number][] = []
  let x = view.x + u * view.w,
    y = view.y
  for (let i = 0; y < end; i++) {
    const a = x + (chance(seed, 50 + i) - 0.5) * 20 * grain,
      b = Math.min(end, y + (5 + 8 * chance(seed, 80 + i)) * grain)
    lines.push([x, y, a, b, 1])
    if (chance(seed, 110 + i) > 0.7) {
      const side = chance(seed, 140 + i) > 0.5 ? 1 : -1
      lines.push([a, b, a + side * 9 * grain, b + 6 * grain, 0.5])
      lines.push([
        a + side * 9 * grain,
        b + 6 * grain,
        a + side * 13 * grain,
        b + 14 * grain,
        0.5,
      ])
    }
    ;[x, y] = [a, b]
  }
  for (const [wide, colour, light] of [
    [5, 0x96aaff, 0.3],
    [2.5, 0xc8d2ff, 0.7],
    [1, 0xffffff, 1],
  ])
    for (const [x0, y0, x1, y1, share] of lines) {
      const size = Math.max(0.5, wide * share) * grain,
        steps = Math.ceil(
          Math.max(Math.abs(x1 - x0), y1 - y0) / Math.max(grain, size / 2),
        )
      for (let k = 0; k < steps; k++)
        brush(
          x0 + ((x1 - x0) * k) / steps - size / 2,
          y0 + ((y1 - y0) * k) / steps,
          size,
          size,
          colour,
          alpha * light,
        )
    }
}
