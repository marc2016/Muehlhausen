import { type Canvas, raw } from './art'
import { type GameMap, M, type World } from './map'
import type { Surface } from './squares'
import {
  type Dress,
  type Layer,
  type Order,
  paint,
  type Painted,
  type PaintedBuilding,
  type Piece,
  spanOf,
  type Stages,
  type Walls,
} from './paint'

/** So many bytes of finished pieces are kept for when the player comes back. */
const KEPT = 40 * 1024 * 1024
/** So many pieces a worker is asked for at a time; the rest may still change. */
const ASKED = 2
/** When more pieces are missing, as in a wide view, a second worker helps. */
const MANY = 40
/** It goes after so many milliseconds without work, because it needs a map of its own. */
const IDLE = 20_000

/** So far a tree and its shade reach to the sides, and a tree upwards, in units. */
const ASIDE = 64
const TALL = 160

const placeOf = ({ layer, u, v, coarse }: Piece) =>
  `${layer},${u},${v},${coarse}`

const send = (worker: Worker, order: Order) => worker.postMessage(order)

interface Helper {
  worker: Worker
  asked: Map<number, { name: string; piece: Piece }>
}

/**
 * Has the pieces of the village drawn in workers, so that the game does not
 * stop for them. Where there are none, it draws them itself, one each frame.
 */
export class Painter {
  private readonly map: GameMap
  private readonly world: World
  private readonly images: Surface
  private helpers: Helper[] = []
  private dress: Dress
  private readonly done = new Map<string, Canvas>()
  private last = 0
  private wanted: Piece[] = []
  /** When there was last enough to do for two. */
  private busy = 0
  private stages: Stages = new Map()
  private walls: Walls = new Map()
  /** How often the trees of a piece have changed. */
  private readonly changes = new Map<string, number>()
  /** The large buildings that a worker draws now, by the number of the order. */
  private readonly halls = new Map<
    number,
    { key: string; building: number; coarse: number; dressed: number }
  >()
  private readonly asking = new Set<string>()
  /** How often the village has changed its looks. */
  private dressed = 0

  constructor(
    map: GameMap,
    world: World,
    images: Surface,
    lit: boolean,
    at?: number,
  ) {
    this.map = map
    this.world = world
    this.images = images
    const { season, advent, thaw } = map
    this.dress = { season, advent, thaw, lit, at }
    this.hire()
  }

  /**
   * The village changes its looks; pieces that show others are not handed out any more.
   * If only lights went on or off, it is enough to draw the buildings that `changed`.
   */
  wear(dress: Dress, changed: readonly number[] = []) {
    const { season, advent, thaw, lit, at } = this.dress,
      alike =
        dress.season === season &&
        dress.advent === advent &&
        dress.thaw === thaw &&
        dress.lit === lit
    if (alike && dress.at === at) return
    this.dress = dress
    for (const { worker } of this.helpers) send(worker, { dress })
    if (alike) {
      for (const [id, { key, building }] of this.halls)
        if (changed.includes(building)) {
          this.halls.delete(id)
          this.asking.delete(key)
        }
      // The ground under them stays as it is.
      return this.touch(
        changed.flatMap((id) => this.placesOf(id)),
        ['standing'],
      )
    }
    this.wanted = []
    this.dressed++
    this.halls.clear()
    this.asking.clear()
  }

  /** Trees were felled or have grown at these places, in units. */
  regrow(stages: Stages, places: [x: number, y: number][]) {
    this.stages = stages
    this.wanted = []
    for (const { worker } of this.helpers) send(worker, { stages })
    this.touch(places)
  }

  /** Houses have got other walls. */
  repaint(walls: Walls) {
    const places: [x: number, y: number][] = []
    for (const id of new Set([...walls.keys(), ...this.walls.keys()])) {
      if (walls.get(id) === this.walls.get(id)) continue
      places.push(...this.placesOf(id))
    }
    this.walls = walls
    this.dressed++
    this.halls.clear()
    this.asking.clear()
    this.wanted = []
    for (const { worker } of this.helpers) send(worker, { walls })
    this.touch(places)
  }

  /** Places along the front of a building. */
  private placesOf(id: number) {
    const { x, y, w, h } = this.world.buildings[id],
      places: [x: number, y: number][] = []
    for (let at = x; at < x + w + 8; at += 8) places.push([at * M, (y + h) * M])
    return places
  }

  /** What is drawn of these places has to be drawn again. */
  private touch(
    places: [x: number, y: number][],
    layers: readonly Layer[] = ['ground', 'standing'],
  ) {
    const touched = new Set<string>()
    for (const [x, y] of places)
      for (const coarse of [1, 2, 4, 8, 16])
        for (const layer of layers) {
          const span = spanOf(coarse),
            top = y - (layer === 'ground' ? ASIDE : TALL)
          for (let v = Math.floor(top / span); v * span <= y + ASIDE; v++)
            for (
              let u = Math.floor((x - ASIDE) / span);
              u * span <= x + ASIDE;
              u++
            )
              touched.add(placeOf({ layer, u, v, coarse }))
        }
    for (const key of touched)
      this.changes.set(key, (this.changes.get(key) ?? 0) + 1)
  }

  /** What tells a piece as it looks now from all others. */
  name(piece: Piece) {
    const place = placeOf(piece),
      { season, advent, thaw, lit } = this.dress
    return [
      place,
      season,
      advent,
      piece.layer === 'ground' && thaw,
      piece.layer === 'standing' && lit,
      this.changes.get(place) ?? 0,
    ].join()
  }

  /** The picture of a piece, if it is finished. */
  get(piece: Piece): Canvas | undefined {
    const name = this.name(piece),
      canvas = this.done.get(name)
    if (canvas) {
      this.done.delete(name)
      this.done.set(name, canvas)
    }
    return canvas
  }

  /** Asks for these pieces, the most urgent first; what was wanted before is forgotten. */
  want(pieces: Piece[]) {
    this.wanted = pieces
    if (this.helpers.length) return this.share()
    const [first] = pieces
    if (first) this.keep(this.name(first), paint(this.map, first))
  }

  /** What the finished pieces take of the memory. */
  get bytes() {
    let sum = 0
    for (const { width, height } of this.done.values())
      sum += width * height * 4
    return sum
  }

  /**
   * Has the picture of a large building drawn by a worker, because that takes
   * a phone a quarter of a second. It is handed to the map once it is there.
   * False if nobody can do it, so that the map draws it itself.
   */
  building(i: number, coarse: number): boolean {
    const [helper] = this.helpers,
      { map } = this,
      { season, advent, lit, at } = this.dress
    // For a moment the map may look different from what the workers know.
    if (
      !helper ||
      map.season !== season ||
      map.advent !== advent ||
      map.litWindows !== lit ||
      map.litWhen !== at
    )
      return false
    const key = `${i},${coarse}`
    if (this.asking.has(key)) return true
    const id = this.last++
    this.asking.add(key)
    this.halls.set(id, { key, building: i, coarse, dressed: this.dressed })
    send(helper.worker, { id, building: i, coarse })
    return true
  }

  close() {
    for (const { worker } of this.helpers) worker.terminate()
    this.helpers = []
  }

  private hire() {
    if (typeof Worker === 'undefined') return
    try {
      const worker = new Worker(new URL('./paint.worker.ts', import.meta.url), {
          type: 'module',
        }),
        helper: Helper = { worker, asked: new Map() }
      worker.onmessage = ({ data }: MessageEvent<Painted | PaintedBuilding>) =>
        'building' in data ? this.hall(data) : this.receive(helper, data)
      worker.onerror = (event) => {
        // The game goes on without it.
        event.preventDefault()
        this.dismiss(helper)
      }
      const { world, images, dress, stages, walls } = this
      send(worker, { world, images, dress, stages, walls })
      this.helpers.push(helper)
    } catch {
      // Not every page may start one.
    }
  }

  private dismiss(helper: Helper) {
    helper.worker.terminate()
    this.helpers = this.helpers.filter((each) => each !== helper)
    // What it was asked for is asked for again, or drawn by the map.
    this.halls.clear()
    this.asking.clear()
  }

  private share() {
    const now = performance.now(),
      second = this.helpers[1]
    if (this.wanted.length > MANY) this.busy = now
    if (!second && this.busy === now && navigator.hardwareConcurrency >= 4)
      this.hire()
    if (second && now - this.busy > IDLE && !second.asked.size)
      this.dismiss(second)
    this.ask()
  }

  private ask() {
    const { helpers } = this,
      asked = new Set(
        helpers.flatMap((h) => [...h.asked.values()].map(({ name }) => name)),
      )
    for (let turn = 0; turn < ASKED; turn++)
      for (const helper of helpers) {
        if (helper.asked.size > turn) continue
        const piece = this.next(asked, helper === helpers[1])
        if (!piece) return
        const id = this.last++,
          name = this.name(piece)
        asked.add(name)
        helper.asked.set(id, { name, piece })
        send(helper.worker, { id, piece })
      }
  }

  /**
   * The most urgent piece that nobody works on yet. The second worker prefers
   * what stands on the ground, so that no house has to be drawn by both.
   */
  private next(asked: Set<string>, second: boolean) {
    this.wanted = this.wanted.filter((piece) => {
      const name = this.name(piece)
      return !asked.has(name) && !this.done.has(name)
    })
    const favourite = second ? 'standing' : 'ground',
      i = this.wanted.findIndex(({ layer }) => layer === favourite)
    return this.wanted.splice(Math.max(0, i), 1).at(0)
  }

  private receive(helper: Helper, { id, width, pixels }: Painted) {
    const order = helper.asked.get(id)
    if (!order) return
    helper.asked.delete(id)
    const [canvas, g] = raw(width, width)
    canvas.w = canvas.h = spanOf(order.piece.coarse)
    g.putImageData(
      new ImageData(new Uint8ClampedArray(pixels), width, width),
      0,
      0,
    )
    this.keep(order.name, canvas)
    this.ask()
  }

  private hall(data: PaintedBuilding) {
    const order = this.halls.get(data.id)
    if (!order) return
    this.halls.delete(data.id)
    this.asking.delete(order.key)
    if (order.dressed !== this.dressed) return
    const { width, height, pixels, w, h, ov } = data,
      [c, g] = raw(width, height)
    c.w = w
    c.h = h
    g.putImageData(
      new ImageData(new Uint8ClampedArray(pixels), width, height),
      0,
      0,
    )
    this.map.keepBuilding(data.building, order.coarse, { c, ov })
  }

  private keep(name: string, canvas: Canvas) {
    this.done.set(name, canvas)
    let { bytes } = this
    for (const [old, { width, height }] of this.done) {
      if (bytes <= KEPT) return
      bytes -= width * height * 4
      this.done.delete(old)
    }
  }
}
