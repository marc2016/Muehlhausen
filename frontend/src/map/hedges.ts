// Hedges grow as one plant: the leaves of a whole hedge are laid out along its line first, and the
// pieces that stand on the map are cut out of it. So no piece shows where it ends.
import {
  ofYear,
  hash,
  mix,
  mk,
  noise,
  pixels,
  type SeasonName,
  type YearSeason,
  tufts,
} from './art'

type Point = [number, number]
interface Kind {
  /** How high it grows, and how much it goes up and down, in units. */
  high: number
  uneven: number
  /** Half of its thickness. */
  wide: number
  /** Dark, middle, light and brightest leaves in each season; snow comes on top. */
  leaves: Record<YearSeason, string[]>
  /** Flowers, for the seasons that have them. */
  flowers?: Partial<Record<YearSeason, string[]>>
}
const EVERGREEN = ['#1f5a30', '#2f7a3a', '#469647', '#79bd58']
/** Hedges as they grow in German gardens; all but the last are cut. */
export const HEDGES: Record<string, Kind> = {
  hornbeam: {
    high: 13,
    uneven: 3,
    wide: 5,
    leaves: {
      fruehling: ['#3f8a35', '#58a83c', '#7cc64a', '#a8e066'],
      sommer: ['#2a6f34', '#3b893b', '#58a644', '#88cb55'],
      herbst: ['#7a4a1e', '#a86a26', '#cf9434', '#ecc05a'],
      // It keeps its dry leaves until spring.
      winter: ['#6b4a34', '#8a6443', '#a98058', '#c49d72'],
    },
  },
  privet: {
    high: 12,
    uneven: 2.5,
    wide: 4.8,
    leaves: {
      fruehling: ['#2f7a3a', '#459443', '#66b04c', '#98d163'],
      sommer: ['#23632f', '#34803a', '#4e9c44', '#80c055'],
      herbst: ['#5c6428', '#7d8434', '#a09f44', '#c9bd5c'],
      winter: ['#3f5238', '#566b45', '#718457', '#8f9f70'],
    },
  },
  yew: {
    high: 14.5,
    uneven: 3,
    wide: 5.2,
    leaves: {
      fruehling: ['#1d5035', '#2b6b40', '#3f864c', '#6bab60'],
      sommer: ['#1b4a32', '#28643c', '#3a7d47', '#63a259'],
      herbst: ['#1f4a30', '#2f6339', '#467a44', '#729c57'],
      winter: ['#22473a', '#305e49', '#46775a', '#6a9674'],
    },
  },
  laurel: {
    high: 13,
    uneven: 4.5,
    wide: 5.5,
    leaves: {
      fruehling: ['#2a7436', '#3c9040', '#58ac48', '#9ad864'],
      sommer: EVERGREEN,
      herbst: ['#2b5c30', '#3e783a', '#5a9248', '#8ab65a'],
      winter: ['#28533c', '#386c4a', '#50865a', '#7aa878'],
    },
    flowers: { fruehling: ['#fffbe8', '#f1ecc8'] },
  },
  shrubs: {
    high: 12.5,
    uneven: 7,
    wide: 5.2,
    leaves: {
      fruehling: ['#4a8f38', '#65aa40', '#88c74e', '#b2e36c'],
      sommer: ['#2e7836', '#44963b', '#66b445', '#9cd658'],
      herbst: ['#8f3f22', '#b8602a', '#dc8c36', '#f6bd57'],
      winter: ['#5a4a42', '#756257', '#927d6e', '#ab9786'],
    },
    flowers: {
      fruehling: ['#ffe14d', '#ffd028', '#fff09a'],
      sommer: ['#ffffff', '#f7a8c4', '#fbd3e0'],
    },
  },
}
const NAMES = Object.keys(HEDGES)

/** A clump of leaves: its middle on the picture and its radius, in units. */
export interface Clump {
  x: number
  y: number
  r: number
  /** Clumps at the foot get less light. */
  low: boolean
}
interface Plant {
  kind: string
  clumps: Clump[]
}
/** The part of a hedge that stands between two points on the ground. */
export interface Piece {
  plant: Plant
  own: Clump[]
  from: Point
  to: Point
}

/** The distance between two clumps along the hedge, in units. */
const STEP = 2.5

/** Ends of hedges that are closer than this meet, in units. */
const NEAR = 14

/** Hedges whose ends meet, in units, are one plant of one kind. */
function together(lines: Point[][]) {
  const group = lines.map((_, i) => i),
    root = (i: number): number => (group[i] === i ? i : root(group[i])),
    ends = lines.map((l) => [l[0], l[l.length - 1]]),
    // There are thousands of hedges, so only those with an end close by are compared.
    squares = new Map<string, number[]>(),
    square = (n: number) => Math.floor(n / NEAR)
  for (let i = 0; i < lines.length; i++) {
    const close = new Set<number>()
    for (const [x, y] of ends[i])
      for (const u of [-1, 0, 1])
        for (const v of [-1, 0, 1])
          for (const j of squares.get(`${square(x) + u},${square(y) + v}`) ??
            [])
            close.add(j)
    for (const [x, y] of ends[i]) {
      const key = `${square(x)},${square(y)}`,
        there = squares.get(key)
      if (there) there.push(i)
      else squares.set(key, [i])
    }
    for (const j of [...close].sort((a, b) => a - b))
      if (
        ends[i].some((a) =>
          ends[j].some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < NEAR),
        )
      )
        group[root(i)] = root(j)
  }
  return lines.map((_, i) => root(i))
}

/** Lays out hedges along their lines, in units, with one piece between every two points. */
export function grow(lines: Point[][]): Piece[][] {
  const plants = new Map<number, Plant>()
  const roots = together(lines)
  return lines.map((line, i) => {
    let plant = plants.get(roots[i])
    if (!plant) {
      const [x, y] = lines[roots[i]][0]
      plant = {
        kind: NAMES[Math.floor(hash(x, y, 311) * NAMES.length)],
        clumps: [],
      }
      plants.set(roots[i], plant)
    }
    const { high, uneven, wide } = HEDGES[plant.kind]
    return line.slice(1).map((to, k) => {
      const from = line[k],
        own: Clump[] = [],
        last = k === line.length - 2,
        n = Math.max(
          1,
          Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / STEP),
        )
      for (let s = 0; s < (last ? n + 1 : n); s++) {
        const x = from[0] + ((to[0] - from[0]) * s) / n,
          y = from[1] + ((to[1] - from[1]) * s) / n,
          // Long waves from cutting by hand, and single shoots.
          wave = noise(x, y, 26, 312) - 0.5,
          shoot = hash(x * 2, y * 2, 313) - 0.5,
          h = high + uneven * (wave * 1.3 + shoot * 0.5),
          bulge = noise(x, y, 14, 314) - 0.5,
          r = wide * (1 + bulge * 0.07 * uneven)
        own.push(
          { x, y: y - r * 0.75, r, low: true },
          { x, y: y - h + r, r: r * 0.98, low: false },
        )
      }
      plant.clumps.push(...own)
      return { plant, own, from, to }
    })
  })
}

/** How much light the leaves at a place get, or null where none are. */
function lightAt(clumps: Clump[], x: number, y: number, rag: number) {
  let light: number | null = null
  for (const c of clumps) {
    const dx = (x - c.x) / c.r,
      dy = (y - c.y) / c.r,
      q = 1 - dx * dx - dy * dy + rag
    if (q <= 0) continue
    const l = (-dx * 0.4 - dy * 0.9) * 0.6 + q * 0.2 + (c.low ? -0.16 : 0.08)
    if (light === null || l > light) light = l
  }
  return light
}

/** How far a place is up on top of the hedge, where snow stays: 1 in the middle, 0 at the rim. */
const cover = (clumps: Clump[], x: number, y: number) =>
  Math.max(
    ...clumps.map((c) =>
      c.low
        ? -1
        : 1 -
          ((x - c.x) / c.r) ** 2 -
          ((y - c.y + c.r * 0.5) / (c.r * 0.6)) ** 2,
    ),
  )

/** Draws a piece; x and y are the place of its `from` in the picture. */
export function hedge({ plant, own, from }: Piece, season: SeasonName) {
  const reach = 8,
    x0 = Math.floor(Math.min(...own.map((c) => c.x)) - reach),
    y0 = Math.floor(Math.min(...own.map((c) => c.y)) - reach),
    w = Math.ceil(Math.max(...own.map((c) => c.x)) + reach) - x0,
    h = Math.ceil(Math.max(...own.map((c) => c.y)) + reach) - y0,
    // The neighbours count too: they give the same leaves and no edge at the cut.
    near = plant.clumps.filter(
      (c) =>
        c.x > x0 - reach &&
        c.x < x0 + w + reach &&
        c.y > y0 - reach &&
        c.y < y0 + h + reach,
    ),
    kind = HEDGES[plant.kind],
    p = kind.leaves[ofYear(season)],
    flowers = kind.flowers?.[ofYear(season)],
    winter = season === 'winter',
    shades = [
      mix(p[0], '#102018', 0.35),
      p[0],
      mix(p[0], p[1], 0.5),
      p[1],
      mix(p[1], p[2], 0.5),
      p[2],
      p[3],
    ],
    edge = mix(p[0], '#101c18', 0.6),
    leaves = tufts(
      x0 * 2,
      y0 * 2,
      w * 2,
      h * 2,
      5,
      320,
      (x, y) => (hash(x, y, 321) - 0.5) * 0.3,
    ),
    [c, g] = mk(w, h)
  // All noise uses the place on the map, so that it goes on in the next piece.
  const rag = (X: number, Y: number) =>
    (hash(X >> 1, Y >> 1, 315) - 0.5) * 0.24 + (noise(X, Y, 7, 316) - 0.5) * 0.4
  const at = (clumps: Clump[], X: number, Y: number) =>
    lightAt(clumps, X / 2, Y / 2, rag(X, Y))
  pixels(g, 0, 0, w, h, (i, j) => {
    const X = i + x0 * 2,
      Y = j + y0 * 2
    if (at(own, X, Y) === null) {
      const beside = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([a, b]) => at(own, X + a, Y + b) !== null)
      return beside && at(near, X, Y) === null ? edge : null
    }
    const light = at(near, X, Y)!
    if (winter) {
      const snow = cover(near, X / 2, Y / 2) + (noise(X, Y, 6, 317) - 0.5) * 0.7
      if (snow > 0.3) return snow > 0.5 ? '#ffffff' : '#dbe7f4'
    }
    // Flowers stand in rows that are not seen, because most places stay empty.
    const row = Math.floor(Y / 5),
      a = X + (row & 1) * 3,
      tuft = Math.floor(a / 6),
      u = a - tuft * 6,
      v = Y - row * 5
    if (
      flowers &&
      hash(tuft, row, 318) < 0.2 &&
      u > 1 &&
      u < 4 &&
      v > 0 &&
      v < 3
    )
      return flowers[Math.floor(hash(tuft, row, 319) * flowers.length)]
    const o = j * w * 2 + i,
      l =
        light +
        (noise(X, Y, 13, 320) - 0.5) * 0.5 +
        (leaves.light[leaves.of[o]] ?? 0) +
        leaves.shade[o] +
        (hash(X, Y, 322) - 0.5) * 0.12
    return shades[Math.max(0, Math.min(6, Math.round((l + 0.5) * 5.2)))]
  })
  return { c, x: from[0] - x0, y: from[1] - y0 }
}
