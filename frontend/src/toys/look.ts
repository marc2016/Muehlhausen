import {
  type Canvas,
  type Ctx,
  disc,
  line,
  mix,
  mk,
  outline,
  put,
  R,
} from '../map/art'
import { poly } from '../camp/food'
import { type Hat, type ToyLook, TOYS } from './toys'

// How the toys look, in the water, in the hand and in the bag.

const WHITE = '#fff8ea',
  INK = '#3b3f52',
  RED = '#d9483a',
  GOLD = '#ff9d2e',
  NAVY = '#2f4a86',
  FOAM = '#d8f2f8',
  FOLD = '#4a4a78'

/** Where a toy looks: to the player, left, right or away, as a figure does. */
export type Turn = 0 | 1 | 2 | 3

/** The size of a large picture. */
const W = 20,
  H = 18

/** A hat for a duck that looks left, or one seen from the front or behind. */
function hatOn(g: Ctx, hat: Hat, x: number, turn: Turn) {
  const aside = turn === 1
  switch (hat) {
    case 'captain':
      R(g, x - 3, 2, 6.5, 2, WHITE)
      R(g, x - 3.5, 3.5, 7, 1, NAVY)
      if (aside) R(g, x - 4.5, 4.5, 3, 0.5, INK)
      if (!turn) R(g, x - 2, 4.5, 4, 0.5, INK)
      if (turn !== 3) R(g, x - 1, 3.5, 1, 1, '#ffd24a')
      break
    case 'crown':
      R(g, x - 2.5, 2.5, 5, 2, GOLD)
      for (const i of [-2.5, -0.5, 1.5]) R(g, x + i, 1, 1, 1.5, GOLD)
      R(g, x - 0.5, 3, 1, 1, RED)
      break
    case 'shades':
      R(g, x - 3.5, 6, 6.5, 0.5, INK)
      if (aside) {
        R(g, x - 3.5, 6, 3, 2, INK)
        R(g, x - 3, 6.5, 1, 0.5, '#8fc0f0')
      } else if (!turn)
        for (const i of [-3, 0.5]) {
          R(g, x + i, 6, 2.5, 2, INK)
          R(g, x + i + 0.5, 6.5, 1, 0.5, '#8fc0f0')
        }
      break
    case 'santa':
      poly(
        g,
        [
          [x - 3, 4],
          [x, 0],
          [x + 4, 2.5],
          [x + 3, 4],
        ],
        RED,
      )
      R(g, x - 3.5, 3.5, 7, 1.5, WHITE)
      disc(g, x + 4.5, 3, 1, 1, WHITE)
  }
}

function duck(g: Ctx, { colour, hat }: ToyLook, turn: Turn) {
  const lit = mix(colour, '#ffffff', 0.5),
    dark = mix(colour, '#a0401a', 0.32)
  if (turn === 1) {
    poly(
      g,
      [
        [12, 11.5],
        [16.5, 7.5],
        [16, 13],
      ],
      colour,
    )
    disc(g, 10, 13, 5.5, 3.5, colour)
    R(g, 6, 15, 8.5, 1.5, dark)
    disc(g, 7, 7.5, 3.5, 3.5, colour)
    disc(g, 6.5, 6, 1.5, 1, lit)
    disc(g, 11.5, 12, 2.5, 1.5, dark)
    disc(g, 11.5, 11.5, 2.5, 1.2, lit)
    R(g, 2, 8, 2.5, 1, '#ff9a3c')
    R(g, 2.5, 9, 2, 1, '#d9602a')
    R(g, 5, 6.5, 1, 1.5, INK)
    R(g, 5, 6.5, 0.5, 0.5, WHITE)
    if (hat) hatOn(g, hat, 7, turn)
    return
  }
  disc(g, 9.5, 13, 5, 3.5, colour)
  R(g, 6, 15, 7.5, 1.5, dark)
  for (const x of [4.5, 14.5]) disc(g, x, 12.5, 1, 1.8, dark)
  if (turn === 3) disc(g, 9.5, 11.5, 2.5, 2, lit)
  disc(g, 9.5, 7.5, 3.5, 3.5, colour)
  disc(g, turn ? 9.5 : 8.5, 5.5, 1.5, 0.8, lit)
  if (!turn) {
    for (const x of [7.5, 11]) R(g, x, 6.5, 1, 1.5, INK)
    R(g, 8, 8.5, 3.5, 1, '#ff9a3c')
    R(g, 8.5, 9.5, 2.5, 1, '#d9602a')
  }
  if (hat) hatOn(g, hat, 9.5, turn)
}

/** The candle of a paper boat on the water stands beside its peak. */
export const FLAME: Record<Turn, readonly [number, number]> = {
  0: [0, -5],
  1: [-3, -5.5],
  2: [3, -5.5],
  3: [0, -8.5],
}

function boat(g: Ctx, look: ToyLook, turn: Turn, candle: boolean) {
  const { colour, printed, flag } = look,
    dark = mix(colour, FOLD, 0.24),
    mid = mix(colour, FOLD, 0.1),
    aside = turn === 1
  if (flag) {
    R(g, 9.5, 0.5, 0.5, 6, INK)
    poly(
      g,
      [
        [10, 0.5],
        [aside ? 14.5 : 12.5, 2],
        [10, 3.5],
      ],
      RED,
    )
  }
  if (!aside) {
    // From an end: the peak behind the pointed bow
    if (candle && turn === 3) R(g, 9, 3, 1.5, 3, WHITE)
    poly(
      g,
      [
        [6, 12],
        [9.75, 4.5],
        [13.5, 12],
      ],
      dark,
    )
    poly(
      g,
      [
        [4, 10.5],
        [9.75, 7.5],
        [15.5, 10.5],
        [13, 16],
        [6.5, 16],
      ],
      mid,
    )
    poly(
      g,
      [
        [4, 10.5],
        [9.75, 7.5],
        [9.75, 16],
        [6.5, 16],
      ],
      colour,
    )
    if (printed)
      for (const [x, y, w] of [
        [6.5, 11, 2.5],
        [7, 12.5, 2],
        [11, 11.5, 2.5],
        [11, 13, 2],
      ])
        R(g, x, y, w, 0.5, '#77747c')
    if (candle && !turn) R(g, 9, 9.5, 1.5, 3, WHITE)
    return
  }
  poly(
    g,
    [
      [4.5, 12],
      [9.75, 4.5],
      [9.75, 12],
    ],
    colour,
  )
  poly(
    g,
    [
      [9.75, 4.5],
      [15.5, 12],
      [9.75, 12],
    ],
    dark,
  )
  // The hull with its two points
  poly(
    g,
    [
      [0.5, 8],
      [5, 11],
      [15, 11],
      [19.5, 8],
      [15.5, 16],
      [4.5, 16],
    ],
    mid,
  )
  poly(
    g,
    [
      [0.5, 8],
      [10, 14.5],
      [4.5, 16],
    ],
    colour,
  )
  line(g, 5, 11, 15, 11, 0.5, dark)
  line(g, 10, 14.5, 19, 8.5, 0.5, dark)
  if (printed)
    for (const [x, y, w] of [
      [5.5, 13, 2],
      [11, 13.5, 4],
      [11, 14.5, 3.5],
      [7.5, 9, 2],
      [7, 10, 2.5],
      [10.5, 8.5, 2],
      [10.5, 9.5, 3],
      [4.5, 14, 2.5],
    ])
      R(g, x, y, w, 0.5, '#77747c')
  if (candle) R(g, 5.5, 8, 1.5, 3, WHITE)
}

const drawn = new Map<string, Canvas>()
const kept = (key: string, make: () => Canvas) => {
  let c = drawn.get(key)
  if (!c) drawn.set(key, (c = make()))
  return c
}

/** The two sizes of a toy: large for the bag, small for the water and the hand. */
const SIZES = {
  large: { w: W, h: H, duck, boat },
  small: { w: 14, h: 12, duck: duckling, boat: skiff },
}

/** A toy without water, with an outline. */
const dry = (
  n: number,
  turn: Turn,
  size: keyof typeof SIZES = 'small',
  candle = false,
) =>
  kept(`dry${n},${turn},${size},${candle}`, () => {
    const { w, h, duck, boat } = SIZES[size],
      [c, g] = mk(w, h),
      look = TOYS[n]
    if (turn === 2) {
      g.translate(w, 0)
      g.scale(-1, 1)
    }
    const drawnAs = turn === 2 ? 1 : turn
    if (look.kind === 'duck') duck(g, look, drawnAs)
    else boat(g, look, drawnAs, candle)
    return outline(c)
  })

/** The small hats, for a head whose middle is at x. */
function capOn(g: Ctx, hat: Hat, x: number, turn: Turn) {
  const aside = turn === 1
  switch (hat) {
    case 'captain':
      R(g, x - 2, 2, 4, 1, WHITE)
      R(g, x - 2, 3, 4, 0.5, NAVY)
      if (aside) R(g, x - 3, 3.5, 2, 0.5, INK)
      break
    case 'crown':
      R(g, x - 1.5, 2.5, 3, 1, GOLD)
      for (const i of [-1.5, -0.5, 0.5]) R(g, x + i + 0.25, 1.5, 0.5, 1, GOLD)
      break
    case 'shades':
      if (turn !== 3) R(g, x - 2, 4.5, aside ? 2 : 4, 1, INK)
      if (aside) R(g, x, 4.5, 2, 0.5, INK)
      break
    case 'santa':
      R(g, x - 1.5, 1.5, 3, 1.5, RED)
      R(g, x - 0.5, 1, 2.5, 1, RED)
      R(g, x - 2, 3, 4, 0.5, WHITE)
      R(g, x + 2, 1.5, 1, 1, WHITE)
  }
}

/** A duck as small as it is on the water; the lowest line is at 11. */
function duckling(g: Ctx, { colour, hat }: ToyLook, turn: Turn) {
  const lit = mix(colour, '#ffffff', 0.5),
    dark = mix(colour, '#a0401a', 0.32)
  if (turn === 1) {
    R(g, 10, 6.5, 1.5, 2, colour)
    R(g, 11, 6, 1, 1.5, colour)
    disc(g, 7.5, 9, 3.5, 2, colour)
    R(g, 5, 10, 5.5, 1, dark)
    R(g, 7, 8, 3, 0.5, lit)
    R(g, 7.5, 8.5, 2.5, 0.5, dark)
    disc(g, 5.5, 5, 2, 2, colour)
    R(g, 5, 3.5, 1.5, 0.5, lit)
    R(g, 2, 5, 2, 0.5, '#ff9a3c')
    R(g, 2.5, 5.5, 1.5, 0.5, '#d9602a')
    R(g, 4.5, 4.5, 0.5, 1, INK)
    if (hat) capOn(g, hat, 5.5, turn)
    return
  }
  disc(g, 7, 9, 3, 2, colour)
  R(g, 5, 10, 4, 1, dark)
  if (turn === 3) R(g, 6, 8, 2, 1.5, lit)
  disc(g, 7, 5, 2, 2, colour)
  R(g, 6.5, 3.5, 1.5, 0.5, lit)
  if (!turn) {
    for (const x of [5.5, 8]) R(g, x, 4.5, 0.5, 1, INK)
    R(g, 6, 5.5, 2, 0.5, '#ff9a3c')
    R(g, 6.5, 6, 1, 0.5, '#d9602a')
  }
  if (hat) capOn(g, hat, 7, turn)
}

/** A paper boat as small as it is on the water. */
function skiff(g: Ctx, look: ToyLook, turn: Turn, candle: boolean) {
  const { colour, printed, flag } = look,
    dark = mix(colour, FOLD, 0.26),
    mid = mix(colour, FOLD, 0.12),
    aside = turn === 1,
    top = flag ? 4 : 3
  if (flag) {
    R(g, 7, 0.5, 0.5, 4, INK)
    R(g, 7.5, 0.5, aside ? 2.5 : 1.5, 1, RED)
    R(g, 7.5, 1.5, aside ? 1.5 : 1, 0.5, RED)
  }
  // The peak, one half in the shade
  for (let y = top; y < 9; y += 0.5) {
    const wide = Math.floor((y - top) * (aside ? 1.3 : 0.9)) / 2 + 0.5
    R(g, 7 - wide, y, wide, 0.5, colour)
    R(g, 7, y, wide, 0.5, dark)
  }
  if (candle && turn !== 0)
    R(g, aside ? 4 : 6.5, aside ? 5.5 : 2, 1, 2.5, WHITE)
  // The hull: pointed at both ends, narrower at the water
  for (let y = 6; y < 11; y += 0.5) {
    const t = y - 6,
      out = aside ? 6.5 - t * 0.55 : 3.5 - t * 0.3,
      // Above the rim there are only the two points.
      open = t < 2 ? (aside ? 6.5 - t * 1.6 : 3.5 - t * 1.4) : 0,
      wide = out - Math.max(0, open - 0.5)
    R(g, 7 - out, y, wide, 0.5, colour)
    R(g, 7 + out - wide, y, wide, 0.5, mid)
  }
  R(g, 7 - (aside ? 3.5 : 1.5), 8, aside ? 7 : 3, 0.5, dark)
  if (candle && !turn) R(g, 6.5, 6, 1, 2.5, WHITE)
  if (!printed) return
  for (const [x, y, w] of aside
    ? [
        [4, 9, 2],
        [7.5, 9, 2.5],
        [4.5, 10, 2],
        [7.5, 10, 2],
        [6, 6, 1],
        [7.5, 7, 1.5],
      ]
    : [
        [5, 9, 1.5],
        [7.5, 9, 1.5],
        [5.5, 10, 3],
      ])
    R(g, x, y, w, 0.5, '#77747c')
}

/** The middle of the waterline in the picture of a floating toy. */
export const LINE = { x: 11, y: 13 }
/** So much of a small toy is above the water, with the outline around it. */
const ABOVE = 11.5

/** A toy in the water: with its reflection, and the water that it moves. */
export const floating = (
  n: number,
  turn: Turn,
  candle: boolean,
  wave: 0 | 1 = 0,
) =>
  kept(`wet${n},${turn},${candle},${wave}`, () => {
    const [c, g] = mk(22, 18),
      { x, y } = LINE,
      aside = turn === 1 || turn === 2,
      r = !aside ? 3.5 : TOYS[n].kind === 'duck' ? 4 : 4.5,
      toy = dry(n, turn, 'small', candle),
      left = x - toy.w / 2
    disc(g, x, y + 0.5, r + 1.5, 1.5, 'rgba(10,34,58,.4)')
    // The reflection, broken by the waves
    for (let i = 0; i < 8; i++) {
      g.globalAlpha = 0.42 * (1 - i / 9)
      g.drawImage(
        toy,
        0,
        ABOVE * 2 - 2 - i * 2,
        toy.width,
        1,
        left + ((i + wave) % 3 === 1 ? 0.5 : 0),
        y + i / 2,
        toy.w,
        0.5,
      )
    }
    g.globalAlpha = 1
    g.drawImage(
      toy,
      0,
      0,
      toy.width,
      ABOVE * 2,
      left,
      y - ABOVE + 0.5,
      toy.w,
      ABOVE,
    )
    // Water around it: brighter in front, open at the sides
    const out = r + 1 + wave * 0.5
    R(g, x - r + 1, y + 0.5, r * 2 - 2, 0.5, FOAM)
    for (const hand of [-1, 1]) {
      R(g, x + hand * out - (hand < 0 ? 0 : 1.5), y, 1.5, 0.5, FOAM)
      R(g, x + hand * (out + 1) - 0.5, y - 0.5, 1, 0.5, 'rgba(216,242,248,.6)')
    }
    R(g, x - 2 + wave, y + 2, 2.5, 0.5, 'rgba(216,242,248,.4)')
    return c
  })

/** The picture in the bag. */
export const toyIcon = (n: number) => dry(n, 1, 'large')

/** Draws a toy in the hand of a figure; (x, y) is its middle at the bottom. */
export function inHand(g: Ctx, n: number, x: number, y: number) {
  const c = dry(n, 2)
  put(g, c, x - c.w / 2, y - c.h + 2)
}

/** Three by five points for each letter. */
const LETTERS: Record<string, string> = {
  S: '111100111001111',
  T: '111010010010010',
  A: '010101111101101',
  R: '110101110101101',
  Z: '111001010100111',
  I: '111010010010111',
  E: '111100110100111',
  L: '100100100100111',
}

/** How far the posts of a line are from the middle of the water. */
const POST = 19

/**
 * A line of flags over the water, with a sign at one of its posts. Returns where its
 * middle is in the picture, and how far below that the lower post stands.
 */
export function raceLine(
  text: 'START' | 'ZIEL',
  flow: { x: number; y: number },
): { c: Canvas; x: number; y: number; foot: number } {
  const [u, v] = [-flow.y * POST, flow.x * POST],
    // The upper post first, which has the sign.
    [dx, dy] = v < 0 ? [-u, -v] : [u, v],
    x = 34,
    y = 46,
    [d, g] = mk(68, 72),
    ends = [
      [x - dx, y - dy],
      [x + dx, y + dy],
    ]
  for (const [a, b] of ends) {
    R(g, a - 0.5, b - 15, 2, 16, '#8a5230')
    R(g, a - 0.5, b - 15, 0.5, 16, '#c98f58')
  }
  const n = 72
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = x - dx + 2 * dx * t,
      b = y - 14 - dy + 2 * dy * t + Math.sin(t * Math.PI) * 3
    R(g, a, b, 1, 0.5, WHITE)
    if (i % 12 !== 6) continue
    const odd = ((i / 6) | 0) % 4 === 1,
      colour = text === 'ZIEL' ? (odd ? INK : WHITE) : odd ? RED : '#ffd24a'
    for (let k = 0; k < 8; k++)
      R(g, a - 2 + k / 4, b + 0.5 + k / 2, 4.5 - k / 2, 0.5, colour)
  }
  const wide = text.length * 4 + 3,
    [a, b] = ends[0],
    left = Math.max(1, Math.min(66 - wide, a + 0.5 - wide / 2)),
    top = b - 24
  R(g, left, top, wide, 9, '#8a5230')
  R(g, left + 0.5, top + 0.5, wide - 1, 8, WHITE)
  ;[...text].forEach((letter, i) =>
    [...LETTERS[letter]].forEach((dot, k) => {
      if (dot === '1')
        R(
          g,
          left + 2 + i * 4 + (k % 3),
          top + 2 + Math.floor(k / 3),
          1,
          1,
          '#4a2410',
        )
    }),
  )
  return { c: outline(d), x: x + 1, y: y + 1, foot: dy }
}
