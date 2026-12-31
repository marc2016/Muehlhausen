import { M } from '../map/map'
import type { Route } from './navigation'

/** So far apart the marks on the ground are, in units. */
const GAP = 2.5 * M
/** The first mark is so far ahead of the player. */
const FIRST = 2 * M
/** Light runs along the way: so often a second, over so many units. */
const PACE = 0.5,
  WAVE = 14 * M

export interface Mark {
  x: number
  y: number
  /** The direction of the way. */
  u: number
  v: number
  /** From 0 to 1. */
  light: number
}

/** The marks of a way in a part of the map, from the player on. */
export function* marks(
  { points, far }: Route,
  at: number,
  time: number,
  view: { x: number; y: number; w: number; h: number },
  gap = GAP,
): Generator<Mark> {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]],
      long = far[i] - far[i - 1]
    if (
      far[i] < at + FIRST ||
      !long ||
      Math.max(a.x, b.x) < view.x ||
      Math.max(a.y, b.y) < view.y ||
      Math.min(a.x, b.x) > view.x + view.w ||
      Math.min(a.y, b.y) > view.y + view.h
    )
      continue
    const u = (b.x - a.x) / long,
      v = (b.y - a.y) / long
    // They lie still on the ground, wherever the player is.
    for (
      let s = Math.ceil(Math.max(far[i - 1], at + FIRST) / gap) * gap;
      s < far[i];
      s += gap
    ) {
      const phase = (((s / WAVE - time * PACE) % 1) + 1) % 1
      yield {
        x: a.x + u * (s - far[i - 1]),
        y: a.y + v * (s - far[i - 1]),
        u,
        v,
        light: phase ** 3,
      }
    }
  }
}
