// The fountain on the market place of Unna: a basin of green sandstone with a broad rim to sit on,
// and above it the donkey of the town, which does not want to go on. That a donkey of bronze stands
// there is known; nobody had pictures, so its pose, the basin and the paving are invented.
import {
  type Canvas,
  type Ctx,
  disc,
  half,
  hash,
  mix,
  mk,
  noise,
  outline,
  pixels,
  put,
  R,
  rgb,
  type SeasonName,
} from './art'
import type { Seat } from './bench'
import { bow, FLOWS, ring } from './fountain'
import { letters, widthOf } from './halls'

const WIDE = 92,
  TALL = 98,
  CX = 46,
  /** The middle of the rim. */
  CY = 72,
  /** The outer edge of the rim, in units to each side and up and down. */
  A = 44,
  B = 18,
  /** So high is the rim: one sits on it with the feet on the ground. */
  WALL = 6,
  /** The water inside the rim. */
  RX = 36.5,
  RY = 13,
  DARK = '#2f3029'

const STONE = ['#666b58', '#858a73', '#9fa48b', '#b9bca4', '#d5d6c3'],
  WOOD = ['#6b452a', '#96623a', '#b57d4b', '#cf9a63'],
  BRONZE = ['#33291d', '#54432b', '#7a6340', '#a08455', '#c8ab74', '#ecd8a4'],
  PATINA = '#5f8f7c',
  WATER = ['#2a7593', '#3a90ae', '#57abc4', '#8acddd'],
  ICE = ['#a9c8dc', '#bcd7e7', '#d0e5f0', '#e8f4fa'],
  FOAM = '#f3fcff',
  SNOW = '#f8fbff'

/** Fills an octagon around the middle of the fountain at the height `cy`. */
function octagon(
  g: Ctx,
  cy: number,
  a: number,
  b: number,
  colour: (x: number, y: number, out: number) => string | null,
) {
  const w = Math.ceil(a) + 1,
    h = Math.ceil(b) + 1
  pixels(g, CX - w, cy - h, w * 2, h * 2, (X, Y) => {
    const x = X / 2 - w + 0.25,
      y = Y / 2 - h + 0.25,
      out = ring(x, y, a, b)
    return out > 1 ? null : colour(x, y, out)
  })
}

/** The walls with their blocks, and the rim with oak to sit on. */
function basin(g: Ctx, sn: boolean) {
  for (let up = 0; up < WALL; up += 0.5)
    octagon(g, CY + WALL - up, A, B, (x, y) => {
      if (y < 0) return null
      const face = x < -A * 0.39 ? 2 : x > A * 0.39 ? 0 : 1,
        row = up < 3 ? 0 : 1,
        along = x + 100 + row * 5,
        stone = STONE[face]
      if (up < 0.5) return mix(stone, DARK, 0.45)
      if (up === 3 || along % 10 < 0.5) return mix(stone, DARK, 0.3)
      // Below the edge of the rim it is in the shade.
      if (up > WALL - 1) return mix(stone, DARK, 0.25)
      const grain = hash(Math.floor(along / 10), row, 181)
      return grain < 0.3
        ? mix(stone, STONE[face + 1], 0.55)
        : hash(x * 2, up * 2 + y, 182) < 0.08
          ? mix(stone, DARK, 0.12)
          : stone
    })
  octagon(g, CY, A, B, (x, y, out) => {
    const u = Math.abs(x),
      // Oak lies on the edges, and the stone shows at the corners.
      front = u < 14.5,
      slant = u > 20 && u < 37 && Math.abs(y) > 8.5 && Math.abs(y) < 16.2,
      side = Math.abs(y) < 5.5 && u > 30
    if (sn && noise(x * 2 + 300, y * 2 + 300, 9, 183) > 0.34) return SNOW
    if (out > 0.975) return y > 0 ? STONE[4] : STONE[3]
    // Three planks along each edge
    const deep = -beside(x, y) - 1,
      plank = (side ? 2 : 1.25) + 0.5
    if (
      (front || slant || side) &&
      deep >= 0 &&
      deep < plank * (side ? 3 : 2)
    ) {
      if (deep % plank >= plank - 0.5) return WOOD[0]
      return WOOD[deep < plank ? 3 : 2]
    }
    return hash(x * 2, y * 2, 185) < 0.07 ? STONE[2] : STONE[3]
  })
  octagon(g, CY, RX + 0.5, RY + 0.5, () => STONE[0])
}

/** The water with the rings below the four jets and a few coins, or its ice. */
function pool(g: Ctx, sn: boolean, beat: number) {
  const phase = beat / FLOWS
  octagon(g, CY + 0.5, RX, RY, (x, y, out) => {
    const grain = noise(x * 2 + 100, y * 4 + 100, 12, 186)
    if (sn)
      return grain > 0.62
        ? SNOW
        : ICE[Math.floor(grain * 3 + hash(x * 2, y * 2, 187) * 0.6)]
    // The north wall throws its shade on the water.
    if (y < -RY + 2.5) return mix(WATER[0], DARK, 0.25)
    const deep = out > 0.84 ? 1 : 2
    let colour = WATER[deep - (grain < 0.4 ? 1 : 0)]
    for (const [jx, jy] of JETS) {
      const far = Math.hypot(x - jx, (y - jy) * 2.3)
      if (far > 11) continue
      const wave = (far / 3.6 - phase * 2 + 8) % 1
      if (wave < 0.24) colour = mix(colour, FOAM, 0.55 * (1 - far / 12))
      if (far < 2.4 && hash(x * 2, y * 2 + beat * 17, 188) < 0.75) colour = FOAM
    }
    // Light that wanders over the bottom, and what people threw in for luck
    if (noise(x * 2 + 50 + beat, y * 5 + 50, 7, 189) > 0.83)
      colour = mix(colour, WATER[3], 0.7)
    if (hash(x, y * 2, 190) > 0.994) colour = '#e0b95a'
    return colour
  })
}
/** Where the jets meet the water, from the middle of the basin. */
const JETS = [
  [-24, 3],
  [24, 3],
  [-11, 9.5],
  [11, 9.5],
] as const

/** The rough block on which the donkey stands, with the name of the town and its four spouts. */
const TOP = CY - 13
function block(g: Ctx, sn: boolean) {
  pixels(g, CX - 19, TOP - 5, 38, 22, (X, Y) => {
    const x = X / 2 - 19 + 0.25,
      y = Y / 2 - 5,
      wide = 15.5 + Math.max(0, y) * 0.1 + noise(Y + 20, 5, 4, 191) * 1.2,
      // The top is a flat slab, seen from above at a slant.
      lid = (x / 15.5) ** 2 + (y / 5) ** 2
    if (y < 0 && lid > 1) return null
    if (Math.abs(x) > wide) return null
    const edge = 1.5 * Math.sqrt(Math.max(0, 1 - (x / 16.5) ** 2)) + 1.5
    if (y < edge) {
      if (sn) return SNOW
      return noise(X + 40, Y * 2 + 40, 6, 192) > 0.6 ? STONE[3] : STONE[4]
    }
    if (y > 13 + 3.4 * Math.sqrt(Math.max(0, 1 - (x / 18) ** 2))) return null
    const tone = x < -9 ? 2 : x > 8 ? 0 : 1,
      rough = noise(X + 9, Y + 9, 5, 193)
    if (y < edge + 0.5) return STONE[3]
    // Wet stone is dark, and moss grows on it.
    if (!sn && y > 12.5) return rough > 0.5 ? '#5a6b3f' : '#4b5240'
    return rough > 0.68
      ? STONE[tone + 1]
      : rough < 0.28
        ? mix(STONE[tone], DARK, 0.25)
        : STONE[tone]
  })
  const name = 'UNNA',
    w = widthOf(name, 0.5)
  R(g, CX - w / 2 - 2, TOP + 4.5, w + 4, 6, BRONZE[1])
  R(g, CX - w / 2 - 2, TOP + 4.5, w + 4, 0.5, BRONZE[3])
  letters(g, name, half(CX - w / 2), TOP + 5.75, 0.5, BRONZE[5])
  for (const [x, y] of SPOUTS) {
    disc(g, CX + x, TOP + y, 1.5, 1.5, BRONZE[1])
    R(g, CX + x - 0.5, TOP + y - 1, 1.5, 0.5, BRONZE[4])
  }
}
/** Where the water leaves the block. */
const SPOUTS = [
  [-16, 6.5],
  [16, 6.5],
  [-12, 9],
  [12, 9],
] as const

/** A round limb from one point to another, with its thickness there and how near it is to the viewer. */
type Limb = [
  x0: number,
  y0: number,
  r0: number,
  x1: number,
  y1: number,
  r1: number,
  near?: number,
  /** Darker or lighter than the body. */
  tone?: number,
]
/** It leans back on its hind legs, pushes the front ones into the ground and lays back its ears. */
const DONKEY: Limb[] = [
  // The legs on the far side
  [6, -18, 3.2, 12, -9.5, 1.9, -5, -1],
  [12, -9.5, 1.9, 13, -2, 1.5, -5, -1],
  [13, -1.5, 1.6, 14.5, -1, 1.5, -5, -2],
  [-9, -16, 4.5, -7, -9.5, 2.2, -5, -1],
  [-7, -9.5, 2.1, -5, -2, 1.5, -5, -1],
  [-5, -1.5, 1.6, -3.5, -1, 1.5, -5, -2],
  // Body, neck and head
  [-11, -19, 7, 6, -23, 7.2],
  [6, -24, 6.6, 12.5, -36, 4.4],
  [11.5, -38, 4.9, 20.5, -33.5, 3.5, 1],
  [20.5, -33.5, 3.5, 23.5, -32, 3.1, 1, 2],
  // The ears
  [8, -40, 1.6, 2.5, -45, 2, -1, -1],
  [2.5, -45, 2, -1, -48, 0.7, -1, -1],
  [10.5, -41, 1.7, 7, -47, 2.1, 2],
  [7, -47, 2.1, 5, -51.5, 0.7, 2],
  // The legs on the near side
  [6, -20, 4, 15, -10.5, 2.1, 3],
  [15, -10.5, 2.1, 17, -2, 1.6, 3],
  [17, -1, 1.8, 19, -0.5, 1.6, 3, -2],
  [-12, -17, 6, -13, -9.5, 2.5, 3],
  [-13, -9.5, 2.4, -9.5, -1.5, 1.7, 3],
  [-9.5, -0.5, 1.8, -7.5, 0, 1.6, 3, -2],
  // The tail swings.
  [-17.5, -21, 1.2, -20.5, -15, 0.9, -2, -1],
  [-20.5, -14, 1, -21, -10, 1.9, -2, -2],
]

/** Casts the limbs in bronze: each pixel shows the nearest one, lit from the top left. */
function bronze(g: Ctx, cx: number, foot: number, sn: boolean) {
  pixels(g, cx - 30, foot - 54, 60, 57, (X, Y) => {
    const x = X / 2 - 30 + 0.25,
      y = Y / 2 - 54 + 0.25
    let best = -Infinity,
      light = 0,
      up = 0,
      tone = 0
    for (const [x0, y0, r0, x1, y1, r1, near = 0, shade = 0] of DONKEY) {
      const u = x1 - x0,
        v = y1 - y0,
        t = Math.max(
          0,
          Math.min(1, ((x - x0) * u + (y - y0) * v) / (u * u + v * v)),
        ),
        r = r0 + (r1 - r0) * t,
        dx = x - x0 - u * t,
        dy = y - y0 - v * t,
        d = dx * dx + dy * dy
      if (d > r * r) continue
      const z = Math.sqrt(r * r - d)
      if (z + near <= best) continue
      best = z + near
      light = (-0.5 * dx - 0.68 * dy + 0.54 * z) / r
      up = -dy / r
      tone = shade
    }
    if (best === -Infinity) return null
    if (sn && up > 0.6) return SNOW
    const grain = (noise(X + 60, Y + 60, 5, 194) - 0.5) * 0.25,
      step = Math.round((light + grain) * 2.7 + 1.25 + tone * 0.6),
      colour = BRONZE[Math.max(0, Math.min(5, step))]
    // Rain leaves green streaks where it runs down.
    return noise(X * 2 + 30, Y + 30, 6, 195) > 0.74 && light < 0.55
      ? mix(colour, PATINA, 0.45)
      : colour
  })
  const at = (x: number, y: number, w: number, h: number, c: string) =>
    R(g, cx + x, foot + y, w, h, c)
  // The mane stands up along the neck.
  for (let i = 0; i < 9; i++)
    at(1 + i * 0.9, -32.5 - i * 1.15, 1.5, 2.5, i % 2 ? BRONZE[0] : BRONZE[1])
  // The eye below its brow, the nostril and the mouth, pressed shut
  at(13.5, -40, 3, 0.5, BRONZE[1])
  at(14, -39.5, 2, 1.5, '#1c1610')
  at(14.5, -39.5, 0.5, 0.5, BRONZE[5])
  at(24, -34, 1, 1, '#1c1610')
  at(20.5, -30.5, 4.5, 0.5, BRONZE[0])
  // The hollow of the ear
  for (let i = 0; i < 7; i++) at(8.5 - i * 0.45, -44 - i * 0.8, 1, 1, BRONZE[0])
}

/** A bowl with flowers of the season on the corners of the rim at the back. */
function flowers(g: Ctx, x: number, y: number, season: SeasonName) {
  const tones = {
    fruehling: ['#f6d55c', '#e4573d', '#f8f7f2', '#f6d55c'],
    sommer: ['#e0405e', '#f07a9a', '#e0405e', '#f8f7f2'],
    herbst: ['#9a5ab0', '#c27ad0', '#e08a3a', '#9a5ab0'],
  }[season as string]
  for (let i = 0; i < 22; i++) {
    const a = hash(i, x, 196) * Math.PI * 2,
      r = Math.sqrt(hash(i, x, 197)),
      at = half(x + Math.cos(a) * r * 5),
      high = half(y - 2 + Math.sin(a) * r * 2.5)
    R(g, at, high, 1.5, 1.5, ['#2f6c40', '#3f8a3c', '#5ba548'][i % 3])
  }
  for (let i = 0; i < 12; i++) {
    const at = half(x - 5 + hash(i, x, 198) * 9.5),
      high = half(y - 5 + hash(i, x, 199) * 4)
    if (tones) R(g, at, high, 1.5, 1.5, tones[i % 4])
    else if (season === 'winter') R(g, at, high, 2, 0.5, SNOW)
    if (tones) R(g, at + 0.5, high + 0.5, 0.5, 0.5, '#ffe88a')
  }
  for (let v = 0; v < 3; v += 0.5) {
    const w = 5 - v * 0.7
    R(g, x - w, y + v, w * 2, 0.5, v ? STONE[1] : STONE[4])
    R(g, x + w * 0.4, y + v, w * 0.6, 0.5, STONE[v ? 0 : 3])
  }
}

/** The fountain at one moment. In winter its water is turned off, and ice and snow lie on it. */
export function donkeyFountain(
  season: SeasonName,
  beat: number,
): { c: Canvas; dx: number } {
  const [c, g] = mk(WIDE, TALL),
    sn = season === 'winter'
  basin(g, sn)
  pool(g, sn, beat)
  // The foot of the block throws its shade on the water.
  disc(g, CX - 0.5, CY + 2, 18, 4, sn ? ICE[0] : WATER[0])
  for (const side of [-1, 1]) flowers(g, CX + side * 27, CY - 14.5, season)
  const [s, statue] = mk(WIDE, TALL)
  block(statue, sn)
  // The statue gets an edge of its own, so that it stands out from the water.
  const [d, donkey] = mk(WIDE, TALL)
  bronze(donkey, CX - 1, TOP - 0.5, sn)
  // Its shade on the slab
  disc(statue, CX + 1, TOP - 0.5, 12, 2.5, sn ? '#cfdcea' : STONE[1])
  put(g, outline(s, DARK), -1, -1)
  put(g, outline(d, '#241c12'), -1, -1)
  const solid = outline(c, DARK),
    [o, h] = mk(solid.w, solid.h)
  put(h, solid, 0, 0)
  h.translate(1, 1)
  if (sn)
    for (const [x, y] of SPOUTS)
      for (let i = 0; i < 3; i++)
        R(h, CX + x - 1 + i, TOP + y + 1, 0.5, 2 + ((i * 7) % 4), '#dff0fa')
  else
    SPOUTS.forEach(([x, y], i) => {
      const [jx, jy] = JETS[i]
      bow(h, [CX + x, TOP + y], [CX + jx, CY + jy], i < 2 ? 2 : 1, beat)
      bow(h, [CX + x, TOP + y + 0.5], [CX + jx, CY + jy], i < 2 ? 2 : 1, beat)
    })
  return { c: o, dx: o.w / 2 }
}

// ---- Around it

/** The distance to the basin, in units; `x` and `y` count from the middle of its foot. */
const NORM = Math.hypot(1 / A, 1 / B)
function beside(x: number, y: number) {
  const u = Math.abs(x),
    v = Math.abs(y)
  return Math.max(u - A, v - B, (u / A + v / B - 1.38) / NORM)
}
/** So far reaches its paving. */
export const ROSETTE = 38

/** Whether the basin covers this place, in units from the middle of its southern edge. */
export const inBasin = (x: number, y: number) => beside(x, y + B) <= 0

/** The seats on the rim: four in the south and one on each side. `x` and `y` are in units. */
export const rimSeats = (x: number, y: number): Seat[] => [
  { x: x - 8, y: y + 1 },
  { x: x + 8, y: y + 1 },
  { x: x - 28, y: y - 5 },
  { x: x + 28, y: y - 5 },
  { x: x - A - 1, y: y - B + 4, looks: 'left' },
  { x: x + A + 1, y: y - B + 4, looks: 'right' },
]

const tones = (list: string[]) => list.map((tone) => rgb(tone))
const PAVED = {
    pale: tones(['#c9c0a8', '#d3cbb5', '#bdb39a']),
    warm: tones(['#b98e6c', '#c49a78', '#ab7f5e']),
    grey: tones(['#a8a396', '#b2ada0', '#9a9588']),
    dark: tones(['#6f6c67', '#7b7772', '#63605c']),
    joint: tones(['#837e74']),
  },
  SNOWED = {
    pale: tones(['#e9eff6', '#f0f5fa', '#dfe7f0']),
    warm: tones(['#d9dde6', '#e2e6ee', '#cfd5e0']),
    grey: tones(['#e1e9f2', '#e9f0f7', '#d7e0eb']),
    dark: tones(['#bcc8d8', '#c8d3e1', '#b1bed0']),
    joint: tones(['#ccd7e4']),
  }

/**
 * The paving around the basin: a star with eight points in rings of small setts. `x` and `y`
 * count from the middle of its southern edge; null where the square goes on as elsewhere.
 */
export function rosette(x: number, y: number, sn: boolean): number[] | null {
  const north = y + B,
    d = beside(x, north)
  if (d >= ROSETTE) return null
  const p = sn ? SNOWED : PAVED,
    u = Math.abs(x),
    v = Math.abs(north),
    top = v - B,
    side = u - A,
    // Along the face of the octagon that is nearest, and half as long as that is there
    [along, wide, face] =
      d === top
        ? [x, A * 0.38 + d * 0.42, 0]
        : d === side
          ? [north, B * 0.38 + d * 0.42, 1]
          : [
              (u / B - v / A) / NORM - (30.3 / B - 12.4 / A) / NORM,
              14.8 + d * 0.42,
              2,
            ],
    stone = (kind: number[][], row: number, long: number, deep: number) => {
      const at = along + 200 + (row & 1) * (long / 2)
      if (at % long < 0.5 || deep < 0.5) return p.joint[0]
      const m = hash(Math.floor(at / long), row * 3 + face, 200)
      return m < 0.18 ? kind[2] : m > 0.72 ? kind[1] : kind[0]
    }
  if (d < 3) return stone(p.pale, 0, 8, d)
  if (d < 6) return stone(p.dark, 1, 3, d - 3)
  if (d > ROSETTE - 3) return stone(p.dark, 2, 3, d - ROSETTE + 3)
  if (d > ROSETTE - 9) return stone(p.pale, 3, 9, d - ROSETTE + 9)
  const row = Math.floor((d - 6) / 2.875),
    deep = (d - 6) % 2.875,
    point = wide * (1 - (d - 6) / 23)
  return stone(Math.abs(along) < point ? p.warm : p.grey, row + 4, 3, deep)
}
