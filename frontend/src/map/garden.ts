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

export class Gardens {
  private readonly cells = new Map<number, Bed[]>()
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
      for (let i = 1; i < line.length; i++)
        for (const side of [-1, 1])
          this.beside(line[i - 1], line[i], side * (r + 1), r)
    })
    world.buildings.forEach((b, n) => {
      if (b.form !== 'haus') return
      const left = b.x * M,
        right = left + b.w * M,
        foot = (b.y + b.h) * M,
        // On the side of the garden, all doors are in the same places.
        doors = doorsOf(b)
      if (hash(n, 3, 131) < 0.8)
        for (let x = left + 5; x < right - 4; x += PIECE)
          if (doors.every((d) => Math.abs(left + d - x) > 17))
            this.lay('wall', x, foot + 6, x + PIECE / 2, foot + 6, 5)
      for (const [x, side] of [
        [left - 9, 4],
        [right + 9, 5],
      ])
        if (hash(n, side, 131) < 0.5)
          for (let y = b.y * M + 8; y < foot - 4; y += PIECE)
            this.lay('border', x, y, x, y + PIECE / 2, 6)
    })
    this.islands()
    // Those of the parks are laid out by hand.
    for (const [ax, ay, bx, by, r] of world.beds ?? [])
      this.add({
        kind: 'border',
        ax: ax * M,
        ay: ay * M,
        bx: bx * M,
        by: by * M,
        r: r * M,
      })
  }

  /** Beds in the lawn, at most one in each square of seven metres */
  private islands() {
    const step = 56,
      { map } = this
    for (let v = 0; v * step < map.H * M; v++)
      for (
        let u = Math.floor((map.left * M) / step);
        u * step < map.right * M;
        u++
      ) {
        if (hash(u, v, 132) > 0.5) continue
        const x = (u + 0.2 + hash(u, v, 133) * 0.6) * step,
          y = (v + 0.2 + hash(u, v, 134) * 0.6) * step,
          long = 3 + hash(u, v, 135) * 9,
          rise = (hash(u, v, 136) - 0.5) * 7,
          r = 6 + hash(u, v, 137) * 3
        if (
          map.homely(x / M, y / M) &&
          this.edge(x, y) > 26 &&
          [-1, 0, 1].every((s) =>
            [-1, 1].every((t) =>
              this.free(x + s * (long + r), y + t * (r + 3), 20),
            ),
          )
        )
          this.add({
            kind: 'island',
            ax: x - long,
            ay: y - rise,
            bx: x + long,
            by: y + rise,
            r,
          })
      }
  }

  private beside(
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
      this.lay('border', x + u * t, y + v * t, x + u * end, y + v * end, r)
    }
  }

  private lay(
    kind: BedKind,
    ax: number,
    ay: number,
    bx: number,
    by: number,
    r: number,
  ) {
    if (this.free((ax + bx) / 2, (ay + by) / 2, 15))
      this.add({ kind, ax, ay, bx, by, r })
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

  private add(bed: Bed) {
    const { ax, ay, bx, by } = bed,
      r = bed.r + 6
    for (
      let v = Math.floor((Math.min(ay, by) - r) / CELL);
      v * CELL <= Math.max(ay, by) + r;
      v++
    )
      for (
        let u = Math.floor((Math.min(ax, bx) - r) / CELL);
        u * CELL <= Math.max(ax, bx) + r;
        u++
      )
        push(this.cells, v * 1000 + u, bed)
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
    return this.cells.has(key(x, y))
  }

  /** The nearest bed and how far its edge is, less than 0 inside it. */
  private nearest(x: number, y: number): [number, BedKind] {
    let best = FAR,
      kind: BedKind = 'island'
    for (const bed of this.cells.get(key(x, y)) ?? []) {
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

  /** Units to the edge of the nearest bed, less than 0 inside it. */
  edge(x: number, y: number) {
    const [d] = this.nearest(x, y)
    return d === FAR ? d : d + (noise(x, y, 13, 138) - 0.5) * 4
  }

  /** In which kind of bed is this place? */
  bed(x: number, y: number): BedKind | null {
    return this.edge(x, y) < 0 ? this.nearest(x, y)[1] : null
  }
}

const key = (x: number, y: number) =>
  Math.floor(y / CELL) * 1000 + Math.floor(x / CELL)

function push<T>(all: Map<number, T[]>, at: number, one: T) {
  const list = all.get(at)
  if (list) list.push(one)
  else all.set(at, [one])
}
