import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  outline,
  pixels,
  put,
  R,
  win,
} from './art'
import { EDGE } from './furniture'
import { DOOR, WALL } from './interior'
import type { Alley, Pub } from './pub'
import { flight } from './roomArt'
import { sign } from './shop'

/** Draws the pub and its bowling alley, from the drafts that the owner chose. */

const DARK = ['#4a2c20', '#6b4230', '#85563a', '#a06c48']
const STEEL = ['#565a66', '#a8acb6', '#dfe8ee']
const BRASS = '#d8a840'
const LINE = '#2f2220'
const SHADOW = 'rgba(20,10,20,.28)'

const picture = (w: number, h: number, draw: (g: Ctx) => void): Canvas => {
  const [c, g] = mk(w, h)
  draw(g)
  return outline(c, LINE)
}
function glass(g: Ctx, x: number, y: number, c = '#f0b030') {
  R(g, x, y - 5, 3.5, 5, c)
  R(g, x, y - 6, 3.5, 2, '#fff8ea')
  R(g, x + 3.5, y - 4, 1, 2.5, STEEL[2])
}
function panels(g: Ctx, y: number, w: number, h: number) {
  R(g, 0, y, w, h, DARK[1])
  for (let x = 2; x < w - 6; x += 9) {
    R(g, x, y + 3, 6, h - 6, DARK[2])
    R(g, x, y + 3, 6, 0.5, DARK[0])
    R(g, x, y + 3, 0.5, h - 6, DARK[0])
  }
}

const BOTTLES = [
  '#3f7a4a',
  '#8a3a2a',
  '#d9a050',
  '#dfe8ee',
  '#5a7fb0',
  '#6a4a8a',
  '#c8703a',
]
/** The bottles on the wall behind the bar. */
export const barShelf = (): Canvas =>
  picture(104, 47, (g) => {
    R(g, 0, 0, 104, 47, DARK[1])
    R(g, 0, 0, 104, 3, DARK[3])
    R(g, 3, 5, 98, 27, '#33201c')
    for (const y of [18, 31]) {
      for (let x = 5; x < 98; x += 5) {
        const c = BOTTLES[Math.floor(hash(x, y) * BOTTLES.length)],
          h = 7 + Math.floor(hash(x, y, 3) * 3)
        R(g, x, y - h, 3, h, c)
        R(g, x + 1, y - h - 2.5, 1, 2.5, c)
        R(g, x, y - h + 3, 3, 2, '#fff3dc')
        R(g, x, y - h, 0.5, h, 'rgba(255,255,255,.5)')
      }
      R(g, 2, y, 100, 2, DARK[3])
    }
    panels(g, 33, 104, 14)
  })

/** The bar with its taps. */
export const bar = (): Canvas =>
  picture(104, 34, (g) => {
    R(g, 0, 8, 104, 6, DARK[3])
    R(g, 0, 8, 104, 1, '#c08a5c')
    panels(g, 15, 104, 19)
    R(g, 0, 14, 104, 1, DARK[0])
    R(g, 0, 29, 104, 1.5, BRASS)
    R(g, 35, 1, 20, 3, BRASS)
    for (const x of [37, 51]) R(g, x, 4, 2, 6, BRASS)
    for (const [i, c] of ['#d9483a', '#3f7a4a', '#ffffff'].entries()) {
      R(g, 39 + i * 5, 4, 1.5, 2.5, STEEL[1])
      R(g, 39 + i * 5, 0, 1.5, 2, c)
    }
    glass(g, 21, 11)
    glass(g, 43, 11)
    glass(g, 84, 12)
    glass(g, 92, 11, '#6a3a20')
  })

export const stool = (): Canvas =>
  picture(10, 14, (g) => {
    disc(g, 5, 2.5, 5, 2.5, '#b03a30')
    R(g, 0, 2.5, 10, 2, '#7a221c')
    R(g, 4, 4, 2, 9, STEEL[1])
    R(g, 2, 12, 6, 2, STEEL[0])
  })

/** A table, with what is on it. */
export const table = (on: 'cards' | 'food' | 'beer'): Canvas =>
  picture(36, 23, (g) => {
    R(g, 0, 5, 36, 9, DARK[3])
    R(g, 0, 5, 36, 0.5, '#c08a5c')
    R(g, 0, 14, 36, 2, DARK[1])
    for (const x of [2, 31]) R(g, x, 16, 3, 7, DARK[1])
    glass(g, 4, 12)
    glass(g, 27, 10, on === 'cards' ? '#6a3a20' : undefined)
    if (on === 'cards')
      for (let i = 0; i < 5; i++) {
        R(g, 11 + i * 3, 8 + (i % 2) * 2, 2.5, 3.5, '#ffffff')
        R(g, 11.5 + i * 3, 9 + (i % 2) * 2, 1, 1, i % 2 ? '#d9483a' : '#23252c')
      }
    else if (on === 'food') {
      disc(g, 18, 10, 6, 2.8, '#ffffff')
      R(g, 14, 8, 5, 2.5, '#b8683a')
      for (let i = 0; i < 4; i++) R(g, 19 + i, 7.5 + (i % 2), 0.8, 3, '#ffd24a')
    } else {
      R(g, 16, 8, 3, 4, '#d9483a')
      R(g, 17, 6, 1, 2, '#ffd24a')
    }
  })

export const fireplace = (): Canvas =>
  picture(34, 46, (g) => {
    R(g, 4, 0, 26, 20, '#8a4a3a')
    for (let y = 20; y < 46; y += 4)
      for (let x = ((y / 4) % 2) * 4 - 4; x < 34; x += 8)
        R(
          g,
          Math.max(0, x),
          y,
          Math.min(7, 34 - Math.max(0, x)),
          3,
          ['#a65a44', '#94503c', '#b0664e'][Math.floor(hash(x, y) * 3)],
        )
    R(g, 0, 18, 34, 3, DARK[3])
    R(g, 6, 24, 22, 22, '#23181c')
    R(g, 8, 42, 18, 3, '#6a4028')
  })
/** The fire in it; `step` is 0, 1 or 2. */
export function flames(step: number): Canvas {
  const [c, g] = mk(18, 16)
  for (let i = 0; i < 9; i++) {
    const h = 5 + hash(i, step, 5) * 10
    R(g, i * 2, 16 - h, 2, h, '#f07a28')
    R(g, i * 2 + 0.5, 16 - h * 0.6, 1.5, h * 0.6, '#ffd24a')
  }
  return c
}

export const jukebox = (): Canvas =>
  picture(24, 40, (g) => {
    R(g, 1, 6, 22, 34, '#b03a30')
    disc(g, 12, 9, 11, 9, '#b03a30')
    disc(g, 12, 10, 8.5, 7, '#ffd77a')
    disc(g, 12, 10, 6, 5, '#23252c')
    disc(g, 12, 10, 2, 1.6, '#d9483a')
    R(g, 4, 18, 16, 6, '#fff3dc')
    for (let x = 5; x < 19; x += 3) R(g, x, 20, 2, 2, '#5a7fb0')
    R(g, 4, 27, 16, 9, '#6a221c')
    for (let x = 5; x < 19; x += 2) R(g, x, 28, 1, 7, BRASS)
    for (const x of [1, 21]) R(g, x, 12, 2, 24, '#5fd0c0')
  })

export const footballTable = (): Canvas =>
  picture(44, 27, (g) => {
    R(g, 3, 2, 38, 15, DARK[2])
    R(g, 5, 4, 34, 11, '#3f9a4a')
    R(g, 21.5, 4, 1, 11, '#ffffff')
    for (let i = 0; i < 6; i++) {
      const x = 8 + i * 5.5
      R(g, x, 0, 1, 19, STEEL[1])
      for (const y of [5, 9, 12])
        R(g, x - 0.5, y, 2, 2.5, i % 2 ? '#d9483a' : '#3a6ac0')
    }
    R(g, 3, 17, 38, 4, DARK[1])
    for (const x of [5, 36]) R(g, x, 21, 3, 6, DARK[0])
  })

/** The bench in front of the lanes. */
export const bench = (): Canvas =>
  picture(30, 18, (g) => {
    R(g, 0, 0, 30, 6, DARK[2])
    R(g, 0, 0, 30, 1, DARK[3])
    R(g, 0, 7, 30, 5, DARK[3])
    R(g, 0, 12, 30, 1.5, DARK[0])
    for (const x of [2, 25]) R(g, x, 13, 3, 5, DARK[1])
  })
/** A shelf with shoes for the lanes. */
export const rack = (): Canvas =>
  picture(24, 26, (g) => {
    R(g, 0, 0, 24, 26, DARK[1])
    for (const y of [2, 10, 18]) {
      R(g, 1, y, 22, 6, '#33201c')
      for (let x = 2; x < 20; x += 7) {
        const c = ['#d9483a', '#3a6ac0', '#fff3dc'][Math.floor(hash(x, y) * 3)]
        R(g, x, y + 3, 5, 2.5, c)
        R(g, x, y + 1.5, 2, 2, c)
        R(g, x, y + 5.5, 5, 0.5, '#fff8ea')
      }
    }
  })

const COLOURS = ['#3a6ac0', '#d9483a', '#3f7a4a', '#23252c']
/** A ball that has rolled so far, from 0 to 3. */
export const ball = (turn = 0): Canvas =>
  picture(7, 7, (g) => {
    disc(g, 3.5, 3.5, 3.5, 3.5, COLOURS[0])
    R(g, 2, 1, 1.5, 1, '#ffffff')
    R(g, [2, 4, 4, 2][turn], [3, 3, 5, 5][turn], 1, 1, '#16264a')
  })
/** Where the balls come back. */
export const balls = (): Canvas =>
  picture(14, 30, (g) => {
    R(g, 0, 8, 14, 22, DARK[1])
    R(g, 1, 9, 12, 18, '#33201c')
    for (const [i, [x, y]] of [
      [4, 11],
      [10, 14],
      [4, 18],
      [10, 21],
    ].entries()) {
      disc(g, x, y, 3, 3, COLOURS[i])
      R(g, x - 1.5, y - 2, 1, 1, '#ffffff')
    }
    R(g, 0, 27, 14, 3, DARK[2])
  })

export const pin = (): Canvas =>
  picture(4, 11, (g) => {
    disc(g, 2, 2, 1.5, 2, '#fff8ea')
    disc(g, 2, 7.5, 2, 3.5, '#fff8ea')
    R(g, 0.5, 4, 3, 1, '#d9483a')
  })
/** One that fell to the left or to the right. */
export const fallen = (left: boolean): Canvas =>
  picture(11, 4, (g) => {
    disc(g, left ? 2 : 9, 2, 2, 1.5, '#fff8ea')
    disc(g, left ? 7.5 : 3.5, 2, 3.5, 2, '#fff8ea')
    R(g, left ? 4 : 6, 0.5, 1, 3, '#d9483a')
  })

/** Shows where the ball will go: small triangles on the lane. */
export const arrow = (): Canvas => {
  const [c, g] = mk(5, 4)
  for (let i = 0; i < 4; i++)
    R(g, 2.5 - (i + 0.5) / 2, i, i + 0.5, 1, '#d9483a')
  return c
}
/** How hard the ball is thrown, from 0 to 1. */
export function strength(part: number): Canvas {
  return picture(30, 5, (g) => {
    R(g, 0, 0, 30, 5, '#33201c')
    R(
      g,
      0.5,
      0.5,
      29 * part,
      4,
      part < 0.45 ? '#5a9be0' : part < 0.8 ? '#5fae45' : '#d9483a',
    )
  })
}

/** One lane with its gutters, its marks and the line nobody steps over. */
function lane(g: Ctx, { x, half }: Alley, end: number) {
  R(g, x - half - 5, 0, half * 2 + 10, end, DARK[0])
  R(g, x - half, 0, half * 2, end, '#d8a868')
  for (let i = -half; i < half; i += 5) R(g, x + i, 0, 0.5, end, '#b8864c')
  for (let y = 7; y < end; y += 23)
    for (let i = -half; i < half; i += 5)
      R(g, x + i, y + ((i * 7 + 70) % 16), 5, 0.5, '#c89858')
  for (let i = -2; i < 3; i++)
    R(g, x + i * 7 - 1, 82 + Math.abs(i) * 4, 2, 4, '#8a5a34')
  R(g, x - half, 0, half * 2, 5, 'rgba(20,10,20,.4)')
  R(g, x - half, end - 2, half * 2, 2, '#d9483a')
}

function dartboard(g: Ctx, x: number, y: number) {
  for (const [r, c] of [
    [8, '#23252c'],
    [6.5, '#fff3dc'],
    [5, '#3f7a4a'],
    [3.5, '#fff3dc'],
    [2, '#d9483a'],
  ] as const)
    disc(g, x, y, r, r, c)
  line(g, x + 1, y, x + 6, y - 3, 1, '#ffd24a')
}

/** The empty room, with what hangs on its walls. */
export function pubShell(pub: Pub, night: boolean): Canvas {
  const { w, h, door, level, alleys } = pub,
    cellar = level === -1,
    [c, g] = mk(w + EDGE * 2, EDGE + WALL + h + 12)
  R(g, 0, 0, c.w, EDGE + WALL + h + EDGE, '#3a2a2c')
  R(g, 0, 0, c.w, 1, '#5a4446')
  g.translate(EDGE, EDGE + WALL)
  if (cellar)
    pixels(g, 0, -WALL, w, WALL, (X, Y) => {
      const v = Math.floor(Y / 10),
        u = X + (v % 2) * 10
      return Y % 10 === 9 || u % 20 === 19
        ? '#a08c74'
        : ['#dcc8a0', '#e4d2ac', '#d4be96'][
            Math.floor(hash(Math.floor(u / 20), v, 7) * 3)
          ]
    })
  else
    pixels(g, 0, -WALL, w, WALL, (X, Y) =>
      Y > 48
        ? X % 12 === 0
          ? DARK[0]
          : Y < 51
            ? DARK[3]
            : DARK[1]
        : hash(X, Y, 5) < 0.06
          ? '#d8b878'
          : '#e6cb92',
    )
  for (const x of cellar ? [0, 72, 144, w - 4] : [0, 37, 84, 202, w - 4]) {
    R(g, x, -WALL, 4, WALL, DARK[0])
    R(g, x, -WALL, 1, WALL, DARK[2])
  }
  R(g, 0, -WALL, w, 4, DARK[0])
  pixels(g, 0, 0, w, h, (X, Y) => {
    if (cellar) {
      const u = Math.floor(X / 20),
        v = Math.floor(Y / 20)
      return X % 20 === 0 || Y % 20 === 0
        ? '#6a4436'
        : (u + v) % 2
          ? '#8e5c48'
          : '#99674f'
    }
    const row = Math.floor(Y / 12),
      shift = (row * 37) % 60
    return Y % 12 === 0 || (X + shift) % 60 === 0
      ? '#6a4630'
      : ['#9a6a46', '#a2724c', '#93633f'][
          (Math.floor((X + shift) / 60) + row * 2) % 3
        ]
  })
  for (const alley of alleys) lane(g, alley, 112)
  R(g, 0, 0, w, 3, SHADOW)
  flight(
    g,
    { x: pub.stairs, to: cellar ? 0 : -1, land: pub.stairs, look: 'stairs' },
    level,
  )
  for (const s of pub.stands) R(g, s.x, s.y - 2, s.w, 4, SHADOW)
  if (cellar) {
    const name = sign('KEGELBAHN', '#2f5a3c')
    put(g, name, 110 - name.w / 2 + 37, -38)
    for (const { x, half } of alleys) {
      // The pins stand in a niche.
      R(g, x - half - 5, -18, half * 2 + 10, 18, DARK[0])
      R(g, x - half, -15, half * 2, 15, '#241a1e')
      R(g, x - half - 5, -18, half * 2 + 10, 2, DARK[3])
    }
  } else {
    win(g, 234, -38, false, null, false, 14, 14)
    if (night) R(g, 234, -38, 14, 14, 'rgba(11,19,56,.72)')
    dartboard(g, 258, -26)
  }
  if (door !== null) {
    R(g, door - DOOR - 2, h, DOOR * 2 + 4, 12, DARK[1])
    R(g, door - DOOR, h, DOOR * 2, 12, night ? '#3a4460' : '#e9dcb4')
    R(g, door - DOOR - 1, h - 10, DOOR * 2 + 2, 8, '#2f5a3c')
    R(g, door - DOOR, h - 9, DOOR * 2, 6, '#3f7a4f')
  }
  return c
}

/** The warm light of the lamps; it lies over everything. */
export function glow({ w, h }: Pub): Canvas {
  const [c, g] = mk(w, WALL + h)
  for (const part of [0.2, 0.5, 0.8]) {
    const x = w * part,
      light = g.createRadialGradient(x, 76, 4, x, 76, 80)
    light.addColorStop(0, 'rgba(255,214,120,.2)')
    light.addColorStop(1, 'rgba(255,214,120,0)')
    g.fillStyle = light
    g.fillRect(0, 0, w, WALL + h)
  }
  return c
}

/** The front of the house: a sign over the door at `x` and one that hangs out beside it. */
export function pubFront<House extends { c: Canvas }>(
  house: House,
  x: number,
): House {
  const { c } = house,
    name = sign('KNEIPE', '#2f5a3c', 1.5),
    [d, g] = mk(c.w, c.h),
    foot = c.h - 1
  put(g, c, 0, 0)
  put(g, name, Math.round(x - name.w / 2), foot - 43)
  put(
    g,
    picture(13, 17, (s) => {
      R(s, 0, 0, 13, 2, '#4a4d55')
      for (const at of [2, 10]) R(s, at, 2, 1, 2, '#4a4d55')
      R(s, 0, 4, 13, 13, '#2f5a3c')
      R(s, 3, 7, 6, 8, '#f0b030')
      R(s, 4, 10, 1, 4, '#ffd77a')
      R(s, 3, 6, 6, 3, '#fff8ea')
      R(s, 9, 9, 2, 4, STEEL[2])
    }),
    Math.round(x + 13),
    foot - 27,
  )
  return { ...house, c: d }
}

/** A table with benches in front of the pub. Returns its size. */
export function beerTable(g: Ctx, snow: boolean): [number, number] {
  R(g, 3, 0, 28, 3, '#a87442')
  R(g, 0, 6, 34, 6, '#c08a52')
  R(g, 0, 9, 34, 0.5, '#8a5a34')
  R(g, 0, 12, 34, 1, '#7a4e33')
  for (const x of [3, 29]) R(g, x, 12, 2, 7, STEEL[0])
  R(g, 2, 15, 30, 3, '#a87442')
  if (snow) {
    R(g, 0, 5, 34, 3, '#ffffff')
    R(g, 3, 0, 28, 1.5, '#ffffff')
    R(g, 2, 15, 30, 1.5, '#ffffff')
  } else
    for (const x of [8, 21]) {
      R(g, x, 4, 3, 4, '#f0b030')
      R(g, x, 3, 3, 1.5, '#fff8ea')
    }
  return [34, 19]
}
/** A barrel at which one stands. Returns its size. */
export function barrelTable(g: Ctx, snow: boolean): [number, number] {
  disc(g, 6.5, 3, 6.5, 3, '#c08a52')
  R(g, 1, 3, 11, 15, '#a87442')
  R(g, 1, 3, 3, 15, '#c08a52')
  R(g, 9, 3, 3, 15, '#8a5a34')
  for (const y of [6, 14]) R(g, 1, y, 11, 1.5, STEEL[0])
  disc(g, 6.5, 3, 5.5, 2.3, snow ? '#ffffff' : '#d8a468')
  return [13, 18]
}
