import type { GameMap } from '../map/map'
import {
  type Crop,
  type Earlier,
  type Fields,
  fruitOf,
  isCrop,
  isFarmland,
  key,
  type Soil,
  TILE,
} from './fields'

/** The side of a square in units; the server knows the same one. */
export const SIDE = 16
const CELL = 2
/** A square counts as worked once so many of its 64 parts are. */
const ENOUGH = 24
/** The server takes so many squares at once. */
const MOST = 100
const DAY = 86_400_000
/** Crops stand for so long, and bare ground stays as it is. */
const CROP_LIFE = 14 * DAY
const BARE_LIFE = 3 * DAY
export const RIPE = 3 * DAY
/** Seconds between two messages, and between two looks at how things grow. */
const PAUSE = 0.5
const LOOK = 5
/** So many squares are filled in for one picture. */
const QUICK = 120
/** What the server keeps, by its numbers. */
const KEPT: readonly Soil[] = ['ploughed', 'fine', 'sown', 'stubble']

interface Plot {
  x: number
  y: number
  /** One of `KEPT`. */
  soil: Soil
  row: number
  /** When it was worked, by the clock of this device. */
  made: number
  /** What the fields show, or nothing as long as it was not filled in. */
  shown?: Soil
}

/** For each square its place, soil, rows and age in seconds. */
export interface PlotNews {
  plots: number[]
}

const GROWN: Partial<Record<Crop, Soil>> = { maize: 'corn', beets: 'beets' }

/** What seed of this age looks like, on land for this crop. */
export function stage(age: number, crop: Crop): Soil {
  if (age < DAY) return 'sown'
  if (age < 2 * DAY) return 'green'
  if (age < RIPE) return crop === 'beets' ? 'green' : 'tall'
  return GROWN[crop] ?? 'ripe'
}

/**
 * The ground in coarse squares, as the server keeps it for all players. It tells what
 * the own player works, and fills in what was worked while this game did not see it.
 */
export class Plots implements Earlier {
  private readonly plots = new Map<string, Plot>()
  /** What was not filled in yet, by the tiles of the fields. */
  private readonly waiting = new Map<string, Set<Plot>>()
  private readonly begun = new Map<string, { soil: Soil; count: number }>()
  private unsent: number[] = []
  private readonly fields: Fields
  private readonly map: Pick<GameMap, 'cover'>
  private readonly send: (plots: number[]) => void
  private readonly now: () => number
  private pause = 0
  private look = 0
  private filling = false

  constructor(
    fields: Fields,
    map: Pick<GameMap, 'cover'>,
    send: (plots: number[]) => void,
    now: () => number = Date.now,
  ) {
    this.fields = fields
    this.map = map
    this.send = send
    this.now = now
    fields.earlier = this
  }

  hear({ plots }: PlotNews) {
    const now = this.now()
    for (let i = 0; i + 4 < plots.length; i += 5) {
      const [x, y, soil, row, age] = plots.slice(i, i + 5)
      if (KEPT[soil])
        this.keep({ x, y, soil: KEPT[soil], row, made: now - age * 1000 })
    }
  }

  worked(x: number, y: number, soil: Soil, row: number) {
    const number = KEPT.indexOf(soil)
    if (number < 0) return
    const u = Math.floor(x / SIDE),
      v = Math.floor(y / SIDE),
      name = `${u},${v}`
    let begun = this.begun.get(name)
    if (begun?.soil !== soil) this.begun.set(name, (begun = { soil, count: 0 }))
    if (++begun.count !== ENOUGH) return
    this.keep({ x: u, y: v, soil, row, made: this.now() })
    this.unsent.push(u, v, number, row)
  }

  /** Call it for every picture. `view` is what the player sees. */
  update(
    seconds: number,
    view: { x: number; y: number; w: number; h: number },
  ) {
    this.pause -= seconds
    if (this.pause <= 0 && this.unsent.length) {
      this.pause = PAUSE
      this.send(this.unsent.splice(0, MOST * 4))
    }
    this.look -= seconds
    if (this.look <= 0) {
      this.look = LOOK
      this.grow()
    }
    if (!this.waiting.size) return
    let left = QUICK
    for (let y = view.y; y < view.y + view.h + TILE; y += TILE)
      for (let x = view.x; x < view.x + view.w + TILE; x += TILE)
        for (const plot of this.waiting.get(key(x, y)) ?? []) {
          if (left-- <= 0) return
          this.show(plot)
        }
  }

  fill(x: number, y: number) {
    if (this.filling || !this.waiting.size) return
    const plot = this.plots.get(
      `${Math.floor(x / SIDE)},${Math.floor(y / SIDE)}`,
    )
    if (plot && !plot.shown) this.show(plot)
  }

  /** A place where such a crop is ripe, as near as possible. */
  ripe(from: { x: number; y: number }, crops: readonly Crop[], most: number) {
    const now = this.now()
    let best: { x: number; y: number } | undefined
    for (const plot of this.plots.values()) {
      if (plot.soil !== 'sown' || now - plot.made < RIPE) continue
      const at = middle(plot),
        far = Math.hypot(at.x - from.x, at.y - from.y)
      if (far >= most || !crops.includes(fruitOf(this.map.cover(at.x, at.y))))
        continue
      best = at
      most = far
    }
    return best
  }

  private keep(plot: Plot) {
    const name = `${plot.x},${plot.y}`,
      old = this.plots.get(name)
    if (old) this.waiting.get(tileOf(old))?.delete(old)
    this.plots.set(name, plot)
    // Work goes on from here, also if it is the same as before.
    if (this.begun.get(name)?.soil !== plot.soil) this.begun.delete(name)
    const tile = tileOf(plot)
    let waiting = this.waiting.get(tile)
    if (!waiting) this.waiting.set(tile, (waiting = new Set()))
    waiting.add(plot)
  }

  /** Brings a square onto the fields, unless it is there already. */
  private show(plot: Plot) {
    const tile = tileOf(plot),
      waiting = this.waiting.get(tile)
    waiting?.delete(plot)
    if (!waiting?.size) this.waiting.delete(tile)
    const at = middle(plot)
    plot.shown = this.looks(plot, this.map.cover(at.x, at.y))
    this.filling = true
    const spots = [...cells(plot)],
      same = (soil: Soil) =>
        plot.soil === 'sown' ? isCrop(soil) : soil === plot.soil,
      // What was seen being worked keeps its exact edges.
      known =
        spots.filter(([x, y]) => same(this.fields.at(x, y).soil)).length >=
        ENOUGH
    for (const [x, y] of spots) {
      const { soil } = this.fields.at(x, y)
      if (known && !same(soil)) continue
      const land = this.map.cover(x, y),
        next = this.looks(plot, land)
      if (soil === next || !isFarmland(land) || !this.fields.open(x, y))
        continue
      this.fields.set(x, y, next, known ? undefined : plot.row)
    }
    this.filling = false
  }

  private looks({ soil, made }: Plot, land: string): Soil {
    return soil === 'sown' ? stage(this.now() - made, fruitOf(land)) : soil
  }

  private grow() {
    const now = this.now()
    for (const [name, plot] of this.plots) {
      const age = now - plot.made,
        crop = plot.soil === 'sown'
      if (age > (crop ? CROP_LIFE : BARE_LIFE)) {
        this.plots.delete(name)
        this.begun.delete(name)
        this.waiting.get(tileOf(plot))?.delete(plot)
        if (!plot.shown) continue
        for (const [x, y] of cells(plot)) {
          const { soil } = this.fields.at(x, y)
          if (crop ? isCrop(soil) : soil === plot.soil)
            this.fields.set(x, y, 'none')
        }
      } else if (crop && plot.shown) {
        const at = middle(plot)
        if (this.looks(plot, this.map.cover(at.x, at.y)) !== plot.shown)
          this.show(plot)
      }
    }
  }
}

const middle = ({ x, y }: Plot) => ({
  x: (x + 0.5) * SIDE,
  y: (y + 0.5) * SIDE,
})
const tileOf = ({ x, y }: Plot) => key(x * SIDE, y * SIDE)
function* cells({ x, y }: Plot): Generator<[number, number]> {
  for (let v = CELL / 2; v < SIDE; v += CELL)
    for (let u = CELL / 2; u < SIDE; u += CELL)
      yield [x * SIDE + u, y * SIDE + v]
}
