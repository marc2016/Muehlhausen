import type { Guest } from '../pub/guests'
import { type GoodName, goodsOn, PIXELS, type Shelf } from '../play/goods'
import { picture } from '../play/things'
import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mix,
  mk,
  noise,
  outline,
  person,
  pixels,
  put,
  R,
  win,
} from './art'
import { EDGE } from './furniture'
import { DOOR, WALL } from './interior'

/** The village shop: its front, what stands before it, and the room inside. */

const WOOD = ['#8a5a34', '#a87442', '#c08a52'],
  DARK = ['#5f3c28', '#7a4e33', '#936243'],
  WHITE = ['#b9bcc0', '#e4e6e6', '#f7f7f2']
const SHADOW = 'rgba(30,18,30,.22)'
export const LINE = '#2f2220'

const small = new Map<GoodName, Canvas>()
/** A good on a shelf at half its size; y is the board it stands on. */
function mini(g: Ctx, name: GoodName, x: number, y: number) {
  let c = small.get(name)
  if (!c) small.set(name, (c = picture({ name, pixels: PIXELS[name] })))
  g.drawImage(c, x, y - c.h / 2, c.w / 2, c.h / 2)
}
/** Goods side by side, with a gap here and there. */
export function row(
  g: Ctx,
  names: GoodName[],
  x: number,
  y: number,
  w: number,
  step = 6.5,
) {
  const n = Math.floor(w / step),
    each = Math.ceil(n / names.length)
  for (let i = 0; i < n; i++)
    if (hash(i, y, names.length) > 0.06)
      mini(g, names[Math.floor(i / each)], x + i * step, y)
}
function tags(g: Ctx, y: number, w: number) {
  for (let x = 4; x < w - 4; x += 11) {
    R(g, x, y, 5, 1.5, '#fff8ea')
    R(g, x + 1, y + 0.5, 3, 0.5, '#d9483a')
  }
}
const FONT: Record<string, string> = {
  W: '101101111111101',
  A: '010101111101101',
  B: '110101110101110',
  C: '111100100100111',
  D: '110101101101110',
  E: '111100110100111',
  É: '111100110100111',
  F: '111100110100100',
  G: '111100101101111',
  H: '101101111101101',
  I: '111010010010111',
  L: '100100100100111',
  M: '101111111101101',
  N: '110101101101101',
  O: '111101101101111',
  Ä: '101010101111101',
  Ö: '101000111101111',
  P: '110101110100100',
  R: '110101110101101',
  S: '111100111001111',
  T: '111010010010010',
  K: '101101110101101',
  U: '101101101101111',
  Ü: '101000101101111',
  V: '101101101101010',
  Z: '111001010100111',
  X: '101101010101101',
  ' ': '000000000000000',
  '.': '00001',
  0: '111101101101111',
  1: '010110010010111',
  2: '110001010100111',
  3: '110001010001110',
  4: '101101111001001',
  5: '111100110001110',
  6: '011100111101111',
  7: '111001010010010',
  8: '111101111101111',
  9: '111101111001110',
}
const WIDE: Record<string, string> = {
  W: '1000110001101011010101010',
  M: '1000111011101011000110001',
  K: '10011010110010101001',
  N: '10011101101110011001',
}
export function text(
  g: Ctx,
  s: string,
  x: number,
  y: number,
  c: string,
  k = 1,
) {
  for (const l of s) {
    const f = WIDE[l] ?? FONT[l],
      n = f.length / 5
    ;[...f].forEach((b, i) => {
      if (b === '1') R(g, x + (i % n) * k, y + ((i / n) | 0) * k, k, k, c)
    })
    // The accent needs the room above the letter.
    if (l === 'É') R(g, x + 1.5 * k, y - 2 * k, k, k, c)
    x += (n + 1) * k
  }
}
export const wide = (s: string, k = 1) =>
  [...s].reduce((a, l) => a + (WIDE[l] ?? FONT[l]).length / 5 + 1, -1) * k
export function shelf(
  w: number,
  boards: GoodName[][],
  c = WOOD,
  top?: string,
): Canvas {
  const h = 43,
    [o, g] = mk(w, h)
  R(g, 0, 0, w, h, c[1])
  R(g, 0, 0, w, 3, c[2])
  R(g, 0, 3, w, 0.5, c[0])
  R(g, 2, 4, w - 4, h - 7, mix(c[0], '#2a1c1c', 0.35))
  boards.forEach((b, i) => {
    const y = 15 + i * 12
    row(g, b, 3, y, w - 6)
    R(g, 2, y, w - 4, 2.5, c[2])
    R(g, 2, y + 2, w - 4, 0.5, c[0])
    tags(g, y + 0.5, w)
  })
  R(g, 0, h - 2, w, 2, c[0])
  if (top) R(g, 0, 0, w, 2, top)
  return outline(o, LINE)
}

function bakery(w: number): Canvas {
  const h = 30,
    [o, g] = mk(w, h)
  R(g, 0, 0, w, 7, DARK[2])
  R(g, 0, 7, w, h - 7, DARK[1])
  R(g, 0, 7, w, 13, '#8f949c')
  R(g, 1, 8, w - 2, 11.5, '#f4e3bd')
  row(g, ['buns', 'bread', 'biscuits', 'buns'], 2, 13, w - 4, 6)
  R(g, 1, 13, w - 2, 0.5, '#c9d6dc')
  row(g, ['bread', 'buns', 'bread'], 2, 19, w - 4, 6)
  for (let x = 6; x < w - 8; x += 17)
    line(g, x, 18, x + 6, 9, 0.5, 'rgba(255,255,255,.75)')
  R(g, 0, 20, w, 1, DARK[0])
  for (let x = 1; x < w; x += 6) R(g, x, 22, 4, h - 25, DARK[2])
  R(g, 0, h - 2, w, 2, DARK[0])
  return outline(o, LINE)
}

function till(w: number): Canvas {
  const h = 32,
    [o, g] = mk(w, h)
  R(g, 0, 9, w, 8, WOOD[2])
  R(g, 0, 17, w, h - 17, WOOD[1])
  R(g, 0, 17, w, 1, WOOD[0])
  for (let x = 1; x < w; x += 6) R(g, x, 20, 4, h - 23, WOOD[2])
  R(g, 0, h - 2, w, 2, WOOD[0])
  R(g, 3, 3, 11, 9, '#4a4d55')
  R(g, 4, 0, 9, 4, '#23252c')
  R(g, 5, 1, 7, 2, '#8fe0a0')
  R(g, 2, 9, 13, 4, '#6b6e78')
  for (let i = 0; i < 4; i++) R(g, 4 + i * 2.5, 7, 1.5, 1, '#e4e6e6')
  R(g, 19, 7, 6, 7, '#b9d8e6')
  R(g, 19, 6, 6, 1.5, '#d9483a')
  for (const [x, y, c] of [
    [20, 11, '#ffd24a'],
    [22, 12, '#d9483a'],
    [21, 9, '#5fae45'],
    [23, 10, '#f2a9c0'],
  ] as const)
    R(g, x, y, 1.5, 1.5, c)
  return outline(o, LINE)
}

function fridge(w: number): Canvas {
  const h = 46,
    [o, g] = mk(w, h),
    n = Math.round(w / 20),
    dw = w / n
  R(g, 0, 0, w, h, WHITE[1])
  R(g, 0, 0, w, 6, '#2f62a8')
  R(g, 0, 0, w, 1, '#5a9be0')
  for (let x = 5; x < w - 6; x += 9) {
    R(g, x, 2.5, 3, 0.5, '#fff')
    R(g, x + 1, 1.5, 0.5, 2.5, '#fff')
  }
  R(g, 2, 8, w - 4, h - 13, '#dff0f6')
  const b: GoodName[][] = [
    ['milk', 'milk', 'lemonade'],
    ['cheese', 'eggs'],
    ['sausages', 'lemonade', 'milk'],
  ]
  b.forEach((k, i) => {
    row(g, k, 3, 18 + i * 11, w - 6, 6)
    R(g, 2, 18 + i * 11, w - 4, 1, '#9fb3bc')
  })
  for (let i = 0; i < n; i++) {
    const x = i * dw
    R(g, x, 7, 1.5, h - 10, WHITE[0])
    R(g, x + dw - 1.5, 7, 1.5, h - 10, WHITE[0])
    R(g, x + dw - 3.5, 20, 1, 9, '#6b6e78')
    line(g, x + 5, 28, x + 11, 13, 0.5, 'rgba(255,255,255,.9)')
  }
  R(g, 0, h - 4, w, 4, WHITE[0])
  for (let x = 2; x < w - 2; x += 2) R(g, x, h - 3, 1, 1.5, '#6b6e78')
  return outline(o, LINE)
}

export function baskets(): Canvas {
  const [o, g] = mk(13, 16)
  for (let i = 3; i >= 0; i--) {
    R(g, 0, 3 + i * 3, 13, 4, i % 2 ? '#b8372a' : '#d9483a')
    for (let x = 1; x < 12; x += 2) R(g, x, 4.5 + i * 3, 1, 1, '#7a221c')
  }
  R(g, 2, 0, 9, 1, '#6b6e78')
  R(g, 2, 0, 1, 4, '#6b6e78')
  R(g, 10, 0, 1, 4, '#6b6e78')
  return outline(o, LINE)
}

/** A low rack with sacks in it and a kettle on top, for those who brew. */
function brewing(w: number): Canvas {
  const [o, g] = mk(w, 30),
    kettle = picture({ name: 'kettle', pixels: PIXELS.kettle })
  R(g, 0, 11, w, 19, DARK[1])
  R(g, 0, 11, w, 2, DARK[2])
  R(g, 2, 14, w - 4, 13, mix(DARK[0], '#2a1c1c', 0.35))
  R(g, 0, 28, w, 2, DARK[0])
  row(g, ['darkMalt', 'hops', 'water'], 3, 27, w - 5, 6.5)
  g.drawImage(kettle, 2, 12 - kettle.h, kettle.w, kettle.h)
  for (const [i, name] of (['barley', 'wheat', 'hops'] as const).entries())
    mini(g, name, 15 + i * 5.5, 12)
  return outline(o, LINE)
}

function parcels(): Canvas {
  const [o, g] = mk(20, 26)
  const b = (x: number, y: number, w: number, h: number) => {
    R(g, x, y, w, h, '#c98f58')
    R(g, x, y, w, 2, '#dcb07c')
    R(g, x + w / 2 - 1, y, 2, h, '#fff8ea')
  }
  b(0, 14, 13, 12)
  b(12, 17, 8, 9)
  b(2, 5, 10, 9)
  return outline(o, LINE)
}

function table(): Canvas {
  const [o, g] = mk(18, 22)
  R(g, 8, 10, 2, 11, '#6b6e78')
  R(g, 5, 20, 8, 2, '#4a4d55')
  disc(g, 8.5, 6, 8, 4, WOOD[2])
  disc(g, 8.5, 5.5, 7, 3, WOOD[1])
  R(g, 4, 2, 4, 4, '#fff')
  R(g, 4.5, 2, 3, 1, '#5a3420')
  R(g, 8, 3, 1, 2, '#fff')
  mini(g, 'buns', 10, 7)
  return outline(o, LINE)
}

/** A table with what there is only now. */
function seasonal(goods: GoodName[]): Canvas {
  const w = 44,
    [o, g] = mk(w, 34),
    n = Math.ceil(6 / goods.length)
  R(g, 0, 15, w, 19, '#a83228')
  R(g, 0, 15, w, 8, '#c8443a')
  R(g, 0, 23, w, 1, '#7a221c')
  for (let x = 1; x < w; x += 6) R(g, x, 25, 1, 9, '#8c2a22')
  for (let x = 0; x < w; x += 4) disc(g, x + 2, 24, 1.5, 1, '#fff8ea')
  // Two rows, the one behind on a step.
  R(g, 3, 9, w - 6, 7, WOOD[1])
  R(g, 3, 9, w - 6, 1, WOOD[2])
  for (const [y, from] of [
    [9.5, 4],
    [20, 1.5],
  ])
    for (let i = 0; i < 6; i++)
      mini(
        g,
        goods[Math.min(goods.length - 1, Math.floor(i / n))],
        from + i * (y > 12 ? 7 : 6.2),
        y,
      )
  return outline(o, LINE)
}

export function sign(s: string, c: string, k = 1, ink = '#fff8ea'): Canvas {
  const [o, g] = mk(wide(s, k) + 6, 5 * k + 5)
  R(g, 0, 0, o.w, o.h, c)
  R(g, 0, 0, o.w, 1, 'rgba(255,255,255,.3)')
  text(g, s, 3, 2.5, ink, k)
  return outline(o, LINE)
}

function board(g: Ctx, x: number, y: number) {
  R(g, x, y, 19, 21, WOOD[0])
  R(g, x + 1, y + 1, 17, 19, '#2f3b34')
  for (let i = 0; i < 5; i++) {
    R(g, x + 3, y + 4 + i * 3, 6 + hash(i, 4) * 4, 0.5, '#e8efe8')
    R(g, x + 14, y + 4 + i * 3, 2.5, 0.5, '#ffd24a')
  }
}

export function clock(g: Ctx, x: number, y: number) {
  disc(g, x, y, 3, 3, '#4a4d55')
  disc(g, x, y, 2, 2, '#fff')
  R(g, x, y - 1.5, 0.5, 2, LINE)
  R(g, x, y, 1.5, 0.5, LINE)
}

/** Slanted crates with fruit and vegetables, without an outline. Returns their size. */
export function crates(g: Ctx, names: GoodName[], one = 15): [number, number] {
  names.forEach((name, i) => {
    const x = i * (one + 1)
    R(g, x, 0, one, 24, DARK[0])
    R(g, x + 1, 1, one - 2, 14, '#3a2420')
    for (let r = 0; r < 3; r++)
      for (let j = 0; j < 3; j++)
        mini(g, name, x + 0.5 + j * 4.7 + (r % 2), 6.5 + r * 4.2)
    R(g, x + one, 0, 1, 24, LINE)
    R(g, x, 14.5, one, 5, WOOD[2])
    R(g, x, 17, one, 0.5, WOOD[0])
    R(g, x, 19.5, one, 2.5, WOOD[1])
    R(g, x + one / 2 - 3, 15.5, 6, 3, '#2f3b34')
    R(g, x + one / 2 - 2, 16.5, 4, 0.5, '#fff')
  })
  return [names.length * (one + 1) - 1, 24]
}
/** The board on the pavement with the offers of the day. */
export function pavementBoard(g: Ctx): [number, number] {
  R(g, 0, 0, 12, 14, WOOD[0])
  R(g, 1, 1, 10, 11, '#2f3b34')
  for (let i = 0; i < 4; i++)
    R(g, 2.5, 3 + i * 2, 7 - (i % 2) * 2, 0.5, i ? '#fff' : '#ffd24a')
  R(g, 0, 14, 1.5, 3, WOOD[0])
  R(g, 10.5, 14, 1.5, 3, WOOD[0])
  return [12, 17]
}

/** The front of the shop on the wall of its house: x is the left edge, y the ground. */
export function shopFront(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  night: boolean,
) {
  const m = x + w / 2,
    name = sign('DORFLADEN', '#3f6b4b')
  R(g, x + 3, y - 34, w - 6, 13, '#f1e3bd')
  for (const a of [x + 4, m + 11]) {
    const b = w / 2 - 15
    R(g, a - 1, y - 21, b + 2, 17, '#fbfaf5')
    R(g, a, y - 20, b, 15, '#ffe2a0')
    R(g, a, y - 20, b, 3, '#fff3c8')
    row(
      g,
      a < m ? ['bread', 'buns'] : ['apples', 'marshmallows', 'milk'],
      a + 1,
      y - 6,
      b - 1,
      6.5,
    )
    row(
      g,
      a < m ? ['biscuits', 'bread'] : ['tent', 'cocoa', 'stove'],
      a + 1,
      y - 13,
      b - 1,
      6.5,
    )
    R(g, a, y - 13, b, 0.5, '#a87442')
    line(g, a + 3, y - 8, a + 9, y - 18, 0.5, 'rgba(255,255,255,.8)')
  }
  if (night)
    // The light in the windows, as in the homes.
    for (const [mode, colour] of [
      ['multiply', '#ffb63c'],
      ['lighter', '#b07a28'],
    ] as const) {
      g.globalCompositeOperation = mode
      for (const a of [x + 4, m + 11]) R(g, a, y - 20, w / 2 - 15, 15, colour)
    }
  g.globalCompositeOperation = 'source-over'
  R(g, m - 8, y - 23, 16, 23, '#fbfaf5')
  R(g, m - 6.5, y - 21, 13, 21, '#3f6b4b')
  R(g, m - 5, y - 19, 10, 13, '#ffe2a0')
  line(g, m - 3, y - 9, m + 2, y - 17, 0.5, '#fff')
  R(g, m + 4, y - 9, 1, 3, '#ffd24a')
  R(g, m - 3, y - 14, 6, 3, '#b8372a')
  R(g, m - 2, y - 13, 4, 1, '#fff')
  R(g, m - 9, y - 1, 18, 2, '#c4c0b6')
  for (let i = 0; i < w - 2; i += 5) {
    const c = (i / 5) % 2 ? '#fff8ea' : '#b8372a'
    R(g, x + 1 + i, y - 29, Math.min(5, w - 2 - i), 6, c)
    R(g, x + 1 + i + 0.5, y - 23, Math.min(4, w - 2 - i), 1.5, c)
  }
  R(g, x + 1, y - 29, w - 2, 1, 'rgba(255,255,255,.4)')
  R(g, x + 1, y - 21.5, w - 2, 1.5, 'rgba(40,20,20,.3)')
  put(g, name, m - name.w / 2, y - 42)
}

/**
 * The front of the bakery in Uelzen: a dark canopy with a yellow sign on it, tiles and brown
 * frames. The arguments are those of `shopFront`.
 */
export function bakeryFront(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  night: boolean,
) {
  const m = x + w / 2,
    name = sign('BÄCKEREI', '#f0b41e', 1, '#3a2620')
  R(g, x, y - 23, w, 23, '#d3c29c')
  for (let i = 6; i < w; i += 6) R(g, x + i, y - 23, 0.5, 23, '#b9a67e')
  R(g, x, y - 3, w, 3, '#8d8478')
  for (const a of [x + 4, m + 11]) {
    const b = w / 2 - 15
    R(g, a - 1, y - 21, b + 2, 17, '#7c4a3a')
    R(g, a, y - 20, b, 15, '#ffe2a0')
    row(
      g,
      a < m ? ['bread', 'buns'] : ['milk', 'apples', 'buns'],
      a + 1,
      y - 6,
      b - 1,
    )
    row(
      g,
      a < m ? ['buns', 'biscuits'] : ['bread', 'biscuits', 'cocoa'],
      a + 1,
      y - 12,
      b - 1,
    )
    R(g, a, y - 12, b, 0.5, '#a87442')
    if (night)
      for (const [mode, colour] of [
        ['multiply', '#ffb63c'],
        ['lighter', '#b07a28'],
      ] as const) {
        g.globalCompositeOperation = mode
        R(g, a, y - 20, b, 15, colour)
        g.globalCompositeOperation = 'source-over'
      }
    // The roller shutters are up.
    R(g, a - 1, y - 21, b + 2, 3, '#94594a')
    R(g, a - 1, y - 19.5, b + 2, 0.5, '#7c4a3a')
    line(g, a + 3, y - 7, a + 9, y - 16, 0.5, 'rgba(255,255,255,.8)')
  }
  R(g, m - 8, y - 22, 16, 22, '#7c4a3a')
  R(g, m - 6, y - 20, 12, 17, '#ffe2a0')
  line(g, m - 3, y - 7, m + 3, y - 17, 0.5, '#fff')
  R(g, m + 4, y - 11, 1, 4, '#e4e6e6')
  R(g, m - 9, y - 1, 18, 2, '#c4c0b6')
  R(g, x - 1, y - 27, w + 2, 4.5, '#4b4a50')
  R(g, x - 1, y - 27, w + 2, 1, '#77757c')
  R(g, x - 1, y - 22.5, w + 2, 1.5, 'rgba(40,20,20,.3)')
  put(g, name, m - name.w / 2, y - 27 - name.h)
}

/** Something that stands in the shop: its left edge, its foot and how much floor it takes. */
export interface Stand {
  draw: () => Canvas
  /** The width of the picture with its outline. */
  w: number
  x: number
  y: number
  d: number
  /** What can be bought here. */
  shelf?: Shelf
}
/** From this many units away one can reach into a shelf. */
const REACH = 14
/** An invented person. */
const KEEPER = {
  skin: '#e8b08a',
  hair: '#b9b2aa',
  hl: '#dcd7d0',
  shirt: '#fff8ea',
  pants: '#3f6b4b',
  shoe: '#2a2420',
  scarf: '#3f6b4b',
  long: true,
}
const threeCrates = () => {
  const [w, h] = [47, 24],
    [c, g] = mk(w, h)
  crates(g, ['apples', 'tomatoes', 'potatoes'])
  return outline(c, LINE)
}

export class Shop {
  readonly w: number = 176
  readonly h: number = 122
  readonly door: number = 88
  /** The place behind the counter: from here to there, and how deep. */
  protected readonly behind: readonly [number, number, number] = [47, 112, 44]
  protected readonly clock: Date

  /** `clock` says what is on the table for the season. */
  constructor(clock: Date) {
    this.clock = clock
  }

  readonly stands: Stand[] = [
    { x: 3, y: 13, w: 42, d: 11, shelf: 'fridge', draw: () => fridge(40) },
    {
      x: 112,
      y: 13,
      w: 32,
      d: 11,
      shelf: 'dry',
      draw: () =>
        shelf(30, [
          ['pasta', 'flour'],
          ['ravioli', 'cocoa'],
          ['flour', 'pasta'],
        ]),
    },
    {
      x: 144,
      y: 13,
      w: 32,
      d: 11,
      shelf: 'sweets',
      draw: () =>
        shelf(30, [
          ['marshmallows', 'biscuits'],
          ['chocolate'],
          ['biscuits', 'marshmallows'],
        ]),
    },
    { x: 47, y: 44, w: 44, d: 14, shelf: 'bakery', draw: () => bakery(42) },
    { x: 91, y: 44, w: 30, d: 14, shelf: 'bakery', draw: () => till(28) },
    { x: 97, y: 24, w: 20, d: 5, draw: () => person(KEEPER, 0, 0) },
    { x: 4, y: 74, w: 49, d: 14, shelf: 'crates', draw: threeCrates },
    { x: 4, y: 104, w: 20, d: 8, draw: table },
    {
      x: 29,
      y: 107,
      w: 46,
      d: 12,
      shelf: 'season',
      draw: () => seasonal(goodsOn('season', this.clock)),
    },
    {
      x: 133,
      y: 77,
      w: 42,
      d: 9,
      shelf: 'camping',
      draw: () =>
        shelf(
          40,
          [['tent'], ['stove', 'feed'], ['feed', 'feed']],
          DARK,
          '#5fae45',
        ),
    },
    { x: 128, y: 112, w: 15, d: 8, draw: baskets },
    {
      x: 74,
      y: 76,
      w: 34,
      d: 9,
      shelf: 'brewing',
      draw: () => brewing(32),
    },
    { x: 150, y: 112, w: 22, d: 9, draw: parcels },
  ]

  /** Who sits there at this time; whoever it is stops nobody, as their chairs do. */
  folk(): Guest[] {
    return []
  }

  /** The empty room. */
  shell(night: boolean): Canvas {
    return shopShell(this, night)
  }

  /** Is there a wall, something that stands here, or the place behind the counter? */
  blocked(x: number, y: number): boolean {
    if (y >= this.h) return Math.abs(x - this.door) > DOOR || y > this.h + 12
    const [from, to, deep] = this.behind
    if (x < 0 || x >= this.w || y < 0 || (y < deep && x >= from && x < to))
      return true
    return this.stands.some(
      (s) => x >= s.x && x < s.x + s.w && y >= s.y - s.d && y < s.y,
    )
  }

  /** The nearest shelf that the player can reach. */
  reach(x: number, y: number): Shelf | null {
    let best: Shelf | null = null,
      near = REACH
    for (const { shelf, ...s } of this.stands) {
      // From behind nobody sees what is on it.
      if (!shelf || y < s.y - s.d) continue
      const far = Math.hypot(
        Math.max(s.x - x, 0, x - s.x - s.w),
        Math.max(s.y - s.d - y, 0, y - s.y),
      )
      if (far < near) [best, near] = [shelf, far]
    }
    return best
  }
}

/** The empty room, laid out as the one of a home in `furniture.ts`. */
function shopShell({ w, h, door, stands }: Shop, night: boolean): Canvas {
  const [c, g] = mk(w + EDGE * 2, EDGE + WALL + h + 12)
  R(g, 0, 0, c.w, EDGE + WALL + h + EDGE, '#4b3a3c')
  R(g, 0, 0, c.w, 1, '#6a5454')
  R(g, 0, 0, 1, c.h - 6, '#6a5454')
  g.translate(EDGE, EDGE + WALL)
  pixels(g, 0, -WALL, w, WALL, (x, y) =>
    y > 60
      ? x % 10 === 0
        ? '#c9b48c'
        : '#dcc9a0'
      : hash(x, y, 5) < 0.05
        ? '#e8d8b0'
        : '#f4e8cc',
  )
  R(g, 0, -WALL, w, 2, '#a08c78')
  R(g, 0, -16.5, w, 1, WOOD[1])
  R(g, 0, -4, w, 4, '#f4f2ea')
  R(g, 0, -4, w, 0.5, '#a89d8a')
  pixels(g, 0, 0, w, h, (x, y) => {
    const u = (x / 24) | 0,
      v = (y / 24) | 0
    if (x % 24 === 0 || y % 24 === 0) return '#b39a7c'
    return noise(x, y, 9, 3) > 0.8
      ? '#d3bb98'
      : (u + v) % 2
        ? '#d8c09c'
        : '#e8d6b6'
  })
  R(g, 0, 0, w, 3, SHADOW)
  win(g, 58, -36, false, null, false, 16, 14)
  if (night) R(g, 58, -36, 16, 14, 'rgba(11,19,56,.72)')
  put(g, sign('BACKWAREN', '#8a5230'), 46, -18)
  board(g, 90, -38)
  clock(g, 84, -36)
  R(g, door - DOOR - 2, h, DOOR * 2 + 4, 12, '#7a4e33')
  R(g, door - DOOR, h, DOOR * 2, 12, '#e9dcb4')
  R(g, door - DOOR, h, DOOR * 2, 2, '#c4c0b6')
  for (let i = 0; i < 4; i++)
    R(
      g,
      door - DOOR - i * 2,
      h - 4 - i * 4,
      DOOR * 2 + i * 4,
      4,
      `rgba(255,240,180,${0.3 - i * 0.07})`,
    )
  R(g, door - 11, h - 11, 22, 8, '#8c2f2a')
  R(g, door - 10, h - 10, 20, 6, '#b8372a')
  for (const s of stands) R(g, s.x, s.y - 2, s.w, 4, SHADOW)
  return c
}
