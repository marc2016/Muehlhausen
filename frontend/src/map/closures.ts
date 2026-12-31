import type { Closure, Point } from './map'

/** Whoever drives to a closed place turns or stops so far before it, in metres. */
const BEFORE = 4
/** What lies up to this far behind belongs to the closed end. */
const BEHIND = 40

/** How far a place lies out of the map from a closure, and beside its middle. */
const seen = ([x, y, u, v]: Closure, [px, py]: Point) => ({
  out: (px - x) * u + (py - y) * v,
  aside: Math.abs((py - y) * u - (px - x) * v),
})

/**
 * What is left of a piece of a street, in metres: the piece itself, the part
 * inside if a closure is on it, or nothing if it is behind one. The end that
 * is cut off is `before` metres in front of the closure.
 */
export function open(
  closures: readonly Closure[] | undefined,
  a: Point,
  b: Point,
  before = BEFORE,
): [Point, Point] | null {
  for (const c of closures ?? []) {
    const p = seen(c, a),
      q = seen(c, b),
      from = p.out + before,
      to = q.out + before,
      room = c[4] + 3
    if (from <= 0 && to <= 0) continue
    if (from > 0 && to > 0) {
      const nearer = p.out < q.out ? p : q
      if (nearer.out < BEHIND && nearer.aside < room) return null
      continue
    }
    const t = from / (from - to),
      cut: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    if (seen(c, cut).aside > room) continue
    return from > 0 ? [cut, b] : [a, cut]
  }
  return [a, b]
}
