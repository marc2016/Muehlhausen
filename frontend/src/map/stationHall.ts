import {
  type Canvas,
  hash,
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
import { clock, sign, text, wide } from './shop'
import type { Departure } from './trains'

/** The waiting hall of a station. All sizes are in units. */

/** What the hall knows about the trains. */
export interface Timetable {
  /** The next trains from here, the first one first. */
  departures(): Departure[]
  /** The clerk tells the next train of the loop. */
  ask(): void
}

const WOOD = ['#7a4a2c', '#a87442', '#c08a52'],
  GREEN = ['#234434', '#2f6a50', '#6fae90'],
  SHADOW = 'rgba(30,18,30,.22)',
  LINE = '#2f2220',
  LIGHT = '#ffd24a'

/** So many trains fit on the board. */
export const LINES = 3
/** The board with the departures on the back wall, and the digits on it. */
export const BOARD = {
  x: 50,
  y: -42,
  w: 104,
  h: 34,
  /** Minutes and both digits of the seconds. */
  digits: [138, 144, 148],
  line: (n: number) => -31 + n * 7,
}

const DIGITS = [
  '111101101101111',
  '010110010010111',
  '111001111100111',
  '111001111001111',
  '101101111001001',
  '111100111001111',
  '111100111101111',
  '111001001010010',
  '111101111101111',
  '111101111001111',
]

/** One digit as the board shows it. */
export function digit(n: number): Canvas {
  const [c, g] = mk(3, 5)
  ;[...DIGITS[n]].forEach((on, i) => {
    if (on === '1') R(g, i % 3, Math.floor(i / 3), 1, 1, LIGHT)
  })
  return c
}

/** The three digits for so many seconds. */
export function shownTime(seconds: number): [number, number, number] {
  const whole = Math.min(599, Math.max(0, Math.ceil(seconds)))
  return [
    Math.floor(whole / 60),
    Math.floor((whole % 60) / 10),
    (whole % 60) % 10,
  ]
}

/** Something that stands in the hall: its left edge, its foot and how much floor it takes. */
interface Stand {
  draw: () => Canvas
  x: number
  y: number
  w: number
  d: number
}

/** An invented person. */
const CLERK = {
  skin: '#d99a72',
  hair: '#4a3428',
  hl: '#6b4c38',
  shirt: '#2f4574',
  pants: '#2b2e38',
  shoe: '#2a2420',
}

function counter(w: number): Canvas {
  const h = 44,
    [c, g] = mk(w, h)
  R(g, 0, 22, w, 22, WOOD[1])
  R(g, 0, 20, w, 5, WOOD[2])
  R(g, 0, 25, w, 1, WOOD[0])
  for (let x = 2; x < w - 4; x += 10) {
    R(g, x, 28, 7, 12, WOOD[2])
    R(g, x + 1, 29, 5, 10, WOOD[1])
  }
  R(g, 0, 42, w, 2, WOOD[0])
  // A pane with an opening for the money
  for (const x of [0, w / 2 - 1, w - 2]) R(g, x, 0, 2, 21, GREEN[1])
  R(g, 0, 0, w, 3, GREEN[1])
  R(g, 0, 0, w, 1, GREEN[2])
  R(g, 5, 5, 1, 10, 'rgba(255,255,255,.55)')
  R(g, 7, 5, 0.5, 7, 'rgba(255,255,255,.55)')
  R(g, w / 2 + 5, 5, 1, 10, 'rgba(255,255,255,.55)')
  return outline(c, LINE)
}

function bench(w: number): Canvas {
  const [c, g] = mk(w, 22)
  for (let y = 0; y < 9; y += 3) R(g, 0, y, w, 2.5, WOOD[y === 3 ? 1 : 2])
  R(g, 0, 10, w, 5, WOOD[2])
  R(g, 0, 12.5, w, 0.5, WOOD[0])
  R(g, 0, 15, w, 1.5, WOOD[0])
  for (const x of [1, w / 2 - 1, w - 3]) R(g, x, 0, 2, 22, GREEN[1])
  return outline(c, LINE)
}

function luggage(): Canvas {
  const [c, g] = mk(24, 22)
  R(g, 0, 10, 15, 12, '#8a4a2c')
  R(g, 0, 10, 15, 1, '#b87048')
  R(g, 3, 10, 1.5, 12, '#d8a868')
  R(g, 11, 10, 1.5, 12, '#d8a868')
  R(g, 5, 8, 5, 2, '#4a2c1c')
  R(g, 14, 13, 10, 9, '#3f6a94')
  R(g, 14, 13, 10, 1, '#6f9ac4')
  R(g, 17, 11, 4, 2, '#234058')
  R(g, 2, 2, 11, 6, '#5f8a4b')
  R(g, 2, 4, 11, 1, '#e8c896')
  return outline(c, LINE)
}

function plant(): Canvas {
  const [c, g] = mk(16, 30)
  R(g, 4, 21, 8, 9, '#b5603c')
  R(g, 3, 20, 10, 2.5, '#d07a50')
  for (let i = 0; i < 46; i++) {
    const a = hash(i, 1, 3) * Math.PI * 2,
      r = Math.sqrt(hash(i, 2, 3)) * 7
    R(
      g,
      Math.round(7 + Math.cos(a) * r),
      Math.round(11 + Math.sin(a) * r * 1.3),
      2,
      2,
      ['#2f6a3a', '#4a8f48', '#74b45c'][i % 3],
    )
  }
  return outline(c, LINE)
}

function basket(): Canvas {
  const [c, g] = mk(10, 14)
  R(g, 0, 0, 10, 14, GREEN[1])
  R(g, 0, 0, 10, 2, GREEN[2])
  R(g, 2, 1, 6, 1, LINE)
  for (let x = 2; x < 9; x += 3) R(g, x, 4, 1, 8, GREEN[0])
  return outline(c, LINE)
}

export class StationHall {
  readonly w = 208
  readonly h = 122
  readonly door = 104
  readonly stands: Stand[] = [
    { x: 9, y: 28, w: 20, d: 5, draw: () => person(CLERK, 0, 0) },
    { x: 1, y: 44, w: 42, d: 14, draw: () => counter(40) },
    { x: 164, y: 18, w: 40, d: 9, draw: () => bench(38) },
    { x: 26, y: 84, w: 54, d: 9, draw: () => bench(52) },
    { x: 130, y: 84, w: 54, d: 9, draw: () => bench(52) },
    { x: 186, y: 86, w: 18, d: 8, draw: plant },
    { x: 178, y: 114, w: 26, d: 10, draw: luggage },
    { x: 4, y: 114, w: 18, d: 8, draw: plant },
    { x: 134, y: 14, w: 12, d: 6, draw: basket },
  ]

  /** Is there a wall, something that stands here, or the place behind the counter? */
  blocked(x: number, y: number): boolean {
    if (y >= this.h) return Math.abs(x - this.door) > DOOR || y > this.h + 12
    if (x < 0 || x >= this.w || y < 0 || (y < 44 && x < 43)) return true
    return this.stands.some(
      (s) => x >= s.x && x < s.x + s.w && y >= s.y - s.d && y < s.y,
    )
  }

  atCounter(x: number, y: number): boolean {
    return x < 54 && y < 60
  }
}

/** Where a train goes, as the board shows it. */
export const goal = ({ to, west }: Pick<Departure, 'to' | 'west'>) =>
  to ? to.toUpperCase() : west ? 'NACH WESTEN' : 'NACH OSTEN'

/** The same as a picture. */
export function goalPicture(name: string): Canvas {
  const [c, g] = mk(wide(name), 5)
  text(g, name, 0, 0, name.startsWith('NACH') ? '#9fb0bc' : '#fff')
  return c
}

/** The empty hall, laid out as the one of a home in `furniture.ts`. */
export function hallShell(
  { w, h, door, stands }: StationHall,
  /** So many trains are on the board. */
  lines: number,
  night: boolean,
): Canvas {
  const [c, g] = mk(w + EDGE * 2, EDGE + WALL + h + 12)
  R(g, 0, 0, c.w, EDGE + WALL + h + EDGE, '#4b3a3c')
  R(g, 0, 0, c.w, 1, '#6a5454')
  R(g, 0, 0, 1, c.h - 6, '#6a5454')
  g.translate(EDGE, EDGE + WALL)
  // Plaster above green tiles
  pixels(g, 0, -WALL, w, WALL, (x, y) =>
    y > 60
      ? x % 12 === 0 || y % 10 === 0
        ? GREEN[0]
        : y % 10 === 1
          ? '#4d8f72'
          : GREEN[1]
      : hash(x, y, 5) < 0.05
        ? '#e6dcc0'
        : '#f2e9d0',
  )
  R(g, 0, -WALL, w, 2, '#a08c78')
  R(g, 0, -17, w, 1.5, '#d8c7a2')
  R(g, 0, -3, w, 3, '#d8c7a2')
  pixels(g, 0, 0, w, h, (x, y) => {
    const u = (x / 16) | 0,
      v = (y / 16) | 0
    if (x % 16 === 0 || y % 16 === 0) return '#8f7a6a'
    return (u + v) % 2
      ? noise(x, y, 9, 3) > 0.75
        ? '#b06a50'
        : '#b8735a'
      : noise(x, y, 9, 4) > 0.75
        ? '#dcccae'
        : '#e4d6ba'
  })
  R(g, 0, 0, w, 3, SHADOW)
  for (const x of [170, 188]) {
    win(g, x, -38, false, null, false, 12, 16)
    if (night) R(g, x, -38, 12, 16, 'rgba(11,19,56,.72)')
  }
  clock(g, 160, -30)
  put(g, sign('AUSKUNFT', GREEN[1]), 2, -42)
  const { x, y, w: long, h: high } = BOARD
  R(g, x - 1, y - 1, long + 2, high + 2, LINE)
  R(g, x, y, long, high, '#23303a')
  R(g, x, y, long, 8, '#2c5a94')
  text(g, 'ABFAHRT', x + 3, y + 1.5, '#fff')
  for (let n = 0; n < lines; n++)
    for (const dot of [1, 3])
      R(g, BOARD.digits[0] + 4, BOARD.line(n) + dot, 1, 1, LIGHT)
  R(g, door - DOOR - 2, h, DOOR * 2 + 4, 12, WOOD[0])
  R(g, door - DOOR, h, DOOR * 2, 12, '#c8b49a')
  R(g, door - DOOR, h, DOOR * 2, 2, '#efe2c2')
  for (let i = 0; i < 4; i++)
    R(
      g,
      door - DOOR - i * 2,
      h - 4 - i * 4,
      DOOR * 2 + i * 4,
      4,
      `rgba(255,240,180,${0.3 - i * 0.07})`,
    )
  R(g, door - 12, h - 11, 24, 8, GREEN[0])
  R(g, door - 11, h - 10, 22, 6, GREEN[1])
  for (const s of stands) R(g, s.x, s.y - 2, s.w, 4, SHADOW)
  return c
}
