import { type Canvas, disc, mk, outline, put, R } from './art'
import type { Side } from './player'

/** Somebody with a full shopping bag; the feet stay in the middle at the lower edge. */
export function withBag(who: Canvas, side: Side): Canvas {
  const w = Math.max(who.w, 30),
    [c, g] = mk(w, who.h),
    [b, h] = mk(8, 13)
  // Leek and bread look out of a bag of cloth.
  R(h, 5, 0, 1.5, 5, '#6fae4a')
  R(h, 5.5, 3, 1, 3, '#e8f0d0')
  disc(h, 2.5, 4, 1.5, 2, '#c98a45')
  R(h, 0.5, 5, 7, 8, '#e4d3a8')
  R(h, 0.5, 11.5, 7, 1.5, '#c4ae7c')
  R(h, 2.5, 7.5, 3, 2.5, '#5f9a4a')
  const bag = outline(b),
    // In the hand that holds no umbrella.
    x = w / 2 + [-9, 2, -2, 9][side] - bag.w / 2,
    y = who.h - 3 - bag.h,
    figure = () => put(g, who, (w - who.w) / 2, 0)
  if (side !== 3) figure()
  put(g, bag, Math.round(x), y)
  if (side === 3) figure()
  return c
}
