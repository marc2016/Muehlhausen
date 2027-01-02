import {
  type Canvas,
  type Ctx,
  type Look,
  mix,
  mk,
  person,
  R,
} from '../map/art'
import { MATERIALS, type Tones } from './model'

/** What somebody has on their head; `own` is their own hair or hat. */
export type Head = 'own' | 'helmet' | 'visor' | 'topHat'

const dark = (c: string, by = 0.25) => mix(c, '#1c1030', by),
  light = (c: string) => mix(c, '#ffffff', 0.5),
  BLACK = '#34323c',
  STRIPE = '#fff8ea'

/** A helmet on a figure; side 0 is from the front, 2 to the right and 3 from behind. */
function helmet(g: Ctx, side: number, c: string, full: boolean) {
  R(g, 5, -2.5, 9, 1, c)
  R(g, 3.5, -1.5, 12, 2, c)
  R(g, 2.5, 0.5, 14, 4, c)
  R(g, 2.5, 3.5, 14, 1, dark(c))
  R(g, 14.5, 0, 2, 4, dark(c, 0.15))
  R(g, 5, -1, 3, 0.5, light(c))
  R(g, 4, -0.5, 1.5, 1, light(c))
  if (full) {
    R(g, 3, 4.5, 13, 8, c)
    R(g, 3, 10, 13, 1, dark(c))
    R(g, 14, 4.5, 2, 8, dark(c, 0.15))
    const [x, wide] = side ? [10, 6.5] : [5, 9]
    if (side !== 3) {
      R(g, x, 5.5, wide, 4, '#6db3d0')
      R(g, x, 5.5, wide, 1, '#c8ecf5')
    }
  }
  if (side === 2) {
    R(g, 3, 1.5, full ? 12 : 13, 1.5, STRIPE)
    if (!full) R(g, 9, 4.5, 0.5, 7.5, BLACK)
    return
  }
  R(g, 8.5, -2.5, 2, full && side ? 13 : 6, STRIPE)
  // The strap
  if (!full && !side) for (const x of [3.5, 14.5]) R(g, x, 4.5, 1, 7, BLACK)
}

/** The hat of a coachman. */
function topHat(g: Ctx) {
  R(g, 4, -3, 11, 5, '#34323c')
  R(g, 4, -3, 11, 0.5, '#4a4854')
  R(g, 4, 0.5, 11, 1, '#e8b030')
  R(g, 1.5, 2, 16, 1.5, '#26242c')
}

/** The same for a child, whose body is shorter. */
const HIPS = { adult: 20, child: 17.5 }
/** So far the face moves when somebody looks past the viewer, in pixels. */
const ASIDE = 4
/** Where the face is in the picture, in pixels: from the left and from the top. */
const FACE = { left: 7, top: 15, high: 11 }

const drawn = new WeakMap<Look, Map<string, Canvas>>()

/**
 * Head and body as on foot, for somebody on a vehicle that points to a direction with
 * the cosine `c` and the sine `s`. The hips are at the lower edge. `paint` is the
 * colour of a helmet.
 */
export function bust(
  look: Look,
  c: number,
  s: number,
  head: Head,
  paint: string,
): Canvas {
  const beside = Math.abs(c) > 0.9,
    side = beside ? 2 : s > 0 ? 0 : 3,
    // Half from the front, only the face moves; hair and edge stay.
    by = side === 0 && Math.abs(c) >= 0.3 ? Math.round(c * ASIDE) : 0,
    left = beside && c < 0,
    key = `${side},${by},${left},${head},${paint}`
  let all = drawn.get(look)
  if (!all) drawn.set(look, (all = new Map()))
  const kept = all.get(key)
  if (kept) return kept
  const whole = person(
      head === 'own' ? look : { ...look, hat: undefined, headgear: undefined },
      side,
      0,
      false,
      false,
      {
        upper: (g) => {
          if (head === 'topHat') topHat(g)
          else if (head === 'helmet' || head === 'visor')
            helmet(g, side, paint, head === 'visor')
        },
      },
    ),
    [canvas, g] = mk(whole.w, look.child ? HIPS.child : HIPS.adult)
  if (left) {
    g.translate(whole.w, 0)
    g.scale(-1, 1)
  }
  g.drawImage(whole, 0, 0, whole.w, whole.h)
  if (by) {
    const { left, top, high } = FACE,
      wide = canvas.width - 2 * left,
      from = g.getImageData(left, top, wide, high),
      to = g.createImageData(wide, high)
    for (let j = 0; j < high; j++)
      for (let i = 0; i < wide; i++) {
        const u = Math.max(0, Math.min(wide - 1, i - by)),
          k = (j * wide + u) * 4
        to.data.set(from.data.subarray(k, k + 4), (j * wide + i) * 4)
      }
    g.putImageData(to, left, top)
  }
  all.set(key, canvas)
  return canvas
}

const strangers = new WeakMap<Record<string, Tones>, Look>()
/** Somebody of whom only the colours are known, as the postman. */
export function stranger(colours: Record<string, Tones>, second = ''): Look {
  const known = second ? undefined : strangers.get(colours)
  if (known) return known
  const tones = (name: string) =>
      colours[name + second] ?? colours[name] ?? MATERIALS[name],
    hair = colours[`hair${second}`] ? tones('hair') : tones('locks'),
    look: Look = {
      skin: tones('skin')[1],
      hair: hair[1],
      hl: hair[0],
      shirt: tones('shirt')[1],
      pants: tones('jeans')[1],
      shoe: tones('shoe')[1],
    }
  if (!second) strangers.set(colours, look)
  return look
}
