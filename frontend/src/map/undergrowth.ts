import { BlendModes, type GameObjects, type Scene } from 'phaser'

import type { Canvas } from './art'
import { type Plant, plantsOn } from './flora'
import { type Dot, Insects } from './insects'
import type { View } from './life'
import { CHUNK, type GameMap } from './map'
import {
  bent,
  type FlowerName,
  inBloom,
  isFlower,
  plant,
  WOODY,
} from './plants'
import { reduce } from './reduce'
import { WIDE } from './paint'
import type { Shared, TextureStore } from './textures'
import { PX } from './zoom'

/** Plants are shown this many units before they come into view. */
const EDGE = 24
/** From further away than this only shrubs are seen. */
const NEAR = 1

interface Shown {
  image: GameObjects.Image
  pose: number
}

/** Shows the plants near the player, bends them in the wind, and lets insects visit them. */
export class Undergrowth {
  private readonly scene: Scene
  private readonly store: TextureStore
  private readonly map: GameMap
  /** Has a machine mown or ploughed this place, or has the player picked what grew here? */
  private readonly cut: (x: number, y: number) => boolean
  private chunks = new Map<string, Plant[]>()
  private readonly shown = new Map<Plant, Shown>()
  /** Images that are not in use at the moment. */
  private readonly spare: GameObjects.Image[] = []
  private readonly pictures = new Map<string, { canvas: Canvas; key: Shared }>()
  private readonly insects = new Insects()
  private readonly air: GameObjects.Graphics
  /** Fireflies, in front of the darkness */
  private readonly glow: GameObjects.Graphics
  /** Where the insects go. */
  private readonly places = {
    flowers: [] as Plant[],
    water: [] as { x: number; y: number }[],
  }
  private last = { x: Infinity, y: 0, right: 0, bottom: 0, coarse: 0 }
  private frame = 0

  constructor(
    scene: Scene,
    store: TextureStore,
    map: GameMap,
    cut: (x: number, y: number) => boolean = () => false,
  ) {
    this.scene = scene
    this.store = store
    this.map = map
    this.cut = cut
    this.air = scene.add.graphics().setDepth(1.5e6)
    this.glow = scene.add
      .graphics()
      .setDepth(2e6 + 2)
      .setBlendMode(BlendModes.ADD)
  }

  update(
    time: number,
    seconds: number,
    view: View,
    coarse: number,
    man: { x: number; y: number },
  ) {
    const { last } = this
    if (
      Math.abs(view.x - last.x) > EDGE / 2 ||
      Math.abs(view.y - last.y) > EDGE / 2 ||
      Math.abs(view.x + view.w - last.right) > EDGE / 2 ||
      Math.abs(view.y + view.h - last.bottom) > EDGE / 2 ||
      coarse !== last.coarse
    ) {
      if (coarse !== last.coarse) this.hide()
      this.last = {
        x: view.x,
        y: view.y,
        right: view.x + view.w,
        bottom: view.y + view.h,
        coarse,
      }
      this.collect(view, coarse)
    }
    this.air.clear()
    this.glow.clear()
    if (coarse > NEAR) return
    this.sway(time / 1000, man)
    this.insects.update(
      seconds,
      this.map.season,
      view,
      this.places,
      man,
      this.map.dark,
    )
    const into =
      (layer: GameObjects.Graphics): Dot =>
      (x, y, w, h, colour, alpha) =>
        layer
          .fillStyle(colour, alpha)
          .fillRect(Math.round(x * PX), Math.round(y * PX), w * PX, h * PX)
    this.insects.draw(into(this.air), into(this.glow))
  }

  /** Takes an insect out of the air, see `Insects`. */
  catch(x: number, y: number, reach: number) {
    // From further away none are shown.
    return this.last.coarse > NEAR ? null : this.insects.catch(x, y, reach)
  }

  /** The nearest flower that can be picked from here. */
  flower({ x, y }: { x: number; y: number }, reach: number) {
    let nearest: (Plant & { name: FlowerName }) | undefined
    for (const p of this.shown.keys()) {
      const far = Math.hypot(p.x - x, p.y - y)
      if (far >= reach || !isFlower(p.name) || this.cut(p.x, p.y)) continue
      nearest = p as Plant & { name: FlowerName }
      reach = far
    }
    return nearest
  }

  /** The season has changed. */
  clear() {
    this.hide()
    for (const { canvas } of this.pictures.values()) this.store.release(canvas)
    this.pictures.clear()
    this.chunks.clear()
    this.last.x = Infinity
  }

  private collect(view: View, coarse: number) {
    const { map, shown } = this,
      gone = new Map(shown),
      far = EDGE * coarse,
      each = (visit: (u: number, v: number) => void) => {
        for (
          let v = Math.floor((view.y - far) / CHUNK);
          v * CHUNK < view.y + view.h + far;
          v++
        )
          for (
            let u = Math.floor((view.x - far) / CHUNK);
            u * CHUNK < view.x + view.w + far;
            u++
          )
            visit(u, v)
      }
    this.places.flowers = []
    // In a wide view the shrubs are part of large pieces, see standing.ts.
    if (coarse >= WIDE) return
    each((u, v) => {
      for (const p of this.chunk(u, v)) {
        if (
          (coarse > NEAR && !WOODY.has(p.name)) ||
          p.x < view.x - far ||
          p.x > view.x + view.w + far ||
          p.y < view.y - far ||
          p.y > view.y + view.h + far
        )
          continue
        if (inBloom(p.name, map.season)) this.places.flowers.push(p)
        if (!gone.delete(p)) shown.set(p, this.show(p, coarse))
      }
    })
    for (const [p, { image }] of gone) {
      this.spare.push(image.setVisible(false))
      shown.delete(p)
    }
    this.places.water = []
    if (coarse === NEAR && map.season !== 'winter')
      for (let y = view.y; y < view.y + view.h; y += 12)
        for (let x = view.x; x < view.x + view.w; x += 12)
          if (Math.abs(map.edge(0, x, y)) < 5) this.places.water.push({ x, y })
  }

  private chunk(u: number, v: number) {
    const key = `${u},${v}`
    let list = this.chunks.get(key)
    if (!list) {
      list = plantsOn(this.map, u, v)
      this.chunks.set(key, list)
      if (this.chunks.size > 3000)
        this.chunks.delete(this.chunks.keys().next().value!)
    }
    return list
  }

  private picture({ name, v }: Plant, pose: number, coarse: number) {
    const id = `${name}${v},${pose},${coarse}`
    let entry = this.pictures.get(id)
    if (!entry) {
      const canvas = reduce(
        bent(
          pose
            ? this.picture({ name, v } as Plant, 0, 1).canvas
            : plant(this.map.season, name, v),
          pose,
        ),
        coarse,
      )
      // Kept until the season changes: plants change their pictures all the time.
      entry = { canvas, key: this.store.share(canvas) }
      this.pictures.set(id, entry)
    }
    return entry
  }

  private show(p: Plant, coarse: number): Shown {
    const { canvas, key } = this.picture(p, 0, coarse),
      snap = (units: number) => Math.floor((units * PX) / coarse) * coarse,
      image =
        this.spare.pop() ?? this.scene.add.image(0, 0, ...key).setOrigin(0, 0)
    image
      .setTexture(...key)
      .setScale(coarse)
      .setPosition(snap(p.x - canvas.w / 2), snap(p.y + 1 - canvas.h))
      .setDepth(p.y)
      .setVisible(true)
    return { image, pose: 0 }
  }

  /** Gusts run over the meadow from the west, and plants give way to the player. */
  private sway(seconds: number, man: { x: number; y: number }) {
    const turn = this.frame++ % 4
    let n = 0
    for (const [p, shown] of this.shown) {
      if (n++ % 4 !== turn || WOODY.has(p.name)) continue
      shown.image.setVisible(!this.cut(p.x, p.y))
      const dx = p.x - man.x,
        gust =
          Math.sin(seconds * 1.7 - p.x * 0.03 + p.y * 0.012) +
          Math.sin(seconds * 0.6 - p.x * 0.009) * 0.9 +
          Math.sin(seconds * 4.1 + p.x) * 0.25,
        pose =
          Math.abs(dx) < 8 && Math.abs(p.y - man.y) < 6
            ? dx < 0
              ? -4
              : 4
            : Math.max(-1, Math.min(3, Math.round(gust * 1.2 + 0.6)))
      if (pose === shown.pose) continue
      shown.pose = pose
      shown.image.setTexture(...this.picture(p, pose, 1).key)
    }
  }

  private hide() {
    for (const { image } of this.shown.values())
      this.spare.push(image.setVisible(false))
    this.shown.clear()
    this.last.x = Infinity
  }
}
