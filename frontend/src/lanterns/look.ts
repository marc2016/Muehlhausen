import { type Canvas, type Ctx, half, mix, mk, outline, R } from '../map/art'
import { PAPERS } from './lanterns'

/** How large a lantern is in the hand, in units. */
const WIDE = 11,
  HIGH = 15
/** The pictures get smaller in so many steps on the way up. */
const STEPS = 5

/** A lantern with the middle of its lower rim at (x, y). */
export function lantern(
  g: Ctx,
  sort: number,
  x: number,
  y: number,
  lit: boolean,
  scale = 1,
  flicker = 0,
) {
  const paper = PAPERS[sort] ?? PAPERS[0],
    w = WIDE * scale,
    h = HIGH * scale
  for (let v = 0; v < h; v += 0.5) {
    const up = v / h,
      // Wide at the shoulders, round above, and narrow at the rim.
      side =
        (w / 2) *
        (up > 0.72 ? Math.sqrt(1 - ((up - 0.72) / 0.3) ** 2) : 0.72 + up * 0.39)
    // The light comes from the flame below.
    const shade = lit
      ? up < 0.45 + flicker * 0.08
        ? mix('#fff6c4', paper, up * 1.6)
        : mix(paper, '#8a3a2a', (up - 0.45) * 0.45)
      : mix(paper, '#7d6a74', 0.12 + up * 0.1)
    R(g, x - side, y - v - 0.5, side * 2, 0.5, shade)
    // Two folds in the paper.
    if (scale > 0.6)
      for (const fold of [-0.42, 0.36])
        R(g, x + fold * side, y - v - 0.5, 0.5, 0.5, mix(shade, '#8a3a2a', 0.2))
  }
  const rim = half(w * 0.72)
  R(g, x - rim / 2, y - 0.5, rim, 0.5, '#7a4a30')
  // The tea light hangs in the opening.
  R(g, x - 1, y - 0.5, 2, 1, lit ? '#fff' : '#cfd3dc')
  if (lit) R(g, x - 0.5, y - 2.5 - flicker * 0.5, 1, 2, '#fff')
}

const pictures = new Map<string, Canvas>()

/** A lit lantern of some size. */
function glowing(sort: number, size: number, flicker: 0 | 1): Canvas {
  const step = Math.round(size * STEPS * 2) / (STEPS * 2),
    key = `${sort},${step},${flicker}`
  let c = pictures.get(key)
  if (!c) {
    const w = Math.ceil(WIDE * step) + 2,
      h = Math.ceil(HIGH * step) + 2,
      [d, g] = mk(w, h)
    lantern(g, sort, w / 2, h - 1, true, step, flicker)
    pictures.set(key, (c = outline(d, 'rgba(120,50,30,.55)')))
  }
  return c
}

/** Above the night, because the paper shines by itself. */
const DEPTH = 2e6 + 1.5
/** How far the rim is above the lower edge of the picture. */
const RIM = 2

/** The picture of a lit lantern with its rim at (x, y), and where it belongs. */
export function lanternAt(
  sort: number,
  { x, y, size }: { x: number; y: number; size: number },
  time: number,
) {
  const c = glowing(sort, size, Math.sin(time * 5 + sort * 2) > 0.3 ? 1 : 0)
  return {
    c,
    x: half(x - c.w / 2),
    y: half(y - c.h + RIM),
    base: DEPTH,
  }
}

let icon: Canvas | undefined
export function lanternIcon(): Canvas {
  if (!icon) {
    const [d, g] = mk(16, 16)
    lantern(g, 2, 8, 15, true)
    icon = outline(d)
  }
  return icon
}
