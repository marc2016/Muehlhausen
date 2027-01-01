import { type Ctx, disc, hash, line, mix, mk, pixels, R } from './art'
import type { Piece } from './interior'
import { box, doors, FABRIC, legs, pick, STONE, WHITE, WOOD } from './joinery'
import { type PieceKind, themeOf } from './rooms'

/** Draws the furniture that is not in every home. */

type Draw = (g: Ctx, w: number, h: number, p: Piece) => void

const STRAW = ['#b98a34', '#d9ad4a', '#f0cd6e'],
  STEEL = ['#5a5f68', '#8a8f98', '#c3c8ce'],
  CARD = ['#9a7246', '#bd9260', '#d8b080'],
  BLACK = ['#1c1e24', '#2e3139', '#4a4e59']

const wood = (p: Piece, n = 1) => pick(WOOD, p.seed, n)
const cloth = (p: Piece, n = 2) => pick(FABRIC, p.seed, n)
const r = (p: Piece, n: number) => hash(p.seed, n, 149)

/** Small things that stand on something, from the left edge. */
function onTop(g: Ctx, x: number, y: number, what: number) {
  switch (what % 8) {
    case 0: // A vase with flowers
      R(g, x + 1, y - 5, 4, 5, '#8fb9cf')
      R(g, x + 1, y - 5, 1, 5, '#c6e2ee')
      for (const [a, b, c] of [
        [0, 9, '#e0563f'],
        [2, 11, '#ffd24a'],
        [4, 8, '#e98bb0'],
      ] as const) {
        R(g, x + a + 0.5, y - b + 2, 0.5, b - 6, '#4f8f3e')
        disc(g, x + a, y - b + 1, 1, 1, c)
      }
      break
    case 1: // A radio
      R(g, x, y - 6, 9, 6, '#a5532f')
      R(g, x + 1, y - 5, 4, 4, '#e2c79a')
      for (let i = 0; i < 4; i++) R(g, x + 1, y - 5 + i, 4, 0.5, '#a88a62')
      disc(g, x + 6.5, y - 3.5, 1, 1, '#f4ead2')
      line(g, x + 7, y - 6, x + 9, y - 10, 0.5, STEEL[2])
      break
    case 2: // A lamp
      R(g, x + 2.5, y - 5, 1, 5, STEEL[1])
      R(g, x, y - 10, 6, 5, '#f2d98a')
      R(g, x, y - 10, 6, 1, '#fff0bd')
      R(g, x + 1, y - 1, 4, 1, STEEL[0])
      break
    case 3: // A photograph in its frame
      R(g, x, y - 7, 6, 7, '#7a4e33')
      R(g, x + 1, y - 6, 4, 5, '#cfe2ea')
      disc(g, x + 2, y - 4, 1, 1, '#d99a72')
      R(g, x + 1.5, y - 2.5, 3, 1.5, '#b04a46')
      break
    case 4: // A bowl with fruit
      disc(g, x + 2, y - 3.5, 1, 1, '#d2452f')
      disc(g, x + 4.5, y - 4, 1, 1, '#7cc24c')
      disc(g, x + 6, y - 3, 1, 1, '#f0a23a')
      R(g, x, y - 2.5, 9, 1, '#f7f7f2')
      R(g, x + 1, y - 1.5, 7, 1.5, '#cfd0cf')
      break
    case 5: // A cactus
      R(g, x + 1, y - 4, 5, 4, '#c97248')
      R(g, x + 2, y - 10, 3, 6, '#4f8f4a')
      R(g, x + 2, y - 10, 1, 6, '#7cba62')
      R(g, x + 0.5, y - 8, 1.5, 2, '#4f8f4a')
      R(g, x + 3, y - 11, 1.5, 1.5, '#e98bb0')
      break
    case 6: // A pile of books
      for (const [i, c] of ['#b04a46', '#466c9c', '#cda652'].entries()) {
        R(g, x + (i % 2), y - 2 - i * 2, 8 - i, 2, c)
        R(g, x + (i % 2) + 1, y - 1 - i * 2, 6 - i, 0.5, '#f4ead2')
      }
      break
    default: // A globe of fish or a candle
      R(g, x + 2, y - 5, 2, 4, '#f4ead2')
      R(g, x + 2.5, y - 7, 1, 2, '#ffc94d')
      R(g, x, y - 1, 6, 1, '#cda652')
  }
}

function books(g: Ctx, x: number, y: number, w: number, h: number, n: number) {
  for (let at = 0, i = 0; at < w - 1; i++) {
    const k = hash(i, n, 151),
      b = k < 0.35 ? 1.5 : 2,
      t = h * (0.65 + k * 0.35)
    if (k < 0.9)
      R(g, x + at, y + h - t, b, t, pick(FABRIC, i + n, 5)[1 + (i % 2)])
    at += b + 0.5
  }
}

function crate(g: Ctx, x: number, y: number, w: number, h: number) {
  R(g, x, y, w, h, WOOD[1][0])
  for (let i = 0; i < h - 1; i += 3) R(g, x, y + i, w, 2, WOOD[0][1])
  R(g, x, y, 1.5, h, WOOD[0][2])
  R(g, x + w - 1.5, y, 1.5, h, WOOD[0][2])
}

function carton(g: Ctx, x: number, y: number, w: number, h: number) {
  R(g, x, y, w, h, CARD[1])
  R(g, x, y, w, 3, CARD[2])
  R(g, x, y + 3, w, 0.5, CARD[0])
  R(g, x + w / 2 - 1, y, 2, h * 0.6, '#e6cfa0')
  R(g, x + 2, y + h - 4, 4, 2, '#8c6a48')
}

function wheel(g: Ctx, x: number, y: number, s: number) {
  disc(g, x, y, s, s, BLACK[1])
  disc(g, x, y, s * 0.55, s * 0.55, STEEL[2])
  disc(g, x, y, s * 0.2, s * 0.2, STEEL[0])
}
function thinWheel(g: Ctx, x: number, y: number, s: number) {
  for (let a = 0; a < 40; a++)
    R(
      g,
      x + Math.cos((a / 20) * Math.PI) * s,
      y + Math.sin((a / 20) * Math.PI) * s,
      1,
      1,
      BLACK[1],
    )
  for (let a = 0; a < 3; a++) {
    const c = Math.cos((a / 3) * Math.PI) * (s - 1),
      d = Math.sin((a / 3) * Math.PI) * (s - 1)
    line(g, x - c, y - d, x + c, y + d, 0.5, STEEL[1])
  }
}

/** Ears of straw in a shape. */
function straw(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
) {
  pixels(g, x, y, w, h, (X, Y) => {
    const k = hash((X / 3) | 0, Y, seed)
    return k < 0.25 ? STRAW[0] : k < 0.75 ? STRAW[1] : STRAW[2]
  })
}
function bale(g: Ctx, x: number, y: number, w: number, h: number, n: number) {
  straw(g, x, y, w, h, n)
  R(g, x, y, w, 2, STRAW[2])
  R(g, x, y + h - 1, w, 1, STRAW[0])
  for (const at of [0.25, 0.72]) R(g, x + w * at, y, 1, h, '#8a4a2c')
}

/** The pattern of a blanket: what a child loves, or a plain one for the others. */
export function blanket(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: string,
  f: string[],
) {
  const at = (put: (x: number, y: number, i: number) => void, step = 6) => {
    let i = 0
    for (let Y = y + 3; Y < y + h - 3; Y += step)
      for (let X = x + 3 + ((i++ % 2) * step) / 2; X < x + w - 3; X += step)
        put(X, Y, i)
  }
  const ground: Record<string, string> = {
    space: '#26305c',
    pirates: '#2c2f38',
    dinosaurs: '#8cc27a',
    horses: '#d9b98a',
    football: '#4f9448',
    cars: '#5f9ac9',
    flowers: '#f0b8cc',
    castle: '#8a78b8',
    plain: f[1],
    stripes: f[1],
    checks: f[1],
    patchwork: f[1],
    hearts: f[1],
    waves: '#466c9c',
  }
  R(g, x, y, w, h, ground[theme] ?? f[1])
  switch (theme) {
    case 'space':
      at((X, Y, i) => R(g, X, Y, 1, 1, i % 2 ? '#ffd24a' : '#fff'), 5)
      disc(g, x + w * 0.65, y + h * 0.5, 2, 2, '#e98b4a')
      break
    case 'pirates':
      at((X, Y) => {
        R(g, X, Y, 2.5, 2, '#f4f2ea')
        R(g, X + 0.5, Y + 2, 1.5, 0.5, '#f4f2ea')
        R(g, X + 0.5, Y + 0.5, 0.5, 0.5, '#2c2f38')
        R(g, X + 1.5, Y + 0.5, 0.5, 0.5, '#2c2f38')
      }, 7)
      break
    case 'dinosaurs':
      at((X, Y) => {
        R(g, X, Y, 3, 1.5, '#3f7a4e')
        R(g, X + 2.5, Y - 1.5, 1, 2, '#3f7a4e')
        R(g, X, Y + 1.5, 0.5, 1, '#3f7a4e')
        R(g, X + 2, Y + 1.5, 0.5, 1, '#3f7a4e')
      }, 7)
      break
    case 'horses':
      at((X, Y) => {
        R(g, X, Y, 3, 1, '#8a5631')
        R(g, X + 2.5, Y - 1, 1, 1.5, '#8a5631')
        R(g, X, Y + 1, 0.5, 1.5, '#5f3c28')
        R(g, X + 2.5, Y + 1, 0.5, 1.5, '#5f3c28')
      }, 7)
      break
    case 'football':
      for (let i = 0; i < w; i += 6) R(g, x + i, y, 3, h, '#5da544')
      disc(g, x + w / 2 - 0.5, y + h / 2, 3, 3, '#fff')
      R(g, x + w / 2 - 1, y + h / 2 - 1, 2, 2, '#23252c')
      break
    case 'cars':
      at((X, Y, i) => {
        R(g, X, Y, 4, 1.5, i % 2 ? '#d2452f' : '#ffd24a')
        R(g, X + 1, Y - 1, 2, 1, '#fff')
        R(g, X + 0.5, Y + 1.5, 1, 0.5, '#23252c')
        R(g, X + 2.5, Y + 1.5, 1, 0.5, '#23252c')
      }, 7)
      break
    case 'flowers':
      at((X, Y, i) => {
        disc(g, X, Y, 1, 1, i % 2 ? '#fff' : '#d2608e')
        R(g, X, Y, 1, 1, '#ffd24a')
      }, 6)
      break
    case 'castle':
      at((X, Y) => {
        R(g, X, Y, 3, 1, '#ffd24a')
        for (const d of [0, 1, 2]) R(g, X + d, Y - 1, 0.5, 1, '#ffd24a')
      }, 7)
      break
    case 'stripes':
      for (let i = 2; i < h; i += 5) R(g, x, y + i, w, 2, f[2])
      break
    case 'checks':
      for (let i = 2; i < h; i += 5) R(g, x, y + i, w, 1.5, f[2])
      for (let i = 2; i < w; i += 5) R(g, x + i, y, 1.5, h, f[0])
      break
    case 'patchwork':
      for (let j = 0; j < h; j += 5)
        for (let i = 0; i < w; i += 5)
          R(
            g,
            x + i,
            y + j,
            Math.min(4.5, w - i),
            Math.min(4.5, h - j),
            pick(FABRIC, i * 7 + j, 8)[1 + ((i + j) % 2)],
          )
      break
    case 'hearts':
      at((X, Y) => {
        R(g, X, Y, 1, 1, '#fff')
        R(g, X + 1.5, Y, 1, 1, '#fff')
        R(g, X, Y + 1, 2.5, 0.5, '#fff')
        R(g, X + 0.5, Y + 1.5, 1.5, 0.5, '#fff')
      })
      break
    case 'waves':
      for (let j = 2; j < h; j += 5)
        for (let i = 0; i < w; i += 1)
          R(g, x + i, y + j + Math.round(Math.sin(i * 0.9)), 1, 1, '#dfe8ea')
      break
    default:
      at((X, Y) => R(g, X, Y, 1.5, 1.5, f[2]))
  }
  R(g, x, y, w, 2, 'rgba(255,255,255,.25)')
}

/** A bed for one: with what the child loves, or for guests. */
function single(
  g: Ctx,
  w: number,
  h: number,
  c: string[],
  theme: string,
  f: string[],
) {
  R(g, 0, 0, w, 10, c[1])
  R(g, 0, 0, w, 1.5, c[2])
  R(g, 2, 3, w - 4, 4, c[0])
  R(g, 0, 8, w, h - 8, c[1])
  R(g, 1.5, 8, w - 3, h - 13, '#f4f2ea')
  R(g, 3, 9, w - 6, 7, '#ffffff')
  R(g, 3, 15, w - 6, 1, '#cfd0cf')
  blanket(g, 1, 18, w - 2, h - 23, theme, f)
  R(g, 0, h - 6, w, 6, c[1])
  R(g, 0, h - 6, w, 1, c[2])
  R(g, 0, h - 1.5, w, 1.5, c[0])
}

const PAINTED = [
  ['#b9bcc0', '#e4e6e6', '#f7f7f2'],
  ['#3f6a94', '#5f9ac9', '#9cc6e6'],
  ['#a04a5c', '#d2788e', '#f0b0c0'],
  ['#3f7a4e', '#5da56a', '#96cf96'],
  ['#b9862c', '#e0ab42', '#f7d27a'],
]

export const MORE: Partial<Record<PieceKind, Draw>> = {
  cot(g, w, h, p) {
    const own = p.seed + p.x
    single(
      g,
      w,
      h,
      pick([...WOOD, ...PAINTED], own, 1),
      themeOf(p.seed),
      pick(FABRIC, own, 3),
    )
  },
  guest_bed(g, w, h, p) {
    const kinds = ['stripes', 'checks', 'patchwork', 'plain', 'waves']
    single(g, w, h, wood(p), pick(kinds, p.seed, 9), cloth(p))
  },
  counter(g, w, h, p) {
    const c = pick([...WOOD, WHITE], p.seed, 1),
      [d, q] = mk(w, h - 5)
    box(q, w, h - 5, 9, c)
    doors(q, 10, w, h - 16, 2, c)
    g.drawImage(d, 0, 5, w, h - 5)
    if (r(p, 1) < 0.5) {
      // A coffee machine
      R(g, 3, 1, 8, 10, '#3a3d45')
      R(g, 4, 2, 6, 2, '#6b6e78')
      R(g, 5, 6, 4, 4, '#5a3424')
    } else {
      // A toaster
      R(g, 3, 4, 9, 6, STEEL[2])
      R(g, 4, 2, 3, 3, '#c98f4a')
      R(g, 8, 2, 3, 3, '#c98f4a')
      R(g, 3, 9, 9, 1, STEEL[0])
    }
    onTop(g, 16, 12, 4)
  },
  tiled_stove(g, w, h, p) {
    const c = pick(
      [
        ['#234434', '#2f6a50', '#6fae90'],
        ['#7a4a2c', '#a5632f', '#d89a5c'],
        ['#9aa6b4', '#d9e2ea', '#f7fafc'],
      ],
      p.seed,
      1,
    )
    R(g, 0, 20, w, h - 20, c[1])
    R(g, 2, 2, w - 4, 19, c[1])
    R(g, 1, 0, w - 2, 3, c[2])
    R(g, 0, 19, w, 2, c[2])
    for (let y = 3; y < h - 4; y += 6)
      for (let x = y < 19 ? 3 : 1; x < w - (y < 19 ? 4 : 2); x += 6) {
        R(g, x, y, 5, 5, c[0])
        R(g, x + 0.5, y + 0.5, 4, 4, c[1])
        R(g, x + 1, y + 1, 1, 1, c[2])
      }
    R(g, w / 2 - 4, 27, 8, 8, BLACK[1])
    R(g, w / 2 - 3, 28, 6, 6, '#f08a3c')
    R(g, w / 2 - 1, 30, 3, 4, '#ffc94d')
    R(g, 0, h - 2, w, 2, c[0])
  },
  aquarium(g, w, h, p) {
    const c = wood(p),
      [d, q] = mk(w, 16)
    box(q, w, 16, 4, c)
    doors(q, 4, w, 11, 2, c)
    g.drawImage(d, 0, h - 16, w, 16)
    R(g, 0, 0, w, 2, BLACK[1])
    R(g, 0, 2, w, 17, '#3f8fb0')
    R(g, 1, 3, w - 2, 5, '#6fb8d0')
    R(g, 1, 16, w - 2, 3, '#d9c08a')
    for (const x of [4, 8, 19]) {
      line(g, x, 16, x + 1, 8 + (x % 3) * 2, 1, '#3f8a45')
      line(g, x + 1, 16, x + 3, 11, 0.5, '#6fb04a')
    }
    for (const [x, y, k] of [
      [12, 7, '#f08a3c'],
      [6, 11, '#ffd24a'],
      [18, 12, '#e0563f'],
      [21, 6, '#f4f2ea'],
    ] as const) {
      R(g, x, y, 3, 1.5, k)
      R(g, x - 1, y - 0.5, 1, 2.5, k)
      R(g, x + 2, y, 0.5, 0.5, BLACK[0])
    }
    R(g, 15, 14, 3, 2, STONE[1])
    R(g, 2, 3, 1, 11, 'rgba(255,255,255,.35)')
  },
  hifi(g, w, h, p) {
    const c = wood(p)
    R(g, 0, 15, w, h - 15, c[1])
    R(g, 0, 13, w, 3, c[2])
    for (const x of [1, 15]) {
      R(g, x, 17, 12, h - 20, c[0])
      books(g, x + 0.5, 18, 11, h - 21, p.seed + x)
    }
    R(g, 8, 8, 12, 5, BLACK[1])
    R(g, 9, 6, 10, 2, '#c3c8ce')
    disc(g, 13, 7, 3, 0.5, BLACK[0])
    for (const x of [10, 12, 14]) R(g, x, 10, 1, 1, '#ffd24a')
    for (const x of [0, w - 7]) {
      R(g, x, 1, 7, 12, BLACK[1])
      disc(g, x + 3, 9, 2, 2, STEEL[1])
      disc(g, x + 3, 4, 1, 1, STEEL[1])
    }
  },
  floor_lamp(g, w, h, p) {
    R(g, w / 2 - 0.5, 9, 1, h - 11, STEEL[0])
    R(g, w / 2 - 3, h - 2, 6, 2, STEEL[0])
    const c = pick(['#f2d98a', '#e6a58a', '#cfe0c0', '#f4ead2'], p.seed, 7)
    for (let y = 0; y < 9; y++)
      R(g, 2 - y * 0.25, y, w - 4 + y * 0.5, 1, y < 2 ? '#fff6d8' : c)
    R(g, 0, 8, w, 1, mix(c, '#7a5a3a', 0.4))
  },
  cat_tree(g, w, h, p) {
    const f = pick(['#8a7460', '#a89a8a', '#6a7a8a'], p.seed, 7)
    for (const x of [4, 11])
      for (let y = 8; y < h; y += 2) {
        R(g, x, y, 2.5, 1, '#d8b880')
        R(g, x, y + 1, 2.5, 1, '#b8945c')
      }
    R(g, 0, h - 4, w, 4, f)
    R(g, 7, h - 17, 10, 9, f)
    disc(g, 11.5, h - 12, 2, 2, BLACK[1])
    R(g, 0, 9, 11, 3, f)
    // A cat sleeps on top.
    const c = pick(['#d98a3c', '#4a4e59', '#e8e2d4'], p.seed, 8)
    disc(g, 5, 6, 4, 2, c)
    disc(g, 1.5, 5, 1, 1.5, c)
    R(g, 0.5, 2.5, 1, 1, c)
    R(g, 2.5, 2.5, 1, 1, c)
    R(g, 7, 8, 1, 5, c)
  },
  grandfather_clock(g, w, h, p) {
    const c = wood(p)
    R(g, 1, 2, w - 2, 13, c[1])
    R(g, 0, 1, w, 2, c[2])
    R(g, 3, 0, w - 6, 1, c[2])
    disc(g, w / 2 - 0.5, 8, 4, 4, '#f4ead2')
    R(g, w / 2, 5, 0.5, 3.5, BLACK[0])
    R(g, w / 2, 8, 2, 0.5, BLACK[0])
    R(g, 2, 15, w - 4, 20, c[1])
    R(g, 3.5, 17, w - 7, 16, BLACK[1])
    R(g, w / 2 - 0.5, 17, 0.5, 11, '#cda652')
    disc(g, w / 2 - 0.5, 29, 1.5, 1.5, '#ffd24a')
    R(g, 0, 35, w, h - 35, c[1])
    R(g, 0, 35, w, 1, c[2])
    R(g, 0, h - 2, w, 2, c[0])
  },
  vanity(g, w, h, p) {
    const c = pick([...WOOD, WHITE, PAINTED[2]], p.seed, 1)
    disc(g, w / 2 - 0.5, 9, 7, 8, c[1])
    disc(g, w / 2 - 0.5, 9, 6, 7, '#b9d8e6')
    line(g, w / 2 - 3, 12, w / 2 + 2, 4, 1, '#eaf6fb')
    legs(g, 22, w, h - 22, c[0])
    R(g, 0, 17, w, 6, c[2])
    R(g, 0, 23, w, 5, c[1])
    R(g, 3, 24.5, 7, 2, c[0])
    R(g, w - 10, 24.5, 7, 2, c[0])
    R(g, 3, 15, 2, 4, '#e98bb0')
    R(g, 6, 16, 2, 3, '#8fb9cf')
    R(g, 18, 15, 1.5, 4, '#b04a46')
  },
  chest(g, w, h, p) {
    const c = pick([...WOOD, WHITE, ...PAINTED], p.seed, 1),
      [d, q] = mk(w, h - 10)
    box(q, w, h - 10, 4, c)
    for (const y of [5, 10])
      for (const x of [1, w / 2 + 0.5]) {
        R(q, x, y, w / 2 - 1.5, 4, c[0])
        R(q, x + 0.5, y + 0.5, w / 2 - 2.5, 3, c[1])
        R(q, x + w / 4 - 1.5, y + 1.5, 2, 1, '#e8cf86')
      }
    g.drawImage(d, 0, 10, w, h - 10)
    const n = Math.floor(r(p, 2) * 8)
    onTop(g, 2, 13, n)
    onTop(g, 14, 13, n + 3)
  },
  cradle(g, w, h, p) {
    const c = pick([...WOOD, WHITE], p.seed, 1),
      f = pick([PAINTED[1], PAINTED[2], PAINTED[4]], p.seed, 2)
    R(g, 0, 2, 7, 12, c[1])
    R(g, 0, 2, 7, 1.5, c[2])
    R(g, 2, 7, w - 3, 8, c[1])
    R(g, 7, 5, w - 9, 4, f[1])
    R(g, 7, 5, w - 9, 1, f[2])
    R(g, 3, 5, 4, 3, '#fff')
    for (let x = 4; x < w - 3; x += 3) R(g, x, 9, 1, 5, c[0])
    for (let x = 0; x < w; x++)
      R(g, x, h - 2 - Math.round(((x - w / 2) / 6) ** 2), 1, 2, c[0])
  },
  screen(g, w, h, p) {
    const c = wood(p),
      f = cloth(p, 4)
    for (let i = 0; i < 3; i++) {
      const x = (i * w) / 3,
        y = i % 2
      R(g, x, y, w / 3 - 0.5, h - 1 - y, c[1])
      R(g, x + 1, y + 2, w / 3 - 2.5, h - 8, mix(f[2], '#ffffff', 0.55))
      line(g, x + 3, h - 8, x + 5, 8, 0.5, '#4f8f3e')
      for (const t of [9, 14, 20]) disc(g, x + 3 + (t % 2), t, 1, 1, f[1])
    }
  },
  shower(g, w, h) {
    R(g, 0, 0, w, h - 3, '#dfe8ea')
    for (let y = 0; y < h - 12; y += 5) R(g, 0, y, w, 0.5, '#b8c6cb')
    for (let x = 0; x < w; x += 5) R(g, x, 0, 0.5, h - 12, '#b8c6cb')
    R(g, 0, h - 12, w, 12, WHITE[2])
    R(g, 1, h - 11, w - 2, 7, WHITE[1])
    R(g, w / 2 - 1, h - 8, 2, 1, STEEL[1])
    R(g, 4, 5, 1, 18, STEEL[1])
    R(g, 4, 5, 5, 1, STEEL[1])
    R(g, 7, 6, 4, 1.5, STEEL[2])
    for (const x of [7, 8.5, 10]) line(g, x, 9, x, 20, 0.5, '#8fd0e6')
    R(g, w - 8, 1, 8, h - 4, 'rgba(160,215,235,.5)')
    R(g, 0, 0, w, 1, STEEL[2])
    R(g, w - 8, 0, 1, h - 3, STEEL[2])
  },
  towels(g, w, h, p) {
    for (const x of [0, w - 1]) R(g, x, 0, 1, h, STEEL[1])
    for (const [i, y] of [2, 11, 20].entries()) {
      const f = pick(FABRIC, p.seed + i, 5)
      R(g, 0, y, w, 1, STEEL[2])
      R(g, 2, y, w - 4, 6, f[2])
      R(g, 2, y + 4, w - 4, 1, f[1])
    }
  },
  ironing(g, w, h, p) {
    line(g, 5, 8, w - 9, h - 2, 1, STEEL[1])
    line(g, w - 7, 8, 7, h - 2, 1, STEEL[1])
    R(g, 2, 6, w - 2, 3, cloth(p)[2])
    R(g, 0, 7, 3, 2, cloth(p)[2])
    for (let x = 3; x < w - 1; x += 3) R(g, x, 6, 1, 3, cloth(p)[1])
    R(g, w - 9, 2, 7, 4, '#5f87b8')
    R(g, w - 8, 0, 5, 1, '#35557f')
    R(g, w - 10, 5, 8, 1, STEEL[2])
  },
  laundry(g, w, h, p) {
    line(g, 3, 6, w - 6, h - 2, 1, STEEL[2])
    line(g, w - 4, 6, 5, h - 2, 1, STEEL[2])
    R(g, 0, 4, w, 1, STEEL[2])
    const things = ['#f7f7f2', ...FABRIC.map((f) => f[2])]
    for (let i = 0; i < 4; i++) {
      const c = things[Math.floor(hash(p.seed, i, 7) * things.length)],
        x = 1 + i * 7.3
      if (i % 2) {
        R(g, x, 4, 6, 11, c)
        R(g, x, 13, 6, 0.5, 'rgba(0,0,0,.2)')
      } else {
        R(g, x, 4, 6.5, 3, c)
        R(g, x + 1, 4, 4.5, 9, c)
      }
      R(g, x + 2, 3, 1, 2, '#d8a868')
    }
  },
  coat_rack(g, w, _h, p) {
    const c = wood(p)
    R(g, 0, 2, w, 4, c[1])
    R(g, 0, 2, w, 1, c[2])
    for (let i = 0; i < 3; i++) {
      const f = pick([...FABRIC, STEEL, WOOD[1]], p.seed + i * 5, 2),
        x = 1 + i * 6,
        long = 15 + Math.floor(hash(p.seed, i, 9) * 11)
      R(g, x + 2, 5, 1, 2, '#e8cf86')
      R(g, x, 8, 6, long, f[1])
      R(g, x + 0.5, 7, 5, 2, f[2])
      R(g, x + 2.5, 9, 0.5, long - 2, f[0])
      R(g, x, 10, 1, long - 5, f[0])
    }
    // Hats on top
    R(g, 2, 0, 7, 2, '#b9862c')
    R(g, 12, 0, 6, 2, '#5d4a78')
  },
  shoe_rack(g, w, h, p) {
    const c = wood(p)
    R(g, 0, 0, 1.5, h, c[1])
    R(g, w - 1.5, 0, 1.5, h, c[1])
    for (const y of [5, 12]) {
      R(g, 0, y, w, 1.5, c[2])
      for (let i = 0; i < 3; i++) {
        const k = pick(
          ['#5a3424', '#b04a46', '#2e3139', '#466c9c', '#f4f2ea', '#3f7a4e'],
          p.seed + i + y,
          3,
        )
        for (const d of [0, 3]) {
          R(g, 2 + i * 6.3 + d, y - 3, 2.5, 3, k)
          R(g, 2 + i * 6.3 + d, y - 0.5, 2.5, 0.5, '#fff')
        }
      }
    }
  },
  umbrellas(g, w, h, p) {
    for (const [i, x] of [1, 3.5, 6].entries()) {
      const c = pick(FABRIC, p.seed + i, 4)
      R(g, x, 3, 2, 9, c[1])
      R(g, x + 0.5, 0, 1, 3, c[0])
    }
    R(g, 0, 9, w, h - 9, STEEL[0])
    R(g, 0, 9, w, 1, STEEL[2])
    for (let x = 1; x < w; x += 2) R(g, x, 11, 0.5, h - 13, STEEL[1])
  },
  sideboard(g, w, h, p) {
    const c = wood(p),
      [d, q] = mk(w, h - 9)
    box(q, w, h - 9, 5, c)
    doors(q, 5, w, h - 15, 3, c)
    g.drawImage(d, 0, 9, w, h - 9)
    const n = Math.floor(r(p, 3) * 8)
    onTop(g, 3, 13, n)
    onTop(g, 14, 13, n + 2)
    onTop(g, 26, 13, n + 5)
  },
  cabinet(g, w, h, p) {
    const c = wood(p)
    box(g, w, h, 3, c)
    R(g, 2, 5, w - 4, 20, '#9cc0cf')
    for (const y of [11, 18, 24]) R(g, 2, y, w - 4, 1, c[0])
    for (let i = 0; i < 9; i++) {
      const x = 3.5 + (i % 3) * 6,
        y = [11, 18, 24][(i / 3) | 0],
        k = hash(p.seed, i, 10)
      if (k < 0.35) {
        R(g, x, y - 4, 2.5, 4, '#fff')
        R(g, x, y - 4, 2.5, 0.5, '#cda652')
      } else if (k < 0.7) disc(g, x + 1, y - 2.5, 2, 2, '#f4ead2')
      else R(g, x, y - 5, 2, 5, pick(FABRIC, i + p.seed, 3)[2])
    }
    R(g, w / 2 - 0.5, 5, 1, 20, c[1])
    line(g, 4, 20, 9, 8, 0.5, '#fff')
    doors(g, 26, w, h - 28, 2, c)
  },
  office(g, w, h, p) {
    const c = wood(p)
    legs(g, 18, w, h - 18, c[0])
    R(g, w - 11, 18, 10, h - 20, c[1])
    for (const y of [20, 25]) {
      R(g, w - 10, y, 8, 0.5, c[0])
      R(g, w - 7, y + 1.5, 2, 1, '#e8cf86')
    }
    R(g, 0, 8, w, 10, c[2])
    R(g, 0, 17, w, 2, c[0])
    // The screen shows something else in every house.
    R(g, 9, 0, 15, 11, BLACK[1])
    const shown = pick(['#466c9c', '#3f6b4b', '#f4f2ea', '#26305c'], p.seed, 6)
    R(g, 10, 1, 13, 8, shown)
    for (let i = 0; i < 4; i++)
      R(g, 11, 2 + i * 1.5, 4 + r(p, i) * 7, 0.5, '#9cc6e6')
    R(g, 14, 11, 5, 1.5, STEEL[0])
    R(g, 10, 13.5, 12, 2, WHITE[1])
    R(g, 24, 13.5, 2, 2, WHITE[1])
    onTop(g, 27, 13, r(p, 8) < 0.5 ? 2 : 3)
    R(g, 2, 11, 5, 4, '#fff8e6')
    R(g, 3, 12, 3, 0.5, STEEL[1])
  },
  globe(g, w, h) {
    R(g, w / 2 - 0.5, 12, 1, h - 14, WOOD[1][1])
    R(g, 2, h - 2, w - 4, 2, WOOD[1][0])
    disc(g, w / 2 - 0.5, 7, 5, 5.5, '#4f9ac9')
    R(g, 3, 4, 3, 4, '#6fb04a')
    R(g, 4, 8, 2, 3, '#6fb04a')
    R(g, 7, 3, 3, 3, '#6fb04a')
    R(g, 7, 7, 2, 3, '#d9b04a')
    for (let y = 0; y < 13; y++)
      R(g, w - 1.5 - ((y - 6.5) / 5) ** 2, y + 0.5, 1, 1, '#cda652')
  },
  files(g, w, h, p) {
    box(g, w, h, 4, pick([STEEL, WHITE, WOOD[0]], p.seed, 1))
    for (const y of [6, 13, 20]) {
      R(g, 1, y, w - 2, 6, 'rgba(0,0,0,.18)')
      R(g, 1.5, y + 0.5, w - 3, 5, 'rgba(255,255,255,.25)')
      R(g, w / 2 - 2, y + 3, 4, 1, STEEL[0])
      R(g, w / 2 - 2, y + 1, 4, 1.5, '#fff8e6')
    }
  },
  piano(g, w, h, p) {
    const c = pick([BLACK, WOOD[1], WHITE], p.seed, 1)
    R(g, 0, 2, w, 16, c[1])
    R(g, 0, 0, w, 3, c[2])
    R(g, 3, 6, w - 6, 8, c[0])
    R(g, 12, 5, 12, 7, '#fff8e6')
    for (let i = 0; i < 4; i++) R(g, 13, 6 + i * 1.5, 10, 0.5, STEEL[1])
    R(g, 0, 17, w, 3, c[2])
    R(g, 1, 18, w - 2, 4, '#fff')
    for (let x = 2; x < w - 2; x += 2) R(g, x, 18, 0.5, 4, STEEL[1])
    for (let x = 3; x < w - 2; x += 2)
      if (x % 14 !== 5) R(g, x - 0.5, 18, 1.5, 2, BLACK[0])
    R(g, 0, 22, w, h - 24, c[1])
    R(g, 3, 24, w - 6, h - 28, c[0])
    for (const x of [15, 18, 21]) R(g, x, h - 2, 2, 1, '#cda652')
    legs(g, h - 3, w, 3, c[0])
  },
  guitar(g, w, h, p) {
    const c = pick(['#c98f4a', '#b04a46', '#2e3139', '#466c9c'], p.seed, 3)
    R(g, w / 2 - 1, 2, 2, 14, WOOD[1][0])
    R(g, w / 2 - 1.5, 0, 3, 3, WOOD[1][1])
    disc(g, w / 2 - 0.5, 16, 3.5, 3, c)
    disc(g, w / 2 - 0.5, 22, 4.5, 4, c)
    disc(g, w / 2 - 0.5, 19, 1.5, 1.5, BLACK[0])
    R(g, w / 2 - 2, 23, 4, 1, WOOD[1][0])
    R(g, w / 2 - 0.25, 3, 0.5, 20, '#eef2f4')
    line(g, 2, h - 1, w / 2, h - 6, 1, BLACK[1])
    line(g, w - 3, h - 1, w / 2, h - 6, 1, BLACK[1])
  },
  cello(g, w) {
    const c = '#a5532f'
    R(g, w / 2 - 1, 2, 2, 14, BLACK[1])
    R(g, w / 2 - 1.5, 0, 3, 3, c)
    disc(g, w / 2 - 0.5, 16, 4, 4, c)
    disc(g, w / 2 - 0.5, 25, 5.5, 5, c)
    R(g, w / 2 - 2.5, 19, 5, 3, c)
    R(g, 3, 19, 1, 3, BLACK[1])
    R(g, w - 4, 19, 1, 3, BLACK[1])
    R(g, w / 2 - 0.25, 3, 0.5, 23, '#eef2f4')
    R(g, w / 2 - 2, 23, 4, 1, WOOD[2][2])
    R(g, w / 2 - 0.5, 30, 1, 4, STEEL[1])
  },
  music_stand(g, w, h) {
    R(g, w / 2 - 0.5, 9, 1, h - 11, BLACK[2])
    line(g, 1, h - 1, w / 2, h - 5, 0.5, BLACK[2])
    line(g, w - 2, h - 1, w / 2, h - 5, 0.5, BLACK[2])
    R(g, 0, 0, w, 10, BLACK[2])
    R(g, 1, 0, w - 2, 8, '#fff8e6')
    for (let i = 0; i < 4; i++) R(g, 2, 1.5 + i * 1.5, w - 4, 0.5, STEEL[1])
  },
  sewing(g, w, h, p) {
    const c = wood(p)
    legs(g, 17, w, h - 17, BLACK[2])
    line(g, 4, h - 2, w - 6, 18, 0.5, BLACK[2])
    R(g, 0, 8, w, 9, c[2])
    R(g, 0, 16, w, 2, c[0])
    R(g, 5, 2, 12, 3, BLACK[1])
    R(g, 14, 3, 4, 8, BLACK[1])
    R(g, 5, 4, 3, 4, BLACK[1])
    R(g, 4, 10, 15, 2, BLACK[1])
    R(g, 9, 2.5, 4, 0.5, '#ffd24a')
    disc(g, 18, 5, 1.5, 1.5, STEEL[2])
    R(g, 0, 10, 8, 6, cloth(p)[2])
    for (const [i, x] of [20, 22.5, 25].entries())
      R(g, x, 8, 1.5, 3, pick(FABRIC, i + p.seed, 5)[2])
  },
  easel(g, w, h, p) {
    line(g, w / 2 - 0.5, 0, 1, h - 1, 1, WOOD[0][1])
    line(g, w / 2 - 0.5, 0, w - 2, h - 1, 1, WOOD[0][1])
    R(g, 0, 23, w, 1.5, WOOD[0][2])
    R(g, 1, 6, w - 2, 17, '#fff8e6')
    // Half finished
    const sky = pick(['#8fb9cf', '#f0a86a', '#b0a0d0'], p.seed, 4)
    R(g, 2, 7, w - 4, 8, sky)
    R(g, 2, 15, w - 7, 6, '#5da544')
    disc(g, w - 6, 10, 1.5, 1.5, '#ffd24a')
    R(g, 5, 12, 4, 4, '#b7664c')
    R(g, 4, 11, 6, 1, '#8f3626')
  },
  bike(g, w, h) {
    thinWheel(g, 6, 20, 5)
    R(g, 2, h - 2, w - 4, 2, BLACK[2])
    line(g, 6, 20, 9, 8, 1.5, STEEL[2])
    line(g, 7, 16, 18, 20, 1.5, STEEL[2])
    line(g, 18, 24, 19, 10, 1.5, STEEL[2])
    R(g, 16, 8, 7, 2.5, BLACK[1])
    R(g, 7, 6, 5, 1.5, BLACK[1])
    R(g, 6, 2, 6, 4, BLACK[0])
    R(g, 7, 3, 4, 2, '#7cc24c')
    disc(g, 14, 19, 2, 2, '#b04a46')
  },
  toy_shelf(g, w, h, p) {
    const c = pick([...WOOD, WHITE, ...PAINTED], p.seed, 1)
    box(g, w, h, 4, c)
    for (const y of [5, 16]) R(g, 2, y, w - 4, 10, c[0])
    // A teddy, a tower of blocks, a car, a ball, books and a robot
    disc(g, 6, 11.5, 2, 2, '#b98550')
    disc(g, 6, 8, 1.5, 1.5, '#b98550')
    R(g, 4, 6, 1, 1, '#b98550')
    R(g, 7.5, 6, 1, 1, '#b98550')
    for (const [i, k] of ['#d2452f', '#ffd24a', '#5f9ac9'].entries())
      R(g, 12 + i * 0.5, 12 - i * 2.5, 2.5, 2.5, k)
    books(g, 17, 6, 7, 8, p.seed)
    R(g, 3, 22, 7, 2.5, pick(['#d2452f', '#3f7a4e', '#ffd24a'], p.seed, 4))
    R(g, 4.5, 20, 4, 2, '#cfe2ea')
    R(g, 4, 24.5, 1.5, 1.5, BLACK[0])
    R(g, 7.5, 24.5, 1.5, 1.5, BLACK[0])
    disc(g, 14, 23, 2, 2, '#e98bb0')
    R(g, 12, 23, 5, 0.5, '#fff')
    R(g, 19, 18, 4, 3, STEEL[2])
    R(g, 20, 19, 0.5, 0.5, BLACK[0])
    R(g, 21.5, 19, 0.5, 0.5, BLACK[0])
    R(g, 18.5, 21.5, 5, 4, STEEL[1])
  },
  toy_chest(g, w, h, p) {
    const c = pick(PAINTED, p.seed, 2)
    // More in it than fits.
    disc(g, 5, 4, 3, 3, '#ffd24a')
    R(g, 10, 1, 5, 6, '#b98550')
    R(g, 10, 0, 1.5, 1.5, '#b98550')
    R(g, 13.5, 0, 1.5, 1.5, '#b98550')
    R(g, 11, 3, 0.5, 0.5, BLACK[0])
    R(g, 13, 3, 0.5, 0.5, BLACK[0])
    line(g, 16, 7, 20, 1, 1.5, '#5f9ac9')
    R(g, 0, 7, w, h - 7, c[1])
    R(g, 0, 7, w, 1.5, c[2])
    R(g, 0, h - 1.5, w, 1.5, c[0])
    for (const [x, k] of [
      [4, '#fff'],
      [10, '#ffd24a'],
      [16, '#fff'],
    ] as const) {
      R(g, x, 12, 3, 1, k)
      R(g, x + 1, 11, 1, 3, k)
    }
  },
  doll_house(g, w, h, p) {
    const c = pick(PAINTED, p.seed, 3)
    for (let y = 0; y < 9; y++)
      R(g, w / 2 - 1 - y, y, 2 + y * 2, 1, y % 2 ? '#8f3626' : '#c25a3c')
    R(g, 1, 9, w - 2, h - 9, c[2])
    for (const y of [10, 20]) {
      R(g, 2, y, 7, 8, c[1])
      R(g, 11, y, 7, 8, c[1])
      R(g, 1, y + 8, w - 2, 1.5, '#fff')
    }
    R(g, 3, 15, 5, 3, '#b04a46')
    R(g, 13, 14, 3, 4, WOOD[0][1])
    R(g, 3, 24, 4, 4, '#5f9ac9')
    R(g, 13, 22, 2, 2, '#d99a72')
    R(g, 12.5, 24, 3, 4, '#ffd24a')
    disc(g, w / 2 - 0.5, 5, 1, 1, '#ffd24a')
  },
  rocking_horse(g, w, h, p) {
    const c = pick(['#b98550', '#e8e2d4', '#6b3d2a'], p.seed, 4)
    for (let x = 0; x < w; x++)
      R(g, x, h - 2 - Math.round(((x - w / 2) / 6) ** 2), 1, 1.5, '#b04a46')
    R(g, 4, 8, 11, 5, c)
    R(g, 13, 3, 4, 7, c)
    R(g, 15, 3, 5, 3, c)
    R(g, 17, 4, 0.5, 0.5, BLACK[0])
    R(g, 12, 2, 2, 7, '#5f3c28')
    R(g, 1, 8, 3, 5, '#5f3c28')
    R(g, 5, 12, 1.5, 5, c)
    R(g, 13, 12, 1.5, 5, c)
    R(g, 7, 7, 5, 3, '#b04a46')
    R(g, 7, 7, 5, 0.5, '#ffd24a')
  },
  tent(g, w, h, p) {
    const f = pick([...FABRIC, PAINTED[1], PAINTED[2], PAINTED[4]], p.seed, 6)
    line(g, w / 2, 4, w / 2 - 4, 0, 1, WOOD[0][2])
    line(g, w / 2, 4, w / 2 + 3, 0, 1, WOOD[0][2])
    for (let y = 3; y < h; y++) {
      const s = ((y - 3) / (h - 3)) * (w / 2)
      R(g, w / 2 - s, y, s * 2, 1, (y / 4) & 1 ? f[2] : '#f4ead2')
    }
    for (let y = 14; y < h; y++) {
      const s = ((y - 14) / (h - 14)) * 6
      R(g, w / 2 - s, y, s * 2, 1, '#3a2a30')
    }
    R(g, 9, h - 4, 8, 4, '#ffd24a')
    R(g, 10, h - 6, 5, 3, '#fff')
  },
  castle(g, w, h) {
    const c = STONE
    R(g, 3, 8, w - 6, h - 8, c[1])
    for (const x of [0, w - 7]) {
      R(g, x, 4, 7, h - 4, c[2])
      for (const d of [0, 2.5, 5]) R(g, x + d, 2, 2, 2, c[2])
      R(g, x + 3, 8, 1, 3, BLACK[0])
    }
    for (let x = 8; x < w - 8; x += 3) R(g, x, 6, 1.5, 2, c[1])
    R(g, w / 2 - 3, 13, 6, h - 13, WOOD[1][0])
    for (const x of [10, 12, 14]) R(g, x, 13, 0.5, h - 13, c[0])
    R(g, 3, 0, 0.5, 3, WOOD[0][0])
    R(g, 3.5, 0, 3, 1.5, '#d2452f')
    R(g, w - 4, 0, 0.5, 3, WOOD[0][0])
    R(g, w - 7, 0, 3, 1.5, '#466c9c')
  },
  boxes(g, _w, h, p) {
    if (r(p, 1) < 0.5) {
      carton(g, 0, 13, 14, h - 13)
      carton(g, 13, 16, 13, h - 16)
      carton(g, 5, 3, 13, 11)
    } else {
      carton(g, 1, 10, 12, h - 10)
      carton(g, 12, 14, 14, h - 14)
      R(g, 15, 9, 8, 5, '#b04a46')
      R(g, 15, 9, 8, 1, '#f4ead2')
      // Christmas decorations
      disc(g, 4, 8, 1.5, 1.5, '#d2452f')
      disc(g, 8, 8, 1.5, 1.5, '#cda652')
    }
  },
  trunk(g, w, h, p) {
    const c = wood(p)
    R(g, 1, 0, w - 2, 2, c[2])
    R(g, 0, 1, w, 7, c[1])
    R(g, 0, 7, w, h - 7, c[1])
    R(g, 0, 7.5, w, 1, c[0])
    for (const x of [3, w - 5]) R(g, x, 0, 2, h, '#8a7a4a')
    R(g, w / 2 - 1.5, 6, 3, 4, '#cda652')
    R(g, w / 2 - 0.5, 7.5, 1, 1, BLACK[0])
    R(g, 0, h - 1, w, 1, c[0])
  },
  old_mirror(g, w, h) {
    R(g, 1, 2, w - 2, h - 5, '#b9862c')
    R(g, 3, 0, w - 6, 3, '#e0ab42')
    R(g, 3, 4, w - 6, h - 10, '#9ab4bf')
    line(g, 4, 20, 9, 8, 1, '#cfe2ea')
    line(g, 7, 26, 10, 17, 0.5, '#5a7480')
    legs(g, h - 4, w, 4, '#8a6a2c')
  },
  dress_form(g, w, h, p) {
    const f = cloth(p, 3)
    R(g, w / 2 - 0.5, 0, 1, 4, WOOD[1][1])
    R(g, 2, 4, w - 4, 7, f[2])
    R(g, 3.5, 10, w - 7, 4, f[1])
    for (let y = 13; y < 26; y++) {
      const s = 2.5 + (y - 13) * 0.27
      R(g, w / 2 - s, y, s * 2, 1, f[1 + ((y >> 2) & 1)])
    }
    R(g, w / 2 - 0.5, 26, 1, h - 28, WOOD[1][1])
    R(g, 2, h - 2, w - 4, 2, WOOD[1][0])
  },
  covered(g, w, h, p) {
    // Something under a sheet; nobody knows what.
    const tall = 6 + Math.floor(r(p, 2) * 8)
    R(g, 0, 8, w, h - 8, '#dcd8cc')
    R(g, tall, 0, 13, h, '#dcd8cc')
    R(g, tall, 0, 13, 2, '#f4f2ea')
    R(g, 0, 8, tall, 1.5, '#f4f2ea')
    for (const x of [3, 9, 15, 21, 25])
      line(g, x, 11, x - 1, h - 1, 0.5, '#b4afa0')
    for (let x = 0; x < w; x += 4) g.clearRect(x, h - 1, 2, 1)
  },
  telescope(g, w, h) {
    line(g, 7, 13, 1, h - 1, 1, WOOD[0][1])
    line(g, 7, 13, 13, h - 1, 1, WOOD[0][1])
    line(g, 7, 13, 7, h - 2, 1, WOOD[0][0])
    line(g, 2, 14, w - 5, 2, 3, '#35557f')
    line(g, w - 6, 3, w - 4, 1, 3, '#cda652')
    R(g, 0, 14, 3, 2, BLACK[1])
  },
  railway_table(g, w, h, p) {
    legs(g, 26, w, h - 26, WOOD[0][0])
    R(g, 0, 2, w, 24, '#5da544')
    pixels(g, 1, 3, w - 2, 22, (x, y) =>
      hash(x, y, p.seed) < 0.1 ? '#7cc24c' : null,
    )
    R(g, 0, 26, w, 2, WOOD[0][0])
    R(g, 0, 25, w, 1, WOOD[0][2])
    // An oval of rails around a small village
    for (let a = 0; a < 150; a++) {
      const t = (a / 75) * Math.PI
      R(
        g,
        w / 2 + Math.cos(t) * 27,
        14 + Math.sin(t) * 9,
        a % 2 ? 2 : 1,
        1,
        a % 2 ? '#6b4a34' : STEEL[2],
      )
    }
    for (const [x, k] of [
      [20, '#c25a3c'],
      [29, '#4c5362'],
      [38, '#ab4630'],
    ] as const) {
      R(g, x, 11, 6, 5, '#f4ead2')
      R(g, x - 0.5, 8, 7, 3.5, k)
      R(g, x + 1, 12.5, 1.5, 1.5, '#5b93b5')
      R(g, x + 3.5, 13, 1.5, 3, WOOD[1][0])
    }
    disc(g, 49, 12, 2, 2.5, '#2f6a3a')
    disc(g, 14, 15, 2, 2.5, '#3f8a45')
    // The train
    const c = pick(['#b04a46', '#35557f', '#2f6a50'], p.seed, 5)
    for (const x of [24, 31, 38]) {
      R(g, x, 20, 6, 3, x === 38 ? BLACK[0] : c)
      R(g, x + 1, 20.5, 1, 1, '#ffe695')
      R(g, x + 3.5, 20.5, 1, 1, '#ffe695')
    }
    R(g, 42, 18, 1, 2, BLACK[0])
    // A mountain with a tunnel
    for (let y = 0; y < 8; y++) R(g, 4 - y * 0.3, y, 4 + y * 1.1, 1, STONE[1])
    R(g, 5, 0, 2, 1.5, '#fff')
    disc(g, 7, 7, 1.5, 1.5, BLACK[0])
  },
  boiler(g, w, h) {
    R(g, 4, 0, 3, 8, STEEL[1])
    R(g, 16, 0, 2, 8, '#b5623e')
    R(g, 0, 6, w, h - 6, '#c9d2d8')
    R(g, 0, 6, w, 2, '#eef2f4')
    R(g, w - 2, 8, 2, h - 8, '#9aa6b0')
    R(g, 3, 11, w - 7, 6, BLACK[2])
    R(g, 4, 12, 7, 3, '#7cc24c')
    R(g, 14, 12, 1.5, 1.5, '#d2452f')
    R(g, 17, 12, 1.5, 1.5, '#ffd24a')
    disc(g, 8, 23, 3, 3, '#fff')
    line(g, 8, 23, 9.5, 21.5, 0.5, '#d2452f')
    R(g, 13, 22, 7, 8, '#9aa6b0')
    R(g, 14, 23, 5, 6, '#5a3424')
    R(g, 15, 25, 3, 3, '#f08a3c')
    R(g, 0, h - 2, w, 2, STEEL[0])
  },
  jars(g, w, h, p) {
    const c = WOOD[2]
    R(g, 0, 0, w, h, c[0])
    R(g, 1.5, 1, w - 3, h - 2, '#4a3a34')
    for (const [s, y] of [11, 20, 29, 37].entries()) {
      R(g, 0, y, w, 1.5, c[2])
      for (let i = 0; i < 5; i++) {
        const k = hash(p.seed, i + s * 5, 12),
          x = 2.5 + i * 4.8
        if (k < 0.12) continue
        if (k > 0.85) {
          // A bottle of juice
          R(g, x + 0.5, y - 6, 2.5, 6, '#7a2f2a')
          R(g, x + 1, y - 7.5, 1.5, 2, '#7a2f2a')
          continue
        }
        R(
          g,
          x,
          y - 5,
          4,
          5,
          ['#d2452f', '#e9a13c', '#7a3f6a', '#8fae4a', '#f2d98a'][
            Math.floor(k * 40) % 5
          ],
        )
        R(g, x, y - 6, 4, 1, k < 0.5 ? '#e4e6e6' : '#b04a46')
        R(g, x + 1, y - 3.5, 2, 2, '#fff8e6')
      }
    }
  },
  wine(g, w, h) {
    R(g, 0, 0, w, h, WOOD[1][1])
    for (let y = 1, n = 0; y < h - 5; y += 6.2, n++)
      for (let x = 1.5; x < w - 4; x += 5.6) {
        R(g, x, y, 5, 5.5, WOOD[1][0])
        const k = hash(x * 2, n, 13)
        if (k < 0.2) continue
        disc(g, x + 2, y + 2.5, 1.5, 1.5, k < 0.6 ? '#2f4a34' : '#4a2530')
        R(g, x + 2, y + 2.5, 1, 1, k < 0.8 ? '#b04a46' : '#cda652')
      }
  },
  potatoes(g, w, h) {
    for (let i = 0; i < 16; i++)
      disc(
        g,
        2 + hash(i, 1) * (w - 5),
        2 + hash(i, 2) * 5,
        1.5,
        1,
        i % 3 ? '#b98f58' : '#d2ab74',
      )
    crate(g, 0, 7, w, h - 7)
  },
  crates(g, w, _h, p) {
    const c = pick(['#b04a46', '#3f6b4b', '#35557f', '#cda652'], p.seed, 4)
    for (const y of [0, 12]) {
      for (let x = 2; x < w - 2; x += 3.5) {
        R(g, x, y, 2, 4, '#6b4a2a')
        R(g, x, y, 2, 1, STEEL[2])
      }
      R(g, 0, y + 3, w, 9.5, c)
      R(g, 0, y + 3, w, 1, 'rgba(255,255,255,.35)')
      R(g, w / 2 - 3, y + 5, 6, 1.5, BLACK[1])
      R(g, 3, y + 8, w - 6, 2.5, '#fff8e6')
      R(g, 0, y + 11.5, w, 1, 'rgba(0,0,0,.3)')
    }
  },
  freezer(g, w, h) {
    box(g, w, h, 9, WHITE)
    R(g, 0, 8, w, 1.5, STEEL[1])
    R(g, w / 2 - 3, 7.5, 6, 1.5, STEEL[0])
    R(g, w - 5, h - 5, 1.5, 1.5, '#7cc24c')
    line(g, 4, 13, 8, 17, 0.5, '#8fb9cf')
    line(g, 8, 13, 4, 17, 0.5, '#8fb9cf')
    R(g, 3.5, 15, 5, 0.5, '#8fb9cf')
    onTop(g, 4, 6, 6)
  },
  firewood(g, w, h) {
    for (let y = h - 5, n = 0; y > 0; y -= 4.5, n++)
      for (let x = (n % 2) * 2; x < w - 4; x += 5) {
        disc(g, x + 2, y + 2, 2, 2, '#6b4a2a')
        disc(
          g,
          x + 2,
          y + 2,
          1.5,
          1.5,
          hash(x, n) < 0.5 ? '#d8b07a' : '#c99a60',
        )
        R(g, x + 2, y + 2, 1, 0.5, '#a8753c')
      }
    R(g, 0, h - 1, w, 1, WOOD[1][0])
  },
  workbench(g, w, h, p) {
    const c = WOOD[0]
    legs(g, 17, w, h - 17, c[0])
    R(g, 3, 23, w - 6, 2, c[0])
    carton(g, 6, 18, 9, 6)
    R(g, 22, 18, 7, 5, '#b04a46')
    R(g, 0, 6, w, 10, c[2])
    R(g, 0, 15, w, 3, c[0])
    for (let i = 0; i < 6; i++)
      R(g, 2 + hash(i, 4) * 28, 7 + i * 1.4, 6, 0.5, c[1])
    // A vice, a hammer and what is being made
    R(g, 2, 3, 5, 6, '#35557f')
    R(g, 1, 5, 7, 1.5, STEEL[1])
    line(g, 11, 12, 16, 9, 1, WOOD[1][1])
    R(g, 15, 7, 3, 3, STEEL[0])
    if (r(p, 5) < 0.5) {
      // A nesting box
      R(g, 23, 2, 8, 9, WOOD[2][1])
      R(g, 22, 1, 10, 2, '#8f3626')
      disc(g, 26.5, 6, 1, 1, BLACK[0])
    } else {
      R(g, 21, 8, 13, 2, WOOD[2][2])
      R(g, 26, 5, 6, 3, '#e0ab42')
      R(g, 31, 6, 3, 1, STEEL[2])
    }
  },
  tool_chest(g, w, h, p) {
    const c = pick([FABRIC[0], FABRIC[1], STEEL], p.seed, 2)
    box(g, w, h - 2, 7, c)
    for (const y of [8, 12, 16]) {
      R(g, 1, y, w - 2, 3, c[0])
      R(g, 1.5, y + 0.5, w - 3, 2, c[2])
      R(g, w / 2 - 3, y + 1, 6, 0.5, STEEL[2])
    }
    R(g, 3, 1, 7, 2, STEEL[2])
    R(g, 11, 3, 4, 2, '#ffd24a')
    disc(g, 3, h - 2, 1, 1, BLACK[0])
    disc(g, w - 4, h - 2, 1, 1, BLACK[0])
  },
  old_bicycle(g, w, _h, p) {
    const c = pick(['#3f7a4e', '#b04a46', '#466c9c', '#5a3424'], p.seed, 2)
    thinWheel(g, 7, 15, 6)
    thinWheel(g, w - 8, 15, 6)
    line(g, 7, 15, 13, 7, 1, c)
    line(g, 13, 7, 23, 7, 1, c)
    line(g, 16, 16, 23, 7, 1, c)
    line(g, 12, 5, 16, 16, 1, c)
    line(g, 7, 15, 16, 16, 1, c)
    line(g, w - 8, 15, 23, 4, 1, c)
    R(g, 10, 4, 5, 1.5, BLACK[0])
    R(g, 21, 2, 5, 1, STEEL[2])
    disc(g, 16, 16, 1.5, 1.5, STEEL[0])
    R(g, 2, 7, 7, 1, STEEL[1])
  },
  bar(g, w, h) {
    const c = WOOD[1]
    R(g, 0, 8, w, h - 8, c[1])
    R(g, 0, 6, w, 7, c[2])
    R(g, 0, 12.5, w, 1, c[0])
    for (let x = 1; x < w - 2; x += 7) {
      R(g, x, 15, 6, h - 18, c[0])
      R(g, x + 0.5, 15.5, 5, h - 19, c[1])
    }
    R(g, 0, h - 2, w, 2, '#cda652')
    // A tap, glasses and bottles
    R(g, 20, 0, 2, 8, '#cda652')
    R(g, 17, 1, 8, 2, '#e8cf86')
    for (const x of [4, 9, 30]) {
      R(g, x, 4, 3, 5, '#f0b03a')
      R(g, x, 3, 3, 1.5, '#fff')
    }
    R(g, 36, 1, 2, 7, '#3f6b4b')
    R(g, 39, 2, 2, 6, '#7a2f2a')
  },
  jukebox(g, w, h) {
    disc(g, w / 2 - 0.5, 9, 8, 8, '#e98b4a')
    R(g, 0.5, 9, w - 1, h - 9, '#b04a46')
    R(g, 0.5, 9, 2, h - 12, '#ffd24a')
    R(g, w - 2.5, 9, 2, h - 12, '#7cc24c')
    disc(g, w / 2 - 0.5, 9, 6, 5.5, '#26305c')
    disc(g, w / 2 - 0.5, 9, 3, 2.5, BLACK[0])
    R(g, w / 2 - 1, 8.5, 2, 1, '#ffd24a')
    R(g, 4, 17, w - 8, 3, '#fff8e6')
    for (let x = 5; x < w - 5; x += 2) R(g, x, 18, 1, 1, '#d2452f')
    R(g, 4, 22, w - 8, 9, '#8a5631')
    for (let x = 5; x < w - 5; x += 2) R(g, x, 22, 0.5, 9, '#e0ab42')
    R(g, 0, h - 3, w, 3, BLACK[1])
  },
  table_tennis(g, w, h) {
    legs(g, 23, w, h - 23, STEEL[0])
    R(g, 0, 2, w, 21, '#2f6a80')
    R(g, 0, 2, w, 1, '#fff')
    R(g, 0, 21, w, 1, '#fff')
    R(g, 0, 2, 1, 20, '#fff')
    R(g, w - 1, 2, 1, 20, '#fff')
    R(g, 0, 11.5, w, 0.5, '#fff')
    R(g, 0, 22, w, 2, '#1f4a5a')
    R(g, w / 2 - 0.5, 0, 1, 23, '#dfe8ea')
    for (let y = 0; y < 22; y += 2) R(g, w / 2 - 0.5, y, 1, 0.5, STEEL[0])
    disc(g, 12, 15, 2.5, 2.5, '#d2452f')
    R(g, 14, 17, 2, 2, WOOD[0][1])
    disc(g, 46, 7, 2.5, 2.5, BLACK[1])
    R(g, 43, 9, 2, 2, WOOD[0][1])
    R(g, 24, 9, 1, 1, '#fff')
  },
  table_football(g, w, h) {
    legs(g, 13, w, h - 13, WOOD[1][0])
    R(g, 0, 1, w, 14, WOOD[1][1])
    R(g, 2, 2, w - 4, 10, '#4f9448')
    R(g, w / 2 - 0.5, 2, 0.5, 10, '#fff')
    for (let i = 0; i < 6; i++) {
      const x = 4.5 + i * 4.5
      R(g, x, 0, 0.5, 15, STEEL[2])
      for (const y of [3, 6.5, 10])
        R(g, x - 0.5, y, 1.5, 2, i % 2 ? '#d2452f' : '#35557f')
      R(g, x - 0.5, 15, 1.5, 2, BLACK[0])
    }
    R(g, 15, 7, 1, 1, '#fff')
  },
  stool(g, w, h, p) {
    legs(g, 5, w, h - 5, WOOD[1][1])
    R(g, 0, 1, w, 4, cloth(p, 3)[1])
    R(g, 1, 0, w - 2, 3, cloth(p, 3)[2])
    R(g, 1, h - 4, w - 2, 1, WOOD[1][0])
  },
  dining_table(g, w, h, p) {
    const c = wood(p),
      f = cloth(p, 2)
    legs(g, 16, w, h - 16, c[0])
    R(g, 0, 1, w, 15, c[2])
    R(g, 0, 16, w, 2, c[0])
    for (let i = 0; i < 12; i++)
      R(g, hash(i, 3) * (w - 12), 2 + i * 1.1, 11, 0.5, c[1])
    if (r(p, 4) < 0.5) {
      R(g, 4, 1, w - 8, 17, '#f4f2ea')
      for (let x = 5; x < w - 5; x += 4) R(g, x, 1, 1.5, 17, f[2])
    } else R(g, 0, 6.5, w, 4, f[1])
    for (const x of [9, 22, 35, 47])
      for (const y of [3.5, 13]) {
        disc(g, x - 0.5, y, 2.5, 1.5, '#fff')
        disc(g, x - 0.5, y, 1.5, 0.5, '#d5d6d2')
      }
    const n = Math.floor(r(p, 6) * 3)
    onTop(g, w / 2 - 4, 11, [0, 4, 7][n])
  },
  beanbag(g, w, h, p) {
    const f = pick([...FABRIC, ...PAINTED], p.seed + p.x, 4)
    disc(g, w / 2 - 0.5, 10, 8, 5.5, f[1])
    disc(g, w / 2 - 1.5, 7, 6, 5, f[1])
    disc(g, w / 2 - 2, 7, 4, 3, f[2])
    R(g, 3, h - 2, w - 6, 1, f[0])
    line(g, w / 2 + 3, 4, w - 3, 11, 0.5, f[0])
  },
  fire_engine(g, w) {
    const red = ['#8f1f1a', '#c8281f', '#e8564a']
    R(g, 8, 8, w - 24, 32, red[1])
    R(g, 8, 8, w - 24, 2, red[2])
    R(g, w - 18, 13, 17, 27, red[1])
    R(g, w - 18, 13, 17, 1.5, red[2])
    R(g, w - 13, 16, 11, 10, '#5b93b5')
    line(g, w - 11, 24, w - 6, 18, 1, '#c6e8f2')
    R(g, 2, 27, w - 3, 3, '#fff')
    R(g, 2, 30, w - 3, 1, '#ffd24a')
    R(g, 2, 12, 7, 28, red[1])
    for (const x of [13, 27, 41]) {
      R(g, x, 13, 12, 13, STEEL[2])
      for (let y = 14; y < 25; y += 2) R(g, x + 0.5, y, 11, 1, STEEL[1])
      R(g, x + 4, 23.5, 4, 1, BLACK[0])
    }
    // The ladder on the roof and the blue lights
    R(g, 4, 3, 54, 1, STEEL[2])
    R(g, 4, 6.5, 54, 1, STEEL[2])
    for (let x = 6; x < 57; x += 4) R(g, x, 3, 1, 4, STEEL[1])
    R(g, w - 15, 9, 6, 4, '#3f7ae0')
    R(g, w - 15, 9, 6, 1, '#9cc6ff')
    R(g, 14, 31.5, 26, 0.5, red[0])
    for (const x of [18, 24, 30]) R(g, x, 33, 4, 1, red[2])
    R(g, 0, 38, w, 5, BLACK[1])
    for (const x of [17, w - 17]) {
      disc(g, x, 42, 8, 7.5, BLACK[0])
      disc(g, x, 42, 4, 3.5, STEEL[2])
      disc(g, x, 42, 1.5, 1.5, STEEL[0])
    }
    R(g, w - 3, 33, 3, 3, '#ffe695')
    R(g, 1, 33, 2, 3, '#ffb040')
  },
  lockers(g, _w, h, p) {
    for (let i = 0; i < 4; i++) {
      const x = i * 11
      R(g, x, 0, 10.5, h, STEEL[1])
      R(g, x + 1, 2, 8.5, h - 4, BLACK[2])
      R(g, x + 1, 9, 8.5, 1, STEEL[2])
      // A helmet above the jacket and the boots
      disc(g, x + 4.5, 6, 3, 2.5, i % 3 ? '#e8e06a' : '#d2452f')
      R(g, x + 1.5, 7.5, 7, 1, BLACK[0])
      if (hash(p.seed, i, 15) < 0.2) continue
      R(g, x + 2, 12, 6.5, 14, '#26305c')
      R(g, x + 2, 18, 6.5, 1.5, '#ffe04a')
      R(g, x + 2, 23, 6.5, 1, '#e4e6e6')
      R(g, x + 2, h - 7, 2.5, 5, BLACK[0])
      R(g, x + 5.5, h - 7, 2.5, 5, BLACK[0])
    }
  },
  hook_bench(g, w, h, p) {
    const home = p.x % 2
    R(g, 0, 2, w, 3, WOOD[0][2])
    R(g, 0, 4.5, w, 0.5, WOOD[0][0])
    for (const x of [1, w - 2.5]) R(g, x, 0, 1.5, h, STEEL[1])
    for (let i = 0; i < 5; i++) {
      const x = 3 + i * 7.5,
        k = hash(p.seed + p.x, i, 73)
      R(g, x + 3, 4, 1, 2, STEEL[2])
      if (k < 0.3) continue
      if (k < 0.8) {
        const c = home ? '#2f6b4a' : '#3f6fa8'
        R(g, x, 6, 7, 3, c)
        R(g, x + 1, 6, 5, 11, c)
        R(g, x + 3, 10, 1, 4, '#fff')
      } else {
        R(g, x + 1, 7, 5, 9, '#d9483a')
        R(g, x + 2, 5, 3, 2, '#a83426')
      }
    }
    R(g, 0, h - 11, w, 5, WOOD[0][2])
    R(g, 0, h - 8.5, w, 0.5, WOOD[0][0])
    R(g, 0, h - 6, w, 1, WOOD[0][0])
  },
  trophies(g, w, h) {
    R(g, 0, 0, w, h, WOOD[0][1])
    R(g, 0, 0, w, 1.5, WOOD[0][2])
    R(g, 2, 3, w - 4, h - 12, '#3a2c2a')
    for (const [row, y] of [13, 26].entries()) {
      R(g, 2, y, w - 4, 1, WOOD[0][2])
      for (let i = 0; i < 3; i++) {
        const x = 4 + i * 7.5,
          c = (i + row) % 3 ? '#e0ab42' : STEEL[2]
        R(g, x, y - 8, 5, 4, c)
        R(g, x - 0.5, y - 7.5, 6, 1, c)
        R(g, x + 2, y - 4, 1, 2, c)
        R(g, x + 1, y - 2, 3, 2, BLACK[2])
        R(g, x + 0.5, y - 8, 1, 3, '#fff3c0')
      }
    }
    line(g, 5, 24, 12, 5, 0.5, 'rgba(255,255,255,.45)')
    R(g, w / 2 - 0.25, 3, 0.5, h - 12, WOOD[0][2])
    R(g, 2, h - 7, w - 4, 5, WOOD[0][0])
  },
  shower_row(g, w, h) {
    R(g, 0, 0, w, h - 3, '#dfe8ea')
    for (let y = 0; y < h - 14; y += 5) R(g, 0, y, w, 0.5, '#b8c6cb')
    for (let x = 0; x < w; x += 5) R(g, x, 0, 0.5, h - 14, '#b8c6cb')
    R(g, 0, h - 14, w, 14, '#b9c7cc')
    for (let x = 0; x < 3; x++) {
      const at = 5 + x * 15
      R(g, at, 4, 1, 17, STEEL[1])
      R(g, at, 4, 5, 1, STEEL[1])
      R(g, at + 3, 5, 4, 1.5, STEEL[2])
      for (const d of [3, 4.5, 6])
        line(g, at + d, 8, at + d, h - 9, 0.5, '#8fd0e6')
      disc(g, at + 4, h - 7, 1.5, 1, STEEL[0])
    }
  },
  hoses(g, w, h) {
    R(g, 0, 0, 1.5, h, '#b04a46')
    R(g, w - 1.5, 0, 1.5, h, '#b04a46')
    for (const y of [0, 11, 22]) {
      R(g, 0, y + 10, w, 1.5, '#b04a46')
      for (const x of [6, 17]) {
        disc(g, x + 1, y + 5, 4, 4, '#d8c49a')
        disc(g, x + 1, y + 5, 2.5, 2.5, '#a88f64')
        disc(g, x + 1, y + 5, 1, 1, STEEL[2])
      }
    }
  },
  lectern(g, w, h) {
    R(g, 3, 8, w - 6, h - 10, WOOD[0][1])
    R(g, 1, h - 2, w - 2, 2, WOOD[0][0])
    R(g, 0, 3, w, 6, WOOD[0][2])
    R(g, 1, 2, w - 2, 5, '#fff8e6')
    R(g, w / 2 - 0.25, 2, 0.5, 5, STEEL[1])
    R(g, w / 2 - 1, 11, 2, 7, '#e8cf86')
    R(g, w / 2 - 2.5, 13, 5, 2, '#e8cf86')
  },
  urns(g, w, h) {
    R(g, 0, 12, w, h - 12, '#f4f2ea')
    R(g, 0, 10, w, 7, '#ffffff')
    for (let x = 2; x < w; x += 4) R(g, x, 18, 0.5, h - 19, '#cfd0cf')
    for (const x of [2, 10]) {
      R(g, x, 2, 6, 10, STEEL[2])
      R(g, x, 2, 1, 10, '#fff')
      R(g, x + 1, 0, 4, 2, BLACK[1])
      R(g, x + 2, 10, 2, 2, BLACK[1])
    }
    for (let i = 0; i < 6; i++)
      R(g, 19 + (i % 3) * 4, 9 + ((i / 3) | 0) * 3, 2.5, 2, '#8fb9cf')
    disc(g, 31, 11, 2, 1, '#c98f4a')
  },
  straw(g, _w, h, p) {
    bale(g, 0, h - 13, 17, 13, p.seed)
    bale(g, 17, h - 13, 17, 13, p.seed + 1)
    bale(g, 8, 0, 18, 13, p.seed + 2)
  },
  round_bale(g, w, h, p) {
    disc(g, w / 2 - 0.5, h / 2 - 0.5, 11, 11, STRAW[0])
    disc(g, w / 2 - 0.5, h / 2 - 0.5, 10, 10, STRAW[1])
    for (const s of [8, 6, 4, 2])
      for (let a = 0; a < 40; a++)
        R(
          g,
          w / 2 + Math.cos(a / 6.4) * s,
          h / 2 + Math.sin(a / 6.4) * s,
          1,
          0.5,
          hash(a, s, p.seed) < 0.5 ? STRAW[0] : STRAW[2],
        )
  },
  old_tractor(g, _w, _h, p) {
    const c = pick(
      [
        ['#8f1f1a', '#b8392c', '#d9624f'],
        ['#2f5a34', '#3f7a45', '#62a060'],
        ['#2a4a74', '#3f6a9c', '#6a98c8'],
      ],
      p.seed,
      2,
    )
    R(g, 20, 13, 25, 11, c[1])
    R(g, 20, 13, 25, 2, c[2])
    R(g, 43, 14, 3, 9, c[0])
    for (let y = 15; y < 22; y += 2) R(g, 44, y, 2, 1, STEEL[2])
    R(g, 34, 2, 2, 11, BLACK[1])
    R(g, 22, 24, 22, 3, BLACK[2])
    R(g, 3, 11, 19, 4, c[2])
    R(g, 7, 7, 8, 3, BLACK[1])
    R(g, 6, 3, 2, 6, BLACK[1])
    line(g, 18, 12, 20, 6, 1, STEEL[1])
    R(g, 17, 5, 6, 1.5, BLACK[1])
    wheel(g, 11, 24, 11)
    wheel(g, 39, 28, 7)
    R(g, 24, 17, 9, 1.5, '#f4ead2')
  },
  sacks(g, _w, h, p) {
    const c = pick(
      [
        ['#a88a5c', '#cbb083', '#e2cca4'],
        ['#9a9488', '#c6c0b2', '#e6e0d2'],
      ],
      p.seed,
      2,
    )
    for (const [x, y] of [
      [0, 8],
      [13, 8],
      [7, 0],
    ]) {
      R(g, x + 1, y, 11, h - 8, c[1])
      R(g, x, y + 2, 13, h - 11, c[1])
      R(g, x + 1, y, 11, 2, c[2])
      R(g, x, y + h - 9.5, 13, 1, c[0])
      R(g, x + 4, y + 4, 5, 4, x === 7 ? '#3f7a4e' : '#b04a46')
    }
  },
  hand_cart(g, w) {
    const c = WOOD[0]
    line(g, 27, 12, w - 1, 6, 1.5, c[1])
    R(g, 0, 6, 29, 9, c[1])
    for (const y of [6, 9, 12]) R(g, 0, y, 29, 0.5, c[0])
    R(g, 0, 4, 29, 3, c[2])
    for (const x of [2, 14, 26]) R(g, x, 2, 1.5, 13, c[0])
    straw(g, 2, 1, 25, 4, 4)
    thinWheel(g, 9, 15, 6)
    thinWheel(g, 22, 15, 6)
  },
  milk_cans(g, _w, h) {
    for (const x of [0, 7, 13.5]) {
      R(g, x, 5, 6.5, h - 5, STEEL[1])
      R(g, x, 5, 1.5, h - 5, STEEL[2])
      R(g, x + 1, 2, 4.5, 3, STEEL[1])
      R(g, x + 0.5, 0, 5.5, 2, STEEL[2])
      R(g, x, 10, 6.5, 0.5, STEEL[0])
    }
  },
  hay_heap(g, w, h, p) {
    pixels(g, 0, 0, w, h, (X, Y) => {
      const x = X / 2,
        y = Y / 2,
        edge =
          h -
          2 -
          Math.sqrt(Math.max(0, 1 - ((x - w / 2) / (w / 2)) ** 2)) * (h - 4)
      if (y < edge + hash(X, 1, p.seed) * 3) return null
      const k = hash((X / 2) | 0, Y, p.seed)
      return k < 0.25 ? '#8f9a3c' : k < 0.7 ? '#b5b04e' : '#d6cc74'
    })
    // A fork is stuck in it.
    line(g, w * 0.7, 0, w * 0.62, 14, 1, WOOD[0][0])
  },
  apples(g, w, h) {
    for (let i = 0; i < 18; i++)
      disc(
        g,
        2 + hash(i, 5) * (w - 5),
        2 + hash(i, 6) * 5,
        1.5,
        1.5,
        ['#d2452f', '#e9a13c', '#8fae4a'][i % 3],
      )
    crate(g, 0, 8, w, h - 8)
  },
  manger(g, w, h) {
    const c = WOOD[1]
    for (let x = 2; x < w; x += 4) line(g, x, 0, x - 1, 10, 0.5, c[2])
    straw(g, 1, 4, w - 2, 6, 7)
    R(g, 0, 0, w, 1, c[2])
    R(g, 0, 10, w, 8, c[1])
    R(g, 0, 10, w, 1.5, c[2])
    R(g, 0, 14, w, 0.5, c[0])
    legs(g, 18, w, h - 18, c[0])
  },
  harness(g, w, h) {
    const c = WOOD[1]
    R(g, 0, 2, w, 3, c[1])
    R(g, 0, 2, w, 1, c[2])
    for (const x of [2, 9, 16]) R(g, x + 1, 4, 1, 2, STEEL[2])
    // A saddle, a bridle and a collar
    R(g, 0, 7, 8, 7, '#6b3d2a')
    R(g, 0, 7, 8, 1.5, '#a5632f')
    R(g, 3, 14, 1, 8, BLACK[1])
    R(g, 2, 21, 3, 3, STEEL[2])
    line(g, 11, 6, 9, 20, 0.5, '#8a4a2c')
    line(g, 11, 6, 13, 20, 0.5, '#8a4a2c')
    R(g, 9, 14, 4, 1, '#8a4a2c')
    for (let a = 0; a < 30; a++)
      R(
        g,
        18 + Math.cos(a / 4.8) * 3,
        13 + Math.sin(a / 4.8) * 6,
        1.5,
        1.5,
        '#5a3424',
      )
    R(g, 0, h - 9, w, 9, c[1])
    for (let x = 0; x < w; x += 5) R(g, x, h - 9, 0.5, 9, c[0])
  },
}
