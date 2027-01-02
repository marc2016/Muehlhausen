import {
  type Canvas,
  type Ctx,
  disc,
  line,
  type Look,
  mk,
  outline,
  person,
  put,
  R,
} from './art'
import { facade } from './houses'
import type { Building } from './map'
import { sign, text, wide } from './shop'
import { type Big, edged } from './works'

/**
 * The sports ground: its fence, the entrance of the changing rooms, the clubhouse with the
 * kiosk, and the booth for tickets. The plan is that of the aerial image, the rest invented.
 */

const INK = '#2f2a2c',
  SNOW = '#f4f8fc',
  GREEN = '#2f6b4a',
  LIGHT = '#5f9c78',
  DARK = '#1f4a34',
  CREAM = '#fff8ea',
  STEEL = ['#6c727d', '#8a919c', '#c9ced6']

/** How high the fence is, in units. */
export const SPORTS_FENCE = 18

/** Unit `i` of `n` of a piece of the fence: bars of steel between posts. */
export function sportsFence(
  g: Ctx,
  x: number,
  y: number,
  i: number,
  flat: boolean,
  sn: boolean,
) {
  const t = flat ? 1 : 1.5
  for (const up of [17, 9.5, 2]) {
    R(g, x, y - up, t, 1, GREEN)
    R(g, x, y - up, t, 0.5, sn && up === 17 ? SNOW : LIGHT)
  }
  if (i % 2 === 0) R(g, x, y - 17, 0.5, 16.5, `${GREEN}cc`)
  if (i) return
  R(g, x - 0.5, y - SPORTS_FENCE, 2, SPORTS_FENCE + 1, DARK)
  R(g, x - 0.5, y - SPORTS_FENCE, 0.5, SPORTS_FENCE + 1, LIGHT)
  R(g, x - 0.5, y - SPORTS_FENCE - 0.5, 2, 1, sn ? SNOW : LIGHT)
}

/** The sign above the door of the clubhouse; x is the middle of the door. */
export function clubFront<House extends { c: Canvas }>(
  house: House,
  x: number,
): House {
  const { c } = house,
    [d, g] = mk(c.w, c.h),
    name = sign('SPORTHEIM', GREEN)
  put(g, c, 0, 0)
  put(g, name, Math.round(x - name.w / 2), c.h - 36)
  return { ...house, c: d }
}

/** The flat porch at the left side of the changing rooms, and how far it reaches left. */
export function changingRooms(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const over = 2,
    w = b.w * 8,
    wall = 27,
    deep = b.h * 8 - 6,
    W = w + over * 2,
    H = deep + wall + 1,
    [c, g] = mk(W, H),
    m = over + (b.door?.[0] ?? b.w / 2) * 8
  facade(g, over, H - wall, w, wall, b.wall)
  R(g, over, H - 2, w, 2, '#8a8680')
  // The roof with its rim
  R(g, 0, 0, W, deep, sn ? SNOW : '#8f949c')
  if (!sn)
    for (let y = 6; y < deep - 3; y += 7) R(g, 2, y, W - 4, 0.5, '#7b8089')
  R(g, 0, 0, W, 1.5, sn ? '#ffffff' : '#b4bac2')
  for (const x of [0, W - 1.5])
    R(g, x, 0, 1.5, deep, sn ? '#ffffff' : '#aab0b9')
  R(g, 0, deep - 1, W, 3.5, '#d9dde2')
  R(g, 0, deep + 2, W, 0.5, '#8a919c')
  // A door of glass with a small window for its lamp
  R(g, m - 7, H - 21, 14, 21, CREAM)
  R(g, m - 6, H - 20, 12, 20, GREEN)
  R(g, m - 4.5, H - 18, 9, 11, lit ? '#ffd98a' : '#a5d3df')
  if (!lit) line(g, m - 3, H - 9, m + 2, H - 17, 0.5, '#e4f4f8')
  R(g, m + 4, H - 6, 1, 2.5, '#ffd24a')
  R(g, m - 8, H - 1, 16, 1, '#c4c0b6')
  const name = sign('UMKLEIDE', GREEN),
    left = Math.max(0, name.w + 2 - W),
    [d, q] = mk(W + left + 1, H + 4)
  put(q, outline(c, INK), left - 1, 3)
  // The wall of the changing rooms stands further in front and would hide its right end.
  put(q, name, left + W - name.w - 2, deep - 1)
  return { c: d, ov: left + over }
}

/** Lit at night, from the left and above the ground. */
export const CHANGING_LIGHTS: [number, number][] = [[16, 12]]

/** Who sells sausages, and who sells tickets; both are invented. */
const SELLERS: Look[] = [
  {
    skin: '#eab78f',
    hair: '#7a4a2a',
    hl: '#9c6640',
    shirt: '#d9483a',
    pants: '#3a4a6a',
    shoe: '#3a2f36',
    apron: true,
    long: true,
  },
  {
    skin: '#e6b08a',
    hair: '#c9c4bc',
    hl: '#e8e4dc',
    shirt: GREEN,
    pants: '#3a3f4a',
    shoe: '#3a2f36',
    moustache: true,
  },
]

export function awning(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  sn: boolean,
  colour = GREEN,
) {
  for (let i = 0; i < w; i += 5) {
    const c = (i / 5) % 2 ? CREAM : colour
    R(g, x + i, y, Math.min(5, w - i), 6, c)
    R(g, x + i + 0.5, y + 6, Math.min(4, w - i - 0.5), 1.5, c)
  }
  R(g, x, y, w, sn ? 2.5 : 1, sn ? SNOW : '#ffffff66')
}

/** A hatch in a wall of boards with somebody behind it. */
export function hatch(g: Ctx, w: number, h: number, who: Look) {
  const c = person(who, 0, 0)
  R(g, 2, h - 32, w, 32, '#3a2c2a')
  g.drawImage(c, Math.round(2 + w / 2 - c.w / 2), h - 28, c.w, c.h)
  for (let x = 0; x < w; x++) {
    const tone = x % 5 === 4 ? '#8a5a34' : x % 5 ? '#b98550' : '#cf9c64'
    if (x < 3 || x >= w - 3) R(g, 2 + x, h - 32, 1, 32, tone)
    else R(g, 2 + x, h - 11, 1, 11, tone)
  }
  R(g, 2, h - 2, w, 2, '#8a8680')
  R(g, 3, h - 11, w - 2, 2.5, '#e8c896')
  R(g, 3, h - 9, w - 2, 0.5, '#8a5f38')
}

const kiosk = (sn: boolean) =>
  edged(34, 50, (g) => {
    hatch(g, 30, 50, SELLERS[0])
    // What there is: sausages, drinks and sweets
    for (const [x, c] of [
      [6, '#d9483a'],
      [9, '#ffd24a'],
    ] as const) {
      R(g, x, 34, 2, 5, c)
      R(g, x + 0.5, 33, 1, 1, CREAM)
    }
    R(g, 23, 36, 8, 3, STEEL[1])
    for (const x of [24, 27]) R(g, x, 35, 2.5, 1.5, '#a8502c')
    R(g, 8, 41, 11, 7, '#2f3b34')
    for (const y of [42.5, 44.5, 46]) R(g, 9.5, y, 6, 0.5, CREAM)
    R(g, 17, 42.5, 1, 4, '#ffd24a')
    awning(g, 0, 15, 34, sn)
    R(g, 1, 6, 32, 9, sn ? SNOW : '#7a4a34')
    put(g, sign('KIOSK', '#b8372a'), 3, 2)
  })

const booth = (sn: boolean) =>
  edged(32, 48, (g) => {
    g.save()
    g.translate(4, 0)
    hatch(g, 20, 48, SELLERS[1])
    // A roll of tickets, and what one costs
    R(g, 6, 34, 4, 3, '#f0b030')
    R(g, 7, 34, 0.5, 3, CREAM)
    R(g, 8, 40, 9, 6, CREAM)
    R(g, 9, 41.5, 5, 0.5, INK)
    R(g, 9, 43.5, 4, 0.5, INK)
    disc(g, 15, 43, 1, 1, '#c9942a')
    R(g, 0, 11, 24, 7, sn ? SNOW : '#7a4a34')
    R(g, 0, 17, 24, 1.5, '#5a3424')
    g.restore()
    put(g, sign('KARTEN', GREEN), 0, 5)
  })

const board = (sn: boolean) =>
  edged(58, 36, (g) => {
    for (const x of [6, 50]) R(g, x, 18, 2, 18, STEEL[1])
    R(g, 0, 0, 58, 22, GREEN)
    R(g, 1, 1, 56, 20, CREAM)
    R(g, 2, 2, 54, 18, GREEN)
    for (const [s, y, c] of [
      ['SPORTPLATZ', 5, CREAM],
      ['MÜHLHAUSEN', 12, '#ffe27a'],
    ] as const)
      text(g, s, 29 - wide(s) / 2, y, c)
    if (sn) R(g, 0, -0.5, 58, 2, SNOW)
  })

/** So high hang the lamps above the pitch. */
export const MAST = 104
const floodlight = (sn: boolean) =>
  edged(30, MAST + 8, (g) => {
    R(g, 13.5, 8, 2.5, MAST, STEEL[1])
    R(g, 13.5, 8, 1, MAST, STEEL[2])
    for (let y = 22; y < MAST; y += 24) R(g, 13, y, 3.5, 1, STEEL[0])
    R(g, 1, 8, 28, 2, STEEL[0])
    for (const x of [0, 8, 16, 24]) {
      R(g, x, 2, 6, 7, INK)
      R(g, x + 1, 3, 4, 5, '#fff6d0')
      R(g, x + 1, 3, 4, 1.5, '#ffffff')
      R(g, x, 1, 6, 1, sn ? SNOW : STEEL[1])
    }
    R(g, 11, MAST + 3, 8, 5, '#a8a49c')
    R(g, 11, MAST + 3, 8, 1, '#c9c5bd')
  })

const dugout = (sn: boolean) =>
  edged(44, 26, (g) => {
    R(g, 1, 6, 42, 19, '#9cc4d2')
    for (let x = 1; x < 43; x += 10.5) R(g, x, 6, 1, 19, STEEL[1])
    line(g, 6, 15, 12, 7, 0.5, '#ffffff')
    line(g, 27, 15, 33, 7, 0.5, '#ffffff')
    for (let x = 4; x < 40; x += 6) {
      R(g, x, 13, 4.5, 6, GREEN)
      R(g, x, 13, 4.5, 1, LIGHT)
      R(g, x, 19, 4.5, 2, DARK)
    }
    R(g, 3, 21, 38, 1, STEEL[0])
    R(g, 0, 1, 44, 6, sn ? SNOW : '#dfe9ee')
    R(g, 0, 6, 44, 1, STEEL[1])
    for (const x of [0, 42.5]) R(g, x, 5, 1.5, 21, STEEL[0])
  })

const thing = (
  solid: [half: number, deep: number],
  reach: [side: number, up: number],
  draw: (sn: boolean) => Big,
) => ({ solid, reach, draw: (season: string) => draw(season === 'winter') })

/** Kinds of things on the map, see `YARD`. */
export const SPORTS_THINGS = {
  sports_kiosk: thing([1.9, 1.4], [20, 54], kiosk),
  sports_booth: thing([1.5, 1.2], [20, 52], booth),
  sports_sign: thing([3, 0.4], [32, 40], board),
  floodlight: thing([0.4, 0.5], [18, MAST + 12], floodlight),
  dugout: thing([2.7, 1.2], [25, 30], dugout),
}
