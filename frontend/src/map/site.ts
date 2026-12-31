import {
  type Ctx,
  disc,
  hash,
  line,
  mk,
  noise,
  outline,
  pixels,
  put,
  R,
  type Rgb,
  rgb,
  type SeasonName,
} from './art'
import { label } from './houses'
import { type Big, edged, warning } from './works'

// What is being built in the place of Lünern. Machines, heaps and fences are in works.ts.

const INK = '#3a2118',
  SNOW = '#f4f8fc',
  YELLOW = '#ffcf4a',
  OCHRE = '#b87c14',
  STEEL = '#b9c0cb'

const EARTH = ['#96704a', '#a57c50', '#845f3e', '#c8b89a'].map(rgb),
  FROZEN = ['#b8a894', '#eef4fa', '#a08c76'].map(rgb)

/** Half a unit of bare earth; `n` is a slow noise. */
export function earthAt(X: number, Y: number, n: number, winter: boolean): Rgb {
  const h = hash(X, Y, 9),
    m = n * 0.7 + noise(X, Y, 10, 8) * 0.3
  if (winter) return FROZEN[m > 0.42 ? 1 : h < 0.3 ? 2 : 0]
  return EARTH[h < 0.03 ? 3 : m > 0.6 ? 1 : m > 0.42 ? 0 : 2]
}

/** Red bricks from `top` down to `h`, in half units. */
const bricks = (
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  top: (x: number) => number = () => 0,
) =>
  pixels(g, x, y, w, h, (X, Y) => {
    const u = X / 2,
      v = Y / 2,
      row = Math.floor(v / 3),
      at = u + (row % 2) * 3
    if (v < top(u)) return null
    if (v % 3 >= 2.5 || at % 6 < 0.5) return '#d8b8a0'
    if (hash(Math.floor(at / 6), row, 4) < 0.35) return '#b8583c'
    return hash(X, Y, 6) < 0.06 ? '#a04a32' : '#cc6a48'
  })

/** Walls without windows, below rafters without tiles. */
function shell(g: Ctx, sn: boolean) {
  for (let i = 0; i < 9; i++) {
    const x = 5 + i * 14.6
    line(g, x, 40, x, 12, 1.5, '#d9a864')
    line(g, x + 1.5, 40, x + 1.5, 12, 0.5, '#8a5f38')
  }
  R(g, 2, 10, 126, 3, sn ? SNOW : '#e8bc7c')
  R(g, 2, 12.5, 126, 1, '#8a5f38')
  R(g, 2, 26, 126, 2, '#d9a864')
  R(g, 2, 38, 126, 3, '#c98f58')
  bricks(g, 4, 41, 122, 71, (x) =>
    x > 84 ? Math.floor((x - 84) / 6) * 2.7 : 0,
  )
  R(g, 4, 76, 122, 3, '#b7b2a7')
  for (const [x, y, w, h] of [
    [14, 51, 14, 16],
    [40, 51, 14, 16],
    [66, 51, 14, 16],
    [14, 87, 14, 15],
    [84, 87, 22, 15],
    [46, 84, 16, 28],
  ]) {
    R(g, x, y, w, h, '#3a2a30')
    R(g, x, y, w, 2.5, '#b7b2a7')
    R(g, x, y, 1, h, '#6e4038')
  }
}

function scaffold(g: Ctx) {
  for (let i = 0; i <= 5; i++) {
    R(g, i * 27.6, 0, 1.5, 104, STEEL)
    R(g, i * 27.6 + 1, 0, 0.5, 104, '#7f8794')
  }
  for (const y of [34, 70]) {
    R(g, 0, y, 139, 3, '#d9b070')
    R(g, 0, y + 2, 139, 1, '#8a5f38')
    R(g, 0, y - 11, 139, 1, STEEL)
  }
  line(g, 1, 103, 28, 72, 1, '#8f97a4')
  line(g, 111, 69, 138, 36, 1, '#8f97a4')
  // A ladder to the first deck
  for (let i = 0; i < 9; i++) R(g, 60, 72 + i * 3.6, 7, 1, '#e8bc7c')
  R(g, 60, 70, 1, 34, '#c98f58')
  R(g, 66, 70, 1, 34, '#c98f58')
}

function scaffolded(sn: boolean): Big {
  const house = edged(130, 112, (g) => shell(g, sn)),
    front = edged(140, 104, scaffold),
    [c, g] = mk(142, 118)
  put(g, house.c, 4, 0)
  put(g, front.c, 0, 12)
  return { c, dx: 71 }
}

/** A concrete slab with the steel for its walls. */
const foundation = (sn: boolean) =>
  edged(110, 58, (g) => {
    R(g, 0, 0, 110, 58, '#5f4530')
    pixels(g, 2, 4, 106, 52, (X, Y) =>
      sn && noise(X, Y, 18, 3) > 0.4
        ? SNOW
        : hash(X, Y, 3) < 0.12
          ? '#b7b2a7'
          : '#a39e93',
    )
    for (const [x, y, w, h] of [
      [2, 4, 106, 5],
      [2, 51, 106, 5],
      [2, 4, 5, 52],
      [103, 4, 5, 52],
      [48, 4, 5, 52],
    ]) {
      R(g, x, y, w, h, '#c9c5ba')
      R(g, x, y + h - 1, w, 1, '#7e7a70')
    }
    for (let i = 0; i < 20; i++)
      for (const y of [1, 48]) R(g, 4 + i * 5.2, y, 0.5, 6, '#8a4a30')
  })

/** The tower of the crane stands at this place in its picture. */
const MAST = 262

/** A piece of lattice of the crane, `n` parts of `s` units, down or to the right. */
function lattice(
  g: Ctx,
  x: number,
  y: number,
  n: number,
  s: number,
  down: boolean,
) {
  for (let i = 0; i < n; i++) {
    const a = down ? x : x + i * s,
      b = down ? y + i * s : y
    if (down) {
      R(g, a - 5, b, 1.5, s, YELLOW)
      R(g, a + 4, b, 1.5, s, OCHRE)
      line(g, a - 4, b, a + 4, b + s, 1, OCHRE)
      R(g, a - 5, b, 10, 1, YELLOW)
    } else {
      R(g, a, b - 6, s, 1.5, YELLOW)
      R(g, a, b + 1, s, 1.5, OCHRE)
      line(g, a, b + 1, a + s / 2, b - 5, 1, OCHRE)
      line(g, a + s / 2, b - 5, a + s, b + 1, 1, YELLOW)
    }
  }
}

function crane(sn: boolean): Big {
  const [c, g] = mk(MAST + 54, 150),
    x = MAST,
    top = 24,
    foot = 148
  R(g, x - 18, foot - 14, 36, 14, INK)
  R(g, x - 17.5, foot - 13.5, 35, 13, '#b7b2a7')
  R(g, x - 17.5, foot - 5, 35, 4.5, '#8d887e')
  lattice(g, x, top, 13, 8.5, true)
  lattice(g, x - 260, top, 26, 10, false)
  lattice(g, x, top, 5, 10, false)
  if (sn) R(g, x - 260, top - 7, 310, 1, SNOW)
  R(g, x + 34, top + 2, 14, 12, INK)
  R(g, x + 35, top + 3, 12, 10, '#a39e93')
  put(
    g,
    edged(12, 13, (q) => {
      R(q, 0, 0, 12, 13, YELLOW)
      R(q, 1.5, 2, 7, 6, '#8fd0e6')
    }).c,
    x - 8,
    top + 2,
  )
  line(g, x, top - 18, x - 130, top - 6, 0.5, '#5a5866')
  line(g, x, top - 18, x + 44, top - 6, 0.5, '#5a5866')
  line(g, x - 5, top - 5, x, top - 18, 1.5, YELLOW)
  line(g, x + 5, top - 5, x, top - 18, 1.5, OCHRE)
  // The hook with a pallet of bricks
  const k = x - 92
  R(g, k, top + 3, 0.5, 30, '#4a4854')
  line(g, k, top + 33, k - 9, top + 42, 0.5, '#4a4854')
  line(g, k, top + 33, k + 9, top + 42, 0.5, '#4a4854')
  put(g, pallet(22, 11).c, k - 12, top + 41)
  return { c, dx: x }
}

const pallet = (w: number, h: number) =>
  edged(w, h + 3, (g) => {
    bricks(g, 0, 0, w, h)
    R(g, 0, 0, w, h / 4, '#e08a66')
    R(g, 0, h, w, 3, '#c98f58')
  })

const loo = (sn: boolean) =>
  edged(17, 32, (g) => {
    R(g, 0, 3, 17, 29, '#3f9a6a')
    R(g, 1, 0, 15, 4, sn ? SNOW : '#e8f0ea')
    R(g, 3, 7, 11, 25, '#5fb888')
    R(g, 11, 18, 1.5, 3, INK)
    disc(g, 8, 12, 1.5, 1.5, '#ffffff')
  })

const mixer = () => {
  const [c, g] = mk(28, 30)
  for (const x of [5, 20]) line(g, x, 27, 12, 14, 1.5, '#5a5866')
  disc(g, 5, 24, 3, 3, '#34323c')
  for (let i = 0; i < 20; i += 0.5) {
    // The drum, wide in its middle and open to the left
    const half = i < 6 ? 6 + i * 0.6 : 9.6 - (i - 6) * 0.42
    R(g, 4 + i, 10 - half, 0.5, half * 2, i < 7 ? '#ffa860' : '#e87a2c')
    R(g, 4 + i, 10 + half * 0.4, 0.5, half * 0.6, '#a8501a')
  }
  R(g, 4, 4.5, 2, 11, '#4a4854')
  return { c: outline(c, INK), dx: 15 }
}

/** The board beside the street that says what is to come. */
const board = (sn: boolean) =>
  edged(118, 82, (g) => {
    R(g, 8, 50, 4, 32, '#8a5f38')
    R(g, 106, 50, 4, 32, '#8a5f38')
    R(g, 0, 0, 118, 66, '#fff8ea')
    R(g, 0, 0, 118, 21, '#3f7f5a')
    if (sn) R(g, 0, 0, 118, 2, SNOW)
    label(g, 'Hier entsteht', 59, 7, 7, '#fff8ea')
    label(g, 'Lünern', 59, 15, 10, '#ffe07a')
    R(g, 4, 24, 110, 28, '#a8dcf0')
    R(g, 4, 43, 110, 9, '#6fb04c')
    const roof = (x: number, y: number, w: number, h: number, c: string) => {
      for (let i = 0; i < h; i += 0.5)
        R(g, x - (w / 2) * (i / h), y + i, w * (i / h) + 0.5, 0.5, c)
    }
    for (const [x, w, h, wall, tiles] of [
      [10, 16, 11, '#fff3dc', '#b8402f'],
      [30, 13, 9, '#e8c896', '#5a5866'],
      [70, 15, 11, '#fff3dc', '#b8402f'],
      [90, 17, 10, '#d99a70', '#7a3a2a'],
    ] as [number, number, number, string, string][]) {
      R(g, x, 47 - h, w, h, wall)
      roof(x + w / 2, 39 - h, w + 4, 8, tiles)
      R(g, x + 3, 50 - h, 3, 3, '#5a8ab0')
      R(g, x + w - 6, 50 - h, 3, 3, '#5a8ab0')
    }
    R(g, 50, 30, 9, 18, '#c9bfa8')
    roof(54.5, 24, 13, 6, '#4a5a6a')
    R(g, 53, 34, 3, 4, '#3a2a30')
    label(g, 'Bald geht es hier weiter', 59, 58.5, 7, INK)
  })

const sign = () =>
  edged(18, 34, (g) => {
    R(g, 8, 14, 2, 20, '#9aa0a8')
    warning(g, 0, 18)
    // A digging man, small
    disc(g, 8, 7.5, 0.8, 0.8, INK)
    line(g, 8, 8, 8, 11.5, 1, INK)
    line(g, 9, 9, 11, 11, 0.5, INK)
    R(g, 10, 11.5, 3, 1.5, INK)
  })

export const SITE: Record<string, (season: SeasonName) => Big> = {
  shell_house: (s) => edged(130, 112, (g) => shell(g, s === 'winter')),
  scaffold_house: (s) => scaffolded(s === 'winter'),
  foundation: (s) => foundation(s === 'winter'),
  crane: (s) => crane(s === 'winter'),
  loo: (s) => loo(s === 'winter'),
  mixer,
  bricks: () => pallet(26, 17),
  site_board: (s) => board(s === 'winter'),
  site_sign: sign,
}

/** How far these reach to the sides and up in units, where it is more than usual. */
export const REACH: Record<string, [side: number, up: number]> = {
  crane: [264, 152],
  shell_house: [70, 116],
  scaffold_house: [74, 120],
  foundation: [58, 62],
  site_board: [62, 86],
}
