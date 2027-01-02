import { type GameObjects, type Scene, Textures } from 'phaser'

import { ofYear, type SeasonName } from './art'
import { clearness } from './cast'
import { M } from './map'
import type { Steps } from './scout'
import { chance } from './snow'
import type { Weather } from './weather'
import { PX } from './zoom'

/** The pictures have so many pixels each way and repeat after so many units. */
export const TILE = 512
const PERIOD = 512 * M
/** So fast the wind takes them along, in units per second: to the east, a little north. */
const WIND = [3.5 * M, -1.1 * M] as const
/** Above houses and people, below what flies and the signs that hang over the map. */
const DEPTH = 9e4
const COLOUR = [26, 32, 64]
/** So many milliseconds of a frame may go into painting them. */
const PAINTING = 2

interface Kind {
  /** So many clouds lie side by side in the picture, about. */
  cells: number
  /** Which clouds of this kind they are. */
  seed: number
  /** So much of the ground is in the shade. */
  cover: number
  /** How dark it gets there. */
  dark: number
}
/** A few large ones while the sun shines, and many with patches of sun between them. */
export const KINDS = {
  few: { cells: 4, seed: 2, cover: 0.33, dark: 0.34 },
  many: { cells: 4, seed: 3, cover: 0.65, dark: 0.38 },
} satisfies Record<string, Kind>

/** How clear the shadows of both kinds of clouds are, from 0 to 1. */
export function cloudiness(
  season: SeasonName,
  { grey, rain }: Pick<Weather, 'grey' | 'rain'>,
  height: number,
) {
  if (ofYear(season) !== 'sommer') return { few: 0, many: 0 }
  const sun = clearness(height, 0),
    // Before rain they close up, until no sun gets through.
    closed = Math.max(0, Math.min(1, (grey - 0.35) / 0.3, 1)),
    many = Math.min(1, grey / 0.25) * (1 - closed) * (1 - Math.min(1, rain * 4))
  return { few: sun * Math.max(0, 1 - grey / 0.25), many: sun * many }
}

/** How dark each pixel is, from 0 to 255; the right edge fits to the left one. */
export function* paintClouds({ cells, seed, cover }: Kind): Steps<Uint8Array> {
  const field = new Float32Array(TILE * TILE)
  for (let octave = 0, part = 1; octave < 4; octave++, part *= 0.4) {
    const n = cells * 2 ** octave,
      at = (i: number, j: number) =>
        chance((j % n) * n + (i % n), 100 + octave + seed * 10)
    for (let y = 0; y < TILE; y++) {
      const v = (y * n) / TILE,
        j = Math.floor(v),
        b = (v - j) ** 2 * (3 - 2 * (v - j))
      for (let i = 0; i < n; i++) {
        const left = at(i, j) + (at(i, j + 1) - at(i, j)) * b,
          right = at(i + 1, j) + (at(i + 1, j + 1) - at(i + 1, j)) * b,
          wide = TILE / n
        for (let x = 0; x < wide; x++) {
          const u = x / wide
          field[y * TILE + i * wide + x] +=
            part * (left + (right - left) * u * u * (3 - 2 * u))
        }
      }
      if (y % 16 === 15) yield 1
    }
  }
  // So high lies the edge that the share of shade is right.
  const some = field.filter((_, i) => i % 61 === 0).sort(),
    edge = (share: number) => some[Math.floor((1 - share) * (some.length - 1))],
    from = edge(cover + 0.11),
    to = edge(cover - 0.11),
    dark = new Uint8Array(TILE * TILE)
  yield 1
  for (let i = 0; i < dark.length; i++) {
    const u = Math.max(0, Math.min(1, (field[i] - from) / (to - from)))
    dark[i] = Math.round(255 * u * u * (3 - 2 * u))
  }
  return dark
}

/** Where in the picture a place in the village is, in its pixels; `real` is in milliseconds. */
export const tileAt = (x: number, y: number, real: number) =>
  [x, y].map((at, i) => {
    const way = (((real / 1000) * WIND[i]) % PERIOD) + PERIOD
    return ((((at - way) % PERIOD) + PERIOD) % PERIOD) * (TILE / PERIOD)
  }) as [number, number]

/** One kind of them; its picture is only painted when it is needed for the first time. */
class Layer {
  private painting?: Steps<Uint8Array>
  private sheet?: GameObjects.TileSprite
  private readonly scene: Scene
  private readonly name: string
  private readonly kind: Kind

  constructor(scene: Scene, name: string, kind: Kind) {
    this.scene = scene
    this.name = `clouds-${name}`
    this.kind = kind
  }

  private paint() {
    const { textures, add } = this.scene
    if (!textures.exists(this.name)) {
      this.painting ??= paintClouds(this.kind)
      const until = performance.now() + PAINTING
      let step = this.painting.next()
      while (!step.done && performance.now() < until)
        step = this.painting.next()
      if (!step.done) return
      const texture = textures.createCanvas(this.name, TILE, TILE)!,
        id = new ImageData(TILE, TILE)
      step.value.forEach((a, i) => id.data.set([...COLOUR, a], i * 4))
      texture.getContext().putImageData(id, 0, 0)
      texture.refresh()
      texture.setFilter(Textures.FilterMode.LINEAR)
    }
    this.painting = undefined
    this.sheet = add
      .tileSprite(0, 0, TILE, TILE, this.name)
      .setOrigin(0)
      .setDepth(DEPTH)
      .setTileScale((PERIOD * PX) / TILE)
  }

  update(
    clear: number,
    view: { x: number; y: number; w: number; h: number },
    real: number,
  ) {
    if (clear > 0 && !this.sheet) this.paint()
    const seen = clear > 0.01
    this.sheet?.setVisible(seen)
    if (!seen || !this.sheet) return
    this.sheet
      .setPosition(view.x * PX, view.y * PX)
      .setSize(view.w * PX, view.h * PX)
      .setTilePosition(...tileAt(view.x, view.y, real))
      .setAlpha(clear * this.kind.dark)
  }
}

/** The shadows of clouds that drift over the village in summer. */
export class Clouds {
  private readonly few: Layer
  private readonly many: Layer

  constructor(scene: Scene) {
    this.few = new Layer(scene, 'few', KINDS.few)
    this.many = new Layer(scene, 'many', KINDS.many)
  }

  update(
    clear: ReturnType<typeof cloudiness>,
    view: { x: number; y: number; w: number; h: number },
    real: number,
  ) {
    this.few.update(clear.few, view, real)
    this.many.update(clear.many, view, real)
  }
}
