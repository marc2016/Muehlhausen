import { Textures } from 'phaser'

import type { Canvas } from './art'

/**
 * Hands out Phaser textures for drawn pictures. Pictures in use share one
 * texture, and it leaves the graphics memory with the last one that shows it.
 */
export class TextureStore {
  private readonly textures: Textures.TextureManager
  private readonly used = new Map<Canvas, { key: string; count: number }>()
  private smoothed = false
  /** Counts for all stores, since they share the names of Phaser's textures. */
  private static last = 0

  constructor(textures: Textures.TextureManager) {
    this.textures = textures
  }

  take(canvas: Canvas): string {
    let entry = this.used.get(canvas)
    if (!entry) {
      entry = { key: `drawn-${TextureStore.last++}`, count: 0 }
      this.used.set(canvas, entry)
      // Not addCanvas: that would keep a second copy of all pixels.
      this.textures
        .create(entry.key, canvas, canvas.width, canvas.height)!
        .add('__BASE', 0, 0, 0, canvas.width, canvas.height)
      if (this.smoothed) this.filter(entry.key)
    }
    entry.count++
    return entry.key
  }

  /** Smooths the edges of the pixels, for sizes at which they are not whole. */
  smooth(on: boolean) {
    if (on === this.smoothed) return
    this.smoothed = on
    for (const { key } of this.used.values()) this.filter(key)
  }

  private filter(key: string) {
    const { LINEAR, NEAREST } = Textures.FilterMode,
      texture = this.textures.get(key)
    texture.setSmoothPixelArt(this.smoothed)
    texture.setFilter(this.smoothed ? LINEAR : NEAREST)
  }

  release(canvas: Canvas) {
    const entry = this.used.get(canvas)
    if (!entry || --entry.count > 0) return
    this.used.delete(canvas)
    this.textures.remove(entry.key)
  }

  /** The pictures in use and what they take of the graphics memory. */
  get size() {
    let bytes = 0
    for (const { width, height } of this.used.keys())
      bytes += width * height * 4
    return { count: this.used.size, bytes }
  }

  clear() {
    for (const { key } of this.used.values()) this.textures.remove(key)
    this.used.clear()
  }
}
