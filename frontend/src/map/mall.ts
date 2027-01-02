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

const paintOf = (x: number, y: number) =>
  PAINT[Math.floor(hash(x, y, 61) * PAINT.length)]

/** A pane with its frame. */
function pane(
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

/** A car in its bay on the roof, seen from behind and above. */
function parked(g: Ctx, x: number, y: number, tone: string, sn: boolean) {
  R(g, x - 1, y + 25, 17, 3, 'rgba(20,20,30,.3)')
  R(g, x + 1, y, 13, 26, INK)
  R(g, x, y + 4, 15, 20, INK)
  R(g, x + 1.5, y + 1, 12, 24, tone)
  R(g, x + 1, y + 14, 13, 9, tone)
  R(g, x + 2.5, y + 5, 10, 3.5, '#33475a')
  R(g, x + 2.5, y + 8.5, 10, 7, sn ? SNOW : tone)
  R(g, x + 2.5, y + 8.5, 10, 1, 'rgba(255,255,255,.45)')
  R(g, x + 2.5, y + 15.5, 10, 3, '#4d6a82')
  if (sn) R(g, x + 2, y + 1, 11, 3, SNOW)
  R(g, x + 1, y + 20, 2.5, 2, '#d8342a')
  R(g, x + 11.5, y + 20, 2.5, 2, '#d8342a')
  R(g, x + 5, y + 20.5, 5, 2, WHITE)
}

/** An arrow on the ground that points to the east or the west. */
function arrow(g: Ctx, x: number, y: number, way: 1 | -1, tone: string) {
  R(g, x - 9, y - 0.5, 18, 1.5, tone)
  for (let i = 0; i < 4; i += 0.5)
    R(g, x + way * (9 - i), y - i, 1, 2 * i + 1, tone)
}

/** The concrete of a roof with the wall around it. */
function slab(g: Ctx, x: number, y: number, w: number, h: number, sn: boolean) {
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
const TROLLEYS = 88,
  SHELTERS = [6, 24]

/** Rows of bays with cars on a roof, and lanes between them. */
function bays(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  rows: number[],
  sn: boolean,
) {
  const mark = sn ? '#cfdbe8' : '#f1efe6',
    n = Math.floor(w / 22)
  for (const at of rows) {
    for (let i = 0; i <= n; i++) R(g, x + i * 22, y + at, 1, 30, mark)
    for (let i = 0; i < n; i++)
      if (hash(i, at, 83) < 0.42 && !(at === TROLLEYS && SHELTERS.includes(i)))
        parked(g, x + i * 22 + 4, y + at + 1, paintOf(i, at), sn)
  }
}

/** A storey of the car park: a parapet, and above it the dark deck with the cars behind it. */
function deck(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  seed: number,
  lit: boolean,
) {
  R(g, x, y, w, FLOOR, lit ? '#5a5548' : '#30343c')
  R(g, x, y, w, 2.5, '#8d8b84')
  for (let u = 12; u < w - 10; u += 40) {
    R(g, x + u, y + 3, 12, 1, lit ? GLOW[2] : '#c9cdd2')
    if (lit) R(g, x + u - 4, y + 4, 20, 3, 'rgba(255,230,160,.35)')
  }
  for (let u = 6, i = 0; u < w - 20; u += 20, i++)
    if (hash(i, seed, 71) < 0.55) {
      const tone = paintOf(i, seed)
      R(g, x + u + 2.5, y + 6, 11, 5, INK)
      R(g, x + u + 3.5, y + 7, 9, 4, lit ? '#8fa3ac' : '#54707f')
      R(g, x + u, y + 11, 16, 5, tone)
      R(g, x + u, y + 11, 16, 1, 'rgba(255,255,255,.35)')
    }
  // The parapet of narrow boards
  pixels(g, x, y + 14, w, FLOOR - 14, (X: number, Y: number) =>
    Y < 2
      ? '#e6dfcd'
      : X % 6 === 5
        ? '#b5a98f'
        : X % 6 === 0
          ? '#ddd3bd'
          : '#cfc4ab',
  )
  R(g, x, y + FLOOR - 1.5, w, 1.5, '#958b76')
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
function parkingSign(g: Ctx, x: number, y: number, dot: number) {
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
  bays(
    g,
    x + 40,
    above,
    w - 150,
    [14, 88, 120, 196].filter((y) => y + 34 < deep),
    sn,
  )
  for (const [y, way] of [
    [66, 1],
    [174, -1],
  ] as const)
    for (let u = 80; u < w - 120; u += 190)
      arrow(g, x + u, above + y, way, sn ? '#b9cae0' : '#f1efe6')
  // Where the trolleys stand, and the plant that airs the shops
  for (const bay of SHELTERS) {
    const u = 42 + bay * 22
    R(g, x + u, above + 84, 18, 30, STEEL)
    R(g, x + u + 1, above + 85, 16, 26, sn ? SNOW : '#a9c9d4')
    for (let y = 90; y < 110; y += 4)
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
  for (const f of [3, 2]) deck(g, x, H - (f + 1) * FLOOR, w, f, lit)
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
  for (let u = 0; u < w; u += 120)
    R(g, x + u, top, 3, WALL - 2 * FLOOR, '#a89c84')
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

/** The car park alone, above the drive that leads up along it. */
function side(b: Building, sn: boolean, lit: boolean) {
  const w = b.w * 8,
    above = 4,
    H = above + b.h * 8,
    [c, g] = mk(w + OVER * 2, H),
    top = H - WALL,
    x = OVER
  slab(g, x, above, w, top - above, sn)
  bays(g, x + 60, above, w - 70, [14], sn)
  // The ramp comes up in a bend.
  const cy = above + (top - above) / 2
  disc(g, x - 2, cy, 46, 32, sn ? SNOW : '#dedbd2')
  disc(g, x - 2, cy, 43, 29, '#77797e')
  disc(g, x - 2, cy, 18, 10, sn ? SNOW : '#dedbd2')
  disc(g, x - 2, cy, 15, 8, sn ? '#eef4fa' : '#b9b7b0')
  arrow(g, x + 64, above + 52, 1, sn ? '#b9cae0' : '#f1efe6')
  R(g, 0, 0, x, H, '#000000')
  g.clearRect(0, 0, x, H)
  R(g, x, top, w, EDGE, '#e6dfcd')
  R(g, x, top, w, 2, sn ? SNOW : '#f4efe2')
  for (const f of [3, 2, 1]) deck(g, x, H - (f + 1) * FLOOR, w, f + 4, lit)
  facade(g, x, H - FLOOR, w, FLOOR, 'rot')
  for (let u = 14; u < w - 30; u += 44) {
    R(g, x + u - 1, H - 18, 28, 11, '#8f4d3e')
    for (let k = 0; k < 26; k += 3) R(g, x + u + k, H - 17, 1.5, 9, '#3d2a28')
  }
  return { c: outline(c, INK), ov: OVER }
}

/** The way into the car park: two lanes with their barriers below a winding ramp. */
function ramp(b: Building, sn: boolean, lit: boolean) {
  const w = b.w * 8,
    wall = 3 * FLOOR + 6,
    roof = Math.max(16, b.h * 8 - wall + 18),
    H = 2 + roof + wall,
    [c, g] = mk(w + OVER * 2, H),
    top = H - wall,
    x = OVER
  // Its west is round, as the ramp winds up in there.
  const inset = (y: number) => {
    const t = Math.max(0, 1 - y / (roof + 6))
    return 30 * t * t
  }
  for (let y = 0; y < roof; y += 0.5) {
    const s = inset(y),
      lane = y > 5 && y < roof - 3
    R(g, x + s, 2 + y, w - s, 0.5, sn ? SNOW : '#dedbd2')
    if (lane) R(g, x + s + 4, 2 + y, w - s - 4, 0.5, '#77797e')
  }
  arrow(g, x + w * 0.62, 2 + roof / 2, 1, WHITE)
  facade(g, x, top, w, wall, 'rot')
  R(g, x, top, w, 2, sn ? SNOW : '#f4efe2')
  // The opening follows the ramp up.
  for (let u = 0; u < w; u += 0.5) {
    const y = top + 15 - (u / w) * 9
    R(g, x + u, y - 1, 0.5, 11, '#d4cbb5')
    R(g, x + u, y, 0.5, 8, lit ? '#8a7a55' : '#30343c')
  }
  for (let u = 0; u < w; u += 20) R(g, x + u, top + 3, 3, 24, '#a89c84')
  const sign = 'PARKHAUS'
  R(g, x + 2, top + 28, w - 4, 13, BLUE)
  R(g, x + 2, top + 28, w - 4, 1, sn ? SNOW : '#6f97d8')
  parkingSign(g, x + 6, top + 29, 1)
  const dot = widthOf(sign, 1.5) < w - 26 ? 1.5 : 1
  letters(
    g,
    sign,
    Math.round(x + 20 + (w - 24 - widthOf(sign, dot)) / 2),
    top + 29.5 + (1.5 - dot) * 3.5,
    dot,
    lit ? GLOW[1] : WHITE,
  )
  // The gate, over which a bar shows how high a car may be
  const left = x + 8,
    wide = w - 16,
    high = 33
  R(g, left - 2, H - high - 2, wide + 4, high + 2, '#d4d1c8')
  pixels(g, left, H - high, wide, high, (X: number, Y: number) => {
    const t = Y / (high * 2)
    return hash(X, Y, 5) < 0.04
      ? '#4b4e55'
      : t < 0.5
        ? lit
          ? '#5d5644'
          : '#25282e'
        : lit
          ? '#7a725c'
          : '#3b3e45'
  })
  for (const u of [0.25, 0.75])
    R(g, left + wide * u - 6, H - high + 5, 12, 1.5, GLOW[2])
  for (let u = 0; u < wide; u += 6)
    R(g, left + u, H - high + 1, 6, 3, (u / 6) % 2 ? '#e8c33a' : INK)
  // In on the right, out on the left
  const mid = left + wide / 2
  R(g, mid - 3, H - 14, 6, 14, '#d4d1c8')
  R(g, mid - 2, H - 20, 4, 7, '#e8c33a')
  R(g, mid - 1, H - 18, 2, 2, INK)
  for (let u = 0; u < wide / 2 - 6; u += 5)
    for (const way of [-1, 1])
      R(
        g,
        way < 0 ? mid - 8 - u : mid + 3 + u,
        H - 13,
        5,
        2,
        (u / 5) % 2 ? '#d8342a' : WHITE,
      )
  R(g, mid + 8, H - high + 9, 20, 7, INK)
  letters(g, 'FREI', mid + 9.5, H - high + 11, 0.5, '#7be07b')
  disc(g, mid - 18, H - high + 12, 4, 4, '#d8342a')
  R(g, mid - 20.5, H - high + 11.5, 6, 1.5, WHITE)
  return { c: outline(c, INK), ov: OVER }
}

/** So far a bend of the round end goes back, for a place from 0, where it begins, to 1. */
const BEND = 130
const back = (t: number) =>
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
    from = front
      .getContext('2d')!
      .getImageData(0, 0, front.width, front.height),
    [bent, q] = raw(w * 2, H * 2),
    to = q.createImageData(w * 2, H * 2),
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
  // Each column of the front, moved up where it bends away and darker at the end
  for (let X = 0; X < w * 2; X++) {
    const t = Math.max(0, (X / 2 + 0.25 - flat) / BEND),
      u = t ? flat + BEND * Math.asin(Math.min(1, t)) : X / 2,
      up = Math.round(back(t) * 2),
      shade = 1 - 0.38 * t * t * t
    for (let y = 0; y < front.height; y++) {
      const i =
          (y * front.width + Math.min(front.width - 1, Math.round(u * 2))) * 4,
        o = ((y + (H - CROWN) * 2 - up) * to.width + X) * 4
      for (let k = 0; k < 3; k++) to.data[o + k] = from.data[i + k] * shade
      to.data[o + 3] = from.data[i + 3]
    }
  }
  q.putImageData(to, 0, 0)
  g.drawImage(bent, OVER, 0, w, H)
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

/** The shadow of the round end on the ground, which a rectangle would not fit. */
export function roundShade(g: Ctx, b: Building) {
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
  if (part === 'ramp') return [[w / 2, 20]]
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
