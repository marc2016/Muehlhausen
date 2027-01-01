import { type Canvas, disc, mk, outline, put, R } from './art'
import type { Side } from './player'

/** Somebody with a full shopping bag; the feet stay in the middle at the lower edge. */
export function withBag(who: Canvas, side: Side): Canvas {
  const w = Math.max(who.w, 26),
    [c, g] = mk(w, who.h),
    [b, h] = mk(6, 10)
  // Leek and bread look out of a bag of cloth.
  R(h, 4, 0, 1, 4, '#6fae4a')
  R(h, 4, 2.5, 1, 2, '#e8f0d0')
  disc(h, 2, 3, 1, 1.5, '#c98a45')
  R(h, 0, 4, 6, 6, '#e4d3a8')
  R(h, 0, 9, 6, 1, '#c4ae7c')
  R(h, 2, 6, 2, 2, '#5f9a4a')
  const bag = outline(b),
    // In the hand that holds no umbrella.
    x = w / 2 + [-7, 2, -2, 7][side] - bag.w / 2,
    y = who.h - 2 - bag.h,
    figure = () => put(g, who, (w - who.w) / 2, 0)
  if (side !== 3) figure()
  put(g, bag, Math.round(x), y)
  if (side === 3) figure()
  return c
}
