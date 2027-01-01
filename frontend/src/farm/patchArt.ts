import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  outline,
  pixels,
  R,
} from '../map/art'
import { BED, DAYS, type Vegetable } from './rows'

// Pixel art of the own patch and of the stall at the farm.

const WOOD = ['#8a5a34', '#a8743f', '#c08a52', '#e0b47c']
const LEAF = ['#3f8a34', '#62ad40', '#8fd058']
const RED = '#d9483a'
const WHITE = '#fff8ea'

const kept = new Map<string, Canvas>()
function once(key: string, draw: () => Canvas): Canvas {
  let c = kept.get(key)
  if (!c) kept.set(key, (c = draw()))
  return c
}

/** The soil with a frame of boards; rows that were watered today are dark. */
export const bed = (wet: readonly boolean[], snow: boolean): Canvas =>
  once(`bed${wet.map(Number).join('')}${snow}`, () => {
    const { w, h, row } = BED,
      [c, g] = mk(w, h)
    pixels(g, 0, 0, w, h, (X, Y) => {
      const y = Y / 2,
        n = Math.floor((y - 5) / row),
        ridge = (y - 5 + row) % row,
        soil = wet[n]
          ? ['#3f2718', '#4a2e1c', '#553620']
          : ['#6a4428', '#7a5030', '#8e6040']
      if (ridge < 2) return hash(X >> 1, Y, 3) < 0.5 ? '#553620' : '#5f3c26'
      const at = hash(X >> 1, Y >> 1, 7)
      return soil[at < 0.3 ? 0 : at < 0.8 ? 1 : 2]
    })
    for (const [x, y, a, b] of [
      [0, 0, w, 3],
      [0, h - 3, w, 3],
      [0, 0, 3, h],
      [w - 3, 0, 3, h],
    ]) {
      R(g, x, y, a, b, WOOD[1])
      R(g, x, y, a > b ? a : 1, a > b ? 1 : b, snow ? '#ffffff' : WOOD[3])
    }
    for (const x of [0, w - 4])
      for (const y of [0, h - 4]) R(g, x, y, 4, 4, WOOD[0])
    if (snow)
      for (let i = 0; i < 26; i++)
        disc(
          g,
          6 + hash(i, 1, 5) * (w - 12),
          6 + Math.floor(hash(i, 2, 5) * 4) * row + hash(i, 3, 5) * 2,
          2 + hash(i, 4, 5) * 2,
          1,
          '#eef4fb',
        )
    return c
  })

/** A plant that has grown for so many days; its foot is two units above the edge. */
export const plant = (what: Vegetable, grown: number): Canvas =>
  once(`${what}${grown}`, () => {
    const [c, g] = mk(20, 24),
      x = 10,
      y = 21
    if (!grown) {
      for (const [a, b] of [
        [-3, 0],
        [0, -1],
        [3, 0.5],
      ])
        R(g, x + a, y + b, 1, 1, '#efcb62')
      return c
    }
    if (grown === 1) {
      line(g, x, y, x, y - 3, 1, LEAF[0])
      R(g, x - 2.5, y - 4, 2.5, 1.5, LEAF[2])
      R(g, x + 1, y - 4.5, 2.5, 1.5, LEAF[2])
      return outline(c)
    }
    GROWN[what](g, x, y, grown === DAYS, grown === DAYS ? 1 : 0.65)
    return outline(c)
  })

const GROWN: Record<
  Vegetable,
  (g: Ctx, x: number, y: number, ripe: boolean, s: number) => void
> = {
  tomatoes(g, x, y, ripe, s) {
    R(g, x, y - 18, 1, 19, WOOD[0])
    for (let i = 0; i < 9; i++)
      disc(
        g,
        x + (hash(i, 2) - 0.5) * 8 * s,
        y - 3 - i * 1.6 * s,
        2.5,
        2,
        LEAF[i % 2],
      )
    if (!ripe) return
    for (const [a, b] of [
      [-3, -5],
      [3, -8],
      [-2, -12],
      [2, -4],
    ]) {
      disc(g, x + a, y + b, 2, 2, RED)
      R(g, x + a - 1, y + b - 1, 1, 0.5, '#ffb09a')
    }
  },
  carrots(g, x, y, ripe, s) {
    if (ripe) {
      R(g, x - 2, y - 3, 4, 3, '#f08a30')
      R(g, x - 2, y - 3, 1, 3, '#ffb060')
    }
    for (let i = -3; i < 4; i++) {
      const top = y - (13 - Math.abs(i)) * s
      line(g, x, y - 2, x + i * 1.7 * s, top, 1, LEAF[(i + 4) % 2])
      R(g, x + i * 1.7 * s - 0.5, top, 1.5, 1.5, LEAF[2])
    }
  },
  lettuce(g, x, y, _, s) {
    disc(g, x, y - 3 * s, 7 * s, 4 * s, LEAF[0])
    disc(g, x, y - 4 * s, 5.5 * s, 3.5 * s, '#86c84e')
    disc(g, x - 1, y - 5 * s, 3.5 * s, 2.3 * s, '#b5e274')
    R(g, x - 1, y - 6 * s, 0.5, 4 * s, '#e0f6a8')
  },
  pumpkins(g, x, y, ripe, s) {
    disc(g, x - 5 * s, y - 4 * s, 4 * s, 2.5 * s, LEAF[1])
    disc(g, x + 5 * s, y - 5 * s, 4 * s, 2.5 * s, LEAF[0])
    disc(g, x, y - 5 * s, 7 * s, 5 * s, ripe ? '#d96f1e' : '#5f9a3a')
    disc(g, x - 1, y - 5.5 * s, 5 * s, 4.3 * s, ripe ? '#f08a30' : '#7ab548')
    disc(g, x - 1, y - 5.5 * s, 2 * s, 4.3 * s, ripe ? '#ffac54' : '#9fd05e')
    R(g, x - 1, y - 12 * s, 2, 3 * s, LEAF[0])
  },
}

/** A watering can that pours to the left. */
export const can = (): Canvas =>
  once('can', () => {
    const [c, g] = mk(26, 16)
    line(g, 13, 13, 5, 6, 1.5, '#4f9a5a')
    R(g, 2, 3.5, 3, 3.5, '#c3c9d2')
    R(g, 12, 6, 10, 9, '#4f9a5a')
    R(g, 12, 6, 10, 1, '#8cd08f')
    R(g, 20.5, 7, 1.5, 8, '#2f6a40')
    line(g, 14, 6, 16, 2, 1, '#2f6a40')
    line(g, 16, 2, 24, 6, 1, '#2f6a40')
    line(g, 24, 6, 22, 12, 1, '#2f6a40')
    return outline(c)
  })

export const drops = (step: number): Canvas =>
  once(`drops${step}`, () => {
    const [c, g] = mk(10, 18)
    for (let i = 0; i < 9; i++)
      R(
        g,
        1 + hash(i, 1, 9) * 7,
        ((i * 2 + step * 3) % 17) + 0.5,
        0.5,
        1.5,
        i % 3 ? '#8fd0f0' : '#d9f1fa',
      )
    return c
  })

/** The stall at the farm: boxes on a counter below a striped roof. */
export function stall(snow: boolean): Canvas {
  const [c, g] = mk(78, 64),
    x = 39,
    y = 63
  for (const i of [-32, 29]) {
    R(g, x + i, y - 52, 3, 52, WOOD[0])
    R(g, x + i, y - 52, 1, 52, WOOD[2])
  }
  R(g, x - 29, y - 40, 58, 22, '#5a3c26')
  pixels(g, x - 33, y - 22, 66, 22, (X, Y) =>
    X % 14 === 0
      ? '#7a4e33'
      : hash(X >> 1, Y >> 3, 2) < 0.2
        ? '#b07c48'
        : WOOD[2],
  )
  R(g, x - 35, y - 24, 70, 3, WOOD[2])
  R(g, x - 35, y - 24, 70, 1, '#ecc08a')
  const box = (at: number, fill: (left: number) => void) => {
    R(g, x + at - 7, y - 31, 15, 7, WOOD[0])
    fill(x + at)
    R(g, x + at - 7, y - 28, 15, 4, WOOD[3])
    R(g, x + at - 7, y - 26, 15, 0.5, WOOD[0])
  }
  box(-25, (m) => {
    for (let i = 0; i < 5; i++) {
      disc(g, m - 5 + i * 2.8, y - 30 - (i % 2), 2.2, 2, '#f08a30')
      line(g, m - 5 + i * 2.8, y - 32, m - 5.5 + i * 2.8, y - 36, 1, LEAF[1])
    }
  })
  box(-8, (m) => {
    for (let i = 0; i < 4; i++) {
      disc(g, m - 5 + i * 3.6, y - 31, 2.5, 2.5, LEAF[1])
      disc(g, m - 5.5 + i * 3.6, y - 31.5, 1.5, 1.5, '#b5e274')
    }
  })
  box(9, (m) => {
    for (let i = 0; i < 6; i++)
      disc(
        g,
        m - 5 + i * 2.3,
        y - 31 - (i % 2) * 1.5,
        1.8,
        2,
        i % 2 ? WHITE : '#f0cfa4',
      )
  })
  for (const i of [20, 25]) {
    R(g, x + i, y - 35, 4, 11, '#f4f8fa')
    R(g, x + i, y - 31, 4, 3, '#5a9be0')
    R(g, x + i + 1, y - 37, 2, 2, '#5a9be0')
  }
  for (let i = 0; i < 13; i += 0.5) {
    const a = 33 + i * 0.4
    for (let s = -a; s < a; s += 0.5) {
      const light = Math.floor((s / a + 1) * 5.5) % 2,
        low = i > 10
      R(
        g,
        x + s,
        y - 62 + i,
        0.5,
        0.5,
        snow && !low
          ? i < 1
            ? '#ffffff'
            : '#eef4fb'
          : light
            ? low
              ? '#dccfb6'
              : WHITE
            : low
              ? '#a82e22'
              : RED,
      )
    }
  }
  for (let k = 0; k < 11; k++)
    disc(g, x - 34.5 + k * 6.9, y - 49, 3.2, 2.5, k % 2 ? '#dccfb6' : '#a82e22')
  return outline(c, '#2f2a20')
}
