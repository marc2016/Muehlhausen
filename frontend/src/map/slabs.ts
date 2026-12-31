import type { Marks } from '../marks/marks'
import { hash } from './art'

/** A place without snow, or with grit on it: a box with round corners, in units. */
export interface Stroke {
  x: number
  y: number
  /** Half its width and half its height. */
  w: number
  h: number
  /** How far the snow has covered it again, from 0 to 1. */
  cover: number
  grit: boolean
}

/** A heap of snow beside a cleared place. */
export interface Heap {
  x: number
  y: number
  /** One of the pictures of a heap. */
  sort: number
}

/** What the number of a cleared place says: one of the shovel, or a piece of a lane. */
export const ACROSS = 1
export const UPWARDS = 2

/** A snowman is made of the heaps up to this far away. */
export const ROLLED = 64
export const HEAPS = 6

const inside = (s: Stroke, x: number, y: number, more = 0) =>
  Math.abs(s.x - x) < s.w + more && Math.abs(s.y - y) < s.h + more

const heaps = new WeakMap<object, Heap>()

/** The lanes and the grit of the players near a view. */
export function strokesOf(
  marks: Pick<Marks, 'all'>,
  near: (at: { x: number; y: number }) => boolean,
): { strokes: Stroke[]; heaps: Heap[] } {
  const strokes: Stroke[] = [],
    piles: Heap[] = []
  for (const mark of marks.all()) {
    const { kind, sort, x, y } = mark
    if (!near(mark)) continue
    if (kind === 'grit') {
      strokes.push({ x, y, w: 15, h: 9, cover: 0, grit: true })
      continue
    }
    if (kind !== 'cleared' || !sort) continue
    const across = sort === ACROSS
    strokes.push({
      x,
      y,
      w: across ? 14 : 9.5,
      h: across ? 8.5 : 13,
      cover: 0,
      grit: false,
    })
    let heap = heaps.get(mark)
    if (!heap) {
      const r = hash(x, y, 51),
        side = hash(x, y, 52) < 0.5 ? -1 : 1
      heap = across
        ? { x, y: y + 12, sort: Math.floor(r * HEAPS) }
        : { x: x + 16 * side, y: y + 3, sort: Math.floor(r * HEAPS) }
      heaps.set(mark, heap)
    }
    piles.push(heap)
  }
  return { strokes, heaps: piles }
}

/**
 * The heaps that are to be seen: not on what is cleared, not all in one place, and not
 * those of which somebody has made a snowman.
 */
export function lying(
  piles: readonly Heap[],
  strokes: readonly Stroke[],
  snowmen: readonly { x: number; y: number }[],
): Heap[] {
  const seen: Heap[] = []
  for (const heap of piles) {
    const { x, y } = heap
    if (
      snowmen.some((s) => Math.hypot(s.x - x, s.y - y) < ROLLED) ||
      strokes.some((s) => !s.grit && inside(s, x, y - 2)) ||
      seen.some((h) => Math.abs(h.x - x) < 19 && Math.abs(h.y - y) < 10)
    )
      continue
    seen.push(heap)
  }
  return seen
}
