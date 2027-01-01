import {
  type Canvas,
  hash,
  mix,
  noise,
  raw,
  type Rgb,
  rgb,
  type SeasonName,
} from '../map/art'
import { CROPS } from '../map/map'
import {
  CELL,
  type Cover,
  COVERS,
  ROWS,
  type Soil,
  SOILS,
  TILE,
  type Tile,
} from './fields'

/** Pixels of the art per unit, per square and per tile. */
const PX = 2
const SIDE = CELL * PX
const SIZE = TILE * PX

/**
 * `b` is the way across the rows and `a` the one along them, `n` a cloudy noise and `h`
 * a fine one, `x` and `y` the pixel on the map.
 */
type Pattern = (
  b: number,
  n: number,
  h: number,
  a: number,
  x: number,
  y: number,
) => string | null

const pick = (tones: string[], n: number, h: number) =>
  tones[Math.min(tones.length - 1, ((n * 0.6 + h * 0.4) * tones.length) | 0)]
const at = (b: number, period: number) => ((b % period) + period) % period

const FINE = ['#7a5030', '#845838', '#8e6040']
const SOIL: Record<Exclude<Soil, 'none'>, Pattern> = {
  ploughed: (b, n, h) => {
    const p = at(b, 7)
    return pick(
      p < 2
        ? ['#4a2e1c', '#553620']
        : p < 5
          ? ['#74492a', '#805232']
          : ['#93613a', '#9c6a42'],
      n,
      h,
    )
  },
  fine: (_, n, h) => pick(FINE, n, h),
  sown: (b, n, h) =>
    at(b, 6.4) < 1.4 ? (h < 0.55 ? '#7fc04a' : '#5c3a22') : pick(FINE, n, h),
  stubble: (b, n, h) =>
    pick(
      at(b, 5) < 1.6
        ? ['#d9b45a', '#e8c86c', '#f2d880']
        : ['#b98a4e', '#c4965a'],
      n,
      h,
    ),
  green: (b, n, h, a) => {
    const d = at(b, 6.4)
    return d < 3.2 + hash(a | 0, (b / 6.4) | 0, 5) * 1.4
      ? pick(['#4f9a38', '#66b244', '#86cc58'], n, h)
      : pick(FINE, n, h)
  },
  tall: (b, n, h) =>
    at(b, 6.4) < 1 && h < 0.7
      ? '#37702c'
      : pick(['#4a8f36', '#5da544', '#74ba50'], n, h),
  ripe: (_b, _n, h, _a, x, y) => stalks(CROPS.wheat, h, x, y),
  corn: (_b, _n, h, _a, x, y) => stalks(CROPS.maize, h, x, y, '#dcbe5a'),
  beets: (b, n, h, a) => {
    const row = Math.floor(b / 9),
      d = Math.hypot(at(b, 9) - 4.5, at(a + row * 4, 8.5) - 4.2)
    if (d < 1.1) return '#b8507a'
    return d < 3.5 + h * 0.9
      ? pick(['#3f8a35', '#5da544', '#7cc254'], n, h)
      : pick(FINE, n, h)
  },
  mown: (_, n, h) => pick(['#a3c566', '#b0cf72', '#bcd87e'], n, h),
}
const COVER: Record<Exclude<Cover, 'none'>, Pattern> = {
  straw: (_, n, h) => pick(['#d8b04a', '#efcf6e', '#fbe496'], n, h),
  laid: (_, n, h) => pick(['#86ae42', '#96bc50', '#a6ca5e'], n, h),
  swath: (_, n, h) => pick(['#6f9434', '#84a842', '#9aba52'], n, h),
  slurry: (b, n, h) =>
    at(b, 7.2) < 2.6 ? pick(['#4a3a20', '#574626'], n, h) : null,
  dung: (_, n, h) =>
    h < 0.36 ? pick(['#5a3c22', '#6e4a2c', '#8a6234'], n, h * 2.7) : null,
}

/** Crops as the map draws them: [plain, light, dark], and sometimes a cob. */
function stalks(
  [plain, light, dark]: string[],
  h: number,
  x: number,
  y: number,
  cob?: string,
) {
  const u = at(x, 9),
    n = hash((x / 9) | 0, (y / 7) | 0, 43),
    m = at(y + ((n * 7) | 0), 7)
  if (cob) {
    const a = Math.abs(u - 4)
    if (n > 0.6 && m < 3 && a < 2) return cob
    if (a === 0 || m === a || m === a + 3) return light
    return a === 4 || h < 0.25 ? dark : plain
  }
  if (u === 8 || (u === 6 && m > 4)) return dark
  if (((u === 3 || u === 4) && m < 4) || (u === 2 && m === 1)) return light
  if (u === 5 && m === 3) return light
  return h < 0.1 ? dark : plain
}

const colours = new Map<string, Rgb>()
/** In winter a little snow lies on everything. */
const shown = (tone: string, winter: boolean) => {
  const name = `${tone}${winter}`
  let c = colours.get(name)
  if (!c)
    colours.set(name, (c = rgb(winter ? mix(tone, '#eaf2fb', 0.2) : tone)))
  return c
}

/** Draws what changed in a tile into its picture. */
export function paintTile(tile: Tile, canvas: Canvas, season: SeasonName) {
  if (!tile.dirty) return
  const [u0, v0, u1, v1] = tile.dirty,
    w = (u1 - u0) * SIDE,
    h = (v1 - v0) * SIDE,
    side = TILE / CELL,
    g = canvas.getContext('2d')!,
    id = g.createImageData(w, h),
    winter = season === 'winter'
  tile.dirty = null
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const X = u0 * SIDE + i,
        Y = v0 * SIDE + j,
        cell = ((Y / SIDE) | 0) * side + ((X / SIDE) | 0),
        soil = SOILS[tile.soil[cell]],
        cover = COVERS[tile.cover[cell]]
      if (soil === 'none' && cover === 'none') continue
      const x = tile.x + X / PX,
        y = tile.y + Y / PX,
        cloud = noise(x * PX, y * PX, 9, 1),
        grain = hash(x * PX, y * PX, 3)
      const tone = (pattern: Pattern, row: number) => {
        const angle = (row / ROWS) * Math.PI
        return pattern(
          y * Math.cos(angle) - x * Math.sin(angle),
          cloud,
          grain,
          x * Math.cos(angle) + y * Math.sin(angle),
          x * PX,
          y * PX,
        )
      }
      const colour =
        (cover !== 'none' && tone(COVER[cover], tile.coverRows[cell])) ||
        (soil !== 'none' && tone(SOIL[soil], tile.soilRows[cell]))
      if (!colour) continue
      const [r, green, b] = shown(colour, winter)
      id.data.set([r, green, b, 255], (j * w + i) * 4)
    }
  g.putImageData(id, u0 * SIDE, v0 * SIDE)
}

export function tileCanvas(): Canvas {
  const [canvas] = raw(SIZE, SIZE)
  canvas.w = canvas.h = TILE
  return canvas
}

/** Everything in a tile has to be drawn again, as after a change of season. */
export const spoil = (tile: Tile) =>
  (tile.dirty = [0, 0, TILE / CELL, TILE / CELL])
