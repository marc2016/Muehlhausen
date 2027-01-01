import { Renderer, Textures } from 'phaser'

import type { Canvas } from './art'
import { PAGE, type Slot, Slots } from './slots'

/** Between two pictures on a page nothing may be seen of the other. */
const GAP = 1
/** Milliseconds between two looks for pictures that nobody shows. */
const SWEEP = 1000
/** Large pictures are kept for a while when nobody shows them, up to so many bytes. */
const SPARE = 8 * 1024 * 1024

/** The texture of a picture and, if it shares one, its part of it. */
export type Shared = [key: string, frame?: string]

const bytesOf = ({ width, height }: Canvas) => width * height * 4

/**
 * Hands out Phaser textures for drawn pictures. Small ones share a few large
 * textures, since a new texture is slow to make and to change to on phones.
 */
export class TextureStore {
  private readonly textures: Textures.TextureManager
  private readonly used = new Map<Canvas, { key: string; count: number }>()
  /** Large pictures that `share` handed out and that nobody shows now. */
  private readonly spare = new Map<Canvas, string>()
  private readonly large = new Set<Canvas>()
  private readonly finer = new WeakSet<Canvas>()
  private readonly renderer: Renderer.WebGL.WebGLRenderer | null
  private readonly slots: Slots<Canvas>
  private readonly pages = new Map<
    number,
    { key: string; gl: Renderer.WebGL.Wrappers.WebGLTextureWrapper }
  >()
  /** A picture with the empty border that belongs to it, by the size of its slot. */
  private readonly stages = new Map<string, CanvasRenderingContext2D>()
  private swept = 0
  private smoothed = false
  /** Counts for all stores, since they share the names of Phaser's textures. */
  private static last = 0

  constructor(textures: Textures.TextureManager) {
    this.textures = textures
    const { renderer } = textures.game
    this.renderer =
      'gl' in renderer ? (renderer as Renderer.WebGL.WebGLRenderer) : null
    this.slots = new Slots({
      open: (page) => this.open(page),
      close: (page) => {
        this.textures.remove(this.pages.get(page)!.key)
        this.pages.delete(page)
      },
      leave: (_canvas, slot) =>
        this.textures.get(this.pages.get(slot.page)!.key).remove(nameOf(slot)),
    })
    this.renderer?.on(Renderer.Events.RESTORE_WEBGL, this.refill, this)
  }

  /** A texture of its own, also for a picture that will change. */
  take(canvas: Canvas): string {
    let entry = this.used.get(canvas)
    if (!entry) {
      entry = { key: this.spare.get(canvas) ?? this.create(canvas), count: 0 }
      this.spare.delete(canvas)
      this.used.set(canvas, entry)
    }
    entry.count++
    return entry.key
  }

  /**
   * A texture of its own for a picture with finer pixels than the others. They are seldom
   * whole on the screen, so their edges are always smoothed.
   */
  fine(canvas: Canvas): string {
    this.large.add(canvas)
    this.finer.add(canvas)
    const key = this.take(canvas)
    this.filter(key, true)
    return key
  }

  /** A place on a shared texture for a picture that never changes, if it is small enough. */
  share(canvas: Canvas): Shared {
    const found =
      this.renderer &&
      this.slots.take(canvas, canvas.width + GAP * 2, canvas.height + GAP * 2)
    if (!found) {
      this.large.add(canvas)
      return [this.take(canvas)]
    }
    const { slot, fresh } = found,
      { key } = this.pages.get(slot.page)!,
      name = nameOf(slot)
    if (fresh) {
      this.fill(canvas, slot)
      this.textures
        .get(key)
        .add(name, 0, slot.x + GAP, slot.y + GAP, canvas.width, canvas.height)
    }
    return [key, name]
  }

  /** Smooths the edges of the pixels, for sizes at which they are not whole. */
  smooth(on: boolean) {
    if (on === this.smoothed) return
    this.smoothed = on
    for (const [canvas, { key }] of this.used)
      if (!this.finer.has(canvas)) this.filter(key)
    for (const [canvas, key] of this.spare)
      if (!this.finer.has(canvas)) this.filter(key)
    for (const { key } of this.pages.values()) this.filter(key)
  }

  private filter(key: string, smooth = this.smoothed) {
    const { LINEAR, NEAREST } = Textures.FilterMode,
      mode = smooth ? LINEAR : NEAREST,
      texture = this.textures.get(key),
      [source] = texture.source,
      { renderer } = this
    if (!renderer || !source.glTexture) {
      texture.setSmoothPixelArt(smooth)
      texture.setFilter(mode)
      return
    }
    // Not by its methods: they send all pixels again, and would empty the pages.
    texture.smoothPixelArt = smooth
    const { gl, glTextureUnits } = renderer,
      scaling = smooth ? gl.LINEAR : gl.NEAREST
    glTextureUnits.bind(source.glTexture, 0)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, scaling)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, scaling)
    source.glTexture.minFilter = scaling
    source.glTexture.magFilter = scaling
    source.scaleMode = mode
  }

  release(canvas: Canvas) {
    this.sweep()
    if (this.slots.release(canvas)) return
    const entry = this.used.get(canvas)
    if (!entry || --entry.count > 0) return
    this.used.delete(canvas)
    if (!this.large.delete(canvas)) {
      this.textures.remove(entry.key)
      return
    }
    this.spare.set(canvas, entry.key)
    let bytes = 0
    for (const each of this.spare.keys()) bytes += bytesOf(each)
    for (const [each, key] of this.spare) {
      if (bytes <= SPARE) break
      bytes -= bytesOf(each)
      this.spare.delete(each)
      this.textures.remove(key)
    }
  }

  /** The pictures in use and what all textures take of the graphics memory. */
  get size() {
    let bytes = this.pages.size * PAGE * PAGE * 4
    for (const kept of [this.used, this.spare])
      for (const canvas of kept.keys()) bytes += bytesOf(canvas)
    return { count: this.used.size + this.slots.used, bytes }
  }

  clear() {
    this.renderer?.off(Renderer.Events.RESTORE_WEBGL, this.refill, this)
    for (const { key } of this.used.values()) this.textures.remove(key)
    for (const key of this.spare.values()) this.textures.remove(key)
    for (const { key } of this.pages.values()) this.textures.remove(key)
    this.used.clear()
    this.spare.clear()
    this.large.clear()
    this.pages.clear()
  }

  private create(canvas: Canvas) {
    const key = `drawn-${TextureStore.last++}`
    // Not addCanvas: that would keep a second copy of all pixels.
    this.textures
      .create(key, canvas, canvas.width, canvas.height)!
      .add('__BASE', 0, 0, 0, canvas.width, canvas.height)
    if (this.smoothed) this.filter(key)
    return key
  }

  private open(page: number) {
    const { gl } = this.renderer!,
      key = `drawn-${TextureStore.last++}`,
      texture = this.renderer!.createTexture2D(
        0,
        gl.NEAREST,
        gl.NEAREST,
        gl.CLAMP_TO_EDGE,
        gl.CLAMP_TO_EDGE,
        gl.RGBA,
        // Empty; Phaser's types do not know that this is allowed.
        null as unknown as object,
        PAGE,
        PAGE,
        true,
        true,
        true,
      )
    // Phaser takes this for a source, but its types do not know it.
    this.textures.create(
      key,
      texture as unknown as HTMLCanvasElement,
      PAGE,
      PAGE,
    )
    this.pages.set(page, { key, gl: texture })
    if (this.smoothed) this.filter(key)
  }

  /** Copies a picture to its place on the graphics chip. */
  private fill(canvas: Canvas, { page, x, y, w, h }: Slot) {
    const size = `${w},${h}`
    let stage = this.stages.get(size)
    if (!stage) {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      stage = c.getContext('2d', { willReadFrequently: true })!
      this.stages.set(size, stage)
    }
    stage.clearRect(0, 0, w, h)
    stage.drawImage(canvas, GAP, GAP)
    const { gl, glTextureUnits, glWrapper } = this.renderer!
    glTextureUnits.bind(this.pages.get(page)!.gl, 0)
    glWrapper.updateTexturing({
      texturing: { flipY: true, premultiplyAlpha: true },
    })
    // Textures stand on their head, as in the rest of WebGL.
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      x,
      PAGE - y - h,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      stage.canvas,
    )
  }

  /** The graphics chip was taken away and is back, with empty pages. */
  private refill() {
    for (const [canvas, slot] of this.slots.all()) this.fill(canvas, slot)
  }

  private sweep() {
    const now = performance.now()
    if (now - this.swept < SWEEP) return
    this.swept = now
    this.slots.sweep()
  }
}

const nameOf = ({ x, y }: Slot) => `${x},${y}`
