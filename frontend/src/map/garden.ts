import { hash, noise } from './art'
import { SMALL } from './decor'
import { doorsOf } from './houses'
import { type GameMap, M } from './map'

// Decides where the gardens have beds: along fences and hedges, at the walls of the houses
// and in the lawn. Those of the parks are on the map. It follows from the map alone, as does what grows in them (flora.ts).

/** `wall` is for low plants, because of the windows above it. */
export type BedKind = 'wall' | 'border' | 'island'

interface Bed {
  kind: BedKind
  /** A line, and how far the bed reaches around it. */
  ax: number
  ay: number
  bx: number
  by: number
  r: number
}

/** Units of the squares by which beds and things are looked up. */
const CELL = 32
/** So many squares along each side are laid out together, as soon as somebody asks for one. */
const BLOCK = 16
/** No bed reaches further than this from the barrier, the wall or the middle it belongs to. */
const ROOM = 40
/** There is at most one bed in the lawn in each square of this size. */
const STEP = 56
/** The distance to a bed that is not near. */
const FAR = 99
/** Beds beside a barrier or a wall consist of pieces of this length. */
const PIECE = 8
const BORDERED = new Set([
  'hedge',
  'fence',
  'mesh',
  'white',
  'low_wall',
  'pencils',
])
/** Between these, beds may lie. */
const WILD = new Set(['tree', 'spruce', 'bush', 'blossom', 'hydrangea', 'box'])

/** What a bed is laid along, before it is known whether there is room for it. */
type Source = (block: Block) => void

interface Block {
  cells: Map<number, Bed[]>
  /** Its first square. */
  u: number
  v: number
}

/**
 * The beds are laid out in blocks, only where somebody asks for them: in the whole village
 * that would take as long as everything else that is asked about a map.
 */
export class Gardens {
  /** The beds along barriers and walls, and below those with all others. */
  private readonly fixed = new Map<number, Block>()
  private readonly blocks = new Map<number, Block>()
  private readonly sources = new Map<number, Source[]>()
  private readonly lawns = new Map<number, Bed | null>()
  private readonly things = new Map<number, [x: number, y: number][]>()
  /** Things that stand between the flowers */
  private readonly small = new Map<number, [x: number, y: number][]>()
  private readonly map: GameMap

  constructor(map: GameMap) {
    this.map = map
    const { world } = map
    for (const [kind, x, y] of world.things)
      if (!WILD.has(kind) && map.homely(x, y))
        push(SMALL.has(kind) ? this.small : this.things, key(x * M, y * M), [
          x * M,
          y * M,
        ])
    world.barriers.forEach(([kind, line], n) => {
      if (!BORDERED.has(kind) || hash(n, 1, 131) > 0.8) return
      const r = 5.5 + hash(n, 2, 131) * 3
      for (let i = 1; i < line.length; i++) {
        const [ax, ay] = line[i - 1],
          [bx, by] = line[i]
        this.plan(ax * M, ay * M, bx * M, by * M, (block) => {
          for (const side of [-1, 1])
            this.beside(block, line[i - 1], line[i], side * (r + 1), r)
        })
      }
    })
    world.buildings.forEach((b, n) => {
      if (b.form !== 'haus') return
      const left = b.x * M,
        right = left + b.w * M,
        foot = (b.y + b.h) * M
      this.plan(left, b.y * M, right, foot, (block) => {
        // On the side of the garden, all doors are in the same places.
        const doors = doorsOf(b)
        if (hash(n, 3, 131) < 0.8)
          for (let x = left + 5; x < right - 4; x += PIECE)
            if (doors.every((d) => Math.abs(left + d - x) > 17))
              this.lay(block, 'wall', x, foot + 6, x + PIECE / 2, foot + 6, 5)
        for (const [x, side] of [
          [left - 9, 4],
          [right + 9, 5],
        ])
          if (hash(n, side, 131) < 0.5)
            for (let y = b.y * M + 8; y < foot - 4; y += PIECE)
              this.lay(block, 'border', x, y, x, y + PIECE / 2, 6)
      })
    })
  }

  /** Notes in which blocks something between these corners may have beds. */
  private plan(ax: number, ay: number, bx: number, by: number, source: Source) {
    const side = CELL * BLOCK,
      block = (n: number) => Math.floor(n / side)
    for (
      let v = block(Math.min(ay, by) - ROOM);
      v <= block(Math.max(ay, by) + ROOM);
      v++
    )
      for (
        let u = block(Math.min(ax, bx) - ROOM);
        u <= block(Math.max(ax, bx) + ROOM);
        u++
      )
        push(this.sources, v * WIDEST + u, source)
  }

  /** The block of a place with its beds along barriers and walls. */
  private bordersAt(x: number, y: number): Block {
    const u = Math.floor(x / CELL / BLOCK),
      v = Math.floor(y / CELL / BLOCK),
      at = v * WIDEST + u
    let block = this.fixed.get(at)
    if (!block) {
      block = { cells: new Map(), u: u * BLOCK, v: v * BLOCK }
      this.fixed.set(at, block)
      for (const source of this.sources.get(at) ?? []) source(block)
    }
    return block
  }

  /** All beds that reach into the square of a place. */
  private bedsAt(x: number, y: number): readonly Bed[] | undefined {
    const at =
      Math.floor(y / CELL / BLOCK) * WIDEST + Math.floor(x / CELL / BLOCK)
    let block = this.blocks.get(at)
    if (!block) {
      const { cells, u, v } = this.bordersAt(x, y)
      // Only beds along barriers and walls keep those in the lawn away.
      block = {
        cells: new Map([...cells].map(([at, beds]) => [at, [...beds]])),
        u,
        v,
      }
      this.blocks.set(at, block)
      const first = (n: number) => Math.floor((n * CELL - ROOM) / STEP) - 1,
        last = (n: number) => Math.floor(((n + BLOCK) * CELL + ROOM) / STEP)
      for (let j = first(v); j <= last(v); j++)
        for (let i = first(u); i <= last(u); i++) {
          const bed = this.island(i, j)
          if (bed) add(block, bed)
        }
      // Those of the parks are laid out by hand.
      for (const [ax, ay, bx, by, r] of this.map.world.beds ?? [])
        add(block, {
          kind: 'border',
          ax: ax * M,
          ay: ay * M,
          bx: bx * M,
          by: by * M,
          r: r * M,
        })
    }
    return block.cells.get(key(x, y))
  }

  /** The bed in the lawn in a square of seven metres, if there is one. */
  private island(u: number, v: number): Bed | null {
    const at = v * WIDEST + u
    let bed = this.lawns.get(at)
    if (bed === undefined) this.lawns.set(at, (bed = this.dig(u, v)))
    return bed
  }

  private dig(u: number, v: number): Bed | null {
    const { map } = this
    if (
      v < 0 ||
      v * STEP >= map.H * M ||
      u < Math.floor((map.left * M) / STEP) ||
      u * STEP >= map.right * M ||
      hash(u, v, 132) > 0.5
    )
      return null
    const x = (u + 0.2 + hash(u, v, 133) * 0.6) * STEP,
      y = (v + 0.2 + hash(u, v, 134) * 0.6) * STEP,
      long = 3 + hash(u, v, 135) * 9,
      rise = (hash(u, v, 136) - 0.5) * 7,
      r = 6 + hash(u, v, 137) * 3
    if (!map.homely(x / M, y / M)) return null
    // Those before it, in rows from the north, have been there first.
    const others = (this.bordersAt(x, y).cells.get(key(x, y)) ?? []).concat(
      [
        [u - 1, v - 1],
        [u, v - 1],
        [u + 1, v - 1],
        [u - 1, v],
      ].flatMap(([a, b]) => {
        const bed = this.island(a, b)
        return bed && covers(bed, x, y) ? [bed] : []
      }),
    )
    if (
      frayed(nearest(others, x, y)[0], x, y) <= 26 ||
      ![-1, 0, 1].every((s) =>
        [-1, 1].every((t) =>
          this.free(x + s * (long + r), y + t * (r + 3), 20),
        ),
      )
    )
      return null
    return {
      kind: 'island',
      ax: x - long,
      ay: y - rise,
      bx: x + long,
      by: y + rise,
      r,
    }
  }

  private beside(
    block: Block,
    [ax, ay]: readonly number[],
    [bx, by]: readonly number[],
    off: number,
    r: number,
  ) {
    const long = Math.hypot(bx - ax, by - ay) * M,
      u = ((bx - ax) * M) / long,
      v = ((by - ay) * M) / long,
      x = ax * M - v * off,
      y = ay * M + u * off
    for (let t = 0; t < long; t += PIECE) {
      const end = Math.min(t + PIECE, long)
      this.lay(
        block,
        'border',
        x + u * t,
        y + v * t,
        x + u * end,
        y + v * end,
        r,
      )
    }
  }

  private lay(
    block: Block,
    kind: BedKind,
    ax: number,
    ay: number,
    bx: number,
    by: number,
    r: number,
  ) {
    const bed = { kind, ax, ay, bx, by, r }
    if (inside(block, bed) && this.free((ax + bx) / 2, (ay + by) / 2, 15))
      add(block, bed)
  }

  /** Is this place lawn, away from ways and from what stands in the garden? */
  private free(x: number, y: number, room: number) {
    const { map } = this
    if (
      !map.homely(x / M, y / M) ||
      map.cover(x, y) !== 'grass' ||
      map.paved(x, y) < 11 ||
      map.dirt(x, y) < 9 ||
      map.walk(x, y) < 11 ||
      map.water(x, y) < 26 ||
      map.onRails(x, y) ||
      map.built(x, y)
    )
      return false
    for (const [dx, dy] of [
      [-room, -room],
      [room, -room],
      [-room, room],
      [room, room],
    ])
      for (const [a, b] of this.things.get(key(x + dx, y + dy)) ?? [])
        // Things are drawn upwards from their foot.
        if (Math.abs(a - x) < room + 4 && y > b - room - 6 && y < b + room)
          return false
    return true
  }

  /** Would a plant here hide a small thing behind it? */
  hides(x: number, y: number) {
    for (const [dx, dy] of [
      [-9, 0],
      [9, 0],
      [-9, -15],
      [9, -15],
    ])
      for (const [a, b] of this.small.get(key(x + dx, y + dy)) ?? [])
        if (Math.abs(a - x) < 9 && y > b - 3 && y < b + 15) return true
    return false
  }

  /** Is there a bed anywhere around? Quicker than the others. */
  near(x: number, y: number) {
    return !!this.bedsAt(x, y)
  }

  /** Units to the edge of the nearest bed, less than 0 inside it. */
  edge(x: number, y: number) {
    return frayed(nearest(this.bedsAt(x, y), x, y)[0], x, y)
  }

  /** In which kind of bed is this place? */
  bed(x: number, y: number): BedKind | null {
    return this.edge(x, y) < 0 ? nearest(this.bedsAt(x, y), x, y)[1] : null
  }
}

/** More squares than lie beside each other on any map. */
const WIDEST = 10_000

const key = (x: number, y: number) =>
  Math.floor(y / CELL) * WIDEST + Math.floor(x / CELL)

/** The squares into which a bed reaches: the first and the last column, and the same for the rows. */
function squaresOf({ ax, ay, bx, by, r }: Bed) {
  const at = (n: number) => Math.floor(n / CELL),
    far = r + 6
  return [
    at(Math.min(ax, bx) - far),
    at(Math.max(ax, bx) + far),
    at(Math.min(ay, by) - far),
    at(Math.max(ay, by) + far),
  ]
}

function covers(bed: Bed, x: number, y: number) {
  const [left, right, top, bottom] = squaresOf(bed),
    u = Math.floor(x / CELL),
    v = Math.floor(y / CELL)
  return u >= left && u <= right && v >= top && v <= bottom
}

function inside({ u, v }: Block, bed: Bed) {
  const [left, right, top, bottom] = squaresOf(bed)
  return right >= u && left < u + BLOCK && bottom >= v && top < v + BLOCK
}

/** Notes a bed in the squares of a block that it reaches. */
function add({ cells, u, v }: Block, bed: Bed) {
  const [left, right, top, bottom] = squaresOf(bed)
  for (let j = Math.max(v, top); j <= Math.min(v + BLOCK - 1, bottom); j++)
    for (let i = Math.max(u, left); i <= Math.min(u + BLOCK - 1, right); i++)
      push(cells, j * WIDEST + i, bed)
}

/** The nearest of these beds and how far its edge is, less than 0 inside it. */
function nearest(
  beds: readonly Bed[] | undefined,
  x: number,
  y: number,
): [number, BedKind] {
  let best = FAR,
    kind: BedKind = 'island'
  for (const bed of beds ?? []) {
    const u = bed.bx - bed.ax,
      v = bed.by - bed.ay,
      t = Math.max(
        0,
        Math.min(
          1,
          ((x - bed.ax) * u + (y - bed.ay) * v) / (u * u + v * v || 1),
        ),
      ),
      d = Math.hypot(x - bed.ax - u * t, y - bed.ay - v * t) - bed.r
    if (d < best) {
      best = d
      kind = bed.kind
    }
  }
  return [best, kind]
}

/** The edges of the beds are not quite even. */
const frayed = (d: number, x: number, y: number) =>
  d === FAR ? d : d + (noise(x, y, 13, 138) - 0.5) * 4

function push<T>(all: Map<number, T[]>, at: number, one: T) {
  const list = all.get(at)
  if (list) list.push(one)
  else all.set(at, [one])
}
