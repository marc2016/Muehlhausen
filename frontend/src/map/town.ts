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
  type SeasonName,
} from './art'
import { gymHouse, gymLights } from './gym'
import { letters, widthOf } from './halls'
import { fountain } from './fountain'
import { facade } from './houses'
import type { Building } from './map'
import { edged } from './works'

// What the town of Unna is known by: its churches, the fountains of the old town and the large
// public buildings. Place, outline and roofs follow the map data and the aerial image; nobody had
// pictures of the fronts, so those are invented. Each building says in world.json what it shows.

/** How a large building of the town looks. */
export interface TownLook {
  kind: 'church' | 'tower' | 'hall' | 'rescue' | 'gym'
  /** What stands above the entrance. */
  sign?: string
  storeys?: number
  /** The walls of a church: green sandstone or brick. */
  stone?: 'sandstone' | 'brick'
  /** The colour of the sign and the porch. */
  accent?: string
  /** A chimney of a former factory. */
  chimney?: number
  /** A red cross in front of the roof. */
  cross?: number
  /** Round windows and a stepped gable as in old breweries. */
  old?: number
}

const INK = '#2e2a26',
  SNOW = '#f4f8fc',
  WHITE = '#f8f7f2'
const STONES = {
  sandstone: ['#6f7664', '#8b917c', '#9aa08a', '#adb29c'],
  brick: ['#6b3a30', '#8f4d3e', '#a05a48', '#b36c58'],
}
type Stones = string[]
const LEAD = ['#6d7a80', '#84929a', '#9aa8b0', '#5a666c'],
  LEAD_SNOW = ['#d3dfed', '#e4edf7', '#f4f8fc', '#b9cae0'],
  BROWN = ['#6d4a3c', '#84594a', '#966a58', '#4f352b']

/** Large blocks with joints. */
function ashlar(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  tones: Stones,
) {
  pixels(g, x, y, w, h, (X: number, Y: number) => {
    const r = (Y / 7) | 0,
      u = X + (r & 1) * 7
    if (Y % 7 === 6 || u % 14 === 13) return tones[0]
    const k = hash((u / 14) | 0, r, 9)
    return k < 0.3 ? tones[1] : k < 0.85 ? tones[2] : tones[3]
  })
}

/** A pointed window with tracery. */
function gothic(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  lit: boolean,
) {
  const shape = (d: number, tone: string) => {
    for (let i = -d; i < w + d; i += 0.5) {
      const t = Math.abs(i + 0.25 - w / 2) / (w / 2 + d),
        top = y - d + w * 0.8 * t * t
      R(g, x + i, top, 0.5, y + h + d - top, tone)
    }
  }
  shape(2, '#c9c6b0')
  shape(1, '#4a4c46')
  shape(0, lit ? '#c98f3a' : '#39506e')
  const panes = lit
    ? ['#ffd98a', '#f0a860', '#fff0bd']
    : ['#587aa0', '#8a4f5c', '#c2a25a']
  for (let j = 0; j < h; j += 5)
    for (let i = 0; i < w; i += 4)
      if (j > w * 0.5 && hash(i, j, x) < 0.35)
        R(
          g,
          x + i,
          y + j,
          Math.min(3, w - i),
          Math.min(4, h - j),
          panes[(hash(j, i, 5) * 3) | 0],
        )
  R(g, x + w / 2 - 0.5, y, 1.5, h, '#c9c6b0')
  if (w > 12)
    for (const part of [0.25, 0.75])
      R(g, x + w * part - 0.5, y + w * 0.35, 1, h - w * 0.35, '#b5b29c')
}

/** The sizes of a church in its picture: the tower in the west, the nave and its roof. */
const churchOf = (b: Building) => {
  const w = b.w * 8,
    tower = Math.round(Math.min(104, w * 0.24)),
    wall = Math.round(Math.min(104, w * 0.22)),
    roof = Math.round(b.h * 4.5),
    high = wall + roof + 44
  return { w, tower, wall, roof, high, top: 54 }
}

/** A hall church with a broad tower in the west and a choir in the east. */
function church(b: Building, sn: boolean, lit: boolean) {
  const { w, tower, wall, roof, high, top } = churchOf(b),
    over = 4,
    H = top + high + 2,
    [c, g] = mk(w + over * 2, H),
    stone = STONES[b.town?.stone ?? 'sandstone'],
    lead = sn ? LEAD_SNOW : LEAD,
    B = H - 1,
    nx = over + tower - 8,
    nw = w - tower + 8,
    wy = B - wall,
    choir = Math.round(roof * 0.8)
  // The roof of the nave; above the choir it slopes to the east.
  for (let y = 0; y < roof + 3; y += 0.5) {
    const t = Math.min(1, y / roof),
      end = nw - choir + choir * t
    for (let x = 0; x < end; x += 0.5) {
      const slope = nw - choir * 1.35 + choir * 1.35 * t,
        k = hash((x * 2) >> 3, (y * 2) >> 3, 4)
      let tone = k < 0.2 ? lead[2] : lead[1]
      if (x > slope) tone = k < 0.5 ? lead[0] : lead[3]
      if (Math.abs(x - slope) < 0.6 || x % 9 < 0.5) tone = lead[0]
      if (y < 1) tone = lead[2]
      R(g, nx + x, wy - roof + y, 0.5, 0.5, tone)
    }
  }
  ashlar(g, nx, wy, nw, wall, stone)
  R(g, nx, wy, nw, 4, 'rgba(30,30,20,.45)')
  R(g, nx, B - 8, nw, 8, stone[0])
  const bays = Math.max(3, Math.round(nw / 60)),
    step = (nw - 12) / bays
  for (let i = 0; i < bays; i++) {
    const x = nx + 14 + i * step
    gothic(g, Math.round(x + step * 0.3), wy + 20, 22, wall - 42, lit)
    ashlar(g, Math.round(x - 6), wy + 10, 12, wall - 10, stone)
    R(g, Math.round(x - 7), wy + 8, 14, 4, lead[1])
    R(g, Math.round(x + 5), wy + 12, 1.5, wall - 12, 'rgba(30,30,20,.3)')
  }
  // The tower
  const mid = over + tower / 2
  ashlar(g, over, B - high, tower, high, stone)
  for (const up of [high, high * 0.7, high * 0.42])
    R(g, over - 2, Math.round(B - up), tower + 4, 4, '#c0c2ab')
  for (const x of [over, over + tower - 10])
    ashlar(g, x, Math.round(B - high * 0.72), 10, high * 0.72, stone)
  for (const s of [-1, 1])
    gothic(
      g,
      Math.round(mid + s * tower * 0.2 - 8),
      Math.round(B - high * 0.93),
      16,
      Math.round(high * 0.17),
      false,
    )
  gothic(
    g,
    mid - 10,
    Math.round(B - high * 0.64),
    20,
    Math.round(high * 0.15),
    lit,
  )
  // The clock
  const at = Math.round(B - high * 0.36) - 1
  disc(g, mid, at, 9, 9, '#c0c2ab')
  disc(g, mid, at, 8, 8, lit ? '#fff0bd' : WHITE)
  for (let n = 0; n < 12; n++)
    R(
      g,
      mid - 0.25 + Math.sin((n * Math.PI) / 6) * 6.5,
      at - 0.25 + Math.cos((n * Math.PI) / 6) * 6.5,
      1,
      1,
      INK,
    )
  line(g, mid, at, mid, at - 5.5, 1, INK)
  line(g, mid, at, mid + 3.5, at + 1.5, 1, INK)
  gothic(g, mid - 12, B - 42, 24, 41, lit)
  R(g, mid - 10, B - 28, 20, 28, '#5a3420')
  for (let x = -9; x < 10; x += 3) R(g, mid + x, B - 28, 0.5, 28, '#3e2416')
  R(g, mid - 0.5, B - 28, 1, 28, '#2e1a10')
  R(g, mid + 2, B - 14, 1, 2, '#d8b84a')
  // Its roof, and the cock at the top
  for (let j = 0; j < 40; j += 0.5) {
    const inset = (j / 40) * (tower / 2 - 8)
    pixels(
      g,
      over - 2 + inset,
      B - high - j,
      tower + 4 - 2 * inset,
      0.5,
      (X: number) => {
        const k = hash(X >> 2, j >> 1, 3),
          right = X / 2 > (tower + 4 - 2 * inset) / 2
        const tones = sn ? LEAD_SNOW : BROWN
        return (j * 2) % 7 === 0
          ? tones[3]
          : k < 0.25
            ? tones[0]
            : right
              ? tones[1]
              : tones[2]
      },
    )
  }
  R(g, mid - 0.5, B - high - 53, 1.5, 15, '#3d3a36')
  R(g, mid - 4, B - high - 48, 8.5, 1.5, '#d8b84a')
  R(g, mid - 0.5, B - high - 52, 1.5, 11, '#d8b84a')
  R(g, over + tower, wy - 40, 7, wall + 40, 'rgba(30,30,30,.22)')
  return { c: outline(c, INK), ov: over }
}

/** The round tower that is left of the town wall. */
function wallTower(b: Building, sn: boolean, lit: boolean) {
  const w = b.w * 8,
    over = 4,
    H = 150,
    [c, g] = mk(w + over * 2, H),
    mid = over + w / 2,
    stone = STONES.sandstone,
    tiles = sn ? LEAD_SNOW : ['#8f3626', '#ab4630', '#c25a3c', '#6b2519']
  ashlar(g, over, H - 92, w, 91, stone)
  for (let x = 0; x < w; x += 0.5) {
    const t = Math.abs((x + 0.25) / w - 0.42) * 1.7
    R(
      g,
      over + x,
      H - 92,
      0.5,
      91,
      `rgba(20,20,30,${(t * t * 0.6).toFixed(2)})`,
    )
  }
  R(g, over - 1, H - 94, w + 2, 4, '#c0c2ab')
  for (const [x, up] of [
    [-12, 66],
    [14, 66],
    [0, 40],
  ]) {
    R(g, mid + x - 2.5, H - up - 1, 6, 14, '#c0c2ab')
    R(g, mid + x - 1.5, H - up, 4, 12, lit ? '#ffd98a' : '#33383c')
  }
  R(g, mid - 7, H - 25, 14, 24, '#c0c2ab')
  R(g, mid - 5.5, H - 23, 11, 22, '#5a3420')
  for (let j = 0; j < 52; j += 0.5) {
    const half = (w / 2 + 4) * (1 - j / 52)
    for (let x = -half; x < half; x += 0.5) {
      const k = hash((x + 99) | 0, j >> 1, 12)
      R(
        g,
        mid + x,
        H - 93 - j,
        0.5,
        0.5,
        x > half * 0.45 || j % 4 === 0
          ? tiles[x > half * 0.45 ? 3 : 0]
          : k < 0.3
            ? tiles[2]
            : tiles[1],
      )
    }
  }
  return { c: outline(c, INK), ov: over }
}

/** So high is the front of a large building, in units. */
const STOREY = 22
const frontOf = (b: Building) => (b.town?.storeys ?? 3) * STOREY + 14

const PANE = ['#6ea3b8', '#a5d3df', '#c9e8ee'],
  GLOW = ['#ffd98a', '#fff0bd', '#fff6da']

/** A public building: storeys with rows of windows, a porch of glass and its name above. */
function hall(b: Building, sn: boolean, lit: boolean) {
  const { storeys = 3, sign = '', accent = '#33405f', old } = b.town!,
    over = 4,
    w = b.w * 8,
    wall = frontOf(b),
    deep = Math.max(20, b.h * 8 - wall * 0.55),
    chimney = b.town!.chimney ? 62 : 0,
    above = Math.max(chimney, 12),
    H = Math.ceil(above + deep + wall),
    [c, g] = mk(w + over * 2, H),
    top = H - wall,
    brick = ['rot', 'dunkel', 'sand', 'klinker'].includes(b.wall),
    mid = over + w / 2
  // The flat roof with its edge, gravel and what stands on it
  pixels(g, over, top - deep, w, deep, (X: number, Y: number) => {
    const k = hash(X, Y, 21)
    return sn
      ? k < 0.1
        ? '#dbe6f2'
        : '#eef4fa'
      : k < 0.12
        ? '#85888c'
        : k > 0.9
          ? '#a5a8ab'
          : '#95989c'
  })
  R(g, over - 1, top - deep - 1, w + 2, 3, sn ? SNOW : '#d4d1c8')
  R(g, over - 1, top - deep, 3, deep, sn ? SNOW : '#d4d1c8')
  R(g, over + w - 2, top - deep, 3, deep, '#a29f96')
  for (let x = 30; x < w - 40; x += 68) {
    const y = top - deep + 7 + hash(x, 3, 5) * Math.max(0, deep - 24)
    if (deep < 26) break
    R(g, over + x, y, 16, 8, sn ? SNOW : '#c3c7cc')
    R(g, over + x, y + 7, 16, 4, '#7f858e')
    R(g, over + x + 20, y + 3, 10, 7, sn ? '#dce8f4' : '#9fc6d6')
  }
  if (chimney) {
    const x = over + w * 0.82
    pixels(g, x, top - deep * 0.5 - 60, 13, 62, (X: number, Y: number) =>
      Y % 3 === 2
        ? '#6b3a30'
        : hash(X >> 2, Y / 3, 3) < 0.4
          ? '#8f4d3e'
          : '#a05a48',
    )
    R(g, x - 1, top - deep * 0.5 - 62, 15, 4, '#6b3a30')
  }
  facade(g, over, top, w, wall, b.wall)
  R(g, over - 1, top - 1, w + 2, 4, sn ? SNOW : '#d4d1c8')
  R(g, over - 1, top + 3, w + 2, 1.5, 'rgba(30,25,45,.35)')
  R(g, over, H - 5, w, 5, brick ? '#6f6a66' : '#8d8b88')
  // Windows, a little wider at the newer ones
  const wide = old ? 11 : 15,
    gap = old ? 24 : 21,
    n = Math.max(2, Math.floor((w - 12) / gap)),
    step = (w - 8) / n,
    porch = Math.min(30, w / 4)
  for (let f = 0; f < storeys; f++)
    for (let i = 0; i < n; i++) {
      const x = Math.round(over + 4 + (i + 0.5) * step - wide / 2),
        y = H - 10 - f * STOREY - 13
      if (f === 0 && Math.abs(x + wide / 2 - mid) < porch + wide / 2) continue
      const on = lit && hash(i, f, w) < 0.5,
        tones = on ? GLOW : PANE
      if (old) {
        disc(g, x + wide / 2, y + 1, wide / 2 + 1, 4, WHITE)
        disc(g, x + wide / 2, y + 1, wide / 2, 3, tones[1])
      }
      R(g, x - 1, y - 1, wide + 2, 15, WHITE)
      R(g, x, y, wide, 13, tones[0])
      R(g, x, y, wide, 5, tones[1])
      R(g, x + 2, y, 2, 13, tones[2])
      R(g, x + wide / 2 - 0.5, y, 1, 13, WHITE)
      R(g, x - 2, y + 14, wide + 4, 1.5, sn ? SNOW : '#b9b4a8')
    }
  // Lines between the storeys
  for (let f = 1; f < storeys; f++)
    R(g, over, H - 7 - f * STOREY, w, 1, 'rgba(40,25,25,.2)')
  // The porch
  R(g, mid - porch, H - 27, porch * 2, 27, '#3d4350')
  for (let x = -porch + 1.5; x < porch - 6; x += 8.5) {
    R(g, mid + x, H - 24, 7, 23, lit ? GLOW[0] : PANE[0])
    R(g, mid + x, H - 24, 7, 8, lit ? GLOW[1] : PANE[1])
    R(g, mid + x + 1, H - 24, 1, 23, lit ? GLOW[2] : PANE[2])
  }
  R(g, mid - 0.5, H - 24, 1, 23, '#3d4350')
  R(g, mid - porch - 4, H - 31, porch * 2 + 8, 5, sn ? SNOW : accent)
  R(g, mid - porch - 4, H - 27, porch * 2 + 8, 1, 'rgba(0,0,0,.4)')
  if (sign) {
    const dot = widthOf(sign, 1.5) < w - 24 ? 1.5 : 1,
      long = widthOf(sign, dot),
      y = H - 33 - 7 * dot - 4
    R(g, mid - long / 2 - 5, y - 3, long + 10, 7 * dot + 6, INK)
    R(g, mid - long / 2 - 4, y - 2, long + 8, 7 * dot + 4, accent)
    letters(g, sign, Math.round(mid - long / 2), y, dot, lit ? GLOW[1] : WHITE)
  }
  if (b.town!.cross) {
    const x = over + w - 30,
      y = top + 8
    R(g, x, y, 20, 20, WHITE)
    R(g, x + 7.5, y + 2, 5, 16, '#c8322a')
    R(g, x + 2, y + 7.5, 16, 5, '#c8322a')
  }
  return { c: outline(c, INK), ov: over }
}

/** The ambulance station: a low hall with a gate for each ambulance, and a storey for the crew. */
function rescue(b: Building, sn: boolean, lit: boolean) {
  const over = 4,
    w = b.w * 8,
    wall = 50,
    deep = Math.max(24, b.h * 8 - 26),
    H = 8 + deep + wall,
    [c, g] = mk(w + over * 2, H),
    top = H - wall,
    office = Math.round(w * 0.3)
  pixels(g, over, top - deep, w, deep, (X: number, Y: number) =>
    sn
      ? '#eef4fa'
      : // Plants grow on the roof.
        hash(X >> 1, Y >> 1, 8) < 0.3
        ? '#7f9a5c'
        : hash(X, Y, 4) < 0.2
          ? '#a3a86a'
          : '#8fa468',
  )
  for (const [x, y, ww, h] of [
    [-1, -deep - 1, w + 2, 3],
    [-1, -deep, 3, deep],
    [w - 2, -deep, 3, deep],
  ])
    R(g, over + x, top + y, ww, h, sn ? SNOW : '#d4d1c8')
  facade(g, over, top, w, wall, 'weiss')
  R(g, over, top, w, 7, '#c8322a')
  R(g, over, top + 7, w, 1, '#8f2019')
  R(g, over, H - 3, w, 3, '#8a8680')
  for (const f of [0, 1])
    for (let x = 8; x < office - 16; x += 20) {
      if (!f && x < 20) continue
      R(g, over + x - 1, H - 20 - f * 19, 16, 13, INK)
      R(g, over + x, H - 19 - f * 19, 14, 11, lit ? GLOW[0] : PANE[0])
      R(g, over + x, H - 19 - f * 19, 14, 4, lit ? GLOW[1] : PANE[1])
    }
  R(g, over + 6, H - 24, 12, 24, '#3d4350')
  R(g, over + 7.5, H - 22, 9, 21, lit ? GLOW[0] : PANE[0])
  const room = w - office,
    gates = Math.max(2, Math.floor(room / 40)),
    step = room / gates
  for (let i = 0; i < gates; i++) {
    const x = Math.round(over + office + i * step + (step - 32) / 2)
    R(g, x - 1.5, H - 36, 35, 36, '#3d4350')
    for (let y = 0; y < 34; y += 6.8) {
      R(g, x, H - 34 + y, 32, 6.3, '#c8322a')
      R(g, x, H - 34 + y, 32, 0.5, '#ee6a58')
    }
    for (let p = 0; p < 4; p++)
      R(g, x + 2 + p * 7.5, H - 26.5, 6, 5, lit ? GLOW[0] : PANE[1])
    letters(g, String(i + 1), x + 14, H - 47.5, 0.5, INK)
  }
  const sign = b.town?.sign ?? 'RETTUNGSWACHE'
  letters(
    g,
    sign,
    Math.round(over + office + room / 2 - widthOf(sign, 0.5) / 2),
    top + 1.5,
    0.5,
    WHITE,
  )
  return { c: outline(c, INK), ov: over }
}

/** The picture of a well-known building, and how far it reaches to the left of its place. */
export function townHouse(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const draw = { church, tower: wallTower, hall, rescue, gym: gymHouse }[
    b.town!.kind
  ]
  return draw(b, sn, lit)
}

/** What is lit at night: from the left and above the ground. */
export function townLights(b: Building): [number, number][] {
  const w = b.w * 8,
    out: [number, number][] = []
  if (b.town?.kind === 'tower') return [[w / 2, 20]]
  if (b.town?.kind === 'gym') return gymLights(b)
  for (let x = 24; x < w - 10; x += 48) out.push([x, 22])
  return out
}

/** A basin of stone, drawn from above at a slant, with its water. */
function basin(
  g: Ctx,
  cx: number,
  cy: number,
  a: number,
  high: number,
  sn: boolean,
) {
  const b = a * 0.45
  disc(g, cx, cy + high, a, b, '#7c776e')
  for (let y = 0; y < high; y += 0.5) disc(g, cx, cy + y, a, b, '#948e84')
  disc(g, cx, cy, a, b, '#c8c3b8')
  disc(g, cx, cy, a - 2.5, b - 1.5, '#7c776e')
  disc(g, cx, cy + 0.5, a - 3.5, b - 2, sn ? '#d6e6f2' : '#5fa8cf')
  if (!sn) {
    disc(g, cx - a * 0.15, cy, a * 0.4, b * 0.25, '#9fd4ec')
    R(g, cx - a * 0.5, cy + b * 0.3, a * 0.4, 0.5, '#d5eef8')
  }
}

const BRONZE = ['#54462f', '#7a6746', '#9c865e', '#b9a67c']

/** The fountain with the donkey that stands for the town. */
const donkey = (sn: boolean) =>
  edged(70, 66, (g) => {
    basin(g, 35, 46, 33, 5, sn)
    R(g, 24, 32, 22, 14, '#a7a299')
    R(g, 24, 32, 22, 2, '#d6d1c6')
    R(g, 43, 34, 3, 12, '#7c776e')
    // The donkey looks to the east.
    const [dark, base, light, shine] = BRONZE
    for (const [x, tone] of [
      [25, dark],
      [29, base],
      [38, dark],
      [41.5, base],
    ] as const) {
      R(g, x, 22, 2.5, 11, tone)
      R(g, x - 0.5, 31.5, 3.5, 1.5, dark)
    }
    disc(g, 34.5, 19, 10.5, 5.5, base)
    disc(g, 34.5, 17, 9, 3, light)
    R(g, 29, 14.5, 9, 0.5, shine)
    line(g, 42, 18, 48, 8, 5, base)
    line(g, 42.5, 15, 47, 7, 2, light)
    line(g, 40, 14, 45, 5, 1.5, dark)
    disc(g, 50, 8, 4.5, 3, base)
    disc(g, 53.5, 10, 2.5, 2, light)
    R(g, 50.5, 7, 1, 1, INK)
    R(g, 54, 10, 1, 0.5, INK)
    for (const [x, tone] of [
      [45.5, dark],
      [48.5, base],
    ] as const) {
      R(g, x, 0.5, 2, 6, tone)
      R(g, x + 0.5, 1.5, 0.5, 4, light)
    }
    line(g, 24.5, 17, 22.5, 26, 1, dark)
    disc(g, 22.5, 27, 1, 2, dark)
    if (sn) {
      R(g, 28, 13.5, 12, 1.5, SNOW)
      R(g, 24, 31.5, 22, 1.5, SNOW)
    }
  })

/** A round fountain with a jet, as on the smaller squares. */
const jet = (sn: boolean) =>
  edged(54, 46, (g) => {
    basin(g, 27, 30, 25, 4, sn)
    R(g, 25, 14, 4, 16, '#a7a299')
    disc(g, 27, 14, 8, 2.5, '#c8c3b8')
    disc(g, 27, 13.5, 6, 1.5, sn ? SNOW : '#7cc0e0')
    if (!sn) {
      R(g, 26.5, 2, 1, 11, '#d5eef8')
      for (const s of [-1, 1])
        for (let t = 0; t < 1; t += 0.04)
          R(
            g,
            27 + s * (2 + t * 7),
            4 + t * t * 24 - t * 4,
            0.5,
            1,
            hash(t * 50, s, 3) < 0.5 ? '#d5eef8' : '#9fd4ec',
          )
    }
  })

/** A parasol with tables of a café. */
const parasol = (tone: string, light: string) => (sn: boolean) =>
  edged(40, 42, (g) => {
    for (const x of [5, 29]) {
      R(g, x, 32, 7, 2, '#8a5a34')
      R(g, x + 1, 34, 1, 6, '#5d3b22')
      R(g, x + 5, 34, 1, 6, '#5d3b22')
      R(g, x < 20 ? x - 1 : x + 6, 27, 1.5, 7, '#8a5a34')
    }
    disc(g, 20, 31, 9, 3, '#e9e4d6')
    disc(g, 20, 30.5, 8, 2.5, WHITE)
    R(g, 16, 28.5, 2, 2, '#c8322a')
    R(g, 22, 28, 2, 2.5, '#d8a53a')
    R(g, 19.5, 8, 1.5, 32, '#6b4e39')
    for (let y = 0; y < 15; y += 0.5) {
      const half = 2 + (y / 15) * 17
      for (let x = -half; x < half; x += 0.5) {
        const part = Math.floor(((x / half + 1) / 2) * 6)
        R(
          g,
          20 + x,
          3 + y,
          0.5,
          0.5,
          sn && y < 9 ? SNOW : part % 2 ? light : tone,
        )
      }
    }
    R(g, 1, 18, 38, 1.5, 'rgba(0,0,0,.25)')
    R(g, 19.5, 0.5, 1.5, 3, '#6b4e39')
  })

/** A stall of the weekly market, with somebody behind it. */
const stall = (tone: string, goods: string[], seller: Look) => (sn: boolean) =>
  edged(52, 52, (g) => {
    for (const x of [3, 47]) R(g, x, 14, 2, 37, '#8a6a46')
    put(g, person(seller, 0, 0), 17, 15)
    R(g, 3, 35, 46, 15, '#8a5a34')
    for (let x = 4; x < 48; x += 5) R(g, x, 36, 0.5, 14, '#5d3b22')
    for (let i = 0; i < 5; i++) {
      R(g, 4 + i * 9, 30, 8, 6, '#b98a54')
      for (let k = 0; k < 9; k++)
        disc(
          g,
          5.5 + i * 9 + (k % 3) * 2.5,
          30 + ((k / 3) | 0) * 1.5,
          1.5,
          1.5,
          k % 4 === 3 ? '#ffffff55' : goods[i % goods.length],
        )
    }
    for (let x = 0; x < 52; x += 0.5)
      R(
        g,
        x,
        3,
        0.5,
        14 + (Math.floor(x / 6.5) % 2 ? 1.5 : 0),
        sn ? SNOW : Math.floor(x / 6.5) % 2 ? WHITE : tone,
      )
    R(g, 0, 3, 52, 1, '#ffffff88')
    R(g, 0, 15, 52, 1, 'rgba(0,0,0,.2)')
  })
/** Who sells there; both are invented. */
const GREENGROCER: Look = {
    skin: '#e8b08a',
    hair: '#8a8580',
    hl: '#b0aaa4',
    shirt: '#3f6b4b',
    pants: '#4a4d55',
    shoe: '#2a2420',
    apron: true,
    beard: true,
  },
  FLOWER_SELLER: Look = {
    skin: '#c68a62',
    hair: '#2f2220',
    hl: '#4a3830',
    shirt: '#c9609f',
    pants: '#3f6b4b',
    shoe: '#2a2420',
    long: true,
  }

const thing = (
  solid: [number, number],
  reach: [number, number],
  draw: (sn: boolean) => ReturnType<typeof edged>,
) => ({
  solid,
  reach,
  draw: (season: SeasonName) => draw(season === 'winter'),
})

export const TOWN_THINGS = {
  donkey_fountain: thing([4, 3.2], [38, 70], donkey),
  /** The one in front of the town hall. */
  plaza_fountain: {
    solid: [4.7, 4] as [number, number],
    reach: [44, 82] as [number, number],
    draw: (season: SeasonName) => fountain(season, 0),
  },
  town_fountain: thing([3, 2.4], [30, 50], jet),
  parasol_red: thing([1.8, 1], [22, 46], parasol('#c8432f', WHITE)),
  parasol_green: thing([1.8, 1], [22, 46], parasol('#3f7a4a', '#f1e3bd')),
  stall_fruit: thing(
    [3, 1.6],
    [28, 56],
    stall('#3f8a4a', ['#d8342a', '#f2a63c', '#8fbf3f', '#f2d22e'], GREENGROCER),
  ),
  stall_flowers: thing(
    [3, 1.6],
    [28, 56],
    stall(
      '#c8432f',
      ['#e46aa0', '#f6d55c', '#ffffff', '#9a6ad0'],
      FLOWER_SELLER,
    ),
  ),
}
