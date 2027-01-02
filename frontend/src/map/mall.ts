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
  raw,
} from './art'
import { letters, widthOf } from './halls'
import { facade } from './houses'
import type { Building } from './map'

// The shopping centre of Unna beside the station. Its outline, the cars on its roof, the winding
// ramp in the north-west and the round end in the east follow the map data and the aerial image;
// the fronts are invented, as nobody had pictures of them. It stands there as four buildings side
// by side, and each says in world.json which piece it is.

export interface MallLook {
  /**
   * `shops`: two storeys of shops, two of the car park and cars on the roof. `entrance`: the round
   * end with the main entrance. `deck`: the car park alone. `ramp`: the way in for cars.
   */
  part: 'shops' | 'entrance' | 'deck' | 'ramp'
}

/** The heights of a storey and of a whole front, in units. */
const FLOOR = 24,
  EDGE = 8,
  WALL = 4 * FLOOR + EDGE,
  CROWN = WALL + 14,
  OVER = 4

const INK = '#2e2a26',
  SNOW = '#f4f8fc',
  WHITE = '#f8f7f2',
  STEEL = '#3d4350',
  GREEN = '#2f6b52',
  BLUE = '#2458a8',
  PANE = ['#6ea3b8', '#a5d3df', '#c9e8ee'],
  GLOW = ['#ffd98a', '#fff0bd', '#fff6da'],
  PAINT = [
    '#c8432f',
    '#3f6fa8',
    '#e9e6dc',
    '#4a4f58',
    '#d8a53a',
    '#4f8a5a',
    '#9aa3ad',
    '#7a2f4a',
  ]

export const paintOf = (x: number, y: number) =>
  PAINT[Math.floor(hash(x, y, 61) * PAINT.length)]

/** A pane with its frame. */
export function pane(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  lit: boolean,
  frame = STEEL,
) {
  const tone = lit ? GLOW : PANE
  R(g, x - 1, y - 1, w + 2, h + 2, frame)
  R(g, x, y, w, h, tone[0])
  R(g, x, y, w, h * 0.4, tone[1])
  R(g, x + w * 0.15, y, Math.max(1, w * 0.1), h, tone[2])
}

/** A car in its bay on the roof, from above: one sees its back or, turned round, its front. */
export function parked(
  g: Ctx,
  x: number,
  y: number,
  tone: string,
  sn: boolean,
  front = false,
) {
  R(g, x + 1, y + 3, 17, 28, 'rgba(20,20,30,.28)')
  for (const u of [-0.5, 13.5])
    for (const v of [5, 20]) R(g, x + u, y + v, 3, 6, '#1d1c20')
  R(g, x + 1.5, y, 13, 30, INK)
  R(g, x, y + 2, 16, 26, INK)
  R(g, x + 2, y + 0.5, 12, 28.5, tone)
  R(g, x + 0.5, y + 2.5, 15, 25, tone)
  R(g, x + 0.5, y + 2.5, 1, 25, 'rgba(255,255,255,.4)')
  R(g, x + 13.5, y + 2.5, 2, 25, 'rgba(20,20,40,.22)')
  const [screen, rear] = front ? [18, 5] : [7, 21]
  R(g, x + 2, y + screen, 12, 4, '#2c3f50')
  R(g, x + 3, y + screen, 4, 4, '#7ba3b8')
  R(g, x + 2.5, y + rear, 11, 3, '#2c3f50')
  R(g, x + 2, y + 11, 1, 8, '#2c3f50')
  R(g, x + 13, y + 11, 1, 8, '#2c3f50')
  R(g, x + 3, y + 10.5, 10, 8, sn ? SNOW : 'rgba(255,255,255,.2)')
  if (sn) R(g, x + 2.5, y + (front ? 23 : 2), 11, 4, SNOW)
  R(g, x + 1, y + 27, 14, 2.5, 'rgba(20,20,40,.35)')
  for (const u of [1, 12])
    R(g, x + u, y + 25.5, 3, 2, front ? '#fff3c4' : '#e0362c')
  R(g, x + 5.5, y + 27, 5, 1.5, WHITE)
}

/** An arrow on the ground that points to the east or the west. */
export function arrow(g: Ctx, x: number, y: number, way: 1 | -1, tone: string) {
  R(g, x - 9, y - 0.5, 18, 1.5, tone)
  for (let i = 0; i < 4; i += 0.5)
    R(g, x + way * (9 - i), y - i, 1, 2 * i + 1, tone)
}

/** The concrete of a roof with the wall around it. */
export function slab(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  sn: boolean,
) {
  pixels(g, x, y, w, h, (X: number, Y: number) => {
    const k = hash(X, Y, 27)
    if (sn) return k < 0.1 ? '#dbe6f2' : '#eef4fa'
    if (X % 128 === 0 || Y % 96 === 0) return '#a3a19a'
    return k < 0.12 ? '#aeaca5' : k > 0.9 ? '#c6c4bd' : '#b9b7b0'
  })
  R(g, x, y, w, 3, sn ? SNOW : '#dedbd2')
  R(g, x, y + 3, w, 2, 'rgba(40,36,50,.3)')
}

/** In this row, and at these bays of it, the trolleys stand. */
const TROLLEYS = 86,
  SHELTERS = [6, 24]

/** Rows of bays with cars on a roof. Every other row is parked the other way round. */
function bays(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  rows: number[],
  sn: boolean,
) {
  const mark = sn ? '#cfdbe8' : '#f4f2ea',
    n = Math.floor(w / 22)
  rows.forEach((at, row) => {
    for (let i = 0; i <= n; i++) R(g, x + i * 22, y + at, 1, 32, mark)
    R(g, x, y + at + (row % 2 ? 31 : 0), n * 22 + 1, 1, mark)
    for (let i = 0; i < n; i++)
      if (hash(i, at, 83) < 0.5 && !(at === TROLLEYS && SHELTERS.includes(i)))
        parked(g, x + i * 22 + 3.5, y + at + 1, paintOf(i, at), sn, row % 2 > 0)
  })
}

const TAR = '#6b6e74',
  TAR_SNOW = '#c6d2e0'

/** A lane between the bays, with the line in its middle. */
export function lane(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  sn: boolean,
) {
  pixels(g, x, y, w, h, (X: number, Y: number) => {
    const k = hash(X, Y, 33)
    if (sn) return k < 0.15 ? '#b4c2d3' : TAR_SNOW
    return k < 0.1 ? '#62656b' : k > 0.92 ? '#777a80' : TAR
  })
}

/** A lamp on the roof with two arms. */
export function roofLamp(
  g: Ctx,
  x: number,
  y: number,
  sn: boolean,
  lit: boolean,
) {
  if (lit) disc(g, x, y + 4, 22, 11, 'rgba(255,232,160,.3)')
  disc(g, x + 1, y + 1, 4, 1.5, 'rgba(20,20,30,.3)')
  R(g, x - 0.5, y - 26, 2, 27, STEEL)
  R(g, x - 8, y - 27, 17, 1.5, STEEL)
  for (const u of [-10, 5]) {
    R(g, x + u, y - 27, 6, 2.5, sn ? SNOW : '#8d949d')
    R(g, x + u, y - 25, 6, 1.5, lit ? GLOW[2] : '#e6eef0')
  }
}

/** A tub with a small tree. */
export function tub(g: Ctx, x: number, y: number, sn: boolean) {
  R(g, x, y, 18, 8, '#8a5a3a')
  R(g, x, y, 18, 1.5, '#b07a50')
  for (let i = 0; i < 26; i++) {
    const a = hash(i, x, 5) * 16,
      up = hash(x, i, 6) * 13
    disc(
      g,
      x + 1 + a,
      y - 1 - up * (1 - Math.abs(a - 8) / 12),
      2,
      1.5,
      sn
        ? i % 3
          ? SNOW
          : '#6b7f6a'
        : ['#3f7a3f', '#57964a', '#2f6238'][i % 3],
    )
  }
}

/** So wide is a bay of the front of the car park, from pillar to pillar. */
const PILLARS = 60

/** A car behind the parapet, which hides its wheels; it looks out. */
function looksOut(g: Ctx, x: number, y: number, tone: string, lit: boolean) {
  R(g, x + 3, y, 13, 6, INK)
  R(g, x + 4, y + 1, 11, 5, lit ? '#a9bcc2' : '#6d8b99')
  R(g, x + 4, y + 1, 3.5, 5, lit ? '#dfe9e6' : '#9fc0cc')
  R(g, x + 4, y - 0.5, 11, 1.5, tone)
  R(g, x, y + 5.5, 19, 7, INK)
  R(g, x + 0.5, y + 6, 18, 7, tone)
  R(g, x + 0.5, y + 6, 18, 1, 'rgba(255,255,255,.4)')
  for (const u of [1.5, 14]) R(g, x + u, y + 8, 3.5, 2, '#fff3c4')
  R(g, x + 6, y + 8.5, 7, 2, '#2b2f36')
}

/**
 * A storey of the car park: lamps below its ceiling, pillars and cars in its depth, and in front of
 * them a parapet. Some bays have a screen of upright boards.
 */
function deck(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  seed: number,
  sn: boolean,
  lit: boolean,
) {
  const open = FLOOR - 9
  pixels(g, x, y, w, open + 1, (X: number, Y: number) => {
    const t = Y / (2 * open) + (hash(X >> 1, Y >> 1, 9) - 0.5) * 0.12
    return lit
      ? t < 0.35
        ? '#5f5640'
        : t < 0.7
          ? '#84775a'
          : '#a29370'
      : t < 0.35
        ? '#23262c'
        : t < 0.7
          ? '#34383f'
          : '#4a4e55'
  })
  // In the depth: the far pillars, the rails of the ceiling and the lamps
  for (let u = 9; u < w - 4; u += 20)
    R(g, x + u, y + 3, 2.5, open - 3, lit ? '#b3a684' : '#5b6068')
  for (let u = 14; u < w - 16; u += 30) {
    if (lit) R(g, x + u - 5, y + 4, 24, 4, 'rgba(255,236,170,.35)')
    R(g, x + u, y + 3, 14, 1.5, lit ? GLOW[2] : '#dfe5e8')
  }
  const n = Math.max(1, Math.round(w / PILLARS)),
    step = w / n
  for (let i = 0; i < n; i++) {
    const at = x + i * step
    for (const k of [0, 1])
      if (hash(i * 2 + k, seed, 71) < 0.72)
        looksOut(
          g,
          Math.round(at + 8 + k * (step / 2 - 3)),
          y + 4,
          paintOf(i * 2 + k, seed),
          lit,
        )
    if ((i + seed) % 4 === 1)
      for (let u = 5; u < step - 1; u += 4) {
        R(g, at + u, y + 1, 2, open, '#b9805a')
        R(g, at + u, y + 1, 0.5, open, '#dba983')
      }
  }
  // The parapet
  R(g, x, y + open, w, 9, '#d3cab6')
  R(g, x, y + open, w, 2, sn ? SNOW : '#f1ebdc')
  R(g, x, y + open + 5, w, 0.5, '#b9ae97')
  R(g, x, y + FLOOR - 1.5, w, 1.5, '#8f8672')
  for (let i = 0; i < n; i++) {
    const at = x + i * step
    R(g, at, y - 0.5, 5, FLOOR + 0.5, '#c2b89f')
    R(g, at, y - 0.5, 1, FLOOR + 0.5, '#e6dfcd')
    R(g, at + 4, y - 0.5, 1.5, FLOOR + 0.5, '#8f8672')
    // Plants hang over some of the parapets.
    if ((i * 3 + seed) % 5 === 0)
      for (let u = 8; u < step - 3; u += 1.5) {
        const long = 2 + hash(u * 2, i, seed) * 6
        R(
          g,
          at + u,
          y + open - 1,
          1.5,
          long,
          sn
            ? long > 5
              ? '#6b7f6a'
              : SNOW
            : ['#3f7a3f', '#57964a', '#2f6238'][
                Math.floor(hash(i, u * 2, 8) * 3)
              ],
        )
      }
  }
}

const SIGNS: [string, string][] = [
  ['MODE', '#7a2f4a'],
  ['SCHUHE', '#8a5a2a'],
  ['SPIELE', '#c8432f'],
  ['UHREN', '#33405f'],
  ['DROGERIE', '#2f7a8a'],
  ['FRISEUR', '#3f3f46'],
  ['OPTIKER', '#2f6b52'],
  ['LEDERWAREN', '#6a4a2a'],
  ['REISEN', '#c87a2a'],
  ['BLUMEN', '#4f8a5a'],
]

/** What is shown behind a shop window. */
function display(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  k: number,
  clothes: boolean,
) {
  for (let u = 3; u < w - 5; u += 9) {
    const tone = paintOf(u, k)
    if (clothes) {
      // A figure with clothes
      disc(g, x + u + 2, y + 2, 1, 1, '#e4c3a4')
      R(g, x + u, y + 4, 5, 5, tone)
      R(g, x + u + 1, y + 9, 3, 4, STEEL)
    } else {
      R(g, x + u - 1, y + 8, 7, 1, '#8a5a34')
      R(g, x + u, y + 4 + (u % 2), 4, 4 - (u % 2), tone)
      R(g, x + u, y + 10, 5, 3, paintOf(k, u))
    }
  }
}

/** The ground floor with a shop between each two pillars, and wide windows above. */
function shops(
  g: Ctx,
  x: number,
  base: number,
  w: number,
  first: number,
  sn: boolean,
  lit: boolean,
) {
  const n = Math.max(1, Math.round(w / 60)),
    step = w / n
  for (let i = 0; i < n; i++) {
    const at = x + i * step + 5,
      wide = step - 10,
      [name, tone] = SIGNS[(first + i) % SIGNS.length]
    pane(g, at, base - 20, wide, 17, lit)
    display(g, at + 1, base - 17, wide * 0.6, i, name === 'MODE')
    // The door
    R(g, at + wide * 0.68, base - 20, 1, 20, STEEL)
    R(
      g,
      at + wide * 0.68 + 1,
      base - 17,
      wide * 0.32 - 1,
      17,
      lit ? GLOW[1] : '#8fc0cf',
    )
    R(g, at + wide * 0.84, base - 17, 1, 17, STEEL)
    R(g, at + wide * 0.84 - 3, base - 10, 1, 4, WHITE)
    R(g, at - 2, base - 30, wide + 4, 9, tone)
    R(g, at - 2, base - 30, wide + 4, 1, sn ? SNOW : 'rgba(255,255,255,.35)')
    R(g, at - 2, base - 21.5, wide + 4, 1.5, 'rgba(0,0,0,.35)')
    const dot = widthOf(name, 1) < wide - 2 ? 1 : 0.5
    letters(
      g,
      name,
      Math.round(at + wide / 2 - widthOf(name, dot) / 2),
      base - 29 + (dot < 1 ? 2 : 0),
      dot,
      lit ? GLOW[1] : WHITE,
    )
    // Upstairs
    for (let k = 0; k < 2; k++) {
      const u = at + (k * wide) / 2 + 1
      pane(g, u, base - 2 * FLOOR + 1, wide / 2 - 3, 14, lit, WHITE)
      R(g, u + wide / 4 - 2, base - 2 * FLOOR + 1, 1, 14, WHITE)
      if (hash(i, k, 7) < 0.6)
        R(g, u + 2, base - 2 * FLOOR + 9, wide / 2 - 8, 5, paintOf(i, k + 9))
    }
  }
}

/** The wheel of a mill, which the centre is named after. */
function wheel(g: Ctx, cx: number, cy: number, r: number, tone: string) {
  for (let a = 0; a < 64; a++) {
    const t = (a * Math.PI) / 32
    R(g, cx + Math.cos(t) * r, cy + Math.sin(t) * r, 1.5, 1.5, tone)
    if (a % 2)
      R(g, cx + Math.cos(t) * (r - 3), cy + Math.sin(t) * (r - 3), 1, 1, tone)
    if (a % 8 === 0) {
      line(g, cx, cy, cx + Math.cos(t) * r, cy + Math.sin(t) * r, 1, tone)
      R(g, cx + Math.cos(t) * (r + 2), cy + Math.sin(t) * (r + 2), 2, 2, tone)
    }
  }
}

/** A white P on blue. */
export function parkingSign(g: Ctx, x: number, y: number, dot: number) {
  R(g, x - 1, y - 1, dot * 9 + 2, dot * 11 + 2, WHITE)
  R(g, x, y, dot * 9, dot * 11, BLUE)
  letters(g, 'P', x + dot * 2, y + dot * 2, dot, WHITE)
}

/** The tower with the stairs and the lifts, which reaches above the roof. */
function tower(g: Ctx, x: number, base: number, lit: boolean, sn: boolean) {
  const w = 46,
    high = WALL + 26
  R(g, x, base - high - 12, w, 12, sn ? SNOW : '#95989c')
  facade(g, x, base - high, w, high, 'rot')
  R(g, x - 1, base - high - 1, w + 2, 3, sn ? SNOW : '#d4d1c8')
  R(g, x + w, base - high + 2, 4, 30, 'rgba(30,30,40,.25)')
  // The lift runs behind glass.
  for (let f = 0; f < 5; f++) {
    pane(g, x + 7, base - 21 - f * FLOOR, 14, 18, lit)
    R(g, x + 13.5, base - 21 - f * FLOOR, 1, 18, STEEL)
  }
  R(g, x + 8, base - 2 * FLOOR - 19, 12, 15, '#c9cdd2')
  R(g, x + 8, base - 2 * FLOOR - 19, 12, 2, STEEL)
  parkingSign(g, x + 26, base - high + 9, 1.5)
  wheel(g, x + 32, base - 62, 9, '#e9dcc0')
  R(g, x + 25, base - 20, 15, 20, STEEL)
  R(g, x + 26.5, base - 18, 5.5, 18, lit ? GLOW[1] : PANE[1])
  R(g, x + 33, base - 18, 5.5, 18, lit ? GLOW[1] : PANE[1])
}

/** The rows of bays on the long roof, and the lanes between them, from its northern edge. */
const ROWS = [8, 86, 119, 196],
  LANES = [45, 155]

/** The long building: shops, car park and the cars on its roof. */
function main(b: Building, sn: boolean, lit: boolean) {
  const w = b.w * 8,
    above = 4,
    H = above + b.h * 8,
    [c, g] = mk(w + OVER * 2, H),
    top = H - WALL,
    deep = top - above,
    x = OVER
  slab(g, x, above, w, deep, sn)
  // Lanes lead round the rows; a path for walkers crosses them on the way to the stairs.
  lane(g, x + 8, above + 5, 32, 190, sn)
  lane(g, x + w - 108, above + 5, 34, 190, sn)
  for (const y of LANES) lane(g, x + 8, above + y, w - 82, 36, sn)
  const walk = x + Math.round(w * 0.62) + 15
  bays(g, x + 40, above, w - 150, ROWS, sn)
  LANES.forEach((y, i) => {
    for (let u = 90; u < w - 120; u += 30)
      if (u % 180 === 90)
        arrow(g, x + u, above + y + 18, i ? -1 : 1, sn ? WHITE : '#f1efe6')
      else R(g, x + u - 5, above + y + 17.5, 12, 1, sn ? WHITE : '#d9d6cc')
    for (let v = 2; v < 34; v += 6)
      R(g, walk, above + y + v, 22, 3, sn ? WHITE : '#f4f2ea')
  })
  for (let u = 150; u < w - 120; u += 176)
    roofLamp(g, x + u, above + 118, sn, lit)
  for (let u = 60; u < w - 120; u += 110)
    if (Math.abs(x + u - walk) > 40) tub(g, x + u, above + deep - 10, sn)
  // Where the trolleys stand, and the plant that airs the shops
  for (const bay of SHELTERS) {
    const u = 42 + bay * 22
    R(g, x + u, above + 86, 18, 31, STEEL)
    R(g, x + u + 1, above + 87, 16, 27, sn ? SNOW : '#a9c9d4')
    for (let y = 91; y < 112; y += 4)
      R(g, x + u + 1, above + y, 16, 1, '#6e8d99')
  }
  for (let y = 14; y < 130; y += 30) {
    R(g, x + w - 62, above + y, 40, 22, '#6f757e')
    R(g, x + w - 62, above + y, 40, 15, sn ? SNOW : '#c3c7cc')
    disc(g, x + w - 52, above + y + 7, 5, 4, '#7f858e')
    disc(g, x + w - 33, above + y + 7, 5, 4, '#7f858e')
  }
  // The front from top to bottom
  R(g, x, top, w, EDGE, '#e6dfcd')
  R(g, x, top, w, 2, sn ? SNOW : '#f4efe2')
  R(g, x, top + EDGE - 1.5, w, 1.5, 'rgba(40,36,50,.35)')
  for (const f of [3, 2]) deck(g, x, H - (f + 1) * FLOOR, w, f, sn, lit)
  facade(g, x, H - 2 * FLOOR - 2, w, 2 * FLOOR + 2, 'rot')
  R(g, x, H - 2 * FLOOR - 3, w, 2.5, sn ? SNOW : '#d4d1c8')
  // Goods come in at the western end, where the yard for the lorries is.
  const gates = 150,
    stair = Math.round(w * 0.62)
  for (let i = 0; i < 3; i++) {
    const at = x + 12 + i * 46
    R(g, at - 1.5, H - 23.5, 35, 23.5, STEEL)
    for (let y = 0; y < 22; y += 4) {
      R(g, at, H - 22 + y, 32, 3.5, '#b9bec4')
      R(g, at, H - 22 + y, 32, 0.5, '#e4e7ea')
    }
    R(g, at - 3, H - 8, 2, 8, '#e8c33a')
    R(g, at + 33, H - 8, 2, 8, '#e8c33a')
    pane(g, at + 3, H - 2 * FLOOR + 4, 26, 9, lit, WHITE)
  }
  letters(g, 'ANLIEFERUNG', x + 40, H - 33, 1, '#f1e3bd')
  shops(g, x + gates, H, stair - gates - 6, 0, sn, lit)
  shops(g, x + stair + 52, H, w - stair - 58, 6, sn, lit)
  tower(g, x + stair, H, lit, sn)
  const sign = 'EINKAUFSZENTRUM',
    long = widthOf(sign, 2.5),
    at = x + gates + (stair - gates - long) / 2
  R(g, at - 9, top + 15, long + 18, 27, INK)
  R(g, at - 8, top + 16, long + 16, 25, GREEN)
  letters(g, sign, Math.round(at), top + 20, 2.5, lit ? GLOW[1] : WHITE)
  R(g, x, H - 2, w, 2, 'rgba(40,30,30,.5)')
  return { c: outline(c, INK), ov: OVER }
}

/** So high above the front of the decks the lane from the ramp comes onto the roof. */
const ARRIVES = 36

/** The car park alone, between the ramp and the shops. */
function side(b: Building, sn: boolean, lit: boolean) {
  const w = b.w * 8,
    above = 4,
    H = above + b.h * 8,
    [c, g] = mk(w + OVER * 2, H),
    top = H - WALL,
    x = OVER
  slab(g, x, above, w, top - above, sn)
  // From the ramp a lane leads east and then south to the long roof.
  lane(g, x, above + ARRIVES - 13, w - 8, 26, sn)
  lane(g, x + w - 42, above + ARRIVES - 13, 34, top - above - ARRIVES + 13, sn)
  arrow(g, x + 24, above + ARRIVES, 1, sn ? WHITE : '#f1efe6')
  arrow(g, x + 84, above + ARRIVES, 1, sn ? WHITE : '#f1efe6')
  bays(g, x + 8, above, w - 52, [54], sn)
  for (const u of [14, 62, 110]) tub(g, x + u, above + 13, sn)
  R(g, x, top, w, EDGE, '#e6dfcd')
  R(g, x, top, w, 2, sn ? SNOW : '#f4efe2')
  R(g, x, top + EDGE - 1.5, w, 1.5, 'rgba(40,36,50,.35)')
  for (const f of [3, 2, 1]) deck(g, x, H - (f + 1) * FLOOR, w, f + 4, sn, lit)
  // Below them one leaves one's bicycle.
  facade(g, x, H - FLOOR, w, FLOOR, 'rot')
  R(g, x, H - FLOOR, w, 1.5, sn ? SNOW : '#d4d1c8')
  for (const u of [10, 74, 138]) {
    R(g, x + u - 1, H - 18, 51, 18, STEEL)
    R(g, x + u, H - 17, 49, 17, lit ? '#8f8160' : '#34383f')
    for (let k = 4; k < 46; k += 9) {
      const tone = paintOf(k, u)
      for (const d of [0, 6]) {
        disc(g, x + u + k + d - 1, H - 4, 2, 2, '#15161a')
        disc(g, x + u + k + d - 1, H - 4, 1, 1, lit ? '#8f8160' : '#4a4e55')
      }
      line(g, x + u + k, H - 4, x + u + k + 3, H - 8, 1, tone)
      line(g, x + u + k + 3, H - 8, x + u + k + 6, H - 4, 1, tone)
    }
  }
  return { c: outline(c, INK), ov: OVER }
}

/**
 * A front that was drawn flat, put down column by column along a bend: for each place in the
 * picture `at` says which column of the front is there, how far up it goes and how bright it is.
 */
function bent(
  front: Canvas,
  w: number,
  h: number,
  at: (x: number) => [column: number, up: number, light: number],
) {
  const from = front
      .getContext('2d')!
      .getImageData(0, 0, front.width, front.height),
    [c, q] = raw(w * 2, h * 2),
    to = q.createImageData(w * 2, h * 2)
  for (let X = 0; X < w * 2; X++) {
    const [column, up, light] = at(X / 2 + 0.25),
      u = Math.max(0, Math.min(front.width - 1, Math.round(column * 2))),
      first = h * 2 - front.height - Math.round(up * 2)
    for (let y = 0; y < front.height; y++) {
      const i = (y * front.width + u) * 4,
        o = ((y + first) * to.width + X) * 4
      for (let k = 0; k < 3; k++) to.data[o + k] = from.data[i + k] * light
      to.data[o + 3] = from.data[i + 3]
    }
  }
  q.putImageData(to, 0, 0)
  return c
}

/** From one turn of the winding ramp to the next, and so much of it is the parapet. */
const TURN = 31,
  PARAPET = 13

/** A car on the ramp, seen from the side; it drives up to the right. */
function climbs(
  g: Ctx,
  x: number,
  y: number,
  slope: number,
  tone: string,
  lit: boolean,
) {
  for (let u = 0; u < 34; u += 0.5) {
    const up = y - u * slope,
      cabin = u > 7 && u < 25
    if (cabin) {
      const h = Math.min(6, (u - 7) * 1.5, (25 - u) * 1)
      R(g, x + u, up - 7 - h, 0.5, h + 1, tone)
      if (h > 2)
        R(
          g,
          x + u,
          up - 6 - h,
          0.5,
          h - 1,
          Math.abs(u - 15.5) < 0.8 ? tone : lit ? '#a9bcc2' : '#86aab8',
        )
    }
    R(g, x + u, up - 7, 0.5, 7, tone)
    R(g, x + u, up - 7, 0.5, 0.5, 'rgba(255,255,255,.5)')
  }
  R(g, x + 32, y - 32 * slope - 6, 2, 2, '#fff3c4')
  R(g, x, y - 6, 1.5, 2, '#e0362c')
}

/** The front of the winding ramp before it is bent, with the gate in its middle. */
function rampFront(w: number, h: number, sn: boolean, lit: boolean) {
  const [c, g] = mk(w, h),
    slope = TURN / 2 / w,
    foot = 42,
    /** How high the ramp is at a place, for the turn with a number. */
    floor = (u: number, turn: number) => h - foot - turn * TURN - u * slope
  facade(g, 0, 0, w, h, 'rot')
  pixels(g, 0, 0, w, h - foot + 1, (X: number, Y: number) => {
    const u = X / 2,
      up = h - foot - Y / 2 - u * slope,
      part = ((up % TURN) + TURN) % TURN
    if (up < 0) return null
    if (part < PARAPET)
      return part < 1
        ? '#8f8672'
        : part > PARAPET - 2
          ? sn
            ? SNOW
            : '#f1ebdc'
          : part > 6 && part < 6.6
            ? '#b9ae97'
            : '#d3cab6'
    const t = (part - PARAPET) / (TURN - PARAPET)
    if (t > 0.94) return '#a89c84'
    return lit
      ? t > 0.55
        ? '#665c45'
        : '#96896a'
      : t > 0.55
        ? '#262930'
        : '#3f434a'
  })
  // What is on the ramp: lamps, pillars and cars on their way up
  for (let turn = 0; turn < 3; turn++) {
    for (let u = 10; u < w - 8; u += 26)
      R(g, u, floor(u, turn) - TURN + 2.5, 9, 1.5, lit ? GLOW[2] : '#dfe5e8')
  }
  for (const [at, tone] of [
    [w * 0.54, '#d8a53a'],
    [w * 0.24, '#c8432f'],
  ] as const)
    climbs(g, at, floor(at, 0) - PARAPET + 2, slope, tone, lit)
  for (let turn = 0; turn < 3; turn++)
    for (let u = 0; u < w; u += 0.5) {
      const y = floor(u, turn) - PARAPET
      R(g, u, y, 0.5, 2, sn ? SNOW : '#f1ebdc')
      R(g, u, y + 2, 0.5, PARAPET - 3, '#d3cab6')
      R(g, u, y + 6.5, 0.5, 0.5, '#b9ae97')
    }
  for (let u = 14; u < w; u += 37) {
    R(g, u, 0, 5, h - foot, '#c2b89f')
    R(g, u, 0, 1, h - foot, '#e6dfcd')
    R(g, u + 4, 0, 1.5, h - foot, '#8f8672')
  }
  R(g, 0, 0, w, 7, '#d3cab6')
  R(g, 0, 0, w, 2, sn ? SNOW : '#f4efe2')
  R(g, 0, 7, w, 1, '#8f8672')
  // The gate
  const mid = w / 2,
    half = 47,
    high = 30
  R(g, mid - half - 5, h - foot - 2, half * 2 + 10, foot + 2, '#d4d1c8')
  R(g, mid - half - 5, h - foot - 2, 1, foot + 2, WHITE)
  pixels(g, mid - half, h - high, half * 2, high, (X: number, Y: number) => {
    const t = Y / (high * 2),
      side = Math.abs(X / 2 - half) / half,
      // The floor rises inside, between walls that come closer.
      inner = side < 1 - t * 0.35
    const k = hash(X >> 1, Y >> 1, 5) * 0.08
    if (t + k > 0.62)
      return lit
        ? inner
          ? '#8d815f'
          : '#7a6f52'
        : inner
          ? '#565a61'
          : '#484b52'
    if (t + k > 0.5) return lit ? '#a8996f' : '#3c4047'
    return lit
      ? t < 0.25
        ? '#6d6246'
        : '#90825d'
      : t < 0.25
        ? '#1f2227'
        : '#2c3036'
  })
  for (const s of [-1, 1]) {
    for (const v of [8, 12])
      R(g, mid + s * 24 - 8 + v / 4, h - high + v, 16 - v / 2, 1.5, GLOW[2])
    // Arrows on the two lanes, up on the right
    for (let v = 0; v < 6; v += 0.5) {
      const wide = s > 0 ? v : 6 - v
      R(g, mid + s * 24 - wide / 2, h - 9 + v, wide + 0.5, 0.5, WHITE)
    }
  }
  // How high a car may be
  for (let u = 0; u < half * 2; u += 6)
    R(
      g,
      mid - half + u,
      h - high + 1,
      Math.min(6, half * 2 - u),
      3,
      (u / 6) % 2 ? '#e8c33a' : INK,
    )
  // The island with the machine for the tickets, and the two barriers; the right one is open.
  R(g, mid - 5, h - 4, 10, 4, '#e8c33a')
  R(g, mid - 5, h - 4, 10, 1, '#fbe38a')
  R(g, mid - 3, h - 17, 6, 14, '#d9dce0')
  R(g, mid - 2, h - 15, 4, 4, '#2458a8')
  R(g, mid - 1, h - 9, 2, 1, INK)
  for (let u = 0; u < 38; u += 6)
    R(g, mid - 11 - u, h - 13, 6, 2.5, (u / 6) % 2 ? '#d8342a' : WHITE)
  for (let u = 0; u < 20; u += 4)
    R(
      g,
      mid + 5 + u * 0.35,
      h - 17 - u,
      2.5,
      4,
      (u / 4) % 2 ? '#d8342a' : WHITE,
    )
  // The sign above it, with the number of free places
  const sign = 'PARKHAUS',
    y = h - foot - 1
  R(g, mid - half - 8, y - 5, half * 2 + 16, 17, INK)
  R(g, mid - half - 7, y - 4, half * 2 + 14, 15, BLUE)
  R(g, mid - half - 7, y - 4, half * 2 + 14, 1.5, sn ? SNOW : '#6f97d8')
  letters(
    g,
    sign,
    Math.round(mid - half - 1),
    y - 1,
    1.5,
    lit ? GLOW[1] : WHITE,
  )
  R(g, mid + half - 21, y - 2, 25, 11, '#15181c')
  letters(g, '214', mid + half - 17, y + 0, 1, '#7be07b')
  return c
}

/** The way into the car park: a round tower in which the ramp winds up to the roof. */
function ramp(b: Building, sn: boolean, lit: boolean) {
  const w = b.w * 8,
    H = 4 + b.h * 8,
    [c, g] = mk(w + OVER * 2, H),
    wide = w / 2,
    deep = ARRIVES - 2,
    cx = OVER + wide,
    cy = 4 + ARRIVES,
    wall = H - cy - deep,
    front = rampFront((w * Math.PI) / 2, wall, sn, lit)
  g.drawImage(
    bent(front, w, H, (x) => {
      const t = (x - wide) / wide
      return [
        front.w / 2 + wide * Math.asin(t),
        deep * (1 - Math.sqrt(1 - t * t)),
        t > 0 ? 1 - 0.34 * t * t : 1 - 0.14 * t * t,
      ]
    }),
    OVER,
    0,
    w,
    H,
  )
  // The top: the last turn of the ramp around the open middle
  const wallTone = sn ? SNOW : '#f1ebdc',
    tar = sn ? TAR_SNOW : TAR
  disc(g, cx - 0.5, cy, wide - 0.5, deep, wallTone)
  disc(g, cx - 0.5, cy, wide - 4, deep - 3, '#8f8672')
  disc(g, cx - 0.5, cy + 1, wide - 4.5, deep - 3.5, tar)
  for (let a = 0; a < 40; a++) {
    const t = (a * Math.PI) / 20
    if (a % 2)
      R(
        g,
        cx + Math.cos(t) * (wide * 0.7) - 2,
        cy + Math.sin(t) * (deep * 0.68),
        4,
        1,
        WHITE,
      )
  }
  disc(g, cx - 0.5, cy, 35, 14, wallTone)
  disc(g, cx - 0.5, cy + 1, 32, 12, '#8f8672')
  // One looks down on the turns below.
  disc(g, cx - 0.5, cy + 2, 31, 11, lit ? '#7a6f52' : '#3a3e45')
  for (const [up, tone] of [
    [0, '#d3cab6'],
    [5, lit ? '#a8996f' : '#555a62'],
  ] as const)
    for (let x = -30; x < 30; x += 0.5) {
      const y = 10 * Math.sqrt(1 - (x / 31) ** 2)
      R(g, cx + x, cy + 2 - y + up + 1, 0.5, 2.5, tone)
    }
  disc(g, cx - 0.5, cy + 8, 14, 4, lit ? '#4a4434' : '#22252a')
  // Here it reaches the roof.
  R(g, cx + wide * 0.72, cy - 13, wide * 0.28, 26, tar)
  R(g, cx + wide * 0.86, cy - 14.5, wide * 0.14, 2, wallTone)
  R(g, cx + wide * 0.86, cy + 13, wide * 0.14, 2, wallTone)
  arrow(g, cx + wide - 14, cy, 1, WHITE)
  parked(g, cx - 64, cy - 14, '#3f6fa8', sn)
  return { c: outline(c, INK), ov: OVER }
}

/** So far a bend of the round end goes back, for a place from 0, where it begins, to 1. */
export const BEND = 130
export const back = (t: number) =>
  BEND * 0.28 * (1 - Math.sqrt(Math.max(0, 1 - t * t)))

/** The front of the round end, before it is bent. */
function roundFront(w: number, flat: number, sn: boolean, lit: boolean) {
  const [c, g] = mk(w, CROWN)
  facade(g, 0, 0, w, CROWN, 'sand')
  R(g, 0, 0, w, 2, sn ? SNOW : '#f4efe2')
  // Windows from pillar to pillar in the straight part
  for (let u = 6; u < flat - 20; u += 50)
    for (let f = 0; f < 4; f++) {
      pane(g, u, CROWN - 20 - f * FLOOR, 40, 16, lit && hash(u, f, 3) < 0.8)
      for (const k of [13, 26])
        R(g, u + k, CROWN - 20 - f * FLOOR, 1, 16, STEEL)
      if (!f) display(g, u + 1, CROWN - 17, 38, u, u % 100 === 6)
      else R(g, u, CROWN - 4 - f * FLOOR, 40, 1, sn ? SNOW : '#b9ae95')
    }
  // All glass around the bend
  for (let u = flat; u < w; u += 15)
    for (let f = 0; f < 4; f++) {
      pane(g, u + 1, CROWN - 22 - f * FLOOR, 13, 21, lit)
      if (f && hash(u, f, 4) < 0.35) {
        // Somebody looks out.
        R(g, u + 6, CROWN - 13 - f * FLOOR, 4, 8, paintOf(u, f))
        disc(g, u + 7.5, CROWN - 15 - f * FLOOR, 1.5, 1.5, '#e4b48e')
      }
      R(g, u, CROWN - 2 - f * FLOOR, 15, 2, '#d4d1c8')
    }
  // The main entrance
  const at = flat + 62,
    half = 40
  R(g, at - half - 3, CROWN - 36, half * 2 + 6, 36, STEEL)
  for (let u = -half; u < half - 5; u += 16) {
    const door = Math.abs(u + 8) < 20
    R(g, at + u + 0.5, CROWN - 34, 15, 9, lit ? GLOW[1] : PANE[1])
    R(
      g,
      at + u + 0.5,
      CROWN - 24,
      15,
      24,
      door ? (lit ? GLOW[2] : '#dff1f4') : lit ? GLOW[0] : PANE[0],
    )
    R(g, at + u + 2.5, CROWN - 24, 2, 24, lit ? GLOW[2] : PANE[2])
    if (door) R(g, at + u + 12, CROWN - 14, 1, 6, STEEL)
  }
  R(g, at - half - 10, CROWN - 47, half * 2 + 20, 12, sn ? SNOW : '#7fd0b0')
  R(g, at - half - 10, CROWN - 45, half * 2 + 20, 10, GREEN)
  const sign = 'HAUPTEINGANG'
  letters(
    g,
    sign,
    Math.round(at - widthOf(sign, 1) / 2),
    CROWN - 43.5,
    1,
    lit ? GLOW[1] : WHITE,
  )
  R(g, at - half - 10, CROWN - 35, half * 2 + 20, 2, 'rgba(0,0,0,.4)')
  return c
}

/** The round eastern end with the main entrance. */
function rotunda(b: Building, sn: boolean, lit: boolean) {
  const w = b.w * 8,
    above = 16,
    H = above + b.h * 8,
    [c, g] = mk(w + OVER * 2, H),
    flat = w - BEND,
    front = roundFront(Math.ceil(flat + (BEND * Math.PI) / 2), flat, sn, lit),
    top = H - CROWN
  // The roof, which is round at its end as well
  slab(g, OVER, above, w, top - above + 2, sn)
  for (let u = 0; u < w; u += 0.5) {
    const d = back(Math.max(0, (u - flat) / BEND))
    if (!d) continue
    g.clearRect(OVER + u, above, 0.5, d)
    g.clearRect(OVER + u, top - d, 0.5, H)
    R(g, OVER + u, above + d, 0.5, 3, sn ? SNOW : '#dedbd2')
  }
  for (const [u, y] of [
    [30, 18],
    [86, 18],
    [150, 40],
  ]) {
    R(g, OVER + u, above + y, 36, 20, '#6f757e')
    R(g, OVER + u, above + y, 36, 13, sn ? SNOW : '#c3c7cc')
    disc(g, OVER + u + 10, above + y + 6, 4, 3.5, '#7f858e')
    disc(g, OVER + u + 26, above + y + 6, 4, 3.5, '#7f858e')
  }
  // The front goes back around the bend and is darker at its end.
  g.drawImage(
    bent(front, w, H, (x) => {
      const t = Math.max(0, (x - flat) / BEND)
      return [
        t ? flat + BEND * Math.asin(Math.min(1, t)) : x,
        back(t),
        1 - 0.38 * t * t * t,
      ]
    }),
    OVER,
    0,
    w,
    H,
  )
  // The name stands on the roof.
  const sign = 'NEUE MÜHLE',
    dot = 2.5,
    long = widthOf(sign, dot),
    x = OVER + 46,
    y = top - 21
  for (let u = 8; u < long; u += 24) R(g, x + u, y + 17, 1.5, 7, STEEL)
  letters(g, sign, x + 1, y + 1, dot, 'rgba(30,26,36,.55)')
  letters(g, sign, x, y, dot, lit ? '#ff6a50' : '#b3382c')
  disc(g, OVER + 24, y + 9, 15, 15, sn ? SNOW : '#f1e3bd')
  wheel(g, OVER + 24, y + 9, 10, '#b3382c')
  return { c: outline(c, INK), ov: OVER }
}

/** The picture of a piece of the shopping centre, and how far it reaches to the left of its place. */
export function mallHouse(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const draw = { shops: main, entrance: rotunda, deck: side, ramp }[
    b.mall!.part
  ]
  return draw(b, sn, lit)
}

/** The shadow of the round pieces on the ground, which a rectangle would not fit. */
export function roundShade(g: Ctx, b: Building) {
  if (b.mall!.part === 'ramp') {
    const wide = b.w * 4,
      deep = ARRIVES - 2
    for (let u = -wide; u < wide; u++) {
      const low = deep * Math.sqrt(1 - (u / wide) ** 2)
      g.fillRect(
        b.x * 8 + wide + u + 10,
        (b.y + b.h) * 8 - deep + low - 36,
        1,
        40,
      )
    }
    return
  }
  const flat = (b.x + b.w) * 8 - BEND,
    base = (b.y + b.h) * 8
  g.fillRect(b.x * 8, base - 4, b.w * 8 - BEND + 10, 9)
  for (let u = 0; u < BEND; u++)
    g.fillRect(flat + u + 10, base - back(u / BEND) - 40, 1, 45)
}

/** What is lit at night: from the left and above the ground. */
export function mallLights(b: Building): [number, number][] {
  const w = b.w * 8,
    { part } = b.mall!,
    out: [number, number][] = []
  if (part === 'ramp')
    return [18, 66, 96].flatMap((up): [number, number][] => [
      [w * 0.3, up],
      [w * 0.7, up],
    ])
  for (let x = 28; x < w - 10; x += 56)
    for (const up of part === 'deck' ? [40, 86] : [24, 74]) {
      const bend =
        part === 'entrance' ? back(Math.max(0, (x - w + BEND) / BEND)) : 0
      out.push([x, up + bend])
    }
  // The names of the centre shine by themselves.
  if (part === 'entrance')
    out.push(
      [24, CROWN + 12],
      [80, CROWN + 12],
      [136, CROWN + 12],
      [184, CROWN + 12],
    )
  if (part === 'shops')
    for (let x = 280; x < 520; x += 46) out.push([x, WALL - 28])
  return out
}
