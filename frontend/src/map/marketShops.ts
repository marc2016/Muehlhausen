import { bouquet } from '../flowers/bouquet'
import { BUNCHES, isBunch, LEAST } from '../flowers/flowers'
import { goodsOn } from '../play/goods'
import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  type Look,
  mk,
  outline,
  person,
  pixels,
  put,
  R,
} from './art'
import { EDGE } from './furniture'
import { DOOR, WALL } from './interior'
import type { FlowerName } from './plants'
import { clock, LINE, row, Shop, sign, type Stand, text, wide } from './shop'

/**
 * The shops at the market place of Unna: an ice cream parlour, a bookshop and a florist. Their
 * fronts, rooms and keepers are invented.
 */

export const CREAM = '#fff8ea',
  OAK = ['#6a4428', '#8a5a34', '#a87442', '#c08a52'],
  STEEL = ['#8a919c', '#b9c0c9', '#e4e8ee']
const SHADE = 'rgba(30,18,30,.22)',
  SPINES = ['#c8432f', '#2f5a8f', '#3f7549', '#d8a53a', '#7a4a8c', '#e9dfc8']

/** The flowers that are on sale in this season. */
const onSale = (now: Date): FlowerName[] =>
  goodsOn('flowers', now)
    .filter(isBunch)
    .map((name) => BUNCHES[name][0])

/** Books side by side; y is the board on which they stand. */
function spines(g: Ctx, x: number, y: number, w: number, high = 8) {
  for (let at = x, i = 0; at < x + w - 1.5; i++) {
    const thick = hash(i, y, 41) < 0.4 ? 2.5 : 1.5,
      h = high - Math.floor(hash(i, y, 43) * 4) / 2,
      tone = SPINES[Math.floor(hash(i, y, 47) * SPINES.length)]
    if (at + thick > x + w) break
    if (hash(i, y, 53) > 0.07) {
      R(g, at, y - h, thick, h, tone)
      R(g, at, y - h, 0.5, h, 'rgba(255,255,255,.3)')
      R(g, at, y - h + 1.5, thick, 0.5, 'rgba(255,240,190,.8)')
    }
    at += thick + 0.5
  }
}

interface Front {
  sign: string
  /** The band with the sign, its ink, the frames, and the stripes of the awning. */
  band: string
  ink: string
  frame: string
  stripes: readonly [string, string]
  /** What is behind a pane: its left edge, its sill, its width, and which of the two it is. */
  display(g: Ctx, x: number, y: number, w: number, left: boolean): void
  /** What stands on the pavement, at the wall. */
  outside?(g: Ctx, x: number, y: number, w: number): void
}

/** Draws a front; the arguments after the first are those of `shopFront`. */
export const front =
  (style: Front) =>
  (g: Ctx, x: number, y: number, w: number, night: boolean) => {
    const m = x + w / 2,
      b = w / 2 - 15
    R(g, x, y - 24, w, 24, style.frame)
    R(g, x, y - 3, w, 3, '#8d8478')
    for (const a of [x + 4, m + 11]) {
      R(g, a - 1, y - 19, b + 2, 15, CREAM)
      R(g, a, y - 18, b, 13, '#ffe2a0')
      style.display(g, a, y - 5, b, a < m)
      if (night)
        // The light in the windows, as in the homes.
        for (const [mode, colour] of [
          ['multiply', '#ffb63c'],
          ['lighter', '#b07a28'],
        ] as const) {
          g.globalCompositeOperation = mode
          R(g, a, y - 18, b, 13, colour)
          g.globalCompositeOperation = 'source-over'
        }
      line(g, a + 3, y - 7, a + 8, y - 15, 0.5, 'rgba(255,255,255,.8)')
    }
    R(g, m - 8, y - 20, 16, 20, CREAM)
    R(g, m - 6.5, y - 19, 13, 19, style.band)
    R(g, m - 5, y - 17, 10, 12, '#ffe2a0')
    line(g, m - 3, y - 7, m + 2, y - 15, 0.5, '#fff')
    R(g, m + 4, y - 9, 1, 3, '#ffd24a')
    R(g, m - 9, y - 1, 18, 2, '#c4c0b6')
    style.outside?.(g, x, y, w)
    // The awning, and above it the band with the sign
    for (let i = 0; i < w; i += 5) {
      const wider = Math.min(5, w - i),
        c = style.stripes[(i / 5) % 2]
      R(g, x + i, y - 24, wider, 5, c)
      R(g, x + i + 0.5, y - 19, wider - 1, 1, c)
    }
    R(g, x, y - 24, w, 1, 'rgba(255,255,255,.35)')
    R(g, x, y - 18, w, 1, 'rgba(40,20,20,.3)')
    R(g, x - 1, y - 33, w + 2, 9, style.band)
    R(g, x - 1, y - 33, w + 2, 1, 'rgba(255,255,255,.3)')
    R(g, x - 1, y - 24.5, w + 2, 0.5, 'rgba(40,20,20,.45)')
    text(g, style.sign, Math.round(m - wide(style.sign) / 2), y - 30, style.ink)
  }

/** A bucket with a bunch of one kind; x is its middle, y its foot. */
function bucket(g: Ctx, x: number, y: number, flower: FlowerName) {
  bouquet(g, x, y - 6, Array<FlowerName>(LEAST + 2).fill(flower))
  for (let i = 0; i < 7; i += 0.5) {
    const half = 3 + i * 0.15
    R(g, x - half, y - i - 0.5, half * 2, 0.5, STEEL[1])
    R(g, x - half, y - i - 0.5, 1, 0.5, STEEL[2])
    R(g, x + half - 1, y - i - 0.5, 1, 0.5, STEEL[0])
  }
}

export const iceFront = front({
  sign: 'EISCAFÉ',
  band: '#2f7f86',
  ink: '#fff8ea',
  frame: '#f2e2c8',
  stripes: ['#f4a9bc', '#fff8ea'],
  display(g, x, y, w, left) {
    row(
      g,
      left ? ['sundae', 'cone', 'spaghettiIce'] : ['cherryCake', 'waffle'],
      x + 1,
      y - 1,
      w - 1,
      7,
    )
    R(g, x, y - 1, w, 1, STEEL[2])
  },
})
export const bookFront = front({
  sign: 'BÜCHER',
  band: '#2f4f3f',
  ink: '#ffe9b0',
  frame: '#6a4428',
  stripes: ['#3f6b4b', '#56866a'],
  display(g, x, y, w) {
    spines(g, x + 1, y - 7, w - 2, 5)
    R(g, x, y - 7, w, 0.5, OAK[1])
    row(g, ['trainBook', 'donkeyBook', 'starBook'], x + 1, y - 1, w - 1, 7)
    R(g, x, y - 1, w, 1, OAK[2])
  },
})
export const flowerFront = front({
  sign: 'BLUMEN',
  band: '#a8446a',
  ink: '#fff8ea',
  frame: '#e4dcc4',
  stripes: ['#5a9460', '#fff8ea'],
  display(g, x, y, w) {
    row(g, ['tulips', 'christmasRoses', 'asters'], x + 1, y - 1, w - 1, 6)
    R(g, x, y - 1, w, 1, '#a87442')
  },
  outside(g, x, y, w) {
    // Box trees in pots stand there in every season.
    for (const at of [x + 7, x + w - 7]) {
      R(g, at - 2.5, y - 4, 5, 4, '#b5623c')
      R(g, at - 3, y - 5, 6, 1.5, '#cf7a50')
      disc(g, at, y - 8, 4, 4, '#3c7a34')
      disc(g, at - 1, y - 9, 2, 2, '#5fae45')
    }
  },
})

interface Shell {
  /** The colour of a point of the wall, whose top is 0, and of the floor. */
  wall(x: number, y: number): string
  floor(x: number, y: number): string
  mat: readonly [string, string]
  /** What hangs on the wall; y is negative there. */
  hang(g: Ctx): void
}

/** An empty room with its door in the front, laid out as the one of a home in `furniture.ts`. */
export function room({ w, h, door, stands }: Shop, it: Shell): Canvas {
  const [c, g] = mk(w + EDGE * 2, EDGE + WALL + h + 12)
  R(g, 0, 0, c.w, EDGE + WALL + h + EDGE, '#4b3a3c')
  R(g, 0, 0, c.w, 1, '#6a5454')
  R(g, 0, 0, 1, c.h - 6, '#6a5454')
  g.translate(EDGE, EDGE + WALL)
  pixels(g, 0, -WALL, w, WALL, it.wall)
  R(g, 0, -WALL, w, 2, 'rgba(40,25,25,.35)')
  R(g, 0, -4, w, 4, '#f4f2ea')
  R(g, 0, -4, w, 0.5, '#a89d8a')
  pixels(g, 0, 0, w, h, it.floor)
  R(g, 0, 0, w, 3, SHADE)
  it.hang(g)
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
  R(g, door - 11, h - 11, 22, 8, it.mat[0])
  R(g, door - 10, h - 10, 20, 6, it.mat[1])
  for (const s of stands) R(g, s.x, s.y - 2, s.w, 4, SHADE)
  return c
}

/** A picture with an outline, of a size without it. */
export const drawn = (w: number, h: number, draw: (g: Ctx) => void) => () => {
  const [c, g] = mk(w, h)
  draw(g)
  return outline(c, LINE)
}

/** A plant in a pot, as high as somebody. */
export const plant = drawn(14, 28, (g) => {
  R(g, 3, 20, 8, 8, '#b5623c')
  R(g, 2, 19, 10, 2, '#cf7a50')
  for (const [x, y] of [
    [7, 1],
    [2, 5],
    [12, 5],
    [1, 11],
    [13, 11],
    [5, 7],
    [9, 7],
  ]) {
    line(g, 7, 19, x, y + 2, 0.5, '#3c7a34')
    disc(g, x, y + 2, 2, 2.5, y % 2 ? '#3c7a34' : '#5fae45')
  }
})

/* ---- The ice cream parlour ---- */

const ICES = ['#fbe6a8', '#f2a0b4', '#8a5230', '#9ccf7a', '#c9609f', '#fff8ea']
/** The glass counter with the ice cream in tubs. */
const iceCounter = drawn(66, 32, (g) => {
  R(g, 0, 7, 66, 25, '#f4f2ea')
  R(g, 0, 7, 66, 11, STEEL[1])
  for (let i = 0; i < 6; i++) {
    const x = 2 + i * 10.5
    R(g, x, 9, 9.5, 8, STEEL[0])
    disc(g, x + 4.75, 12, 4.2, 3, ICES[i])
    disc(g, x + 3.5, 11, 1.8, 1, 'rgba(255,255,255,.45)')
    line(g, x + 7, 11, x + 9, 7, 0.5, STEEL[2])
  }
  R(g, 0, 5, 66, 2, '#dff0f6')
  for (const x of [4, 26, 48])
    line(g, x, 16, x + 7, 6, 0.5, 'rgba(255,255,255,.9)')
  R(g, 0, 18, 66, 1, STEEL[0])
  for (let i = 0; i < 66; i += 6)
    R(g, i, 20, 3, 10, (i / 6) % 2 ? '#f4a9bc' : '#8fd0cc')
  R(g, 0, 30, 66, 2, STEEL[0])
  // Cones in a stand
  for (const x of [52, 56, 60]) {
    R(g, x, 1, 3, 1.5, '#e8b878')
    R(g, x + 0.5, 2.5, 2, 2, '#c98f58')
  }
})
/** The counter with the coffee machine and the cakes. */
const coffeeCounter = drawn(40, 36, (g) => {
  R(g, 0, 13, 40, 8, OAK[3])
  R(g, 0, 21, 40, 15, OAK[2])
  R(g, 0, 21, 40, 1, OAK[0])
  for (let x = 1; x < 40; x += 6) R(g, x, 23, 4, 11, OAK[3])
  R(g, 0, 34, 40, 2, OAK[0])
  // The machine
  R(g, 2, 2, 17, 13, STEEL[1])
  R(g, 2, 2, 17, 3, '#c8432f')
  R(g, 4, 0, 4, 2, CREAM)
  R(g, 10, 0, 4, 2, CREAM)
  R(g, 4, 7, 13, 5, STEEL[0])
  for (const x of [6, 12]) {
    R(g, x, 7, 2, 2, '#23252c')
    R(g, x - 0.5, 10, 3, 2, CREAM)
  }
  row(g, ['cherryCake', 'waffle'], 22, 17, 18, 8)
  R(g, 21, 9, 18, 0.5, 'rgba(255,255,255,.8)')
  R(g, 21, 9, 0.5, 8, 'rgba(255,255,255,.8)')
})
/** A small round table with two chairs. */
const cafeTable = (good: 'sundae' | 'coffee' | 'spaghettiIce') =>
  drawn(34, 23, (g) => {
    for (const [x, back] of [
      [1, 0],
      [25, 6.5],
    ]) {
      R(g, x + back, 3, 1.5, 12, '#2f7f86')
      R(g, x, 12, 8, 2, '#3f9aa2')
      R(g, x + 0.5, 14, 1, 7, '#235f66')
      R(g, x + 6.5, 14, 1, 7, '#235f66')
    }
    R(g, 16, 11, 2, 11, STEEL[0])
    R(g, 13, 21, 8, 1.5, STEEL[0])
    disc(g, 17, 10, 8, 3.5, '#d8d2c4')
    disc(g, 17, 9.5, 8, 3.2, CREAM)
    row(g, [good], 14.5, 10.5, 5, 5)
  })

export const keeper = (look: Look) => () => person(look, 0, 0)

export class IceParlour extends Shop {
  override readonly w = 176
  override readonly h = 124
  override readonly door = 88
  protected override readonly behind = [34, 146, 44] as const

  override readonly stands: Stand[] = [
    { x: 34, y: 44, w: 68, d: 14, shelf: 'ice', draw: iceCounter },
    { x: 104, y: 44, w: 42, d: 14, shelf: 'cafe', draw: coffeeCounter },
    {
      x: 60,
      y: 25,
      w: 20,
      d: 5,
      draw: keeper({
        skin: '#d99c74',
        hair: '#3a2420',
        hl: '#5a3a30',
        shirt: '#fff8ea',
        pants: '#2f7f86',
        shoe: '#2a2420',
        apron: true,
        moustache: true,
      }),
    },
    { x: 6, y: 16, w: 16, d: 8, draw: plant },
    { x: 154, y: 16, w: 16, d: 8, draw: plant },
    { x: 8, y: 76, w: 36, d: 11, draw: cafeTable('sundae') },
    { x: 132, y: 76, w: 36, d: 11, draw: cafeTable('coffee') },
    { x: 20, y: 112, w: 36, d: 11, draw: cafeTable('coffee') },
    { x: 120, y: 112, w: 36, d: 11, draw: cafeTable('spaghettiIce') },
  ]

  override shell(): Canvas {
    return room(this, {
      wall: (x, y) =>
        y > 56
          ? x % 12 === 0
            ? '#7fc0bc'
            : '#9ad4d0'
          : hash(x, y, 5) < 0.05
            ? '#fbe2dc'
            : '#fdeee6',
      floor: (x, y) =>
        x % 20 === 0 || y % 20 === 0
          ? '#c9bcae'
          : (Math.floor(x / 20) + Math.floor(y / 20)) % 2
            ? '#f0c4c8'
            : '#fbf5ea',
      mat: ['#235f66', '#2f7f86'],
      hang: (g) => {
        const name = sign('GELATO', '#c8432f', 2)
        put(g, name, 60 - name.w / 2, -38)
        // The card with the prices
        R(g, 96, -40, 46, 24, OAK[0])
        R(g, 97, -39, 44, 22, '#2f3b34')
        for (let i = 0; i < 5; i++) {
          disc(g, 101, -35.5 + i * 4, 1, 1, ICES[i])
          R(g, 104, -36 + i * 4, 16 + hash(i, 8) * 8, 0.5, '#e8efe8')
          R(g, 134, -36 + i * 4, 4, 0.5, '#ffd24a')
        }
        clock(g, 160, -32)
        // Small flags from wall to wall
        for (let i = 0; i < 22; i++)
          for (let y = 0; y < 3.5; y += 0.5)
            R(
              g,
              i * 8 + 1 + y * 0.8,
              -44 + y + Math.sin(i / 3.5),
              6 - y * 1.6,
              0.5,
              ICES[i % ICES.length],
            )
      },
    })
  }
}

/* ---- The bookshop ---- */

const bookcase = (w: number) =>
  drawn(w, 46, (g) => {
    R(g, 0, 0, w, 46, OAK[1])
    R(g, 0, 0, w, 2, OAK[3])
    R(g, 2, 3, w - 4, 40, '#3a2420')
    for (let i = 0; i < 4; i++) {
      const y = 12 + i * 10
      spines(g, 3, y, w - 6)
      R(g, 2, y, w - 4, 1.5, OAK[2])
    }
    R(g, 0, 44, w, 2, OAK[0])
  })
/** A table on which the books lie that one can buy. */
const bookTable = drawn(44, 24, (g) => {
  R(g, 0, 6, 44, 9, OAK[3])
  R(g, 0, 15, 44, 2, OAK[1])
  for (const x of [1, 40]) R(g, x, 17, 3, 7, OAK[0])
  for (const [i, c] of ['#c8432f', '#2f5a8f', '#4a3f7a'].entries()) {
    const x = 3 + i * 14
    for (let k = 0; k < 3; k++) {
      R(g, x, 10 - k * 2, 11, 2, k % 2 ? '#e9dfc8' : c)
      R(g, x, 10 - k * 2, 11, 0.5, 'rgba(255,255,255,.35)')
    }
  }
  row(g, ['donkeyBook'], 6, 6, 5, 5)
  row(g, ['trainBook'], 20, 6, 5, 5)
  row(g, ['starBook'], 34, 6, 5, 5)
})
const bookTill = drawn(44, 31, (g) => {
  R(g, 0, 9, 44, 7, OAK[2])
  R(g, 0, 16, 44, 15, OAK[1])
  for (let x = 2; x < 42; x += 10) R(g, x, 18, 8, 10, OAK[0])
  R(g, 0, 29, 44, 2, OAK[0])
  R(g, 3, 3, 11, 9, '#4a4d55')
  R(g, 4, 0, 9, 4, '#23252c')
  R(g, 5, 1, 7, 2, '#8fe0a0')
  for (const [i, c] of ['#3f7549', '#e9dfc8', '#c8432f'].entries())
    R(g, 22, 10 - i * 2, 10, 2, c)
  // A bell to ring
  disc(g, 38, 11, 2.5, 2, '#d8a53a')
  R(g, 37.5, 8, 1, 1, '#8a6a2a')
})
/** An armchair with a lamp, for those who read a little first. */
const corner = drawn(36, 34, (g) => {
  R(g, 5, 10, 22, 14, '#8c2f3a')
  R(g, 5, 10, 22, 2, '#b04854')
  R(g, 8, 21, 16, 5, '#b04854')
  for (const x of [3, 24]) {
    R(g, x, 17, 5, 12, '#a03c48')
    R(g, x, 17, 5, 1.5, '#c86470')
  }
  R(g, 8, 26, 16, 4, '#8c2f3a')
  for (const x of [4, 26]) R(g, x, 29, 2, 4, OAK[0])
  R(g, 31.5, 6, 1, 26, OAK[0])
  R(g, 29, 32, 6, 1.5, OAK[0])
  for (let y = 0; y < 6; y += 0.5)
    R(g, 31 - y * 0.6, y, 2 + y * 0.9, 0.5, '#ffe2a0')
  row(g, ['starBook'], 14, 24, 5, 5)
})
const globe = drawn(20, 30, (g) => {
  R(g, 2, 15, 16, 2, OAK[2])
  for (const x of [3, 15]) R(g, x, 17, 2, 12, OAK[0])
  R(g, 5, 23, 10, 1, OAK[1])
  disc(g, 10, 9, 8, 8, '#5a9bc8')
  disc(g, 7, 6, 3, 2.5, '#6fae5a')
  disc(g, 12, 11, 3, 3.5, '#6fae5a')
  R(g, 5, 4, 2, 1, 'rgba(255,255,255,.6)')
})

export class Bookshop extends Shop {
  override readonly w = 168
  override readonly h = 116
  override readonly door = 84
  protected override readonly behind = [60, 108, 44] as const

  override readonly stands: Stand[] = [
    { x: 2, y: 13, w: 56, d: 11, shelf: 'books', draw: bookcase(54) },
    { x: 110, y: 13, w: 56, d: 11, shelf: 'books', draw: bookcase(54) },
    { x: 61, y: 44, w: 46, d: 14, shelf: 'books', draw: bookTill },
    {
      x: 74,
      y: 25,
      w: 20,
      d: 5,
      draw: keeper({
        skin: '#f0c09a',
        hair: '#b0503a',
        hl: '#d07a5a',
        shirt: '#3f6b4b',
        pants: '#4a4d55',
        shoe: '#2a2420',
        cut: 'bun',
      }),
    },
    { x: 8, y: 74, w: 46, d: 11, shelf: 'books', draw: bookTable },
    { x: 114, y: 74, w: 46, d: 11, shelf: 'books', draw: bookTable },
    { x: 4, y: 110, w: 38, d: 12, draw: corner },
    { x: 144, y: 110, w: 22, d: 9, draw: globe },
  ]

  override shell(night: boolean): Canvas {
    return room(this, {
      wall: (x, y) =>
        x % 16 < 1 ? '#c2cdb0' : hash(x, y, 7) < 0.04 ? '#c9d3b8' : '#d6dec6',
      floor: (x, y) => {
        const v = Math.floor(y / 10),
          u = x + Math.floor(hash(v, 2, 9) * 60)
        if (y % 10 === 0 || u % 60 === 0) return '#7a5234'
        const k = hash(Math.floor(u / 60), v, 31)
        return hash(x >> 3, y, 3) < 0.08
          ? '#9a6a42'
          : k < 0.5
            ? '#a87448'
            : '#b38052'
      },
      mat: ['#2f4f3f', '#3f6b4b'],
      hang: (g) => {
        // A window to the yard, and a picture of the donkey
        R(g, 64, -40, 18, 20, CREAM)
        R(g, 65.5, -38.5, 15, 17, night ? '#1c2a54' : '#a9d4ea')
        R(g, 72.5, -38.5, 1, 17, CREAM)
        R(g, 86, -38, 19, 15, OAK[1])
        R(g, 87.5, -36.5, 16, 12, '#dfe8d0')
        R(g, 91, -31, 7, 3, '#8a6a46')
        R(g, 97, -34, 3, 3.5, '#8a6a46')
        R(g, 97.5, -36, 0.5, 2, '#8a6a46')
        R(g, 99, -36, 0.5, 2, '#8a6a46')
        for (const x of [91.5, 93, 95.5, 97]) R(g, x, -28, 0.5, 3, '#6a4c30')
        // A carpet before the counter
        R(g, 62, 54, 44, 38, '#8c2f3a')
        R(g, 64, 56, 40, 34, '#a8484f')
        R(g, 66, 58, 36, 30, '#8c2f3a')
        R(g, 67, 59, 34, 28, '#a8484f')
      },
    })
  }
}

/* ---- The florist ---- */

/** A step with buckets, three behind and three in front. */
const buckets = (now: Date, from: number) => () => {
  const kinds = onSale(now)
  return drawn(46, 40, (g) => {
    R(g, 0, 22, 46, 6, OAK[2])
    R(g, 0, 22, 46, 1, OAK[3])
    R(g, 0, 28, 46, 10, OAK[0])
    for (let i = 0; i < 3; i++)
      bucket(g, 8 + i * 15, 25, kinds[(from + i) % kinds.length])
    for (let i = 0; i < 3; i++)
      bucket(g, 8 + i * 15, 40, kinds[(from + i + 1) % kinds.length])
  })()
}
/** The table on which bouquets are bound. */
const flowerCounter = (now: Date) => () =>
  drawn(44, 32, (g) => {
    R(g, 0, 9, 44, 8, '#cdb894')
    R(g, 0, 9, 44, 1, '#e4d3b0')
    R(g, 0, 17, 44, 15, '#5a8a68')
    for (let x = 1; x < 44; x += 7) R(g, x, 19, 5, 11, '#6fa07c')
    R(g, 0, 30, 44, 2, '#3f6b4b')
    // Paper on a roll, scissors and ribbon
    R(g, 3, 8, 14, 4, '#b98a54')
    R(g, 3, 8, 14, 1, '#d8ac74')
    R(g, 2, 7.5, 1, 5, OAK[0])
    line(g, 21, 15, 25, 11, 0.5, STEEL[0])
    line(g, 21, 11, 25, 15, 0.5, STEEL[0])
    disc(g, 30, 13, 2, 1.5, '#d9483a')
    bouquet(
      g,
      38,
      13,
      [...onSale(now), ...onSale(now), ...onSale(now)].slice(0, 7),
    )
  })()
/** A table with plants in pots. */
const pots = drawn(40, 28, (g) => {
  R(g, 0, 15, 40, 3, OAK[3])
  R(g, 0, 18, 40, 1, OAK[0])
  for (const x of [2, 35]) R(g, x, 19, 3, 9, OAK[1])
  R(g, 5, 24, 30, 1.5, OAK[1])
  for (const [i, leaf] of [
    '#5fae45',
    '#3c7a34',
    '#7cc850',
    '#4a8a4a',
  ].entries()) {
    const x = 5.5 + i * 9.5
    R(g, x - 2.5, 11, 6, 5, i % 2 ? '#c98f58' : '#b5623c')
    R(g, x - 3, 10, 7, 1.5, i % 2 ? '#e0ac74' : '#cf7a50')
    if (i % 2) {
      // A cactus
      R(g, x - 1, 3, 3, 7, leaf)
      R(g, x + 2, 5, 2, 1, leaf)
      R(g, x + 3, 3.5, 1, 2, leaf)
      R(g, x - 0.5, 2, 1.5, 1, '#f2a0b4')
    } else
      for (const s of [-3, 0, 3]) {
        line(g, x + 0.5, 10, x + 0.5 + s, 4, 1, leaf)
        disc(g, x + 0.5 + s, 4, 1.5, 2, leaf)
      }
  }
})
const cans = drawn(18, 18, (g) => {
  R(g, 4, 7, 9, 11, '#3f9aa2')
  R(g, 4, 7, 2, 11, '#7fc8cc')
  line(g, 13, 14, 17, 7, 1, '#2f7f86')
  R(g, 15.5, 5.5, 2.5, 2, '#2f7f86')
  line(g, 4, 8, 2, 4, 1, '#2f7f86')
  line(g, 2, 4, 9, 3, 1, '#2f7f86')
})

export class Florist extends Shop {
  override readonly w = 148
  override readonly h = 110
  override readonly door = 74
  protected override readonly behind = [51, 97, 44] as const

  override readonly stands: Stand[] = [
    {
      x: 2,
      y: 18,
      w: 48,
      d: 15,
      shelf: 'flowers',
      draw: buckets(this.clock, 0),
    },
    {
      x: 98,
      y: 18,
      w: 48,
      d: 15,
      shelf: 'flowers',
      draw: buckets(this.clock, 2),
    },
    {
      x: 51,
      y: 44,
      w: 46,
      d: 14,
      shelf: 'flowers',
      draw: flowerCounter(this.clock),
    },
    {
      x: 64,
      y: 25,
      w: 20,
      d: 5,
      draw: keeper({
        skin: '#e8b08a',
        hair: '#4a3024',
        hl: '#6f4a38',
        shirt: '#f4d6e0',
        pants: '#3f6b4b',
        shoe: '#2a2420',
        apron: true,
        cut: 'plaits',
      }),
    },
    { x: 4, y: 72, w: 42, d: 10, draw: pots },
    { x: 102, y: 72, w: 42, d: 10, draw: pots },
    { x: 6, y: 106, w: 16, d: 8, draw: plant },
    { x: 124, y: 106, w: 20, d: 8, draw: cans },
  ]

  override shell(night: boolean): Canvas {
    return room(this, {
      wall: (x, y) => {
        // Tiles below, plaster above
        if (y > 48)
          return x % 10 === 0 || (y - 48) % 10 === 0 ? '#c4d8cc' : '#e6f0e8'
        return hash(x, y, 5) < 0.05 ? '#efe2ea' : '#f8eef2'
      },
      floor: (x, y) =>
        x % 24 === 0 || y % 24 === 0
          ? '#9a9c94'
          : hash(x >> 1, y >> 1, 12) < 0.08
            ? '#b4b6ac'
            : '#c2c4ba',
      mat: ['#7a2f4c', '#a8446a'],
      hang: (g) => {
        R(g, 64, -40, 20, 18, CREAM)
        R(g, 65.5, -38.5, 17, 15, night ? '#1c2a54' : '#a9d4ea')
        R(g, 73.5, -38.5, 1, 15, CREAM)
        // Wreaths and baskets of ivy
        for (const x of [14, 36, 112, 134]) {
          disc(g, x, -34, 5, 5, '#3c7a34')
          disc(g, x, -34, 2.5, 2.5, '#f8eef2')
          for (const [u, v, c] of [
            [-4, -1, '#e88ab4'],
            [2, -4, '#ffd24a'],
            [3, 2, '#e88ab4'],
            [-2, 3, '#ffd24a'],
          ] as const)
            R(g, x + u, -34 + v, 1.5, 1.5, c)
        }
        for (const x of [56, 92]) {
          R(g, x, -44, 0.5, 8, OAK[0])
          R(g, x - 3, -36, 7, 3, OAK[2])
          for (let i = 0; i < 7; i++)
            R(
              g,
              x - 4 + i * 1.3,
              -35,
              1,
              4 + hash(i, x) * 7,
              i % 2 ? '#5fae45' : '#3c7a34',
            )
        }
      },
    })
  }
}
