import { type Canvas, mk, outline, put, raw, rgb } from '../map/art'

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
}

/** So many directions are drawn; more are not told apart. */
export const HEADINGS = 32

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
  bake(gridOf(model), until)

/** How far a shadow moves to the east and south per unit of height. */
export const SHADOW = [0.35, 0.2]

/** A picture of a vehicle and where the middle of its ground is in it. */
export interface Picture {
  canvas: Canvas
  dx: number
  dy: number
  /** How far the vehicle itself reaches above its place, in units. */
  rise?: number
}

/**
 * Draws a vehicle that points to one of the headings. As everywhere on the map
 * the ground is seen from above and heights point up the screen. For what flies
 * the body and its shadow are drawn one by one.
 */
export function paint(
  model: Model,
  heading: number,
  colours: Record<string, Tones>,
  only?: 'body' | 'shadow',
): Picture {
  const grid = gridOf(model)
  bake(grid, Infinity)
  const { nx, ny, nz, cells, names } = grid,
    angle = (heading / HEADINGS) * Math.PI * 2,
    c = Math.cos(angle),
    s = Math.sin(angle),
    reach = Math.ceil(Math.hypot(nx, ny) / 2) + 6,
    w = reach * 2,
    h = reach * 2 + nz,
    tones = names.map((n) => n && (colours[n] ?? MATERIALS[n]).map(rgb)),
    [body, g] = mk(w / 2, h / 2),
    id = g.createImageData(w, h),
    [shade, q] = raw(w, h),
    dark = q.createImageData(w, h)
  const cell = (u: number, v: number, k: number) =>
    u >= 0 && v >= 0 && k >= 0 && u < nx && v < ny && k < nz
      ? cells[(k * ny + v) * nx + u]
      : 0
  // The sides of the vehicle: the step out of it and how much it faces the
  // viewer in the south and the shade in the east.
  const sides = [
    [1, 0, s, c],
    [-1, 0, -s, -c],
    [0, 1, c, -s],
    [0, -1, -c, s],
  ].sort((a, b) => b[2] - a[2])
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const X = i + 0.5 - reach,
        o = (j * w + i) * 4
      // One step down is one step to the north; so the line of sight goes on.
      const Y = j + 0.5 - reach - 1
      const right = X * c + Y * s + nx / 2,
        down = Y * c - X * s + ny / 2,
        first = Math.max(0, enter(right, -s, nx), enter(down, -c, ny)),
        last = Math.min(nz, leave(right, -s, nx), leave(down, -c, ny))
      for (let t = first; t < last; t++) {
        const k = nz - 1 - t,
          across = right - t * s,
          along = down - t * c
        if (across < 0 || along < 0 || across >= nx || along >= ny) continue
        const u = across | 0,
          v = along | 0,
          n = cells[(k * ny + v) * nx + u]
        if (!n) continue
        const side = sides.find(([a, b]) => !cell(u + a, v + b, k))
        let tone = side && side[3] < 0.5 ? 1 : 2
        // Slanted glass would get stripes from its steps.
        if (!cell(u, v, k + 1) && !(side && names[n] === 'glass')) tone = 0
        id.data.set(tones[n][tone] as unknown as number[], o)
        id.data[o + 3] = 255
        break
      }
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
    }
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
  }
}
