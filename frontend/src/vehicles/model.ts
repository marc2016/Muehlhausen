import {
  type Canvas,
  faceOf,
  hash,
  type Look,
  mk,
  noise,
  outline,
  put,
  raw,
  rgb,
  SCALE,
} from '../map/art'
import { behindGlass } from './rider'
import {
  isGlass,
  isPerson,
  type Seat,
  seatsOf,
  second as secondOf,
  windowOf,
} from './windows'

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

/**
 * Head and body of a rider, drawn as the figures on foot: seen less from above
 * than the vehicle, in flat colours and with a face.
 */
export interface Figure {
  /** Where its middle and its lower edge are on the vehicle, in half units. */
  x: number
  z: number
  /** So far to the right of the middle, in half units. */
  y?: number
  model: Model
  /** The same for a child, and by how many half units it is lower. */
  child: Model
  less: number
  /** Without it, the face is behind a visor. */
  face: boolean
}

/** So much of the depth of a figure is seen; of a vehicle it is all. */
const DEPTH = 0.5
/** Further to the right than this a figure is in the shade, in half units. */
const SHADED = 6

/** The materials of a rider, with their tone or, without one, light and shade. */
const FLAT: Record<string, [material: string, tone?: number]> = {
  skin: ['skin'],
  face: ['skin'],
  locks: ['locks'],
  crown: ['crown'],
  shirt: ['shirt'],
  scarf: ['scarf'],
  jeans: ['jeans'],
  shoe: ['shoe'],
  belt: ['belt', 1],
  hatTop: ['black', 0],
  hatSide: ['black', 2],
  helmTop: ['paint', 0],
  helm: ['paint', 1],
  helmLow: ['paint', 2],
  stripe: ['white', 0],
  visorTop: ['glass', 0],
  visor: ['glass', 2],
  visorEdge: ['black', 1],
}
const EYE = rgb('#2b1a24'),
  CHEEK = rgb('#ef9a80'),
  MOUTH = rgb('#a04a3a')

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

/** After so many steps a way from `at` comes into the range up to `end` ... */
const enter = (at: number, step: number, end: number) =>
  step ? Math.floor((step > 0 ? -at : end - at) / step) : 0
/** ... and after so many it is out of it. */
const leave = (at: number, step: number, end: number) =>
  step ? Math.ceil((step > 0 ? end - at : -at) / step) + 1 : Infinity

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
  bake(gridOf(model), until) &&
  [model.figure, model.guest].every(
    (one) => !one || bake(gridOf(one.model), until),
  )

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

/**
 * What is seen of a face from a direction with the cosine `c` and the sine `s`:
 * how far to the right of the middle and how high, its size and its colour, in
 * pixels. In a slanted shape of cubes it would fall apart.
 */
export function features(c: number, s: number) {
  const list: [x: number, z: number, w: number, h: number, colour: number[]][] =
      [],
    add = (
      ahead: number,
      side: number,
      z: number,
      w: number,
      h: number,
      colour: number[],
    ) =>
      list.push([
        Math.round((ahead * c - side * s) * SCALE - w / 2),
        Math.round(z * SCALE),
        w,
        Math.ceil(h * SCALE),
        colour,
      ])
  // From behind there is none, and from the side only what is on that side.
  if (s < -0.3) return list
  const front = s > 0.5
  for (const side of front ? [-1, 1] : [0]) {
    add(front ? 6 : 7, side * 4, 23, 2, 6, EYE)
    if (front && Math.abs(c) < 0.3) add(6, side * 7.5, 21, 3, 2, CHEEK)
  }
  if (front) add(6, 0, 20, 3, 1, MOUTH)
  return list
}

/**
 * Puts beard, glasses and the like from a figure on foot onto a rider, seen from
 * a direction as in `features`. Calls `set` for each pixel, counted as there.
 */
function adorn(
  look: Look,
  c: number,
  s: number,
  set: (x: number, z: number, colour: Uint8ClampedArray) => void,
) {
  if (s < -0.3) return
  const front = s > 0.5,
    from = faceOf(look, front ? 0 : c < 0 ? 1 : 2)
  if (!from) return
  const { data, width, height } = from
    .getContext('2d')!
    .getImageData(0, 0, from.width, from.height)
  // The middle of the face is 19 pixels from the left; it narrows as it turns.
  for (let at = -16; at < 16; at++) {
    const x = (at + 0.5) / SCALE - 0.5,
      across = front ? (x + 0.5 - Math.round(6 * c)) / s : (x + 0.5) / c,
      i = Math.floor(across + 19)
    if (i < 0 || i >= width) continue
    for (let row = 0; row < height * SCALE; row++) {
      const j = Math.floor((row + 0.5) / SCALE),
        o = (j * width + i) * 4
      if (data[o + 3])
        set(at, Math.round(42 * SCALE) - row, data.subarray(o, o + 3))
    }
  }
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
const PEOPLE =
  /skin|hatSide|hatTop|face|locks|hair|shirt|scarf|jeans|helm|visor|crown|strap/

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
function snowOn(grid: Grid, amount: number) {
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
        share = names[n] === 'glass' ? glass : all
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
/** The eyes of a figure are so many pixels above its lower edge. */
const EYES = 17
/** The edge of a figure behind glass, and the seat where nobody is seen. */
const EDGE = rgb('#3a2a38'),
  EMPTY = rgb(MATERIALS.glass[1])

/** So many rows of a picture are drawn before the clock is looked at. */
const ROWS = 8

/** How far a shadow moves to the east and south per unit of height. */
export const SHADOW = [0.35, 0.2]

/** A picture of a vehicle and where the middle of its ground is in it. */
export interface Picture {
  canvas: Canvas
  dx: number
  dy: number
  /** How far the vehicle itself reaches above its place, in units. */
  rise?: number
  /** Where somebody is seen behind glass, from its place, in units. */
  faces?: [x: number, y: number][]
}

/**
 * Draws a vehicle that points to one of the headings. As everywhere on the map
 * the ground is seen from above and heights point up the screen. For what flies
 * the body and its shadow are drawn one by one. `look` is who rides on it,
 * and `snow` how much lies on it, from 0 to 4.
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
 * The same in parts, since a lorry takes a phone a twentieth of a second:
 * call what this returns in each frame, until it gives the picture. The model
 * has to be ready, see `prepare`.
 */
export function painting(
  model: Model,
  heading: number,
  colours: Record<string, Tones>,
  only?: 'body' | 'shadow',
  look?: Look,
  snow = 0,
  guest?: Look,
): (until: number) => Picture | undefined {
  const grid = filled(model),
    { nx, ny, cells, names } = grid,
    thick = snow ? snowOn(grid, snow) : undefined,
    peaks = thick && topsOf(grid),
    nz = grid.nz + COVER[snow][2],
    { figure } = model,
    angle = (heading / HEADINGS) * Math.PI * 2,
    c = Math.cos(angle),
    s = Math.sin(angle),
    reach = Math.ceil(Math.hypot(nx, ny) / 2) + 6,
    w = reach * 2,
    h = reach * 2 + nz,
    toned = (n: string) => n && (colours[n] ?? MATERIALS[n]).map(rgb),
    tones = names.map((n) => toned((figure && FLAT[n]?.[0]) ?? n)),
    // Who sits on it: the driver and, if there is one, a second person.
    people = [
      { figure, look, second: '' },
      { figure: model.guest, look: guest, second: '2' },
    ].flatMap(({ figure, look, second }) => {
      if (!figure) return []
      const { x, y = 0 } = figure,
        man = filled(look?.child ? figure.child : figure.model)
      return {
        figure,
        look,
        man,
        tones: man.names.map((n) => {
          const name = FLAT[n]?.[0] ?? n
          return toned(colours[name + second] ? name + second : name)
        }),
        // The middle on the ground
        manX: x * c - y * s,
        manY: x * s + y * c,
      }
    }),
    [body, g] = mk(w / 2, h / 2),
    id = g.createImageData(w, h),
    [shade, q] = raw(w, h),
    dark = q.createImageData(w, h)
  /** Is there snow in this cell, or on it as a dusting? */
  const white = (i: number, k: number) =>
    !!thick &&
    thick[i] >= 0 &&
    k <= peaks![i] + thick[i] &&
    k > peaks![i] - (thick[i] ? 0 : 1)
  const cell = (u: number, v: number, k: number) =>
    u >= 0 && v >= 0 && k >= 0 && u < nx && v < ny && k < nz
      ? cells[(k * ny + v) * nx + u] || +white(v * nx + u, k)
      : 0
  // The sides of the vehicle: the step out of it and how much it faces the
  // viewer in the south and the shade in the east.
  const sides = [
    [1, 0, s, c],
    [-1, 0, -s, -c],
    [0, 1, c, -s],
    [0, -1, -c, s],
  ].sort((a, b) => b[2] - a[2])
  const manX = people[0]?.manX ?? 0,
    // Which pixels show the first person (1) or their face (2), or the second (3, 4).
    face = figure?.face ? new Uint8Array(w * h) : undefined
  /** The tone of a rider at this place: flat, with a strip of shade. */
  const flat = (name: string, X: number, high: boolean, middle = manX) =>
    FLAT[name][1] ??
    (high && X - middle > SHADED && !(name === 'face' && Math.abs(c) > 0.5)
      ? 2
      : 1)
  /** Draws whoever the line of sight meets first before step `end`. */
  const meet = (X: number, Y: number, o: number, end: number) => {
    people.forEach(({ figure, man, tones, manX, manY }, i) => {
      const x = X - manX,
        top = nz - figure.z - man.nz
      if (Math.abs(x) > Math.hypot(man.nx, man.ny) / 2) return
      for (let t = Math.max(0, top); t < Math.min(end, top + man.nz); t++) {
        const y = (Y - t - manY) / DEPTH,
          u = Math.floor(x * c + y * s + man.nx / 2),
          v = Math.floor(y * c - x * s + man.ny / 2)
        if (u < 0 || v < 0 || u >= man.nx || v >= man.ny) continue
        const k = man.nz - 1 - (t - top),
          n = man.cells[(k * man.ny + v) * man.nx + u]
        if (!n) continue
        const name = man.names[n],
          tone = flat(name, X, true, manX)
        id.data.set(tones[n][tone] as unknown as number[], o)
        id.data[o + 3] = 255
        if (face) face[o / 4] = i * 2 + (name === 'face' ? 2 : 1)
        // Nobody behind this one is seen here.
        end = t
        return
      }
    })
  }
  // Who sits behind glass; the one further away is drawn first.
  const behind =
      only === 'shadow' || figure
        ? []
        : seated(grid).toSorted(
            (a, b) => a.x * s + a.y * c - (b.x * s + b.y * c),
          ),
    hit = behind.length ? new Int32Array(w * h).fill(-1) : undefined,
    faces: [number, number][] = []
  /** Draws the figures in the windows, in place of what the model has there. */
  const seat = (hit: Int32Array) => {
    const window = names.map((n) => isGlass(n) || isPerson(n)),
      paint = (o: number, colour: ArrayLike<number>) => {
        id.data.set(colour, o * 4)
        id.data[o * 4 + 3] = 255
      },
      clear = (o: number) => hit[o] >= 0 && window[cells[hit[o]]]
    for (let o = 0; o < hit.length; o++)
      if (hit[o] >= 0 && isPerson(names[cells[hit[o]]])) paint(o, EMPTY)
    for (const one of behind) {
      const at = windowOf(grid, one, hit, w, c, s)
      if (!at) continue
      const who = one.second ? guest : look,
        man = filled(behindGlass(!!who?.child, one.helmet)),
        tones = man.names.map((n) => {
          const name = FLAT[n]?.[0] ?? n,
            own = one.second ? secondOf(name) : name
          return toned(colours[own] ? own : name) as number[][]
        }),
        middle = Math.round(at[0]),
        row = Math.round(at[1]),
        foot = row + EYES,
        half = Math.ceil(Math.hypot(man.nx, man.ny) / 2),
        // Which pixels show this figure (1) or its face (2)
        drawn = new Uint8Array(w * h)
      faces.push([(middle - reach) / 2, (row - reach - nz) / 2])
      for (let j = Math.max(0, foot - man.nz - half); j < h; j++) {
        if (j > foot + half) break
        for (
          let i = Math.max(0, middle - half);
          i < Math.min(w, middle + half);
          i++
        ) {
          const o = j * w + i
          if (!clear(o)) continue
          const x = i + 0.5 - middle
          for (let k = man.nz - 1; k >= 0; k--) {
            // The front of the head is nearer to the viewer than its middle.
            const y = (j + k + 4.5 - foot) / DEPTH,
              u = Math.floor(x * c + y * s + man.nx / 2),
              v = Math.floor(y * c - x * s + man.ny / 2)
            if (u < 0 || v < 0 || u >= man.nx || v >= man.ny) continue
            const n = man.cells[(k * man.ny + v) * man.nx + u]
            if (!n) continue
            const name = man.names[n]
            paint(o, tones[n][flat(name, i + 0.5, true, middle)])
            drawn[o] = name === 'face' ? 2 : 1
            break
          }
        }
      }
      for (let o = w; o < drawn.length - w; o++)
        if (
          !drawn[o] &&
          (drawn[o - 1] || drawn[o + 1] || drawn[o - w] || drawn[o + w]) &&
          clear(o)
        )
          paint(o, EDGE)
      for (const [x, z, wide, high, colour] of features(c, s))
        for (let b = 0; b < high; b++)
          for (let a = 0; a < wide; a++) {
            const o = (foot - z - b) * w + middle + x + a
            if (drawn[o] === 2) paint(o, colour)
          }
      if (who)
        adorn(who, c, s, (x, z, colour) => {
          const o = (foot - z) * w + middle + x
          if (drawn[o]) paint(o, colour)
        })
    }
  }
  let j = 0
  return (until) => {
    const begun = j
    for (; j < h; j++) {
      // Some rows each time, so that it ends even when there is never time.
      if (j > begun && j % ROWS === 0 && performance.now() > until)
        return undefined
      for (let i = 0; i < w; i++) {
        const X = i + 0.5 - reach,
          o = (j * w + i) * 4
        // One step down is one step to the north; so the line of sight goes on.
        const Y = j + 0.5 - reach - 1
        const right = X * c + Y * s + nx / 2,
          down = Y * c - X * s + ny / 2,
          first = Math.max(0, enter(right, -s, nx), enter(down, -c, ny)),
          last = Math.min(nz, leave(right, -s, nx), leave(down, -c, ny))
        let seen = nz
        for (let t = first; t < last; t++) {
          const k = nz - 1 - t,
            across = right - t * s,
            along = down - t * c
          if (across < 0 || along < 0 || across >= nx || along >= ny) continue
          const u = across | 0,
            v = along | 0,
            n = cells[(k * ny + v) * nx + u],
            snowy = white(v * nx + u, k)
          if (!n && !snowy) continue
          seen = t
          // Nobody is seen through snow on a window.
          if (hit && !snowy) hit[j * w + i] = (k * ny + v) * nx + u
          if (!snowy && figure && FLAT[names[n]]) {
            const tone = flat(names[n], X, k >= figure.z)
            id.data.set(tones[n][tone] as unknown as number[], o)
            id.data[o + 3] = 255
            break
          }
          const side = sides.find(([a, b]) => !cell(u + a, v + b, k))
          let tone = side && side[3] < 0.5 ? 1 : 2
          // Slanted glass would get stripes from its steps.
          if (!cell(u, v, k + 1) && (snowy || !(side && names[n] === 'glass')))
            tone = 0
          // Of a dusting only what faces up is white.
          const colour =
            snowy && (!n || !tone)
              ? snowTone(grid, peaks!, thick!, u, v, k)
              : tones[n][tone]
          id.data.set(colour as unknown as number[], o)
          id.data[o + 3] = 255
          break
        }
        // Whoever rides in the open is seen through a windscreen, as far as the next
        // thing behind it.
        if (people.length && seen < nz)
          for (; seen < last; seen++) {
            const u = Math.floor(right - seen * s),
              v = Math.floor(down - seen * c)
            if (u < 0 || v < 0 || u >= nx || v >= ny) continue
            const k = nz - 1 - seen,
              n = cells[(k * ny + v) * nx + u]
            if (white(v * nx + u, k) || (n && !isGlass(names[n]))) break
          }
        meet(X, Y, o, seen)
        // The shadow falls to the south-east, as those of the houses.
        const du = -0.7 * c - 0.4 * s,
          dv = 0.7 * s - 0.4 * c,
          ground = j + 0.5 - nz - reach
        const left = X * c + ground * s + nx / 2,
          top = ground * c - X * s + ny / 2,
          from = Math.max(0, enter(left, du, nx), enter(top, dv, ny)),
          to = Math.min(nz / 2, leave(left, du, nx), leave(top, dv, ny))
        for (let n = from; n < to; n++) {
          const k = n * 2,
            su = left + n * du,
            sv = top + n * dv
          if (su < 0 || sv < 0 || su >= nx || sv >= ny) continue
          if (cells[(k * ny + (sv | 0)) * nx + (su | 0)]) {
            dark.data.set([26, 32, 64, 62], o)
            break
          }
        }
        for (const { figure, man } of people) {
          if (dark.data[o + 3]) break
          for (let k = 0; k < man.nz; k += 2) {
            const n = (k + figure.z) / 2,
              u = Math.floor(left + n * du - nx / 2 - figure.x + man.nx / 2),
              v = Math.floor(
                top + n * dv - ny / 2 - (figure.y ?? 0) + man.ny / 2,
              )
            if (u < 0 || v < 0 || u >= man.nx || v >= man.ny) continue
            if (man.cells[(k * man.ny + v) * man.nx + u]) {
              dark.data.set([26, 32, 64, 62], o)
              break
            }
          }
        }
      }
    }
    if (face)
      people.forEach(({ figure, look, manX, manY }, i) => {
        const less = look?.child ? figure.less : 0,
          own = i * 2
        // The front of the head is nearer to the viewer than its middle.
        const foot =
          Math.round(reach + nz + manY + 10 * SCALE * DEPTH) - figure.z + less
        for (const [x, z, wide, high, colour] of features(c, s))
          for (let b = 0; b < high; b++)
            for (let a = 0; a < wide; a++) {
              const at = (foot - z - b) * w + Math.round(reach + manX) + x + a
              if (face[at] === own + 2) id.data.set(colour, at * 4)
            }
        if (look)
          adorn(look, c, s, (x, z, colour) => {
            const at = (foot - z) * w + Math.round(reach + manX) + x
            if (face[at] === own + 1 || face[at] === own + 2)
              id.data.set(colour, at * 4)
          })
      })
    if (hit) seat(hit)
    g.putImageData(id, 0, 0)
    q.putImageData(dark, 0, 0)
    const drawn = outline(body, '#241a24'),
      [canvas, p] = mk(drawn.w, drawn.h)
    if (only !== 'body') p.drawImage(shade, 1, 1, w / 2, h / 2)
    if (only !== 'shadow') put(p, drawn, 0, 0)
    const first = id.data.findIndex((value, i) => i % 4 === 3 && value > 0),
      row = Math.floor(first / 4 / w)
    return {
      canvas,
      dx: reach / 2 + 1,
      dy: (reach + nz) / 2 + 1,
      rise: (reach + nz - row) / 2 + 1,
      faces,
    }
  }
}

/** The picture without the empty rows above and below a long vehicle. */
export function trimmed(
  { canvas, dx, dy }: Picture,
  { length, width, height }: Model,
  heading: number,
): Picture {
  const turn = (heading / HEADINGS) * Math.PI * 2,
    half =
      (Math.abs(Math.sin(turn)) * length + Math.abs(Math.cos(turn)) * width) /
      2,
    top = Math.max(0, Math.floor(dy - half - height - 4)),
    // The shadow reaches a bit further down.
    bottom = Math.min(canvas.h, Math.ceil(dy + half + height * 0.5 + 4)),
    [c, g] = mk(canvas.w, bottom - top)
  g.drawImage(canvas, 0, -top, canvas.w, canvas.h)
  return { canvas: c, dx, dy: dy - top }
}
