import type { GameObjects, Scene } from 'phaser'
import { type Canvas, hash, raw, rgb } from './art'
import { ASPHALT, M } from './map'
import { reduce } from './reduce'
import type { TextureStore } from './textures'
import type { Tunnel } from './tunnel'
import { PX } from './zoom'

// What whoever drives through the tunnel sees: its street, its walls and the lamps, as if
// the square above it were lifted off. The rest of the town goes dark meanwhile.

/** Above the night and the weather, and below what people say. */
export const DOWN = 3e6
/** A picture shows so much of the tunnel from left to right, in units. */
const WIDE = 192
/** The northern wall is seen from the front; the southern one only from above. */
const HIGH = 20
const EDGE = 5
/** From lamp to lamp, and how far each of them shines along the wall, in units. */
const LAMPS = 9 * M
const SHINE = 30
/** So much of the daylight the town keeps, and how long the change takes in seconds. */
const DIM = 0.6
const FADE = 0.35
/** From so far the pictures are painted, one in each frame. */
const AHEAD = 110 * M

const STREET = ASPHALT.map((c) => rgb(c)),
  LINE = rgb('#dcdcd6'),
  TILES = ['#c9c4b4', '#bdb8a8', '#a8a394'].map((c) => rgb(c)),
  BAND = rgb('#3c6e8f'),
  KERB = rgb('#8b877f'),
  TOP = rgb('#5d5a58'),
  LAMP = rgb('#fff3c4')

export interface Stretch {
  c: Canvas
  x: number
  y: number
}

/** The part of a tunnel between `left` and `left + WIDE`, or null if it is not there. */
export function stretch(t: Tunnel, left: number): Stretch | null {
  const { half, long, box } = t,
    column = Array.from({ length: 9 }, (_, i) => left + (i * WIDE) / 8)
  let top = Infinity,
    bottom = -Infinity
  for (const x of column)
    for (let y = box.top; y < box.bottom; y += 4) {
      const at = t.at(x, y)
      if (!at || at.along < -4 || at.along > long + 4) continue
      if (Math.abs(at.off) > half) continue
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  if (top > bottom) return null
  top = Math.floor(top) - HIGH - 12
  bottom = Math.ceil(bottom) + EDGE + 12
  const width = WIDE * 2,
    height = (bottom - top) * 2,
    [c, g] = raw(width, height),
    image = g.createImageData(width, height),
    { data } = image
  c.w = WIDE
  c.h = bottom - top
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const x = left + i / 2,
        y = top + j / 2,
        at = t.at(x, y)
      if (!at) continue
      const { along } = at,
        // It leads from east to west or back, so north is on one side all the way.
        north = at.off * (t.westward ? 1 : -1)
      if (along < 0 || along > long) continue
      const colour = shade(x, y, along, north, half)
      if (!colour) continue
      const lit = Math.abs(((along + LAMPS / 2) % LAMPS) - LAMPS / 2),
        // Daylight falls a little way into both ends.
        day = Math.max(0, 1 - Math.min(along, long - along) / 90),
        down = Math.max(0, half - north) / (2 * half),
        glow = Math.max(0, 1 - Math.hypot(lit / SHINE, down * 1.3)),
        light = Math.min(1.08, 0.62 + 0.36 * glow + 0.3 * day),
        o = (j * width + i) * 4
      data[o] = colour[0] * light * (1 + 0.05 * glow)
      data[o + 1] = colour[1] * light
      data[o + 2] = colour[2] * light * (1 - 0.08 * glow)
      data[o + 3] = 255
    }
  g.putImageData(image, 0, 0)
  return { c, x: left, y: top }
}

function shade(
  x: number,
  y: number,
  along: number,
  north: number,
  half: number,
) {
  const grain = hash(x * 2 + 1e5, y * 2, 4)
  if (north > half) {
    const up = north - half
    if (up > HIGH + 3) return null
    if (up > HIGH) return TOP
    const lit = Math.abs(((along + LAMPS / 2) % LAMPS) - LAMPS / 2)
    if (lit < 7 && up > 14 && up < 16.5) return LAMP
    if (up < 1) return KERB
    if (up > 9 && up < 11) return BAND
    // Large plates with joints between them
    return along % 24 < 0.5 || up % 9 < 0.5
      ? TILES[2]
      : TILES[grain < 0.1 ? 1 : 0]
  }
  if (north < -half) return north > -half - EDGE ? TOP : null
  const side = half - Math.abs(north)
  if (side < 1.5) return KERB
  if (side > 4 && side < 5.5 && grain > 0.04) return LINE
  if (Math.abs(north) < 1 && along % 72 < 40 && grain > 0.06) return LINE
  return STREET[grain < 0.05 ? 4 : grain < 0.12 ? 1 : grain > 0.95 ? 3 : 0]
}

interface Shown extends Stretch {
  image: GameObjects.Image
  reduced: Canvas
}

/** Shows the tunnel to whoever is in it. */
export class TunnelView {
  private readonly painted = new Map<string, Stretch | null>()
  private readonly shown = new Map<string, Shown>()
  private readonly scene: Scene
  private readonly store: TextureStore
  private readonly tunnels: readonly Tunnel[]
  private dark?: GameObjects.Graphics
  private coarse = 1
  /** How much of it is to be seen, from 0 to 1. */
  private part = 0

  constructor(scene: Scene, store: TextureStore, tunnels: readonly Tunnel[]) {
    this.scene = scene
    this.store = store
    this.tunnels = tunnels
  }

  update(
    view: { x: number; y: number; w: number; h: number },
    at: { x: number; y: number },
    /** Is the player in the tunnel? */
    down: boolean,
    driving: boolean,
    coarse: number,
    seconds: number,
  ) {
    const goal = down ? 1 : 0,
      step = seconds / FADE
    this.part += Math.max(-step, Math.min(step, goal - this.part))
    if (driving) this.prepare(at)
    if (coarse !== this.coarse || !this.part) this.clear()
    this.coarse = coarse
    this.dark?.clear()
    if (!this.part) return
    this.dark ??= this.scene.add.graphics().setDepth(DOWN - 1)
    this.dark
      .fillStyle(0x0b0d18, DIM * this.part)
      .fillRect(
        (view.x - 50) * PX,
        (view.y - 50) * PX,
        (view.w + 100) * PX,
        (view.h + 100) * PX,
      )
    for (const [n, t] of this.tunnels.entries())
      for (const left of lefts(t)) {
        const name = `${n},${left}`,
          seen =
            left < view.x + view.w &&
            left + WIDE > view.x &&
            t.box.top - HIGH < view.y + view.h &&
            t.box.bottom > view.y
        let shown = this.shown.get(name)
        if (!seen) {
          if (shown) this.drop(name, shown)
          continue
        }
        if (!shown) {
          const piece = this.paint(name, t, left)
          if (!piece) continue
          const reduced = reduce(piece.c, coarse),
            image = this.scene.add
              .image(piece.x * PX, piece.y * PX, ...this.store.share(reduced))
              .setOrigin(0, 0)
              .setScale(coarse)
              .setDepth(DOWN)
          this.shown.set(name, (shown = { ...piece, image, reduced }))
        }
        shown.image.setAlpha(this.part)
      }
  }

  /** Paints one of the pictures when somebody comes near who may drive in. */
  private prepare({ x, y }: { x: number; y: number }) {
    for (const [n, t] of this.tunnels.entries()) {
      const { left, right, top, bottom } = t.box,
        far = Math.hypot(
          Math.max(left - x, x - right, 0),
          Math.max(top - y, y - bottom, 0),
        )
      if (far > AHEAD) continue
      for (const from of lefts(t)) {
        const name = `${n},${from}`
        if (this.painted.has(name)) continue
        this.paint(name, t, from)
        return
      }
    }
  }

  private paint(name: string, t: Tunnel, left: number) {
    let piece = this.painted.get(name)
    if (piece === undefined) this.painted.set(name, (piece = stretch(t, left)))
    return piece
  }

  private drop(name: string, { image, reduced }: Shown) {
    image.destroy()
    this.store.release(reduced)
    this.shown.delete(name)
  }

  private clear() {
    for (const [name, shown] of this.shown) this.drop(name, shown)
  }
}

/** Where the pictures of a tunnel begin. */
export function lefts({ box }: Tunnel): number[] {
  const out = []
  for (
    let left = Math.floor(box.left / WIDE) * WIDE;
    left < box.right;
    left += WIDE
  )
    out.push(left)
  return out
}
