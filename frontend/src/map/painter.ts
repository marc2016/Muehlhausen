import { type Canvas, raw } from './art'
import { type GameMap, M, type World } from './map'
import { overview } from './minimap'
import { LONGEST } from './shade'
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
  type Survey,
  type Walls,
} from './paint'
import type { Trading } from './weekly'

/** So many bytes of finished pieces are kept for when the player comes back. */
const KEPT = 40 * 1024 * 1024
/** So many pieces a worker is asked for at a time; the rest may still change. */
const ASKED = 2
/** When more pieces are missing, as in a wide view, a second worker helps. */
const MANY = 40
/** It goes after so many milliseconds without work, because it needs a map of its own. */
const IDLE = 20_000

/** So many milliseconds the overview waits for a worker that is always busy. */
const WAITS = 5000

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

const hire = () =>
  new Worker(new URL('./paint.worker.ts', import.meta.url), { type: 'module' })

/** A worker that has begun while the map is still on its way. */
let early: Worker | undefined

/**
 * Starts the helper at once: one that is made just before the map opens begins only
 * after that, because the page is busy, and the village stays dark until then.
 */
export function standBy() {
  if (typeof Worker === 'undefined') return
  try {
    early = hire()
  } catch {
    // Not every page may start one.
  }
}

/** That one, or another if it has work already. */
function fresh() {
  const worker = early ?? hire()
  early = undefined
  return worker
}

/** A worker that knows this map already. */
let ready: { worker: Worker; world: World; images: Surface } | undefined

/** Has a worker learn the map while the title is shown. */
export function prepare(world: World, images: Surface, dress: Dress) {
  if (typeof Worker === 'undefined') return
  try {
    const worker = fresh()
    worker.onerror = (event) => {
      event.preventDefault()
      worker.terminate()
      if (ready?.worker === worker) ready = undefined
    }
    send(worker, {
      world,
      images,
      dress,
      stages: new Map(),
      walls: new Map(),
      trading: new Set(),
    })
    ready = { worker, world, images }
  } catch {
    // Not every page may start one.
  }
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
  private trading: Trading = new Set()
  /** How often the trees of a piece have changed. */
  private readonly changes = new Map<string, number>()
  /** The large buildings that a worker draws now, by the number of the order. */
  private readonly halls = new Map<
    number,
    { key: string; building: number; coarse: number; dressed: number }
  >()
  private readonly asking = new Set<string>()
  /** Who wants the overview, since when, and whether a worker draws it now. */
  private surveyor?: (survey: Survey) => void
  private asked = 0
  private surveyed = false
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
    // The pieces with shadows have the sun in their names.
    this.map.cast = dress.cast
    if (alike && dress.at === at) {
      if (dress.cast?.key !== this.dress.cast?.key) {
        this.dress = dress
        for (const { worker } of this.helpers) send(worker, { dress })
      }
      return
    }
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

  /** Stalls of the weekly market came or went at these places, in units. */
  trade(trading: Trading, places: [x: number, y: number][]) {
    this.trading = trading
    this.wanted = []
    for (const { worker } of this.helpers) send(worker, { trading })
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
    layers: readonly Layer[] = ['ground', 'shade', 'standing'],
  ) {
    const touched = new Set<string>()
    for (const [x, y] of places)
      for (const coarse of [1, 2, 4, 8, 16])
        for (const layer of layers) {
          const span = spanOf(coarse),
            aside = layer === 'shade' ? LONGEST + ASIDE : ASIDE,
            top = y - (layer === 'standing' ? TALL : aside)
          for (let v = Math.floor(top / span); v * span <= y + aside; v++)
            for (
              let u = Math.floor((x - aside) / span);
              u * span <= x + aside;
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
      { season, advent, thaw, lit, cast } = this.dress
    return [
      place,
      season,
      advent,
      piece.layer === 'ground' && thaw,
      piece.layer === 'standing' && lit,
      piece.layer === 'shade' && cast?.key,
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

  /**
   * Asks for these pieces, the most urgent first; what was wanted before is forgotten.
   * Each worker gets at most so many of them at once.
   */
  want(pieces: Piece[], most = ASKED) {
    this.wanted = pieces
    if (this.helpers.length) this.share(most)
    else if (pieces[0])
      this.keep(this.name(pieces[0]), paint(this.map, pieces[0]))
    this.lookDown()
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

  /**
   * Has the whole village drawn from above as soon as the pieces around the player are
   * finished, because that takes longer than all of them. Who asked before is forgotten.
   */
  survey(done: (survey: Survey) => void) {
    this.surveyor = done
    this.asked = performance.now()
    this.surveyed = false
  }

  private lookDown() {
    if (!this.surveyor || this.surveyed) return
    const [helper] = this.helpers,
      busy = this.wanted.length || this.halls.size || helper?.asked.size
    if (busy && performance.now() - this.asked < WAITS) return
    this.surveyed = true
    if (helper) return send(helper.worker, { survey: true })
    const { map } = this
    this.look({
      season: map.season,
      plain: map.plain(),
      sheet: overview(map),
    })
  }

  private look(survey: Survey) {
    // By now it may be another season, for which there is another answer.
    if (survey.season !== this.dress.season) return
    this.surveyor?.(survey)
    this.surveyor = undefined
  }

  close() {
    for (const { worker } of this.helpers) worker.terminate()
    this.helpers = []
  }

  private hire() {
    if (typeof Worker === 'undefined') return
    try {
      const { world, images, dress, stages, walls, trading } = this,
        known =
          ready?.world === world && ready.images === images
            ? ready.worker
            : undefined
      if (known) ready = undefined
      const worker = known ?? fresh(),
        helper: Helper = { worker, asked: new Map() }
      worker.onmessage = ({
        data,
      }: MessageEvent<Painted | PaintedBuilding | Survey>) =>
        'plain' in data
          ? this.look(data)
          : 'building' in data
            ? this.hall(data)
            : this.receive(helper, data)
      worker.onerror = (event) => {
        // The game goes on without it.
        event.preventDefault()
        this.dismiss(helper)
      }
      if (known) {
        send(worker, { dress })
        send(worker, { stages })
        send(worker, { walls })
        send(worker, { trading })
      } else send(worker, { world, images, dress, stages, walls, trading })
      this.helpers.push(helper)
    } catch {
      // Not every page may start one.
    }
  }

  private dismiss(helper: Helper) {
    helper.worker.terminate()
    if (helper === this.helpers[0]) this.surveyed = false
    this.helpers = this.helpers.filter((each) => each !== helper)
    // What it was asked for is asked for again, or drawn by the map.
    this.halls.clear()
    this.asking.clear()
  }

  private share(most: number) {
    const now = performance.now(),
      second = this.helpers[1]
    if (this.wanted.length > MANY) this.busy = now
    if (!second && this.busy === now && navigator.hardwareConcurrency >= 4)
      this.hire()
    if (second && now - this.busy > IDLE && !second.asked.size)
      this.dismiss(second)
    this.ask(most)
  }

  private ask(most = ASKED) {
    const { helpers } = this,
      asked = new Set(
        helpers.flatMap((h) => [...h.asked.values()].map(({ name }) => name)),
      )
    for (let turn = 0; turn < most; turn++)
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
