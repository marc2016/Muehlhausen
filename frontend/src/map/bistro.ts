import { type Guest, guestsAt } from '../pub/guests'
import { free } from './calendar'
import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  outline,
  person,
  put,
  R,
} from './art'
import { CREAM, front, keeper, OAK, plant, room, STEEL } from './marketShops'
import type { Seat } from './pub'
import { clock, LINE, row, Shop, sign, type Stand } from './shop'

/**
 * The large restaurant at the market place of Unna: a café by day and a bar in the evening. A
 * restaurant stands there in reality; its front and its room are invented, and it has no name.
 */

const RED = ['#6e1f22', '#94302f', '#b8443e', '#d8685a'],
  BRASS = ['#8a6a2a', '#d8a53a', '#ffe08a'],
  GLASS = '#dff0f6'

/** From these hours on so many of the seats are taken, from 0 to 1. */
const BUSY = [
  [0, 0.3],
  [1, 0],
  [8, 0.45],
  [12, 0.7],
  [14, 0.45],
  [18, 0.8],
  [22, 0.5],
] as const
/** How full the restaurant is, with the local time in the UTC fields. */
export function bistroFullness(time: Date): number {
  const full = BUSY.findLast(([from]) => time.getUTCHours() >= from)![1],
    day = time.getUTCDay()
  return full && full + (free(time) || day === 5 || day === 6 ? 0.2 : 0)
}

export const bistroFront = front({
  sign: 'CAFÉ RESTAURANT',
  band: '#3a2224',
  ink: '#ffe08a',
  frame: '#5a3428',
  stripes: [RED[2], CREAM],
  display(g, x, y, w) {
    // Tables at the window, each below its lamp
    for (let at = x + 8; at < x + w - 4; at += 15) {
      R(g, at - 0.5, y - 13, 0.5, 2, LINE)
      R(g, at - 2, y - 11, 4, 1.5, RED[1])
      R(g, at - 1, y - 9.5, 2, 0.5, '#fff6d0')
      R(g, at - 4, y - 3.5, 8, 1, OAK[2])
      R(g, at - 0.5, y - 2.5, 1, 2.5, OAK[0])
      for (const side of [-6, 5]) {
        R(g, at + side, y - 5, 1, 5, RED[0])
        R(g, at + (side < 0 ? side : side - 2), y - 2.5, 3, 1, RED[1])
      }
      R(g, at - 2.5, y - 5, 1.5, 1.5, '#fff')
      R(g, at + 1, y - 5.5, 1.5, 2, BRASS[1])
    }
    R(g, x, y - 1, w, 1, OAK[1])
  },
  outside(g, x, y, w) {
    // Lamps of brass beside the door, and box trees at both ends
    for (const at of [x + w / 2 - 10.5, x + w / 2 + 9.5]) {
      R(g, at, y - 17, 1.5, 3, BRASS[2])
      R(g, at - 0.5, y - 18, 2.5, 1, BRASS[0])
    }
    for (const at of [x + 5, x + w - 5]) {
      R(g, at - 3, y - 4, 6, 4, '#3a2224')
      R(g, at - 3, y - 4, 6, 0.5, BRASS[1])
      disc(g, at, y - 7, 3.5, 3.5, '#3c7a34')
      disc(g, at - 1, y - 8, 1.5, 1.5, '#5fae45')
    }
  },
})

const drawn = (w: number, h: number, draw: (g: Ctx) => void) => () => {
  const [c, g] = mk(w, h)
  draw(g)
  return outline(c, LINE)
}

/** The shelf behind the bar: bottles and glasses before a mirror. */
const shelves = drawn(104, 46, (g) => {
  R(g, 0, 0, 104, 46, OAK[0])
  R(g, 0, 0, 104, 2, OAK[2])
  R(g, 3, 4, 98, 26, '#8fb4bc')
  R(g, 3, 4, 98, 1, '#c8e0e4')
  for (const x of [12, 52, 84])
    line(g, x, 28, x + 12, 6, 0.5, 'rgba(255,255,255,.5)')
  for (const y of [16, 29]) {
    for (let x = 5; x < 98; x += 5) {
      const k = hash(x, y, 61)
      if (k < 0.3) {
        R(g, x, y - 5, 3, 3, GLASS)
        R(g, x + 1, y - 2, 1, 2, GLASS)
      } else {
        const tone = ['#3f6a3a', '#8a3a2c', '#c98f3a', '#e9dfc8'][
          Math.floor(k * 40) % 4
        ]
        R(g, x, y - 6, 3, 6, tone)
        R(g, x + 1, y - 9, 1, 3, tone)
        R(g, x, y - 4, 3, 1.5, CREAM)
      }
    }
    R(g, 2, y, 100, 1.5, BRASS[1])
  }
  for (let x = 2; x < 100; x += 17) R(g, x, 34, 14, 9, OAK[1])
})

/** The bar: taps, a coffee machine and cakes behind glass. */
const bar = drawn(104, 40, (g) => {
  R(g, 0, 14, 104, 6, OAK[2])
  R(g, 0, 14, 104, 1, OAK[3])
  R(g, 0, 20, 104, 20, '#3a2224')
  for (let x = 2; x < 100; x += 17) {
    R(g, x, 22, 14, 12, RED[0])
    R(g, x + 1, 23, 12, 10, RED[1])
  }
  // The rail for the feet
  R(g, 0, 36, 104, 1.5, BRASS[1])
  R(g, 0, 36, 104, 0.5, BRASS[2])
  // The coffee machine
  R(g, 5, 2, 20, 14, STEEL[1])
  R(g, 5, 2, 20, 3, RED[2])
  R(g, 7, 8, 16, 5, STEEL[0])
  for (const x of [9, 17]) {
    R(g, x, 8, 2, 2, LINE)
    R(g, x - 0.5, 11, 3, 2, CREAM)
  }
  // Taps
  R(g, 48, 5, 2, 11, BRASS[1])
  R(g, 42, 5, 14, 2.5, BRASS[1])
  R(g, 42, 5, 14, 0.5, BRASS[2])
  for (const [i, tone] of ['#2f5a8f', '#c8432f', '#3f7549'].entries())
    R(g, 42.5 + i * 5, 1, 2.5, 4, tone)
  // Cakes
  R(g, 68, 5, 32, 11, 'rgba(200,228,238,.55)')
  R(g, 68, 5, 32, 0.5, '#fff')
  row(g, ['cherryCake', 'waffle', 'burger'], 70, 15.5, 30, 9)
})

type On = 'breakfast' | 'burger' | 'bowlPasta' | 'coffee'
/** A table of dark wood for two. */
const table = (on: On) =>
  drawn(36, 22, (g) => {
    for (const x of [3, 30]) R(g, x, 15, 3, 7, OAK[0])
    R(g, 0, 4, 36, 9, OAK[2])
    R(g, 0, 4, 36, 1, OAK[3])
    R(g, 0, 13, 36, 2.5, OAK[0])
    for (const x of [3, 23]) {
      R(g, x, 6, 10, 5, CREAM)
      row(g, [on], x + 2, 10.5, 7, 7)
    }
    // The card in its stand, and a candle
    R(g, 16, 2.5, 3, 6, RED[1])
    R(g, 20, 5.5, 1.5, 3, '#fff6d0')
    R(g, 20, 4, 1, 1.5, '#ffb04a')
  })
const chair = (left: boolean) =>
  drawn(14, 20, (g) => {
    R(g, left ? 0 : 12, 0, 2, 19, RED[0])
    R(g, left ? 0.5 : 12, 1, 1.5, 9, RED[2])
    R(g, 0, 10, 14, 3, RED[2])
    R(g, 0, 13, 14, 1, RED[0])
    R(g, left ? 12 : 0, 14, 1.5, 6, OAK[0])
    R(g, left ? 0 : 12, 14, 1.5, 6, OAK[0])
  })
/** A bench of red leather at the wall. */
const sofa = drawn(46, 30, (g) => {
  R(g, 0, 0, 46, 20, RED[1])
  R(g, 0, 0, 46, 2, RED[3])
  for (let x = 5.5; x < 46; x += 7)
    for (const y of [6, 11]) R(g, x, y, 1, 1, RED[0])
  R(g, 0, 17, 46, 6, RED[2])
  R(g, 0, 17, 46, 1, RED[3])
  R(g, 0, 23, 46, 7, '#3a2224')
})
const stool = drawn(10, 17, (g) => {
  disc(g, 5, 3, 5, 2.5, RED[0])
  disc(g, 5, 2.5, 5, 2, RED[2])
  R(g, 4, 5, 2, 10, BRASS[0])
  R(g, 1.5, 15, 7, 1.5, BRASS[1])
})

const SOFAS = [5, 57, 235, 287]
const TABLES: [x: number, y: number, on: On][] = [
  [22, 94, 'burger'],
  [98, 94, 'coffee'],
  [204, 94, 'bowlPasta'],
  [280, 94, 'burger'],
  [22, 146, 'bowlPasta'],
  [98, 146, 'burger'],
  [204, 146, 'coffee'],
  [280, 146, 'bowlPasta'],
]

const WAITRESS = {
  skin: '#c68a62',
  hair: '#2f2220',
  hl: '#4a3830',
  shirt: '#fff8ea',
  pants: '#2a2428',
  shoe: '#2a2420',
  apron: true,
  cut: 'bun',
} as const

/** The waitress with a tray in her hand. */
const waitress = () => {
  const she = person(WAITRESS, 0, 0),
    [c, g] = mk(she.w + 6, she.h + 2)
  put(g, she, 0, 2)
  R(g, 12, 15, 11, 1.5, STEEL[1])
  R(g, 12, 15, 11, 0.5, STEEL[2])
  R(g, 14, 10.5, 2.5, 4.5, BRASS[1])
  R(g, 14, 10, 2.5, 1, CREAM)
  R(g, 18.5, 12, 3, 3, CREAM)
  return c
}

export class Bistro extends Shop {
  override readonly w = 340
  override readonly h = 172
  override readonly door = 170
  protected override readonly behind = [117, 223, 44] as const

  /** Where guests sit: on the benches, and at both sides of the tables. */
  readonly seats: Seat[] = [
    ...SOFAS.map((x) => ({ x: x + 24, y: 25, side: 0 as const, sits: true })),
    ...TABLES.flatMap(([x, y]) => [
      { x: x - 10, y: y - 3, side: 2 as const, sits: true },
      { x: x + 48, y: y - 3, side: 1 as const, sits: true },
    ]),
  ]

  override readonly stands: Stand[] = [
    { x: 117, y: 12, w: 106, d: 10, draw: shelves },
    { x: 117, y: 54, w: 106, d: 14, shelf: 'bistro', draw: bar },
    {
      x: 138,
      y: 32,
      w: 20,
      d: 5,
      draw: keeper({
        skin: '#e8b08a',
        hair: '#5a3a28',
        hl: '#7a5238',
        shirt: '#2a2428',
        pants: '#2a2428',
        shoe: '#2a2420',
        apron: true,
        beard: true,
      }),
    },
    ...[126, 146, 202].map((x) => ({ x, y: 64, w: 12, d: 4, draw: stool })),
    ...SOFAS.flatMap((x, n) => [
      { x, y: 23, w: 48, d: 20, draw: sofa },
      {
        x: x + 5,
        y: 42,
        w: 38,
        d: 11,
        draw: table(n % 2 ? 'bowlPasta' : 'breakfast'),
      },
    ]),
    ...TABLES.flatMap(([x, y, on]) => [
      { x, y, w: 38, d: 12, draw: table(on) },
      { x: x - 18, y: y - 3, w: 16, d: 7, draw: chair(true) },
      { x: x + 40, y: y - 3, w: 16, d: 7, draw: chair(false) },
    ]),
    { x: 64, y: 118, w: 24, d: 5, draw: waitress },
    { x: 130, y: 169, w: 16, d: 7, draw: plant },
    { x: 194, y: 169, w: 16, d: 7, draw: plant },
  ]

  override folk(): Guest[] {
    return guestsAt(this.seats, this.clock, 3, bistroFullness(this.clock))
  }

  override shell(night: boolean): Canvas {
    return room(this, {
      wall: (x, y) =>
        y > 54
          ? x % 18 < 1
            ? '#4a2c20'
            : y < 57
              ? '#a87442'
              : '#6a4428'
          : hash(x, y, 5) < 0.05
            ? '#ecd9b0'
            : '#f4e4c0',
      floor: (x, y) => {
        // Tiles in front of the bar, boards below the tables
        if (x > 200 && x < 480 && y < 150)
          return x % 20 === 0 || y % 20 === 0
            ? '#8a7a68'
            : (Math.floor(x / 20) + Math.floor(y / 20)) % 2
              ? '#4a3a38'
              : '#e9dcc0'
        const v = Math.floor(y / 10),
          u = x + Math.floor(hash(v, 2, 9) * 60)
        if (y % 10 === 0 || u % 60 === 0) return '#6a4428'
        return hash(Math.floor(u / 60), v, 31) < 0.5 ? '#97653c' : '#a37046'
      },
      mat: [RED[0], RED[1]],
      hang: (g) => {
        // Windows, old posters, and a board with the dish of the day
        for (const x of [20, 72, 250, 302]) {
          R(g, x - 1, -41, 20, 21, OAK[0])
          R(g, x + 0.5, -39.5, 17, 18, night ? '#1c2a54' : '#a9d4ea')
          R(g, x + 8.5, -39.5, 1, 18, OAK[1])
          R(g, x + 0.5, -31, 17, 1, OAK[1])
        }
        for (const [x, tone, paper] of [
          [47, '#c8432f', '#ffe08a'],
          [99, '#2f5a8f', '#f4e4c0'],
          [229, '#3f7549', '#ffe08a'],
          [277, '#94302f', '#f4e4c0'],
        ] as const) {
          R(g, x, -39, 13, 18, LINE)
          R(g, x + 1, -38, 11, 16, paper)
          disc(g, x + 6.5, -32, 3.5, 3.5, tone)
          R(g, x + 3, -26, 7, 1, tone)
          R(g, x + 4, -24.5, 5, 0.5, tone)
        }
        put(g, sign('FRÜHSTÜCK', RED[0]), 62, -17)
        put(g, sign('KAFFEE', RED[0]), 262, -17)
        clock(g, 328, -33)
        // Lamps over the tables along the wall
        for (const x of SOFAS) {
          R(g, x + 23.5, -46, 0.5, 6, LINE)
          R(g, x + 20, -40, 8, 2, BRASS[1])
          R(g, x + 21, -38, 6, 0.5, '#fff6d0')
        }
      },
    })
  }
}
