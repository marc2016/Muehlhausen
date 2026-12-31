import { BlendModes, type GameObjects, type Scene, Textures } from 'phaser'

import type { Light } from './sun'
import { PX } from './zoom'

/** Something that shines, in units of the map. */
export interface Lamp {
  x: number
  y: number
  /** How far the light reaches. */
  size: number
  /** From 0 to 1; without it, 1. */
  strength?: number
  /** Shines only in this direction, as a headlight does. */
  angle?: number
  /** Lets the colours below it be, instead of making all of them warm. */
  white?: boolean
}

/** The picture of the light is about this many points wide. */
const POINTS = 220
/** Half of what a headlight spreads. */
const SPREAD = 0.42
const SIZE = 128
const NAME = 'light'

type Pen = CanvasRenderingContext2D

function shape(draw: (g: Pen) => void): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = SIZE
  draw(c.getContext('2d')!)
  return c
}

/** A warm light that fades to its edge. */
function fade(g: Pen, x: number, y: number, size: number) {
  const light = g.createRadialGradient(x, y, 0, x, y, size)
  light.addColorStop(0, 'rgb(255,190,110)')
  light.addColorStop(0.35, 'rgba(255,165,80,.6)')
  light.addColorStop(1, 'rgba(255,150,30,0)')
  return light
}

/** A white one. */
function pale(g: Pen, x: number, y: number, size: number) {
  const light = g.createRadialGradient(x, y, 0, x, y, size)
  light.addColorStop(0, 'rgb(255,250,235)')
  light.addColorStop(0.35, 'rgba(235,210,190,.55)')
  light.addColorStop(1, 'rgba(210,170,140,0)')
  return light
}

/** The light over the map: the colour of the sky, and lamps in the dark. */
export class Darkness {
  private readonly scene: Scene
  private readonly texture: Textures.CanvasTexture
  private readonly image: GameObjects.Image
  private readonly round = shape((g) => {
    g.fillStyle = fade(g, SIZE / 2, SIZE / 2, SIZE / 2)
    g.fillRect(0, 0, SIZE, SIZE)
  })
  private readonly white = shape((g) => {
    g.fillStyle = pale(g, SIZE / 2, SIZE / 2, SIZE / 2)
    g.fillRect(0, 0, SIZE, SIZE)
  })
  /** Shines from the middle of the left edge to the right. */
  private readonly cone = shape((g) => {
    g.fillStyle = fade(g, 0, SIZE / 2, SIZE)
    // Several cones in each other make the edges soft.
    for (let i = 1; i <= 6; i++) {
      const half = (SPREAD * i) / 6
      g.globalAlpha = 0.28
      g.beginPath()
      g.moveTo(0, SIZE / 2)
      g.arc(0, SIZE / 2, SIZE, -half, half)
      g.fill()
    }
  })

  constructor(scene: Scene, depth: number) {
    this.scene = scene
    if (scene.textures.exists(NAME)) scene.textures.remove(NAME)
    this.texture = scene.textures.createCanvas(NAME, 1, 1)!
    this.texture.setFilter(Textures.FilterMode.LINEAR)
    this.image = scene.add
      .image(0, 0, NAME)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(depth)
      .setBlendMode(BlendModes.MULTIPLY)
  }

  /** `view` is the part of the map on the screen, in units. */
  draw(
    view: { x: number; y: number; w: number; h: number },
    sky: Light,
    lamps: Iterable<Lamp>,
  ) {
    const bright = sky.every((v) => v > 254)
    this.image.setVisible(!bright)
    if (bright) return
    const { texture } = this,
      // Units per point.
      grain = Math.max(1, Math.max(view.w, view.h) / POINTS),
      // Not one point more or less for a tiny difference while the view widens.
      points = (units: number) => Math.ceil(units / grain - 1e-6),
      w = points(view.w),
      h = points(view.h)
    if (texture.width !== w || texture.height !== h) {
      texture.setSize(w, h)
      this.image.setTexture(NAME)
    }
    this.image.setScale(grain * PX)
    const g = texture.getContext()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.fillStyle = `rgb(${sky.map(Math.round).join()})`
    g.fillRect(0, 0, w, h)
    // Unlike adding, this keeps the colour where several lights meet.
    g.globalCompositeOperation = 'screen'
    for (const { x, y, size, strength = 1, angle, white } of lamps) {
      const r = size / grain,
        a = (x - view.x) / grain,
        b = (y - view.y) / grain
      if (a < -r || b < -r || a > w + r || b > h + r) continue
      g.globalAlpha = strength
      if (angle === undefined) {
        g.setTransform(1, 0, 0, 1, a, b)
        g.drawImage(white ? this.white : this.round, -r, -r, r * 2, r * 2)
      } else {
        const cos = Math.cos(angle),
          sin = Math.sin(angle)
        g.setTransform(cos, sin, -sin, cos, a, b)
        g.drawImage(this.cone, 0, -r / 2, r, r)
      }
    }
    texture.refresh()
  }

  remove() {
    this.image.destroy()
    this.scene.textures.remove(NAME)
  }
}
