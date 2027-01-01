import type { SeasonName } from '../map/art'
import type { GameMap } from '../map/map'
import { type Motion, place, wrap } from '../vehicles/drive'

/** What a machine does to the ground. */
export type Job =
  | 'plough'
  | 'harrow'
  | 'sow'
  | 'spray'
  | 'slurry'
  | 'dung'
  | 'mow'
  | 'rake'
  | 'bale'
  | 'gather'
  | 'reap'
  | 'chop'
  | 'lift'

/** What the soil looks like now; `none` is as the map draws it. */
export const SOILS = [
  'none',
  'ploughed',
  'fine',
  'sown',
  'stubble',
  'mown',
  'green',
  'tall',
  'ripe',
  'corn',
  'beets',
] as const
export type Soil = (typeof SOILS)[number]
/** What grows out of the seed; the others are bare. */
export const isCrop = (soil: Soil) =>
  soil === 'sown' || isGrowing(soil) || isRipe(soil)
const isGrowing = (soil: Soil) => soil === 'green' || soil === 'tall'
const isRipe = (soil: Soil) =>
  soil === 'ripe' || soil === 'corn' || soil === 'beets'
/** What can be brought to a farm; all games number it in the same way. */
export const CROPS = ['grain', 'maize', 'beets', 'grass', 'straw'] as const
export type Crop = (typeof CROPS)[number]
/** What lies on it. */
export const COVERS = [
  'none',
  'straw',
  'laid',
  'swath',
  'slurry',
  'dung',
] as const
export type Cover = (typeof COVERS)[number]

/** The state of a small square of ground. */
export interface Spot {
  soil: Soil
  cover: Cover
}

/** The side of such a square in units, and of a tile of them. */
export const CELL = 2
export const TILE = 128
const N = TILE / CELL
/** Directions of the rows, over half a turn. */
export const ROWS = 32
/** So much of a row makes one bale, in squares. */
const BALE = 700
const MOST_BALES = 120
/** Further than this in one step nobody drives. */
const LEAP = 60

const FARMLAND = ['wheat', 'maize', 'beet', 'furrow'],
  GRASS = ['grass', 'meadow']
export const isFarmland = (land: string) => FARMLAND.includes(land)

/** What grows by itself on the map, and when it is ripe. */
const WILD: Partial<Record<string, readonly SeasonName[]>> = {
  wheat: ['fruehling', 'sommer'],
  maize: ['fruehling', 'sommer'],
  beet: ['fruehling', 'sommer', 'herbst'],
}
export const ripens = (land: string, season: SeasonName) =>
  !!WILD[land]?.includes(season)
/** What the seed becomes on this land. */
export const fruitOf = (land: string): Crop =>
  land === 'maize' ? 'maize' : land === 'beet' ? 'beets' : 'grain'
const RIPE: Partial<Record<Soil, Crop>> = {
  ripe: 'grain',
  corn: 'maize',
  beets: 'beets',
}

/**
 * What the ground is after a machine went over it, or null if it does nothing
 * there. `land` is what the map shows, `across` the way from its middle.
 */
export function worked(
  job: Job,
  { soil, cover }: Spot,
  land: string,
  across: number,
): Spot | null {
  const farm = FARMLAND.includes(land),
    grass = GRASS.includes(land),
    b = Math.abs(across),
    standing = soil === 'none',
    // Crops that still grow are left alone.
    growing = soil === 'sown' || isGrowing(soil)
  switch (job) {
    case 'plough':
      return farm && !growing ? { soil: 'ploughed', cover: 'none' } : null
    case 'harrow':
      return farm && !growing ? { soil: 'fine', cover: 'none' } : null
    case 'sow':
      // Not into crops that still stand.
      return farm && !isCrop(soil) && (!standing || land === 'furrow')
        ? { soil: 'sown', cover: 'none' }
        : null
    case 'slurry':
    case 'dung':
      return farm || grass ? { soil, cover: job } : null
    case 'mow':
      if (!grass) return null
      return { soil: 'mown', cover: Math.abs(b - 25) < 9 ? 'laid' : 'none' }
    case 'rake':
      if (cover !== 'laid' && cover !== 'none') return null
      if (soil !== 'mown') return null
      return { soil, cover: b < 6 ? 'swath' : 'none' }
    case 'bale':
    case 'gather':
      return cover === 'straw' || cover === 'swath' || cover === 'laid'
        ? { soil, cover: 'none' }
        : null
    case 'reap':
      return soil === 'ripe' || (land === 'wheat' && standing)
        ? { soil: 'stubble', cover: b < 6 ? 'straw' : 'none' }
        : null
    case 'chop':
      return soil === 'ripe' ||
        soil === 'corn' ||
        ((land === 'maize' || land === 'wheat') && standing)
        ? { soil: 'stubble', cover: 'none' }
        : null
    case 'lift':
      return soil === 'beets' || (land === 'beet' && standing)
        ? { soil: 'fine', cover: 'none' }
        : null
    case 'spray':
      return null
  }
}

/** The squares of one part of the map. */
export interface Tile {
  /** Its corner, in units. */
  x: number
  y: number
  soil: Uint8Array
  soilRows: Uint8Array
  cover: Uint8Array
  coverRows: Uint8Array
  /** The squares that changed since it was drawn: left, top, right, bottom. */
  dirty: [number, number, number, number] | null
}

export interface Bale {
  x: number
  y: number
  angle: number
  /** Is it straw or hay? */
  crop: 'straw' | 'grass'
}

/** A machine at work. */
export interface Working {
  at: Motion
  job: Job
  along: number
  wide: number
  /** Does this player work with it, not another one? */
  own?: boolean
}

/** What a machine has just done. */
export interface Done {
  at: Motion
  job: Job
  /** So many squares it has changed. */
  count: number
  /** So many of them gave something, and what that was. */
  picked: number
  crop?: Crop
}

/** Knows squares of ground that were worked before, see `Plots`. */
export interface Earlier {
  /** Called before the ground at this place is looked at. */
  fill(x: number, y: number): void
  /** The own player has changed the soil here. */
  worked(x: number, y: number, soil: Soil, row: number): void
}

/** What the machines leave behind on the fields. */
export class Fields {
  readonly tiles = new Map<string, Tile>()
  readonly bales: Bale[] = []
  earlier?: Earlier
  season: SeasonName = 'sommer'
  private readonly map: Pick<GameMap, 'cover' | 'edge'>
  private before = new Map<Motion, [number, number, number]>()
  private readonly picked = new WeakMap<Motion, number>()

  constructor(map: Pick<GameMap, 'cover' | 'edge'>) {
    this.map = map
  }

  /** Call it for every picture with all machines that are down. Returns what each has done. */
  update(machines: Working[]): Done[] {
    const before = this.before,
      all: Done[] = []
    this.before = new Map()
    for (const machine of machines) {
      const { at, along, wide, job, own } = machine,
        [x, y] = place(at, along, 0),
        last = before.get(at)
      this.before.set(at, [x, y, at.angle])
      if (!last) continue
      const dx = x - last[0],
        dy = y - last[1],
        way = Math.hypot(dx, dy)
      if (way > LEAP) continue
      // Backwards nothing works; short ways add up until the next picture.
      if (dx * Math.cos(at.angle) + dy * Math.sin(at.angle) < CELL / 2) {
        if (way < CELL / 2) this.before.set(at, last)
        continue
      }
      const done: Done = { at, job, count: 0, picked: 0 }
      // In a curve the outer end goes further than the middle.
      const half = wide / 2,
        turn = wrap(at.angle - last[2]),
        steps = Math.ceil((way + Math.abs(turn) * half) / (CELL * 0.6))
      for (let i = 1; i <= steps; i++) {
        const part = i / steps,
          angle = last[2] + turn * part,
          c = Math.cos(angle),
          s = Math.sin(angle)
        for (let b = -half; b <= half; b += CELL * 0.6) {
          this.touch(
            done,
            last[0] + dx * part - s * b,
            last[1] + dy * part + c * b,
            b,
            angle,
            own,
          )
        }
      }
      if (job === 'bale') this.press(at, done.count, done.crop === 'grass')
      if (done.count) all.push(done)
    }
    return all
  }

  /** The state of the ground at a place, in units. */
  at(x: number, y: number): Spot {
    this.earlier?.fill(x, y)
    const tile = this.tiles.get(key(x, y)),
      i = index(x, y)
    return tile
      ? { soil: SOILS[tile.soil[i]], cover: COVERS[tile.cover[i]] }
      : { soil: 'none', cover: 'none' }
  }

  /** A vehicle rolls bales out of its way. */
  push(at: Motion, length: number, width: number) {
    const c = Math.cos(at.angle),
      s = Math.sin(at.angle)
    for (const bale of this.bales) {
      const dx = bale.x - at.x,
        dy = bale.y - at.y,
        a = dx * c + dy * s,
        b = dy * c - dx * s,
        deep = length / 2 + 6 - Math.abs(a),
        side = width / 2 + 6 - Math.abs(b)
      if (deep <= 0 || side <= 0) continue
      const [u, v] =
        deep < side
          ? [Math.sign(a || 1) * deep, 0]
          : [0, Math.sign(b || 1) * side]
      bale.x += u * c - v * s
      bale.y += u * s + v * c
    }
  }

  /** Is this the open ground of a field? Roads, paths and water stay as they are. */
  open(x: number, y: number) {
    for (const k of [0, 1, 2] as const)
      if (this.map.edge(k, x, y) < 2) return false
    return true
  }

  /** Changes the ground at a place without a machine. */
  set(x: number, y: number, soil: Soil, row?: number) {
    const tile = this.tile(x, y),
      i = index(x, y)
    tile.soil[i] = SOILS.indexOf(soil)
    if (row !== undefined) tile.soilRows[i] = row
    tile.cover[i] = 0
    spoil(tile, i)
  }

  private touch(
    done: Done,
    x: number,
    y: number,
    b: number,
    angle: number,
    own?: boolean,
  ) {
    const spot = this.at(x, y),
      land = this.map.cover(x, y),
      next = worked(done.job, spot, land, b)
    if (!next || (next.soil === spot.soil && next.cover === spot.cover)) return
    if (!this.open(x, y)) return
    const i = index(x, y),
      row = Math.round((angle / Math.PI) * ROWS + ROWS * 4) % ROWS,
      tile = this.tile(x, y)
    if (next.soil !== spot.soil) {
      tile.soil[i] = SOILS.indexOf(next.soil)
      tile.soilRows[i] = row
      if (own) this.earlier?.worked(x, y, next.soil, row)
    }
    if (next.cover !== spot.cover) {
      tile.cover[i] = COVERS.indexOf(next.cover)
      tile.coverRows[i] = row
    }
    spoil(tile, i)
    done.count++
    const crop = this.yields(done.job, spot, land)
    if (!crop) return
    done.picked++
    done.crop = crop
  }

  /** What a machine gets from the ground. */
  private yields(job: Job, { soil, cover }: Spot, land: string) {
    if (job === 'gather' || job === 'bale')
      return cover === 'straw' ? 'straw' : 'grass'
    if (job !== 'reap' && job !== 'chop' && job !== 'lift') return undefined
    return soil === 'none' && ripens(land, this.season)
      ? fruitOf(land)
      : RIPE[soil]
  }

  private tile(x: number, y: number): Tile {
    const name = key(x, y)
    let tile = this.tiles.get(name)
    if (!tile)
      this.tiles.set(
        name,
        (tile = {
          x: Math.floor(x / TILE) * TILE,
          y: Math.floor(y / TILE) * TILE,
          soil: new Uint8Array(N * N),
          soilRows: new Uint8Array(N * N),
          cover: new Uint8Array(N * N),
          coverRows: new Uint8Array(N * N),
          dirty: null,
        }),
      )
    return tile
  }

  private press(at: Motion, count: number, hay: boolean) {
    const sum = (this.picked.get(at) ?? 0) + count
    this.picked.set(at, sum % BALE)
    if (sum < BALE) return
    const [x, y] = place(at, -30, 0)
    this.bales.push({ x, y, angle: at.angle, crop: hay ? 'grass' : 'straw' })
    if (this.bales.length > MOST_BALES) this.bales.shift()
  }
}

/** This square of the tile has to be drawn again. */
function spoil(tile: Tile, i: number) {
  const u = i % N,
    v = (i / N) | 0,
    d = tile.dirty
  tile.dirty = d
    ? [
        Math.min(d[0], u),
        Math.min(d[1], v),
        Math.max(d[2], u + 1),
        Math.max(d[3], v + 1),
      ]
    : [u, v, u + 1, v + 1]
}

export const key = (x: number, y: number) =>
  `${Math.floor(x / TILE)},${Math.floor(y / TILE)}`
const index = (x: number, y: number) =>
  (Math.floor(y / CELL) & (N - 1)) * N + (Math.floor(x / CELL) & (N - 1))
