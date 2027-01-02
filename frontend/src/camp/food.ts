import {
  type Canvas,
  type Ctx,
  disc,
  line,
  mix,
  mk,
  outline,
  R,
} from '../map/art'
import type { Dish } from './dishes'
import type { Food, Supply } from '../play/pantry'

// Pixel art of the food and of what is made of it. Every picture is 16 by 16 units.

type Draw = (g: Ctx) => void

const RED = '#d9483a'
const YELLOW = '#ffd24a'
const WHITE = '#fff8ea'
const BLUE = '#5a9be0'
const GREEN = '#5fae45'
const STEEL = '#c3c9d2'
const INK = '#3b3f52'
const WOOD = '#8a5230'

type Pt = [number, number]
export function poly(
  g: Ctx,
  pts: Pt[],
  col: string | ((x: number, y: number) => string),
) {
  const ys = pts.map((p) => p[1])
  for (
    let y = Math.floor(Math.min(...ys) * 2) / 2;
    y < Math.max(...ys);
    y += 0.5
  ) {
    const c = y + 0.25,
      xs: number[] = []
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length]
      if (a[1] <= c !== b[1] <= c)
        xs.push(a[0] + ((c - a[1]) * (b[0] - a[0])) / (b[1] - a[1]))
    })
    xs.sort((a, b) => a - b)
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const l = Math.round(xs[i] * 2) / 2,
        r = Math.round(xs[i + 1] * 2) / 2
      if (typeof col === 'string') R(g, l, y, r - l, 0.5, col)
      else for (let x = l; x < r; x += 0.5) R(g, x, y, 0.5, 0.5, col(x, y))
    }
  }
}

export function mallow(g: Ctx, x: number, y: number, c = WHITE) {
  R(g, x, y, 4, 4.5, c)
  R(g, x, y, 4, 1, mix(c, '#ffffff', 0.6))
  R(g, x + 3, y + 1, 1, 3.5, mix(c, '#8a5230', 0.25))
}
const plate = (g: Ctx) => {
  disc(g, 7.5, 11, 7, 3, '#dfe6ee')
  disc(g, 7.5, 10.5, 5.5, 2, WHITE)
}
const sausage = (g: Ctx, x: number, y: number, w = 10) => {
  R(g, x, y, w, 3, '#b5562e')
  R(g, x + 0.5, y - 0.5, w - 1, 4, '#b5562e')
  R(g, x + 1, y, w - 2, 1, '#e08a54')
  for (let i = 2; i < w - 1; i += 2.5) R(g, x + i, y + 1, 0.5, 2, '#6a2a18')
}

const FOOD: Record<Food, Draw> = {
  marshmallows: (g) => {
    R(g, 2, 3, 12, 12, '#f4a9c4')
    R(g, 2, 3, 12, 2, '#d9789c')
    R(g, 3, 1, 10, 2, '#f8c8da')
    R(g, 4, 7, 8, 6, WHITE)
    mallow(g, 4.5, 8, '#ffe0ea')
    mallow(g, 8, 8)
  },
  flour: (g) => {
    R(g, 3, 2, 10, 13, '#f3ead6')
    R(g, 3, 2, 10, 2, '#d8c7a4')
    R(g, 11.5, 4, 1.5, 11, '#d8c7a4')
    line(g, 7.5, 7, 7.5, 13, 0.5, '#b88a30')
    for (const y of [7, 9, 11]) {
      R(g, 5.5, y, 1.5, 1.5, YELLOW)
      R(g, 8.5, y, 1.5, 1.5, YELLOW)
    }
  },
  milk: (g) => {
    R(g, 4, 5, 8, 10, WHITE)
    poly(
      g,
      [
        [4, 5],
        [6, 1],
        [10, 1],
        [12, 5],
      ],
      '#dfe6ee',
    )
    R(g, 4, 9, 8, 4, BLUE)
    R(g, 10.5, 5, 1.5, 10, 'rgba(40,60,110,.2)')
  },
  sausages: (g) => {
    sausage(g, 1, 4, 11)
    sausage(g, 4, 9, 11)
  },
  buns: (g) => {
    disc(g, 7.5, 9, 6.5, 4.5, '#d99a4e')
    disc(g, 7, 7.5, 5, 2.5, '#efbd74')
    line(g, 4, 9, 11, 7, 1, '#fff0cc')
  },
  potatoes: (g) => {
    disc(g, 5, 10, 4, 3.5, '#c79a56')
    disc(g, 10.5, 9, 4, 4, '#d8ae68')
    for (const [x, y] of [
      [4, 9],
      [9, 7],
      [12, 10],
      [6, 12],
    ])
      R(g, x, y, 1, 0.5, '#8f6530')
  },
  biscuits: (g) => {
    for (const [x, y] of [
      [1, 5],
      [5, 2],
    ]) {
      R(g, x, y, 9, 9, '#e6b866')
      for (let i = 0; i < 9; i += 2) {
        R(g, x + i, y - 0.5, 1, 1, '#e6b866')
        R(g, x + i, y + 8.5, 1, 1, '#c08a3c')
      }
      R(g, x + 1, y + 1, 7, 7, '#f2cf88')
      for (const i of [2.5, 4.5, 6.5])
        for (const j of [2.5, 4.5, 6.5])
          R(g, x + i - 0.5, y + j - 0.5, 0.5, 0.5, '#a06c2c')
      R(g, x + 8.5, y + 1, 0.5, 8, '#c08a3c')
    }
  },
  chocolate: (g) => {
    R(g, 3, 1, 10, 9, '#6a3a22')
    for (const x of [3.5, 7, 10.5])
      for (const y of [1.5, 4.5, 7.5]) {
        R(g, x, y, 2.5, 2.5, '#8a5030')
        R(g, x, y, 2.5, 0.5, '#b07448')
      }
    R(g, 2, 9, 12, 6, '#7a4aa0')
    R(g, 2, 9, 12, 1, STEEL)
    R(g, 5, 11.5, 6, 1.5, YELLOW)
  },
  ravioli: (g) => {
    R(g, 3, 2, 10, 13, STEEL)
    R(g, 3, 4, 10, 9, RED)
    R(g, 3, 2, 10, 1, '#eef1f5')
    R(g, 5, 6, 6, 5, YELLOW)
    R(g, 6, 7, 4, 3, '#f7e2a0')
    R(g, 11.5, 4, 1.5, 9, '#a02e24')
  },
  pasta: (g) => {
    R(g, 4, 5, 8, 10, '#3f7fc4')
    for (let i = 0; i < 7; i++)
      R(g, 4.5 + i, 1 + (i % 3) * 0.5, 0.5, 5, i % 2 ? '#f0cf70' : '#d8ae48')
    R(g, 5.5, 8, 5, 4, '#f7e2a0')
    R(g, 4, 5, 8, 1, WHITE)
  },
  tomatoes: (g) => {
    disc(g, 7.5, 9, 6, 5, RED)
    disc(g, 5.5, 7, 1.5, 1, '#ff9a84')
    R(g, 5, 3.5, 6, 1, GREEN)
    R(g, 7, 2, 1.5, 4, '#3c7a34')
  },
  carrots: (g) => {
    for (const [x, y] of [
      [9.5, 4.5],
      [12, 6],
    ]) {
      poly(
        g,
        [
          [x - 2, y],
          [x + 1, y + 2.5],
          [x - 7, y + 8.5],
        ],
        '#f08a30',
      )
      line(g, x - 1.5, y + 1, x - 5, y + 6, 0.5, '#ffb060')
      line(g, x, y, x + 1, y - 3.5, 1, GREEN)
      line(g, x + 0.5, y + 1, x + 3, y - 1.5, 1, '#3c7a34')
    }
  },
  feed: (g) => {
    // A sack that is open at the top, with grain in it
    disc(g, 7.5, 9.5, 6, 5.5, '#d8b47a')
    R(g, 11.5, 6, 2, 7, '#b58d52')
    R(g, 3, 2.5, 9, 4, '#d8b47a')
    R(g, 3.5, 2, 8, 2, '#8a5230')
    for (const x of [4, 6, 8, 10]) R(g, x, 1.5, 1, 1, YELLOW)
    R(g, 3.5, 5.5, 8, 1, RED)
    // The head of a stag
    R(g, 6.5, 10, 2, 3.5, '#6a3a1d')
    R(g, 5.5, 10, 4, 1, '#6a3a1d')
    line(g, 6, 9.5, 4.5, 7.5, 0.5, '#6a3a1d')
    line(g, 8.5, 9.5, 10, 7.5, 0.5, '#6a3a1d')
  },
  lettuce: (g) => {
    disc(g, 7.5, 9, 6.5, 5, '#4f9a38')
    disc(g, 7.5, 8, 5.5, 4.5, '#86c84e')
    disc(g, 7, 7, 3.5, 3, '#b5e274')
    line(g, 7, 4.5, 7, 11, 0.5, '#e0f6a8')
    line(g, 3.5, 8, 5.5, 11, 0.5, '#4f9a38')
    line(g, 11.5, 8, 9.5, 11, 0.5, '#4f9a38')
  },
  eggs: (g) => {
    disc(g, 5, 9, 3.5, 4.5, '#f3dcc0')
    disc(g, 10.5, 10, 3.5, 4.5, WHITE)
    R(g, 3.5, 6.5, 1.5, 1.5, '#ffffff')
  },
  cocoa: (g) => {
    R(g, 3, 3, 10, 12, '#8a5030')
    R(g, 2.5, 1.5, 11, 2.5, YELLOW)
    R(g, 4.5, 6, 7, 6, WHITE)
    R(g, 6, 7.5, 4, 3, '#6a3a22')
    R(g, 11.5, 4, 1.5, 11, '#5f3520')
  },
  apples: (g) => {
    disc(g, 7.5, 9, 5.5, 5, '#d9483a')
    disc(g, 9.5, 9.5, 3, 4, '#e8b040')
    R(g, 7.5, 1.5, 1, 4, WOOD)
    R(g, 8.5, 2, 4, 1.5, GREEN)
    R(g, 4, 6, 1.5, 2, '#ffb0a0')
  },
  fish: (g) => {
    disc(g, 6.5, 8, 5.5, 3, '#7fa3b8')
    disc(g, 6.5, 9.5, 4.5, 1.5, '#dfe8ea')
    poly(
      g,
      [
        [11, 8],
        [15, 4],
        [15, 13],
      ],
      '#5f8298',
    )
    R(g, 3, 7, 1, 1, INK)
    for (const x of [6, 8, 10]) R(g, x, 6.5, 0.5, 1, '#5f8298')
  },
  bread: (g) => {
    disc(g, 7.5, 9, 6.5, 4.5, '#a8662e')
    disc(g, 7.5, 8, 6, 4, '#d99a4e')
    for (const x of [3.5, 7, 10.5]) line(g, x, 9, x + 1.5, 5.5, 1, '#f6dcaa')
  },
  cheese: (g) => {
    poly(
      g,
      [
        [1, 8],
        [10, 3],
        [14.5, 8],
      ],
      '#ffe07a',
    )
    R(g, 1, 8, 13.5, 5.5, YELLOW)
    R(g, 1, 12.5, 13.5, 1, '#d8a02c')
    for (const [x, y] of [
      [3, 9.5],
      [8, 10.5],
      [11.5, 9],
    ])
      disc(g, x, y, 1, 1, '#d8a02c')
  },
  lemonade: (g) => {
    R(g, 5.5, 0.5, 4, 1.5, RED)
    R(g, 6, 2, 3, 3, '#f6b05a')
    R(g, 4, 5, 7, 10, '#f08a3c')
    R(g, 4, 5, 1.5, 10, '#f9c07c')
    R(g, 4, 8, 7, 4, WHITE)
    disc(g, 7, 9.5, 1, 1, YELLOW)
  },
  gingerbread: (g) => {
    disc(g, 4.5, 5.5, 4, 3.8, '#8a4a26')
    disc(g, 10.5, 5.5, 4, 3.8, '#8a4a26')
    poly(
      g,
      [
        [0.5, 6.5],
        [14.5, 6.5],
        [7.5, 15],
      ],
      '#8a4a26',
    )
    for (let i = 0; i < 6; i++) {
      R(g, 1.5 + i * 1.1, 6 + i * 1.4, 1, 1, WHITE)
      R(g, 12.5 - i * 1.1, 6 + i * 1.4, 1, 1, WHITE)
    }
    for (const x of [3.5, 10]) R(g, x, 3, 2, 1, WHITE)
    disc(g, 7.5, 7.5, 1.8, 1.6, RED)
  },
  doughnuts: (g) => {
    disc(g, 7.5, 9, 7, 5, '#b8773a')
    disc(g, 7.5, 8.5, 7, 1, '#f0cf9a')
    disc(g, 7.5, 6, 6, 2.8, WHITE)
    for (const [x, y] of [
      [3, 7.5],
      [6, 8],
      [10, 8],
      [12, 7],
    ])
      R(g, x, y, 1, 1, WHITE)
    R(g, 6.5, 11, 2.5, 1.5, RED)
  },
  easterEggs: (g) => {
    disc(g, 5, 7.5, 4, 5.5, BLUE)
    R(g, 1.5, 6, 7, 1, YELLOW)
    for (const x of [2, 4.5, 7]) R(g, x, 8.5, 1, 1, WHITE)
    disc(g, 10.5, 10, 4, 4.8, RED)
    R(g, 7, 9, 7.5, 1, WHITE)
    for (const x of [8, 10, 12]) R(g, x, 11.5, 1, 1, YELLOW)
  },
  strawberries: (g) => {
    for (const [x, y, w] of [
      [5, 6.5, 4],
      [11, 10, 3.5],
    ]) {
      poly(
        g,
        [
          [x - w, y - 2],
          [x + w, y - 2],
          [x + w - 1, y + 2],
          [x, y + 5.5],
          [x - w + 1, y + 2],
        ],
        RED,
      )
      R(g, x - w + 1, y - 3, w * 2 - 2, 1.5, GREEN)
      R(g, x - 0.5, y - 5, 1, 2.5, '#3c7a34')
      for (const [u, v] of [
        [-2, 0],
        [1, 0],
        [-0.5, 2],
        [1.5, 2],
      ])
        R(g, x + u, y + v, 0.5, 0.5, YELLOW)
    }
  },
  plums: (g) => {
    disc(g, 5, 9.5, 4.2, 5, '#5a3f8a')
    disc(g, 10.5, 10, 4, 4.5, '#6d4fa0')
    R(g, 3, 6.5, 1, 3, '#a48cd0')
    R(g, 9, 7.5, 1, 2.5, '#b8a2e0')
    R(g, 5, 2, 1, 3.5, WOOD)
    R(g, 6, 2, 4, 1.5, GREEN)
  },
  barley: (g) => ears(g, YELLOW, '#c08a2c', true),
  wheat: (g) => ears(g, '#e2b27c', '#a8662e', false),
  darkMalt: (g) => {
    R(g, 3, 4, 10, 11, '#d8bc8c')
    R(g, 2.5, 7, 11, 7, '#d8bc8c')
    R(g, 11.5, 5, 1.5, 10, '#b0905c')
    disc(g, 7.5, 4, 5, 2, '#5a3420')
    for (const [x, y] of [
      [4, 3.5],
      [7, 3],
      [10, 4],
      [6, 4.5],
    ])
      R(g, x, y, 1.5, 0.5, '#a8662e')
    disc(g, 7.5, 10, 2.5, 2, '#5a3420')
  },
  hops: (g) => {
    R(g, 7, 0.5, 1, 3, '#3c7a34')
    R(g, 8, 1, 4.5, 2, GREEN)
    for (const [y, w] of [
      [4, 3],
      [6, 4.5],
      [8, 5],
      [10, 4.5],
      [12, 3],
      [14, 1.5],
    ])
      for (let x = -w; x < w; x += 2.5) {
        disc(g, 8.5 + x, y, 1.5, 1.5, '#7cc050')
        R(g, 7.5 + x, y - 1, 1.5, 1, '#b8e888')
      }
  },
  water: (g) => {
    R(g, 3, 5, 10, 10, STEEL)
    R(g, 11, 6, 2, 9, '#8a92a0')
    disc(g, 7.5, 5, 5.5, 2, '#eef1f5')
    disc(g, 7.5, 5, 4.5, 1.5, '#4f9fd8')
    R(g, 4.5, 4.5, 3, 0.5, '#d4f0ff')
    line(g, 2.5, 5, 5, 0.5, 1, INK)
    line(g, 5, 0.5, 10, 0.5, 1, INK)
    line(g, 10, 0.5, 12.5, 5, 1, INK)
    R(g, 3, 9, 10, 1, '#8a92a0')
  },
  lager: (g) => mug(g, '#f4b830', '#ffdc78'),
  wheatBeer: (g) => {
    for (let y = 4; y < 14; y += 0.5) {
      const half = y < 8 ? 4 : y < 11 ? 4 - (y - 8) * 0.6 : 2.5
      R(g, 7.5 - half, y, half * 2, 0.5, '#e89a34')
      R(g, 7.5 - half, y, 1, 0.5, '#ffd08a')
    }
    R(g, 4.5, 14, 6, 1.5, STEEL)
    disc(g, 7.5, 3, 4.5, 2.2, WHITE)
    R(g, 3.5, 3, 8, 2, WHITE)
  },
  darkBeer: (g) => mug(g, '#7a3f20', '#b8703c'),
  maltBeer: (g) => {
    mug(g, '#3f2418', '#6e4630')
    // A ring of green tells it from the ones with alcohol.
    R(g, 2.5, 9, 8, 2, GREEN)
  },
  hotCocoa: (g) => {
    R(g, 10.5, 7, 4, 1.5, '#a83426')
    R(g, 13, 7, 1.5, 5.5, '#a83426')
    R(g, 10.5, 11, 4, 1.5, '#a83426')
    R(g, 2, 5.5, 9, 9.5, '#d9483a')
    R(g, 2, 5.5, 1.5, 9.5, '#ef7a62')
    R(g, 2, 10, 9, 1.5, WHITE)
    disc(g, 6.5, 5.5, 4.5, 1.8, '#6a3a22')
    disc(g, 5.5, 5, 2.2, 1.4, WHITE)
    for (const x of [4.5, 8.5]) {
      R(g, x, 2, 1, 1.5, '#cfe0ec')
      R(g, x + 1, 0.5, 1, 1.5, '#cfe0ec')
    }
  },
  bratwurst: (g) => {
    R(g, 1, 9, 14, 4.5, '#dca860')
    R(g, 2, 12.5, 12, 1.5, '#b8803c')
    sausage(g, 0.5, 6, 15)
    for (let x = 2; x < 14; x += 0.5)
      R(g, x, 6.5 + Math.sin(x * 1.6), 0.5, 1, YELLOW)
    R(g, 1, 9, 14, 1, '#f0cf98')
  },
  punch: (g) => {
    R(g, 10.5, 7, 4, 1.5, '#2a4a7a')
    R(g, 13, 7, 1.5, 5.5, '#2a4a7a')
    R(g, 10.5, 11, 4, 1.5, '#2a4a7a')
    R(g, 2, 5.5, 9, 9.5, '#3f6fb0')
    R(g, 2, 5.5, 1.5, 9.5, '#7aa4dc')
    for (const [x, y] of [
      [4.5, 9],
      [8, 8],
      [6.5, 11.5],
    ])
      R(g, x, y, 1, 1, WHITE)
    disc(g, 6.5, 5.5, 4.5, 1.8, '#8a2038')
    disc(g, 8, 5, 1.6, 1, '#f0a030')
    for (const x of [4.5, 8.5]) {
      R(g, x, 2, 1, 1.5, '#cfe0ec')
      R(g, x + 1, 0.5, 1, 1.5, '#cfe0ec')
    }
  },
  fries: (g) => {
    for (const [x, y] of [
      [3, 3],
      [5, 1],
      [7, 2],
      [9, 0.5],
      [11, 3],
    ]) {
      R(g, x, y, 1.5, 9, '#f2c040')
      R(g, x, y, 0.5, 9, '#ffe08a')
    }
    for (let y = 7; y < 15; y += 0.5) {
      const half = 6 - (y - 7) * 0.2
      R(g, 7.5 - half, y, half * 2, 0.5, '#d9402f')
      R(g, 7.5 - half, y, 1, 0.5, '#f0705a')
    }
    R(g, 5, 9, 5, 3, WHITE)
  },
  schnitzel: (g) => {
    disc(g, 7.5, 10, 7.5, 4.5, '#b9c0c8')
    disc(g, 7.5, 9.5, 7, 4, WHITE)
    disc(g, 6, 8.5, 5, 3, '#b8702c')
    disc(g, 6, 8, 4.5, 2.5, '#dc9a48')
    for (let i = 0; i < 9; i++)
      R(g, 2.5 + ((i * 3.3) % 7), 6.5 + ((i * 1.7) % 3), 1, 0.5, '#f4c878')
    disc(g, 11.5, 10.5, 1.8, 1.5, '#ffe14a')
    R(g, 11, 10, 1, 1, '#fff6b8')
    R(g, 8.5, 11.5, 2, 1, GREEN)
  },
  pretzel: (g) => {
    const dough = (x: number, y: number) => {
      disc(g, x, y, 1.1, 1.1, '#a8582a')
      disc(g, x - 0.2, y - 0.3, 0.7, 0.6, '#c87a34')
    }
    // Three rings, so that the three holes of a pretzel stay open.
    for (const [x, y, r] of [
      [3.9, 6, 3],
      [11.1, 6, 3],
      [7.5, 10.6, 3],
    ])
      for (let a = 0; a < 6.3; a += 0.2)
        dough(x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r)
    for (const [x, y] of [
      [1.5, 8],
      [5, 12.5],
      [10, 12.5],
      [13, 8],
    ])
      R(g, x, y, 0.8, 0.8, WHITE)
  },
  margherita: (g) =>
    pizza(g, [
      [4, 6, WHITE],
      [8.5, 5, WHITE],
      [6, 9.5, WHITE],
      [6.5, 7, GREEN],
      [10, 8.5, GREEN],
    ]),
  salamiPizza: (g) =>
    pizza(g, [
      [4, 5.5, RED],
      [8, 5, RED],
      [10, 7.5, RED],
      [6, 7.5, '#b8372a'],
      [7.5, 10, RED],
      [4, 9, '#b8372a'],
    ]),
  mushroomPizza: (g) =>
    pizza(g, [
      [4, 6, '#f2e6d0'],
      [8, 5, '#c8a888'],
      [10, 8, '#f2e6d0'],
      [6, 8, '#c8a888'],
      [7.5, 10, '#f2e6d0'],
    ]),
  gyros: (g) => {
    for (let y = 4; y < 15; y += 0.5) {
      const half = 6 - (y - 4) * 0.35
      R(g, 7.5 - half, y, half * 2, 0.5, '#e0b070')
      R(g, 7.5 - half, y, 1, 0.5, '#f4d8a0')
    }
    for (let i = 0; i < 7; i++)
      disc(
        g,
        2.5 + i * 1.7,
        4 + (i % 2),
        1.3,
        1.3,
        i % 2 ? '#8a4a28' : '#b8703c',
      )
    R(g, 3, 1.5, 3, 2, GREEN)
    R(g, 6.5, 1, 3, 2, RED)
    R(g, 10, 2, 2.5, 2, WHITE)
    R(g, 5, 10, 5, 5, WHITE)
  },
  souvlaki: (g) => {
    line(g, 1, 14.5, 14.5, 1, 0.5, '#e8c890')
    for (let i = 0; i < 5; i++) {
      const x = 3.5 + i * 2.1,
        y = 12 - i * 2.1
      disc(g, x, y, 1.9, 1.9, i % 2 ? RED : '#8a4a28')
      disc(g, x - 0.4, y - 0.5, 1, 1, i % 2 ? '#f08070' : '#b8703c')
    }
    R(g, 10, 11, 3.5, 3, '#ffe14a')
  },
  greekSalad: (g) => {
    disc(g, 7.5, 7, 7, 3.5, GREEN)
    for (const [x, y, c] of [
      [3, 6, RED],
      [9.5, 7.5, RED],
      [6, 8.5, '#4a3a5a'],
      [11.5, 5.5, '#4a3a5a'],
      [4, 8, '#9ad070'],
    ] as const)
      R(g, x, y, 2, 1.5, c)
    R(g, 5.5, 3.5, 5, 3, WHITE)
    R(g, 5.5, 6, 5, 0.5, '#c9d2dc')
    for (let y = 8.5; y < 14.5; y += 0.5) {
      const half = 7 - (y - 8.5) * 0.7
      R(g, 7.5 - half, y, half * 2, 0.5, y < 10 ? '#5a94d4' : '#2f6ab0')
    }
  },
  tzatziki: (g) => {
    disc(g, 6, 9, 6, 4.5, '#2f6ab0')
    disc(g, 6, 7.5, 5.5, 3, WHITE)
    R(g, 3, 7, 1.5, 0.5, GREEN)
    R(g, 6, 6, 1.5, 0.5, GREEN)
    R(g, 7, 8.5, 1.5, 0.5, GREEN)
    disc(g, 12, 11, 3, 3.5, '#b8742e')
    disc(g, 11.7, 10.5, 2.3, 2.8, '#f0cc88')
  },
  baklava: (g) => {
    for (let y = 3; y < 9; y += 0.5) {
      const half = 1 + (y - 3) * 1.1
      R(g, 7.5 - half, y, half * 2, 0.5, '#dc9a38')
      R(g, 7.5 - half, y, half, 0.5, '#f0b850')
    }
    for (let i = 0; i < 4; i++)
      R(g, 0.9, 9 + i * 1.3, 13.2, 1.3, i % 2 ? '#8a4a28' : '#f0cc88')
    R(g, 6, 5.5, 3, 1.5, '#7ab050')
  },
  frappe: (g) => {
    line(g, 9, 8, 11.5, 0, 1, RED)
    for (let y = 3; y < 15; y += 0.5) {
      const half = 4.5 - (y - 3) * 0.12
      R(g, 7 - half, y, half * 2, 0.5, y < 6 ? '#f4e6cc' : '#8a5230')
      R(g, 7 - half, y, 1, 0.5, y < 6 ? WHITE : '#c98f58')
    }
    R(g, 5, 8, 2.5, 2.5, '#b88458')
    R(g, 8, 10, 2, 2, '#b88458')
  },
  appleJuice: (g) => {
    R(g, 5.5, 0, 4, 2, RED)
    R(g, 6, 2, 3, 2, '#f0cc50')
    for (let y = 4; y < 15; y += 0.5) {
      const half = Math.min(4, 1.5 + (y - 4) * 0.8)
      R(g, 7.5 - half, y, half * 2, 0.5, '#e8b030')
      R(g, 7.5 - half, y, 1, 0.5, '#ffe48a')
    }
    R(g, 3.5, 8, 8, 5, WHITE)
    disc(g, 7.5, 10.5, 1.8, 1.8, RED)
    R(g, 7.5, 8.2, 1.5, 1, GREEN)
  },
  iceCream: (g) => {
    for (let y = 7; y < 15; y += 0.5) {
      const half = 3.7 - (y - 7) * 0.45
      R(g, 7.5 - half, y, half * 2, 0.5, y % 2 ? '#c98f58' : '#e8b878')
    }
    disc(g, 5, 5.5, 3, 2.5, '#f2a0b4')
    disc(g, 10, 5.5, 3, 2.5, '#8a5230')
    disc(g, 7.5, 3, 3, 2.7, WHITE)
    R(g, 6, 1.5, 1.5, 0.5, '#fff')
  },
  cone: (g) => {
    for (let y = 7.5; y < 15.5; y += 0.5) {
      const half = 4 - (y - 7.5) * 0.47
      R(g, 7.5 - half, y, half * 2, 0.5, y % 2 ? '#c98f58' : '#e8b878')
    }
    disc(g, 5, 6, 3, 2.5, '#9ccf7a')
    disc(g, 10, 6, 3, 2.5, '#f2a0b4')
    disc(g, 7.5, 3.2, 3, 2.7, '#fbe6a8')
    R(g, 6, 1.5, 1.5, 0.5, '#fff')
  },
  sundae: (g) => {
    line(g, 11, 6, 14, 0.5, 1.5, '#c98f58')
    disc(g, 4.5, 6, 2.8, 2.5, '#f2a0b4')
    disc(g, 10, 6, 2.8, 2.5, '#8a5230')
    disc(g, 7.3, 4.5, 3, 2.7, WHITE)
    disc(g, 7.5, 1.8, 1.2, 1.2, RED)
    for (let y = 7; y < 12; y += 0.5) {
      const half = 5.5 - (y - 7) * 0.9
      R(g, 7.5 - half, y, half * 2, 0.5, '#b9dcea')
      R(g, 7.5 - half, y, 1, 0.5, '#eef8fc')
    }
    R(g, 7, 12, 1.5, 2, '#9cc4d6')
    R(g, 4.5, 14, 6.5, 1, '#9cc4d6')
  },
  spaghettiIce: (g) => {
    for (let i = 0; i < 26; i++) {
      const x = 2 + ((i * 3.7) % 10),
        y = 5 + ((i * 1.9) % 4)
      R(g, x, y, 2.5, 0.5, i % 2 ? '#fbe6a8' : '#e9c878')
      R(g, x + 2, y, 0.5, 1.5, '#fff3cc')
    }
    disc(g, 7.5, 4.5, 4, 2, RED)
    R(g, 5, 4, 1.5, 0.5, '#f0705a')
    for (const [x, y] of [
      [6, 2.5],
      [8, 3],
      [9.5, 4],
      [7, 4.5],
    ])
      R(g, x, y, 1.5, 0.5, WHITE)
    disc(g, 7.5, 10.5, 7, 2, '#b9dcea')
    for (let y = 10.5; y < 14; y += 0.5) {
      const half = 7 - (y - 10) * 1.2
      R(g, 7.5 - half, y, half * 2, 0.5, '#9cc4d6')
    }
    R(g, 4.5, 14, 6.5, 1, '#7fb0c6')
  },
  breakfast: (g) => {
    plate(g)
    disc(g, 4.5, 9, 3, 2, '#fffdf4')
    disc(g, 4.5, 8.7, 1.3, 1, '#f6b52e')
    disc(g, 10.5, 7.5, 3.5, 2.5, '#c98a48')
    disc(g, 10.2, 6.8, 2.8, 1.6, '#e6b070')
    R(g, 9, 6, 2.5, 0.5, '#f8d8a0')
    R(g, 7, 10.5, 4, 1.5, '#ffe14a')
    R(g, 7, 12, 4, 0.5, '#e0b428')
    disc(g, 12.5, 11, 1.3, 1, RED)
  },
  burger: (g) => {
    disc(g, 7.5, 6, 6.5, 4, '#c98a48')
    disc(g, 7, 5.2, 5.5, 2.8, '#e6b070')
    for (const [x, y] of [
      [4, 4.5],
      [7, 3.5],
      [10, 4.5],
      [6, 6],
      [9, 6],
    ])
      R(g, x, y, 1, 0.5, '#fff3cc')
    R(g, 0.5, 8, 14, 1.5, GREEN)
    for (let x = 1; x < 14; x += 3) R(g, x, 9, 1.5, 1, GREEN)
    R(g, 1.5, 9, 12, 1, RED)
    R(g, 1, 10, 13, 2, '#6e3a20')
    R(g, 2, 10, 9, 1, '#ffd24a')
    R(g, 1.5, 12, 12, 2.5, '#d89a58')
    R(g, 2.5, 14, 10, 0.5, '#b87840')
  },
  bowlPasta: (g) => {
    for (let i = 0; i < 24; i++)
      R(
        g,
        2 + ((i * 3.7) % 9.5),
        6 + ((i * 1.9) % 4),
        2.5,
        0.5,
        i % 2 ? '#f6d98a' : '#dcb050',
      )
    disc(g, 7.5, 5.8, 3.8, 2, RED)
    R(g, 5.5, 5, 1.5, 0.5, '#f0705a')
    R(g, 7.5, 3.5, 2, 1, GREEN)
    R(g, 6.5, 4, 1.5, 1, GREEN)
    for (let y = 9.5; y < 14; y += 0.5) {
      const half = 7 - (y - 9.5) * 0.8
      R(g, 7.5 - half, y, half * 2, 0.5, WHITE)
      R(g, 7.5 + half - 1.5, y, 1.5, 0.5, '#cfd6de')
    }
    R(g, 4.5, 14, 6.5, 1, '#b9c0c8')
  },
  bananas: (g) => {
    for (const [dx, dy, tone] of [
      [3, 1.5, '#d9a520'],
      [1.5, 0.5, '#f0c030'],
      [0, 0, YELLOW],
    ] as const)
      for (let i = 0; i <= 22; i++) {
        const a = 0.25 + (i / 22) * 1.75,
          r = 1.8 * Math.sin((i / 22) * Math.PI) + 0.4
        disc(
          g,
          3 + dx + Math.cos(a) * 8,
          3 + dy + Math.sin(a) * 7.5,
          r,
          r,
          tone,
        )
      }
    R(g, 11, 2.5, 3, 2.5, WOOD)
  },
  yoghurt: (g) => {
    for (let y = 4; y < 14.5; y += 0.5) {
      const half = 5.5 - (y - 4) * 0.13
      R(g, 7.5 - half, y, half * 2, 0.5, WHITE)
      R(g, 7.5 + half - 1.5, y, 1.5, 0.5, '#d9d2c2')
    }
    R(g, 1.5, 2.5, 12, 2, STEEL)
    R(g, 1.5, 2.5, 12, 0.5, '#eef1f5')
    R(g, 2.5, 7, 10, 4.5, '#f2a9c0')
    disc(g, 6, 9, 1.7, 1.7, RED)
    disc(g, 9.5, 9.5, 1.4, 1.4, RED)
    R(g, 5.5, 7, 1.5, 0.5, GREEN)
  },
  muesli: (g) => {
    R(g, 2, 1, 11, 14, '#f08a3c')
    R(g, 11.5, 1, 1.5, 14, '#c9642a')
    R(g, 2, 1, 11, 1, '#f8b070')
    R(g, 3, 3, 8, 2, WHITE)
    for (let y = 8; y < 12; y += 0.5) {
      const half = 4 - (y - 8) * 0.5
      R(g, 7 - half, y, half * 2, 0.5, WHITE)
    }
    R(g, 3.5, 7, 7, 1, '#e8c890')
    for (const x of [4, 6.5, 9]) R(g, x, 6.5, 1, 1, x === 6.5 ? RED : WOOD)
  },
  crisps: (g) => {
    R(g, 2, 1.5, 11, 13, RED)
    R(g, 11, 2.5, 2, 11, '#a02e24')
    for (const y of [1, 14])
      for (let x = 2; x < 13; x += 1) R(g, x, y, 0.5, 1, STEEL)
    R(g, 3, 4, 8, 2, WHITE)
    disc(g, 6, 9.5, 2.5, 1.8, YELLOW)
    disc(g, 9, 11, 2.2, 1.5, '#e8b030')
    R(g, 5, 9, 1, 0.5, '#fff3b0')
  },
  gummies: (g) => {
    R(g, 2, 1.5, 11, 13, '#e88ab4')
    R(g, 11, 2.5, 2, 11, '#c9608f')
    for (const y of [1, 14])
      for (let x = 2; x < 13; x += 1) R(g, x, y, 0.5, 1, '#c9608f')
    R(g, 3, 3.5, 8, 2, WHITE)
    for (const [x, y, c] of [
      [4.5, 8.5, RED],
      [8.5, 8, GREEN],
      [4.5, 12, YELLOW],
      [8.5, 11.5, BLUE],
    ] as const) {
      disc(g, x, y, 1.4, 1.4, c)
      R(g, x - 0.5, y - 1, 0.5, 0.5, '#fff')
    }
  },
  frozenPizza: (g) => {
    R(g, 1, 1, 14, 14, GREEN)
    R(g, 1, 1, 14, 1, '#9ad070')
    R(g, 1, 13.5, 14, 1.5, '#3c7a34')
    R(g, 2, 2.5, 7, 1.5, WHITE)
    disc(g, 8, 9, 5, 4, '#dda050')
    disc(g, 8, 9, 4, 3, YELLOW)
    for (const [x, y] of [
      [6, 7.5],
      [9, 8],
      [7, 10],
    ])
      R(g, x, y, 1.5, 1.5, RED)
    R(g, 12, 2.5, 0.5, 2.5, WHITE)
    R(g, 11, 3.5, 2.5, 0.5, WHITE)
  },
  icePop: (g) => {
    R(g, 6.5, 10, 2, 5, '#e8c890')
    R(g, 8, 10, 0.5, 5, '#b98a54')
    for (const [y, h, tone, dark] of [
      [1.5, 3.5, RED, '#a02e24'],
      [5, 3, YELLOW, '#c9942a'],
      [8, 3, GREEN, '#3c7a34'],
    ] as const) {
      R(g, 4, y, 7, h, tone)
      R(g, 9.5, y, 1.5, h, dark)
    }
    R(g, 4.5, 1, 6, 0.5, RED)
    R(g, 5, 2.5, 1, 7, 'rgba(255,255,255,.5)')
  },
  sushi: (g) => {
    R(g, 0.5, 12.5, 14.5, 2, INK)
    for (const [x, tone] of [
      [0.5, '#f08a3c'],
      [8, RED],
    ] as const) {
      R(g, x, 9, 6.5, 3.5, WHITE)
      R(g, x - 0.5, 7.5, 7.5, 2, tone)
      for (const u of [1, 3.5]) R(g, x + u, 7.5, 0.5, 2, '#ffd9c0')
    }
    for (const [x, tone] of [
      [4, GREEN],
      [11, '#f08a3c'],
    ] as const) {
      disc(g, x, 4, 3, 2.8, '#2a3a30')
      disc(g, x, 3.8, 2.3, 2, WHITE)
      disc(g, x, 3.8, 1, 0.9, tone)
    }
  },
  orangeJuice: (g) => {
    line(g, 7, 7, 10.5, 0.5, 1, RED)
    for (let y = 4; y < 14.5; y += 0.5) {
      const half = 4.5 - (y - 4) * 0.12
      R(g, 6.5 - half, y, half * 2, 0.5, y < 5.5 ? '#dff0f6' : '#f6a030')
      R(g, 6.5 + half - 1, y, 1, 0.5, y < 5.5 ? '#b9dcea' : '#d97a1c')
    }
    R(g, 3.5, 6.5, 1, 6, '#ffd08a')
    disc(g, 11.5, 5, 3, 3, '#f08a3c')
    disc(g, 11.5, 5, 2.3, 2.3, '#ffc060')
    R(g, 11, 3, 0.5, 4, WHITE)
    R(g, 9.5, 5, 4, 0.5, WHITE)
  },
  coffee: (g) => {
    disc(g, 7, 13.5, 7, 1.8, '#c3c9d2')
    R(g, 11, 7.5, 3, 1, WHITE)
    R(g, 13, 7.5, 1, 4, WHITE)
    R(g, 11, 10.5, 3, 1, WHITE)
    for (let y = 6.5; y < 13.5; y += 0.5) {
      const half = 5 - Math.max(0, y - 10) * 0.7
      R(g, 6.5 - half, y, half * 2, 0.5, WHITE)
      R(g, 6.5 + half - 1, y, 1, 0.5, '#d8cfbc')
    }
    disc(g, 6.5, 6.5, 5, 1.6, '#e9dfcc')
    disc(g, 6.5, 6.5, 4, 1.1, '#5a3420')
    R(g, 5, 6, 2, 0.5, '#a87442')
    for (const x of [4, 7.5]) {
      R(g, x, 2.5, 1, 1.5, '#cfe0ec')
      R(g, x + 1, 1, 1, 1.5, '#cfe0ec')
    }
  },
  cherryCake: (g) => {
    plate(g)
    poly(
      g,
      [
        [2, 7],
        [12, 4],
        [14, 7],
        [14, 11],
        [3, 11],
      ],
      '#5a3420',
    )
    R(g, 3, 8, 11, 1, WHITE)
    for (let x = 3.5; x < 13; x += 2.5) R(g, x, 9, 1.5, 1, RED)
    poly(
      g,
      [
        [2, 7],
        [11, 3],
        [14, 7],
      ],
      WHITE,
    )
    disc(g, 10.5, 3.5, 1.4, 1.4, RED)
    R(g, 10, 2.8, 0.5, 0.5, '#ffb0a0')
  },
  waffle: (g) => {
    plate(g)
    disc(g, 7.5, 8.5, 6, 3.5, '#b8742e')
    disc(g, 7.5, 8, 6, 3.5, '#e0a24c')
    for (let x = 3; x < 12; x += 2.5)
      for (let y = 6; y < 11; y += 2) R(g, x, y, 1.5, 1, '#b8742e')
    disc(g, 7.5, 6, 2.8, 1.8, WHITE)
    disc(g, 7.5, 4.5, 1.8, 1.5, '#fff')
    disc(g, 10.5, 7.5, 1, 1, RED)
  },
}
/** A pizza from above, a little flat, with something on it. */
function pizza(g: Ctx, on: [x: number, y: number, colour: string][]) {
  disc(g, 7.5, 8.5, 7, 6, '#b8742e')
  disc(g, 7.5, 8, 7, 6, '#dda050')
  disc(g, 7.5, 8, 5.7, 4.7, '#d9583a')
  disc(g, 7.5, 8, 5.2, 4.2, '#ffd257')
  for (const [x, y, colour] of on) R(g, x, y, 2, 1.5, colour)
}
/** An ear of corn that leans to the right; barley has long awns. */
function ears(g: Ctx, light: string, dark: string, awns: boolean) {
  line(g, 3, 15, 7, 8, 1, dark)
  for (let i = 0; i < 5; i++) {
    const x = 6 + i * 1.1,
      y = 9.5 - i * 1.7
    if (awns) {
      line(g, x - 1, y, x - 3, y - 4, 0.5, dark)
      line(g, x + 3, y, x + 5, y - 3, 0.5, dark)
    }
    disc(g, x - 1, y, 1.3, 1, light)
    disc(g, x + 2, y + 0.5, 1.3, 1, dark)
    disc(g, x + 0.5, y - 0.5, 1, 1, light)
  }
}
function mug(g: Ctx, beer: string, light: string) {
  R(g, 10.5, 6, 4, 1.5, STEEL)
  R(g, 13, 6, 1.5, 7, STEEL)
  R(g, 10.5, 11.5, 4, 1.5, STEEL)
  R(g, 2, 4, 9, 11, STEEL)
  R(g, 2.5, 5, 8, 9, beer)
  R(g, 3.5, 6, 1, 7, light)
  R(g, 8, 6, 0.5, 7, light)
  disc(g, 6.5, 3.5, 5, 2, WHITE)
  R(g, 2, 4, 9.5, 1.5, WHITE)
  R(g, 3, 5.5, 2, 1.5, WHITE)
}
const SUPPLY: Record<Supply, Draw> = {
  presents: (g) => {
    R(g, 2, 7, 12, 8, RED)
    R(g, 1, 5, 14, 3, '#e8604e')
    R(g, 2, 8, 12, 0.5, '#9c2c26')
    R(g, 7, 5, 2, 10, YELLOW)
    R(g, 2, 11, 12, 1, YELLOW)
    disc(g, 5, 3.5, 2.5, 1.8, YELLOW)
    disc(g, 10.5, 3.5, 2.5, 1.8, YELLOW)
    disc(g, 5, 3.5, 1, 0.6, '#c9942a')
    disc(g, 10.5, 3.5, 1, 0.6, '#c9942a')
    R(g, 7, 3, 2, 2, '#c9942a')
  },
  pumpkins: (g) => pumpkin(g, 7.5, 9, true),
}

/** A pumpkin with a face, around its middle; `lit` by a candle inside. */
export function pumpkin(
  g: Ctx,
  x: number,
  y: number,
  lit: boolean,
  big = 1,
  face = true,
) {
  const at = (u: number, v: number, w: number, h: number, c: string) =>
      R(g, x + u * big, y + v * big, w * big, h * big, c),
    glow = lit ? '#ffe27a' : '#5a3420'
  disc(g, x, y, 7 * big, 5.5 * big, '#d8742a')
  disc(g, x - 3.5 * big, y, 3 * big, 5 * big, '#f08a3c')
  disc(g, x + 3.5 * big, y, 3 * big, 5 * big, '#e67e32')
  disc(g, x, y, 2.5 * big, 5.3 * big, '#f59a4e')
  at(-1, -8, 2, 3, '#3c7a34')
  at(0.5, -8.5, 2, 1, '#5fae45')
  if (!face) return
  at(-4, -2, 2.5, 2, glow)
  at(2, -2, 2.5, 2, glow)
  at(-0.5, 0, 1.5, 1, glow)
  at(-4, 1.5, 8.5, 1.5, glow)
  at(-2.5, 1.5, 1.5, 0.5, '#d8742a')
  at(1.5, 1.5, 1.5, 0.5, '#d8742a')
  at(-3, 3, 6.5, 0.5, glow)
}

const DISH: Record<Dish, Draw> = {
  marshmallow: (g) => {
    line(g, 1, 14, 7, 8, 1, WOOD)
    g.save()
    g.translate(5.5, 2)
    g.scale(1.6, 1.6)
    mallow(g, 0, 0, '#eec07c')
    R(g, 0, 3, 4, 1.5, '#a8662e')
    R(g, 2.5, 1, 1, 1, '#b8773a')
    g.restore()
  },
  stickBread: (g) => {
    line(g, 1, 14, 14, 1, 1, WOOD)
    for (let i = 0; i < 5; i++) {
      disc(
        g,
        5 + i * 1.8,
        9.5 - i * 1.8,
        2.4,
        1.6,
        i % 2 ? '#d99a4e' : '#efbd74',
      )
      R(g, 4 + i * 1.8, 10.5 - i * 1.8, 2.5, 0.5, '#a8662e')
    }
  },
  hotDog: (g) => {
    disc(g, 7.5, 10, 7, 3.5, '#d99a4e')
    sausage(g, 0.5, 6, 14)
    for (let i = 1; i < 14; i += 0.5)
      R(g, i, 6.5 + Math.sin(i * 2) * 0.8, 0.5, 1, YELLOW)
    R(g, 1.5, 9.5, 12, 1, '#efbd74')
  },
  bakedPotato: (g) => {
    disc(g, 7.5, 10, 7, 4, STEEL)
    for (const [x, y] of [
      [2, 9],
      [5, 12],
      [10, 12],
      [12, 9],
    ])
      R(g, x, y, 2, 0.5, '#ffffff')
    disc(g, 7.5, 7.5, 4.5, 2.5, '#c79a56')
    disc(g, 7.5, 7, 3.5, 1.5, '#fbe7a8')
    disc(g, 7.5, 6, 2, 1.2, WHITE)
    R(g, 7, 5, 0.5, 1, GREEN)
    R(g, 8.5, 6, 0.5, 1, GREEN)
  },
  smore: (g) => {
    R(g, 1.5, 3, 12, 3, '#e6b866')
    R(g, 1.5, 3, 12, 1, '#f6dc9c')
    R(g, 2, 6, 11, 3.5, WHITE)
    R(g, 3, 9, 2, 1.5, WHITE)
    R(g, 1.5, 9.5, 12, 2, '#6a3a22')
    R(g, 9, 11, 1.5, 1.5, '#6a3a22')
    R(g, 1.5, 11.5, 12, 2.5, '#e6b866')
    R(g, 3, 9, 2, 1.5, WHITE)
  },
  bakedApple: (g) => {
    plate(g)
    disc(g, 7.5, 7.5, 4.5, 3.8, '#c2482e')
    disc(g, 6, 6.5, 1.5, 1, '#ef9a70')
    disc(g, 7.5, 4.5, 2, 1, '#6a3a22')
    R(g, 6, 11, 5, 1, '#f7e2a0')
  },
  hotRavioli: (g) => {
    plate(g)
    disc(g, 7.5, 9, 5, 2, '#c8402a')
    for (const [x, y] of [
      [3.5, 7],
      [7, 6],
      [9, 8],
      [5.5, 9],
    ]) {
      R(g, x, y, 3.5, 2.5, '#f2cf88')
      R(g, x + 1, y + 0.5, 1.5, 1, '#fbe7b8')
    }
  },
  vegetableSoup: (g) => {
    plate(g)
    disc(g, 7.5, 9, 5.5, 2.5, '#d9a53c')
    for (const [x, y, c] of [
      [4, 8, '#f08a30'],
      [7, 7.5, '#f2e0a0'],
      [9.5, 9, '#f08a30'],
      [6, 10, GREEN],
      [10, 7.5, GREEN],
    ] as const)
      R(g, x, y, 1.5, 1, c)
  },
  tomatoPasta: (g) => {
    plate(g)
    disc(g, 7.5, 8.5, 5.5, 2.8, '#f0cf70')
    for (let i = 0; i < 9; i++)
      R(g, 3 + i, 7.5 + ((i * 3) % 4), 2, 0.5, '#c99a3a')
    disc(g, 7.5, 6.5, 3.5, 1.8, RED)
    R(g, 7, 4, 2, 1.5, GREEN)
  },
  friedEgg: (g) => {
    disc(g, 6.5, 9.5, 6, 4, INK)
    R(g, 12, 7, 4, 1.5, WOOD)
    disc(g, 6.5, 9, 4.5, 2.5, WHITE)
    disc(g, 6.5, 8.5, 1.8, 1.3, YELLOW)
    R(g, 6, 8, 1, 0.5, '#fff3b0')
  },
  hotCocoa: (g) => {
    R(g, 2, 5, 9, 9, RED)
    R(g, 9.5, 5, 1.5, 9, '#a02e24')
    R(g, 11, 7, 3, 1.5, RED)
    R(g, 12.5, 7, 1.5, 5, RED)
    R(g, 11, 11, 3, 1.5, RED)
    R(g, 2.5, 5, 8, 1.5, '#8a5030')
    mallow(g, 3.5, 2.5)
    mallow(g, 6.5, 3)
    for (const x of [4, 6.5]) R(g, x, 9, 1, 1, WHITE)
  },
  panPizza: (g) => {
    disc(g, 6.5, 9.5, 6.5, 5, INK)
    R(g, 12, 6.5, 4, 1.5, WOOD)
    disc(g, 6.5, 9, 5, 3.6, '#dda050')
    disc(g, 6.5, 9, 4, 2.7, YELLOW)
    for (const [x, y] of [
      [4, 8],
      [7.5, 7.5],
      [6, 10],
    ])
      R(g, x, y, 1.5, 1, RED)
  },
  friedFish: (g) => {
    plate(g)
    disc(g, 6.5, 8.5, 5, 2.3, '#c98a44')
    poly(
      g,
      [
        [10.5, 8.5],
        [14, 6],
        [14, 11],
      ],
      '#a8662e',
    )
    for (const x of [4.5, 6.5, 8.5]) R(g, x, 7, 0.5, 3, '#6a3a1d')
    R(g, 3, 8, 0.5, 0.5, INK)
    disc(g, 11, 11, 1.8, 1, YELLOW)
  },
}

const drawn = new Map<Draw, Canvas>()
function icon(draw: Draw): Canvas {
  let c = drawn.get(draw)
  if (!c) {
    const [d, g] = mk(16, 16)
    draw(g)
    drawn.set(draw, (c = outline(d)))
  }
  return c
}
export const supplyIcon = (supply: Supply) => icon(SUPPLY[supply])
export const foodIcon = (food: Food) => icon(FOOD[food])
export const dishIcon = (dish: Dish) => icon(DISH[dish])
