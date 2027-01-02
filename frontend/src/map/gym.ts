import { free } from './calendar'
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
import { letters, widthOf } from './halls'
import type { Building } from './map'
import { room } from './marketShops'
import { clock, LINE, Shop, sign, type Stand } from './shop'

/**
 * The sports hall with three courts in Unna. Plan and roof follow the map data and the aerial
 * image; its front and what is inside are invented.
 */

const INK = '#2e2a26',
  SNOW = '#f4f8fc',
  WHITE = '#f8f7f2',
  BLUE = ['#1f4f74', '#2f6f9f', '#5a9bc8'],
  STEEL = ['#6c727d', '#8a919c', '#c9ced6'],
  WOOD = ['#8a5a34', '#b98550', '#d8a870', '#ecc794'],
  PANE = ['#6ea3b8', '#a5d3df', '#dff2f6'],
  GLOW = ['#ffd98a', '#fff0bd', '#fff6da']

/** Somebody who jumps and throws a ball, as a shape on the wall. */
const THROWER = [
  '.........###',
  '.........###',
  '...##...###.',
  '...##..##...',
  '..#####.....',
  '.####.......',
  '#.###.......',
  '#.####......',
  '..####......',
  '..##.##.....',
  '.##...##....',
  '##.....#....',
  '#......##...',
]
/** Somebody who runs after one. */
const RUNNER = [
  '....##......',
  '....##......',
  '..####......',
  '.######.....',
  '#.###..#....',
  '#.###.......',
  '..####......',
  '..##.##.....',
  '.##...##.##.',
  '##.....#.##.',
  '#......##...',
]
function shape(g: Ctx, rows: string[], x: number, foot: number, tone: string) {
  rows.forEach((cells, j) =>
    [...cells].forEach((on, i) => {
      if (on === '#') R(g, x + i * 2, foot - (rows.length - j) * 2, 2, 2, tone)
    }),
  )
}

/**
 * The hall from outside. The part with a sign is the hall itself, the others are the low annexes
 * at its sides, in which there are the changing rooms.
 */
export function gymHouse(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const main = !!b.town!.sign,
    over = 4,
    w = b.w * 8,
    wall = main ? 66 : 30,
    deep = Math.max(20, b.h * 8 - (main ? 36 : 16)),
    H = 4 + deep + wall,
    [c, g] = mk(w + over * 2, H),
    top = H - wall,
    tones = lit ? GLOW : PANE
  // A flat roof with its seams, rim and skylights
  pixels(g, over, top - deep, w, deep, (x, y) => {
    const k = hash(x >> 1, y >> 1, 23)
    if (sn) return k < 0.1 ? '#dbe6f2' : '#eef4fa'
    return y % 64 === 0
      ? '#a0a592'
      : k < 0.1
        ? '#b0b5a2'
        : k > 0.92
          ? '#c6cab9'
          : '#bbc0ae'
  })
  const rim = sn ? SNOW : '#dfe0d6'
  R(g, over - 1, top - deep - 1, w + 2, 3, rim)
  R(g, over - 1, top - deep, 3, deep, rim)
  R(g, over + w - 2, top - deep, 3, deep, sn ? SNOW : '#a5a89a')
  if (main)
    for (let y = top - deep + 40; y < top - 30; y += 84)
      for (const part of [0.22, 0.5, 0.78]) {
        const x = Math.round(over + w * part - 9)
        R(g, x - 1, y - 1, 20, 14, sn ? '#dce8f4' : '#8f9485')
        R(g, x, y, 18, 10, tones[1])
        R(g, x, y, 18, 2, tones[2])
        R(g, x + 8.5, y, 1, 10, WHITE)
        R(g, x, y + 10, 18, 2, '#8f9485')
      }
  // Light metal above, bricks below
  const low = main ? 24 : 13
  pixels(g, over, top, w, wall - low, (x) =>
    x % 12 === 0 ? '#b3bac2' : x % 12 === 1 ? '#eef1f3' : '#dde2e6',
  )
  pixels(g, over, H - low, w, low, (x, y) => {
    const r = Math.floor(y / 5)
    return y % 5 === 4 || (x + (r % 2) * 6) % 12 === 11
      ? '#c0aa98'
      : hash(Math.floor((x + (r % 2) * 6) / 12), r, 9) < 0.35
        ? '#8f4d3e'
        : '#a35c49'
  })
  R(g, over - 1, top - 1, w + 2, 4, rim)
  R(g, over - 1, top + 3, w + 2, 1, 'rgba(30,25,45,.35)')
  R(g, over, H - 3, w, 3, '#7d7a74')
  if (!main) {
    for (let x = 5; x < w - 9; x += 13) {
      R(g, over + x - 1, H - 20, 11, 8, WHITE)
      R(g, over + x, H - 19, 9, 6, tones[0])
      R(g, over + x, H - 19, 9, 2, tones[1])
    }
    return { c: outline(c, INK), ov: over }
  }
  // A band of glass high up lets in light, but no sun into the eyes.
  R(g, over, top + 6, w, 15, BLUE[0])
  for (let x = 2; x < w - 9; x += 10) {
    R(g, over + x, top + 7.5, 9, 12, tones[0])
    R(g, over + x, top + 7.5, 9, 5, tones[1])
    R(g, over + x + 1, top + 7.5, 1, 12, tones[2])
  }
  R(g, over, top + 21, w, 1, 'rgba(30,25,45,.3)')
  R(g, over, H - low - 1.5, w, 1.5, BLUE[1])

  const door = over + b.door![0] * 8,
    accent = b.town!.accent ?? BLUE[1],
    name = b.town!.sign!,
    long = widthOf(name, 2)
  // The shapes of players, and the name in large letters
  shape(g, THROWER, over + 12, H - low + 12, accent)
  shape(g, RUNNER, over + 42, H - low + 12, '#d8742f')
  const at = Math.round(over + 78)
  R(g, at - 5, H - low - 20, long + 10, 19, INK)
  R(g, at - 4, H - low - 19, long + 8, 17, accent)
  letters(g, name, at, H - low - 17.5, 2, lit ? GLOW[1] : WHITE)
  // The way in: glass doors below a canopy
  R(g, door - 19, H - 29, 38, 29, '#3d4350')
  for (const x of [-17.5, -8.5, 0.5, 9.5]) {
    R(g, door + x, H - 26, 8, 25, tones[0])
    R(g, door + x, H - 26, 8, 9, tones[1])
    R(g, door + x + 1, H - 26, 1, 25, tones[2])
  }
  for (const x of [-2, 1]) R(g, door + x, H - 14, 1, 5, WHITE)
  R(g, door - 24, H - 34, 48, 5, sn ? SNOW : accent)
  R(g, door - 24, H - 30, 48, 1, 'rgba(0,0,0,.4)')
  for (const x of [-23, 21.5]) R(g, door + x, H - 29, 1.5, 29, STEEL[1])
  R(g, door - 20, H - 1, 40, 1, '#c4c0b6')
  return { c: outline(c, INK), ov: over }
}

/** What is lit at night, from the left and above the ground: the band of glass and the entrance. */
export function gymLights(b: Building): [number, number][] {
  if (!b.door) return [[(b.w * 8) / 2, 16]]
  const out: [number, number][] = [[b.door[0] * 8, 14]]
  for (let x = 24; x < b.w * 8 - 10; x += 40) out.push([x, 53])
  return out
}

const drawn = (w: number, h: number, draw: (g: Ctx) => void) => () => {
  const [c, g] = mk(w, h)
  draw(g)
  return outline(c, LINE)
}

/** Bars on the wall to climb and stretch. */
const bars = drawn(34, 42, (g) => {
  for (let y = 2; y < 40; y += 4) {
    R(g, 1, y, 32, 1.5, WOOD[2])
    R(g, 1, y, 32, 0.5, WOOD[3])
  }
  for (const x of [0, 16, 32]) R(g, x, 0, 2, 42, WOOD[0])
})
/** A basket on its stand; at the left one the board is on the right of the pole. */
const basket = (left: boolean) =>
  drawn(36, 74, (g) => {
    if (!left) {
      g.translate(36, 0)
      g.scale(-1, 1)
    }
    R(g, 0, 66, 16, 8, BLUE[1])
    R(g, 0, 66, 16, 1.5, BLUE[2])
    R(g, 4, 14, 3, 53, STEEL[1])
    R(g, 4, 14, 1, 53, STEEL[2])
    line(g, 6, 22, 22, 11, 2, STEEL[1])
    line(g, 6, 34, 22, 15, 1, STEEL[0])
    // The board is seen from the side, a little turned.
    R(g, 21, 0, 4, 22, WHITE)
    R(g, 24, 0, 1, 22, STEEL[2])
    R(g, 22, 10, 1.5, 7, '#c8432f')
    R(g, 25, 16, 10, 1.5, '#e0662e')
    for (let y = 0; y < 8; y += 0.5)
      for (const x of [0, 3, 6, 9])
        R(g, 25.5 + x + ((4.5 - x) * y) / 18, 17.5 + y, 0.5, 0.5, WHITE)
    for (const y of [20, 23]) R(g, 26.5, y, 7, 0.5, 'rgba(255,255,255,.8)')
  })
/** A goal for handball, seen from its side. */
const goal = (left: boolean) =>
  drawn(16, 46, (g) => {
    if (!left) {
      g.translate(16, 0)
      g.scale(-1, 1)
    }
    for (let y = 2; y < 44; y += 3) R(g, 1, y, 13, 0.5, 'rgba(255,255,255,.75)')
    for (let x = 1; x < 14; x += 3) R(g, x, 1, 0.5, 43, 'rgba(255,255,255,.75)')
    for (let y = 0; y < 46; y++)
      R(g, 13, y, 2.5, 1, Math.floor(y / 6) % 2 ? WHITE : '#c8432f')
  })
/** The box to vault over, and the board in front of it. */
const box = drawn(44, 28, (g) => {
  for (let i = 0; i < 4; i++) {
    const y = 6 + i * 5
    R(g, 1 - i * 0.3 + 1, y, 24 + i * 0.6, 5, WOOD[i % 2 ? 1 : 2])
    R(g, 1 - i * 0.3 + 1, y + 4.5, 24 + i * 0.6, 0.5, WOOD[0])
    R(g, 11, y + 1.5, 5, 1.5, WOOD[0])
  }
  R(g, 0, 1, 28, 5.5, '#c9a06a')
  R(g, 0, 1, 28, 1.5, '#e4c594')
  line(g, 31, 23, 43, 26, 2, WOOD[1])
  R(g, 31, 24, 1.5, 3, WOOD[0])
})
/** Blue mats on a trolley. */
const mats = drawn(46, 24, (g) => {
  for (let i = 0; i < 5; i++) {
    R(g, 1, 2 + i * 3.5, 44, 3.5, i % 2 ? BLUE[1] : BLUE[2])
    R(g, 1, 5 + i * 3.5, 44, 0.5, BLUE[0])
  }
  R(g, 0, 19.5, 46, 1.5, STEEL[1])
  for (const x of [4, 39]) disc(g, x + 1, 22, 2, 2, INK)
})
/** A cage on wheels full of balls. */
const balls = drawn(28, 30, (g) => {
  for (let i = 0; i < 15; i++) {
    const x = 5 + (i % 4) * 6 + (Math.floor(i / 4) % 2) * 2 - 1,
      y = 21 - Math.floor(i / 4) * 5,
      tone = ['#d8742f', '#f2efe6', '#d8a53a', '#3f7fb0'][
        Math.floor(hash(i, 3, 7) * 4)
      ]
    disc(g, x, y, 3, 3, tone)
    R(g, x - 1.5, y - 2, 1, 1, 'rgba(255,255,255,.6)')
    R(g, x - 2.5, y, 5, 0.5, 'rgba(40,30,30,.45)')
  }
  for (let x = 0; x < 28; x += 4.5) R(g, x, 4, 0.5, 21, STEEL[1])
  for (const y of [3, 13, 24]) R(g, 0, y, 28, 1, STEEL[2])
  for (const x of [3, 22]) disc(g, x + 1, 27.5, 2, 2, INK)
})
/** A long low bench of wood. */
const bench = drawn(62, 13, (g) => {
  R(g, 0, 2, 62, 4, WOOD[2])
  R(g, 0, 2, 62, 1, WOOD[3])
  R(g, 0, 6, 62, 1, WOOD[0])
  for (const x of [5, 29, 54]) R(g, x, 7, 3, 6, WOOD[0])
})

const jersey = (shirt: string, more: Partial<Look>): Look => ({
  skin: '#e8b08a',
  hair: '#6a4a34',
  hl: '#8a6448',
  shirt,
  pants: '#2b3648',
  shoe: '#f2efe6',
  top: 'tshirt',
  ...more,
})
/** Who trains here; all are invented. */
const PLAYERS: [look: Look, x: number, y: number, side: 0 | 1 | 2 | 3][] = [
  [jersey('#d8742f', { cut: 'bun', hair: '#b0503a' }), 84, 92, 1],
  [jersey('#d8742f', { skin: '#9a6444', hair: '#2a2224' }), 112, 132, 2],
  [jersey('#2f6f9f', { skin: '#c68a62', hair: '#2f2220' }), 236, 84, 2],
  [jersey('#2f6f9f', { hair: '#d8b46a', hl: '#f0d490' }), 262, 124, 1],
]
const TRAINER = jersey('#3f7549', {
  hair: '#8a8580',
  hl: '#b0aaa4',
  pants: '#2a2c34',
  moustache: true,
})
/** With a ball in front of the chest. */
const withBall = (look: Look, side: 0 | 1 | 2 | 3) => () => {
  const who = person(look, side, 0),
    [c, g] = mk(who.w + 8, who.h)
  put(g, who, 4, 0)
  const x = side === 1 ? 4 : side === 2 ? who.w + 4 : who.w / 2 + 4
  disc(g, x, 19, 3.5, 3.5, INK)
  disc(g, x, 19, 3, 3, '#d8742f')
  R(g, x - 3, 19, 6, 0.5, '#8a4a1f')
  R(g, x, 16, 0.5, 6, '#8a4a1f')
  return c
}

/** From eight until ten in the evening somebody trains, on free days later and not so long. */
export function training(time: Date): boolean {
  const hour = time.getUTCHours()
  return free(time) ? hour >= 10 && hour < 18 : hour >= 8 && hour < 22
}

export class SportsHall extends Shop {
  override readonly w = 340
  override readonly h = 190
  override readonly door = 290
  // There is no counter.
  protected override readonly behind = [0, 0, 0] as const

  override readonly stands: Stand[] = [
    ...[44, 82].map((x) => ({ x, y: 7, w: 36, d: 6, draw: bars })),
    { x: 204, y: 22, w: 48, d: 12, draw: mats },
    { x: 258, y: 22, w: 30, d: 12, draw: balls },
    { x: 4, y: 74, w: 38, d: 9, draw: basket(true) },
    { x: 298, y: 74, w: 38, d: 9, draw: basket(false) },
    { x: 2, y: 126, w: 18, d: 36, draw: goal(true) },
    { x: 320, y: 126, w: 18, d: 36, draw: goal(false) },
    { x: 8, y: 184, w: 46, d: 12, draw: box },
    { x: 84, y: 186, w: 64, d: 7, draw: bench },
    { x: 172, y: 186, w: 64, d: 7, draw: bench },
    ...(training(this.clock)
      ? [
          ...PLAYERS.map(([look, x, y, side], n) => ({
            x: n ? x : x - 4,
            y,
            w: n ? 20 : 28,
            d: 5,
            draw: n ? () => person(look, side, 0) : withBall(look, side),
          })),
          { x: 160, y: 60, w: 20, d: 5, draw: () => person(TRAINER, 0, 0) },
        ]
      : []),
  ]

  override shell(night: boolean): Canvas {
    const { w, h } = this
    return room(this, {
      wall: (x, y) =>
        // Boards that a ball may hit, and plaster above them
        y > 40
          ? y % 14 === 0 || (x + (Math.floor(y / 14) % 2) * 40) % 80 === 0
            ? WOOD[1]
            : hash(x >> 3, y, 4) < 0.1
              ? '#dcb078'
              : '#e4bb84'
          : '#eef0ea',
      floor: (x, y) => {
        const v = Math.floor(y / 6)
        return y % 6 === 0
          ? '#cf9c62'
          : hash(Math.floor((x + hash(v, 1, 5) * 90) / 90), v, 8) < 0.5
            ? '#dcab70'
            : '#e2b47a'
      },
      mat: ['#2b3648', BLUE[1]],
      hang: (g) => {
        // A band of windows, the scores and the gate to the storeroom
        for (let x = 6; x < w - 10; x += 21) {
          R(g, x, -43, 19, 12, STEEL[1])
          R(g, x + 1, -42, 17, 10, night ? '#1c2a54' : '#b4dcee')
          if (!night) line(g, x + 4, -33, x + 10, -41, 0.5, WHITE)
        }
        R(g, 138, -45, 62, 22, LINE)
        R(g, 139, -44, 60, 20, '#23303a')
        put(g, sign('HEIM', '#23303a'), 139, -45)
        put(g, sign('GAST', '#23303a'), 176, -45)
        put(g, sign('14', '#23303a', 1, '#ffd24a'), 145, -35)
        put(g, sign('12', '#23303a', 1, '#ffd24a'), 181, -35)
        R(g, 168.5, -32, 1, 1, '#ffd24a')
        R(g, 168.5, -29, 1, 1, '#ffd24a')
        R(g, 204, -28, 58, 28, STEEL[0])
        for (let y = -27; y < 0; y += 4) R(g, 205, y, 56, 3.5, STEEL[2])
        put(g, sign('GERÄTERAUM', BLUE[1]), 208, -40)
        clock(g, 282, -24)
        // The lines of three sports in their colours; the long sides lie along the walls.
        const frame = (
          x: number,
          y: number,
          long: number,
          high: number,
          tone: string,
        ) => {
          for (const at of [y, y + high]) R(g, x, at, long + 1, 1, tone)
          for (const at of [x, x + long]) R(g, at, y, 1, high + 1, tone)
        }
        const arc = (
          cx: number,
          cy: number,
          r: number,
          tone: string,
          from = 0,
          to = Math.PI * 2,
        ) => {
          for (let a = from; a < to; a += 0.5 / r)
            R(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, 1, 1, tone)
        }
        const half = Math.PI / 2
        // The lane below each basket is blue.
        for (const x of [22, w - 74]) R(g, x, 56, 52, 38, '#4a88b4')
        frame(20, 32, w - 41, 128, WHITE)
        R(g, w / 2, 32, 1, 128, WHITE)
        for (const [x, from] of [
          [20, -half],
          [w - 21, half],
        ]) {
          arc(x, 106, 60, WHITE, from, from + Math.PI)
          arc(x, 75, 74, '#f2d22e', from, from + Math.PI)
        }
        frame(22, 56, 52, 38, '#f2d22e')
        frame(w - 74, 56, 52, 38, '#f2d22e')
        arc(w / 2, 96, 20, '#f2d22e')
        frame(100, 46, 140, 100, '#3f7549')
        R(g, 2, h - 2, w - 4, 1, 'rgba(90,50,20,.25)')
      },
    })
  }
}
