import type { MapImages } from './map'

/** Pixels along the side of a square. Smaller squares are more often equal, but need a longer list. */
const BITS = 4,
  SIDE = 1 << BITS,
  LAST = SIDE - 1

/**
 * A picture with one number for each pixel, kept in squares. Most of the map
 * is the same everywhere, and squares with the same content are kept once.
 * It has no functions of its own, because it is sent to the helpers.
 */
export interface Squares {
  /** Squares in a row of the map. */
  across: number
  /** Numbers in a row of a square. Those to blend in have one row and column of their neighbours. */
  row: number
  /** Where the square of each place begins in `data`. */
  from: Uint32Array
  data: Uint8Array
}

/** What the map knows about its ground. */
export interface Surface {
  land: Squares
  /** The distance to water, asphalt and dirt. */
  edges: [Squares, Squares, Squares]
  walks: Squares
  /** Whole, as there is only one for every four metres. */
  heights: Uint8ClampedArray
}

/** The number that is everywhere in a square, or -1 if there are several. */
function flat(
  all: Uint8ClampedArray,
  width: number,
  height: number,
  left: number,
  top: number,
  row: number,
  step: number,
  first: number,
) {
  const right = Math.min(width, left + row),
    bottom = Math.min(height, top + row),
    v = all[(top * width + left) * step + first]
  for (let y = top; y < bottom; y++) {
    const to = (y * width + right) * step + first
    for (let o = (y * width + left) * step + first; o < to; o += step)
      if (all[o] !== v) return -1
  }
  return v
}

/** Keeps every `step`th number of a picture, beginning with the one at `first`. */
export function squares(
  all: Uint8ClampedArray,
  width: number,
  height: number,
  blended: boolean,
  step = 1,
  first = 0,
): Squares {
  const across = Math.ceil(width / SIDE),
    down = Math.ceil(height / SIDE),
    row = blended ? SIDE + 1 : SIDE,
    size = row * row,
    from = new Uint32Array(all.length ? across * down : 0),
    one = new Uint8Array(size),
    /** The squares with the same sum of their content. */
    known = new Map<number, number[]>()
  /** The squares that are the same all over, by their number: nearly all of them are. */
  const even = new Map<number, number>()
  let data = new Uint8Array(all.length ? size * 64 : 0),
    end = 0
  for (let n = 0; n < from.length; n++) {
    const left = (n % across) * SIDE,
      top = Math.floor(n / across) * SIDE,
      v = flat(all, width, height, left, top, row, step, first),
      alike = even.get(v)
    if (alike !== undefined) {
      from[n] = alike
      continue
    }
    let sum = 0
    for (let j = 0, o = 0; j < row; j++) {
      const y = Math.min(height - 1, top + j) * width
      for (let i = 0; i < row; i++, o++) {
        const v = all[(y + Math.min(width - 1, left + i)) * step + first]
        one[o] = v
        sum = (Math.imul(sum, 31) + v) | 0
      }
    }
    let same = known.get(sum)
    if (!same) known.set(sum, (same = []))
    let at = same.find((k) => {
      for (let o = 0; o < size; o++) if (data[k + o] !== one[o]) return false
      return true
    })
    if (at === undefined) {
      if (end + size > data.length) {
        const more = new Uint8Array(data.length * 2)
        more.set(data)
        data = more
      }
      data.set(one, (at = end))
      same.push(at)
      end += size
    }
    from[n] = at
    if (v >= 0) even.set(v, at)
  }
  return { across, row, from, data: data.slice(0, end) }
}

/** The number of a pixel. */
export const pixelOf = (
  { across, row, from, data }: Squares,
  i: number,
  j: number,
) =>
  data[from[(j >> BITS) * across + (i >> BITS)] + (j & LAST) * row + (i & LAST)]

/** The number between four pixels, for a picture that is `blended`. */
export function between(
  { across, row, from, data }: Squares,
  u: number,
  v: number,
) {
  const a = u | 0,
    b = v | 0,
    p = u - a,
    q = v - b,
    i = from[(b >> BITS) * across + (a >> BITS)] + (b & LAST) * row + (a & LAST)
  return (
    (data[i] * (1 - p) + data[i + 1] * p) * (1 - q) +
    (data[i + row] * (1 - p) + data[i + row + 1] * p) * q
  )
}

/** The pictures of a map with so many metres, in squares. */
export const surfaceOf = (
  { land, edges, walks, heights }: MapImages,
  width: number,
  height: number,
): Surface => ({
  land: landSquares(land, width * 2, height * 2),
  edges: edgeSquares(edges, width, height),
  walks: walkSquares(walks, width, height),
  heights,
})
export const landSquares = (all: Uint8ClampedArray, w: number, h: number) =>
  squares(all, w, h, false)
export const walkSquares = (all: Uint8ClampedArray, w: number, h: number) =>
  squares(all, w, h, true)
export const edgeSquares = (
  all: Uint8ClampedArray,
  w: number,
  h: number,
  size = 4,
): Surface['edges'] => [
  squares(all, w, h, true, size, 0),
  squares(all, w, h, true, size, 1),
  squares(all, w, h, true, size, 2),
]

export const buffersOf = ({ land, edges, walks, heights }: Surface) => [
  ...[land, ...edges, walks].flatMap(({ from, data }) => [
    from.buffer as ArrayBuffer,
    data.buffer as ArrayBuffer,
  ]),
  heights.buffer as ArrayBuffer,
]

export const bytesOf = (ground: Surface) =>
  buffersOf(ground).reduce((sum, { byteLength }) => sum + byteLength, 0)
