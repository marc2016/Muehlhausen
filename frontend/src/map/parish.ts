import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mix,
  mk,
  outline,
  R,
  ROOF,
  rpix,
} from './art'
import { letters, widthOf } from './halls'
import { doorsOf, facade, TILES } from './houses'
import type { Building } from './map'
import { edged } from './works'

/**
 * The parish hall, the Philipp-Nicolai-Haus. The long dark roof with its slate gables to both
 * sides, the hipped end and the porch of glass are those of the aerial image; the front is
 * invented. Philipp Nicolai wrote the hymn of the morning star, so that is in its window.
 */

const INK = '#2f2a2c',
  SNOW = '#f4f8fc',
  WHITE = '#fbfaf5',
  BRICK = '#a95a43',
  GOLD = '#f2c13e'

/** The walls at the eaves, where the hip begins, and how steep the roof is. */
const EAVES = 46,
  HIP = 84,
  STEEP = 0.86,
  /** So far back one sees the roof. */
  DEEP = 142,
  PORCH = { half: 39, high: 27, roof: 9 }

/** An arched window with a frame of brick. */
function arch(
  g: Ctx,
  mid: number,
  foot: number,
  w: number,
  h: number,
  lit: boolean,
  sn: boolean,
) {
  const r = w / 2
  disc(g, mid - 0.25, foot - h + r, r + 2, r + 2, BRICK)
  R(g, mid - r - 2, foot - h + r, w + 4, h - r, BRICK)
  disc(g, mid - 0.25, foot - h + r, r + 0.5, r + 0.5, WHITE)
  R(g, mid - r - 0.5, foot - h + r, w + 1, h - r, WHITE)
  const main = lit ? '#ffd98a' : '#5c93ab',
    light = lit ? '#fff0bd' : '#a5d3df'
  disc(g, mid - 0.25, foot - h + r, r - 0.5, r - 0.5, light)
  R(g, mid - r + 0.5, foot - h + r, w - 1, h - r - 0.5, main)
  R(g, mid - r + 0.5, foot - h + r, w - 1, (h - r) * 0.3, light)
  R(g, mid - 0.25, foot - h, 0.5, h, WHITE)
  for (let y = foot - h + r; y < foot - 2; y += 6)
    R(g, mid - r, y, w, 0.5, WHITE)
  R(g, mid - r - 3, foot, w + 6, 1.5, sn ? SNOW : '#c9c4b8')
}

/** The round window with the morning star */
function star(g: Ctx, x: number, y: number, lit: boolean) {
  disc(g, x, y, 14.5, 14.5, BRICK)
  disc(g, x, y, 12.5, 12.5, WHITE)
  for (let u = -11.5; u <= 11.5; u += 0.5)
    for (let v = -11.5; v <= 11.5; v += 0.5) {
      const r = Math.hypot(u, v)
      if (r > 11.5) continue
      const a = Math.atan2(v, u),
        // Eight rays, every second one longer
        beam = (a / (Math.PI / 4) + 16) % 1,
        near = Math.min(beam, 1 - beam) * 2,
        ray = Math.round(a / (Math.PI / 4) + 16) % 2 ? 7.5 : 11,
        glass = Math.floor(r / 4) + Math.floor(a / (Math.PI / 8) + 16)
      const tone =
        r < ray * (1 - near * 0.78)
          ? near < 0.22 || r < 2.5
            ? '#fff3b8'
            : GOLD
          : ['#2c4fa0', '#3f6cc4', '#5b3f9c', '#2f7fb8'][glass % 4]
      R(g, x + u, y + v, 0.5, 0.5, lit ? mix(tone, '#ffe9a8', 0.3) : tone)
    }
}

export function parishHouse(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const over = 4,
    w = b.w * 8,
    W = w + over * 2,
    mid = W / 2,
    full = (x: number) =>
      EAVES + STEEP * Math.max(0, w / 2 - Math.abs(x - mid)),
    wall = (x: number) => Math.min(HIP, full(x)),
    H = Math.ceil(DEEP + full(mid)),
    [c, g] = mk(W, H)
  facade(g, over, H - HIP, w, HIP, 'weiss')
  // Brick at the corners and the foot
  for (const x of [over, over + w - 5]) facade(g, x, H - EAVES, 5, EAVES, 'rot')
  facade(g, over, H - 8, w, 8, 'rot')
  R(g, over, H - 8.5, w, 1, sn ? SNOW : '#d8d2c4')
  for (const s of [-1, 1]) {
    arch(g, mid + s * 50, H - 11, 11, 27, lit, sn)
    arch(g, mid + s * 25, H - 45, 8, 15, lit, sn)
  }
  star(g, mid - 0.5, H - 65, lit)

  // The roof, and the hip that ends it above the window
  const tiles = TILES.anthrazit,
    snow = ROOF.snow,
    slate = ROOF.schiefer
  for (let x = 0; x < W; x += 0.5) {
    const edge = H - wall(x),
      ridge = H - full(x),
      side = Math.min(x, W - x),
      left = x < mid
    g.clearRect(x, 0, 0.5, edge)
    for (let y = ridge; y < edge; y += 0.5)
      // The hip looks towards the viewer, so it is brighter.
      R(
        g,
        x,
        y,
        0.5,
        0.5,
        mix(rpix(x, y - ridge, sn ? snow : tiles), '#ffffff', sn ? 0 : 0.1),
      )
    for (let d = 0; d < DEEP; d += 0.5) {
      // From the ridge line down to the eaves in rows; `d` leads to the back.
      const y = ridge - DEEP + d,
        // A gable on both sides, close to the back
        back = Math.abs(d - 46),
        gable = side < 44 && back < 30 * (1 - side / 44)
      let tone = rpix(
        d,
        Math.abs(x - mid) * 1.3,
        sn ? snow : gable ? slate : tiles,
      )
      if (!left) tone = mix(tone, sn ? '#8fa6c8' : '#101020', sn ? 0.2 : 0.24)
      if (gable && d > 46) tone = mix(tone, '#ffffff', 0.12)
      if (gable && back < 0.6) tone = sn ? '#ffffff' : slate[2]
      if (side < 44 && Math.abs(back - 30 * (1 - side / 44)) < 0.8)
        tone = sn ? '#b9cae0' : '#8a919c'
      R(g, x, y, 0.5, 0.5, tone)
    }
    R(g, x, edge - 1.5, 0.5, 3, sn ? '#ffffff' : WHITE)
    R(g, x, edge + 1.5, 0.5, 1.5, 'rgba(30,25,45,.35)')
    if (full(x) > HIP) R(g, x, ridge - 0.5, 0.5, 1.5, sn ? '#ffffff' : tiles[2])
  }
  const peak = H - full(mid)
  R(g, mid - 1, peak - DEEP, 2, DEEP, sn ? '#ffffff' : tiles[2])
  R(g, mid + 1, peak - DEEP, 0.5, DEEP, tiles[3])
  // Windows in the roof
  for (const [x, d] of [
    [mid - 34, 88],
    [mid - 34, 112],
    [mid + 24, 88],
    [mid + 24, 112],
  ]) {
    const y = H - full(x + 5) - DEEP + d
    R(g, x - 1, y - 1, 12, 15, '#8f97a4')
    R(g, x, y, 10, 13, lit ? '#ffd98a' : '#8cc0cf')
    if (!lit) R(g, x + 1, y + 1, 3, 11, '#dff3f7')
    if (sn) R(g, x, y, 10, 6, SNOW)
  }

  // The porch of glass with its two doors
  const { half, high, roof } = PORCH,
    top = H - high
  R(g, mid - half, top, half * 2, high, '#4c5362')
  for (let n = 0; n < 8; n++) {
    const wide = (half * 2 - 1) / 8,
      x = mid - half + 1 + n * wide
    if (n === 3 || n === 4) continue
    R(g, x, top + 2, wide - 1, high - 4, lit ? '#ffd98a' : '#8cc0cf')
    R(g, x, top + 2, wide - 1, 7, lit ? '#fff0bd' : '#c9e8ee')
    if (!lit) line(g, x + 1, top + 20, x + wide - 3, top + 9, 1, '#dff3f7')
  }
  const at = over + doorsOf(b)[0]
  for (const u of [-9.5, 0.5]) {
    R(g, at + u, top + 1, 9, high - 1, '#7a4a2a')
    R(g, at + u, top + 1, 9, 0.5, '#a8704a')
    R(g, at + u + 1.5, top + 4, 6, 12, lit ? '#ffd98a' : '#a5d3df')
    R(g, at + u + 1.5, top + 9, 6, 0.5, '#7a4a2a')
  }
  R(g, at - 2, top + 17, 1, 3, GOLD)
  R(g, at + 1.5, top + 17, 1, 3, GOLD)
  for (let y = 0; y < roof; y += 0.5) {
    const out = (y / roof) * 3
    R(
      g,
      mid - half - out,
      top - roof + y,
      (half + out) * 2,
      0.5,
      sn ? SNOW : y < 3 ? '#bfe0e8' : '#8cc0cf',
    )
  }
  for (let n = 0; n <= 8; n++) {
    const x = mid - half + (n * half * 2) / 8
    line(g, x, top - roof, x + ((n - 4) / 4) * 3, top, 0.5, '#4c5362')
  }
  R(g, mid - half - 3, top - 0.5, half * 2 + 6, 1.5, '#4c5362')
  R(g, mid - half - 3, top + 1, half * 2 + 6, 1, 'rgba(30,25,45,.35)')
  // Its name on a beam below the roof
  const name = 'GEMEINDEHAUS',
    long = widthOf(name, 0.5)
  R(g, mid - long / 2 - 3, top - 0.5, long + 6, 6, INK)
  R(g, mid - long / 2 - 2.5, top, long + 5, 5, '#fdfcf6')
  letters(g, name, Math.round(mid - long / 2), top + 1, 0.5, '#33405f')
  return { c: outline(c, INK), ov: over }
}

/** What is lit at night: from the left and above the ground. */
export const PARISH_LIGHTS: [number, number][] = [
  [14, 24],
  [39, 52],
  [63.5, 65],
  [89, 52],
  [114, 24],
  [45, 14],
  [83, 14],
]

/** The glass case with what is on, and the full name of the house. */
const board = (sn: boolean) =>
  edged(44, 36, (g) => {
    for (const x of [4, 37]) {
      R(g, x, 6, 3, 30, '#7a4a2a')
      R(g, x, 6, 1, 30, '#a8704a')
    }
    R(g, 0, 3, 44, 24, '#7a4a2a')
    R(g, 1, 10, 42, 16, '#e8eef0')
    const text = 'PHILIPP NICOLAI',
      long = widthOf(text, 0.5)
    letters(g, text, 22 - long / 2, 5, 0.5, '#fff3c0')
    for (const [x, y, w, h, tone] of [
      [4, 12, 9, 12, '#ffffff'],
      [15, 11.5, 10, 7, '#ffe07a'],
      [15, 20, 10, 4.5, '#ffffff'],
      [28, 12, 12, 8, '#b9d8f0'],
      [29, 21.5, 9, 3, '#f4b8a8'],
    ] as const) {
      R(g, x, y, w, h, tone)
      for (let v = 2; v < h - 1; v += 1.5)
        R(g, x + 1, y + v, (w - 2) * (0.5 + hash(x, v) / 2), 0.5, '#6c727d')
    }
    line(g, 27, 25, 34, 11, 0.5, '#ffffff')
    R(g, -1, 0, 46, 3, sn ? SNOW : '#4c5362')
  })

export const PARISH_THINGS = {
  parish_board: {
    solid: [2.6, 0.5] as [number, number],
    reach: [26, 40] as [number, number],
    draw: (season: string) => board(season === 'winter'),
  },
}
