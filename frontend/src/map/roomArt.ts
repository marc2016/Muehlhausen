import { type Ctx, disc, hash, line, mix, noise, pixels, R, win } from './art'
import type { Detail, Flight, Interior, Room } from './interior'
import { SLOPE, WALL } from './interior'
import { themeOf } from './rooms'
import { FABRIC, PAPER, pick, STONE, WOOD } from './joinery'

/** Draws the walls, the floors and the small details of the rooms. */

const DARK = '#2b2428',
  STEEL = ['#5a5f68', '#8a8f98', '#c3c8ce'],
  GOLD = '#cda652'

/** What hangs on the wall: from its middle and its upper edge. */
type Hung = (g: Ctx, x: number, y: number, seed: number) => void

function frame(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  inside: string,
) {
  const c = pick(
    [...WOOD, [GOLD, '#e0ab42', '#f2d98a'], [DARK, DARK, '#4a4e59']],
    seed,
    31,
  )
  R(g, x - w / 2 - 1, y, w + 2, h + 2, c[1])
  R(g, x - w / 2 - 1, y, w + 2, 0.5, c[2])
  R(g, x - w / 2, y + 1, w, h, inside)
  R(g, x - w / 2 - 1, y + h + 2, w + 3, 0.5, 'rgba(30,18,30,.25)')
}
const board = (g: Ctx, x: number, y: number, w: number) => {
  R(g, x - w / 2, y, w, 2, WOOD[0][2])
  R(g, x - w / 2, y + 1.5, w, 0.5, WOOD[0][0])
}

const POSTERS: Record<string, Hung> = {
  space(g, x, y) {
    R(g, x - 7, y, 14, 18, '#1d2450')
    for (let i = 0; i < 12; i++)
      R(g, x - 6 + hash(i, 1) * 12, y + 1 + hash(i, 2) * 15, 0.5, 0.5, '#fff')
    disc(g, x + 2, y + 5, 2, 2, '#e98b4a')
    R(g, x - 2, y + 5, 8, 0.5, '#ffd24a')
    R(g, x - 4, y + 8, 3, 6, '#f4f2ea')
    R(g, x - 3.5, y + 7, 2, 1, '#d2452f')
    R(g, x - 3.5, y + 14, 2, 2, '#ffb040')
  },
  pirates(g, x, y) {
    R(g, x - 8, y + 1, 16, 14, '#e2c793')
    R(g, x - 8, y + 1, 16, 1, '#b9935c')
    disc(g, x - 3, y + 8, 3, 3, '#8fae4a')
    for (let i = 0; i < 5; i++)
      R(g, x - 1 + i * 1.5, y + 9 - (i % 2), 1, 0.5, '#8a4a2c')
    line(g, x + 5, y + 7, x + 7, y + 10, 0.5, '#d2452f')
    line(g, x + 7, y + 7, x + 5, y + 10, 0.5, '#d2452f')
  },
  dinosaurs(g, x, y) {
    R(g, x - 8, y, 16, 16, '#bfe0c8')
    R(g, x - 8, y + 12, 16, 4, '#8fae4a')
    R(g, x - 4, y + 6, 8, 5, '#3f7a4e')
    R(g, x + 3, y + 2, 2, 6, '#3f7a4e')
    R(g, x + 3, y + 1, 4, 2, '#3f7a4e')
    R(g, x + 5, y + 1.5, 0.5, 0.5, '#fff')
    R(g, x - 7, y + 8, 3, 1.5, '#3f7a4e')
    R(g, x - 3, y + 11, 1.5, 3, '#2f5a3a')
    R(g, x + 2, y + 11, 1.5, 3, '#2f5a3a')
  },
  horses(g, x, y) {
    R(g, x - 8, y, 16, 15, '#8fc4de')
    R(g, x - 8, y + 10, 16, 5, '#7cc24c')
    R(g, x - 4, y + 6, 7, 4, '#8a5631')
    R(g, x + 2, y + 2, 2, 5, '#8a5631')
    R(g, x + 3, y + 2, 3, 2, '#8a5631')
    R(g, x + 1, y + 2, 1, 5, '#4a2c1c')
    R(g, x - 5, y + 6, 1, 4, '#4a2c1c')
    for (const d of [-3.5, -1.5, 1, 2.5]) R(g, x + d, y + 10, 1, 3, '#6b3d2a')
  },
  football(g, x, y) {
    R(g, x - 7, y, 14, 18, '#3f8a45')
    R(g, x - 3, y + 2, 6, 7, '#ffd24a')
    R(g, x - 5, y + 2, 2, 3, '#ffd24a')
    R(g, x + 3, y + 2, 2, 3, '#ffd24a')
    R(g, x - 0.5, y + 4, 1, 4, DARK)
    disc(g, x - 0.5, y + 13, 2.5, 2.5, '#fff')
    R(g, x - 1, y + 12.5, 1.5, 1.5, DARK)
  },
  cars(g, x, y) {
    R(g, x - 8, y + 1, 16, 13, '#f2d98a')
    R(g, x - 6, y + 7, 12, 3, '#d2452f')
    R(g, x - 3, y + 4, 6, 3, '#d2452f')
    R(g, x - 2, y + 5, 4, 2, '#8fb9cf')
    disc(g, x - 4, y + 10, 1, 1, DARK)
    disc(g, x + 3, y + 10, 1, 1, DARK)
    R(g, x - 8, y + 11.5, 16, 0.5, '#8a8f98')
  },
  flowers(g, x, y) {
    R(g, x - 7, y, 14, 17, '#fbe6ee')
    for (const [a, b, c] of [
      [-4, 5, '#d2608e'],
      [1, 3, '#ffd24a'],
      [4, 7, '#b0a0d0'],
    ] as const) {
      line(g, x + a, y + b, x, y + 15, 0.5, '#4f8f3e')
      disc(g, x + a - 0.5, y + b, 2, 2, c)
      R(g, x + a - 0.5, y + b, 1, 1, '#fff')
    }
  },
  castle(g, x, y) {
    R(g, x - 8, y, 16, 16, '#c9b8e8')
    R(g, x - 5, y + 7, 10, 7, '#f4ead2')
    for (const d of [-7, 3]) {
      R(g, x + d, y + 5, 4, 9, '#fff8ea')
      for (let i = 0; i < 4; i++)
        R(g, x + d + 1.5 - i * 0.5, y + 1 + i, 1 + i, 1, '#d2608e')
    }
    R(g, x - 1.5, y + 10, 3, 4, '#8a5631')
    R(g, x - 8, y + 14, 16, 2, '#8fae4a')
  },
}

const HUNG: Record<string, Hung> = {
  poster: (g, x, y, seed) => POSTERS[themeOf(seed - (seed % 1))](g, x, y, seed),
  landscape(g, x, y, s) {
    const evening = hash(s, 1) < 0.4
    frame(g, x, y, 17, 11, s, evening ? '#f0a86a' : '#9ccbe0')
    R(g, x - 8.5, y + 7, 17, 5, '#5da544')
    for (let i = 0; i < 9; i++)
      R(g, x - 8 + i, y + 7 - Math.sin(i / 2.6) * 3, 1, 4, '#3f7a4e')
    disc(g, x + 5, y + 3, 1, 1, evening ? '#d2452f' : '#ffd24a')
    if (hash(s, 2) < 0.5) {
      // The mill of the village
      R(g, x + 1, y + 6, 4, 3, '#b7664c')
      R(g, x, y + 5, 6, 1.5, '#4c5362')
      disc(g, x, y + 8, 1.5, 1.5, WOOD[0][0])
    }
  },
  portrait(g, x, y, s) {
    frame(g, x, y, 11, 15, s, pick(['#4a3a34', '#3f4a3c', '#35445a'], s, 32))
    const hair = pick(['#2e2a2c', '#d8d4cc', '#8a4a2c', '#cda652'], s, 33)
    disc(g, x - 0.5, y + 6, 3, 3.5, hair)
    disc(
      g,
      x - 0.5,
      y + 7,
      2,
      2.5,
      pick(['#e8b890', '#d99a72', '#a86a48'], s, 34),
    )
    R(g, x - 4, y + 11, 8, 5, pick(FABRIC, s, 35)[0])
    R(g, x - 1, y + 10.5, 2, 2, '#f4f2ea')
  },
  photos(g, x, y, s) {
    for (const [i, [a, b, w, h]] of [
      [-6, 0, 6, 5],
      [2, 1, 5, 7],
      [-6, 8, 5, 7],
      [2, 11, 6, 5],
    ].entries()) {
      frame(g, x + a + 1, y + b, w, h, s + i, '#cfe2ea')
      R(g, x + a - 0.5, y + b + h - 1, 3, 1.5, pick(FABRIC, s, i)[1])
      disc(g, x + a + 0.5, y + b + h - 2.5, 1, 1, '#d99a72')
    }
  },
  abstract(g, x, y, s) {
    frame(g, x, y, 14, 14, s, '#f4f0e4')
    for (let i = 0; i < 6; i++)
      R(
        g,
        x - 7 + hash(s, i) * 9,
        y + 1 + hash(s, i + 9) * 9,
        2 + hash(s, i + 20) * 4,
        2 + hash(s, i + 30) * 4,
        pick([...FABRIC, [GOLD, '#ffd24a', '#ffd24a']], s, i + 40)[1],
      )
  },
  flower(g, x, y, s) {
    frame(g, x, y, 11, 14, s, '#eef0e2')
    line(g, x, y + 14, x, y + 6, 0.5, '#4f8f3e')
    R(g, x - 3, y + 10, 3, 1, '#5da544')
    const c = pick(['#e0563f', '#d2608e', '#5f87b8', '#ffb040'], s, 36)
    for (const [a, b] of [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2],
    ])
      disc(g, x + a - 0.5, y + 5 + b, 1, 1, c)
    disc(g, x - 0.5, y + 5, 0.5, 0.5, '#ffd24a')
  },
  shelf(g, x, y, s) {
    board(g, x, y + 12, 20)
    for (let i = 0; i < 4; i++) {
      const k = Math.floor(hash(s, i, 37) * 5),
        X = x - 9 + i * 5
      if (k === 0) {
        R(g, X, y + 8, 4, 4, '#c97248')
        disc(g, X + 1.5, y + 6, 1.5, 2, '#5da544')
      } else if (k === 1) {
        R(g, X, y + 5, 1.5, 7, '#b04a46')
        R(g, X + 1.5, y + 6, 1.5, 6, '#466c9c')
      } else if (k === 2) {
        R(g, X, y + 9, 3, 3, '#8fb9cf')
        R(g, X + 3, y + 10, 1, 1, '#8fb9cf')
      } else if (k === 3) {
        R(g, X + 1, y + 6, 1, 6, '#f4ead2')
        R(g, X + 1, y + 5, 1, 1, '#ffb040')
      } else {
        disc(g, X + 1, y + 10, 1.5, 1.5, '#b98550')
        disc(g, X + 1, y + 7.5, 1, 1, '#b98550')
      }
    }
  },
  clock(g, x, y, s) {
    const c = pick([...FABRIC, WOOD[1], STEEL], s, 38)
    disc(g, x - 0.5, y + 6, 6, 6, c[1])
    disc(g, x - 0.5, y + 6, 5, 5, '#fffaf0')
    for (const [a, b] of [
      [0, -4],
      [4, 0],
      [0, 4],
      [-4, 0],
    ])
      R(g, x - 0.25 + a, y + 6 + b, 0.5, 0.5, DARK)
    line(g, x, y + 6, x, y + 2.5, 0.5, DARK)
    line(g, x, y + 6, x + 2.5, y + 7, 0.5, DARK)
  },
  mirror(g, x, y, s) {
    const c = pick([...WOOD, [GOLD, GOLD, '#f2d98a']], s, 39)
    disc(g, x - 0.5, y + 8, 6, 8, c[1])
    disc(g, x - 0.5, y + 8, 5, 7, '#b9d8e6')
    line(g, x - 3, y + 11, x + 2, y + 4, 1, '#eaf6fb')
  },
  keys(g, x, y) {
    board(g, x, y + 5, 14)
    for (let i = 0; i < 4; i++) {
      disc(g, x - 5.5 + i * 3.5, y + 9, 0.5, 0.5, [GOLD, STEEL[2]][i % 2])
      R(g, x - 5.5 + i * 3.5, y + 10, 0.5, 3, [GOLD, STEEL[2]][i % 2])
    }
  },
  barometer(g, x, y) {
    R(g, x - 2, y, 4, 17, WOOD[1][1])
    disc(g, x - 0.5, y + 11, 4, 4, WOOD[1][2])
    disc(g, x - 0.5, y + 11, 3, 3, '#fffaf0')
    line(g, x, y + 11, x + 1.5, y + 9, 0.5, '#d2452f')
    R(g, x - 0.5, y + 1, 1, 5, '#d2452f')
  },
  plates(g, x, y, s) {
    for (const [i, [a, b]] of [
      [-6, 2],
      [4, 0],
      [-2, 11],
      [7, 10],
    ].entries()) {
      disc(g, x + a, y + b + 2, 3, 3, '#f7f7f2')
      disc(g, x + a, y + b + 2, 1.5, 1.5, pick(FABRIC, s, i + 41)[2])
    }
  },
  calendar(g, x, y, s) {
    R(g, x - 6, y, 12, 17, '#fffaf0')
    R(g, x - 5, y + 1, 10, 7, pick(['#9ccbe0', '#f0a86a', '#7cc24c'], s, 42))
    R(g, x - 5, y + 5, 10, 3, '#4f8f3e')
    for (let i = 0; i < 20; i++)
      R(
        g,
        x - 5 + (i % 5) * 2,
        y + 10 + ((i / 5) | 0) * 1.5,
        1,
        0.5,
        i === 11 ? '#d2452f' : STEEL[1],
      )
  },
  spoons(g, x, y) {
    R(g, x - 9, y + 2, 18, 1, STEEL[1])
    R(g, x - 8, y + 3, 1, 9, WOOD[0][2])
    disc(g, x - 8, y + 13, 1, 1.5, WOOD[0][2])
    R(g, x - 4, y + 3, 1, 8, STEEL[2])
    disc(g, x - 4, y + 12, 2, 1.5, STEEL[2])
    R(g, x, y + 3, 1, 7, DARK)
    disc(g, x, y + 13, 3, 3, DARK)
    R(g, x + 5, y + 3, 1, 6, WOOD[0][0])
    R(g, x + 4, y + 9, 3, 6, STEEL[2])
  },
  spices(g, x, y) {
    board(g, x, y + 7, 18)
    board(g, x, y + 15, 18)
    for (let i = 0; i < 12; i++) {
      const X = x - 8 + (i % 6) * 2.8,
        Y = y + (i < 6 ? 3 : 11)
      R(
        g,
        X,
        Y,
        2,
        4,
        ['#d2452f', '#8fae4a', '#e9a13c', '#6b4a2a'][(i * 7) % 4],
      )
      R(g, X, Y, 2, 1, STEEL[2])
    }
  },
  cups(g, x, y, s) {
    board(g, x, y + 2, 18)
    for (let i = 0; i < 4; i++) {
      const c = pick(FABRIC, s, i + 43)
      R(g, x - 7 + i * 4.5, y + 5, 3, 4, c[2])
      R(g, x - 4.5 + i * 4.5, y + 6, 1, 1.5, c[1])
      R(g, x - 6 + i * 4.5, y + 3.5, 0.5, 2, STEEL[1])
    }
  },
  antlers(g, x, y) {
    disc(g, x - 0.5, y + 12, 3, 4, WOOD[1][1])
    for (const d of [-1, 1]) {
      line(g, x + d, y + 10, x + d * 7, y + 4, 1, '#d8c49a')
      line(g, x + d * 7, y + 4, x + d * 6, y, 1, '#d8c49a')
      line(g, x + d * 4, y + 7, x + d * 3, y + 2, 1, '#d8c49a')
    }
    disc(g, x - 0.5, y + 11, 1.5, 1.5, '#f4ead2')
  },
  map(g, x, y) {
    frame(g, x, y, 18, 14, 2, '#dfe8c0')
    // Mühlhausen with its stream and its streets
    for (let i = 0; i < 18; i++)
      R(
        g,
        x - 9 + i,
        y + 7 + Math.round(Math.sin(i / 2.5) * 2),
        1,
        1,
        '#5f9ac9',
      )
    line(g, x - 8, y + 3, x + 8, y + 12, 0.5, '#fff')
    line(g, x - 1, y + 1, x + 2, y + 14, 0.5, '#e9a13c')
    for (let i = 0; i < 9; i++)
      R(g, x - 6 + hash(i, 3) * 12, y + 3 + hash(i, 4) * 9, 1, 1, '#b7664c')
  },
  candles(g, x, y) {
    for (const d of [-5, 5]) {
      R(g, x + d - 0.5, y + 4, 1, 7, '#f4ead2')
      R(g, x + d - 0.5, y + 2, 1, 2, '#ffb040')
      R(g, x + d - 2, y + 11, 4, 1, GOLD)
      R(g, x + d - 0.5, y + 12, 1, 4, GOLD)
    }
  },
  heart(g, x, y, s) {
    const c = pick(FABRIC, s, 44)[2]
    for (let j = 0; j < 9; j++) {
      const w = j < 3 ? 10 : 10 - (j - 2) * 1.6
      R(g, x - w / 2, y + 3 + j, w, 1, c)
    }
    R(g, x - 0.5, y + 3, 1, 1.5, 'rgba(0,0,0,.25)')
    R(g, x - 0.25, y, 0.5, 3, STEEL[0])
  },
  dreamcatcher(g, x, y) {
    for (let a = 0; a < 30; a++)
      R(
        g,
        x + Math.cos(a / 4.8) * 5,
        y + 5 + Math.sin(a / 4.8) * 5,
        1,
        1,
        '#a5632f',
      )
    line(g, x - 4, y + 3, x + 4, y + 7, 0.5, '#f4ead2')
    line(g, x - 4, y + 7, x + 4, y + 3, 0.5, '#f4ead2')
    line(g, x, y, x, y + 10, 0.5, '#f4ead2')
    for (const d of [-4, 0, 4]) {
      R(g, x + d, y + 10, 0.5, 4, '#f4ead2')
      R(g, x + d - 0.5, y + 14, 1.5, 4, d ? '#8fb9cf' : '#d2608e')
    }
  },
  embroidery(g, x, y, s) {
    frame(g, x, y, 15, 11, s, '#f4ead2')
    for (let i = 0; i < 7; i++) {
      R(g, x - 7 + i * 2, y + 2, 1, 1, '#d2452f')
      R(g, x - 7 + i * 2, y + 10, 1, 1, '#d2452f')
    }
    // A house with a tree
    R(g, x - 3, y + 6, 4, 3, '#466c9c')
    R(g, x - 4, y + 5, 6, 1, '#466c9c')
    R(g, x - 2, y + 4, 2, 1, '#466c9c')
    R(g, x + 4, y + 5, 2, 2, '#4f8f3e')
    R(g, x + 4.5, y + 7, 1, 2, '#4f8f3e')
  },
  bunting(g, x, y) {
    for (let i = 0; i < 6; i++) {
      const X = x - 12 + i * 4,
        Y = y + 1 + Math.round(4 - (i - 2.5) ** 2 * 0.6)
      for (let j = 0; j < 4; j++)
        R(g, X + j * 0.5, Y + j, 4 - j, 1, pick(FABRIC, i, 45)[2])
      R(g, X, Y - 0.5, 4, 0.5, '#fff')
    }
  },
  letters(g, x, y, s) {
    for (let i = 0; i < 4; i++) {
      const c = ['#d2452f', '#ffd24a', '#5f9ac9', '#5da544'][(i + s) % 4],
        X = x - 9 + i * 5,
        Y = y + 3 + (i % 2) * 2
      R(g, X, Y, 4, 5, c)
      R(g, X + 1, Y + 1, 2, 1, '#fff')
      R(g, X + 1, Y + 2.5, 1 + (i % 2), 1, '#fff')
    }
  },
  stars(g, x, y) {
    for (let i = 0; i < 7; i++) {
      const X = x - 9 + hash(i, 5) * 18,
        Y = y + hash(i, 6) * 15
      R(g, X - 1, Y, 3, 1, '#ffd24a')
      R(g, X, Y - 1, 1, 3, '#ffd24a')
    }
    disc(g, x + 2, y + 6, 3, 3, '#ffe695')
    disc(g, x + 3.5, y + 5, 2.5, 2.5, '#e8dcc4')
  },
  drawings(g, x, y, s) {
    for (const [i, [a, b]] of [
      [-9, 0],
      [1, 2],
      [-6, 10],
    ].entries()) {
      R(g, x + a, y + b, 8, 7, '#fff')
      const k = (i + s) % 3
      if (k === 0) {
        R(g, x + a + 2, y + b + 3, 3, 3, '#d2452f')
        R(g, x + a + 1.5, y + b + 2, 4, 1, '#466c9c')
      } else if (k === 1) {
        disc(g, x + a + 5, y + b + 2, 1, 1, '#ffd24a')
        R(g, x + a + 1, y + b + 5, 6, 1, '#5da544')
      } else {
        disc(g, x + a + 3, y + b + 2, 1, 1, '#d99a72')
        R(g, x + a + 3, y + b + 3, 1, 3, '#d2608e')
      }
    }
  },
  towel(g, x, y, s) {
    const c = pick(FABRIC, s, 46)
    R(g, x - 6, y + 3, 12, 1, STEEL[1])
    R(g, x - 5, y + 3, 10, 13, c[2])
    R(g, x - 5, y + 12, 10, 1.5, c[1])
    R(g, x - 5, y + 3, 1, 13, c[1])
  },
  fish(g, x, y) {
    for (const [a, b, c] of [
      [-5, 3, '#f08a3c'],
      [3, 8, '#5f9ac9'],
      [-4, 14, '#ffd24a'],
    ] as const) {
      disc(g, x + a, y + b, 3, 1.5, c)
      R(g, x + a + 3, y + b - 1.5, 2, 4, c)
      R(g, x + a - 2, y + b - 0.5, 0.5, 0.5, DARK)
    }
  },
  certificate(g, x, y, s) {
    frame(g, x, y, 15, 11, s, '#fffaf0')
    R(g, x - 4, y + 3, 8, 1, DARK)
    for (const d of [5.5, 7.5]) R(g, x - 5, y + d, 10, 0.5, STEEL[1])
    disc(g, x + 4, y + 9.5, 1, 1, '#d2452f')
  },
  notes(g, x, y) {
    R(g, x - 10, y, 20, 15, WOOD[0][1])
    R(g, x - 9, y + 1, 18, 13, '#c99a60')
    for (const [i, [a, b]] of [
      [-8, 2],
      [-2, 3],
      [4, 2],
      [-6, 8],
      [1, 9],
    ].entries()) {
      R(
        g,
        x + a,
        y + b,
        4,
        4,
        ['#fff6a8', '#fff', '#f0b8cc', '#bfe0c8', '#fff'][i],
      )
      R(g, x + a + 1.5, y + b, 1, 1, '#d2452f')
    }
  },
  records(g, x, y, s) {
    for (const [i, [a, b]] of [
      [-8, 0],
      [1, 0],
      [-8, 9],
      [1, 9],
    ].entries()) {
      R(g, x + a, y + b, 8, 8, pick(FABRIC, s, i + 47)[1])
      disc(g, x + a + 3.5, y + b + 4, 2.5, 2.5, i % 2 ? '#f4ead2' : DARK)
      disc(g, x + a + 3.5, y + b + 4, 0.5, 0.5, '#ffd24a')
    }
  },
  notes_music(g, x, y) {
    for (let i = 0; i < 5; i++) R(g, x - 10, y + 4 + i * 2, 20, 0.5, DARK)
    for (const [a, b] of [
      [-7, 9],
      [-2, 7],
      [3, 11],
      [7, 5],
    ]) {
      disc(g, x + a, y + b, 1, 1, DARK)
      R(g, x + a + 1.5, y + b - 6, 0.5, 6, DARK)
    }
  },
  guitar_wall(g, x, y) {
    R(g, x - 0.5, y, 1, 10, WOOD[1][0])
    disc(g, x - 0.5, y + 10, 2.5, 2, '#b04a46')
    disc(g, x - 0.5, y + 15, 3.5, 3, '#b04a46')
    disc(g, x - 0.5, y + 12.5, 1, 1, DARK)
  },
  fabric(g, x, y, s) {
    R(g, x - 9, y + 1, 18, 1, WOOD[0][1])
    for (let i = 0; i < 4; i++) {
      const c = pick(FABRIC, s, i + 51)
      R(g, x - 8 + i * 4.2, y + 2, 3.5, 12 + (i % 2) * 3, c[2])
      for (let j = 2; j < 12; j += 3)
        R(g, x - 7.5 + i * 4.2, y + 2 + j, 2.5, 1, c[1])
    }
  },
  pennants(g, x, y) {
    R(g, x - 12, y + 1, 24, 0.5, WOOD[0][0])
    for (const [i, c] of ['#2f6b4a', '#d9483a', '#3f6fa8'].entries())
      for (let j = 0; j < 10; j += 0.5) {
        const half = 3 - j * 0.28
        R(
          g,
          x - 8 + i * 8 - half,
          y + 1.5 + j,
          half * 2,
          0.5,
          j > 3 && j < 5 ? '#fff8ea' : c,
        )
      }
  },
  jersey(g, x, y, s) {
    const [c, number] = hash(s, 71) < 0.5 ? ['#2f6b4a', 7] : ['#d9483a', 10]
    R(g, x - 8, y, 16, 17, WOOD[0][0])
    R(g, x - 7, y + 1, 14, 15, '#f4f2ea')
    R(g, x - 6, y + 3, 12, 3.5, c as string)
    R(g, x - 4, y + 3, 8, 11, c as string)
    R(g, x - 1.5, y + 3, 3, 1, '#f4f2ea')
    if (number === 7) {
      R(g, x - 1.5, y + 7, 3, 1, '#fff')
      R(g, x + 0.5, y + 7, 1, 5, '#fff')
    } else {
      R(g, x - 2, y + 7, 1, 5, '#fff')
      R(g, x, y + 7, 2.5, 5, '#fff')
      R(g, x + 0.75, y + 8, 1, 3, c as string)
    }
  },
  tactics(g, x, y) {
    R(g, x - 12, y, 24, 17, '#c9ced6')
    R(g, x - 11, y + 1, 22, 15, '#4f9a5c')
    R(g, x - 10, y + 2, 20, 0.5, '#fff')
    R(g, x - 10, y + 14.5, 20, 0.5, '#fff')
    R(g, x - 0.25, y + 2, 0.5, 13, '#fff')
    for (const [a, b] of [
      [-8, 8],
      [-5, 5],
      [-5, 11],
      [-2, 8],
    ]) {
      disc(g, x + a, y + b, 1, 1, '#d9483a')
      disc(g, x - a, y + b, 1, 1, '#ffd24a')
    }
  },
  medals(g, x, y) {
    board(g, x, y + 8, 18)
    for (const d of [-6, 1]) {
      R(g, x + d, y + 2, 5, 3, '#e0ab42')
      R(g, x + d + 1.5, y + 5, 2, 2, '#b9862c')
      R(g, x + d + 0.5, y + 7, 4, 1, '#8a6a2c')
    }
    for (const d of [-7, -2, 3]) {
      R(g, x + d, y + 10, 2, 4, '#466c9c')
      disc(g, x + d + 0.5, y + 15, 1.5, 1.5, d < 0 ? '#ffd24a' : STEEL[2])
    }
  },
  tools(g, x, y) {
    R(g, x - 10, y, 20, 18, '#b98f58')
    for (let i = 0; i < 40; i++)
      R(
        g,
        x - 9 + (i % 8) * 2.5,
        y + 1.5 + ((i / 8) | 0) * 3.5,
        0.5,
        0.5,
        '#7a5a34',
      )
    R(g, x - 8, y + 2, 1.5, 9, WOOD[1][2])
    R(g, x - 9.5, y + 2, 5, 2.5, STEEL[0])
    R(g, x - 2, y + 2, 1, 10, STEEL[2])
    R(g, x - 2.5, y + 9, 2, 5, '#d2452f')
    line(g, x + 2, y + 2, x + 6, y + 13, 1, '#466c9c')
    line(g, x + 6, y + 2, x + 2, y + 13, 1, '#466c9c')
    R(g, x + 8, y + 3, 1, 11, STEEL[1])
  },
  saws(g, x, y) {
    R(g, x - 9, y + 3, 13, 3, STEEL[2])
    for (let i = 0; i < 12; i += 2) R(g, x - 9 + i, y + 6, 1, 1, STEEL[2])
    R(g, x + 4, y + 2, 5, 6, WOOD[0][1])
    R(g, x + 5.5, y + 4, 2, 2, DARK)
    disc(g, x - 3, y + 13, 4, 4, STEEL[1])
    disc(g, x - 3, y + 13, 1, 1, DARK)
  },
  brooms(g, x, y) {
    R(g, x - 5, y + 1, 1, 20, WOOD[0][2])
    R(g, x - 7, y + 21, 5, 6, '#d9ad4a')
    R(g, x + 1, y + 1, 1, 18, WOOD[0][1])
    R(g, x - 1, y + 19, 5, 5, '#b04a46')
    R(g, x + 6, y + 5, 1, 9, STEEL[1])
    R(g, x + 4.5, y + 14, 4, 4, '#466c9c')
  },
  cobweb(g, x, y) {
    const c = 'rgba(235,235,240,.55)'
    for (const [a, b] of [
      [14, 0],
      [12, 7],
      [7, 12],
      [0, 14],
    ])
      line(g, x - 7, y - 6, x - 7 + a, y - 6 + b, 0.5, c)
    for (const s of [5, 9, 12]) {
      line(g, x - 7 + s, y - 6, x - 7 + s * 0.85, y - 6 + s * 0.5, 0.5, c)
      line(
        g,
        x - 7 + s * 0.85,
        y - 6 + s * 0.5,
        x - 7 + s * 0.5,
        y - 6 + s * 0.85,
        0.5,
        c,
      )
      line(g, x - 7 + s * 0.5, y - 6 + s * 0.85, x - 7, y - 6 + s, 0.5, c)
    }
    R(g, x + 1, y + 3, 1.5, 1.5, DARK)
    R(g, x + 1.5, y - 4, 0.5, 7, c)
  },
  old_picture(g, x, y, s) {
    frame(g, x, y + 2, 13, 11, s, '#8a7a5a')
    R(g, x - 6, y + 9, 12, 4, '#6a5a3c')
    R(g, x - 2, y + 6, 4, 4, '#4a3a2a')
    line(g, x + 2, y + 3, x + 6, y + 9, 0.5, '#d8d0b8')
  },
  sledge(g, x, y) {
    for (const d of [3, 6.5, 10]) R(g, x - 9, y + d, 18, 2, WOOD[0][2])
    line(g, x - 11, y + 2, x + 8, y + 2, 1, '#b04a46')
    line(g, x - 11, y + 13, x + 8, y + 13, 1, '#b04a46')
    line(g, x - 11, y + 2, x - 11, y + 13, 1, '#b04a46')
  },
  horseshoe(g, x, y) {
    for (let a = -3; a <= 21; a++)
      R(
        g,
        x + Math.cos(a / 5.7) * 4,
        y + 5 + Math.sin(a / 5.7) * 5,
        2,
        1.5,
        STEEL[1],
      )
    R(g, x - 3, y + 4, 0.5, 0.5, DARK)
    R(g, x + 4.5, y + 4, 0.5, 0.5, DARK)
  },
  signal(g, x, y) {
    R(g, x - 0.5, y, 1.5, 22, STEEL[1])
    R(g, x, y + 1, 10, 3, '#d2452f')
    R(g, x + 1, y + 2, 8, 1, '#fff')
    disc(g, x - 2, y + 2.5, 1, 1, '#7cc24c')
    R(g, x - 3, y + 21, 6, 1, STEEL[0])
  },
  rail_poster(g, x, y) {
    R(g, x - 8, y, 16, 17, '#f0cd8a')
    R(g, x - 8, y + 11, 16, 6, '#8fae4a')
    R(g, x - 5, y + 5, 10, 7, '#35557f')
    R(g, x - 4, y + 6, 3, 3, '#cfe2ea')
    R(g, x + 1, y + 6, 3, 3, '#cfe2ea')
    R(g, x - 1, y + 10, 2, 1, '#ffe695')
    line(g, x - 2, y + 12, x - 6, y + 17, 0.5, DARK)
    line(g, x + 2, y + 12, x + 6, y + 17, 0.5, DARK)
  },
  string_lights(g, x, y) {
    for (let i = 0; i < 24; i++)
      R(
        g,
        x - 12 + i,
        y + 2 + Math.round(4 * Math.sin((i / 24) * Math.PI)),
        1,
        0.5,
        DARK,
      )
    for (let i = 1; i < 24; i += 4) {
      const Y = y + 2.5 + Math.round(4 * Math.sin((i / 24) * Math.PI))
      disc(g, x - 12 + i, Y + 1, 1.5, 1.5, 'rgba(255,220,120,.35)')
      R(
        g,
        x - 12 + i,
        Y,
        1,
        2,
        ['#ffd24a', '#ff8a6a', '#8fe08a', '#8fc4ff'][(i >> 2) % 4],
      )
    }
  },
  skateboard(g, x, y, s) {
    R(g, x - 3, y + 1, 6, 17, pick(FABRIC, s, 52)[1])
    R(g, x - 2, y, 4, 19, pick(FABRIC, s, 52)[1])
    R(g, x - 1, y + 5, 2, 8, '#ffd24a')
    for (const d of [3, 14])
      for (const e of [-4, 3]) R(g, x + e, y + d, 1, 2, '#fff')
  },
  pipes(g, x, y, s) {
    const c = hash(s, 1) < 0.5 ? ['#8a4a2c', '#c07a4a'] : [STEEL[1], STEEL[2]]
    for (const d of [0, 5]) {
      R(g, x - 11, y - 3 + d, 22, 2.5, c[0])
      R(g, x - 11, y - 3 + d, 22, 0.5, c[1])
    }
    R(g, x + 3, y + 3, 2.5, 30, c[0])
    R(g, x + 3, y + 3, 0.5, 30, c[1])
    disc(g, x + 4, y + 14, 2.5, 2.5, '#d2452f')
    disc(g, x + 4, y + 14, 1, 1, c[0])
  },
  meter(g, x, y) {
    R(g, x - 6, y, 12, 17, '#dfe3e2')
    R(g, x - 6, y, 12, 1, '#fff')
    R(g, x - 4, y + 3, 8, 3, DARK)
    for (let i = 0; i < 4; i++)
      R(g, x - 3.5 + i * 2, y + 3.5, 1, 2, i === 3 ? '#d2452f' : '#fff')
    disc(g, x - 0.5, y + 11, 3, 3, STEEL[2])
    R(g, x - 1, y + 10.5, 3, 0.5, '#d2452f')
  },
  onions(g, x, y) {
    R(g, x - 10, y, 20, 1, WOOD[1][1])
    for (const d of [-7, 0, 7]) {
      R(g, x + d, y + 1, 0.5, 15, '#b9a06a')
      for (let i = 0; i < 4; i++)
        disc(
          g,
          x + d + (i % 2 ? 1 : -1.5),
          y + 5 + i * 3,
          1.5,
          1.5,
          d ? '#d9964a' : '#f4f2ea',
        )
    }
  },
  sausages(g, x, y) {
    R(g, x - 10, y, 20, 1, WOOD[1][1])
    for (const [i, d] of [-8, -3, 2, 7].entries()) {
      R(g, x + d + 0.5, y + 1, 0.5, 2, '#f4ead2')
      R(g, x + d, y + 3, 2, i % 2 ? 11 : 8, '#8f3a2c')
      R(g, x + d, y + 3, 0.5, i % 2 ? 11 : 8, '#c2664a')
    }
  },
  darts(g, x, y) {
    disc(g, x - 0.5, y + 9, 9, 9, DARK)
    for (const [s, c] of [
      [7.5, '#f4ead2'],
      [5.5, '#d2452f'],
      [4.5, '#f4ead2'],
      [2, '#3f8a45'],
      [0.5, '#d2452f'],
    ] as const)
      disc(g, x - 0.5, y + 9, s, s, c)
    for (let a = 0; a < 5; a++)
      line(
        g,
        x - Math.cos(a * 0.63) * 7,
        y + 9 - Math.sin(a * 0.63) * 7,
        x + Math.cos(a * 0.63) * 7,
        y + 9 + Math.sin(a * 0.63) * 7,
        0.5,
        DARK,
      )
    line(g, x + 2, y + 7, x + 6, y + 4, 0.5, '#ffd24a')
    R(g, x + 5.5, y + 2.5, 2, 2, '#5f9ac9')
  },
  neon(g, x, y) {
    R(g, x - 11, y + 2, 22, 13, '#26213c')
    R(g, x - 8, y + 4, 6, 8, 'rgba(255,190,70,.3)')
    for (const [a, b, w, h] of [
      [-7, 5, 4, 0.5],
      [-7, 11, 4, 0.5],
      [-7, 5, 0.5, 6],
      [-3.5, 5, 0.5, 6],
      [-3, 7, 2, 0.5],
      [-3, 9.5, 2, 0.5],
      [-1.5, 7, 0.5, 3],
    ])
      R(g, x + a, y + b, w, h, '#ffc94d')
    R(g, x - 7, y + 3.5, 4, 1.5, '#fff')
    for (let i = 0; i < 3; i++)
      line(
        g,
        x + 3 + i * 2.5,
        y + 5,
        x + 2 + i * 2.5,
        y + 12,
        0.5,
        ['#ff6ab0', '#6ad8ff', '#8fff9a'][i],
      )
  },
  mugs(g, x, y) {
    board(g, x, y + 9, 20)
    for (const d of [-9, -4, 1, 6]) {
      R(g, x + d, y + 4, 3, 5, d % 2 ? '#c6c0b2' : '#9a9488')
      R(g, x + d, y + 3, 3, 1, STEEL[2])
      R(g, x + d + 3, y + 5, 1, 2.5, STEEL[1])
      R(g, x + d + 1, y + 6, 1, 1.5, '#466c9c')
    }
  },
  fire_sign(g, x, y) {
    R(g, x - 7, y, 14, 15, '#c8281f')
    for (let j = 0; j < 4; j++)
      R(g, x - 6 + j * 1.5, y + 15 + j, 12 - j * 3, 1, '#c8281f')
    R(g, x - 6, y + 1, 12, 13, '#fff')
    R(g, x - 5, y + 2, 10, 11, '#c8281f')
    // A flame above crossed axes
    R(g, x - 1, y + 3, 2, 5, '#ffd24a')
    R(g, x - 2, y + 5, 4, 3, '#ffb040')
    line(g, x - 4, y + 12, x + 3, y + 8, 0.5, '#fff')
    line(g, x + 3, y + 12, x - 4, y + 8, 0.5, '#fff')
  },
  axes(g, x, y) {
    for (const d of [-5, 3]) {
      R(g, x + d, y + 1, 1.5, 17, WOOD[0][2])
      R(g, x + d - 3, y + 2, 5, 4, '#c8281f')
      R(g, x + d - 4, y + 1.5, 1.5, 5, STEEL[2])
    }
  },
  ladder_wall(g, x, y) {
    R(g, x - 11, y + 5, 22, 1, STEEL[2])
    R(g, x - 11, y + 11, 22, 1, STEEL[2])
    for (let i = 0; i < 6; i++) R(g, x - 10 + i * 4, y + 5, 1, 7, STEEL[1])
  },
  extinguisher(g, x, y) {
    R(g, x - 2, y + 8, 5, 12, '#c8281f')
    R(g, x - 2, y + 8, 1, 12, '#e8564a')
    R(g, x - 1, y + 5, 3, 3, DARK)
    line(g, x + 2, y + 6, x + 4, y + 13, 1, DARK)
    R(g, x - 1, y + 12, 3, 3, '#fff')
  },
  whiteboard(g, x, y) {
    R(g, x - 12, y, 24, 17, STEEL[2])
    R(g, x - 11, y + 1, 22, 14, '#fff')
    line(g, x - 9, y + 4, x - 1, y + 4, 0.5, '#35557f')
    line(g, x - 9, y + 7, x - 3, y + 7, 0.5, '#35557f')
    R(g, x + 2, y + 6, 6, 5, '#d2452f')
    R(g, x + 3, y + 7, 4, 3, '#fff')
    line(g, x - 8, y + 12, x + 1, y + 9, 0.5, '#3f8a45')
    R(g, x - 5, y + 15, 4, 1, '#d2452f')
  },
  cross(g, x, y) {
    R(g, x - 1.5, y - 2, 3, 22, WOOD[0][1])
    R(g, x - 7, y + 4, 14, 3, WOOD[0][1])
    R(g, x - 1.5, y - 2, 0.5, 22, WOOD[0][2])
    R(g, x - 7, y + 4, 14, 0.5, WOOD[0][2])
  },
  stained_glass(g, x, y, s) {
    for (let j = 0; j < 6; j++)
      R(g, x - 3 - j * 0.9, y - 4 + j, 6 + j * 1.8, 1, DARK)
    R(g, x - 8, y + 2, 16, 20, DARK)
    const c = ['#d2452f', '#ffd24a', '#466c9c', '#5da544', '#b0a0d0', '#f08a3c']
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 4; i++)
        R(
          g,
          x - 7 + i * 3.6,
          y + 2.5 + j * 3.2,
          3,
          2.7,
          c[Math.floor(hash(i, j, s) * 6)],
        )
    disc(g, x - 0.5, y + 1, 2, 2, '#ffd24a')
  },
  hymns(g, x, y) {
    R(g, x - 6, y, 12, 17, WOOD[1][1])
    for (const [i, n] of [3, 7, 11].entries()) {
      R(g, x - 5, y + n - 1, 10, 3, '#2b2428')
      for (let k = 0; k < 3; k++)
        R(g, x - 4 + k * 3, y + n - 0.5, 1 + ((i + k) % 2), 2, '#fff')
    }
  },
  forks(g, x, y) {
    R(g, x - 6, y, 1, 24, WOOD[0][2])
    for (const d of [-8, -6, -4]) R(g, x + d, y + 22, 1, 7, STEEL[1])
    R(g, x - 8, y + 21.5, 5, 1, STEEL[1])
    R(g, x + 1, y + 1, 1, 22, WOOD[0][1])
    R(g, x - 1, y + 22, 5, 7, STEEL[0])
    R(g, x + 8, y + 2, 1, 20, WOOD[0][2])
    R(g, x + 5, y + 21, 7, 1, STEEL[1])
    for (let i = 0; i < 4; i++) R(g, x + 5 + i * 2, y + 22, 0.5, 3, STEEL[1])
  },
  wheel(g, x, y) {
    for (let a = 0; a < 50; a++)
      R(
        g,
        x + Math.cos(a / 8) * 8,
        y + 9 + Math.sin(a / 8) * 8,
        1.5,
        1.5,
        WOOD[0][1],
      )
    for (let a = 0; a < 4; a++) {
      const c = Math.cos(a * 0.785) * 7,
        d = Math.sin(a * 0.785) * 7
      line(g, x - c, y + 9 - d, x + c, y + 9 + d, 1, WOOD[0][2])
    }
    disc(g, x, y + 9, 1.5, 1.5, WOOD[1][0])
  },
  lantern(g, x, y) {
    R(g, x - 0.25, y - 4, 0.5, 6, DARK)
    disc(g, x - 0.5, y + 8, 8, 8, 'rgba(255,210,110,.18)')
    R(g, x - 3, y + 2, 6, 2, STEEL[0])
    R(g, x - 2.5, y + 4, 5, 7, '#ffe08a')
    R(g, x - 0.5, y + 6, 1, 4, '#ff9a3c')
    R(g, x - 3, y + 11, 6, 2, STEEL[0])
  },
  ropes(g, x, y) {
    for (const d of [-5, 5])
      for (const s of [4, 3])
        for (let a = 0; a < 24; a++)
          R(
            g,
            x + d + Math.cos(a / 3.8) * s,
            y + 8 + Math.sin(a / 3.8) * (s + 3),
            1,
            1,
            s === 4 ? '#cbb083' : '#a88a5c',
          )
    for (const d of [-5, 5]) R(g, x + d - 0.5, y, 2, 2, STEEL[0])
  },
  owl(g, x, y) {
    R(g, x - 10, y + 12, 20, 2.5, WOOD[1][0])
    disc(g, x - 0.5, y + 6, 3.5, 5, '#c99a60')
    disc(g, x - 0.5, y + 8, 2, 3, '#f4ead2')
    disc(g, x - 2, y + 3, 1.5, 1.5, '#fff8ea')
    disc(g, x + 1, y + 3, 1.5, 1.5, '#fff8ea')
    R(g, x - 2, y + 3, 1, 1, DARK)
    R(g, x + 1, y + 3, 1, 1, DARK)
    R(g, x - 0.5, y + 4.5, 1, 1.5, '#e9a13c')
  },
}

export function hang(g: Ctx, { kind, x, y, seed }: Detail, room: Room) {
  HUNG[kind](g, x, y, kind === 'poster' ? room.seed : seed)
}

/** What lies on the floor: from its middle and its foot. */
const LITTER: Record<string, Hung> = {
  shoes(g, x, y, s) {
    const c = pick(['#5a3424', '#b04a46', '#466c9c', '#2e3139'], s, 61)
    R(g, x - 4, y - 2, 4, 2, c)
    R(g, x + 1, y - 4, 4, 2, c)
    R(g, x - 4, y - 0.5, 4, 0.5, '#fff')
    R(g, x + 1, y - 2.5, 4, 0.5, '#fff')
  },
  boots(g, x, y) {
    for (const d of [-4, 1]) {
      R(g, x + d, y - 6, 2.5, 6, '#3f7a4e')
      R(g, x + d, y - 2, 4, 2, '#3f7a4e')
      R(g, x + d, y - 6, 2.5, 1, '#96cf96')
    }
  },
  bag(g, x, y, s) {
    const c = pick(FABRIC, s, 62)
    R(g, x - 4, y - 7, 8, 7, c[1])
    R(g, x - 4, y - 7, 8, 2, c[2])
    R(g, x - 2, y - 9, 4, 1, c[0])
    R(g, x - 2, y - 4, 4, 3, c[0])
  },
  leash(g, x, y) {
    for (let a = 0; a < 16; a++)
      R(
        g,
        x + Math.cos(a / 2.6) * 3,
        y - 2 + Math.sin(a / 2.6) * 1.5,
        1,
        0.5,
        '#d2452f',
      )
    R(g, x + 3, y - 2, 4, 0.5, '#d2452f')
  },
  bowl(g, x, y) {
    R(g, x - 4, y - 2, 7, 2, '#5f87b8')
    disc(g, x - 1, y - 2, 3, 0.5, '#8a5631')
    R(g, x + 4, y - 2, 6, 2, '#5f87b8')
    disc(g, x + 6.5, y - 2, 2.5, 0.5, '#cfe2ea')
  },
  apple(g, x, y) {
    disc(g, x, y - 2, 1.5, 1.5, '#d2452f')
    R(g, x + 0.5, y - 5, 0.5, 1.5, '#5a3424')
  },
  crate(g, x, y) {
    R(g, x - 5, y - 5, 10, 5, WOOD[0][1])
    R(g, x - 5, y - 3, 10, 0.5, WOOD[0][0])
    for (const d of [-3, 0, 2.5]) disc(g, x + d, y - 5, 1, 1, '#8fae4a')
  },
  slippers(g, x, y, s) {
    const c = pick(FABRIC, s, 63)
    for (const d of [-4, 1]) {
      R(g, x + d, y - 5, 3, 5, c[0])
      R(g, x + d, y - 3, 3, 3, c[2])
    }
  },
  magazine(g, x, y, s) {
    R(g, x - 4, y - 4, 7, 5, '#fffaf0')
    R(g, x - 3, y - 3, 3, 3, pick(FABRIC, s, 64)[2])
    R(g, x + 1, y - 3, 1, 0.5, STEEL[0])
    R(g, x + 1, y - 2, 1, 0.5, STEEL[0])
  },
  cat(g, x, y, s) {
    const c = pick(['#d98a3c', '#4a4e59', '#e8e2d4', '#8a7460'], s, 65)
    R(g, x - 6, y - 1, 13, 1, 'rgba(30,18,30,.2)')
    disc(g, x, y - 3, 5, 2.5, c)
    disc(g, x - 4, y - 3.5, 2, 2, c)
    R(g, x - 6, y - 7, 1.5, 1.5, c)
    R(g, x - 3.5, y - 7, 1.5, 1.5, c)
    R(g, x - 5.5, y - 3.5, 1, 0.5, DARK)
    R(g, x - 3.5, y - 3.5, 1, 0.5, DARK)
    line(g, x + 5, y - 2, x - 1, y - 0.5, 1, mix(c, DARK, 0.3))
    for (const d of [0, 2, 4]) R(g, x + d, y - 5, 0.5, 2, mix(c, DARK, 0.3))
  },
  wool(g, x, y, s) {
    const c = pick(FABRIC, s, 66)
    disc(g, x, y - 2.5, 2.5, 2.5, c[2])
    line(g, x - 2, y - 2, x + 2, y - 4, 0.5, c[1])
    line(g, x - 1, y - 1, x + 2, y - 2, 0.5, c[1])
    line(g, x + 3, y - 0.5, x + 9, y - 1.5, 0.5, c[2])
  },
  remote(g, x, y) {
    R(g, x - 3, y - 2, 6, 2, DARK)
    R(g, x - 2, y - 1.5, 0.5, 0.5, '#d2452f')
    for (const d of [0, 1, 2]) R(g, x + d, y - 1.5, 0.5, 0.5, '#fff')
  },
  napkin(g, x, y) {
    R(g, x - 2, y - 3, 4, 3, '#fff')
    R(g, x - 2, y - 1, 4, 0.5, '#d2452f')
  },
  book(g, x, y, s) {
    R(g, x - 5, y - 5, 10, 5.5, pick(FABRIC, s, 67)[1])
    R(g, x - 4.5, y - 5, 4, 5, '#fffaf0')
    R(g, x + 0.5, y - 5, 4, 5, '#fffaf0')
    for (const d of [-4, -2.5, -1]) {
      R(g, x - 4, y + d, 3, 0.5, STEEL[2])
      R(g, x + 1, y + d, 3, 0.5, STEEL[2])
    }
  },
  books(g, x, y, s) {
    for (let i = 0; i < 4; i++)
      R(
        g,
        x - 5 + (i % 2),
        y - 2 - i * 2,
        9 - (i % 3),
        1.5,
        pick(FABRIC, s, i + 68)[1 + (i % 2)],
      )
  },
  socks(g, x, y, s) {
    const c = pick(FABRIC, s, 72)
    for (const [a, b] of [
      [-4, -1],
      [2, -4],
    ]) {
      R(g, x + a, y + b - 3, 2, 4, c[2])
      R(g, x + a, y + b, 4, 1.5, c[2])
      R(g, x + a, y + b - 2, 2, 0.5, '#fff')
    }
  },
  hot_water_bottle(g, x, y) {
    R(g, x - 3, y - 7, 6, 7, '#d2452f')
    R(g, x - 1, y - 9, 2, 2, '#8f2f26')
    for (const d of [-5, -3]) R(g, x - 2, y + d, 4, 0.5, '#f0907a')
  },
  teddy(g, x, y) {
    const c = '#b98550'
    disc(g, x, y - 3, 2.5, 2.5, c)
    disc(g, x, y - 7.5, 2, 2, c)
    R(g, x - 2, y - 10.5, 1.5, 1.5, c)
    R(g, x + 1.5, y - 10.5, 1.5, 1.5, c)
    R(g, x - 3.5, y - 1.5, 2, 1.5, c)
    R(g, x + 2.5, y - 1.5, 2, 1.5, c)
    R(g, x - 1, y - 8, 0.5, 0.5, DARK)
    R(g, x + 1, y - 8, 0.5, 0.5, DARK)
    disc(g, x, y - 3, 1, 1, '#e2c79a')
  },
  blocks(g, x, y) {
    for (const [a, b, c] of [
      [-6, 0, '#d2452f'],
      [-2, 0, '#5f9ac9'],
      [-4, -4, '#ffd24a'],
      [5, 1, '#5da544'],
    ] as const) {
      R(g, x + a, y + b - 4, 3.5, 4, c)
      R(g, x + a, y + b - 4, 3.5, 1, 'rgba(255,255,255,.45)')
    }
  },
  ball(g, x, y, s) {
    const c = pick(['#d2452f', '#5f9ac9', '#ffd24a'], s, 73)
    disc(g, x, y - 3, 3, 3, c)
    R(g, x - 3, y - 3, 7, 1, '#fff')
    R(g, x - 1, y - 5, 1, 1, '#fff')
  },
  toy_car(g, x, y, s) {
    R(g, x - 4, y - 3, 8, 2, pick(['#d2452f', '#ffd24a', '#3f7a4e'], s, 74))
    R(g, x - 2, y - 5, 4, 2, '#cfe2ea')
    R(g, x - 3, y - 1.5, 2, 1.5, DARK)
    R(g, x + 1, y - 1.5, 2, 1.5, DARK)
  },
  crayons(g, x, y) {
    R(g, x - 6, y - 6, 9, 6, '#fff')
    disc(g, x - 2, y - 3, 1, 1, '#ffd24a')
    R(g, x - 5, y - 1.5, 7, 0.5, '#5da544')
    for (const [i, c] of ['#d2452f', '#466c9c', '#5da544'].entries())
      line(g, x + 4 + i, y - 1 - i * 2, x + 7 + i, y - 2 - i * 2, 0.5, c)
  },
  train(g, x, y) {
    for (let d = -10; d < 11; d += 2.5) R(g, x + d, y - 1.5, 1, 2, WOOD[0][0])
    R(g, x - 10, y - 1, 21, 0.5, STEEL[1])
    for (const [d, c] of [
      [-8, '#5da544'],
      [-2, '#ffd24a'],
      [4, '#d2452f'],
    ] as const) {
      R(g, x + d, y - 4, 5, 3, c)
      R(g, x + d + 0.5, y - 1.5, 1, 1, DARK)
      R(g, x + d + 3, y - 1.5, 1, 1, DARK)
    }
    R(g, x + 7, y - 6, 1, 2, DARK)
  },
  duck(g, x, y) {
    disc(g, x, y - 2, 3, 1.5, '#ffd24a')
    disc(g, x + 2, y - 5, 1.5, 1.5, '#ffd24a')
    R(g, x + 4, y - 5, 1.5, 1, '#f08a3c')
    R(g, x + 2.5, y - 5.5, 0.5, 0.5, DARK)
  },
  dinosaur(g, x, y) {
    R(g, x - 4, y - 5, 6, 3, '#5da544')
    R(g, x + 1, y - 8, 2, 4, '#5da544')
    R(g, x + 1, y - 8, 4, 1.5, '#5da544')
    R(g, x - 7, y - 4, 3, 1, '#5da544')
    R(g, x - 3, y - 2, 1, 2, '#3f7a4e')
    R(g, x, y - 2, 1, 2, '#3f7a4e')
    for (const d of [-3, -1]) R(g, x + d, y - 6, 1, 1, '#ffd24a')
  },
  scales(g, x, y) {
    R(g, x - 5, y - 6, 10, 6, '#eef2f4')
    R(g, x - 5, y - 0.5, 10, 0.5, STEEL[1])
    R(g, x - 2, y - 5, 4, 1.5, DARK)
    R(g, x - 1, y - 4.5, 2, 0.5, '#7cc24c')
  },
  towel_floor(g, x, y, s) {
    R(g, x - 6, y - 3, 11, 3, pick(FABRIC, s, 75)[2])
    R(g, x - 3, y - 4.5, 7, 2, pick(FABRIC, s, 75)[2])
    R(g, x - 5, y - 1, 9, 0.5, pick(FABRIC, s, 75)[1])
  },
  paper_rolls(g, x, y) {
    for (const [a, b] of [
      [-3, 0],
      [1, 0],
      [-1, -3.5],
    ]) {
      R(g, x + a, y + b - 3.5, 3.5, 3.5, '#fff')
      R(g, x + a, y + b - 3.5, 3.5, 1, '#d5d6d2')
    }
  },
  paper(g, x, y) {
    R(g, x - 5, y - 4, 5, 4, '#fff')
    R(g, x - 1, y - 6, 5, 4, '#f4f0e4')
    disc(g, x + 6, y - 1.5, 1.5, 1.5, '#e4e6e6')
    R(g, x - 4, y - 3, 3, 0.5, STEEL[1])
  },
  suitcase(g, x, y, s) {
    const c = pick(FABRIC, s, 76)
    R(g, x - 6, y - 9, 12, 9, c[1])
    R(g, x - 6, y - 9, 12, 1, c[2])
    for (const d of [-4, 3]) R(g, x + d, y - 9, 1, 9, c[0])
    R(g, x - 2, y - 11, 4, 1, c[0])
    R(g, x - 1, y - 5, 3, 2.5, '#ffd24a')
  },
  drumsticks(g, x, y) {
    line(g, x - 5, y, x + 4, y - 4, 0.5, '#e2c79a')
    line(g, x - 4, y - 4, x + 5, y - 1, 0.5, '#e2c79a')
  },
  paint(g, x, y) {
    for (const [d, c] of [
      [-6, '#d2452f'],
      [-1, '#5f9ac9'],
      [4, '#ffd24a'],
    ] as const) {
      R(g, x + d, y - 4, 4, 4, STEEL[2])
      R(g, x + d, y - 4.5, 4, 1, c)
      R(g, x + d + 2, y - 4, 1, 2, c)
    }
    line(g, x - 3, y + 1, x + 4, y, 0.5, WOOD[0][2])
  },
  scraps(g, x, y, s) {
    for (let i = 0; i < 5; i++)
      R(
        g,
        x - 6 + hash(s, i) * 10,
        y - hash(i, s) * 6,
        2.5,
        1.5,
        pick(FABRIC, s, i + 77)[2],
      )
  },
  dumbbells(g, x, y) {
    for (const [a, b] of [
      [-5, 0],
      [0, -4],
    ]) {
      R(g, x + a, y + b - 3, 2, 3, DARK)
      R(g, x + a + 2, y + b - 2, 3, 1, STEEL[2])
      R(g, x + a + 5, y + b - 3, 2, 3, DARK)
    }
  },
  bucket(g, x, y, s) {
    const c = pick(['#5f87b8', '#d2452f', STEEL[1]], s, 82)
    R(g, x - 3, y - 6, 7, 6, c)
    R(g, x - 3, y - 6, 7, 1.5, '#cfe2ea')
    R(g, x - 2, y - 1, 5, 1, 'rgba(0,0,0,.2)')
  },
  pegs(g, x, y) {
    for (let i = 0; i < 6; i++)
      R(
        g,
        x - 5 + hash(i, 7) * 10,
        y - hash(i, 8) * 5,
        1,
        2,
        ['#d2452f', '#5f9ac9', '#e2c79a'][i % 3],
      )
  },
  mouse(g, x, y) {
    disc(g, x, y - 1.5, 2, 1, '#8a8f98')
    R(g, x + 2, y - 2, 1.5, 1, '#8a8f98')
    R(g, x + 1, y - 3.5, 1, 1, '#e98bb0')
    line(g, x - 2, y - 1, x - 6, y - 2, 0.5, '#e98bb0')
  },
  newspapers(g, x, y) {
    for (let i = 0; i < 4; i++)
      R(
        g,
        x - 5 + (i % 2) * 0.5,
        y - 1.5 - i * 1.5,
        10,
        1,
        i % 2 ? '#d5d0c0' : '#ece8da',
      )
    R(g, x - 5, y - 9, 10, 3, '#f4f0e4')
    R(g, x - 4, y - 8, 5, 0.5, DARK)
    R(g, x - 0.5, y - 9, 1, 9, '#a88a5c')
  },
  dust(g, x, y) {
    for (let i = 0; i < 9; i++)
      disc(
        g,
        x - 6 + hash(i, 9) * 12,
        y - hash(i, 10) * 6,
        1,
        0.5,
        'rgba(220,215,205,.35)',
      )
  },
  crisps(g, x, y) {
    R(g, x - 5, y - 5, 6, 5, '#d2452f')
    R(g, x - 4, y - 4, 4, 2, '#ffd24a')
    for (const [a, b] of [
      [2, -1],
      [4, -3],
      [5, 0],
    ])
      R(g, x + a, y + b, 1.5, 1, '#f0cd6e')
  },
  skateboard_floor(g, x, y) {
    R(g, x - 8, y - 3, 16, 1.5, '#466c9c')
    R(g, x - 9, y - 3.5, 1.5, 1, '#466c9c')
    R(g, x + 7.5, y - 3.5, 1.5, 1, '#466c9c')
    for (const d of [-6, 4]) R(g, x + d, y - 1.5, 2, 1.5, '#fff')
  },
  puddle(g, x, y) {
    disc(g, x, y - 2, 7, 2, 'rgba(110,160,190,.5)')
    disc(g, x + 4, y - 1, 5, 1.5, 'rgba(110,160,190,.5)')
    R(g, x - 3, y - 3, 4, 0.5, 'rgba(255,255,255,.5)')
  },
  shavings(g, x, y) {
    for (let i = 0; i < 12; i++)
      R(
        g,
        x - 7 + hash(i, 11) * 14,
        y - hash(i, 12) * 6,
        2,
        0.5,
        i % 2 ? '#e2c79a' : '#c99a60',
      )
  },
  screws(g, x, y) {
    for (let i = 0; i < 6; i++)
      R(g, x - 4 + hash(i, 13) * 8, y - hash(i, 14) * 5, 1.5, 0.5, STEEL[i % 3])
  },
  confetti(g, x, y) {
    for (let i = 0; i < 26; i++)
      R(
        g,
        x - 10 + hash(i, 15) * 20,
        y - hash(i, 16) * 10,
        1,
        0.5,
        ['#d2452f', '#ffd24a', '#5f9ac9', '#5da544', '#e98bb0'][i % 5],
      )
  },
  bottles(g, x, y) {
    for (const d of [-4, 0]) {
      R(g, x + d, y - 6, 2.5, 6, '#4a3424')
      R(g, x + d + 0.5, y - 8.5, 1.5, 3, '#4a3424')
      R(g, x + d, y - 4, 2.5, 2, '#fff8e6')
    }
    R(g, x + 4, y - 2, 7, 2, '#3f6b4b')
  },
  bats(g, x, y) {
    for (const [d, c] of [
      [-4, '#d2452f'],
      [3, DARK],
    ] as const) {
      disc(g, x + d, y - 4, 2.5, 2.5, c)
      R(g, x + d, y - 1.5, 1, 2, WOOD[0][2])
    }
  },
  helmet(g, x, y) {
    disc(g, x, y - 3, 4, 3, '#e8e06a')
    R(g, x - 5, y - 1.5, 11, 1.5, DARK)
    R(g, x - 1, y - 6, 2, 3, '#d2452f')
  },
  hose_floor(g, x, y) {
    for (const s of [7, 5, 3])
      for (let a = 0; a < 40; a++)
        R(
          g,
          x + Math.cos(a / 6.4) * s,
          y - 3 + Math.sin(a / 6.4) * s * 0.45,
          1,
          1,
          s === 5 ? '#b89a68' : '#d8c49a',
        )
    R(g, x + 7, y - 2, 5, 1, STEEL[2])
  },
  cone(g, x, y) {
    for (let j = 0; j < 8; j++)
      R(
        g,
        x - 0.5 - j * 0.35,
        y - 9 + j,
        1 + j * 0.7,
        1,
        j > 2 && j < 5 ? '#fff' : '#f07a2c',
      )
    R(g, x - 4, y - 1, 8, 1, '#f07a2c')
  },
  straw_floor(g, x, y, s) {
    for (let i = 0; i < 28; i++) {
      const X = x - 11 + hash(s, i, 17) * 22,
        Y = y - hash(s, i, 18) * 10
      line(
        g,
        X,
        Y,
        X + 3,
        Y + (i % 3) - 1,
        0.5,
        ['#b98a34', '#d9ad4a', '#f0cd6e'][i % 3],
      )
    }
  },
  egg(g, x, y) {
    for (let a = 0; a < 20; a++)
      R(
        g,
        x + Math.cos(a / 3.2) * 4,
        y - 2 + Math.sin(a / 3.2) * 2,
        2,
        0.5,
        '#d9ad4a',
      )
    disc(g, x - 1, y - 2.5, 1, 1, '#fff8ea')
    disc(g, x + 1.5, y - 2, 1, 1, '#f0d8b8')
  },
}
export const lie = (g: Ctx, { kind, x, y, seed }: Detail) =>
  LITTER[kind](g, x, y, seed)

/** Everything that the catalogue may name here; a test compares them. */
export const DRAWN = {
  wall: new Set(Object.keys(HUNG)),
  litter: new Set(Object.keys(LITTER)),
}

/* Walls and floors */

const WET = new Set(['bath', 'toilet', 'cabin', 'corridor', 'showers'])
const TILED = new Set(['kitchen', 'utility', 'lockers', ...WET])

/** The back wall of a room. */
export function paper(g: Ctx, house: Interior, { x, w, kind, seed }: Room) {
  const { style } = house,
    /** A strip along the floor. */
    skirting = (c: string) => {
      R(g, x, -4, w, 4, c)
      R(g, x, -4, w, 0.5, mix(c, DARK, 0.4))
    }
  if (style === 'cellar' && kind !== 'party') {
    // Whitewashed bricks, which show here and there
    const c = pick(['#d8d4c8', '#cfd0c8', '#dccfb8'], seed, 11)
    pixels(g, x, -WALL, w, WALL, (X, Y) => {
      const row = (Y / 8) | 0,
        u = X + (row & 1) * 8
      if (Y % 8 === 7 || u % 16 === 15) return mix(c, '#6a6058', 0.3)
      const bare = noise(X, Y, 34, seed) > 0.78
      if (bare) return hash(u >> 4, row, 3) < 0.5 ? '#a95a43' : '#b7664c'
      return Y > 70 && noise(X, Y, 20, seed + 1) > 0.55
        ? mix(c, '#7a8a6a', 0.25)
        : hash(X, Y, seed) < 0.05
          ? mix(c, '#6a6058', 0.15)
          : c
    })
    return
  }
  if (style === 'attic' || style === 'barn' || kind === 'party') {
    const c = pick(
      style === 'barn'
        ? [
            ['#5a3a28', '#7a5238', '#8a6044'],
            ['#64503e', '#86705a', '#98826a'],
          ]
        : WOOD,
      seed,
      11,
    )
    pixels(g, x, -WALL, w, WALL, (X, Y) => {
      const v = (X / 14) | 0,
        tone = hash(v, seed)
      if (X % 14 === 13) return c[0]
      if (hash(v, Y >> 1, seed) < 0.02) return c[0]
      return noise(X * 7, Y, 22, seed + v) > 0.66
        ? mix(c[1], c[0], 0.35)
        : mix(c[1], c[2], tone * 0.7)
    })
    for (const y of [-WALL, -24, -3]) {
      R(g, x, y, w, 3, c[0])
      R(g, x, y, w, 0.5, c[2])
    }
    return
  }
  if (style === 'fire') {
    R(g, x, -WALL, w, WALL, '#eceae2')
    R(g, x, -18, w, 18, '#c9cdd0')
    R(g, x, -20, w, 2, '#c8281f')
    R(g, x, -17, w, 0.5, '#fff')
    skirting('#8a8f98')
    return
  }
  const tiled = WET.has(kind)
  const themed: Record<string, string> = {
      space: '#8e9cc8',
      pirates: '#9ccbd8',
      dinosaurs: '#c8dca8',
      horses: '#ecd8b0',
      football: '#b8dcb0',
      cars: '#c0d8ec',
      flowers: '#f6d4e0',
      castle: '#d8cdec',
    },
    theme = themeOf(seed),
    c =
      kind === 'kids'
        ? themed[theme]
        : tiled
          ? pick(
              ['#dfe8ea', '#e8e4d8', '#d8e6dc', '#ecd9dc', '#d4dcec'],
              seed,
              11,
            )
          : style === 'parish'
            ? '#f0e6d0'
            : pick(
                [...PAPER, '#d8dcc0', '#eacfc4', '#bfd0d6', '#d6c8b0'],
                seed,
                11,
              ),
    dark = mix(c, '#7a6a60', 0.16),
    light = mix(c, '#ffffff', 0.45),
    band = pick(FABRIC, seed, 17)[2],
    pattern = Math.floor(hash(seed, 12) * 7)
  pixels(g, x, -WALL, w, WALL, (X, Y) => {
    if (tiled) {
      const s = hash(seed, 13) < 0.5 ? 12 : 8
      if (X % s === 0 || Y % s === 0) return mix(c, '#7a8a90', 0.3)
      const row = (Y / s) | 0
      return row === ((48 / s) | 0)
        ? ((X / s) | 0) % 2
          ? band
          : mix(band, '#ffffff', 0.5)
        : c
    }
    switch (kind === 'kids' ? 3 + (pattern % 2) : pattern) {
      case 0: // Stripes
        return X % 16 < 5 ? dark : c
      case 1: // Small squares
        return (X + (((Y / 10) | 0) & 1) * 8) % 16 < 3 && Y % 10 < 3 ? dark : c
      case 2:
        return hash(X, Y, seed) < 0.05 ? dark : c
      case 3: {
        // Dots
        const u = (X + (((Y / 12) | 0) & 1) * 6) % 12,
          v = Y % 12
        return (u - 5) ** 2 + (v - 5) ** 2 < 5 ? light : c
      }
      case 4: // Panels below, plain above
        return Y > 52 ? (Y < 55 ? dark : X % 12 === 0 ? dark : light) : c
      case 5: {
        // Diamonds
        const u = Math.abs((X % 20) - 10) + Math.abs((Y % 20) - 10)
        return u === 9 || u === 10 ? dark : u < 2 ? band : c
      }
      default: {
        // Flowers
        const u = (X + (((Y / 16) | 0) & 1) * 10) % 20,
          v = Y % 16,
          d = (u - 8) ** 2 + (v - 7) ** 2
        return d < 3
          ? '#f2d98a'
          : d < 13
            ? mix(band, c, 0.45)
            : u === 8 && v > 9
              ? mix('#5da544', c, 0.4)
              : c
      }
    }
  })
  if (style === 'parish') {
    R(g, x, -20, w, 20, WOOD[0][1])
    for (let X = 0; X < w; X += 9) {
      R(g, x + X, -19, 0.5, 19, WOOD[0][0])
      R(g, x + X + 0.5, -19, 0.5, 19, WOOD[0][2])
    }
    R(g, x, -21, w, 1.5, WOOD[0][2])
  }
  R(g, x, -WALL, w, 2, mix(c, '#4b3a3c', 0.45))
  skirting('#f4f2ea')
}

/** The roof over the ends of a storey, and its beams. */
export function slopes(g: Ctx, { w, rooms, style }: Interior) {
  const c =
    style === 'barn'
      ? ['#4a3024', '#6a4630', '#7e583e']
      : WOOD[style === 'attic' ? 1 : 0]
  for (let i = 0; i < SLOPE; i += 0.5) {
    const high = (SLOPE - i) * 1.15
    for (const X of [i, w - i - 0.5]) {
      R(
        g,
        X,
        -WALL,
        0.5,
        high,
        Math.floor(i / 5) % 2 ? c[1] : mix(c[1], c[2], 0.5),
      )
      R(g, X, -WALL + high - 2, 0.5, 2.5, c[0])
    }
  }
  // A beam lies across, and posts carry it between the rooms.
  R(g, 0, -WALL, w, 4, c[1])
  R(g, 0, -WALL, w, 1, c[2])
  R(g, 0, -WALL + 4, w, 1, c[0])
  for (const room of rooms)
    for (let X = room.x + 30; X < room.x + room.w - 20; X += 38) {
      R(g, X, -WALL, 3, 6, c[0])
      R(g, X + 0.5, -WALL, 2, 5, c[2])
    }
}

const FLOORS = [
  ['#d9d2c2', '#c6bca8', '#a99f8c'],
  ['#cdd6d8', '#b3c0c4', '#93a1a6'],
  ['#d8b092', '#c99b7c', '#a87c60'],
  ['#e6e2d8', '#5a5f68', '#8a8f98'],
  ['#c8d8c4', '#a8c0a8', '#86a088'],
]

export function floor(
  g: Ctx,
  house: Interior,
  { x, kind, seed }: Room,
  w: number,
) {
  const { h, style, level } = house
  if (style === 'cellar' && kind !== 'party') {
    const c = pick(['#9a9890', '#8f9294', '#a39684'], seed, 13)
    pixels(g, x, 0, w, h, (X, Y) => {
      const n = noise(X, Y, 40, seed)
      if (X % 90 === 0 || Y % 90 === 0) return mix(c, DARK, 0.35)
      return n > 0.74
        ? mix(c, DARK, 0.14)
        : hash(X, Y, seed) < 0.06
          ? mix(c, '#ffffff', 0.15)
          : n < 0.25
            ? mix(c, '#ffffff', 0.08)
            : c
    })
    return
  }
  if (style === 'barn' && level === 0) {
    const c = ['#8a6e50', '#9c7f5e', '#ab8e6a']
    pixels(g, x, 0, w, h, (X, Y) => {
      const k = hash((X / 3) | 0, Y, seed)
      if (k < 0.045) return k < 0.02 ? '#f0cd6e' : '#d9ad4a'
      const n = noise(X, Y, 30, seed)
      return n > 0.66 ? c[0] : n < 0.35 ? c[2] : hash(X, Y) < 0.08 ? c[0] : c[1]
    })
    return
  }
  if (style === 'fire') {
    const c = kind === 'engine' ? '#8f979c' : '#b4bcc0'
    pixels(g, x, 0, w, h, (X, Y) =>
      hash(X, Y, seed) < 0.12
        ? mix(c, hash(Y, X) < 0.5 ? '#ffffff' : DARK, 0.2)
        : c,
    )
    if (kind === 'engine')
      // Where the engine belongs
      for (const y of [46, h - 32])
        for (let X = 20; X < w - 30; X += 12) R(g, x + X, y, 8, 2, '#ffd24a')
    return
  }
  const t = pick(FLOORS, seed, 14),
    raw = style === 'attic' || style === 'barn',
    c = raw
      ? style === 'barn'
        ? WOOD[1]
        : ['#7a5a3c', '#9a7650', '#ae8a62']
      : pick(WOOD, seed, 13),
    herring = !raw && hash(seed, 16) < (style === 'parish' ? 1 : 0.25)
  pixels(g, x, 0, w, h, (X, Y) => {
    if (TILED.has(kind)) {
      const s = hash(seed, 18) < 0.6 ? 20 : 12,
        u = (X / s) | 0,
        v = (Y / s) | 0
      return X % s === 0 || Y % s === 0
        ? t[2]
        : hash(X, Y, seed) < 0.03
          ? t[2]
          : (u + v) % 2
            ? t[1]
            : t[0]
    }
    if (herring) {
      // Parquet: blocks that lie across each other
      const u = (X / 24) | 0,
        v = (Y / 24) | 0,
        across = (u + v) % 2,
        a = across ? Y % 24 : X % 24
      if (a % 8 === 7) return c[0]
      return mix(c[1], c[2], hash((a / 8) | 0, u * 9 + v, seed) * 0.7)
    }
    // Planks across the room, each with its own tone and grain.
    const wide = raw ? 15 : 11,
      v = (Y / wide) | 0,
      u = Math.floor((X + hash(v, seed) * 70) / 70),
      tone = hash(u, v, seed)
    if (Y % wide === wide - 1 || Math.floor(X + hash(v, seed) * 70) % 70 === 0)
      return c[0]
    const base = tone < 0.5 ? c[1] : mix(c[1], c[2], tone * 0.6)
    return noise(X, Y * 9, 18, seed) > 0.68 ? mix(base, c[0], 0.3) : base
  })
}

/* Rugs */

/** One of the rugs that suit the room: its kind, and its middle. */
export function rug(
  g: Ctx,
  kind: string,
  x: number,
  y: number,
  seed: number,
  w: number,
  h: number,
) {
  const f = pick(FABRIC, seed, 15),
    left = x - w / 2,
    top = y - h / 2
  switch (kind) {
    case 'round':
      disc(g, x, y, w * 0.4, h * 0.56, f[0])
      disc(g, x, y, w * 0.4 - 1, h * 0.56 - 1, f[1])
      disc(g, x, y, w * 0.3, h * 0.42, '#e9dcc0')
      disc(g, x, y, w * 0.27, h * 0.37, f[2])
      disc(g, x, y, w * 0.14, h * 0.19, f[1])
      return
    case 'stripes':
      for (let i = 0; i < w; i += 4)
        R(
          g,
          left + i,
          top,
          Math.min(4, w - i),
          h,
          [f[1], '#e9dcc0', f[2], '#e9dcc0'][(i / 4) % 4],
        )
      for (let j = 0; j < h; j += 2) {
        R(g, left - 2, top + j, 2, 0.5, '#e9dcc0')
        R(g, left + w, top + j, 2, 0.5, '#e9dcc0')
      }
      return
    case 'fur': {
      const c = pick(['#f0ece0', '#c9a87c', '#8a8f98'], seed, 19)
      pixels(g, left, top, w, h, (X, Y) => {
        const a = (X / 2 - w / 2) / (w / 2),
          b = (Y / 2 - h / 2) / (h / 2),
          edge =
            0.8 + 0.2 * Math.sin(Math.atan2(b, a) * 5) + hash(X, Y, 3) * 0.08
        return a * a + b * b < edge * edge
          ? hash(X, Y, seed) < 0.3
            ? mix(c, DARK, 0.12)
            : c
          : null
      })
      return
    }
    case 'theme':
      return themeRug(g, themeOf(seed), x, y)
    case 'persian':
      R(g, left, top, w, h, f[0])
      R(g, left + 2, top + 2, w - 4, h - 4, GOLD)
      R(g, left + 3, top + 3, w - 6, h - 6, f[1])
      for (let i = 0; i < w; i += 3) {
        R(g, left + i, top - 1.5, 0.5, 1.5, '#e9dcc0')
        R(g, left + i, top + h, 0.5, 1.5, '#e9dcc0')
      }
      for (let j = 0; j < h / 2 - 4; j++) {
        const s = (h / 2 - 4 - j) * 1.5
        R(g, x - s, y - j, s * 2, 1, j % 3 ? f[0] : GOLD)
        R(g, x - s, y + j, s * 2, 1, j % 3 ? f[0] : GOLD)
      }
      disc(g, x, y, 3, 2, '#e9dcc0')
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          disc(g, x + a * (w / 2 - 8), y + b * (h / 2 - 7), 2, 2, GOLD)
      return
    default:
      R(g, left, top, w, h, f[0])
      R(g, left + 1, top + 1, w - 2, h - 2, f[1])
      R(g, left + 3, top + 3, w - 6, h - 6, '#e9dcc0')
      R(g, left + 4, top + 4, w - 8, h - 8, f[1])
      for (let v = 7; v < h - 6; v += 5)
        for (let u = 7 + (v % 2) * 3; u < w - 6; u += 6)
          R(g, left + u, top + v, 2, 1, f[2])
  }
}

/** The rug in the room of a child, 60 by 38. */
function themeRug(g: Ctx, theme: string, x: number, y: number) {
  const L = x - 30,
    T = y - 19
  switch (theme) {
    case 'space':
      disc(g, x, y, 24, 18, '#e98b4a')
      for (const d of [-9, -2, 6, 12])
        R(g, x - 20 + Math.abs(d), y + d, 40 - Math.abs(d) * 2, 2, '#c9683a')
      R(g, L, y - 1, 60, 2, '#ffd24a')
      disc(g, x - 8, y - 6, 3, 2, '#f4b07a')
      return
    case 'football':
      for (let i = 0; i < 6; i++)
        R(g, L + i * 10, T, 10, 38, i % 2 ? '#5da544' : '#4f9448')
      for (const X of [L, x - 0.5, L + 59]) R(g, X, T, 1, 38, '#fff')
      R(g, L, T, 60, 1, '#fff')
      R(g, L, T + 37, 60, 1, '#fff')
      for (let a = 0; a < 50; a++)
        R(g, x + Math.cos(a / 8) * 7, y + Math.sin(a / 8) * 7, 1, 1, '#fff')
      for (const X of [L, L + 50]) {
        R(g, X, y - 8, 10, 1, '#fff')
        R(g, X, y + 7, 10, 1, '#fff')
        R(g, X ? (X === L ? L + 9 : X) : X, y - 8, 1, 16, '#fff')
      }
      return
    case 'cars':
      // Streets to drive toy cars on
      R(g, L, T, 60, 38, '#7cc24c')
      R(g, L, T + 14, 60, 8, '#6b6e78')
      R(g, L + 15, T, 8, 38, '#6b6e78')
      R(g, L + 41, T + 14, 8, 24, '#6b6e78')
      for (let i = 1; i < 60; i += 5) R(g, L + i, T + 17.5, 3, 0.5, '#fff')
      for (let i = 1; i < 38; i += 5) R(g, L + 18.5, T + i, 0.5, 3, '#fff')
      R(g, L + 28, T + 3, 9, 7, '#d2452f')
      R(g, L + 27, T + 2, 11, 2, '#8f2f26')
      R(g, L + 28, T + 27, 7, 6, '#ffd24a')
      disc(g, L + 6, T + 29, 4, 3, '#5f9ac9')
      disc(g, L + 50, T + 6, 3, 3, '#3f8a45')
      return
    case 'pirates':
      disc(g, x, y, 29, 18, '#5f9ac9')
      disc(g, x, y, 15, 10, '#f0d89a')
      disc(g, x - 2, y - 1, 8, 5, '#8fae4a')
      line(g, x + 7, y + 2, x + 11, y + 6, 1, '#d2452f')
      line(g, x + 11, y + 2, x + 7, y + 6, 1, '#d2452f')
      R(g, x - 23, y + 3, 7, 2, '#8a5631')
      R(g, x - 20, y - 2, 0.5, 5, '#8a5631')
      R(g, x - 19.5, y - 2, 3, 3, '#fff')
      return
    case 'dinosaurs':
      // A footprint
      disc(g, x, y + 3, 14, 11, '#5da544')
      for (const d of [-14, 0, 14])
        disc(g, x + d, y - 9 - (d ? 0 : 4), 5, 7, '#5da544')
      disc(g, x, y + 3, 11, 8, '#7cc24c')
      return
    case 'horses':
      for (let a = 0; a < 60; a++)
        disc(
          g,
          x + Math.cos(0.4 + a / 11.5) * 20,
          y - 1 + Math.sin(0.4 - Math.PI / 2 + a / 11.5) * 14,
          4,
          3.5,
          '#b98550',
        )
      return
    case 'flowers':
      for (let a = 0; a < 8; a++)
        disc(
          g,
          x + Math.cos(a * 0.785) * 15,
          y + Math.sin(a * 0.785) * 11,
          8,
          6,
          a % 2 ? '#e98bb0' : '#f0b0c8',
        )
      disc(g, x, y, 8, 6, '#ffd24a')
      return
    default:
      // A rainbow
      for (const [i, c] of [
        '#d2452f',
        '#f08a3c',
        '#ffd24a',
        '#5da544',
        '#5f9ac9',
        '#f4f2ea',
      ].entries())
        for (let Y = 0; Y < 30 - i * 4; Y += 0.5) {
          const s = Math.sqrt(1 - (Y / (30 - i * 4)) ** 2) * (30 - i * 4)
          R(g, x - s, y + 15 - Y, s * 2, 0.5, c)
        }
  }
}

/* Stairs */

/** An opening in the back wall, with steps that lead up or down. */
export function flight(g: Ctx, { x, look, to }: Flight, level: number) {
  const up = to !== null && to > level,
    c = WOOD[1]
  if (look === 'pole') {
    // Through a hole, with a mat below it
    if (to !== null) {
      disc(g, x, 2, 11, 5, STEEL[1])
      disc(g, x, 2, 9.5, 4, '#1d1a20')
    } else disc(g, x, 4, 11, 5, '#466c9c')
    R(g, x - 1, -WALL, 3, WALL + (to === null ? 5 : 3), STEEL[1])
    R(g, x - 1, -WALL, 1, WALL + (to === null ? 5 : 3), '#f4f6f8')
    return
  }
  if (look === 'ladder') {
    const top = up ? -WALL : -14,
      foot = up ? 4 : 3
    if (up) R(g, x - 11, -WALL, 22, 7, '#1d1a20')
    else {
      R(g, x - 12, -5, 24, 10, c[0])
      R(g, x - 11, -4, 22, 8, '#1d1a20')
    }
    for (const d of [-7, 5]) {
      R(g, x + d, top, 2, foot - top, WOOD[0][1])
      R(g, x + d, top, 0.5, foot - top, WOOD[0][2])
    }
    for (let y = top + 3; y < foot; y += 5) {
      R(g, x - 7, y, 14, 1.5, WOOD[0][2])
      R(g, x - 7, y + 1.5, 14, 0.5, WOOD[0][0])
    }
    return
  }
  R(g, x - 13, -42, 26, 42, c[0])
  R(g, x - 12.5, -41.5, 25, 41.5, c[2])
  R(g, x - 11, -40, 22, 40, '#1d1a20')
  const carpet = pick(FABRIC, Math.round(x), 20)
  if (up)
    for (let i = 0; i < 9; i++) {
      const y = -4.4 * (i + 1),
        s = 11 - i * 0.45,
        shade = Math.max(0, 0.55 - i * 0.07)
      R(g, x - s, y, s * 2, 4.4, mix(c[1], '#1d1a20', shade * 0.8))
      R(g, x - s, y, s * 2, 1.5, mix(c[2], '#fff0c8', 0.1 + i * 0.05))
      R(g, x - 5, y, 10, 4.4, carpet[1])
      R(g, x - 5, y, 10, 1.5, carpet[2])
    }
  else {
    // The steps vanish in the dark.
    for (let i = 0; i < 6; i++) {
      const s = 11 - i * 0.9,
        dark = i * 0.17
      R(g, x - s, -3.5 - i * 3, s * 2, 2.5, mix(c[2], '#1d1a20', dark))
      R(g, x - s, -1 - i * 3, s * 2, 0.5, '#1d1a20')
      R(g, x - 5, -3.5 - i * 3, 10, 2.5, mix(carpet[1], '#1d1a20', dark))
    }
    for (const d of [-1, 1])
      line(g, x + d * 10, -14, x + d * 6, -30, 1, mix(c[1], '#1d1a20', 0.3))
  }
  // The first step, and the posts of the rail
  R(g, x - 11, 0, 22, 2.5, c[2])
  R(g, x - 11, 2.5, 22, 1, c[0])
  for (const d of [-13, 10]) {
    R(g, x + d, -14, 3, 17, c[1])
    R(g, x + d, -14, 1, 17, c[2])
    disc(g, x + d + 1, -15, 1.5, 1.5, c[2])
  }
  // A sign shows where they lead.
  R(g, x - 4, -45, 8, 6, '#f4ead2')
  for (let j = 0; j < 3; j++)
    R(
      g,
      x - 0.5 - (up ? j : 2 - j),
      -43.5 + j,
      1 + (up ? j : 2 - j) * 2,
      1,
      '#8a4a2c',
    )
}

/** A window under the roof, or a small one right below the ceiling of a cellar. */
export function roofWindow(g: Ctx, x: number, night: boolean) {
  R(g, x - 9, -38, 18, 15, '#f4f2ea')
  R(g, x - 8, -37, 16, 13, night ? '#16204a' : '#8fc4de')
  if (night)
    for (const [a, b] of [
      [-5, -34],
      [2, -36],
      [5, -29],
    ])
      R(g, x + a, b, 0.5, 0.5, '#fff')
  else {
    R(g, x - 5, -33, 6, 1.5, '#fff')
    line(g, x + 2, -27, x + 6, -33, 1, '#cfe6f0')
  }
  R(g, x - 2, -24, 4, 1, STEEL[1])
  R(g, x - 9, -23, 18, 1, '#a89d8a')
}
export function cellarWindow(g: Ctx, x: number, night: boolean) {
  R(g, x - 9, -43, 18, 9, STONE[0])
  win(g, x - 7, -41, false, null, false, 14, 5)
  if (night) R(g, x - 7, -41, 14, 5, 'rgba(11,19,56,.72)')
  for (let i = 0; i < 4; i++) R(g, x - 5.5 + i * 3.5, -41, 0.5, 5, STEEL[0])
}
