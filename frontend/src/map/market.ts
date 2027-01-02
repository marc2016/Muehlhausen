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
} from './art'
import { letters, widthOf } from './halls'
import { facade } from './houses'
import {
  arrow,
  lane,
  paintOf,
  pane,
  parked,
  parkingSign,
  roofLamp,
  slab,
  tub,
} from './mall'
import type { Building } from './map'
import { row } from './shop'

// The supermarket at the Ostring in Unna. The hall with the car park around its upper storey, the
// red rims, the glass roofs over the walkways and the roof of the petrol station follow the aerial
// image. The glass roof along the front, the yellow doors, the crates at the wall and the tall sign
// are as in the real one. Its name and its signs are invented.

export interface MarketLook {
  /**
   * `hall`: the market with the car park on its roof. `ramp`: the way up. `pumps`: the petrol station
   * below its roof. `tower`: the tall sign. The others are small shelters around the yard.
   */
  part:
    | 'hall'
    | 'ramp'
    | 'pumps'
    | 'tower'
    | 'trolleys'
    | 'bikes'
    | 'bins'
    | 'parcels'
}

/** The front of the hall, and of the storey on its roof, in units. */
const WALL = 46,
  UPPER = 24,
  OVER = 4
const INK = '#2e2a26',
  SNOW = '#f4f8fc',
  WHITE = '#f8f7f2',
  STEEL = '#3d4350',
  RED = ['#7a211d', '#a82f28', '#c9493c'],
  YELLOW = '#f2c14a',
  GLOW = '#fff0bd'

/** A strip with the name on it; x is its middle. */
function board(
  g: Ctx,
  name: string,
  x: number,
  y: number,
  dot: number,
  lit: boolean,
  basket = false,
) {
  const room = basket ? dot * 11 : 0,
    w = widthOf(name, dot) + dot * 6 + room,
    h = dot * 11,
    left = Math.round(x - w / 2)
  R(g, left - 1, y - 1, w + 2, h + 2, INK)
  R(g, left, y, w, h, RED[1])
  R(g, left, y, w, dot / 2, RED[2])
  R(g, left, y + h - dot, w, dot, '#f2c14a')
  letters(g, name, left + dot * 3 + room, y + dot * 2, dot, lit ? GLOW : WHITE)
  if (!basket) return
  // A basket with two apples
  const u = left + dot * 3,
    v = y + dot * 2
  R(g, u, v + dot * 3, dot * 8, dot, '#f2c14a')
  R(g, u + dot, v + dot * 4, dot * 6, dot * 3, '#f2c14a')
  for (let i = 2; i < 7; i += 2)
    R(g, u + dot * i, v + dot * 4, dot / 2, dot * 3, RED[1])
  disc(g, u + dot * 2.6, v + dot * 2, dot * 1.4, dot * 1.4, '#8fc05a')
  disc(g, u + dot * 5.4, v + dot * 2, dot * 1.4, dot * 1.4, '#f6e6c4')
}

/** A roof of glass over a walkway, from above. */
function glassRoof(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  sn: boolean,
) {
  R(g, x + 3, y + 3, w, h, 'rgba(20,20,30,.25)')
  R(g, x, y, w, h, '#6b7480')
  for (let v = 1; v < h - 1; v += 8)
    for (const u of [1, w / 2 + 0.5]) {
      R(g, x + u, y + v, w / 2 - 1.5, 7, sn ? '#e6eef6' : '#a9cdd6')
      R(g, x + u, y + v, w / 2 - 1.5, 2, sn ? SNOW : '#d2e8ec')
    }
}

/** A row of parking bays on the roof; the cars stand with their back to the south or turned round. */
function bays(
  g: Ctx,
  x: number,
  y: number,
  n: number,
  sn: boolean,
  turned: boolean,
) {
  const mark = sn ? '#cfdbe8' : '#f4f2ea'
  for (let i = 0; i <= n; i++) R(g, x + i * 22, y, 1, 32, mark)
  for (let i = 0; i < n; i++)
    if (hash(i, x + y, 83) < 0.62)
      parked(g, x + i * 22 + 3.5, y + 1, paintOf(i + x, y), sn, turned)
}

/** Behind a shop window: what is on offer, and the shelves in the hall. */
function display(g: Ctx, x: number, y: number, w: number, n: number) {
  R(g, x, y - 9, w, 9, '#ffe6ae')
  row(
    g,
    (
      [
        ['apples', 'tomatoes'],
        ['lemonade', 'appleJuice'],
        ['bread', 'buns'],
        ['cocoa', 'pasta'],
      ] as const
    )[n % 4].slice(),
    x + 1,
    y - 1,
    w - 2,
    6.5,
  )
  R(g, x, y - 1, w, 1, '#8a919c')
}

/** The market. On its roof there is a second storey in the north-west, and cars around it. */
function hall(b: Building, sn: boolean, lit: boolean) {
  const w = b.w * 8,
    H = b.h * 8 + 4,
    [c, g] = mk(w + OVER * 2, H),
    top = H - WALL,
    x = OVER,
    mark = sn ? WHITE : '#f1efe6'
  slab(g, x, 4, w, top - 4, sn)
  // The lane from the ramp leads around the upper storey to its southern side.
  lane(g, x + w - 148, 42, 148, 38, sn)
  lane(g, x + w - 148, 80, 36, 110, sn)
  lane(g, x + 6, 190, w - 12, 40, sn)
  lane(g, x + w - 40, 80, 34, 112, sn)
  arrow(g, x + w - 24, 61, -1, mark)
  arrow(g, x + w - 76, 61, -1, mark)
  arrow(g, x + 300, 210, -1, mark)
  arrow(g, x + 120, 210, -1, mark)
  bays(g, x + w - 146, 9, 6, sn, false)
  bays(g, x + w - 110, 84, 3, sn, false)
  bays(g, x + w - 110, 117, 3, sn, true)
  bays(g, x + 8, 156, 11, sn, false)
  bays(g, x + 8, top - 36, 18, sn, true)
  // The storey on the roof: an old roof with gravel and a newer white one, both with red rims
  const u = x + 6,
    wide = 248,
    deep = 112
  R(g, u + 6, 10 + deep, wide, UPPER + 5, 'rgba(20,20,30,.28)')
  pixels(g, u, 6, 104, deep, (X: number, Y: number) => {
    const k = hash(X >> 1, Y >> 1, 45)
    if (sn) return k < 0.1 ? '#dbe6f2' : '#eef4fa'
    return k < 0.3 ? '#8a7f6c' : k > 0.85 ? '#a89c86' : '#988d79'
  })
  pixels(g, u + 104, 6, wide - 104, deep, (X: number, Y: number) => {
    const k = hash(X, Y, 46)
    if (sn) return k < 0.1 ? '#dbe6f2' : '#eef4fa'
    return X % 96 === 0 ? '#cfcdc6' : k < 0.1 ? '#d9d7cf' : '#e6e4dc'
  })
  for (const [a, v, n] of [
    [u + 18, 26, 2],
    [u + 128, 24, 3],
    [u + 190, 70, 2],
  ])
    for (let i = 0; i < n; i++) {
      R(g, a + i * 24 + 2, v + 3, 20, 16, 'rgba(20,20,30,.25)')
      R(g, a + i * 24, v, 20, 16, '#6f757e')
      R(g, a + i * 24, v, 20, 11, sn ? SNOW : '#c3c7cc')
      disc(g, a + i * 24 + 10, v + 5.5, 4, 3.5, '#7f858e')
    }
  for (const a of [u + 30, u + 66]) {
    R(g, a, 74, 22, 14, '#6f757e')
    R(g, a + 1, 75, 20, 11, sn ? SNOW : '#b9dbe4')
  }
  const rim = sn ? SNOW : RED[2]
  R(g, u, 5, wide, 2.5, rim)
  for (const a of [u, u + 103, u + wide - 2.5]) R(g, a, 5, 2.5, deep, rim)
  const foot = 6 + deep + UPPER
  facade(g, u, foot - UPPER, wide, UPPER, 'creme')
  R(g, u - 1, foot - UPPER - 1, wide + 2, 4, RED[1])
  R(g, u - 1, foot - UPPER - 1, wide + 2, 1, sn ? SNOW : RED[2])
  for (let i = 0; i < 6; i++) {
    const a = u + 8 + i * 30
    pane(g, a, foot - 16, 20, 9, lit)
    R(g, a + 9.5, foot - 16, 1, 9, STEEL)
  }
  // By this door one comes down from the cars into the market.
  R(g, u + 196, foot - 19, 30, 19, STEEL)
  for (const a of [198, 212])
    R(g, u + a, foot - 17, 12, 17, lit ? GLOW : '#a5d3df')
  board(g, 'ZUM MARKT', u + 211, foot - 33, 1, lit)
  glassRoof(g, u + wide + 1, 24, 18, foot - 24, sn)
  for (let i = 0; i < 6; i++)
    R(g, u + 200 + i * 4, 191, 2, 38, sn ? WHITE : '#f4f2ea')
  for (const a of [24, 176, 330]) roofLamp(g, x + a, top - 38, sn, lit)
  tub(g, x + w - 32, 176, sn)
  // The front: a band of grey sheet metal between red lines, and a pale wall below it
  const wall = ['#efe9da', '#e2dac6', '#cfc6b0']
  R(g, x, top, w, WALL, wall[0])
  R(g, x, top, w, 15, '#aab0b8')
  for (let v = 2; v < 14; v += 2) R(g, x, top + v, w, 0.5, '#8a919c')
  R(g, x, top, w, 2, sn ? SNOW : RED[2])
  R(g, x, top + 14, w, 1, RED[1])
  R(g, x, H - 6, w, 6, '#8d8b88')
  R(g, x, H - 6, w, 0.5, '#b0aea8')
  const m = x + b.door![0] * 8
  for (const [from, to, first] of [
    [x + 12, m - 54, 0],
    [m + 54, m + 88, 1],
  ]) {
    const n = Math.round((to - from) / 34),
      step = (to - from) / n
    for (let i = 0; i < n; i++) {
      const a = from + i * step
      pane(g, a, H - 27, step - 3, 20, lit)
      display(g, a, H - 7, step - 3, i + first)
      line(g, a + 4, H - 11, a + 13, H - 25, 0.5, 'rgba(255,255,255,.8)')
      if (i % 2) continue
      // A poster with an offer
      R(g, a + step - 15, H - 26, 10, 10, '#f2c14a')
      R(g, a + step - 14, H - 25, 8, 5, WHITE)
      R(g, a + step - 13, H - 18.5, 6, 1, RED[1])
    }
  }
  // Beside the drinks their crates are stacked at the wall, below posters with prices.
  for (let i = 0; i < 4; i++) {
    const a = m + 92 + i * 17
    R(g, a + 3, H - 27, 8, 9, RED[1])
    R(g, a + 4, H - 26, 6, 4, WHITE)
    R(g, a + 4, H - 21, 6, 1.5, WHITE)
  }
  for (let i = 0; i < 5; i++)
    for (let v = 0; v < 2 + (i % 2); v++) {
      const a = m + 91 + i * 13,
        y = H - 7 - v * 6.5
      R(g, a, y, 12.5, 6.5, INK)
      R(
        g,
        a + 0.5,
        y + 0.5,
        11.5,
        5.5,
        ['#2f62a8', '#3c7a34', '#a8542a', '#6fae7a'][(i >> 1) % 4],
      )
      R(g, a + 0.5, y + 0.5, 11.5, 1, 'rgba(255,255,255,.4)')
      R(g, a + 4, y + 2.5, 4.5, 1.5, INK)
    }
  // Goods come in at the eastern end.
  R(g, x + w - 36, H - 27, 28, 27, STEEL)
  for (let v = 0; v < 24; v += 4) {
    R(g, x + w - 34, H - 25 + v, 24, 3.5, '#b9bec4')
    R(g, x + w - 34, H - 25 + v, 24, 0.5, '#e4e7ea')
  }
  // The entrance: sliding doors of glass in yellow frames
  R(g, m - 48, H - 30, 96, 30, '#b9862a')
  R(g, m - 47, H - 29, 94, 29, YELLOW)
  for (let i = 0; i < 6; i++) {
    const a = m - 44.5 + i * 15,
      door = i === 2 || i === 3
    R(g, a, H - 25, 14, 25, lit ? '#ffd98a' : '#8fc0cf')
    R(g, a, H - 25, 14, 10, lit ? GLOW : '#c9e8ee')
    R(g, a, H - 9, 14, 9, lit ? '#fff6da' : '#ffe6ae')
    line(g, a + 3, H - 6, a + 10, H - 22, 0.5, 'rgba(255,255,255,.9)')
    if (door) {
      R(g, a, H - 14, 14, 1, WHITE)
      R(g, i === 2 ? a + 12 : a + 1, H - 15, 1, 5, STEEL)
    } else R(g, a, H - 17, 14, 2.5, RED[1])
  }
  // Flowers in buckets beside the doors
  for (const d of [-64, 50])
    for (let i = 0; i < 3; i++) {
      R(g, m + d + i * 5, H - 5, 4, 5, '#4f6a58')
      disc(g, m + d + i * 5 + 2, H - 7, 2, 2, '#4f8a3a')
      disc(
        g,
        m + d + i * 5 + 2,
        H - 8.5,
        1.5,
        1.5,
        [RED[2], YELLOW, '#e88ab4'][i],
      )
    }
  // Along the whole front a roof of glass on steel posts
  R(g, x, H - 27, w, 2, 'rgba(30,30,40,.3)')
  for (let a = 1; a < w - 1; a += 12) {
    R(g, x + a, H - 33, 11, 5, sn ? SNOW : '#b9dbe0')
    R(g, x + a, H - 33, 11, 1.5, sn ? WHITE : '#e4f4f6')
  }
  R(g, x, H - 34, w, 1, '#dfe3e8')
  R(g, x, H - 28.5, w, 1.5, '#dfe3e8')
  R(g, x, H - 27, w, 0.5, '#8a919c')
  for (let a = 4; a < w; a += 68) {
    if (Math.abs(x + a - m) < 50) continue
    R(g, x + a, H - 27, 2, 27, '#e4e7ea')
    R(g, x + a + 1.5, H - 27, 0.5, 27, '#8a919c')
  }
  R(g, m - 16, H - 1.5, 32, 1.5, '#4a4d55')
  // The name stands above the edge of the roof.
  for (const a of [-36, 34]) R(g, m + a, top - 6, 2, 8, STEEL)
  board(g, 'RIWI', m, top - 30, 2.5, lit, true)
  board(g, 'BACKSTUBE', x + 62, top + 2, 1, lit)
  board(g, 'GETRÄNKE', m + 122, top + 2, 1, lit)
  R(g, x, H - 1, w, 1, 'rgba(40,30,30,.5)')
  return { c: outline(c, INK), ov: OVER }
}

/** The way up to the roof, which rises to the north between two walls. */
function ramp(b: Building, sn: boolean) {
  const w = b.w * 8,
    H = b.h * 8 + 4,
    [c, g] = mk(w + OVER * 2, H),
    x = OVER
  lane(g, x, 4, w, H - 4, sn)
  for (let y = 4; y < H; y += 6)
    R(g, x + 6, y, w - 12, 0.5, sn ? '#b4c2d3' : '#5a5d63')
  for (let y = 24; y < H - 20; y += 22)
    R(g, x + w / 2, y, 1, 11, sn ? WHITE : '#f1efe6')
  for (const y of [90, 190]) {
    const tone = sn ? WHITE : '#f1efe6'
    R(g, x + w / 2 + 12, y, 1.5, 16, tone)
    for (let i = 0; i < 4; i += 0.5)
      R(g, x + w / 2 + 12.5 - i, y - 2 + i, 2 * i + 1, 0.5, tone)
  }
  parked(g, x + 7, 118, '#3f6fa8', sn)
  // The higher the lane, the darker the ground beside it: the walls grow towards the roof.
  for (const a of [0, w - 5]) {
    R(g, x + a, 4, 5, H - 4, '#d3cab6')
    R(g, x + a, 4, 1.5, H - 4, sn ? SNOW : '#f1ebdc')
    R(g, x + a + 4, 4, 1, H - 4, '#8f8672')
  }
  for (const a of [0, w - 7]) {
    R(g, x + a, H - 16, 7, 16, '#d3cab6')
    R(g, x + a, H - 16, 7, 2, sn ? SNOW : '#f1ebdc')
    for (let v = 0; v < 12; v += 6) R(g, x + a, H - 12 + v, 7, 3, RED[1])
  }
  // Across its foot hangs the bar that says how high a car may be.
  R(g, x + 1, H - 42, 2, 36, STEEL)
  R(g, x + w - 3, H - 42, 2, 36, STEEL)
  R(g, x + 1, H - 44, w - 2, 5, '#f2c14a')
  for (let a = 4; a < w - 6; a += 10) R(g, x + a, H - 44, 5, 5, INK)
  parkingSign(g, x + w / 2 - 7, H - 62, 1.5)
  return { c: outline(c, INK), ov: OVER }
}

/** The petrol station: two pumps on an island below a long roof. */
function pumps(b: Building, sn: boolean, lit: boolean) {
  const w = b.w * 8,
    roof = 52,
    H = 92,
    [c, g] = mk(w + OVER * 2, H),
    x = OVER
  // The island
  R(g, x + 6, H - 8, w - 12, 8, '#8d8b88')
  R(g, x + 6, H - 8, w - 12, 5, sn ? SNOW : '#b9b7b0')
  for (const a of [12, w - 17]) {
    R(g, x + a, roof, 5, H - roof - 4, '#d8dade')
    R(g, x + a + 3.5, roof, 1.5, H - roof - 4, '#9aa0aa')
  }
  for (const a of [32, 70]) {
    R(g, x + a, H - 30, 18, 25, INK)
    R(g, x + a + 1, H - 29, 16, 23, '#e9ebee')
    R(g, x + a + 1, H - 29, 16, 5, RED[1])
    R(g, x + a + 3, H - 22, 12, 6, lit ? '#9fe8b0' : '#2f4f46')
    R(g, x + a + 4, H - 21, 6, 1, '#8fe0a0')
    R(g, x + a + 4, H - 19, 8, 1, '#8fe0a0')
    for (const [i, tone] of ['#2f8f4a', '#2b2f36', '#3f6fa8'].entries())
      R(g, x + a + 3 + i * 4.5, H - 14, 3, 5, tone)
    line(g, x + a + 18, H - 24, x + a + 21, H - 12, 1, INK)
    line(g, x + a + 21, H - 12, x + a + 18, H - 8, 1, INK)
  }
  R(g, x + 55, H - 15, 6, 10, '#5a6270')
  R(g, x + 54, H - 17, 8, 3, '#8a919c')
  // The roof of sheet metal from above, and its front with lamps below
  pixels(g, x, 2, w, roof - 14, (X: number, Y: number) => {
    const k = hash(X, Y, 51)
    if (sn) return k < 0.1 ? '#dbe6f2' : '#eef4fa'
    return X % 12 < 2 ? '#7c838d' : k < 0.1 ? '#98a0aa' : '#a3abb5'
  })
  R(g, x, roof - 12, w, 12, RED[1])
  R(g, x, roof - 12, w, 1.5, sn ? SNOW : RED[2])
  R(g, x, roof - 2, w, 2, '#f2c14a')
  for (const a of [26, 56, 86]) R(g, x + a, roof, 12, 1.5, lit ? GLOW : WHITE)
  letters(
    g,
    'TANKEN',
    Math.round(x + w / 2 - widthOf('TANKEN', 1) / 2),
    roof - 9.5,
    1,
    lit ? GLOW : WHITE,
  )
  return { c: outline(c, INK), ov: OVER }
}

/** The tall sign at the yard: a frame of white steel with the names of what there is. */
function tower(b: Building, sn: boolean, lit: boolean) {
  const w = b.w * 8,
    H = 108,
    [c, g] = mk(w + OVER * 2, H),
    x = OVER,
    half = w / 2
  for (const a of [3, w - 8]) {
    R(g, x + a, 20, 5, H - 20, 'rgba(120,128,140,.35)')
    for (const d of [0, 4]) R(g, x + a + d, 20, 1.5, H - 20, '#f4f5f7')
    for (let y = 24; y < H - 6; y += 8) {
      line(g, x + a + 1, y, x + a + 4, y + 4, 0.5, '#dfe3e8')
      line(g, x + a + 4, y + 4, x + a + 1, y + 8, 0.5, '#dfe3e8')
    }
    R(g, x + a - 1, H - 4, 8, 4, '#8d8b88')
  }
  disc(g, x + half, 15, half + 3, 14, INK)
  disc(g, x + half, 15, half + 2, 13, YELLOW)
  disc(g, x + half, 15, half - 2, 9.5, RED[1])
  if (sn) R(g, x + half - 12, 1.5, 24, 2, SNOW)
  letters(
    g,
    'RIWI',
    Math.round(x + half - widthOf('RIWI', 1) / 2),
    11.5,
    1,
    lit ? GLOW : WHITE,
  )
  for (const [i, [name, tone, ink]] of (
    [
      ['BROT', '#8a5a34', WHITE],
      ['SAFT', YELLOW, INK],
      ['TANKEN', RED[1], WHITE],
    ] as const
  ).entries()) {
    const y = 32 + i * 13
    R(g, x + 1, y, w - 2, 12, INK)
    R(g, x + 2, y + 1, w - 4, 10, tone)
    letters(
      g,
      name,
      Math.round(x + half - widthOf(name, 1) / 2),
      y + 2.5,
      1,
      lit && ink === WHITE ? GLOW : ink,
    )
  }
  return { c: outline(c, INK), ov: OVER }
}

/** A trolley from the side. */
function trolley(g: Ctx, x: number, y: number) {
  R(g, x, y - 13, 3, 1.5, RED[1])
  line(g, x + 2, y - 12, x + 4, y - 4, 1, '#8a92a0')
  R(g, x + 3, y - 12, 12, 7, '#c3c9d2')
  for (let i = 4; i < 15; i += 2) R(g, x + i, y - 11.5, 0.5, 6, '#7b8494')
  R(g, x + 4, y - 4, 10, 1, '#8a92a0')
  for (const a of [5, 13]) disc(g, x + a, y - 1.5, 1.5, 1.5, '#23252c')
}

/** What is kept in the small shelters, in front of their back wall. */
const KEPT = {
  trolleys(g: Ctx, x: number, y: number, w: number) {
    for (let i = 0; i < 6; i++) trolley(g, x + 3 + i * ((w - 22) / 5), y)
  },
  bikes(g: Ctx, x: number, y: number, w: number) {
    for (let a = 4; a < w - 14; a += 15) {
      const tone = paintOf(a, x)
      for (const d of [0, 9]) {
        disc(g, x + a + d, y - 3.5, 3.5, 3.5, '#15161a')
        disc(g, x + a + d, y - 3.5, 2.5, 2.5, '#aeb4bc')
      }
      line(g, x + a, y - 3.5, x + a + 3, y - 9, 1, tone)
      line(g, x + a + 3, y - 9, x + a + 8, y - 9, 1, tone)
      line(g, x + a + 3, y - 9, x + a + 9, y - 3.5, 1, tone)
      R(g, x + a + 1, y - 11, 4, 1.5, '#23252c')
      R(g, x + a + 7, y - 12, 3, 1, '#23252c')
    }
  },
  bins(g: Ctx, x: number, y: number, w: number) {
    for (const [i, tone] of ['#3f7549', '#e9ebee', '#8a5230'].entries()) {
      const a = x + 2 + (i * (w - 2)) / 3
      R(g, a, y - 15, 13, 15, INK)
      R(g, a + 0.5, y - 14.5, 12, 14, tone)
      R(g, a + 0.5, y - 14.5, 12, 2, 'rgba(255,255,255,.35)')
      disc(g, a + 6.5, y - 9, 2.5, 2.5, '#23252c')
    }
  },
  parcels(g: Ctx, x: number, y: number, w: number) {
    R(g, x + 2, y - 22, w - 4, 22, '#5a6270')
    for (let a = 3; a < w - 10; a += 10)
      for (const [v, h] of [
        [-21, 6],
        [-14, 6],
        [-7, 7],
      ]) {
        R(g, x + a, y + v, 9, h - 0.5, '#f2c14a')
        R(g, x + a, y + v, 9, 0.5, '#ffe08a')
        R(g, x + a + 7, y + v + 2, 1, 2, '#8a5a1a')
      }
    R(g, x + w / 2 - 4, y - 21, 9, 13, STEEL)
    R(g, x + w / 2 - 3, y - 20, 7, 5, '#8fe0a0')
  },
}

/** A small roof of glass and steel on posts. */
function shelter(
  b: Building,
  part: keyof typeof KEPT,
  sn: boolean,
  lit: boolean,
) {
  const w = b.w * 8,
    H = 42,
    [c, g] = mk(w + OVER * 2, H),
    x = OVER
  R(g, x + 1, 12, w - 2, H - 16, lit ? '#d9cfa8' : 'rgba(190,221,228,.75)')
  for (let a = 1; a < w; a += 16) R(g, x + a, 12, 1, H - 14, '#8a92a0')
  KEPT[part](g, x, H - 1, w)
  for (const a of [0, w - 2]) R(g, x + a, 8, 2, H - 8, STEEL)
  R(g, x - 2, 2, w + 4, 7, sn ? SNOW : '#a9cdd6')
  R(g, x - 2, 8, w + 4, 3, RED[1])
  R(g, x - 2, 11, w + 4, 1, 'rgba(30,20,20,.4)')
  return { c: outline(c, INK), ov: OVER }
}

/** The picture of a piece of the market, and how far it reaches to the left of its place. */
export function marketHouse(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const { part } = b.market!
  if (part === 'hall') return hall(b, sn, lit)
  if (part === 'ramp') return ramp(b, sn)
  if (part === 'pumps') return pumps(b, sn, lit)
  if (part === 'tower') return tower(b, sn, lit)
  return shelter(b, part, sn, lit)
}

/** Where light falls from a piece: from its left edge and above the ground. */
export function marketLights(b: Building): [number, number][] {
  const w = b.w * 8,
    out: [number, number][] = []
  switch (b.market!.part) {
    case 'hall':
      for (let x = 30; x < w - 40; x += 44) out.push([x, 18])
      out.push([w / 2, WALL + 18], [w / 2 - 20, 16], [w / 2 + 20, 16])
      break
    case 'pumps':
      for (const x of [32, 62, 92]) out.push([x, 38])
      break
    case 'ramp':
      out.push([w / 2, 50])
      break
    case 'tower':
      out.push([w / 2, 90])
      break
    default:
      out.push([w / 2, 20])
  }
  return out
}
