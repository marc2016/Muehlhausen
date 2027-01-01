import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  mix,
  mk,
  outline,
  R,
  type Rgb,
  rgb,
  ROOF,
  rpix,
} from '../map/art'
import { letters, widthOf } from '../map/halls'
import { doorsOf, facade, panels, TILES } from '../map/houses'
import type { Building } from '../map/map'

/**
 * The Osterfeldschule from outside: long low buildings of brick with large windows. Plan
 * and roofs are those of the aerial image; nobody had a picture of the walls.
 */

const INK = '#2f2a2c',
  FRAME = '#f4f2ea',
  PAPER = ['#d9483a', '#e8872e', '#ffd24a', '#4a9a62', '#3a7ad8', '#8a5bb0']

const wallOf = ({ floors }: Building) => (floors > 1 ? 58 : 33)

function pane(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  lit: boolean,
) {
  R(g, x, y, w, h, lit ? '#ffd98a' : '#6ea3b8')
  R(g, x, y, w, h * 0.4, lit ? '#fff0bd' : '#a5d3df')
  if (!lit) R(g, x + w * 0.2, y, w * 0.2, h, '#c9e8ee')
}

/** What the children have made of paper sticks on some panes. */
function craft(g: Ctx, x: number, y: number, n: number) {
  const c = PAPER[Math.floor(hash(n, 1, 981) * 6)]
  if (hash(n, 2, 981) < 0.5) {
    disc(g, x, y, 1.5, 1.5, c)
    R(g, x, y, 0.5, 0.5, '#ffffff')
  } else {
    R(g, x - 2, y - 1, 2, 2.5, c)
    R(g, x + 1, y - 1, 2, 2.5, c)
    R(g, x, y - 1, 0.5, 3, INK)
  }
}

/** A band of windows as wide as its part of the front. */
function windows(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  sn: boolean,
  lit: boolean,
  seed: number,
) {
  const wide = w - 7,
    n = Math.max(2, Math.round(wide / 11)),
    each = wide / n
  R(g, x + 3, y - 24, wide + 1, 17, FRAME)
  for (let i = 0; i < n; i++) {
    const at = x + 4 + i * each
    pane(g, at, y - 23, each - 1, 4, lit)
    pane(g, at, y - 18, each - 1, 10, lit)
    if (hash(seed, i, 982) < 0.4) craft(g, at + each / 2, y - 12, seed * 9 + i)
  }
  R(g, x + 2, y - 7, wide + 3, 1.5, sn ? '#ffffff' : '#c9c4b8')
}

function front(g: Ctx, b: Building, y: number, sn: boolean, lit: boolean) {
  const w = b.w * 8,
    h = wallOf(b),
    parts = b.hall?.front ?? '',
    each = w / parts.length
  facade(g, 2, y - h, w, h, 'rot')
  R(g, 2, y - 4, w, 4, '#8a8680')
  R(g, 2, y - 4, w, 0.5, '#aaa69e')
  R(g, 2, y - h, w, 3, 'rgba(30,25,45,.32)')
  ;[...parts].forEach((kind, i) => {
    const x = 2 + i * each
    if (kind === 'w') windows(g, x, y, each, sn, lit, b.x + i)
    if (kind === 'h') {
      R(g, x + 3, y - h + 8, each - 6, 13, FRAME)
      for (let k = 0; k < 3; k++)
        pane(
          g,
          x + 4 + (k * (each - 8)) / 3,
          y - h + 9,
          (each - 8) / 3 - 0.5,
          11,
          lit,
        )
    }
    if (kind === 's') {
      const left = x + each / 2 - 6
      R(g, left - 1, y - 21, 14, 21, FRAME)
      R(g, left, y - 20, 12, 20, '#3a7ad8')
      pane(g, left + 2, y - 18, 8, 9, lit)
      R(g, left + 9.5, y - 8, 1, 2.5, '#f4f2ea')
      R(g, left - 2, y - 1, 16, 1, '#b9b4a8')
    }
  })
  if (!b.door) return
  // The entrance: glass doors below a roof, and the name of the school
  const at = 2 + doorsOf(b)[0]
  R(g, at - 17, y - 22, 34, 22, FRAME)
  for (let i = 0; i < 4; i++) pane(g, at - 16 + i * 8, y - 21, 7.5, 20, lit)
  for (const u of [-9, 1]) {
    R(g, at + u, y - 21, 8, 21, '#3a7ad8')
    pane(g, at + u + 1, y - 20, 6, 17, lit)
  }
  R(g, at - 1, y - 11, 0.5, 4, FRAME)
  R(g, at + 0.5, y - 11, 0.5, 4, FRAME)
  R(g, at - 21, y - 25, 42, 3, sn ? '#ffffff' : '#d9483a')
  R(g, at - 21, y - 22.5, 42, 1, '#8a2a20')
  for (const u of [-20, 19]) R(g, at + u, y - 22, 1.5, 22, '#a2aab4')
  const name = 'OSTERFELDSCHULE',
    wide = widthOf(name, 1) + 8
  R(g, at + 23.5, y - 24.5, wide + 1, 14, INK)
  R(g, at + 24, y - 24, wide, 13, '#fdfcf6')
  letters(g, name, at + 28, y - 22, 1, '#33607f')
  PAPER.forEach((c, i) =>
    R(g, at + 28 + (i * (wide - 8)) / 6, y - 13.5, (wide - 8) / 6, 1, c),
  )
}

/** One of the buildings of the school, and how far it reaches to the left of its place. */
export function schoolHouse(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const joins = b.hall?.joins ?? '',
    south = !joins.includes('s'),
    wh = south ? wallOf(b) : 0,
    w = b.w * 8,
    W = w + 4,
    // The next building begins where this one ends.
    D = south ? b.h * 8 + 16 - wh : b.h * 8,
    [c, g] = mk(W, D + wh),
    tiles = TILES[b.roof] ?? TILES.anthrazit,
    flat = b.shape === 'flat'
  if (south) front(g, b, D + wh, sn, lit)
  const snow = ROOF.snow
  for (let x = 0; x < W; x += 0.5)
    for (let y = 0; y < D; y += 0.5) {
      let tone: string
      if (flat) {
        const k = hash(x * 2, y * 2, 983)
        tone = sn
          ? k < 0.1
            ? '#dbe6f2'
            : '#eef3fa'
          : k < 0.14
            ? '#8d9a86'
            : k > 0.9
              ? '#b3bda6'
              : '#a0ab96'
      } else {
        // The ridge runs along the building; the side away from the sun is darker.
        const side = b.ridge === 'side',
          far = side ? y < D / 2 : x > W / 2,
          [u, v] = side
            ? [x, far ? D / 2 - y : y - D / 2]
            : [y, Math.abs(x - W / 2)]
        tone = rpix(u, v, sn ? snow : tiles)
        if (far) tone = mix(tone, sn ? '#8fa6c8' : '#101020', sn ? 0.22 : 0.26)
      }
      R(g, x, y, 0.5, 0.5, tone)
    }
  if (flat) {
    // A row of skylights runs through the middle.
    R(g, W / 2 - 9, 4, 18, D - 8, '#7f8790')
    for (let y = 6; y < D - 12; y += 12) pane(g, W / 2 - 8, y, 16, 10.5, lit)
    for (const x of [0, W - 3]) R(g, x, 0, 3, D, sn ? '#ffffff' : '#c4c8c8')
    R(g, 0, 0, W, 3, sn ? '#ffffff' : '#c4c8c8')
  } else if (b.ridge === 'side') {
    R(g, 0, D / 2 - 1, W, 2, sn ? '#ffffff' : tiles[2])
    R(g, 0, D / 2 + 1, W, 0.5, tiles[3])
  } else {
    R(g, W / 2 - 1, 0, 2, D, sn ? '#ffffff' : tiles[2])
    R(g, W / 2 + 1, 0, 0.5, D, tiles[3])
  }
  if (b.solar) {
    const top = D / 2 + 3
    R(g, 7, top, W - 14, Math.floor((D / 2 - 7) / 11) * 11, '#39404e')
    panels(g, 8, W - 18, () => top, Math.floor((D / 2 - 5) / 11), 0)
  }
  if (south) {
    // The gutter
    R(g, 0, D - 2, W, 2, sn ? '#ffffff' : '#c9ced6')
    R(g, 0, D - 0.5, W, 0.5, '#6f757e')
  }
  if (!joins) return { c: outline(c, INK), ov: 2 }
  for (const [side, x, y, u, v] of [
    ['w', 0, 0, 0.5, D + wh],
    ['e', W - 0.5, 0, 0.5, D + wh],
    ['n', 0, 0, W, 0.5],
    ['s', 0, D + wh - 0.5, W, 0.5],
  ] as const)
    if (!joins.includes(side)) R(g, x, y, u, v, INK)
  return { c, ov: 1 }
}

/** The lights behind the windows: from the left and above the ground. */
export function schoolLights(b: Building): [number, number][] {
  const parts = b.hall?.front ?? '',
    each = (b.w * 8) / parts.length
  return [...parts].flatMap((kind, i): [number, number][] =>
    kind === 'w' || kind === 'e'
      ? [[(i + 0.5) * each, 15]]
      : kind === 'h'
        ? [[(i + 0.5) * each, 43]]
        : [],
  )
}

/** The games that are painted on the ground of the yard, seen from their middle. */
export function painted(x: number, y: number, win: boolean, snow: Rgb[]): Rgb {
  if (win) return snow[hash(x * 2, y * 2, 984) < 0.12 ? 1 : 0]
  const white = [244, 242, 232],
    ground = hash(x * 2, y * 2, 984) < 0.15 ? [112, 148, 138] : [122, 158, 147]
  // Hopscotch: from left to right, single and double squares
  const u = x + 38,
    square = Math.floor(u / 8),
    double = square === 2 || square === 5
  if (square >= 0 && square < 8) {
    const v = y + 12,
      half = double ? 8 : 4
    if (Math.abs(v) <= half) {
      const edge =
        u % 8 < 1 || Math.abs(v) > half - 1 || (double && Math.abs(v) < 0.5)
      return edge ? white : rgb(mix(PAPER[square % 6], '#a8b8a8', 0.35))
    }
  }
  if (Math.abs(u - 64) < 0.6 && Math.abs(y + 12) <= 8) return white
  // A wheel of colours to jump on
  const r = Math.hypot(x + 20, (y - 13) * 1.05)
  if (r < 12) {
    const a = Math.atan2(y - 13, x + 20) / (Math.PI * 2) + 0.5
    return r > 11 || r < 2 ? white : rgb(PAPER[Math.floor(a * 6) % 6])
  }
  // A snake with numbers
  const wave = 13 + Math.sin(x / 7) * 5
  if (x > 0 && x < 38 && Math.abs(y - wave) < 3)
    return Math.floor(x / 5) % 2 ? [244, 205, 90] : [217, 110, 70]
  return ground
}
