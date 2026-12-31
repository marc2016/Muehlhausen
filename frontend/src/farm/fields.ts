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
] as const
export type Soil = (typeof SOILS)[number]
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
    standing = soil === 'none'
  switch (job) {
    case 'plough':
      return farm ? { soil: 'ploughed', cover: 'none' } : null
    case 'harrow':
      return farm ? { soil: 'fine', cover: 'none' } : null
    case 'sow':
      // Not into crops that still stand.
      return farm && (!standing || land === 'furrow')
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
      return land === 'wheat' && standing
        ? { soil: 'stubble', cover: b < 6 ? 'straw' : 'none' }
        : null
    case 'chop':
      return (land === 'maize' || land === 'wheat') && standing
        ? { soil: 'stubble', cover: 'none' }
        : null
    case 'lift':
      return land === 'beet' && standing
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
}

/** A machine at work. */
export interface Working {
  at: Motion
  job: Job
  along: number
  wide: number
}

/** What the machines leave behind on the fields, until the game ends. */
export class Fields {
  readonly tiles = new Map<string, Tile>()
  readonly bales: Bale[] = []
  private readonly map: Pick<GameMap, 'cover' | 'edge'>
  private before = new Map<Motion, [number, number, number]>()
  private readonly picked = new WeakMap<Motion, number>()

  constructor(map: Pick<GameMap, 'cover' | 'edge'>) {
    this.map = map
  }

  /** Call it for every picture with all machines that are down. */
  update(machines: Working[]) {
    const before = this.before
    this.before = new Map()
    for (const machine of machines) {
      const { at, along, wide, job } = machine,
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
      let count = 0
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
          if (
            this.touch(
              job,
              last[0] + dx * part - s * b,
              last[1] + dy * part + c * b,
              b,
              angle,
            )
          )
            count++
        }
      }
      if (job === 'bale') this.press(at, count)
    }
  }

  /** The state of the ground at a place, in units. */
  at(x: number, y: number): Spot {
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

  private touch(job: Job, x: number, y: number, b: number, angle: number) {
    const spot = this.at(x, y),
      next = worked(job, spot, this.map.cover(x, y), b)
    if (!next || (next.soil === spot.soil && next.cover === spot.cover))
      return false
    // Roads, paths and water stay as they are.
    for (const k of [0, 1, 2, 3]) if (this.map.edge(k, x, y) < 2) return false
    const name = key(x, y),
      i = index(x, y),
      row = Math.round((angle / Math.PI) * ROWS + ROWS * 4) % ROWS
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
    if (next.soil !== spot.soil) {
      tile.soil[i] = SOILS.indexOf(next.soil)
      tile.soilRows[i] = row
    }
    if (next.cover !== spot.cover) {
      tile.cover[i] = COVERS.indexOf(next.cover)
      tile.coverRows[i] = row
    }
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
    return true
  }

  private press(at: Motion, count: number) {
    const sum = (this.picked.get(at) ?? 0) + count
    this.picked.set(at, sum % BALE)
    if (sum < BALE) return
    const [x, y] = place(at, -30, 0)
    this.bales.push({ x, y, angle: at.angle })
    if (this.bales.length > MOST_BALES) this.bales.shift()
  }
}

const key = (x: number, y: number) =>
  `${Math.floor(x / TILE)},${Math.floor(y / TILE)}`
const index = (x: number, y: number) =>
  (Math.floor(y / CELL) & (N - 1)) * N + (Math.floor(x / CELL) & (N - 1))
