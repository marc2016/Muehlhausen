import { type Canvas, hash, raw } from '../map/art'
import { type Item, M } from '../map/map'

/** Where the hatch is hidden, in metres: half below the last trees of the north-western woods. */
export const HATCH = { x: 470, y: 327 }

/** From so far away it can be opened, in units. */
const REACH = 22
/** It lies on the ground: everybody walks over it. */
const FLAT = -0.36

const LEAVES = ['#8a5a24', '#a8702c', '#6c7a2c', '#7c4a1e', '#4f6a28']

/** Seen from above: an iron lid with a wheel, in a frame of concrete. */
function lid(hidden: boolean, snowy: boolean): Canvas {
  const w = 72,
    h = 52,
    [c, g] = raw(w, h),
    dot = (x: number, y: number, colour: string, a = 2, b = 2) => {
      g.fillStyle = colour
      g.fillRect(x, y, a, b)
    }
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      const u = (x + 1 - w / 2) / (w / 2),
        v = (y + 1 - h / 2) / (h / 2),
        frame = Math.max(Math.abs(u), Math.abs(v)),
        r = Math.hypot(u * 1.25, v * 1.25),
        n = hash(x, y, 7)
      if (frame > 0.92 || (Math.abs(u) > 0.84 && Math.abs(v) > 0.8)) continue
      let colour = n < 0.2 ? '#8f8b80' : n < 0.9 ? '#a19d91' : '#b6b2a5'
      if (v > 0.8) colour = '#6c695f'
      if (r < 0.92) colour = '#33383a'
      if (r < 0.84)
        colour = n < 0.16 ? '#7d4f2c' : v + u < -0.3 ? '#6f7d78' : '#59665f'
      // The wheel that opens it, with its spokes and its shade
      const q = Math.hypot(u * 1.25, (v + 0.06) * 1.25)
      if (r < 0.52 && r > 0.34) colour = '#3f4945'
      if (
        (q < 0.5 && q > 0.34) ||
        (q < 0.4 && Math.min(Math.abs(u), Math.abs(v + 0.06)) < 0.05)
      )
        colour = v < -0.1 ? '#e06a4c' : '#b8402c'
      dot(x, y, colour)
    }
  if (hidden)
    for (let i = 0; i < 130; i++) {
      // Most leaves lie at the edge, so that the red of the wheel looks out.
      const turn = hash(i, 1) * Math.PI * 2,
        r = 0.55 + hash(i, 2) * 0.45,
        x = w / 2 + Math.cos(turn) * r * (w / 2 - 4),
        y = h / 2 + Math.sin(turn) * r * (h / 2 - 3),
        colour =
          snowy && hash(i, 4) < 0.75
            ? ['#f4f8fc', '#dfe8f2', '#c9d6e4'][i % 3]
            : LEAVES[Math.floor(hash(i, 3) * LEAVES.length)]
      dot(x & ~1, y & ~1, colour, hash(i, 5) < 0.5 ? 4 : 2, 2)
    }
  return Object.assign(c, { w: w / 2, h: h / 2 })
}

/** Two tyre tracks that come through the woods and end at the hatch, which is odd. */
function tracks(): Canvas {
  const w = 220,
    h = 150,
    [c, g] = raw(w, h)
  for (let i = 0; i < 100; i++) {
    const t = i / 100,
      x = t * (w - 34),
      y = 12 + t * t * (h - 50)
    g.globalAlpha = 0.5 * Math.min(1, t * 2.2)
    g.fillStyle = '#3c2c1c'
    for (const side of [0, 22])
      if (hash(i, side) < 0.86)
        g.fillRect((x + side * 0.45) & ~1, (y - side * 0.9 + 20) & ~1, 4, 2)
  }
  return Object.assign(c, { w: w / 2, h: h / 2 })
}

interface Spot {
  x: number
  y: number
}

/** A hatch in the ground that leads to the test ground, or back from it. */
export class Hatch {
  readonly at: Spot
  /** In the village leaves and snow lie on it. */
  private readonly hidden: boolean
  private readonly pictures = new Map<string, Canvas>()
  private readonly ids = { lid: {}, tracks: {} }

  constructor(at: Spot = { x: HATCH.x * M, y: HATCH.y * M }, hidden = true) {
    this.at = at
    this.hidden = hidden
  }

  near({ x, y }: Spot) {
    return Math.hypot(x - this.at.x, y - this.at.y) < REACH
  }

  items(
    view: { x: number; y: number; w: number; h: number },
    snowy = false,
  ): Item[] {
    const { x, y } = this.at
    if (
      x + 130 < view.x ||
      x - 130 > view.x + view.w ||
      y + 90 < view.y ||
      y - 90 > view.y + view.h
    )
      return []
    const top = this.once(`lid${snowy}`, () => lid(this.hidden, snowy)),
      all: Item[] = [
        {
          id: this.ids.lid,
          c: top,
          x: x - top.w / 2,
          y: y - top.h / 2,
          base: FLAT,
        },
      ]
    if (this.hidden && !snowy) {
      const c = this.once('tracks', tracks)
      all.push({
        id: this.ids.tracks,
        c,
        x: x - c.w,
        y: y - c.h + 6,
        base: FLAT - 0.01,
      })
    }
    return all
  }

  private once(name: string, make: () => Canvas) {
    let c = this.pictures.get(name)
    if (!c) this.pictures.set(name, (c = make()))
    return c
  }
}
