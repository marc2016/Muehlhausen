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
} from './art'
import { EDGE } from './furniture'
import { DOOR, WALL } from './interior'
import type { Pub } from './pub'
import { sign } from './shop'

/** Draws the Greek restaurant: white walls, blue wood and a floor of red tiles. */

const BLUE = ['#1f4a80', '#2f6ab0', '#5a94d4', '#a8cbee'],
  WHITE = ['#c9d2dc', '#e8edf2', '#ffffff'],
  CLAY = ['#8a4a30', '#b8683f', '#d48a5a'],
  LEAF = ['#4a6a48', '#6f9068', '#9ab48c'],
  STEEL = ['#565a66', '#a8acb6', '#dfe8ee'],
  LINE = '#22283a',
  SHADOW = 'rgba(20,10,20,.25)'

const picture = (w: number, h: number, draw: (g: Ctx) => void): Canvas => {
  const [c, g] = mk(w, h)
  draw(g)
  return outline(c, LINE)
}

/** The pattern of steps that turn inwards, `w` wide and five units high. */
function meander(g: Ctx, x: number, y: number, w: number, c: string) {
  R(g, x, y, w, 0.5, c)
  R(g, x, y + 5, w, 0.5, c)
  for (let u = x; u + 6 <= x + w; u += 6) {
    R(g, u, y + 1, 0.5, 3.5, c)
    R(g, u, y + 1, 4.5, 0.5, c)
    R(g, u + 4, y + 1, 0.5, 2.5, c)
    R(g, u + 2, y + 3, 2.5, 0.5, c)
  }
}

/** A cloth of blue and white squares. */
const cloth = (g: Ctx, x: number, y: number, w: number, h: number) =>
  pixels(g, x, y, w, h, (X, Y) => {
    const a = Math.floor(X / 4) % 2,
      b = Math.floor(Y / 4) % 2
    return a && b ? BLUE[1] : a || b ? BLUE[3] : WHITE[2]
  })

function amphora(g: Ctx, x: number, y: number, big = 1) {
  disc(g, x, y - 7 * big, 4 * big, 5.5 * big, CLAY[1])
  disc(g, x - big, y - 8 * big, 2 * big, 4 * big, CLAY[2])
  R(g, x - 1.5 * big, y - 15 * big, 3 * big, 4 * big, CLAY[1])
  R(g, x - 2.5 * big, y - 16 * big, 5 * big, 1.5 * big, CLAY[2])
  R(g, x - 2 * big, y - 2 * big, 4 * big, 2 * big, CLAY[0])
  R(g, x - 4 * big, y - 8 * big, 8 * big, big, LINE)
}

/** The shelf with wine and jugs behind the counter. */
export const wineShelf = (): Canvas =>
  picture(104, 47, (g) => {
    R(g, 0, 0, 104, 47, BLUE[1])
    R(g, 0, 0, 104, 3, BLUE[2])
    R(g, 3, 5, 98, 27, '#16335a')
    for (const y of [18, 31]) {
      for (let x = 5; x < 98; x += 6) {
        const r = hash(x, y)
        if (r < 0.3) amphora(g, x + 1.5, y, 0.55)
        else {
          const c = ['#6a2638', '#3f6a3a', '#e6d68a'][Math.floor(r * 10) % 3]
          R(g, x, y - 7, 3, 7, c)
          R(g, x + 1, y - 10, 1, 3, c)
          R(g, x, y - 5, 3, 2, WHITE[2])
        }
      }
      R(g, 2, y, 100, 2, BLUE[2])
    }
    R(g, 0, 33, 104, 14, BLUE[1])
    for (let x = 2; x < 98; x += 9) R(g, x, 36, 6, 8, BLUE[0])
  })

/** The counter, with the spit for the gyros at its right end. */
export const counter = (): Canvas =>
  picture(104, 44, (g) => {
    R(g, 0, 18, 104, 6, WHITE[1])
    R(g, 0, 18, 104, 1, WHITE[2])
    R(g, 0, 24, 104, 20, WHITE[1])
    R(g, 0, 24, 104, 1, WHITE[0])
    meander(g, 1, 30, 102, BLUE[1])
    R(g, 0, 42, 104, 2, BLUE[1])
    // The spit
    R(g, 82, 0, 15, 2, STEEL[1])
    R(g, 82, 17, 15, 3, STEEL[0])
    R(g, 94, 2, 3, 15, '#b8452a')
    for (let y = 3; y < 17; y += 3) R(g, 94, y, 3, 1, '#ffb04a')
    for (let y = 2; y < 17; y += 0.5) {
      const half = 5 - y * 0.18
      R(g, 88 - half, y, half * 2, 0.5, y % 3 < 1 ? '#8a4a28' : '#b8703c')
      R(g, 88 - half, y, 1, 0.5, '#d89a58')
    }
    // Olives, a salad and bread behind glass
    R(g, 8, 8, 44, 11, 'rgba(180,215,240,.5)')
    R(g, 8, 8, 44, 1, STEEL[2])
    for (const [x, c, d] of [
      [15, '#4a3a5a', '#6a5a80'],
      [30, '#6fa84a', '#d9483a'],
      [45, '#d8a458', '#f0cc88'],
    ] as const) {
      disc(g, x, 16, 5.5, 2.5, WHITE[2])
      for (let i = 0; i < 6; i++)
        R(g, x - 4 + i * 1.4, 13 + (i % 2) * 1.5, 1.5, 1.5, i % 2 ? c : d)
    }
    R(g, 62, 12, 3, 7, BLUE[2])
    R(g, 61, 10, 5, 2, WHITE[2])
  })

/** A table with a cloth; on it stand plates or a carafe. */
export const tavernaTable = (on: 'salad' | 'gyros' | 'wine'): Canvas =>
  picture(36, 24, (g) => {
    for (const x of [3, 30]) R(g, x, 17, 3, 7, BLUE[0])
    R(g, 0, 5, 36, 9, WHITE[2])
    cloth(g, 0, 5, 36, 9)
    cloth(g, 0, 14, 36, 4)
    R(g, 0, 14, 36, 0.5, BLUE[1])
    if (on === 'wine') {
      R(g, 16, 2, 4, 8, '#8a2a40')
      R(g, 17, 0, 2, 2, STEEL[2])
      for (const x of [8, 26]) {
        R(g, x, 5, 3, 3, '#8a2a40')
        R(g, x + 1, 8, 1, 2.5, STEEL[2])
      }
      return
    }
    for (const x of [10, 26]) {
      disc(g, x, 9.5, 6, 2.8, WHITE[0])
      disc(g, x, 9, 5.5, 2.5, WHITE[2])
      if (on === 'salad') {
        disc(g, x, 8.5, 3.5, 1.5, '#6fa84a')
        for (const [u, c] of [
          [-2, '#d9483a'],
          [0, WHITE[2]],
          [2, '#4a3a5a'],
        ] as const)
          R(g, x + u - 0.5, 7.5, 1.5, 1.5, c)
      } else {
        disc(g, x - 1, 8.5, 3, 1.4, '#a8643a')
        R(g, x + 2, 7.5, 2, 2, WHITE[1])
      }
    }
  })

/** An olive tree in a pot. */
function olive(g: Ctx, sn: boolean) {
  line(g, 11, 30, 10, 18, 2, '#7a6a58')
  line(g, 10.5, 22, 14, 14, 1, '#7a6a58')
  for (const [x, y, r] of [
    [10, 9, 7],
    [5, 13, 4.5],
    [16, 12, 5],
  ]) {
    disc(g, x, y, r, r * 0.8, LEAF[0])
    disc(g, x - 1, y - 1, r * 0.8, r * 0.6, sn ? WHITE[2] : LEAF[1])
  }
  for (let i = 0; i < 14; i++)
    R(g, 3 + hash(i, 1) * 15, 4 + hash(i, 2) * 11, 1.5, 0.5, LEAF[2])
  if (!sn)
    for (let i = 0; i < 6; i++)
      R(g, 4 + hash(i, 3) * 13, 7 + hash(i, 4) * 8, 1, 1, '#4a3a5a')
  R(g, 5, 28, 12, 3, CLAY[2])
  for (let y = 31; y < 39; y++)
    R(g, 6 + (y - 31) * 0.2, y, 10 - (y - 31) * 0.4, 1, CLAY[1])
}
export const oliveTree = (): Canvas => picture(22, 39, (g) => olive(g, false))
export const amphorae = (): Canvas =>
  picture(22, 26, (g) => {
    amphora(g, 7, 26, 1.5)
    amphora(g, 17, 26, 1)
  })

/** White houses with blue domes above the sea. */
function view(g: Ctx, x: number, y: number) {
  R(g, x, y, 34, 22, '#8a5a3a')
  R(g, x + 1.5, y + 1.5, 31, 19, '#9fd4f0')
  R(g, x + 1.5, y + 10, 31, 10.5, BLUE[1])
  for (let i = 0; i < 9; i++)
    R(g, x + 3 + hash(i, 1) * 27, y + 11 + hash(i, 2) * 8, 2, 0.5, BLUE[3])
  disc(g, x + 27, y + 5, 2, 2, '#ffe27a')
  for (const [u, v, w, h] of [
    [2, 11, 8, 9],
    [9, 8, 7, 12],
    [15, 13, 7, 7],
  ]) {
    R(g, x + u, y + v, w, h, WHITE[2])
    R(g, x + u + w - 1.5, y + v, 1.5, h, WHITE[0])
    R(g, x + u + 2, y + v + 3, 2, 2.5, BLUE[1])
  }
  disc(g, x + 12.5, y + 8, 3.5, 3, BLUE[1])
  R(g, x + 1.5, y + 10, 23, 0, WHITE[2])
}

/** The empty room, with what hangs on its walls. */
export function tavernaShell(pub: Pub, night: boolean): Canvas {
  const { w, h, door } = pub,
    [c, g] = mk(w + EDGE * 2, EDGE + WALL + h + 12)
  R(g, 0, 0, c.w, EDGE + WALL + h + EDGE, '#3a3a4c')
  R(g, 0, 0, c.w, 1, '#565a70')
  g.translate(EDGE, EDGE + WALL)
  pixels(g, 0, -WALL, w, WALL, (X, Y) =>
    Y > 50
      ? X % 12 === 0
        ? BLUE[0]
        : Y < 53
          ? BLUE[2]
          : BLUE[1]
      : hash(X >> 1, Y >> 1, 5) < 0.08
        ? WHITE[1]
        : '#f8faf8',
  )
  meander(g, 0, -WALL + 5, w, BLUE[1])
  R(g, 0, -WALL, w, 3, BLUE[0])
  pixels(g, 0, 0, w, h, (X, Y) => {
    const v = Math.floor(Y / 16),
      u = Math.floor((X + (v % 2) * 8) / 16)
    return Y % 16 === 0 || (X + (v % 2) * 8) % 16 === 0
      ? '#96583e'
      : ['#c47a54', '#cc845c', '#bb714c'][Math.floor(hash(u, v, 9) * 3)]
  })
  view(g, 14, -40)
  view(g, 220, -40)
  // An arch with a view outside
  R(g, 62, -30, 16, 22, BLUE[1])
  disc(g, 70, -30, 8, 6, BLUE[1])
  R(g, 64, -29, 12, 19, night ? '#1a2850' : '#a8d8f0')
  disc(g, 70, -29, 6, 4.5, night ? '#1a2850' : '#a8d8f0')
  R(g, 69.5, -33, 1, 23, BLUE[1])
  R(g, 0, 0, w, 3, SHADOW)
  for (const s of pub.stands) R(g, s.x, s.y - 2, s.w, 4, SHADOW)
  // The chairs stick out behind those who sit on them.
  for (const { x, y, side } of pub.seats) {
    const way = side === 2 ? -1 : 1
    R(g, x - 8, y - 1, 16, 3, SHADOW)
    R(g, x + way * 7 - 1, y - 19, 2, 20, BLUE[0])
    R(g, x + way * 7 - 1, y - 19, 1, 19, BLUE[2])
    R(g, x - 7, y - 8, 14, 2.5, BLUE[2])
    R(g, x - 7, y - 5.5, 14, 1, BLUE[0])
    R(g, x - way * 6 - 1, y - 5, 2, 6, BLUE[0])
  }
  if (door !== null) {
    R(g, door - DOOR - 2, h, DOOR * 2 + 4, 12, BLUE[0])
    R(g, door - DOOR, h, DOOR * 2, 12, night ? '#3a4460' : '#e9dcb4')
    R(g, door - DOOR - 1, h - 10, DOOR * 2 + 2, 8, BLUE[0])
    R(g, door - DOOR, h - 9, DOOR * 2, 6, BLUE[2])
    meander(g, door - DOOR + 1, h - 8.5, DOOR * 2 - 2, WHITE[2])
  }
  return c
}

/** The front of the house: a sign above the door at `x` and blue shutters beside it. */
export function tavernaFront<House extends { c: Canvas }>(
  house: House,
  x: number,
): House {
  const { c } = house,
    name = sign('RESTAURANT', BLUE[1], 1.5),
    [d, g] = mk(c.w, c.h),
    foot = c.h - 1
  put(g, c, 0, 0)
  put(g, name, Math.round(x - name.w / 2), foot - 43)
  // A door of blue wood
  R(g, x - 8, foot - 23, 16, 22, BLUE[0])
  R(g, x - 7, foot - 22, 14, 21, BLUE[1])
  for (const u of [-5.5, 1]) {
    R(g, x + u, foot - 20, 4.5, 9, '#a8d8f0')
    R(g, x + u, foot - 9, 4.5, 6, BLUE[2])
  }
  R(g, x + 5, foot - 11, 1, 1.5, '#ffd24a')
  return { ...house, c: d }
}

/** What stands on the terrace; each draws itself and returns its size. */
type Draw = (g: Ctx, sn: boolean) => [w: number, h: number]

const chair = (g: Ctx, x: number, y: number, left: boolean, sn: boolean) => {
  R(g, left ? x : x + 6, y - 8, 1.5, 15, BLUE[1])
  R(g, x, y, 7.5, 2, sn ? WHITE[2] : BLUE[2])
  R(g, left ? x + 6 : x, y + 2, 1.5, 5, BLUE[0])
}
const outside = (parasol: boolean): Draw => {
  return (g, sn) => {
    const y = parasol ? 30 : 6
    chair(g, 0, y + 8, true, sn)
    chair(g, 27.5, y + 8, false, sn)
    for (const x of [10, 23]) R(g, x, y + 9, 2, 8, BLUE[0])
    if (sn) R(g, 8, y, 19, 9, WHITE[2])
    else cloth(g, 8, y, 19, 9)
    R(g, 8, y + 9, 19, 1.5, sn ? WHITE[0] : BLUE[1])
    if (!sn) {
      disc(g, 13, y + 4, 2.5, 1.5, WHITE[2])
      disc(g, 22, y + 4, 2.5, 1.5, WHITE[2])
      R(g, 12, y + 3, 2, 1, '#6fa84a')
      R(g, 21, y + 3, 2, 1, '#b8703c')
    }
    if (parasol) {
      R(g, 17, 10, 1.5, y - 6, WHITE[0])
      for (let v = 0; v < 13; v += 0.5) {
        const half = 2 + v * 1.25
        for (let u = -half; u < half; u += 0.5) {
          const stripe = Math.floor(((u / half + 1) / 2) * 6) % 2
          R(
            g,
            17.5 + u,
            1 + v,
            0.5,
            0.5,
            sn && v < 8 ? WHITE[2] : stripe ? BLUE[1] : WHITE[2],
          )
        }
      }
    }
    return [35, y + 17]
  }
}
export const TERRACE: Record<string, Draw> = {
  taverna_table: outside(false),
  taverna_parasol: outside(true),
  taverna_olive: (g, sn) => {
    olive(g, sn)
    return [22, 39]
  },
}
