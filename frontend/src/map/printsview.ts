import type { GameObjects, Scene } from 'phaser'

import { type Canvas, hash, raw, rgb } from './art'
import type { View } from './life'
import { CHUNK } from './map'
import { DEEP, Ground, type Prints, type Sheet, SIDE } from './prints'
import type { TextureStore } from './textures'
import { PX } from './zoom'

/** From further away prints are too fine to see. */
const FURTHEST = 4
/** Milliseconds between two pictures of a sheet: with new prints, and else. */
const QUICK = 50
const IDLE = 2000
/** Milliseconds of each picture for all sheets. */
const BUDGET = 2

/** The bottom of a print, its edge in the shade, and the lit edge below it. */
const SNOW = ['#93acd0', '#6f8cb8', '#ffffff'].map(rgb),
  /** On a street the asphalt nearly shows through. */
  STREET = ['#7f8da6', '#66748d', '#f2f6fb'].map(rgb)

/** Tells of a pixel of a sheet, in pixels of the art, whether its street is bare. */
export type Bare = (X: number, Y: number) => boolean

interface Shown {
  canvas: Canvas
  image: GameObjects.Image
  coarse: number
  drawn: number
}

/** Shows the prints in the snow. */
export class PrintsView {
  private readonly shown = new Map<Sheet, Shown>()
  private readonly scene: Scene
  private readonly store: TextureStore
  private readonly prints: Prints

  constructor(scene: Scene, store: TextureStore, prints: Prints) {
    this.scene = scene
    this.store = store
    this.prints = prints
  }

  /** `bareAt` is null as long as it is not known what the street looks like. */
  draw(
    view: View,
    coarse: number,
    now: number,
    bareAt: (x: number, y: number) => Bare | null,
  ) {
    const until = performance.now() + BUDGET,
      { prints, shown } = this,
      seen = new Set<Sheet>()
    if (coarse <= FURTHEST)
      for (const sheet of prints.sheets.values()) {
        if (
          sheet.x >= view.x + view.w ||
          sheet.y >= view.y + view.h ||
          sheet.x + CHUNK <= view.x ||
          sheet.y + CHUNK <= view.y
        )
          continue
        seen.add(sheet)
        const old = shown.get(sheet),
          same = old?.coarse === coarse,
          since = same ? now - old.drawn : Infinity
        if (since < (sheet.dirty ? QUICK : IDLE) || performance.now() > until)
          continue
        const bare = bareAt(sheet.x, sheet.y)
        if (!bare) continue
        // Everything fades now and then; in between only what is new is drawn.
        const all = !same || since >= IDLE || !sheet.dirty
        if (all && !prints.settle(sheet)) {
          prints.remove(sheet)
          seen.delete(sheet)
          continue
        }
        if (old && !same) this.hide(sheet, old)
        this.show(sheet, same ? old : undefined, coarse, now, all, bare)
      }
    for (const [sheet, old] of shown)
      if (!seen.has(sheet)) this.hide(sheet, old)
  }

  clear() {
    for (const [sheet, old] of this.shown) this.hide(sheet, old)
  }

  private show(
    sheet: Sheet,
    old: Shown | undefined,
    coarse: number,
    now: number,
    all: boolean,
    bare: Bare,
  ) {
    const n = SIDE / coarse,
      canvas = old?.canvas ?? raw(n, n)[0],
      [l, t, r, b] = sheet.dirty ?? [0, 0, 0, 0],
      // The light at the edges reaches one pixel further.
      left = all ? 0 : Math.max(0, Math.floor(l / coarse) - 1),
      top = all ? 0 : Math.max(0, Math.floor(t / coarse) - 1),
      right = all ? n : Math.min(n, Math.ceil(r / coarse) + 1),
      bottom = all ? n : Math.min(n, Math.ceil(b / coarse) + 1),
      g = canvas.getContext('2d')!,
      id = g.createImageData(right - left, bottom - top)
    if (coarse === 1) paintPrints(sheet, id, left, top, bare)
    else paintCoarse(sheet, id, left, top, coarse, bare)
    g.putImageData(id, left, top)
    sheet.dirty = null
    if (old) {
      old.drawn = now
      old.image.texture.source[0].update()
      return
    }
    canvas.w = canvas.h = CHUNK
    const image = this.scene.add
      .image(sheet.x * PX, sheet.y * PX, this.store.take(canvas))
      .setOrigin(0)
      .setScale(coarse)
      // Above the snow on the streets, below the soil of the fields
      .setDepth(-0.92)
    this.shown.set(sheet, { canvas, image, coarse, drawn: now })
  }

  private hide(sheet: Sheet, { image, canvas }: Shown) {
    image.destroy()
    this.store.release(canvas)
    this.shown.delete(sheet)
  }
}

type Pixels = Pick<ImageData, 'data' | 'width' | 'height'>

const isStreet = ({ ground }: Sheet, X: number, Y: number) =>
  ground[((Y / PX) | 0) * CHUNK + ((X / PX) | 0)] === Ground.Street

/** Prints get paler, and snow fills one pixel after the other. */
const strength = (depth: number, X: number, Y: number) =>
  depth < hash(X, Y, 97) * 80 ? 0 : depth > 170 ? 255 : depth > 110 ? 190 : 120

/** Draws the part of a sheet that begins at (left, top). Bare streets keep no prints. */
export function paintPrints(
  sheet: Sheet,
  { data, width, height }: Pixels,
  left: number,
  top: number,
  bare: Bare,
) {
  const { depth } = sheet
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const X = left + i,
        Y = top + j,
        at = Y * SIDE + X
      let deep = depth[at]
      const above = Y ? depth[at - SIDE] : 0
      if (!deep && !above) continue
      const street = isStreet(sheet, X, Y)
      if (street && bare(X, Y)) {
        depth[at] = 0
        continue
      }
      const tones = street ? STREET : SNOW,
        rim = !deep
      if (rim) deep = above
      const alpha = strength(deep, X, Y)
      if (!alpha) continue
      const tone = tones[rim ? 2 : Y && !above ? 1 : 0],
        o = (j * width + i) * 4
      data[o] = tone[0]
      data[o + 1] = tone[1]
      data[o + 2] = tone[2]
      data[o + 3] = alpha
    }
}

/** The same with each pixel standing for `by` pixels each way. */
export function paintCoarse(
  sheet: Sheet,
  { data, width, height }: Pixels,
  left: number,
  top: number,
  by: number,
  bare: Bare,
) {
  const { depth } = sheet
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const X = (left + i) * by,
        Y = (top + j) * by
      let sum = 0
      for (let b = 0; b < by; b++)
        for (let a = 0; a < by; a++) sum += depth[(Y + b) * SIDE + X + a]
      if (!sum) continue
      const street = isStreet(sheet, X, Y)
      if (street && bare(X, Y)) continue
      const part = sum / (DEEP * by * by),
        tone = (street ? STREET : SNOW)[1],
        o = (j * width + i) * 4
      data[o] = tone[0]
      data[o + 1] = tone[1]
      data[o + 2] = tone[2]
      data[o + 3] = Math.min(230, part * 300)
    }
}
