import type { Model } from './model'

type At = Model['at']

export const model = (
  length: number,
  width: number,
  height: number,
  at: At,
): Model => ({ length, width, height, at })
const { abs, hypot, max } = Math
/** A pair of wheels: middle at cx, radius r, from b0 to b1 beside the middle. */
export const wheel = (
  x: number,
  b: number,
  z: number,
  cx: number,
  r: number,
  b0: number,
  b1: number,
) => {
  const d = hypot(x - cx, z - r)
  if (d >= r || b <= b0 || b >= b1) return undefined
  if (d < r * 0.52 && b > b1 - 0.8) return 'rim'
  const turn = ((Math.atan2(z - r, x - cx) / Math.PI) * r * 1.4 + 100) % 2
  return r > 6 && d > r - 1.1 && turn < 1 ? 'mud' : 'tyre'
}
/** The drawbar, a narrow triangle that ends at `to`. */
export const bar = (
  x: number,
  b: number,
  z: number,
  from: number,
  to: number,
  h = 6,
) =>
  x > from &&
  x < to &&
  abs(z - h) < 1 &&
  abs(b - max(0, (to - 2 - x) * 0.4)) < 1
    ? 'black'
    : undefined
/** The frame behind the tractor that carries an implement. */
export const mount = (x: number, b: number, z: number, at: number) =>
  (x > at - 1.5 &&
    x < at &&
    b < 5 &&
    z > 5 &&
    z < 14 &&
    abs(b - (14 - z) * 0.45) < 1.1) ||
  (x > at - 1 && x < at + 4 && b > 3 && b < 4.2 && z > 5 && z < 6.4)
    ? 'seam'
    : undefined
/** A cabin with glass on all sides and, if `driven`, the player in it. */
export const cab = (
  driven: boolean,
  x: number,
  y: number,
  z: number,
  x0: number,
  x1: number,
  w: number,
  z0: number,
  z1: number,
  cy = 0,
) => {
  const b = abs(y - cy)
  if (x < x0 || x > x1 || b > w || z < z0 || z >= z1) return undefined
  if (z >= z1 - 2.5) return 'paint'
  if (z < z0 + 2) return 'paint'
  const edge = x > x1 - 0.8 || x < x0 + 0.8,
    side = b > w - 0.6
  if ((edge && b > w - 1.1) || (side && (x > x1 - 1.3 || x < x0 + 1.3)))
    return 'black'
  if (driven && z < z1 - 5.5 && z > z0 + 2) {
    const head = z > z0 + 5,
      high = z > z0 + 8
    if (edge && b < 3)
      return !head ? 'shirt' : high || x < x0 + 1 ? 'hair' : 'skin'
    if (side && abs(x - (x0 + x1) / 2) < 2.6)
      return !head ? 'shirt' : high || x < (x0 + x1) / 2 - 1 ? 'hair' : 'skin'
  }
  return z > z1 - 5 ? 'glint' : 'glass'
}

/** The same machine a little higher, for one that hangs behind the tractor. */
export const lifted = (from: Model, by: number): Model =>
  model(from.length, from.width, from.height + by, (x, y, z) =>
    from.at(x, y, z - by),
  )

/** The same machine with its wings folded up; they begin `from` the middle. */
export const folded = (of: Model, from: number, thick: number): Model =>
  model(
    of.length,
    (from + thick) * 2 + 2,
    Math.ceil(of.width / 2 - from + thick),
    (x, y, z) => {
      const b = abs(y),
        side = Math.sign(y) || 1
      if (b < from) return of.at(x, y, z)
      // The top of a wing faces inwards once it stands.
      return b < from + thick
        ? of.at(x, side * (from + z - 2), from + thick - b)
        : undefined
    },
  )
