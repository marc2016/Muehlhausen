import { falling } from '../map/cast'
import {
  type Canvas,
  hash,
  type Look,
  mk,
  noise,
  outline,
  put,
  raw,
  rgb,
} from '../map/art'
import { bust, type Head, stranger } from './bust'
import { lead, tilt } from './squash'
import { isGlass, isPerson, type Seat, seatsOf, windowOf } from './windows'

/** A material has three tones: what faces up, the sides, and sides in shade. */
export type Tones = [string, string, string]

/**
 * The shape of a vehicle: which material is at a point, if any. x runs to the
 * front, y to the right and z up, in units from the middle on the ground.
 */
export interface Model {
  length: number
  width: number
  height: number
  at(x: number, y: number, z: number): string | undefined
  /** Head and body of who rides on it. */
  figure?: Figure
  /** The same for a second person, whose materials end with a 2. */
  guest?: Figure
}

/** Head and body of a rider, drawn as the figures on foot. */
export interface Figure {
  /** Where the hips are on the vehicle, in half units. */
  x: number
  z: number
  /** So far to the right of the middle, in half units. */
  y?: number
  head: Head
}

/** So many directions are drawn; more are not told apart. */
export const HEADINGS = 32

/** The one of these directions in which something is drawn. */
export const headingOf = ({ angle }: { angle: number }) =>
  ((Math.round((angle / Math.PI / 2) * HEADINGS) % HEADINGS) + HEADINGS) %
  HEADINGS
/** The angle that a picture in such a direction shows. */
export const shownAngle = (heading: number) =>
  (heading / HEADINGS) * Math.PI * 2

export const MATERIALS: Record<string, Tones> = {
  glass: ['#c8ecf5', '#8fd0e6', '#6db3d0'],
  glint: ['#c8ecf5', '#c8ecf5', '#8fd0e6'],
  tyre: ['#45434e', '#2a2831', '#1f1d26'],
  chrome: ['#e4e7ec', '#c4c8d0', '#9a9fa9'],
  black: ['#4a4854', '#34323c', '#26242c'],
  helmet: ['#4a4854', '#34323c', '#26242c'],
  lamp: ['#fff6cf', '#ffe695', '#e8c566'],
  rear: ['#ee6a4a', '#d2342c', '#9c221f'],
  white: ['#ffffff', '#ecece4', '#bfc3c4'],
  tube: ['#5a5866', '#3a3844', '#2a2832'],
  neon: ['#f2f05a', '#e0dc3a', '#b4b024'],
  spray: ['#d8f2fa', '#c4eaf6', '#a8dcec'],
  dung: ['#7a5232', '#60402a', '#46301f'],
  grass: ['#8cc152', '#6fa53f', '#4f8230'],
  herb: ['#6fa53f', '#558a34', '#3f6d28'],
  beet: ['#f0dcc0', '#dcc0a0', '#b8987a'],
  dirt: ['#8a6242', '#6e4c32', '#523824'],
  shade: ['#b4b8c0', '#8f949e', '#737883'],
  solar: ['#33466e', '#2a3a5c', '#1f2b46'],
  steel: ['#b4bac4', '#9298a4', '#737986'],
  amber: ['#ffd27a', '#ffae2c', '#d8821a'],
  plate: ['#ffffff', '#f4f4ee', '#d5d5cc'],
  shirt: ['#ee7a60', '#e0563f', '#b03f2e'],
  crown: ['#9c5529', '#8a4a24', '#6c3719'],
  locks: ['#9c5529', '#8a4a24', '#6c3719'],
  jeans: ['#5a78b8', '#3f5a94', '#2f4574'],
  belt: ['#4a3a30', '#3a2a20', '#2a1c14'],
  shoe: ['#7a4a2a', '#5a3420', '#442616'],
  scarf: ['#ffe07a', '#ffd24a', '#d9a92f'],
  eye: ['#2b1a24', '#2b1a24', '#2b1a24'],
  wheel: ['#fff3dc', '#f0e2c0', '#cdbb92'],
  reel: ['#ffe07a', '#e8b030', '#b07a1c'],
  mud: ['#6a5f56', '#4a423c', '#38322e'],
  wood: ['#c98f58', '#b98550', '#8a5f38'],
  grain: ['#efcb62', '#dcb045', '#b88a30'],
  husk: ['#d9ae48', '#b88a30', '#94702a'],
  straw: ['#f0d88a', '#dcbf68', '#b89a4a'],
  skin: ['#f8caa2', '#f2b88c', '#d99a70'],
  leather: ['#c98a5a', '#a86a40', '#7c4a2c'],
  pane: ['#d8f2fa', '#b4e2f0', '#8fd0e6'],
  cream: ['#fff6e2', '#f0e2c0', '#c8b48a'],
  log: ['#9a6a40', '#7c5230', '#5a3a20'],
  cloth: ['#ffb070', '#f08a4a', '#c0662e'],
  clothDark: ['#e8904a', '#d07434', '#a45420'],
  curtain: ['#fff3dc', '#f6d9a0', '#d8b070'],
  hair: ['#b86d35', '#8a4a24', '#6c3719'],
}

interface Grid {
  model: Model
  nx: number
  ny: number
  nz: number
  cells: Uint8Array
  names: string[]
  /** So many rows are filled. */
  rows: number
}

/** Half-unit cells, because the art has two pixels per unit. */
function empty(model: Model): Grid {
  const nx = model.length * 2 + 2,
    ny = model.width * 2 + 2,
    nz = model.height * 2,
    cells = new Uint8Array(nx * ny * Math.ceil(nz))
  return { model, nx, ny, nz, cells, names: [''], rows: 0 }
}

/** Fills the cells row by row and stops at `until`. Tells whether all are filled. */
function bake(grid: Grid, until: number) {
  const { model, nx, ny, nz, cells, names } = grid,
    all = ny * Math.ceil(nz)
  while (grid.rows < all) {
    if (performance.now() >= until) return false
    const v = grid.rows % ny,
      k = (grid.rows - v) / ny
    for (let u = 0, i = grid.rows * nx; u < nx; u++, i++) {
      const name = model.at(
        (u + 0.5 - nx / 2) / 2,
        (v + 0.5 - ny / 2) / 2,
        (k + 0.5) / 2,
      )
      if (!name) continue
      let n = names.indexOf(name)
      if (n < 0) n = names.push(name) - 1
      cells[i] = n
    }
    grid.rows++
  }
  return true
}

const grids = new WeakMap<Model, Grid>()
function gridOf(model: Model) {
  let grid = grids.get(model)
  if (!grid) grids.set(model, (grid = empty(model)))
  return grid
}

/**
 * Gets a model ready for `paint`, which takes up to 200 ms for a large one and
 * would stop the game. So call it in each frame, until it says that all is done.
 */
export const prepare = (model: Model, until: number) =>
  bake(gridOf(model), until)

/** The filled cells of a model and what they are made of, to hand them on. */
export function cellsOf(model: Model) {
  const { cells, names } = filled(model)
  return { cells, names }
}

/**
 * Takes cells that were filled elsewhere, so that `prepare` has nothing left to
 * do. What is already filled here stays, as a picture may be drawn from it.
 */
export function install(model: Model, cells: Uint8Array, names: string[]) {
  const grid = gridOf(model),
    all = grid.ny * Math.ceil(grid.nz)
  if (grid.rows === all || cells.length !== grid.cells.length) return
  grids.set(model, { ...grid, cells, names, rows: all })
}

/** The cells of a model, all of them filled. */
function filled(model: Model) {
  const grid = gridOf(model)
  bake(grid, Infinity)
  return grid
}

/** The tones of snow on a vehicle. */
const SNOW = ['#ffffff', '#dfe8f5', '#b6c6de'].map(rgb)
/**
 * For each amount of snow: how much of a vehicle and of its glass is white, and
 * how thick the snow is, in half units.
 */
const COVER: [all: number, glass: number, thick: number][] = [
  [0, 0, 0],
  [0.5, 0, 0],
  [0.85, 0.3, 1],
  [1, 0.65, 2],
  [1, 1, 4],
]
/** No snow stays on people and on reins. */
const PEOPLE = /skin|locks|hair|shirt|scarf|jeans|helm|crown|strap/

/** Where the highest cell of each column of a shape is; -1: there is none. */
const tops = new WeakMap<Grid, Int16Array>()
function topsOf(grid: Grid) {
  let top = tops.get(grid)
  if (top) return top
  const { nx, ny, nz, cells } = grid
  tops.set(grid, (top = new Int16Array(nx * ny).fill(-1)))
  for (let i = 0; i < top.length; i++)
    for (let k = Math.ceil(nz) - 1; k >= 0; k--)
      if (cells[k * nx * ny + i]) {
        top[i] = k
        break
      }
  return top
}

/** How thick the snow is on each column of a shape; -1: there is none. */
function snowOn(grid: Grid, amount: number, clear: boolean) {
  const { nx, ny, cells, names } = grid,
    top = topsOf(grid),
    [all, glass, most] = COVER[amount],
    thick = new Int8Array(nx * ny).fill(-1),
    bare = names.map((name) => PEOPLE.test(name))
  for (let v = 0, i = 0; v < ny; v++)
    for (let u = 0; u < nx; u++, i++) {
      const k = top[i]
      if (k < 0) continue
      const n = cells[k * nx * ny + i],
        share = names[n] !== 'glass' ? all : clear ? 0 : glass
      if (bare[n] || noise(u, v, 5, 71) * 0.75 + hash(u, v, 72) * 0.25 >= share)
        continue
      // Towards an edge it gets thinner, so that it looks round.
      const falls = (far: number) =>
        [far, -far].some(
          (d) =>
            u + d < 0 ||
            v + d < 0 ||
            u + d >= nx ||
            v + d >= ny ||
            top[i + d] < k - 3 ||
            top[i + d * nx] < k - 3,
        )
      thick[i] = Math.max(
        Math.min(1, most),
        most - (falls(1) ? 2 : falls(2) ? 1 : 0),
      )
    }
  return thick
}

/** The tone of snow: slopes are a little darker, or roof and bonnet would be one. */
function snowTone(
  { nx, ny }: Grid,
  top: Int16Array,
  thick: Int8Array,
  u: number,
  v: number,
  k: number,
) {
  const i = v * nx + u,
    high = top[i] + thick[i]
  if (k < high - 3) return SNOW[2]
  if (k < high) return SNOW[1]
  const slope = (a: number, b: number) => {
    if (a < 0 || b < 0 || a >= nx || b >= ny) return false
    const other = b * nx + a
    return Math.abs(top[other] + thick[other] - high) > 1
  }
  return slope(u - 1, v) ||
    slope(u + 1, v) ||
    slope(u, v - 1) ||
    slope(u, v + 1)
    ? SNOW[1]
    : SNOW[0]
}

const seats = new WeakMap<Grid, Seat[]>()
/** Who is painted onto the windows of a model. */
function seated(grid: Grid) {
  let found = seats.get(grid)
  if (!found) seats.set(grid, (found = seatsOf(grid)))
  return found
}
/** So many pixels a figure is high, with room for its edge. */
const TALL = 44
/** The eyes are so many pixels below the upper edge of its picture. */
const EYES = 18
/** In a window that is higher than this, in pixels, more than the head is seen ... */
const HIGH = 30
/** ... and so far to each side. */
const SHOULDERS = 15
/** The edge of a figure, its shadow and the light on glass. */
const EDGE = '#3a2118',
  DARK = [26, 32, 64, 62],
  GLINT = [232, 248, 252]
/** Further away than anything is. */
const FAR = 9999
/** What faces up, and the sides; as the places of their tones. */
const UP = 0,
  SIDE = 1,
  END = 2

/** So many columns of a picture are drawn before the clock is looked at. */
const COLUMNS = 6

/** Only so much of the height of a vehicle throws a shadow, in units: it stays small. */
const LOW = 20

/** A picture of a vehicle and where the middle of its ground is in it. */
export interface Picture {
  canvas: Canvas
  dx: number
  dy: number
  /** How far the vehicle itself reaches above its place, in units. */
  rise?: number
  /** Where somebody is seen behind glass, from its place, in units. */
  faces?: [x: number, y: number][]
  /** So far down the screen its middle is seen from its place; see `lead`. */
  lead?: number
  /** Where the sun was when its shadow was drawn, see `faded`. */
  cast?: string
}

/**
 * Draws a vehicle that points to one of the headings: in flat colours and hardly
 * from above, with whoever rides on it as they look on foot. For what flies the body
 * and its shadow are drawn one by one. `look` is who rides on it, `guest` a second
 * person, and `snow` how much lies on it, from 0 to 4.
 */
export const paint = (
  model: Model,
  heading: number,
  colours: Record<string, Tones>,
  only?: 'body' | 'shadow',
  look?: Look,
  snow = 0,
  guest?: Look,
): Picture =>
  painting(model, heading, colours, only, look, snow, guest)(Infinity)!

/**
 * The same in parts, since a lorry takes a phone a while: call what this returns in
 * each frame, until it gives the picture. The model has to be ready, see `prepare`.
 */
export const painting = (
  model: Model,
  heading: number,
  colours: Record<string, Tones>,
  only?: 'body' | 'shadow',
  look?: Look,
  snow = 0,
  guest?: Look,
): Job => job(model, heading, colours, { only, look, snow, guest })

/**
 * Draws a thing that lies or stands on the ground, or a wagon on its rails: as
 * everywhere on the map the ground is seen from above and heights point up the screen.
 */
export const paintFromAbove = (
  model: Model,
  heading: number,
  colours: Record<string, Tones>,
  only?: 'body' | 'shadow',
  snow = 0,
): Picture => job(model, heading, colours, { only, snow, depth: 1 })(Infinity)!

/** The blades of a rotor, which is as flat in every direction while it turns. */
export const paintBlades = (
  model: Model,
  heading: number,
  only: 'body' | 'shadow',
): Picture => job(model, heading, {}, { only, snow: 0, depth: 0.2 })(Infinity)!

/** Goes on until a time and returns the picture once it is done. */
type Job = (until: number) => Picture | undefined

function job(
  model: Model,
  heading: number,
  colours: Record<string, Tones>,
  {
    only,
    look,
    snow,
    guest,
    depth,
  }: {
    only?: 'body' | 'shadow'
    look?: Look
    snow: number
    guest?: Look
    /** How much of the depth is seen, if not as of vehicles. */
    depth?: number
  },
): Job {
  const grid = filled(model),
    { nx, ny, cells, names } = grid,
    layer = nx * ny,
    peaks = topsOf(grid),
    nz = Math.ceil(grid.nz) + COVER[snow][2],
    angle = shownAngle(heading),
    // Exactly along the picture, or there would be steps in straight lines.
    c = heading % (HEADINGS / 2) === HEADINGS / 4 ? 0 : Math.cos(angle),
    s = heading % (HEADINGS / 2) ? Math.sin(angle) : 0,
    /** So many rows a step into the depth is. */
    deep = depth ?? tilt(s),
    above = deep === 1,
    // From the side, thin snow on slanted windows would be nothing but stripes.
    thick = snow ? snowOn(grid, snow, !above && snow < 4) : undefined,
    people = [
      { figure: model.figure, look, second: '' },
      { figure: model.guest, look: guest, second: '2' },
    ].flatMap(({ figure, look, second }) =>
      figure ? [{ figure, look: look ?? stranger(colours, second) }] : [],
    ),
    // Without its shadow, the sun does not matter.
    sun = falling(),
    east = only === 'body' ? 0 : sun.x,
    south = only === 'body' ? 0 : sun.y,
    /** So many half units the top is that throws a shadow. */
    peak = Math.min(nz, above ? Infinity : 2 * LOW),
    // So many half units each step of a shadow goes up; a long one needs more of them.
    rung = Math.min(2, 1.6 / Math.max(0.1, Math.hypot(east, south))),
    steps = Math.ceil(peak / rung),
    halfW =
      Math.ceil((Math.abs(c) * nx + Math.abs(s) * ny) / 2) +
      1 +
      Math.ceil(peak * Math.abs(east)),
    halfN =
      Math.ceil((Math.abs(s) * nx + Math.abs(c) * ny) / 2) +
      1 +
      Math.ceil(peak * Math.abs(south)),
    room = Math.max(0, ...people.map(({ figure }) => figure.z + TALL - nz)),
    w = 2 * halfW,
    h = 2 * Math.ceil((nz + room + 2 * halfN * deep) / 2),
    [body, g] = mk(w / 2, h / 2),
    id = g.createImageData(w, h),
    [shade, q] = raw(w, h),
    dark = q.createImageData(w, h),
    // The cell that each pixel shows, how far away it is, and from where it is seen.
    hit = new Int32Array(w * h).fill(-1),
    far = new Int16Array(w * h).fill(FAR),
    facing = new Uint8Array(w * h),
    white = thick && new Uint8Array(w * h),
    tones = names.map((n) => (n ? (colours[n] ?? MATERIALS[n]).map(rgb) : [])),
    glassy = names.map(isGlass),
    /** Does it show more of its front or rear than of its side? */
    nose = Math.abs(s) > Math.abs(c),
    ahead = s > 0 ? 1 : -1,
    beside = c > 0 ? 1 : -1,
    // What a line of sight passes, from near to far: how far, where, how high.
    depths = new Int16Array(2 * halfN),
    wheres = new Int32Array(2 * halfN),
    highs = new Int16Array(2 * halfN)
  const cell = (u: number, v: number, k: number) => {
    if (u < 0 || v < 0 || k < 0 || u >= nx || v >= ny) return false
    const i = v * nx + u
    return (k < grid.nz && cells[k * layer + i] > 0) || snowy(i, k)
  }
  /** Is there snow in this cell, or on it as a dusting? */
  const snowy = (i: number, k: number) =>
    !!thick &&
    thick[i] >= 0 &&
    k <= peaks[i] + thick[i] &&
    k > peaks[i] - (thick[i] ? 0 : 1)
  const column = (i: number) => {
    const X = i + 0.5 - halfW,
      right = X * c + nx / 2,
      down = -X * s + ny / 2
    let n = 0,
      most = 0
    for (let e = 0; e < 2 * halfN; e++) {
      const Y = halfN - e - 0.5,
        u = Math.floor(right + Y * s),
        v = Math.floor(down + Y * c)
      if (u < 0 || v < 0 || u >= nx || v >= ny) continue
      const where = v * nx + u,
        high = peaks[where] + Math.max(0, thick?.[where] ?? 0)
      if (high < 0) continue
      depths[n] = e
      wheres[n] = where
      highs[n++] = high
      most = Math.max(most, high + 1 + e * deep)
    }
    if (only !== 'shadow')
      for (let j = Math.max(0, Math.floor(h - 1 - most)); j < h; j++) {
        const row = h - 1 - j
        for (let m = 0; m < n; m++) {
          const k = Math.floor(row - depths[m] * deep)
          if (k < 0) break
          if (k > highs[m]) continue
          const where = wheres[m],
            snows = !!thick && snowy(where, k)
          if (!snows && !cells[k * layer + where]) continue
          const o = j * w + i,
            u = where % nx,
            v = (where - u) / nx
          hit[o] = k * layer + where
          far[o] = depths[m]
          if (snows) white![o] = 1
          facing[o] = above
            ? fromAbove(u, v, k)
            : sideOf(
                Math.abs(s) > 0.05 && !cell(u + ahead, v, k),
                Math.abs(c) > 0.05 && !cell(u, v + beside, k),
              )
          break
        }
      }
    if (only === 'body') return
    for (let j = 0; j < h; j++) {
      const Y = halfN - (h - j - 0.5) / deep
      // The shadow falls away from the sun, as those of the houses.
      for (let n = 0; n < steps; n++) {
        const up = Math.floor(n * rung),
          x = X - east * up,
          y = Y - south * up,
          u = Math.floor(x * c + y * s + nx / 2),
          v = Math.floor(y * c - x * s + ny / 2)
        if (u < 0 || v < 0 || u >= nx || v >= ny) continue
        const where = v * nx + u
        if (
          above ? up < grid.nz && cells[up * layer + where] : peaks[where] >= up
        ) {
          dark.data.set(DARK, (j * w + i) * 4)
          break
        }
      }
    }
  }
  /** Front or rear is seen, a side, or only what faces up. */
  const sideOf = (front: boolean, side: boolean) =>
    !front && !side
      ? UP
      : front && side
        ? nose
          ? END
          : SIDE
        : front
          ? END
          : SIDE
  // For what is seen from above: the step out of each side, and how much it faces the
  // viewer in the south and the shade in the east.
  const sides = [
    [1, 0, s, c],
    [-1, 0, -s, -c],
    [0, 1, c, -s],
    [0, -1, -c, s],
  ].sort((a, b) => b[2] - a[2])
  const fromAbove = (u: number, v: number, k: number) => {
    const side = sides.find(([a, b]) => !cell(u + a, v + b, k))
    // Slanted glass would get stripes from its steps.
    if (
      !cell(u, v, k + 1) &&
      !(side && names[cells[k * layer + v * nx + u]] === 'glass')
    )
      return UP
    return side && side[3] < 0.5 ? SIDE : END
  }
  const set = (o: number, colour: ArrayLike<number>) => {
    id.data.set(colour, o * 4)
    id.data[o * 4 + 3] = 255
  }
  // Who is behind glass; the one further away is drawn first.
  const behind =
      only === 'shadow' || people.length
        ? []
        : seated(grid).toSorted(
            (a, b) => a.x * s + a.y * c - (b.x * s + b.y * c),
          ),
    faces: [number, number][] = []
  /** Gives all that is seen its colour. */
  const colour = () => {
    const slanted = Math.abs(c) > 0.25 && Math.abs(s) > 0.25,
      // The side that is turned away is only a little darker, or it would look round.
      dim = tones.map(
        ([, lit, shaded]) => lit?.map((one, i) => (one + shaded[i]) / 2) ?? [],
      )
    for (let o = 0; o < hit.length; o++) {
      const at = hit[o]
      if (at < 0) continue
      const n = cells[at],
        lit = (facing[o] === END) === nose
      let tone = facing[o]
      if (!above) {
        const up = far[o - w] ?? FAR
        tone = tone === UP ? 0 : 1
        // An edge above gets light, and what is below an edge lies in the shade.
        if (tone && up > far[o] + 5) tone = 0
        else if (!tone && far[o] > up + 5) tone = 1
        if (tone)
          for (let i = 1; i <= 4; i++) if (far[o - i * w] < far[o] - 4) tone = 2
      }
      if (white?.[o] && (!n || !tone)) {
        const where = at % layer,
          u = where % nx,
          k = (at - where) / layer
        set(o, snowTone(grid, peaks, thick!, u, (where - u) / nx, k))
      } else if (!above && (glassy[n] || (behind.length && isPerson(names[n]))))
        set(
          o,
          rgb(
            MATERIALS.glass[names[n] === 'glint' ? 0 : slanted && !lit ? 2 : 1],
          ),
        )
      else
        set(
          o,
          !above && tone === 1 && slanted && !lit ? dim[n] : tones[n][tone],
        )
    }
  }
  /** Draws a figure with its edge where `may` allows it. */
  const over = (
    figure: Canvas,
    x: number,
    y: number,
    may: (o: number, column: number) => boolean,
  ) => {
    const drawn = outline(figure, EDGE),
      { width, height } = drawn,
      { data } = drawn.getContext('2d')!.getImageData(0, 0, width, height)
    for (let j = 0; j < height; j++)
      for (let i = 0; i < width; i++) {
        const X = Math.round(x) - 2 + i,
          Y = Math.round(y) - 2 + j,
          from = (j * width + i) * 4,
          o = Y * w + X
        if (data[from + 3] < 200 || X < 0 || Y < 0 || X >= w || Y >= h) continue
        if (may(o, X)) set(o, data.subarray(from, from + 3))
      }
  }
  const helmet = (colours.paint ?? MATERIALS.rear)[1]
  /** Draws the figures in the windows. */
  const seat = () => {
    const shown = white ? hit.map((at, o) => (white[o] ? -1 : at)) : hit,
      window = names.map((n) => isGlass(n) || isPerson(n)),
      pane = (o: number) => shown[o] >= 0 && window[cells[shown[o]]],
      taken = new Uint8Array(w * h)
    for (const one of behind) {
      const at = windowOf(grid, one, shown, w, c, s)
      if (!at) continue
      const middle = Math.round(at[0]),
        row = Math.round(at[1]),
        open = (j: number) =>
          j >= 0 &&
          j < h &&
          [-4, -2, 0, 2, 4].some((x) => pane(j * w + middle + x))
      // How high the window is there; a high one shows more than the head.
      let top = row,
        low = row
      while (open(top - 1)) top--
      while (open(low)) low++
      const high = low - top,
        who = one.second ? guest : look,
        figure = bust(
          who ?? stranger(colours, one.second ? '2' : ''),
          c,
          s,
          one.helmet ? 'helmet' : 'own',
          helmet,
        ),
        y =
          high > HIGH
            ? low - Math.min(38, high - 2) - 4
            : top + high / 2 - EYES + (who?.child ? 1 : 0)
      over(
        figure,
        middle - figure.width / 2,
        y,
        (o, x) =>
          pane(o) && Math.abs(x - middle) < SHOULDERS && !!(taken[o] = 1),
      )
      faces.push([(middle - halfW) / 2, y / 2 + EYES / 2])
    }
    // Windows without anybody shine a little.
    if (!nose)
      for (let o = 0; o < taken.length; o++)
        if (
          !taken[o] &&
          shown[o] >= 0 &&
          glassy[cells[shown[o]]] &&
          ((o % w) + Math.floor(o / w)) % 29 < 2
        )
          set(o, GLINT)
  }
  const ride = () => {
    const seats = people
      .map(({ figure, look }) => {
        const { x, y = 0, z, head } = figure
        return {
          x: x * c - y * s,
          e: halfN - (x * s + y * c),
          z,
          picture: bust(look, c, s, head, helmet),
        }
      })
      .sort((a, b) => b.e - a.e)
    for (const { x, e, z, picture } of seats)
      over(
        picture,
        halfW + x - picture.width / 2,
        h - z - e * deep - picture.height + 1,
        (o) => far[o] > e - 7,
      )
  }
  let i = 0
  return (until) => {
    const begun = i
    for (; i < w; i++) {
      // Some columns each time, so that it ends even when there is never time.
      if (i > begun && i % COLUMNS === 0 && performance.now() > until)
        return undefined
      column(i)
    }
    const first = depth ? 0 : lead(model.length, s),
      // To the pixel
      dy = Math.round(h - halfN * deep - first * 2) / 2 + 1
    if (only !== 'shadow') {
      colour()
      if (!above) seat()
      ride()
      g.putImageData(id, 0, 0)
    }
    q.putImageData(dark, 0, 0)
    const drawn = outline(body, '#241a24'),
      [canvas, p] = mk(drawn.w, drawn.h)
    if (only !== 'body') p.drawImage(shade, 1, 1, w / 2, h / 2)
    if (only !== 'shadow') put(p, drawn, 0, 0)
    let top = 3
    while (top < id.data.length && !id.data[top]) top += 4
    return {
      canvas,
      dx: halfW / 2 + 1,
      dy,
      rise: dy - 1 - Math.floor(top / 4 / w) / 2,
      faces: faces.map(([x, y]) => [x, y + 1 - dy]),
      lead: first,
      cast: only === 'body' ? undefined : sun.key,
    }
  }
}

/** The picture without the empty rows above and below a long vehicle. */
export function trimmed(
  { canvas, dx, dy, ...rest }: Picture,
  { length, width, height }: Model,
  heading: number,
): Picture {
  const turn = (heading / HEADINGS) * Math.PI * 2,
    half =
      (Math.abs(Math.sin(turn)) * length + Math.abs(Math.cos(turn)) * width) /
      2,
    // The shadow reaches a bit further.
    long = height * Math.abs(falling().y),
    top = Math.max(0, Math.floor(dy - half - Math.max(height, long) - 4)),
    bottom = Math.min(canvas.h, Math.ceil(dy + half + long + 4)),
    [c, g] = mk(canvas.w, bottom - top)
  g.drawImage(canvas, 0, -top, canvas.w, canvas.h)
  return { ...rest, canvas: c, dx, dy: dy - top }
}
