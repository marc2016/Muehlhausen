import {
  bulb,
  half,
  hash,
  line,
  mk,
  outline,
  put,
  R,
  type Canvas,
  type Ctx,
  type Sprite,
} from './art'

// What the village wears from the first of December to Epiphany.

/** The kinds of chains: warm white, hanging like icicles, or in many colours. */
export type Chain = 'warm' | 'icicles' | 'colours'

/** Which chain a building has on its roof, or null for the few without one. */
export function chainOf(id: number, share: number): Chain | null {
  const k = hash(id, 80, 77) / share
  return k >= 1 ? null : k < 0.5 ? 'warm' : k < 0.8 ? 'icicles' : 'colours'
}

/** Red, green, blue and yellow: the light around a bulb and the bulb itself. */
const COLOURS = [
  ['rgba(255,70,50,.5)', '#ff7a62'],
  ['rgba(70,220,90,.45)', '#8dffa0'],
  ['rgba(80,150,255,.55)', '#a9d0ff'],
  ['rgba(255,205,70,.5)', '#ffe88a'],
]
function coloured(g: Ctx, x: number, y: number, i: number) {
  const [around, light] = COLOURS[i % COLOURS.length]
  R(g, x - 1, y - 1, 3, 3, around)
  R(g, x, y, 1.5, 1.5, light)
}

/** Lights from `x0` to `x1`; `at` gives their height and `skip` leaves some out. */
export function chain(
  g: Ctx,
  kind: Chain,
  x0: number,
  x1: number,
  at: (x: number) => number,
) {
  const step = kind === 'icicles' ? 3 : 4
  // The cable sags a little from hook to hook.
  const sag = (x: number) =>
    kind === 'icicles'
      ? 0
      : half(Math.sin((((x - x0) % 16) / 16) * Math.PI) * 2)
  for (let x = x0; x < x1; x += 0.5)
    R(g, x, half(at(x)) + sag(x), 0.5, 0.5, '#24382c')
  for (let x = x0 + 1, i = 0; x < x1 - 1; x += step, i++) {
    const y = half(at(x)) + sag(x)
    if (kind === 'colours') coloured(g, x, y, i)
    else if (kind === 'warm') {
      bulb(g, x, y, true)
      R(g, x, y, 1.5, 1.5, i % 3 === 1 ? '#ffe08a' : '#fffbe6')
    } else {
      const long = [2, 4, 3, 6, 2, 5][i % 6]
      for (let d = 0; d <= long; d += 2) {
        R(g, x - 0.5, y + d - 0.5, 2, 2, 'rgba(255,226,150,.35)')
        R(g, x, y + d, 1, 1, d < long ? '#fff3c4' : '#ffe19a')
      }
    }
  }
}

/** Lights around a window with its upper left corner at (x, y). */
export function windowLights(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  for (let i = 0; i <= w + 2; i += 3.5) bulb(g, half(x - 1.5 + i), y - 2, true)
  for (let i = 2; i <= h; i += 3.5)
    for (const side of [x - 2, x + w + 1]) bulb(g, side, half(y + i), i % 7 < 3)
}

/** Fir green with lights around a front door; `x` is its middle, `y` the ground. */
export function garland(g: Ctx, x: number, y: number) {
  const sprig = (u: number, v: number, i: number) => {
    R(g, u - 1, v - 1, 3, 3, i % 2 ? '#2f6b3a' : '#24552f')
    R(g, u + (i % 2), v - 1, 1, 1, '#4f9448')
    if (i % 2) bulb(g, u, v, true)
    else if (i % 4 === 0) R(g, u, v, 1.5, 1.5, '#d2322a')
  }
  for (let i = 0; i < 11; i++)
    for (const side of [-9, 8]) sprig(x + side, y - 3 - i * 2, i)
  for (let i = 0; i < 8; i++) sprig(x - 7 + i * 2, y - 25, i)
}

/** Lights on the small fir in a pot beside a front door; its picture is 15 units high. */
export function litPlanter(g: Ctx) {
  for (const [x, y] of [
    [3.5, 2],
    [2, 4.5],
    [5, 5.5],
    [1, 8],
    [3.5, 7.5],
    [6, 8.5],
  ])
    R(g, x, y, 1, 1, '#ffe08a')
}

/**
 * A street lamp with a garland around its post and a star of lights on one side.
 * What `hang` adds is in front of the garland, but behind the star.
 */
export function festiveLamp(
  lamp: Canvas,
  hang?: (g: Ctx, mid: number) => void,
): Sprite {
  const mid = 14,
    [c, g] = mk(mid * 2, lamp.h),
    [d, q] = mk(13, 13)
  // The star: rays from the middle, long and short ones in turn.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      far = i % 2 ? 3 : 5.5
    line(q, 6, 6, 6 + Math.cos(a) * far, 6 + Math.sin(a) * far, 1, '#ffd23c')
  }
  R(q, 4.5, 4.5, 4, 4, '#ffe27a')
  R(q, 5.5, 5.5, 2, 2, '#fffbe6')
  for (const [x, y] of [
    [6, 0.5],
    [6, 11.5],
    [0.5, 6],
    [11.5, 6],
  ])
    R(q, x, y, 1, 1, '#fffbe6')
  line(g, mid, 15, mid + 7, 13, 1, '#3a4454')
  put(g, lamp, mid - lamp.w / 2, 0)
  for (let y = 15; y < lamp.h - 4; y += 1) {
    const x = mid - 2.5 + ((y * 0.75) % 4)
    R(g, x, y, 2, 1.5, y % 2 ? '#2f6b3a' : '#24552f')
    if (y % 4 === 1) bulb(g, x, y, true)
  }
  hang?.(g, mid)
  put(g, outline(d, '#6b4a14'), mid + 0.5, 9)
  return { c, dx: mid }
}

/** A chain of lights laid over a bush of the garden. */
export function litBush(c: Canvas, seed: number): Canvas {
  const g = c.getContext('2d')!
  for (let row = 0; row < 3; row++) {
    const wide = [5, 8, 8.5][row],
      y = 4.5 + row * 4.5
    for (let i = 0; i <= 4 + (row && 1); i++) {
      const u = i / (4 + (row && 1))
      bulb(
        g,
        half(12.5 - wide + 2 * wide * u),
        half(y + Math.sin(u * Math.PI) * 2.5),
        (i + row + seed) % 2 === 0,
      )
    }
  }
  return c
}
