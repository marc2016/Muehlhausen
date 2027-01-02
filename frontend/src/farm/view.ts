import { faded } from '../map/cast'
import type { GameObjects, Scene } from 'phaser'

import type { Canvas, SeasonName } from '../map/art'
import { blend, reduce } from '../map/reduce'
import type { TextureStore } from '../map/textures'
import { PX } from '../map/zoom'
import {
  HEADINGS,
  type Model,
  paintFromAbove,
  type Picture,
} from '../vehicles/model'
import { type Bale, type Fields, TILE, type Tile } from './fields'
import { paintTile, spoil, tileCanvas } from './soil'

/** Milliseconds between two updates of the ground. */
const PAUSE = 50

const bale = (inside: 'straw' | 'grass'): Model => ({
  length: 16,
  width: 16,
  height: 16,
  at(x, y, z) {
    const r = Math.hypot(x, z - 6.6),
      b = Math.abs(y)
    if (r >= 6.6 || b >= 7) return undefined
    if (b > 6.4) return ((r * 1.2) | 0) % 2 ? 'husk' : inside
    return r > 5.8 && b % 3 < 0.6 ? 'husk' : inside
  },
})
const BALES = { straw: bale('straw'), grass: bale('grass') }

interface Shown {
  /** The full picture, and the one on the screen, which may be reduced. */
  canvas: Canvas
  small: Canvas
  coarse: number
  image: GameObjects.Image
}

/** Shows the traces on the fields and the bales. */
export class FieldsView {
  private readonly scene: Scene
  private readonly store: TextureStore
  private readonly fields: Fields
  private readonly tiles = new Map<Tile, Shown>()
  private readonly bales = new Map<
    Bale,
    { image: GameObjects.Image; canvas: Canvas }
  >()
  private readonly pictures = new Map<string, Picture>()
  private season?: SeasonName
  private last = -Infinity

  constructor(scene: Scene, store: TextureStore, fields: Fields) {
    this.scene = scene
    this.store = store
    this.fields = fields
  }

  draw(
    view: { x: number; y: number; w: number; h: number },
    coarse: number,
    season: SeasonName,
    time: number,
  ) {
    const seen = (x: number, y: number, size: number) =>
      x + size > view.x &&
      y + size > view.y &&
      x < view.x + view.w &&
      y < view.y + view.h
    if (season !== this.season) {
      this.season = season
      for (const tile of this.fields.tiles.values()) spoil(tile)
    }
    const due = time - this.last > PAUSE
    if (due) this.last = time
    for (const tile of this.fields.tiles.values()) {
      const shown = this.tiles.get(tile)
      if (!seen(tile.x, tile.y, TILE)) {
        if (shown) this.hide(tile, shown)
      } else if (shown?.coarse !== coarse || (tile.dirty && due))
        this.show(tile, shown, coarse)
    }
    this.drawBales(seen, coarse)
  }

  private show(tile: Tile, shown: Shown | undefined, coarse: number) {
    if (!shown) spoil(tile)
    const canvas = shown?.canvas ?? tileCanvas()
    paintTile(tile, canvas, this.season!)
    if (shown && shown.coarse === coarse) {
      if (coarse > 1) shrink(canvas, shown.small, coarse)
      shown.image.texture.source[0].update()
      return
    }
    if (shown) this.hide(tile, shown)
    const small = coarse > 1 ? shrink(canvas, undefined, coarse) : canvas,
      image = this.scene.add
        .image(tile.x * PX, tile.y * PX, this.store.take(small))
        .setOrigin(0)
        .setScale(coarse)
        .setDepth(-0.9)
    this.tiles.set(tile, { canvas, small, coarse, image })
  }

  private hide(tile: Tile, { image, small }: Shown) {
    image.destroy()
    this.store.release(small)
    this.tiles.delete(tile)
  }

  private drawBales(
    seen: (x: number, y: number, size: number) => boolean,
    coarse: number,
  ) {
    const gone = new Map(this.bales)
    for (const bale of this.fields.bales) {
      if (!seen(bale.x - 20, bale.y - 20, 40)) continue
      gone.delete(bale)
      const heading =
        ((Math.round((bale.angle / Math.PI / 2) * HEADINGS) % HEADINGS) +
          HEADINGS) %
        HEADINGS
      const name = `${bale.crop}${heading}`
      let picture = this.pictures.get(name)
      if (!picture || faded(picture))
        this.pictures.set(
          name,
          (picture = paintFromAbove(BALES[bale.crop], heading, {})),
        )
      const canvas = reduce(picture.canvas, coarse)
      let shown = this.bales.get(bale)
      if (shown?.canvas !== canvas) {
        const key = this.store.share(canvas)
        const image = shown
          ? shown.image.setTexture(...key)
          : this.scene.add.image(0, 0, ...key).setOrigin(0)
        if (shown) this.store.release(shown.canvas)
        this.bales.set(bale, (shown = { image, canvas }))
      }
      const snap = (units: number) => Math.floor((units * PX) / coarse) * coarse
      shown.image
        .setScale(coarse)
        .setPosition(snap(bale.x - picture.dx), snap(bale.y - picture.dy))
        .setDepth(bale.y)
    }
    for (const [bale, { image, canvas }] of gone) {
      image.destroy()
      this.store.release(canvas)
      this.bales.delete(bale)
    }
  }
}

/** Like `reduce`, but for a picture that goes on changing. */
function shrink(from: Canvas, to: Canvas | undefined, by: number): Canvas {
  const { width, height } = from
  const { data, w, h } = blend(
    from.getContext('2d')!.getImageData(0, 0, width, height).data,
    width,
    height,
    by,
  )
  if (!to) {
    to = tileCanvas()
    to.width = w
    to.height = h
  }
  to.getContext('2d')!.putImageData(new ImageData(data, w, h), 0, 0)
  return to
}
