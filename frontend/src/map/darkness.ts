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
  private readonly texture: Textures.DynamicTexture
  private readonly image: GameObjects.Image
  /** What the picture was painted from last, and how much of the list is in use. */
  private drawn = new Float64Array(64)
  private count = -1
  private next = new Float64Array(64)
  private readonly shapes = {
    round: shape((g) => {
      g.fillStyle = fade(g, SIZE / 2, SIZE / 2, SIZE / 2)
      g.fillRect(0, 0, SIZE, SIZE)
    }),
    white: shape((g) => {
      g.fillStyle = pale(g, SIZE / 2, SIZE / 2, SIZE / 2)
      g.fillRect(0, 0, SIZE, SIZE)
    }),
    /** Shines from the middle of the left edge to the right. */
    cone: shape((g) => {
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
    }),
  }

  constructor(scene: Scene, depth: number) {
    this.scene = scene
    // The lights are put together on the graphics chip, so that no picture has to
    // be sent to it in every frame.
    for (const [name, canvas] of Object.entries(this.shapes)) {
      const key = `${NAME}-${name}`
      if (scene.textures.exists(key)) scene.textures.remove(key)
      scene.textures
        .addCanvas(key, canvas)!
        .setFilter(Textures.FilterMode.LINEAR)
    }
    if (scene.textures.exists(NAME)) scene.textures.remove(NAME)
    this.texture = scene.textures.addDynamicTexture(NAME, 1, 1)!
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
    const shown: Lamp[] = []
    for (const lamp of lamps) {
      const r = lamp.size / grain,
        a = (lamp.x - view.x) / grain,
        b = (lamp.y - view.y) / grain
      if (a >= -r && b >= -r && a <= w + r && b <= h + r) shown.push(lamp)
    }
    // Painting and sending it to the graphics chip is the costly part, and while
    // nothing moves the picture stays the same.
    if (this.same(view, grain, w, h, sky, shown)) return
    const [red, green, blue] = sky.map(Math.round)
    texture.fill((red << 16) | (green << 8) | blue)
    // Unlike adding, this keeps the colour where several lights meet.
    const blendMode = BlendModes.SCREEN
    for (const { x, y, size, strength = 1, angle, white } of shown) {
      const scale = size / grain / SIZE,
        a = (x - view.x) / grain,
        b = (y - view.y) / grain
      if (angle === undefined)
        texture.stamp(`${NAME}-${white ? 'white' : 'round'}`, undefined, a, b, {
          alpha: strength,
          scale: scale * 2,
          blendMode,
        })
      else
        texture.stamp(`${NAME}-cone`, undefined, a, b, {
          alpha: strength,
          scale,
          rotation: angle,
          originX: 0,
          blendMode,
        })
    }
    texture.render()
  }

  /** Notes what is to be painted. True if that is what the picture shows already. */
  private same(
    view: { x: number; y: number },
    grain: number,
    w: number,
    h: number,
    sky: Light,
    lamps: Lamp[],
  ) {
    const count = 9 + lamps.length * 6
    if (this.next.length < count) {
      this.next = new Float64Array(count * 2)
      this.drawn = new Float64Array(count * 2)
      this.count = -1
    }
    const { next } = this
    next.set([view.x, view.y, grain, w, h, ...sky.map(Math.round), 0])
    let i = 9
    for (const { x, y, size, strength = 1, angle, white } of lamps) {
      next[i++] = x
      next[i++] = y
      next[i++] = size
      // Dusk changes it by less than anyone sees from one frame to the next.
      next[i++] = Math.round(strength * 128)
      next[i++] = angle ?? 9
      next[i++] = white ? 1 : 0
    }
    let same = count === this.count
    for (let k = 0; same && k < count; k++) same = next[k] === this.drawn[k]
    this.next = this.drawn
    this.drawn = next
    this.count = count
    return same
  }

  remove() {
    this.image.destroy()
    this.scene.textures.remove(NAME)
    for (const name of Object.keys(this.shapes))
      this.scene.textures.remove(`${NAME}-${name}`)
  }
}
