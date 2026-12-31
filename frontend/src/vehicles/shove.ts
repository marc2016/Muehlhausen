import { distance, type Drive, type Motion, rim, wrap } from './drive'

type Spot = Pick<Motion, 'x' | 'y' | 'angle'>
type Size = Pick<Drive, 'length' | 'width'>

/** What can be pushed aside: a vehicle, with all that hangs on it. */
export interface Body {
  parts: { at: Spot; size: Drive }[]
}

/** A pushed vehicle pushes the next one, but no longer rows. */
const ROW = 3

/** Do two vehicles touch? Both sides are asked, for a corner may be inside. */
function touch(a: Spot, as: Size, b: Spot, bs: Size) {
  const far = (as.length + as.width + bs.length + bs.width) / 2
  if (Math.abs(a.x - b.x) > far || Math.abs(a.y - b.y) > far) return []
  return [
    ...rim(a as Motion, as as Drive).filter(
      ([x, y]) => distance(b, bs, x, y) <= 0,
    ),
    ...rim(b as Motion, bs as Drive).filter(
      ([x, y]) => distance(a, as, x, y) <= 0,
    ),
  ]
}

const weight = ({ parts }: Body) =>
  parts.reduce((sum, { size }) => sum + size.length * size.width, 0)

/**
 * Where everything goes when a vehicle moves by (mx, my) to `next`, or null if
 * something in its way cannot give way. Nothing is moved here. `heavy` is the
 * weight of all that is pushed.
 */
export function shove(
  next: Spot,
  size: Drive,
  [mx, my]: [number, number],
  bodies: Body[],
  blocked: (x: number, y: number) => boolean,
): { moves: Map<Body, Spot[]>; heavy: number } | null {
  const moves = new Map<Body, Spot[]>(),
    spots = (body: Body) => moves.get(body) ?? body.parts.map(({ at }) => at)

  /** Makes room for what now stands at `by`. */
  const clear = (by: Spot, wide: Drive, done: Body[], row: number): boolean => {
    for (const body of bodies) {
      if (done.includes(body)) continue
      const now = spots(body),
        hits = body.parts.flatMap((part, i) =>
          touch(by, wide, now[i], part.size),
        )
      if (!hits.length) continue
      if (row > ROW || !away(body, hits, by, wide, done, row)) return false
    }
    return true
  }

  const away = (
    body: Body,
    hits: [number, number][],
    by: Spot,
    wide: Drive,
    done: Body[],
    row: number,
  ): boolean => {
    const now = spots(body),
      [first] = now,
      c = Math.cos(by.angle),
      s = Math.sin(by.angle),
      side = (first.y - by.y) * c - (first.x - by.x) * s < 0 ? -1 : 1,
      // Pushed at a corner it turns; what hangs together does not.
      rx = hits.reduce((sum, [x]) => sum + x, 0) / hits.length - first.x,
      ry = hits.reduce((sum, [, y]) => sum + y, 0) / hits.length - first.y,
      [{ size: own }] = body.parts,
      spin =
        now.length > 1
          ? 0
          : (rx * my - ry * mx) / (own.length ** 2 / 12 + rx * rx + ry * ry)
    for (const more of [0, 0.5, 1, 2, 4])
      for (const [ahead, across] of more
        ? [
            [1 + more, 0],
            [1, more],
          ]
        : [[1, 0]])
        for (const turn of spin ? [spin, 0] : [0]) {
          const then = now.map(({ x, y, angle }) => ({
            x: x + mx * ahead - s * side * across,
            y: y + my * ahead + c * side * across,
            angle: wrap(angle + turn),
          }))
          if (
            then.some(
              (at, i) =>
                touch(by, wide, at, body.parts[i].size).length ||
                rim(at as Motion, body.parts[i].size).some(([x, y]) =>
                  blocked(x, y),
                ),
            )
          )
            continue
          const before = new Map(moves)
          moves.set(body, then)
          if (
            then.every((at, i) =>
              clear(at, body.parts[i].size, [...done, body], row + 1),
            )
          )
            return true
          moves.clear()
          for (const [key, value] of before) moves.set(key, value)
        }
    return false
  }

  if (!clear(next, size, [], 1)) return null
  let heavy = 0
  for (const body of moves.keys()) heavy += weight(body)
  return { moves, heavy }
}
