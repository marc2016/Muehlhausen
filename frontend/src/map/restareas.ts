import { type Canvas, type Ctx, disc, hash, line, mk, outline, R } from './art'
import { letters, widthOf } from './halls'
import { facade } from './houses'
import type { Building } from './map'
import { type Big, edged } from './works'

// What stands at the two rest areas of the motorway: toilets, signs and tables. Nobody had a
// picture of them from the ground, so only the places of the toilets are real.

const U = 8,
  INK = '#2f2a2c',
  SNOW = '#f4f8fc',
  WHITE = '#fbfbf7',
  BLUE = '#1a57a5'

/** So high are the walls of the toilets, in units. */
const WALL = 27

/** What is lit at night: from the left and above the ground. */
export const TOILET_LIGHTS: [number, number][] = [
  [20, 22],
  [44, 22],
  [68, 22],
]

/** Somebody on a door: a head and a body, with a skirt or without. */
function person(g: Ctx, x: number, y: number, skirt: boolean) {
  R(g, x - 0.5, y, 1.5, 1.5, WHITE)
  if (skirt) {
    R(g, x - 0.5, y + 2, 1.5, 1, WHITE)
    R(g, x - 1, y + 3, 2.5, 1, WHITE)
    R(g, x - 1.5, y + 4, 3.5, 1, WHITE)
  } else R(g, x - 1, y + 2, 2.5, 3, WHITE)
  R(g, x - 0.5, y + 5, 0.5, 2, WHITE)
  R(g, x + 0.5, y + 5, 0.5, 2, WHITE)
}

/** The low house with the toilets: pale tiles, three doors of steel and a flat roof. */
export function toiletHouse(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const over = 3,
    w = b.w * U,
    W = w + over * 2,
    roof = b.h * U - 6,
    H = WALL + roof + 2,
    [c, g] = mk(W, H),
    top = H - WALL
  facade(g, over, top, w, WALL, 'creme')
  // A band of blue tiles at the foot
  for (let x = 0; x < w; x += 3)
    for (let y = 0; y < 9; y += 3)
      R(
        g,
        over + x,
        H - 9 + y,
        2.5,
        2.5,
        hash(x, y, 731) < 0.25 ? '#4f8fb0' : '#3f7a9c',
      )
  for (const [i, [x]] of TOILET_LIGHTS.entries()) {
    const left = over + x - 6
    R(g, left - 1, H - 22, 14, 22, '#d9dde2')
    R(g, left, H - 21, 12, 21, '#6c7f92')
    R(g, left, H - 21, 2, 21, '#8ea1b3')
    R(g, left + 9.5, H - 11, 1.5, 2, '#e4e8ee')
    R(g, left + 3, H - 18, 6, 9, BLUE)
    if (i === 1) {
      // Everybody in a wheelchair
      R(g, left + 5, H - 17, 1.5, 1.5, WHITE)
      R(g, left + 5, H - 15, 1, 3, WHITE)
      R(g, left + 5, H - 13, 3, 0.5, WHITE)
      disc(g, left + 5.5, H - 12, 1.5, 1.5, WHITE)
      disc(g, left + 5.5, H - 12, 0.75, 0.75, BLUE)
    } else person(g, left + 5.5, H - 17, i === 0)
  }
  // Narrow windows below the roof
  for (const x of [30, 54]) {
    R(g, over + x - 1, H - 22, 6, 4, '#8f97a4')
    R(g, over + x, H - 21, 4, 2, lit ? '#ffd98a' : '#9fd0de')
  }
  // The roof with its edge of sheet metal
  for (let y = 0; y < roof; y += 0.5)
    for (let x = 0; x < W; x += 0.5) {
      const k = hash(x * 2, y * 2, 732)
      R(
        g,
        x,
        y,
        0.5,
        0.5,
        sn
          ? k < 0.1
            ? '#dfe9f4'
            : '#f4f8fc'
          : k < 0.08
            ? '#8d9299'
            : k > 0.94
              ? '#b6bac0'
              : '#a2a7ae',
      )
    }
  R(g, 0, 0, W, 1.5, sn ? '#ffffff' : '#c9ced6')
  R(g, 0, 0, 1.5, roof, sn ? '#ffffff' : '#c9ced6')
  R(g, W - 1.5, 0, 1.5, roof, '#868c95')
  R(g, 0, roof - 1, W, 4, sn ? '#ffffff' : '#c9ced6')
  R(g, 0, roof + 2, W, 1, '#7d838c')
  R(g, over, roof + 3, w, 1.5, 'rgba(30,25,45,.28)')
  for (const x of [22, 62]) {
    R(g, x, roof / 2 - 5, 7, 6, '#6c727d')
    R(g, x, roof / 2 - 5, 7, 2, sn ? SNOW : '#c9ced6')
  }
  // The sign above the edge
  const long = widthOf('WC', 1)
  R(g, W / 2 - long / 2 - 3, roof - 5, long + 6, 9, WHITE)
  R(g, W / 2 - long / 2 - 2.5, roof - 4.5, long + 5, 8, BLUE)
  letters(g, 'WC', W / 2 - long / 2, roof - 3, 1, WHITE)
  return { c: outline(c, INK), ov: over }
}

/** A large white letter for a parking place. */
function bigP(g: Ctx, x: number, y: number) {
  for (let v = 0; v < 14; v += 0.5)
    for (let u = 0; u < 10; u += 0.5) {
      const d = Math.hypot(Math.max(0, u - 5), v - 4)
      if (u < 2.5 || (d < 4.5 && d > 1.8 && v < 8.5))
        R(g, x + u, y + v, 0.5, 0.5, WHITE)
    }
}

/** A blue board on two posts, as they stand beside a motorway. */
const board = (
  w: number,
  h: number,
  posts: number,
  sn: boolean,
  draw: (g: Ctx) => void,
) =>
  edged(w, h + posts, (g) => {
    for (const x of [w * 0.2, w * 0.8]) {
      R(g, x - 1, h - 2, 2, posts + 2, '#a9afb8')
      R(g, x + 0.5, h - 2, 0.5, posts + 2, '#6c727d')
    }
    R(g, 0, 0, w, h, WHITE)
    R(g, 1, 1, w - 2, h - 2, BLUE)
    draw(g)
    if (sn) R(g, 0, -0.5, w, 1.5, SNOW)
  })

/** Tells from afar that there is a place to rest, and what it has. */
const sign = (sn: boolean) =>
  board(52, 32, 18, sn, (g) => {
    bigP(g, 6, 5)
    R(g, 22, 5, 11, 11, WHITE)
    person(g, 25.5, 7, true)
    person(g, 30, 7, false)
    // On the white field they are blue.
    for (const x of [22.5, 27.5]) R(g, x, 5.5, 5, 10, BLUE)
    person(g, 25, 7, true)
    person(g, 30, 7, false)
    // A table below a tree
    R(g, 36, 5, 11, 11, WHITE)
    disc(g, 39.5, 8.5, 2.5, 2.5, '#3f8a35')
    R(g, 39, 10, 1, 5, '#6c4630')
    R(g, 41.5, 11.5, 5, 1, INK)
    R(g, 43.5, 12, 1, 3, INK)
    const words = '100 M'
    letters(g, words, 26 - widthOf(words, 1) / 2, 21, 1, WHITE)
  })

/** Stands where one leaves the motorway. */
const arrow = (sn: boolean) =>
  board(30, 24, 16, sn, (g) => {
    bigP(g, 4, 5)
    for (let i = 0; i < 8; i += 0.5) {
      R(g, 17 + i * 0.9, 17 - i * 1.1, 2.5, 1, WHITE)
      if (i < 5) {
        R(g, 21 + i, 6, 0.5, 2, WHITE)
        R(g, 24, 6 + i, 2, 0.5, WHITE)
      }
    }
  })

/** A table with its two benches, of one piece. */
const table = (sn: boolean) =>
  edged(30, 23, (g) => {
    const wood = sn ? SNOW : '#b98550',
      edge = '#7a5432'
    for (const x of [5, 23]) {
      line(g, x, 10, x - 2, 22, 1.5, '#6c727d')
      line(g, x, 10, x + 2, 22, 1.5, '#6c727d')
    }
    R(g, 2, 3, 26, 2.5, wood)
    R(g, 2, 5.5, 26, 1, edge)
    for (let y = 8; y < 13; y += 2) {
      R(g, 1, y, 28, 1.5, wood)
      R(g, 1, y + 1.5, 28, 0.5, edge)
    }
    R(g, 1, 13.5, 28, 1.5, edge)
    R(g, 0, 16, 30, 3, sn ? SNOW : '#c98f58')
    R(g, 0, 19, 30, 1, edge)
  })

/** A map of the surroundings in a frame with a little roof. */
const around = (sn: boolean) =>
  edged(30, 36, (g) => {
    for (const x of [3, 25]) R(g, x, 6, 2, 30, '#6c4630')
    R(g, 3, 7, 24, 18, '#7a5432')
    R(g, 4.5, 8.5, 21, 15, '#cfe3a8')
    R(g, 4.5, 14, 21, 1.5, '#f2c233')
    line(g, 9, 8.5, 14, 23, 1, '#ffffff')
    line(g, 21, 8.5, 18, 23, 1, '#6fa8c8')
    for (const [x, y] of [
      [7, 18],
      [10, 20],
      [16, 11],
      [20, 19],
    ])
      R(g, x, y, 2, 1.5, '#c8402f')
    R(g, 14, 14, 2, 2, '#d2342c')
    R(g, 0, 2, 30, 5, sn ? SNOW : '#8d4a34')
    R(g, 0, 6, 30, 1, '#5d2c20')
  })

const thing = (
  solid: [half: number, deep: number],
  reach: [side: number, up: number],
  draw: (sn: boolean) => Big,
) => ({ solid, reach, draw: (season: string) => draw(season === 'winter') })

/** Kinds of things on the map, see `YARD`. */
export const REST_THINGS = {
  rest_sign: thing([2.6, 0.4], [30, 54], sign),
  rest_arrow: thing([1.6, 0.4], [18, 44], arrow),
  rest_table: thing([1.8, 1.6], [18, 28], table),
  rest_map: thing([1.6, 0.4], [18, 40], around),
}
