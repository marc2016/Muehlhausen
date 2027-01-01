import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  mk,
  noise,
  outline,
  pixels,
  R,
} from './art'
import type { Building } from './map'

// The halls of the industrial estate: roofs of metal seen from above, and below
// them the front with its offices, gates and docks.

export type HallLook = 'hall' | 'rotunda' | 'tank'

/** How a hall looks, see tools/map/source/estate.json. */
export interface Hall {
  /**
   * The front from left to right, in parts of the same width: `o` offices, `e`
   * entrance, `w` windows below the roof, `g` gate, `d` dock for lorries, `s`
   * small door, `c` glass, `p` open below a canopy and `_` only wall.
   */
  front: string
  cloth: string
  /** A band of colour below the roof. */
  stripe?: string
  sign?: string
  roof?: string
  top?: string
  /** The sides on which the next piece of the same hall follows. */
  joins?: string
}

const SNOW = '#eef3fa',
  INK = '#2f2a2c',
  STEEL = ['#c9ced6', '#e4e8ee', '#8f97a4']

/** Walls: the tone, its light and its shade. */
const CLOTH: Record<string, [string, string, string]> = {
  hell: ['#d5d9de', '#e6e9ec', '#b4bac3'],
  weiss: ['#eceae3', '#f8f7f2', '#cbc7bc'],
  grau: ['#a9b0ba', '#bcc3cc', '#8a929e'],
  blau: ['#5f86ab', '#7a9fc0', '#48698b'],
  gruen: ['#6f9a80', '#8ab298', '#557c66'],
  anthrazit: ['#59606d', '#6d7583', '#434955'],
  klinker: ['#a8553f', '#bd6a50', '#853f2f'],
  glas: ['#5d93ab', '#9fd0de', '#3d6c84'],
}
/** Roofs: the tone, its light and its shade. */
const ROOFS: Record<string, [string, string, string]> = {
  hell: ['#c6c8c7', '#d3d5d3', '#adb0b1'],
  grau: ['#7f838c', '#8d919a', '#6c7079'],
  kies: ['#b3aa9b', '#c4bcae', '#978e80'],
  gruen: ['#7f9a55', '#96ae66', '#667f45'],
}

/**
 * The letters of the signs, each as seven rows of dots. They are not written with a font,
 * as the worker that paints the map has none.
 */
const LETTERS: Record<string, string> = {
  A: '01110 10001 10001 11111 10001 10001 10001',
  B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01111 10000 10000 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111',
  F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01111 10000 10000 10011 10001 10001 01111',
  H: '10001 10001 10001 11111 10001 10001 10001',
  I: '111 010 010 010 010 010 111',
  J: '00111 00010 00010 00010 00010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001',
  L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001',
  N: '10001 11001 10101 10101 10011 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101',
  R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110',
  T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 01010 01010 00100',
  W: '10001 10001 10001 10101 10101 11011 10001',
  X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100',
  Z: '11111 00001 00010 00100 01000 10000 11111',
  Ä: '01010 00000 01110 10001 11111 10001 10001',
  Ö: '01010 00000 01110 10001 10001 10001 01110',
  Ü: '01010 00000 10001 10001 10001 10001 01110',
  '-': '000 000 000 111 000 000 000',
  '.': '0 0 0 0 0 0 1',
  '1': '010 110 010 010 010 010 111',
  '2': '01110 10001 00001 00110 01000 10000 11111',
  '3': '11110 00001 00001 01110 00001 00001 11110',
  '4': '00010 00110 01010 10010 11111 00010 00010',
  '5': '11111 10000 11110 00001 00001 10001 01110',
  '6': '01110 10000 10000 11110 10001 10001 01110',
  '7': '11111 00001 00010 00100 00100 00100 00100',
  '8': '01110 10001 10001 01110 10001 10001 01110',
  '9': '01110 10001 10001 01111 00001 00001 01110',
  '0': '01110 10001 10001 10001 10001 10001 01110',
  ' ': '000 000 000 000 000 000 000',
}
export const dotsOf = (text: string) =>
  [...text].map((c) => LETTERS[c].split(' '))
/** So wide is a line of letters whose dots have the size `dot`. */
export const widthOf = (text: string, dot: number) =>
  (dotsOf(text).reduce((sum, [row]) => sum + row.length + 1, 0) - 1) * dot
/** Writes a line from its upper left corner. */
export function letters(
  g: Ctx,
  text: string,
  x: number,
  y: number,
  dot: number,
  tone: string,
) {
  for (const rows of dotsOf(text)) {
    rows.forEach((row, v) =>
      [...row].forEach(
        (on, u) => on === '1' && R(g, x + u * dot, y + v * dot, dot, dot, tone),
      ),
    )
    x += (rows[0].length + 1) * dot
  }
}

/** So high is the front, in units. */
export const wallOf = ({ floors }: Building) => [40, 40, 56, 76][floors] ?? 76

const glass = (g: Ctx, x: number, y: number, w: number, h: number) => {
  R(g, x, y, w, h, '#6ea3b8')
  R(g, x, y, w, h * 0.4, '#a5d3df')
  R(g, x + w * 0.15, y, w * 0.2, h, '#c9e8ee')
  R(g, x, y + h - 1, w, 1, '#4b7d94')
}
/** Somebody works late, or a hall is lit. */
const shine = (g: Ctx, x: number, y: number, w: number, h: number) => {
  R(g, x, y, w, h, '#ffd98a')
  R(g, x, y, w, h * 0.35, '#fff0bd')
}

interface Front {
  g: Ctx
  b: Building
  sn: boolean
  lit: boolean
  /** The left end, the ground, the width and the height of this part. */
  x: number
  y: number
  w: number
  h: number
  n: number
}

/** Whether a window is lit at night. */
const awake = (b: Building, n: number, f: number) =>
  hash(b.x + n, b.y + f, 51) < 0.35

const PARTS: Record<string, (front: Front) => void> = {
  _() {},
  o({ g, b, sn, lit, x, y, w, h, n }) {
    const floors = Math.max(1, Math.round((h - 8) / 23)),
      high = (h - 7) / floors
    for (let f = 0; f < floors; f++) {
      const top = y - 5 - (f + 1) * high + 6,
        on = lit && awake(b, n, f)
      R(g, x, top - 1, w, 14, '#4a4e58')
      const panes = Math.max(2, Math.round(w / 13)),
        wide = w / panes
      for (let i = 0; i < panes; i++) {
        const draw = on ? shine : glass
        draw(g, x + i * wide + 0.5, top, wide - 1, 12)
        // Here and there a blind is half down.
        if (hash(n * 9 + i, f, b.x) < 0.22)
          R(g, x + i * wide + 0.5, top, wide - 1, 5, '#f3efe2')
      }
      R(g, x, top + 13, w, 1.5, sn ? SNOW : '#f1eee6')
    }
  },
  e({ g, sn, lit, x, y, w, h }) {
    const high = Math.min(h - 6, 46),
      wide = Math.min(w - 4, 40),
      left = x + (w - wide) / 2
    R(g, left - 1.5, y - high - 1, wide + 3, high + 1, '#3c424e')
    for (let i = 0; i < 4; i++)
      for (let v = 0; v < high - 21; v += 12)
        (lit ? shine : glass)(
          g,
          left + (i * wide) / 4 + 0.5,
          y - high + v,
          wide / 4 - 1,
          Math.min(11, high - 21 - v),
        )
    for (let i = 0; i < 4; i++)
      (lit ? shine : glass)(
        g,
        left + (i * wide) / 4 + 0.5,
        y - 18,
        wide / 4 - 1,
        18,
      )
    R(g, x + w / 2 - 2, y - 10, 1, 4, '#f1eee6')
    R(g, x + w / 2 + 1.5, y - 10, 1, 4, '#f1eee6')
    // A roof over the door
    R(g, left - 4, y - 23, wide + 8, 4, sn ? SNOW : '#f4f2ea')
    R(g, left - 4, y - 20, wide + 8, 1.5, '#8a8f98')
    R(g, left - 3, y - 18.5, wide + 6, 2, 'rgba(25,20,40,.35)')
  },
  w({ g, lit, x, y, w, h }) {
    const wide = w * 0.8,
      left = x + w * 0.1,
      top = y - h + 15
    R(g, left - 1, top - 1, wide + 2, 11, '#4a4e58')
    const panes = Math.max(2, Math.round(wide / 12))
    for (let i = 0; i < panes; i++)
      (lit ? shine : glass)(
        g,
        left + (i * wide) / panes + 0.5,
        top,
        wide / panes - 1,
        9,
      )
  },
  g({ g, b, lit, x, y, w, h, n }) {
    const wide = Math.min(w - 5, 36),
      high = Math.min(h - 12, 34),
      left = x + (w - wide) / 2,
      // Some gates are open and show what is stored behind them.
      open = hash(b.x + n * 7, b.y, 61) < 0.28
    R(g, left - 1.5, y - high - 1.5, wide + 3, high + 1.5, INK)
    if (open) {
      R(g, left, y - high, wide, high, lit ? '#8a7458' : '#3c3a44')
      for (let v = 0; v < 2; v++) {
        R(g, left, y - 13 - v * 12, wide, 1, '#e0702c')
        for (let u = 1; u < wide - 5; u += 6.5)
          R(
            g,
            left + u,
            y - 12 - v * 12 - (v ? 8 : 0) + (v ? 0 : 4),
            5,
            v ? 8 : 8,
            ['#c99a5c', '#b98550', '#d9b27c', '#7f97b5'][
              (hash(u, v, n) * 4) | 0
            ],
          )
      }
      R(g, left, y - high, wide, 5, '#e4e4e0')
      R(g, left, y - high + 4.5, wide, 1, '#a9aaa8')
    } else {
      R(g, left, y - high, wide, high, '#e6e6e0')
      for (let v = 5; v < high; v += 5.5) {
        R(g, left, y - high + v, wide, 0.5, '#a9aaa8')
        R(g, left, y - high + v + 0.5, wide, 0.5, '#f8f8f4')
      }
      for (let i = 0; i < 4; i++)
        (lit ? shine : glass)(
          g,
          left + 2 + (i * (wide - 2)) / 4,
          y - high + 11.5,
          wide / 4 - 3,
          4.5,
        )
    }
    // Posts that protect the frame
    for (const at of [left - 4, left + wide + 1.5]) {
      R(g, at, y - 8, 2.5, 8, '#ffcf1f')
      R(g, at, y - 5.5, 2.5, 2, INK)
    }
    lampAt(g, x + w / 2, y - high - 5)
  },
  d({ g, x, y, w, h, n }) {
    const wide = Math.min(w - 8, 27),
      left = x + (w - wide) / 2,
      high = Math.min(h - 16, 34)
    // The seal around the back of a lorry, and the gate behind it
    R(g, left - 4, y - high - 4, wide + 8, high - 4, '#23242c')
    R(g, left - 4, y - high - 4, wide + 8, 1.5, '#4c4e5a')
    R(g, left, y - high, wide, high - 9, '#dedfd9')
    for (let v = 5; v < high - 9; v += 5)
      R(g, left, y - high + v, wide, 0.5, '#a9aaa8')
    for (const at of [left - 3, left + wide + 0.5])
      for (let v = 0; v < high - 10; v += 6)
        R(g, at, y - high + v, 2.5, 3, '#f2d22e')
    R(g, left - 4, y - 9, wide + 8, 9, '#8f8c86')
    R(g, left, y - 9, wide, 2, '#5f646e')
    for (const at of [left - 2, left + wide - 2]) R(g, at, y - 7, 4, 6, INK)
    R(g, x + 1, y - h + 10, 7, 7, '#2f63a0')
    const number = String(n + 1)
    letters(
      g,
      number,
      x + 4.5 - widthOf(number, 0.5) / 2,
      y - h + 11.5,
      0.5,
      '#ffffff',
    )
  },
  s({ g, x, y, w }) {
    const left = x + w / 2 - 5
    R(g, left - 1, y - 20, 12, 20, INK)
    R(g, left, y - 19, 10, 19, '#7f8894')
    R(g, left, y - 19, 10, 1, '#a9b2bd')
    R(g, left + 2.5, y - 16, 5, 6, '#a5d3df')
    R(g, left + 8, y - 9, 1, 2.5, '#e4e8ee')
    R(g, left - 2, y - 1, 14, 1, '#8f8c86')
    lampAt(g, x + w / 2, y - 23)
  },
  c({ g, sn, lit, x, y, w, h, n }) {
    const panes = Math.max(2, Math.round(w / 9))
    for (let i = 0; i < panes; i++)
      for (let v = 0; v < 2; v++)
        (lit && hash(i, v, n) < 0.6 ? shine : glass)(
          g,
          x + (i * w) / panes + 0.5,
          y - h + 7 + v * ((h - 10) / 2),
          w / panes - 1,
          (h - 12) / 2,
        )
    R(g, x, y - 3, w, 3, sn ? '#cfd8e4' : '#8a8f98')
  },
  p({ g, b, lit, x, y, w, h, n }) {
    R(g, x, y - h + 4, w, h - 4, lit ? '#6d5d4c' : '#4b4a54')
    R(g, x, y - 10, w, 10, '#77747a')
    for (let i = 0; i < 3; i++)
      for (let v = 0; v < 1 + hash(b.x + n, i) * 2.5; v++) {
        R(
          g,
          x + 4 + i * 12,
          y - 9 - v * 8,
          10,
          7,
          v % 2 ? '#c99a5c' : '#d9b27c',
        )
        R(g, x + 4 + i * 12, y - 2 - v * 8, 10, 1, '#7a5432')
      }
    R(g, x, y - h + 4, 2.5, h - 4, STEEL[2])
    R(g, x, y - h + 4, 1, h - 4, STEEL[1])
  },
}
function lampAt(g: Ctx, x: number, y: number) {
  R(g, x - 2, y, 4, 1.5, INK)
  R(g, x - 1.5, y + 1, 3, 1, '#fff0bd')
}

/** The wall itself, without its openings. */
function cladding(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  name: string,
) {
  const [base, light, dark] = CLOTH[name]
  if (name === 'klinker') {
    pixels(g, x, y, w, h, (X, Y) => {
      const row = Math.floor(Y / 5),
        u = X + (row % 2) * 5
      if (Y % 5 === 0 || u % 10 === 0) return '#c99a84'
      const k = hash((u / 10) | 0, row, 3)
      return k < 0.25 ? dark : k > 0.8 ? light : base
    })
    return
  }
  R(g, x, y, w, h, base)
  // Ribs of sheet metal, and the joints between the sheets
  for (let i = 0; i < w; i += 3) R(g, x + i, y, 0.5, h, light)
  for (let i = 1.5; i < w; i += 3) R(g, x + i, y, 0.5, h, dark)
  for (let i = 48; i < w - 6; i += 48) R(g, x + i, y, 0.5, h, dark)
}

/** What lies on a roof `W` wide and `D` deep, whose inner corner is at (x, y). */
function furnishRoof(
  g: Ctx,
  b: Building,
  top: string,
  x: number,
  y: number,
  W: number,
  D: number,
  sn: boolean,
) {
  const shadow = (a: number, c: number, w: number, h: number) =>
      R(g, a + 2, c + 2, w, h, 'rgba(25,30,60,.28)'),
    dome = (a: number, c: number) => {
      shadow(a, c, 11, 9)
      R(g, a, c, 11, 9, '#8f97a4')
      R(g, a + 1, c + 0.5, 9, 7, sn ? SNOW : '#b9dbe4')
      if (!sn) {
        R(g, a + 1.5, c + 1, 8, 2.5, '#e6f7fa')
        R(g, a + 1, c + 6, 9, 1.5, '#86b3c2')
      }
    },
    band = (a: number, c: number, w: number, h: number) => {
      shadow(a, c, w, h)
      R(g, a, c, w, h, '#8f97a4')
      const flat = w > h,
        long = flat ? w : h
      for (let i = 1; i < long - 1; i += 8)
        for (const [from, part, tone] of [
          [1, 0.3, '#9cc6d2'],
          [0.3, 0.3, '#dff3f7'],
          [0.6, 0.35, '#7fabbb'],
        ] as [number, number, string][]) {
          const at = from === 1 ? 0.04 : from,
            wide = Math.min(7, long - 1 - i)
          if (flat) R(g, a + i, c + h * at, wide, h * part, sn ? SNOW : tone)
          else R(g, a + w * at, c + i, w * part, wide, sn ? SNOW : tone)
        }
    },
    fans = (a: number, c: number, n: number) => {
      shadow(a, c, n * 13, 19)
      R(g, a, c, n * 13, 12, sn ? SNOW : '#dadde0')
      R(g, a, c + 12, n * 13, 7, '#a4aab4')
      for (let i = 0; i < n; i++) {
        disc(g, a + 6 + i * 13, c + 5.5, 4, 4, '#5f6672')
        disc(g, a + 6 + i * 13, c + 5.5, 1, 1, '#c9ced6')
        for (let v = 13.5; v < 18; v += 1.5)
          R(g, a + 1 + i * 13, c + v, 11, 0.5, '#737a86')
      }
    },
    pipe = (a: number, c: number) => {
      shadow(a, c, 4, 8)
      R(g, a, c, 4, 8, '#aeb4bd')
      R(g, a, c, 1, 8, '#e4e8ee')
      R(g, a - 0.5, c - 1, 5, 2, sn ? SNOW : '#6c727d')
    }
  /** The ventilation of a large hall: fans, a duct of sheet metal and chimneys. */
  const plant = (a: number, c: number) => {
    fans(a, c, 4)
    shadow(a - 74, c + 3, 74, 8)
    R(g, a - 74, c + 3, 74, 8, '#aeb4bd')
    R(g, a - 74, c + 3, 74, 3, sn ? SNOW : '#dadde0')
    for (let i = 8; i < 74; i += 11) R(g, a - 74 + i, c + 3, 0.5, 8, '#7d8490')
    shadow(a - 82, c - 2, 10, 15)
    R(g, a - 82, c - 2, 10, 15, '#a4aab4')
    R(g, a - 82, c - 2, 10, 9, sn ? SNOW : '#dadde0')
    for (const u of [62, 74, 86]) pipe(a + u, c + 2 + (u % 3) * 2)
  }
  // All is laid out on a grid of the world, so that pieces of a hall fit together.
  const grid = (
    dx: number,
    dy: number,
    draw: (a: number, c: number) => void,
    margin = 14,
  ) => {
    const gx = b.x * 8,
      gy = b.y * 8
    for (let v = Math.floor(gy / dy); v * dy < gy + D; v++)
      for (let u = Math.floor(gx / dx); u * dx < gx + W; u++) {
        const a = u * dx + dx / 2 - gx,
          c = v * dy + dy / 2 - gy
        if (
          a > margin &&
          c > margin &&
          a < W - margin - 6 &&
          c < D - margin - 4
        )
          draw(x + a, y + c)
      }
  }
  /** Panels in blocks with ways between them; `from` and `to` are parts of the depth. */
  const solar = (from: number, to: number) => {
    for (let c = y + D * from; c + 14 < y + D * to; c += 17)
      for (let a = x + 12; a + 12 < x + W - 12; a += 13) {
        if (Math.floor((a - x) / 13) % 9 === 8) continue
        R(g, a + 1, c + 12, 12, 2.5, 'rgba(25,30,60,.3)')
        R(g, a, c, 12.5, 13, '#aab2c0')
        R(g, a + 0.5, c + 0.5, 11.5, 12, sn ? '#dfe8f3' : '#22305a')
        if (sn) continue
        R(g, a + 0.5, c + 0.5, 11.5, 4, '#31457c')
        for (const u of [3.5, 6.5, 9.5])
          R(g, a + u, c + 0.5, 0.5, 12, '#4a5f96')
        for (const v of [4.5, 8.5]) R(g, a + 0.5, c + v, 11.5, 0.5, '#4a5f96')
        if (hash(a, c, 5) < 0.3) R(g, a + 1, c + 1, 2, 2, '#7f9ace')
      }
  }
  if (top === 'domes') {
    grid(128, 112, dome)
    if (W > 300 && D > 200) plant(x + W * 0.55, y + D * 0.47)
  } else if (top === 'strips')
    grid(64, D, (a) => band(a, y + D * 0.3, 10, D * 0.3))
  else if (top === 'bands') {
    for (let c = Math.min(60, D * 0.3); c < D - 22; c += 150)
      for (let a = 24; a + 60 < W; a += 240)
        band(x + a, y + c, Math.min(216, W - a - 24), 18)
    if (D > 300)
      plant(x + W * 0.35, y + 130 + 150 * Math.floor((D * 0.4) / 150))
  } else if (top === 'solar') solar(12 / D, 1 - 8 / D)
  else if (top === 'solarbands') {
    solar(0.03, 0.26)
    band(x + 40, y + D * 0.3, W - 80, 18)
    solar(0.4, 0.66)
    band(x + 40, y + D * 0.7, W - 80, 18)
    solar(0.8, 0.98)
  } else if (top === 'plant') {
    fans(x + W * 0.2, y + D * 0.3, Math.max(2, Math.floor(W / 130)))
    dome(x + W * 0.6, y + D * 0.35)
    dome(x + W * 0.75, y + D * 0.35)
  }
}

/** A flat roof: sheets of metal, gravel or stonecrop. */
function roof(
  g: Ctx,
  b: Building,
  hall: Hall,
  W: number,
  D: number,
  sn: boolean,
) {
  const kind = hall.roof ?? 'hell',
    [base, light, dark] = ROOFS[kind],
    joins = hall.joins ?? ''
  R(g, 0, 0, W, D, sn ? SNOW : base)
  const gx = b.x * 8,
    gy = b.y * 8
  if (kind === 'hell' || kind === 'grau') {
    for (let i = -(gy % 6); i < D; i += 6)
      R(g, 0, i, W, 0.5, sn ? '#dde7f2' : light)
    for (let i = 72 - (gx % 72); i < W; i += 72)
      R(g, i, 0, 0.5, D, sn ? '#c9d6e6' : dark)
    // The sheets differ a little, as they were not all laid in the same year.
    for (let v = -(gy % 200); v < D; v += 200)
      for (let u = -(gx % 72); u < W; u += 72) {
        const n = hash((u + gx) / 72, (v + gy) / 200, 23),
          left = Math.max(0, u),
          up = Math.max(0, v)
        R(
          g,
          left,
          up,
          Math.min(W, u + 72) - left,
          Math.min(D, v + 200) - up,
          sn
            ? `rgba(150,175,210,${n * 0.1})`
            : n < 0.5
              ? `rgba(70,80,100,${(0.5 - n) * 0.11})`
              : `rgba(255,255,250,${(n - 0.5) * 0.2})`,
        )
      }
    // Rain has left some darker patches.
    if (!sn)
      for (let i = 0; i < (W * D) / 2600; i++) {
        const u = hash(i, b.x, 7) * (W - 50),
          v = hash(b.y, i, 8) * (D - 8)
        R(
          g,
          u,
          v,
          14 + hash(i, 4) * 34,
          1 + hash(i, 6) * 3,
          'rgba(90,96,110,.1)',
        )
      }
  } else
    for (let i = 0; i < (W * D) / (kind === 'gruen' ? 9 : 14); i++) {
      const u = hash(i, b.x, 7) * (W - 3),
        v = hash(b.y, i, 8) * (D - 2),
        spot = noise(u + gx, v + gy, 18, 9)
      R(
        g,
        u,
        v,
        kind === 'gruen' ? 2 : 1,
        kind === 'gruen' ? 1 : 0.5,
        sn
          ? '#ffffff'
          : kind === 'gruen' && spot > 0.7
            ? '#b5705f'
            : spot > 0.5
              ? light
              : dark,
      )
    }
  furnishRoof(g, b, hall.top ?? '', 0, 0, W, D, sn)
  // The edge of the roof with its shadow inside; none where the hall goes on.
  const rim = sn ? '#ffffff' : '#eef0ef'
  if (joins.includes('n')) R(g, 0, 0, W, 1, sn ? '#c9d6e6' : '#85898f')
  else {
    R(g, 0, 0, W, 3.5, rim)
    R(g, 0, 3.5, W, 2.5, 'rgba(25,30,60,.22)')
  }
  if (!joins.includes('w')) {
    R(g, 0, 0, 3.5, D, rim)
    R(g, 3.5, 3.5, 2, D - 3.5, 'rgba(25,30,60,.18)')
  }
  if (!joins.includes('e')) {
    R(g, W - 3.5, 0, 3.5, D, sn ? '#dde7f2' : '#cdd1d4')
    R(g, W - 0.5, 0, 0.5, D, '#7b8089')
  }
  if (!joins.includes('s')) {
    R(g, 0, D - 4, W, 4, rim)
    R(g, 0, D - 0.5, W, 0.5, '#7b8089')
  }
}

/** A hall. `lit` says that it is dark outside and somebody works. */
function hallOf(b: Building, hall: Hall, sn: boolean, lit: boolean) {
  const joins = hall.joins ?? '',
    west = joins.includes('w') ? 0 : 2,
    east = joins.includes('e') ? 0 : 2,
    w = b.w * 8,
    W = w + west + east,
    south = !joins.includes('s'),
    wh = south ? wallOf(b) : 0,
    // The next piece of the hall begins where this one ends: two metres up.
    D = south ? b.h * 8 + 16 - wh : b.h * 8,
    [c, g] = mk(W, D + wh)
  if (south) {
    const y = D + wh,
      { front, cloth, stripe, sign } = hall,
      part = w / front.length
    cladding(g, west, D, w, wh, cloth)
    if (stripe && cloth !== 'klinker') {
      R(g, west, D + 5, w, 5, stripe)
      R(g, west, D + 10, w, 0.5, 'rgba(255,255,255,.5)')
    }
    R(g, west, y - 5, w, 5, '#85868c')
    R(g, west, y - 5, w, 0.5, '#b4b5b8')
    ;[...front].forEach((kind, n) =>
      PARTS[kind]({
        g,
        b,
        sn,
        lit,
        x: west + n * part,
        y,
        w: part,
        h: wh,
        n,
      }),
    )
    for (let i = 0; i <= w; i += 200)
      if (!'eocd'.includes(front[Math.min(front.length - 1, (i / part) | 0)])) {
        R(g, west + Math.min(i, w - 2.5), D, 2, wh - 1, '#9aa0a8')
        R(g, west + Math.min(i, w - 2.5) + 1.5, D, 0.5, wh - 1, '#6f757e')
      }
    R(g, west, D, w, 3, 'rgba(30,25,45,.32)')
    if (sign) board(g, b, hall, west, D, part, lit)
  }
  roof(g, b, hall, W, D, sn)
  if (!joins) return { c: outline(c, INK), ov: 2 }
  // Pieces get no line where they meet, so their own is drawn inside.
  if (!joins.includes('w')) R(g, 0, 0, 0.5, D + wh, INK)
  if (!joins.includes('e')) R(g, W - 0.5, 0, 0.5, D + wh, INK)
  if (!joins.includes('n')) R(g, 0, 0, W, 0.5, INK)
  if (south) R(g, 0, D + wh - 0.5, W, 0.5, INK)
  return { c, ov: west - 1 }
}

/** The name on the front, where there is most room: over walls and gates. */
function board(
  g: Ctx,
  b: Building,
  { front, sign, stripe }: Hall,
  left: number,
  top: number,
  part: number,
  lit: boolean,
) {
  const dot = b.floors > 1 ? 1.5 : 1,
    size = dot * 7,
    wide = widthOf(sign!, dot) + 10
  let best = (b.w * 8 - wide) / 2,
    room = -1,
    from = 0
  for (const run of front.split(/[oecdw]/)) {
    if (run.length > room) {
      room = run.length
      best = from * part + (run.length * part - wide) / 2
    }
    from += run.length + 1
  }
  const x = left + Math.max(4, Math.min(b.w * 8 - wide - 4, best))
  R(g, x - 0.5, top + 3, wide + 1, size + 4, INK)
  R(g, x, top + 3.5, wide, size + 3, stripe ?? '#2f63a0')
  R(g, x, top + 3.5, wide, 0.5, 'rgba(255,255,255,.6)')
  letters(g, sign!, x + 5, top + 5, dot, lit ? '#fff3c0' : '#ffffff')
}

/** The round tower of the municipal works, with glass all around. */
function rotunda(b: Building, sn: boolean, lit: boolean) {
  const r = b.w * 4,
    wall = 76,
    flat = r * 0.78,
    [c, g] = mk(r * 2 + 2, flat * 2 + wall)
  for (let x = 0; x < r * 2; x += 0.5) {
    const u = (x + 0.25) / r - 1,
      down = Math.sqrt(1 - u * u) * flat,
      turn = Math.asin(u),
      pane = ((turn + 2) * 8) % 1,
      shade = u > 0.55 ? 2 : u < -0.2 && u > -0.6 ? 0 : 1
    R(g, x, flat + down - 2, 0.5, wall, '#eceae3')
    for (const v of [9, 31, 53])
      R(
        g,
        x,
        flat + down + v,
        0.5,
        15,
        pane < 0.12
          ? '#4a4e58'
          : lit && hash(Math.floor((turn + 2) * 8), v) < 0.5
            ? '#ffd98a'
            : ['#c9e8ee', '#8cc0cf', '#5d8ea3'][shade],
      )
    if (shade === 2) R(g, x, flat + down, 0.5, wall - 2, 'rgba(30,30,60,.14)')
  }
  disc(g, r - 0.5, flat, r - 0.5, flat - 0.5, sn ? SNOW : '#f3f2ec')
  disc(g, r - 0.5, flat, r - 5, flat - 4.5, sn ? '#e1e9f3' : '#8d9a62')
  disc(g, r + 0.5, flat + 2, 15, 12, 'rgba(25,30,60,.28)')
  disc(g, r - 0.5, flat, 14, 11, '#4a4e58')
  disc(g, r - 0.5, flat, 12.5, 9.5, lit ? '#ffd98a' : '#8cc0cf')
  disc(g, r - 4, flat - 3, 5, 3, '#e6f7fa')
  for (const u of [-6, 0, 6]) R(g, r + u, flat - 9, 0.5, 18, '#4a4e58')
  return { c: outline(c, INK), ov: 0 }
}

/** A tank with water for the sprinklers. */
function tank(b: Building, sn: boolean) {
  const r = b.w * 4,
    wall = 62,
    flat = r * 0.72,
    [c, g] = mk(r * 2 + 2, flat * 2 + wall)
  for (let x = 0; x < r * 2; x += 0.5) {
    const u = (x + 0.25) / r - 1,
      down = Math.sqrt(1 - u * u) * flat,
      tone =
        u < -0.75
          ? '#a6adb7'
          : u < -0.3
            ? '#e4e8ec'
            : u < 0.35
              ? '#cdd2d9'
              : u < 0.75
                ? '#a6adb7'
                : '#858d99'
    R(g, x, flat + down - 2, 0.5, wall, tone)
    for (const v of [14, 30, 46]) R(g, x, flat + down + v, 0.5, 0.5, '#8a919c')
    R(g, x, flat + down + 20, 0.5, 5, '#c8402f')
  }
  disc(g, r - 0.5, flat, r - 0.5, flat - 0.5, sn ? SNOW : '#eef0ef')
  disc(g, r - 0.5, flat, r - 3.5, flat - 3, sn ? '#e1e9f3' : '#bcc2ca')
  disc(g, r - 0.5, flat, 4, 3, '#7b828e')
  // The ladder up to the roof
  const at = r * 1.35,
    y = flat + Math.sqrt(1 - 0.35 * 0.35) * flat
  for (const u of [0, 6]) R(g, at + u, y - 6, 1, wall, '#4a4e58')
  for (let v = 0; v < wall - 8; v += 4) R(g, at, y - 4 + v, 7, 0.5, '#4a4e58')
  return { c: outline(c, INK), ov: 0 }
}

/** The picture of a building of the estate, and how far it reaches to the left of its place. */
export function estateBuilding(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  if (b.look === 'rotunda') return rotunda(b, sn, lit)
  if (b.look === 'tank') return tank(b, sn)
  return hallOf(b, b.hall ?? { front: '_', cloth: 'hell' }, sn, lit)
}

export const ofEstate = ({ look }: Building) =>
  look === 'hall' || look === 'rotunda' || look === 'tank'

/**
 * The lights on the front: from the left and above the ground. When nobody works, only
 * the lamps over gates and doors are left.
 */
export function hallLights(b: Building, work = true): [number, number][] {
  const { front, joins } = b.hall ?? { front: '' }
  if (joins?.includes('s')) return []
  const part = (b.w * 8) / front.length,
    high: Record<string, number> = { g: 34, e: 20, s: 22, d: 38 }
  return [...front].flatMap((kind, n): [number, number][] =>
    high[kind] && (work || kind === 'g' || kind === 's')
      ? [[(n + 0.5) * part, Math.min(high[kind], wallOf(b) - 8)]]
      : [],
  )
}
