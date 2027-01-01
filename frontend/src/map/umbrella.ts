import {
  type Canvas,
  disc,
  type Look,
  mk,
  outline,
  person,
  put,
  R,
  SCALE,
  shorter,
  shrunk,
} from './art'

export const UMBRELLAS = [
  'black',
  'red',
  'rainbow',
  'dots',
  'clear',
  'frog',
] as const
export type Umbrella = (typeof UMBRELLAS)[number]

const COLOURS: Record<Umbrella, string[]> = {
  black: ['#3b3f52'],
  red: ['#d23c34', '#fff3dc'],
  rainbow: ['#e0483a', '#f0983a', '#f4d24a', '#5fb05a', '#4a8ad0', '#8a5ab8'],
  dots: ['#4f86c4'],
  clear: ['rgba(205,232,244,.62)'],
  frog: ['#62b048'],
}
const INK = 'rgba(30,15,50,.28)'
const PANELS = 6

/** The umbrella from the side, open. */
function canopy(kind: Umbrella): Canvas {
  const w = kind === 'black' ? 34 : 30,
    h = 11,
    [c, g] = mk(w, h + 7),
    colours = COLOURS[kind],
    clear = kind === 'clear'
  for (let x = 0; x < w; x += 0.5) {
    const u = (x + 0.25 - w / 2) / (w / 2),
      top = 4 + h * (1 - Math.sqrt(1 - u * u)),
      // The panels get narrower towards the rim, as on something round.
      at = (Math.asin(u) / Math.PI + 0.5) * PANELS,
      panel = Math.min(PANELS - 1, Math.floor(at)),
      part = at - panel,
      low = h + 4.5 - 1.5 * Math.sin(part * Math.PI),
      tall = low - top
    R(g, x, top, 0.5, tall, colours[panel % colours.length])
    if (!clear)
      R(g, x, top + tall * 0.72, 0.5, tall * 0.28, 'rgba(30,15,50,.18)')
    if (part < 0.09)
      R(g, x, top, 0.5, tall, clear ? 'rgba(255,255,255,.9)' : INK)
    if (u > -0.62 && u < -0.2)
      R(g, x, top + 1.5, 0.5, 1, 'rgba(255,255,255,.45)')
  }
  if (kind === 'dots')
    for (const [x, y] of [
      [7, 10],
      [11, 7],
      [15, 11],
      [19, 7],
      [23, 10],
      [15, 5.5],
      [3.5, 13],
      [26, 13],
    ])
      disc(g, x, y, 1.2, 1.2, '#fff6e6')
  R(g, w / 2 - 0.5, 2, 1.5, 2.5, kind === 'frog' ? '#62b048' : '#d8d2c4')
  if (kind === 'frog') {
    for (const x of [8.5, 21.5]) {
      disc(g, x, 4, 3, 3, '#62b048')
      disc(g, x, 3.5, 2, 2, '#fff')
      R(g, x - 0.5, 3, 1.5, 1.5, '#2b1a24')
    }
    for (let x = 9; x < 21; x += 0.5)
      R(
        g,
        x,
        9 + 1.6 * Math.sin(((x - 9) / 12) * Math.PI),
        0.5,
        0.75,
        '#2f6a2a',
      )
    for (const x of [7, 23]) disc(g, x, 10, 1.3, 1, '#f0a0a0')
  }
  return c
}

/** Blown inside out by the storm. */
function blown(kind: Umbrella): Canvas {
  const [c, g] = mk(28, 16),
    colours = COLOURS[kind]
  for (let x = 0; x < 28; x += 0.5) {
    const u = (x + 0.25 - 14) / 14,
      low = 13 - 11 * u * u,
      top = low - 5 + 3 * Math.abs(u),
      panel = Math.floor(((u + 1) / 2) * PANELS)
    R(g, x, top, 0.5, low - top, colours[panel % colours.length])
    if (Math.abs((u * 3) % 1) < 0.08) R(g, x, top - 1, 0.5, low - top + 1, INK)
  }
  return c
}

const WIDE = 50
const HIGH = 50

/**
 * Side `d` and step `f` of someone under an umbrella. The person stands in the
 * middle at the lower edge, as in a picture without one.
 */
export function sheltered(
  look: Look,
  d: number,
  f: number,
  kind: Umbrella,
  broken = false,
): Canvas {
  const [c, g] = mk(WIDE, HIGH),
    [grip, t] = mk(WIDE, HIGH),
    [top, q] = mk(WIDE, HIGH),
    x = WIDE / 2,
    // The hand that holds the pole.
    hand = x + (look.child ? [6, -4.5, 4.5, -6] : [7, -5.5, 5.5, -7])[d],
    side = d === 1 || d === 2,
    who = person({ ...look, raised: true }, d, f),
    roof = broken ? blown(kind) : canopy(kind),
    // For children all of it is lower.
    foot = HIGH - 1 + Math.round(shorter(look) / SCALE),
    /** Drawn as large as the figure is at first, it shrinks towards the feet. */
    less = (drawing: Canvas) => shrunk(drawing, x, HIGH - 1)
  const pole = mk(WIDE, HIGH)
  R(pole[1], hand - 0.75, foot - 29, 2, 15, '#3a2118')
  R(pole[1], hand - 0.25, foot - 29, 1, 14.5, '#c9a070')
  put(g, less(pole[0]), 0, 0)
  put(g, who, x - who.w / 2, HIGH - who.h)
  if (side) {
    // The fingers close around the pole.
    R(t, hand - 0.25, foot - 24, 1, 9, '#c9a070')
    R(t, hand - 1, foot - 15, 2.5, 2, look.gloves ?? look.skin)
    put(g, less(grip), 0, 0)
  }
  put(
    q,
    roof,
    Math.round((x + hand) / 2 - roof.w / 2),
    broken ? foot - 43 : foot - 25.5 - roof.h,
  )
  put(g, outline(less(top)), -1, -1)
  return c
}
