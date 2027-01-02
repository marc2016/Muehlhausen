import { type Canvas, hash, mk, R } from './art'

// The tunnel for pedestrians below the tracks of a station. Whoever is between its walls is
// always below, and the trains are always above, so nobody has to remember a level.

/** Units per metre, as in map.ts, which needs this file first. */
const M = 8
/** Steps lead from the tunnel to the east, up to a platform: to `x`, from `y0` to `y1`. */
type Steps = [x: number, y0: number, y1: number, fall?: number]
/** The outer sides of its walls and its steps, in metres. In the south it opens to the square. */
export interface Underpass {
  box: [x0: number, y0: number, x1: number, y1: number]
  steps: Steps[]
  name: string
  /** Open in the north too: a way below the tracks and not one to platforms. */
  through?: boolean
}
/** How thick the walls at the sides are, and how high the one in the north looks, in units. */
const SIDE = 10
const HIGH = 16
/** What one still sees of the lid while one walks below it. */
export const LIFTED = 0.12

/** Lines that nobody gets past, as [ax, ay, bx, by] in units. */
export function wallsOf({ box, steps, through }: Underpass) {
  const [x0, y0, x1, y1] = box.map((n) => n * M),
    [left, right] = [x0 + SIDE - 2, x1 - SIDE + 2],
    top = through ? y0 : y0 + HIGH + 2,
    out: [number, number, number, number][] = [[left, top, left, y1]]
  if (!through) out.push([left, top, right, top])
  let from = top
  for (const [x, a, b, fall = 0] of [...steps].sort((p, q) => p[1] - q[1])) {
    if (a * M > from) out.push([right, from, right, a * M])
    // The steps lie between two walls up to the platform.
    for (const y of [a * M, b * M]) out.push([right, y, x * M, y + fall * M])
    from = b * M
  }
  out.push([right, from, right, y1])
  return out
}

/** Is someone in the tunnel, or on the way into it? */
export const isBelow = ({ box, through }: Underpass, x: number, y: number) =>
  x > box[0] * M &&
  x < box[2] * M &&
  y > box[1] * M - (through ? 6 : 0) &&
  y < box[3] * M + 6

/** From lamp to lamp along the western wall, in units. */
const lampRows = (high: number, through = false) => {
  const out: number[] = []
  for (let y = through ? 14 : HIGH + 14; y < high - 10; y += 34) out.push(y)
  return out
}
/** Where the lamps shine at night, in units. */
export const lampsOf = ({ box: [x0, y0, , y1], through }: Underpass) =>
  lampRows((y1 - y0) * M, through).map((y) => ({
    x: x0 * M + 30,
    y: y0 * M + y + 5,
  }))

const TILES = ['#d9d5c6', '#cdc8b8', '#c2bdac'],
  FLOOR = ['#a9a59b', '#9f9b91', '#b2aea4'],
  JOINT = '#8d897f',
  TOP = '#5d5a58',
  BAND = '#3c6e8f',
  LAMP = '#fff3c4'

const floor = (x: number, y: number) => {
  if ((x * 2) % 24 === 0 || (y * 2) % 24 === 0) return JOINT
  const n = hash(x * 2, y * 2, 72)
  return FLOOR[n < 0.12 ? 1 : n > 0.9 ? 2 : 0]
}

/** What one sees as soon as the lid is off: tiles, lamps and the floor. */
export function inside({ box, steps, through }: Underpass): Canvas {
  const [x0, y0, x1, y1] = box.map((n) => n * M),
    [w, h] = [x1 - x0, y1 - y0],
    [c, g] = mk(w, h),
    open = (y: number) =>
      steps.some(([, a, b]) => y + y0 >= a * M && y + y0 < b * M)
  for (let y = 0; y < h; y += 0.5)
    for (let x = 0; x < w; x += 0.5) {
      let k
      const wall = x < SIDE || (x >= w - SIDE && !open(y))
      if (wall) k = x < 1 || x >= w - 1 ? '#2f2c2a' : TOP
      else if (through && (x < SIDE + 3 || x >= w - SIDE - 3))
        // Tiles along the foot of both walls, with the band of the station's tunnel
        k =
          Math.abs(x - w / 2) > w / 2 - SIDE - 1
            ? BAND
            : TILES[(y * 2) % 8 === 0 ? 2 : 0]
      else if (through) k = floor(x, y)
      else if (y < 3) k = TOP
      else if (y < HIGH)
        k =
          y >= 8 && y < 9.5
            ? BAND
            : (y * 2) % 8 === 0 || (x * 2) % 12 === 0
              ? TILES[2]
              : TILES[hash(x >> 2, y >> 2, 71) < 0.3 ? 1 : 0]
      else k = floor(x, y)
      R(g, x, y, 0.5, 0.5, k)
    }
  // Lamps along the western wall, each with its light on the floor
  for (const y of lampRows(h, through)) {
    for (let r = 20; r > 0; r -= 4) {
      g.fillStyle = 'rgba(255,240,180,.06)'
      g.beginPath()
      g.ellipse(SIDE + 4, y + 5, r * 1.4, r, 0, 0, 7)
      g.fill()
    }
    R(g, SIDE - 2, y, 3, 10, '#8b877f')
    R(g, SIDE - 1.5, y + 0.5, 2, 9, LAMP)
  }
  return c
}

/** How thick the low walls beside the steps are, in units. */
const CURB = 2.5

/**
 * Steps up to the east, seen from above, between two low walls. They lie along the
 * platform, so they fall to the south by `fall` metres, and get lighter towards the top.
 */
export function stairs(
  { box }: Underpass,
  [x, y0, y1, fall = 0]: Steps,
): Canvas {
  const w = (x - box[2]) * M,
    h = (y1 - y0) * M,
    [c, g] = mk(w, h + fall * M + 4),
    count = Math.round(w / 4)
  for (let i = 0; i < w; i += 0.5) {
    const y = Math.round(((fall * M * i) / w) * 2) / 2,
      n = Math.floor((i * count) / w),
      at = i - (n * w) / count,
      light = 52 + (n * 120) / count,
      grey = (d: number) => {
        const v = Math.round(Math.min(255, light + d))
        return `rgb(${v},${v - 3},${v - 9})`
      }
    R(g, i, y, 0.5, h, grey(at < 0.5 ? -30 : at >= w / count - 1 ? 50 : 0))
    // The shadow of the wall in the south, and of the lid where they begin
    R(g, i, y + h - CURB - 3, 0.5, 3, 'rgba(20,20,28,.22)')
    if (i < 10)
      R(g, i, y, 0.5, h, `rgba(20,20,28,${(0.6 - i * 0.06).toFixed(2)})`)
    for (const top of [y, y + h - CURB]) {
      R(g, i, top, 0.5, CURB, i % 16 < 0.5 ? '#a9a59b' : '#c9c5ba')
      R(g, i, top, 0.5, 0.5, '#e4e1d8')
      R(g, i, top + CURB, 0.5, 0.5, '#3a3836')
    }
    R(g, i, y + h, 0.5, 3, i % 16 < 0.5 ? '#77736b' : '#8d897f')
    R(g, i, y + h + 3, 0.5, 0.5, '#3a3836')
  }
  return c
}
