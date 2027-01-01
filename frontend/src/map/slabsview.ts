import type { GameObjects, Scene } from 'phaser'

import { type Canvas, hash, mix, noise, raw, type Rgb, rgb } from './art'
import type { View } from './life'
import { ASPHALT, CHUNK, type GameMap, slabAt, SLABS, TAR } from './map'
import type { Stroke } from './slabs'
import type { TextureStore } from './textures'
import { PX } from './zoom'

/** From further away this is too fine to see. */
const FURTHEST = 4
/** Milliseconds until a square is looked at again. */
const WAIT = 120

const wet = (tones: readonly string[]) =>
    tones.map((tone) => rgb(mix(tone, '#5a6078', 0.3))),
  SLAB = wet(SLABS),
  STREET = wet(ASPHALT),
  TARRED = wet(TAR),
  /** The step of the snow in the shade, its lit edge, and what the shovel left. */
  SHADE = rgb('#8ba3c4'),
  RIM = rgb('#f8fbff'),
  LEFT = ['#cfdcec', '#b4c5da'].map(rgb),
  GRIT = ['#4a3f3a', '#c08a52', '#f4efe2'].map(rgb)

const NONE = 0
const PAVED = 1
const ROAD = 2
const PATH = 3

type Land = Pick<GameMap, 'edge' | 'walk'> &
  Partial<Pick<GameMap, 'tarred' | 'planted'>>
type Pixels = Pick<ImageData, 'data' | 'width' | 'height'>

/** What can be cleared on a square whose corner is (x0, y0): one number for each unit. */
export function groundOf(map: Land, x0: number, y0: number): Uint8Array {
  const kinds = new Uint8Array(CHUNK * CHUNK)
  for (let j = 0; j < CHUNK; j++)
    for (let i = 0; i < CHUNK; i++) {
      const x = x0 + i + 0.5,
        y = y0 + j + 0.5,
        road = map.edge(1, x, y)
      if (road < -0.5) kinds[j * CHUNK + i] = ROAD
      else if (map.walk(x, y) < -0.8 && road > 2.2 && !map.planted?.(x, y))
        kinds[j * CHUNK + i] = map.tarred?.(x, y) ? PATH : PAVED
    }
  return kinds
}

/** Draws all strokes on a square into a picture whose pixels stand for `coarse` each way. */
export function paintSlabs(
  { data, width, height }: Pixels,
  kinds: Uint8Array,
  x0: number,
  y0: number,
  strokes: readonly Stroke[],
  coarse: number,
) {
  const free = new Uint8Array(width * height),
    grit = new Float32Array(width * height),
    unit = coarse / PX
  for (const { x, y, w, h, cover, grit: strewn } of strokes) {
    const left = Math.max(0, Math.floor((x - w * 1.3 - x0) / unit)),
      top = Math.max(0, Math.floor((y - h * 1.3 - y0) / unit)),
      right = Math.min(width, Math.ceil((x + w * 1.3 - x0) / unit)),
      bottom = Math.min(height, Math.ceil((y + h * 1.3 - y0) / unit))
    for (let j = top; j < bottom; j++)
      for (let i = left; i < right; i++) {
        const u = i * unit,
          v = j * unit
        if (!kinds[(v | 0) * CHUNK + (u | 0)]) continue
        const X = x0 * PX + i * coarse,
          Y = y0 * PX + j * coarse,
          far = ((u + x0 - x) / w) ** 4 + ((v + y0 - y) / h) ** 4,
          at = j * width + i
        if (strewn) {
          if (far < 1.6)
            grit[at] = Math.max(grit[at], (1.6 - far) * (1 - cover))
          continue
        }
        if (far + (noise(X, Y, 6, 3) - 0.5) * 0.9 > 1) continue
        // The snow comes back in patches.
        if (
          cover &&
          cover > 0.1 + noise(X, Y, 9, 7) * 0.7 + hash(X, Y, 8) * 0.15
        )
          continue
        free[at] = 1
      }
  }
  const step = Math.max(1, Math.round(2 / coarse))
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const at = j * width + i,
        kind = kinds[((j * unit) | 0) * CHUNK + ((i * unit) | 0)]
      if (kind === NONE) continue
      const X = x0 * PX + i * coarse,
        Y = y0 * PX + j * coarse,
        h = hash(X, Y, 9)
      let tone: Rgb | null = null
      if (free[at]) {
        if (j >= step && !free[at - step * width]) tone = SHADE
        else if (noise(X, Y * 2, 7, 4) > 0.8) tone = LEFT[h < 0.5 ? 0 : 1]
        else if (kind === PAVED) tone = SLAB[slabAt(X, Y)]
        else if (kind === PATH) tone = TARRED[h < 0.07 ? 1 : h > 0.93 ? 2 : 0]
        else tone = STREET[h < 0.05 ? 4 : h < 0.12 ? 1 : h > 0.95 ? 3 : 0]
      } else if (j >= step && free[at - step * width]) tone = RIM
      const much = 0.24 * Math.min(1, grit[at])
      if (h < much) tone = GRIT[h < much / 3 ? 0 : h < much / 1.5 ? 1 : 2]
      if (!tone) continue
      const o = at * 4
      data[o] = tone[0]
      data[o + 1] = tone[1]
      data[o + 2] = tone[2]
      data[o + 3] = 255
    }
}

interface Shown {
  canvas: Canvas
  image: GameObjects.Image
  coarse: number
  /** What was to be seen when it was drawn. */
  told: string
}

/** Shows the slabs and the asphalt where somebody has cleared the snow. */
export class SlabsView {
  private readonly shown = new Map<string, Shown>()
  private readonly kinds = new Map<string, Uint8Array>()
  private readonly scene: Scene
  private readonly store: TextureStore
  private readonly map: GameMap
  private next = 0

  constructor(scene: Scene, store: TextureStore, map: GameMap) {
    this.scene = scene
    this.store = store
    this.map = map
  }

  /** Is it time to look at the strokes again? */
  due(now: number) {
    return now >= this.next
  }

  draw(
    strokes: readonly Stroke[],
    { x, y, w, h }: View,
    coarse: number,
    now: number,
  ) {
    this.next = now + WAIT
    const { shown } = this,
      squares = new Map<string, Stroke[]>()
    if (coarse <= FURTHEST)
      for (const s of strokes)
        for (
          let v = Math.floor((s.y - s.h * 1.3) / CHUNK);
          v * CHUNK < s.y + s.h * 1.3;
          v++
        )
          for (
            let u = Math.floor((s.x - s.w * 1.3) / CHUNK);
            u * CHUNK < s.x + s.w * 1.3;
            u++
          ) {
            if (
              u * CHUNK > x + w ||
              v * CHUNK > y + h ||
              (u + 1) * CHUNK < x ||
              (v + 1) * CHUNK < y
            )
              continue
            const key = `${u},${v}`,
              list = squares.get(key)
            if (list) list.push(s)
            else squares.set(key, [s])
          }
    for (const [key, old] of shown)
      if (!squares.has(key) || old.coarse !== coarse) {
        this.hide(old)
        shown.delete(key)
      }
    for (const [key, list] of squares) {
      const told = list
          .map((s) => `${s.x},${s.y},${s.grit},${Math.round(s.cover * 25)}`)
          .join(),
        old = shown.get(key)
      if (old?.told === told) continue
      this.paint(key, list, told, coarse, old)
      // The others follow in the next frames.
      this.next = 0
      break
    }
    if (this.kinds.size > 60)
      for (const key of this.kinds.keys())
        if (!squares.has(key)) this.kinds.delete(key)
  }

  clear() {
    for (const old of this.shown.values()) this.hide(old)
    this.shown.clear()
  }

  private paint(
    key: string,
    strokes: Stroke[],
    told: string,
    coarse: number,
    old?: Shown,
  ) {
    const [u, v] = key.split(',').map(Number),
      x0 = u * CHUNK,
      y0 = v * CHUNK,
      n = (CHUNK * PX) / coarse
    let kinds = this.kinds.get(key)
    if (!kinds) this.kinds.set(key, (kinds = groundOf(this.map, x0, y0)))
    const canvas = old?.canvas ?? raw(n, n)[0],
      g = canvas.getContext('2d')!,
      id = g.createImageData(n, n)
    paintSlabs(id, kinds, x0, y0, strokes, coarse)
    g.putImageData(id, 0, 0)
    if (old) {
      old.told = told
      old.image.texture.source[0].update()
      return
    }
    canvas.w = canvas.h = CHUNK
    const image = this.scene.add
      .image(x0 * PX, y0 * PX, this.store.take(canvas))
      .setOrigin(0)
      .setScale(coarse)
      // Above the prints in the snow
      .setDepth(-0.91)
    this.shown.set(key, { canvas, image, coarse, told })
  }

  private hide({ image, canvas }: Shown) {
    image.destroy()
    this.store.release(canvas)
  }
}
