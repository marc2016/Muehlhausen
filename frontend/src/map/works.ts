import { DIGGER_TONES, digger } from '../vehicles/digger'
import { FLASHES } from '../vehicles/fire'
import { KINDS } from '../vehicles/kinds'
import { type Model, paint, type Tones } from '../vehicles/model'
import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  noise,
  outline,
  pixels,
  put,
  R,
  type SeasonName,
} from './art'
import { type TreeKind, species } from './foliage'
import { label } from './houses'

// What closes a street: beacons, fences and signs, machines and heaps of a
// building site, a police car and a fallen tree.

const RED = '#d9342c',
  WHITE = '#ffffff',
  INK = '#3a2118',
  SNOW = '#f4f8fc',
  STEEL = '#8a8f98'

/** Red and white stripes that slant to one side. */
const stripes = (g: Ctx, x: number, y: number, w: number, h: number, n = 9) =>
  pixels(g, x, y, w, h, (X, Y) => ((X + Y) % (n * 2) < n ? RED : WHITE))

type Draw = (g: Ctx, sn: boolean) => [w: number, h: number]

const pole = (g: Ctx, x: number, y: number, h: number) => {
  R(g, x - 0.5, y, 2, h, '#9aa0a8')
  R(g, x - 0.5, y, 0.5, h, '#d5d9de')
}

/** A triangle with a red rim, `size` wide, with its top at y. */
export function warning(g: Ctx, y: number, size: number) {
  const high = size * 0.87,
    middle = size / 2
  for (let v = 0; v < high; v += 0.5) {
    const w = middle * (v / high)
    R(g, middle - w, y + v, w * 2 + 0.5, 0.5, RED)
  }
  for (let v = 3; v < high - 1.5; v += 0.5) {
    const w = (middle - 2.6) * ((v - 3) / (high - 4.5))
    R(g, middle - w, y + v, w * 2 + 0.5, 0.5, WHITE)
  }
}

/** Small things; like `PROPS` each draws itself and returns its size. */
export const WORKS: Record<string, Draw> = {
  /** A striped board with a yellow lamp, as they stand across a closed street. */
  beacon(g) {
    disc(g, 4, 2.5, 2.5, 2.5, '#ffd24a')
    disc(g, 3.5, 2, 1, 1, '#fff6cf')
    stripes(g, 0, 5, 9, 16)
    R(g, 2, 21, 5, 3, STEEL)
    R(g, 0, 24, 9, 2, '#3b3f52')
    return [9, 26]
  },
  cone(g, sn) {
    for (let y = 0; y < 11; y += 0.5) {
      const w = 0.8 + y * 0.28
      const c = y > 3 && y < 6 ? WHITE : y > 8 ? '#c0501a' : '#f0702a'
      R(g, 4.5 - w, y, w * 2, 0.5, y < 1 && sn ? SNOW : c)
    }
    R(g, 0, 11, 9, 2, '#c0501a')
    return [9, 13]
  },
  /** Roadworks ahead */
  works_sign(g) {
    pole(g, 8, 14, 21)
    warning(g, 0, 17)
    disc(g, 8, 6, 1, 1, INK)
    line(g, 8, 7, 7, 10.5, 1.5, INK)
    line(g, 7, 10, 5.5, 12.5, 1, INK)
    line(g, 8, 8, 11, 11.5, 0.5, INK)
    R(g, 10, 11.5, 3, 1, INK)
    return [17, 35]
  },
  /** No vehicles of any kind */
  closed_sign(g) {
    pole(g, 8, 16, 19)
    disc(g, 8, 8, 8, 8, RED)
    disc(g, 8, 8, 5.5, 5.5, WHITE)
    return [17, 35]
  },
  detour_sign(g) {
    pole(g, 15, 13, 20)
    R(g, 0, 0, 32, 13, INK)
    R(g, 0.5, 0.5, 31, 12, '#ffcf1f')
    label(g, 'Umleitung', 16, 6.8, 6, INK)
    return [32, 33]
  },
  pipes(g, sn) {
    for (const [x, y] of [
      [5, 13],
      [15, 13],
      [25, 13],
      [10, 5],
      [20, 5],
    ]) {
      disc(g, x, y, 4.5, 4.5, '#b7b2a7')
      disc(g, x, y, 2.8, 2.8, '#4a4854')
      if (sn && y < 9) R(g, x - 3, y - 4.5, 6, 1.5, SNOW)
    }
    R(g, 0, 17.5, 31, 1.5, '#8a5f38')
    return [31, 19]
  },
  /** What the police put on the street: a board on two feet. */
  police_barrier(g, sn) {
    R(g, 3, 9, 2, 11, STEEL)
    R(g, 31, 9, 2, 11, STEEL)
    R(g, 0, 19, 8, 1.5, '#3b3f52')
    R(g, 28, 19, 8, 1.5, '#3b3f52')
    stripes(g, 0, 2, 36, 8, 11)
    R(g, 7, 2, 22, 8, WHITE)
    label(g, 'POLIZEI', 18, 6.3, 5, '#1f4fa0')
    if (sn) R(g, 0, 1, 36, 1.5, SNOW)
    return [36, 21]
  },
}

/** A picture and how far to the right its place is. */
export interface Big {
  c: Canvas
  dx: number
}

export const edged = (w: number, h: number, draw: (g: Ctx) => void): Big => {
  const [c, g] = mk(w, h)
  draw(g)
  return { c: outline(c, INK), dx: w / 2 + 1 }
}

/** A machine that stands there; its wheels are a little above the foot. */
function machine(
  model: Model,
  heading: number,
  colours: Record<string, Tones>,
  half: number,
): Big {
  const p = paint(model, heading, colours),
    // Its place is its southern side, so that others pass behind it.
    h = Math.min(p.canvas.h, p.dy + half),
    [c, g] = mk(p.canvas.w, h)
  put(g, p.canvas, 0, 0)
  return { c, dx: p.dx }
}

/** Loose material, `w` wide and `h` high. */
export const heap = (w: number, h: number, c: string[], sn: boolean) =>
  edged(w, h, (g) =>
    pixels(g, 0, 0, w, h, (X, Y) => {
      const x = X / 2 - w / 2,
        y = Y / 2,
        half = (w / 2) * Math.pow(y / h, 0.75)
      if (Math.abs(x) > half) return null
      const n = noise(X, Y, 10, 2) + x / w
      if (sn && y < h * 0.45 + noise(X, 3, 9, 4) * 5) return SNOW
      return n > 0.75 ? c[2] : n > 0.3 ? c[0] : c[1]
    }),
  )

/** A tree that a storm has thrown, with its roots; `down` if towards the viewer. */
function fallen(season: SeasonName, down: boolean): Big {
  const kind: TreeKind = 'oak',
    whole = species(season, kind, 2),
    long = whole.h + 7,
    wide = whole.w,
    [c, g] = mk(down ? wide : long, down ? long : wide)
  // Turned pixel by pixel: the helpers that draw the wide view cannot rotate.
  const { width, height } = whole,
    from = whole.getContext('2d')!.getImageData(0, 0, width, height).data,
    to = g.createImageData(c.width, c.height)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const at = down
        ? (c.height - 1 - y) * c.width + c.width - 1 - x
        : x * c.width + c.width - 1 - y
      to.data.set(
        from.subarray((y * width + x) * 4, (y * width + x) * 4 + 4),
        at * 4,
      )
    }
  g.putImageData(to, 0, 0)
  // The torn-out roots with the earth on them
  const [x, y] = down ? [wide / 2, 7] : [7, wide / 2]
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + hash(i, 5),
      far = 9 + hash(i, 6) * 5,
      squash = down ? [1, 0.45] : [0.45, 1]
    line(
      g,
      x,
      y,
      x + Math.cos(a) * far * squash[0],
      y + Math.sin(a) * far * squash[1],
      1.5,
      i % 2 ? '#5a3a22' : '#7a5232',
    )
  }
  disc(g, x, y, down ? 9 : 4, down ? 4 : 9, '#5a3a22')
  disc(g, x, y, down ? 7 : 3, down ? 3 : 7, '#7a5636')
  disc(g, x, y, down ? 3 : 1.5, down ? 1.5 : 3, '#c98f58')
  return { c, dx: c.w / 2 }
}

/** The board at the site towards Unna. */
const unna = (sn: boolean) =>
  edged(100, 74, (g) => {
    R(g, 8, 50, 4, 24, '#8a5f38')
    R(g, 88, 50, 4, 24, '#8a5f38')
    R(g, 0, 0, 100, 58, '#fff8ea')
    R(g, 0, 0, 100, 20, '#2f63a0')
    if (sn) R(g, 0, 0, 100, 2, SNOW)
    label(g, 'Hier entsteht', 50, 6.5, 6.5, '#fff8ea')
    label(g, 'Unna', 50, 14.5, 9, '#ffe07a')
    // The old town as it may look one day
    R(g, 4, 23, 92, 24, '#a8dcf0')
    R(g, 4, 41, 92, 6, '#6fb04c')
    for (const [x, w, h, wall, roof] of [
      [9, 14, 9, '#fff3dc', '#b8402f'],
      [24, 12, 11, '#e8c896', '#5a5866'],
      [59, 13, 10, '#fff3dc', '#7a3a2a'],
      [74, 16, 9, '#d99a70', '#b8402f'],
    ] as [number, number, number, string, string][]) {
      R(g, x, 43 - h, w, h, wall)
      for (let i = 0; i < 6; i += 0.5)
        R(
          g,
          x + w / 2 - i * (w / 11),
          37 - h + i,
          i * ((w * 2) / 11),
          0.5,
          roof,
        )
      R(g, x + 3, 45 - h, 2.5, 2.5, '#5a8ab0')
      R(g, x + w - 5.5, 45 - h, 2.5, 2.5, '#5a8ab0')
    }
    // The tower of the church
    R(g, 43, 30, 9, 13, '#c9bfa8')
    for (let i = 0; i < 6; i += 0.5)
      R(g, 47.5 - i * 0.8, 24 + i, i * 1.6, 0.5, '#4a7a6a')
    R(g, 46, 33, 3, 4, INK)
    label(g, 'Bald geht es hier weiter', 50, 53, 6, INK)
  })

const office = (sn: boolean) =>
  edged(62, 44, (g) => {
    R(g, 0, 0, 62, 10, sn ? SNOW : '#8fb6dc')
    for (let i = 0; i < 62; i++)
      R(g, i, 10, 1, 34, i % 4 === 3 ? '#2f63a0' : '#4a86c4')
    R(g, 0, 10, 62, 1.5, '#2a5690')
    R(g, 7, 17, 20, 12, '#fff3dc')
    R(g, 8, 18, 18, 10, '#8fd0e6')
    R(g, 16.5, 18, 1, 10, '#fff3dc')
    R(g, 38, 16, 14, 28, '#e4e7ec')
    R(g, 48, 30, 2, 2, INK)
    label(g, 'Bauleitung', 21, 36, 5.5, WHITE)
  })

/** A police car whose blue lights take turns. */
const police = (heading: number, half: number, phase: number) => {
  const { empty, colours } = KINDS.police
  return machine(empty, heading, { ...colours[0], ...FLASHES[phase] }, half)
}
/** These change their picture by themselves. */
export const FLASHING = new Set(['police_along', 'police_across'])

/** What is larger than `WORKS`. */
export const LARGE: Record<string, (season: SeasonName, phase: number) => Big> =
  {
    digger: () => machine(digger, 18, DIGGER_TONES, 12),
    loader: () => {
      const { empty, colours } = KINDS.telehandler
      return machine(empty, 2, colours[0], 12)
    },
    police_along: (_, phase) => police(0, 9, phase),
    police_across: (_, phase) => police(8, 18, phase),
    sand_heap: (s) =>
      heap(58, 27, ['#e2c886', '#cda866', '#f2dea6'], s === 'winter'),
    earth_heap: (s) =>
      heap(46, 18, ['#96704a', '#7a5638', '#b08a60'], s === 'winter'),
    site_office: (s) => office(s === 'winter'),
    site_unna: (s) => unna(s === 'winter'),
    fallen_tree: (s) => fallen(s, false),
    fallen_tree_down: (s) => fallen(s, true),
  }

/** How high the fences and tapes are; they are drawn piece by piece. */
export const FENCES: Record<string, number> = {
  site_fence: 23,
  tape: 10,
  boards: 15,
}

/** Unit `i` of `n` of a piece; its foot is at x and y. */
export function fence(
  kind: string,
  g: Ctx,
  x: number,
  y: number,
  i: number,
  n: number,
  flat: boolean,
  sn: boolean,
) {
  if (kind === 'site_fence') {
    if (flat ? i % 3 === 0 : i % 2 === 0) R(g, x, y - 21, 0.5, 19, '#c4cbd6aa')
    for (const up of [21, 14, 7, 2]) R(g, x, y - up, 1, 0.5, '#d5dbe4')
    R(g, x, y - 22.5, 1, 1, sn ? SNOW : '#c4cbd6')
    if (i) return
    R(g, x, y - 23, 1.5, 23, '#aab2bf')
    R(g, x + 1, y - 23, 0.5, 23, '#5f6774')
    R(g, x - 3, y - 2, 8, 2, '#e0862c')
    R(g, x - 3, y - 0.5, 8, 1.5, '#8f4f16')
  } else if (kind === 'tape') {
    // It hangs through a little between its poles.
    const sag = Math.sin((i / n) * Math.PI) * 1.5
    R(g, x, y - 9 + sag, 1, flat ? 2 : 1.5, Math.floor(i / 3) % 2 ? RED : WHITE)
    if (i && i !== n) return
    R(g, x, y - 10, 1.5, 11, '#7a5636')
    R(g, x, y - 10, 0.5, 11, '#a8794c')
  } else {
    // Red and white boards on feet, one above the other
    for (const up of [14, 6]) {
      R(g, x, y - up, flat ? 1 : 1.5, 4, (i + up) % 8 < 4 ? RED : WHITE)
      R(g, x, y - up, flat ? 1 : 1.5, 0.5, sn ? SNOW : '#ffffff66')
    }
    if (i) return
    R(g, x, y - 15, 1.5, 16, STEEL)
    R(g, x - 2, y - 0.5, 6, 1.5, '#3b3f52')
  }
}
