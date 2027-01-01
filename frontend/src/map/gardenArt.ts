import { type Canvas, disc, half, hash, line, mk, outline, R } from './art'

/** How far a point is from the edge of a shape, in units; negative within it. */
type Shape = (x: number, y: number) => number
type Basin = { w: number; h: number; shape: Shape; ladder: [number, number] }

const oval =
    (cx: number, cy: number, rx: number, ry: number): Shape =>
    (x, y) =>
      (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry),
  box =
    (x0: number, y0: number, x1: number, y1: number, round: number): Shape =>
    (x, y) => {
      const dx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + round,
        dy = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + round
      return (
        Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) +
        Math.min(Math.max(dx, dy), 0) -
        round
      )
    },
  /** Two shapes in one; `soft` rounds the corners where they meet. */
  both =
    (a: Shape, b: Shape, soft: number): Shape =>
    (x, y) => {
      const p = a(x, y),
        q = b(x, y),
        t = Math.max(soft - Math.abs(p - q), 0)
      return Math.min(p, q) - (t * t) / (4 * soft)
    }

/**
 * The basins of pools. They are let into the lawn, so nothing of them throws a
 * shadow. None is larger than what `GameMap` keeps free for a pool.
 */
export const BASINS: Record<string, Basin> = {
  round: { w: 42, h: 36, shape: oval(21, 18, 17, 14), ladder: [33, 7] },
  oval: { w: 48, h: 32, shape: oval(24, 16, 18, 12), ladder: [36, 5] },
  kidney: {
    w: 48,
    h: 38,
    shape: both(oval(15, 17, 10.5, 12.5), oval(33, 23, 10.5, 10.5), 9),
    ladder: [35, 11],
  },
  box: { w: 48, h: 32, shape: box(4, 4, 44, 28, 2), ladder: [35, 2] },
  corner: {
    w: 48,
    h: 40,
    shape: both(box(4, 4, 24, 36, 2), box(4, 18, 44, 36, 2), 0.01),
    ladder: [35, 16],
  },
  eight: {
    w: 48,
    h: 34,
    shape: both(oval(15, 17, 10.5, 12.5), oval(34, 18, 9.5, 9.5), 4),
    ladder: [33, 6],
  },
  /** The large one that the aerial images show. */
  long: { w: 40, h: 92, shape: box(4, 4, 36, 88, 1), ladder: [27, 2] },
}
const SHAPES = Object.keys(BASINS).filter((name) => name !== 'long')
/** Slabs, sandstone or planks around the water: two shades and the joints. */
const RIMS = [
  ['#cfcabd', '#c3bdaf', '#a9a395'],
  ['#dcc596', '#d0b785', '#b39a68'],
  ['#b98a58', '#ab7c4c', '#865d37'],
]

/** The shape and the rim of the pool at a place, the same for all players. */
export const poolAt = (x: number, y: number): [shape: string, rim: number] => {
  const a = Math.round(x * 10),
    b = Math.round(y * 10)
  return [
    SHAPES[Math.floor(hash(a, b, 548) * SHAPES.length)],
    Math.floor(hash(b, a, 549) * RIMS.length),
  ]
}

/** A pool from above; all winter a sheet covers it, on which the snow lies. */
export function pool(
  name: string,
  rim: number,
  covered: boolean,
  snow: boolean,
): Canvas {
  const { w, h, shape, ladder } = BASINS[name],
    [c, g] = mk(w, h),
    [light, dark, joint] = RIMS[rim],
    planks = rim === 2
  for (let y = 0; y < h; y += 0.5)
    for (let x = 0; x < w; x += 0.5) {
      const d = shape(x + 0.25, y + 0.25)
      if (d > 3.5) continue
      let colour: string
      if (d > 1) {
        const u = Math.floor(x / 5),
          v = Math.floor(y / (planks ? 2 : 5)),
          gap = planks ? y % 2 === 0 : x % 5 === 0 || y % 5 === 0
        colour = gap ? joint : hash(u, v, 7) < 0.5 ? light : dark
        if (snow && hash(x * 2, y * 2, 8) < 0.9)
          colour = d > 3 ? '#dbe7f4' : '#f4f8fd'
      } else if (d > 0) colour = snow ? '#ffffff' : '#f6f3ea'
      else if (covered) {
        const fold = (x + y) % 8 === 0
        colour = snow
          ? hash(x * 2, y * 2, 9) < 0.04
            ? '#cddcec'
            : '#eaf2fa'
          : d > -1
            ? '#7fb0c6'
            : fold
              ? '#4b8099'
              : '#5c94ad'
      } else if (shape(x + 0.25, y - 2.75) > 0)
        // The far wall of the basin, with a row of tiles at its top
        colour =
          shape(x + 0.25, y - 0.75) > 0
            ? x % 2
              ? '#d4f1f6'
              : '#a9dfec'
            : '#8fd6ea'
      else
        // Deeper in the middle
        colour = d > -3 ? '#62c6e6' : '#4fb8de'
      R(g, x, y, 0.5, 0.5, colour)
    }
  if (covered) return outline(c, snow ? '#b7c6d8' : '#7d7766')
  // The sun on the ripples
  for (let i = 0; i < (w * h) / 26; i++) {
    const x = half(hash(i, 4, 548) * w),
      y = half(hash(4, i, 548) * h),
      long = 2 + half(hash(i, 6, 548) * 2)
    if (shape(x, y - 3) < -1 && shape(x + long, y - 3) < -1 && shape(x, y) < -1)
      R(g, x, y, long, 0.5, i % 4 ? '#a9e5f5' : '#e6f9fd')
  }
  const [lx, ly] = ladder
  for (let y = 4; y < 9; y += 2) R(g, lx, ly + y, 5, 0.5, '#e8ecf0')
  for (const x of [lx, lx + 4.5]) {
    R(g, x, ly, 1, 9, '#aab2bc')
    R(g, x, ly, 0.5, 8, '#eef1f4')
  }
  return outline(c, '#7d7766')
}

/** The poles of a trampoline by their angle, those at the back first. */
const POLES = [-150, -90, -30, 30, 90, 150].map((a) => (a * Math.PI) / 180)

/** A round trampoline on bent legs, with a net on six padded poles around it. */
export function trampoline(snow: boolean): Canvas {
  const [c, g] = mk(42, 46),
    cx = 20.5,
    cy = 31,
    rx = 18,
    ry = 7.5,
    high = 21,
    /** One half of the net: thin enough to see the lawn and the mat through it. */
    net = (front: boolean) => {
      for (let x = -rx; x <= rx; x += 0.5) {
        const dip = ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)),
          foot = half(cy + (front ? dip : -dip))
        R(g, cx + x, foot - high, 0.5, high, 'rgba(38,46,60,.17)')
        for (let y = 0; y < high; y += 0.5)
          if ((x + y + rx) % 3 === 0 || (x - y + rx + 60) % 3 === 0)
            R(g, cx + x, foot - y - 0.5, 0.5, 0.5, 'rgba(38,46,60,.3)')
        // The band that holds the net at its top
        R(g, cx + x, foot - high, 0.5, 1, front ? '#2f63a8' : '#254f88')
      }
    },
    poles = (front: boolean) => {
      for (const a of POLES) {
        if (Math.sin(a) > 0 !== front) continue
        const x = half(cx + Math.cos(a) * rx),
          y = half(cy + Math.sin(a) * ry)
        R(
          g,
          x - 0.5,
          y - high - 1,
          1.5,
          high + 1,
          front ? '#3f78c0' : '#33659f',
        )
        R(
          g,
          x - 0.5,
          y - high - 1,
          0.5,
          high + 1,
          front ? '#78a6de' : '#5586bd',
        )
        R(g, x - 0.5, y - high - 2, 1.5, 1, '#e0a83c')
      }
    }
  // Two bent pipes at the back and two at the front carry the frame.
  for (const [x, y, col] of [
    [-10, 36, '#5a6270'],
    [10, 36, '#5a6270'],
    [-9, 43, '#8a929e'],
    [9, 43, '#8a929e'],
  ] as const) {
    for (const side of [-3.5, 3.5]) R(g, cx + x + side, y - 8, 1, 9, col)
    line(g, cx + x - 3.5, y + 0.5, cx + x + 3.5, y + 0.5, 1, col)
  }
  net(false)
  poles(false)
  disc(g, cx, cy + 1.5, rx, ry, '#8a929e')
  disc(g, cx, cy, rx, ry, snow ? '#e3ecf6' : '#2f63a8')
  disc(g, cx, cy - 0.5, rx - 0.5, ry - 0.5, snow ? '#ffffff' : '#4479bf')
  disc(g, cx, cy, rx - 3, ry - 2, snow ? '#dbe7f4' : '#23262e')
  if (snow) disc(g, cx, cy, rx - 4, ry - 2.5, '#eef4fb')
  else {
    disc(g, cx, cy, rx - 4, ry - 2.5, '#2e323c')
    for (const [x, y] of [
      [-5, -1],
      [4, 1.5],
    ])
      R(g, cx + x, cy + y, 4, 0.5, '#444a57')
  }
  net(true)
  poles(true)
  return outline(c, '#2f2a20')
}
