import { type Canvas, raw } from './art'
import type { GameMap, MapImages, World } from './map'
import {
  type Dress,
  type Order,
  paint,
  type Painted,
  type Piece,
  spanOf,
} from './paint'

/** So many bytes of finished pieces are kept for when the player comes back. */
const KEPT = 40 * 1024 * 1024
/** So many pieces a worker is asked for at a time; the rest may still change. */
const ASKED = 2
/** When more pieces are missing, as in a wide view, a second worker helps. */
const MANY = 40
/** It goes after so many milliseconds without work, because it needs a map of its own. */
const IDLE = 20_000

/** What tells a piece in this dress from all others. */
const nameOf = (
  { layer, u, v, coarse }: Piece,
  { season, advent, lit }: Dress,
) => [layer, u, v, coarse, season, advent, layer === 'standing' && lit].join()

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
  private readonly images: MapImages
  private helpers: Helper[] = []
  private dress: Dress
  private readonly done = new Map<string, Canvas>()
  private last = 0
  private wanted: Piece[] = []
  /** When there was last enough to do for two. */
  private busy = 0

  constructor(map: GameMap, world: World, images: MapImages, lit: boolean) {
    this.map = map
    this.world = world
    this.images = images
    this.dress = { season: map.season, advent: map.advent, lit }
    this.hire()
  }

  /** The village changes its looks; pieces that show others are not handed out any more. */
  wear(dress: Dress) {
    const { season, advent, lit } = this.dress
    if (dress.season === season && dress.advent === advent && dress.lit === lit)
      return
    this.dress = dress
    this.wanted = []
    for (const { worker } of this.helpers) send(worker, { dress })
  }

  /** What tells a piece as it looks now from all others. */
  name(piece: Piece) {
    return nameOf(piece, this.dress)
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
      worker.onmessage = ({ data }: MessageEvent<Painted>) =>
        this.receive(helper, data)
      worker.onerror = (event) => {
        // The game goes on without it.
        event.preventDefault()
        this.dismiss(helper)
      }
      const { world, images, dress } = this
      send(worker, { world, images, dress })
      this.helpers.push(helper)
    } catch {
      // Not every page may start one.
    }
  }

  private dismiss(helper: Helper) {
    helper.worker.terminate()
    this.helpers = this.helpers.filter((each) => each !== helper)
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
