// Walls stand as one body: every point of a picture asks the whole wall what is seen there, and the
// pieces that stand on the map only share the answers. So no piece shows where it ends, and bricks,
// covers and corners go on from one piece to the next.
import { hash, mix, mk, noise, pixels, type SeasonName } from './art'

type Point = [number, number]
/**
 * What is seen at a place of the front: along the wall, above the ground, on the map, and
 * whether it is the left side of the wall.
 */
type Front = (
  u: number,
  z: number,
  x: number,
  y: number,
  left: boolean,
) => string

interface Kind {
  /** Height and half of the thickness, in units. */
  high: number
  wide: number
  /** How thick the cover is and how far it stands out. */
  cover: number
  over: number
  top: string
  /** The distance between two joints of the cover, or 0 for none. */
  slab: number
  front: Front
}

const mod = (a: number, n: number) => ((a % n) + n) % n
const pick = (colours: string[], h: number) =>
  colours[Math.floor(h * colours.length)]

/** Bricks in rows, each row moved by half a brick. */
const bricks =
  (colours: string[], mortar: string): Front =>
  (u, z) => {
    const row = Math.floor(z / 1.5),
      a = u + (row & 1) * 2,
      n = Math.floor(a / 4)
    if (z - row * 1.5 >= 1 || a - n * 4 < 0.5) return mortar
    return pick(colours, hash(n, row, 331))
  }
/** Hewn stones: rows and stones of different sizes. */
const stones =
  (colours: string[], joint: string, rows: number[], long: number): Front =>
  (u, z) => {
    let row = 0,
      low = 0
    while (row < rows.length - 1 && z >= low + rows[row]) low += rows[row++]
    // Each joint is moved a little from its regular place.
    const at = (n: number) => (n + hash(n, row, 332) * 0.55) * long,
      a = u + row * long * 0.45,
      m = Math.floor(a / long),
      n = a < at(m) ? m - 1 : m
    if (z - low < 0.5 || a - at(n) < 0.5) return joint
    const c = pick(colours, hash(n, row, 333))
    return z - low >= rows[row] - 0.5 ? mix(c, '#ffffff', 0.14) : c
  }
const plaster =
  (colour: string): Front =>
  (_, z, x, y) =>
    mix(colour, '#8d8371', noise(x, y, 9, 334) * 0.16 + (z < 1.5 ? 0.28 : 0))

/** The round end of a pipe in the middle of a wall, with the water that runs out to the left. */
const pipe =
  (behind: Front, middle: number): Front =>
  (u, z, x, y, left) => {
    const a = u - middle,
      d = Math.hypot(a, z - 3.5)
    if (!left || d >= 5.75) return behind(u, z, x, y, left)
    // A ring of stones, lit from above
    if (d >= 4.5) {
      const turn = Math.atan2(z - 3.5, a)
      if (mod(turn, 0.63) < 0.12) return '#77736b'
      return z > 5 ? '#cfcabe' : '#b3aea3'
    }
    if (z < 2) {
      if (z >= 1.5) return '#8fc9e2'
      return hash(Math.floor(a * 2), 1, 339) < 0.3 ? '#c4e6f2' : '#4f95bb'
    }
    // Deep inside it is dark; the wall of the pipe shows on one side.
    return d > 3.5 && z > 4 ? '#2b3138' : '#12181f'
  }

const garden = { high: 8, wide: 1.5, cover: 1.5, over: 0.5, slab: 12 }
/** The walls of a garden, as they are built in the village. */
export const GARDEN: Record<string, Kind> = {
  brick: {
    ...garden,
    top: '#cfcabd',
    front: bricks(['#a35d47', '#ad6650', '#97523e', '#a9604a'], '#c0a792'),
  },
  clinker: {
    ...garden,
    top: '#a9a49b',
    front: bricks(['#6b3f38', '#774840', '#5f3833', '#70443f'], '#93857a'),
  },
  sandstone: {
    ...garden,
    top: '#c9c0a6',
    front: stones(
      ['#b3a888', '#a89f82', '#bcb294', '#a3a184'],
      '#7f775f',
      [2.5, 2, 2.5],
      5,
    ),
  },
  plaster: { ...garden, top: '#b5674c', slab: 4, front: plaster('#ece5d3') },
}
const WALLS: Record<string, Kind> = {
  // The wall of a bridge: sandstone blocks under a flat cover
  parapet: {
    high: 9,
    wide: 2,
    cover: 1.5,
    over: 0.5,
    top: '#cdc5b2',
    slab: 14,
    front: stones(
      ['#a89f8c', '#b0a794', '#9f9683'],
      '#7d7564',
      [2.5, 2.5, 3],
      6,
    ),
  },
  stone: {
    high: 11,
    wide: 2,
    cover: 1.5,
    over: 0.5,
    top: '#c4c0b6',
    slab: 14,
    front: stones(['#96928b', '#8b8781', '#a09c95'], '#6f6c68', [3, 2.5, 4], 6),
  },
  // Where a stream comes out of a pipe or runs into one
  culvert: {
    high: 9.5,
    wide: 2,
    cover: 1.5,
    over: 0.5,
    top: '#cbc6b8',
    slab: 10,
    front: stones(
      ['#a39c8d', '#968f82', '#aca596', '#9b978f'],
      '#6d675d',
      [3, 2.5, 2.5],
      6,
    ),
  },
  // Panels between posts of steel, four metres apart
  noise: {
    high: 25,
    wide: 1.5,
    cover: 1,
    over: 0,
    top: '#c9d1c0',
    slab: 0,
    front: (u, z) => {
      const a = mod(u, 32)
      if (a < 2) return a < 0.5 ? '#7f8b79' : '#5f6a5a'
      if (z < 3) return '#8f8f88'
      return mod(z, 2.5) < 0.5 ? '#8b9981' : '#a5b29a'
    },
  },
}
export const isWall = (kind: string) => kind === 'low_wall' || kind in WALLS

interface Segment {
  a: Point
  b: Point
  /** The way from the start of its line to `a`. */
  s: number
  long: number
  /** Nothing goes on at these ends, so the wall is cut off straight there. */
  first: boolean
  last: boolean
  piece: WallPiece
}
interface Wall {
  kind: Kind
  segments: Segment[]
}
/** The part of a wall that stands between two points on the ground, in units. */
export interface WallPiece {
  wall: Wall
  from: Point
  to: Point
}

const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** Ends so close, in metres, are a corner that the map has cut off, not a gate. */
const CORNER = 1.6

/** Closes the corners between lines: an end that nearly meets another one is led on to it. */
export function join(lines: Point[][]): Point[][] {
  const out = lines.map((l) => [...l]),
    end = (l: Point[], last: boolean) => (last ? l[l.length - 1] : l[0])
  out.forEach((line, i) => {
    for (const last of [false, true]) {
      const at = end(line, last)
      let best: Point | null = null
      out.forEach((other, j) => {
        if (j === i) return
        for (const q of [end(other, false), end(other, true)])
          if (
            Math.abs(at[0] - q[0]) <= CORNER &&
            far(at, q) <= CORNER &&
            (!best || far(at, q) < far(at, best))
          )
            best = q
      })
      if (!best || far(at, best) < 0.05) continue
      if (last) line.push(best)
      else line.unshift(best)
    }
  })
  return out
}

/** How far a point lies from the way between two others. */
function beside(p: Point, a: Point, b: Point) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1),
    n = Math.max(0, Math.min(1, t)),
    on: Point = [a[0] + dx * n, a[1] + dy * n]
  return { on, d: far(p, on) }
}
/** Points may be this far, in units, from where the map has them, which is rounded to 10 cm. */
const ROUNDED = 0.8

/**
 * Takes the small bends out of a line that come from rounding, and puts a point at least
 * every one and a half metres. In units.
 */
export function straighten(line: Point[]): Point[] {
  const out = [...line],
    pull = (i: number, j: number) => {
      let most = 0,
        at = i
      for (let k = i + 1; k < j; k++) {
        const { d } = beside(line[k], line[i], line[j])
        if (d > most) [most, at] = [d, k]
      }
      if (most > ROUNDED) {
        pull(i, at)
        pull(at, j)
      } else
        for (let k = i + 1; k < j; k++)
          out[k] = beside(line[k], line[i], line[j]).on
    }
  pull(0, line.length - 1)
  return out.flatMap((b, i) => {
    const a = out[Math.max(0, i - 1)],
      n = Math.max(1, Math.round(far(a, b) / 12))
    return Array.from({ length: n }, (_, k): Point => [
      a[0] + ((b[0] - a[0]) * (k + 1)) / n,
      a[1] + ((b[1] - a[1]) * (k + 1)) / n,
    ])
  })
}

/** Builds walls of one kind along their lines, in units, with one piece between every two points. */
export function build(kind: string, lines: Point[][]): WallPiece[] {
  const group = lines.map((_, i) => i),
    root = (i: number): number => (group[i] === i ? i : root(group[i])),
    ends = lines.map((l) => [l[0], l[l.length - 1]]),
    meets = (p: Point, i: number) =>
      ends.some((e, j) => j !== i && e.some((q) => far(p, q) < 0.5))
  // Walls that touch or cross are built of the same.
  const boxes = lines.map((l) => {
    const xs = l.map(([x]) => x),
      ys = l.map(([, y]) => y)
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  })
  const near = ([a, b, c, d]: number[], [e, f, g, h]: number[]) =>
    a < g + 8 && e < c + 8 && b < h + 8 && f < d + 8
  const touches = (i: number, j: number) =>
    lines[i].some((p) =>
      lines[j].some((b, k) => k > 0 && beside(p, lines[j][k - 1], b).d < 8),
    )
  lines.forEach((_, i) => {
    for (let j = 0; j < i; j++)
      if (near(boxes[i], boxes[j]) && (touches(i, j) || touches(j, i)))
        group[root(i)] = root(j)
  })
  const walls = new Map<number, Wall>(),
    names = Object.keys(GARDEN)
  return lines.flatMap((line, i) => {
    const r = root(i),
      [x, y] = lines[r][0],
      wall: Wall = walls.get(r) ?? {
        kind: WALLS[kind] ?? GARDEN[pick(names, hash(x | 0, y | 0, 335))],
        segments: [],
      }
    if (kind === 'culvert') {
      const long = line.reduce(
        (n, b, k) => n + (k ? far(line[k - 1], b) : 0),
        0,
      )
      wall.kind = { ...wall.kind, front: pipe(wall.kind.front, long / 2) }
    }
    walls.set(r, wall)
    let s = 0
    return line.slice(1).map((b, k) => {
      const a = line[k],
        piece = { wall, from: a, to: b },
        long = far(a, b)
      wall.segments.push({
        a,
        b,
        s,
        long,
        first: k === 0 && !meets(a, i),
        last: k === line.length - 2 && !meets(b, i),
        piece,
      })
      s += long
      return piece
    })
  })
}

interface Hit {
  piece: WallPiece
  u: number
  /** Above the ground, or null on top of the cover. */
  z: number | null
  /** Does it look to the left (-1) or to the right (1)? */
  side: number
  /** The way across the wall, from its middle. */
  across: number
}
/** What of the wall is seen at a place of the picture: the front of what stands furthest south. */
export function look(
  { high, wide, cover, over }: Kind,
  segments: Segment[],
  x: number,
  y: number,
): Hit | null {
  for (let z = high; z >= 0; z -= 0.5) {
    const Y = y + z,
      half = z >= high - cover ? wide + over : wide
    let best = half,
      hit: Hit | null = null
    for (const { a, b, s, long, first, last, piece } of segments) {
      if (!long) continue
      const ux = (b[0] - a[0]) / long,
        uy = (b[1] - a[1]) / long,
        t = (x - a[0]) * ux + (Y - a[1]) * uy
      if ((first && t < 0) || (last && t > long)) continue
      const n = Math.max(0, Math.min(long, t)),
        dx = x - a[0] - ux * n,
        dy = Y - a[1] - uy * n,
        d = Math.hypot(dx, dy)
      if (d >= best) continue
      best = d
      const across = (x - a[0]) * -uy + (Y - a[1]) * ux,
        // At the end of a wall one sees across it, elsewhere along it.
        end = (first && t < 0.75) || (last && t > long - 0.75)
      hit = {
        piece,
        u: s + n + (end && Math.abs(uy) > 0.5 ? across : 0),
        z: z === high ? null : z,
        side: end || d < 0.01 ? 0 : dx / d,
        across,
      }
    }
    if (hit) return hit
  }
  return null
}

/** Draws a piece; x and y are the place of its `from` in the picture. */
export function drawWall(piece: WallPiece, season: SeasonName) {
  const { from, to } = piece,
    { kind, segments } = piece.wall,
    { high, wide, over, cover, top, slab, front } = kind,
    reach = wide + over + 1,
    x0 = Math.floor(Math.min(from[0], to[0]) - reach),
    y0 = Math.floor(Math.min(from[1], to[1]) - reach - high),
    w = Math.ceil(Math.max(from[0], to[0]) + reach) - x0,
    h = Math.ceil(Math.max(from[1], to[1]) + reach) - y0,
    near = segments.filter(
      ({ a, b }) =>
        Math.max(a[0], b[0]) > x0 - reach &&
        Math.min(a[0], b[0]) < x0 + w + reach &&
        Math.max(a[1], b[1]) > y0 - reach &&
        Math.min(a[1], b[1]) < y0 + h + high + reach,
    ),
    W = w * 2 + 2,
    seen: (Hit | null)[] = [],
    winter = season === 'winter',
    [c, g] = mk(w, h)
  for (let j = -1; j <= h * 2; j++)
    for (let i = -1; i <= w * 2; i++)
      seen.push(look(kind, near, x0 + i / 2 + 0.25, y0 + j / 2 + 0.25))
  const edge = mix(front(1, 1, 0, 0, false), '#1c1812', 0.62),
    dark = mix(top, '#2a241c', 0.35),
    light = mix(top, '#ffffff', 0.35)
  pixels(g, 0, 0, w, h, (i, j) => {
    const o = (j + 1) * W + i + 1,
      hit = seen[o],
      x = x0 + i / 2,
      y = y0 + j / 2
    if (!hit) {
      // The line around the wall belongs to the piece that it touches first.
      const beside = [o - 1, o + 1, o - W, o + W].find((n) => seen[n])
      return beside !== undefined && seen[beside]!.piece === piece ? edge : null
    }
    if (hit.piece !== piece) return null
    const { u, z, side, across } = hit,
      grain = (noise(x * 2, y * 2, 11, 336) - 0.5) * 0.16
    if (z === null) {
      if (winter)
        return noise(x * 2, y * 2, 6, 337) > 0.72 ? '#dbe7f4' : '#ffffff'
      if (slab && mod(u, slab) < 0.5) return mix(top, dark, 0.45)
      // The far rim catches the light.
      if (!seen[o - W]) return light
      return mix(top, grain > 0 ? '#ffffff' : '#4a4234', Math.abs(grain))
    }
    if (z >= high - cover)
      return winter && z >= high - 0.5
        ? '#dbe7f4'
        : slab && mod(u, slab) < 0.5
          ? mix(dark, '#2a241c', 0.25)
          : dark
    let colour = front(u, z, x, y, across > 0)
    // The shade under the cover, damp and moss at the foot, and the side away from the sun.
    if (z >= high - cover - 0.5) colour = mix(colour, '#1a1a2c', 0.3)
    if (z < 2 && noise(x * 2, y * 2, 10, 338) > 0.66)
      colour = mix(colour, winter ? '#e6eef7' : '#64803f', winter ? 0.7 : 0.4)
    else if (z < 1) colour = mix(colour, '#1a1a2c', 0.16)
    if (side > 0.3) colour = mix(colour, '#1a1a2c', side * 0.22)
    else if (side < -0.3) colour = mix(colour, '#fff3d8', -side * 0.12)
    return mix(colour, grain > 0 ? '#ffffff' : '#1a1a2c', Math.abs(grain))
  })
  return { c, x: from[0] - x0, y: from[1] - y0 }
}
