import {
  type Canvas,
  type Ctx,
  hash,
  mk,
  noise,
  outline,
  pixels,
  R,
  rgb,
  type Rgb,
} from './art'
import { COWS } from './creatures'
import { head } from './farm'
import { letters, widthOf } from './halls'
import { panels } from './houses'
import { type Building, M } from './map'

/**
 * The large cowshed in the north of the village. Its two roofs are those of the aerial image:
 * a dark one in the back and a red one with solar panels in front. Nobody saw its front, so
 * that is invented.
 *
 * Its gates are in the west and in the east, where the image shows the yards. As walls on the
 * sides are not seen from the front, the roof goes on over an open bay at each end, through
 * which one walks to the gate. The bays are holes in the picture, like those in machineshed.ts.
 */

/** How wide a bay is, how high and how deep, and how thick its post at the corner. */
const WIDE = 38,
  HIGH = 45,
  DEEP = 46,
  THICK = 5
/** From so close to the gate one goes in. */
const NEAR = 9

const WALL = 56,
  INK = '#2b2022',
  BOARDS = ['#7a4a33', '#8d583d', '#9f6a4b', '#4f2e22'],
  STEEL = ['#59606a', '#8a929c', '#3d434c'],
  STONE = ['#a8a49b', '#bcb8ae', '#87837b'],
  NET = ['#2f5f48', '#3f7a5c', '#58987a']

interface Spot {
  x: number
  y: number
}
/** The left end of its front and its width, in units. */
export interface ByrePlace extends Spot {
  w: number
}

/** Is this place in one of its open bays? */
export function inByre(at: ByrePlace, x: number, y: number) {
  const u = x - at.x,
    v = y - at.y
  if (v <= -DEEP || v >= 0.01 || u < 0 || u > at.w) return false
  // From the nearer end of the building
  const inward = Math.min(u, at.w - u)
  return inward < WIDE && !(v > -THICK && (inward < 4 || inward > WIDE - 4))
}

/** The gate at which somebody stands who walks that way: 0 in the west, 1 in the east. */
export function byreGate(
  at: ByrePlace,
  x: number,
  y: number,
  way: number,
): 0 | 1 | null {
  if (!inByre(at, x, y)) return null
  const u = x - at.x
  if (way > 0 && u < WIDE && u > WIDE - NEAR - 5) return 0
  if (way < 0 && u > at.w - WIDE && u < at.w - WIDE + NEAR + 5) return 1
  return null
}

/** Where somebody stands who comes out of a gate. */
export const beforeGate = (at: ByrePlace, gate: number): Spot => ({
  x: gate ? at.x + at.w - 16 : at.x + 16,
  y: at.y - 18,
})

/** Where its lamps shine at night, from the left and above the ground. */
export const byreLights = (b: Building): [number, number][] => {
  const w = b.w * M
  return [
    [WIDE / 2, 42],
    [w * 0.3, 30],
    [w * 0.5, 30],
    [w * 0.7, 30],
    [w - WIDE / 2, 42],
  ]
}

/** The building, and how far it reaches to the left of its place. */
export function cowHall(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const ov = 4,
    w = b.w * M,
    W = w + ov * 2,
    deep = b.h * M - 22,
    H = deep + WALL,
    [c, g] = mk(W, H)
  // Boards that stand upright, on a low wall of concrete
  pixels(g, ov, deep, w, WALL, (X, Y) => {
    if (X % 8 === 0) return BOARDS[3]
    return hash(X, Y >> 4, 622) < 0.12
      ? BOARDS[0]
      : hash(Math.floor(X / 8), 3, 621) < 0.3
        ? BOARDS[2]
        : BOARDS[1]
  })
  pixels(g, ov, H - 13, w, 13, (X, Y) =>
    Y < 2
      ? STONE[1]
      : X % 96 === 0 || hash(X, Y, 623) < 0.1
        ? STONE[2]
        : STONE[0],
  )
  airing(g, ov + WIDE + 8, w - WIDE * 2 - 16, H, sn, lit)
  // The name on a board, and arrows to both gates
  const m = W / 2
  R(g, m - 44, H - 53, 88, 12, INK)
  R(g, m - 43, H - 52, 86, 10, '#f4ead2')
  letters(g, 'KUHSTALL', m - widthOf('KUHSTALL', 1) / 2, H - 50.5, 1, '#4d3220')
  for (const way of [-1, 1])
    for (let i = 0; i < 4; i++)
      R(g, m + way * (37 - i) - 0.5, H - 47.5 - i, 1, i * 2 + 1, '#3f7a4e')
  for (const x of [ov, W - ov - WIDE]) bay(g, x, H, x > m, lit)
  R(g, ov, deep, w, 4, 'rgba(20,10,14,.45)')
  roofs(g, W, deep, sn, !!b.solar)
  return { c: outline(c, INK), ov }
}

/** The long opening for fresh air, with nets that are rolled up, and cows that look out. */
function airing(
  g: Ctx,
  x0: number,
  w: number,
  H: number,
  sn: boolean,
  lit: boolean,
) {
  const n = Math.round(w / 48),
    step = w / n
  for (let i = 0; i < n; i++) {
    const x = x0 + i * step + 2,
      a = step - 4,
      // In winter the nets hang lower.
      net = sn ? 10 : 4
    R(g, x - 1, H - 40, a + 2, 28, BOARDS[3])
    R(g, x, H - 39, a, 26, lit ? '#a8803f' : '#5a4838')
    R(g, x, H - 39, a, 8, lit ? '#d9b062' : '#6a5644')
    if (hash(i, 1, 624) < 0.75)
      head(g, x + 5 + hash(i, 2, 624) * 6, H - 25, COWS[i % 5 === 3 ? 1 : 0])
    if (hash(i, 3, 624) < 0.5)
      head(g, x + a - 18, H - 25, COWS[i % 4 === 1 ? 2 : 0])
    pixels(g, x, H - 39, a, net, (X, Y) =>
      Y === net * 2 - 1 ? NET[0] : (X + Y) % 4 ? NET[1] : NET[2],
    )
    R(g, x, H - 14.5, a, 1.5, STEEL[1])
    R(g, x, H - 26.5, a, 1, STEEL[1])
    R(g, x + a + 0.5, H - 41, 3, 41, STEEL[0])
    R(g, x + a + 0.5, H - 41, 1, 41, STEEL[1])
  }
}

/** One of the open bays; its gate is on the side to the middle of the building. */
function bay(g: Ctx, x: number, H: number, east: boolean, lit: boolean) {
  const top = H - HIGH
  g.clearRect(x, top, WIDE, HIGH)
  R(g, x, top - 4, WIDE, 4, STEEL[0])
  R(g, x, top - 4, WIDE, 1, STEEL[1])
  for (const at of [x, x + WIDE - 4]) {
    R(g, at, top, 4, HIGH, STEEL[0])
    R(g, at, top, 1, HIGH, STEEL[1])
    R(g, at, H - 11, 4, 7, '#f2c62e')
    for (const y of [10, 7]) R(g, at, H - y, 4, 1.5, INK)
    R(g, at - 0.5, H - 3, 5, 3, STONE[0])
  }
  // The leaf of the gate has been pushed aside and shows its edge behind the post.
  const leaf = east ? x + 4 : x + WIDE - 7
  R(g, leaf, top, 3, 16, NET[0])
  R(g, leaf + 1, top, 1, 16, NET[2])
  R(g, x + WIDE / 2 - 4, top, 8, 2, INK)
  R(g, x + WIDE / 2 - 3, top + 1.5, 6, 1, lit ? '#fff3c0' : '#d8d3c0')
}

/** Two roofs, one behind the other, with a gutter between them. */
function roofs(g: Ctx, W: number, deep: number, sn: boolean, solar: boolean) {
  const first = Math.round(deep * 0.3),
    gutter = Math.round(deep * 0.42),
    ridge = Math.round(deep * 0.53),
    tones = sn
      ? [
          ['#cfdbea', '#dbe5f1', '#bccbdf'],
          ['#e4ecf6', '#eef3f9', '#d1deec'],
          ['#d3dfed', '#dfe8f3', '#c3d1e3'],
          ['#e9f0f8', '#f6f9fc', '#d6e1ee'],
        ]
      : [
          ['#54434a', '#5e4c53', '#45363c'],
          ['#6b5a60', '#77666b', '#58494e'],
          ['#a95a44', '#b56650', '#8f4836'],
          ['#cb7f63', '#d88f72', '#ad664d'],
        ]
  pixels(g, 0, 0, W, deep, (X, Y) => {
    const y = Y / 2,
      part = y < first ? 0 : y < gutter ? 1 : y < ridge ? 2 : 3,
      t = tones[part]
    if (part < 2) {
      // Plates, a little askew
      if (Y % 22 === 0 || (X + (Math.floor(Y / 22) % 2) * 20) % 40 === 0)
        return t[2]
      return noise(X, Y, 30, 625) > 0.64 ? t[1] : t[0]
    }
    // Between the sheets of metal some are clear and let light in.
    const clear =
      !sn && X % 36 > 27 && (part === 2 || X < 190 || X > W * 2 - 190)
    if (clear) return X % 3 ? '#e6dcd0' : '#cdbfb2'
    return X % 6 === 0
      ? t[2]
      : X % 6 === 1 || (!sn && noise(X, Y, 26, 626) > 0.7)
        ? t[1]
        : t[0]
  })
  for (const [y, light, dark] of [
    [first, '#85757a', '#45363c'],
    [ridge, '#e0a184', '#8f4836'],
  ] as const) {
    R(g, 0, y - 1.5, W, 3, sn ? '#ffffff' : light)
    R(g, 0, y + 1.5, W, 0.5, sn ? '#c3d1e3' : dark)
  }
  // The red roof begins lower than the dark one.
  R(g, 0, gutter - 2, W, 2, sn ? '#ffffff' : '#8a929c')
  R(g, 0, gutter, W, 5, 'rgba(30,18,24,.35)')
  if (solar && !sn) {
    const rows = Math.floor((deep - ridge - 18) / 11)
    for (const [from, to] of [
      [0.24, 0.4],
      [0.42, 0.58],
      [0.6, 0.76],
    ])
      panels(g, W * from, W * to, () => ridge + 9, rows, 0)
  }
  R(g, 0, 0, W, 1, sn ? '#ffffff' : '#85757a')
  for (const x of [0, W - 1.5])
    R(g, x, 0, 1.5, deep, sn ? '#ffffff' : '#e3d8c8')
  R(g, 0, deep - 1, W, 1, sn ? '#ffffff' : '#b9bfc4')
  R(g, 0, deep, W, 1.5, STEEL[0])
}

const FLOOR = ['#9a948a', '#a8a298', '#837d74', '#d6b052', '#b8913c'].map(rgb)

/** The floor of the bays; warm light falls out of the gate. */
export function byreFloor(at: ByrePlace, x: number, y: number): Rgb {
  const X = Math.floor(x * 2),
    Y = Math.floor(y * 2),
    u = x - at.x,
    inward = Math.min(u, at.w - u),
    h = hash(X >> 1, Y, 627),
    straw = h < 0.02 + Math.max(0, inward / WIDE) * 0.16,
    tone = FLOOR[straw ? (h < 0.05 ? 4 : 3) : hash(X, Y, 628) < 0.14 ? 2 : 0],
    shade = Math.max(0.5, Math.min(0.95, 1 + (y - at.y) / 90)),
    warm = Math.max(0, (inward - WIDE + 16) / 16) * 0.3
  return [
    Math.min(255, tone[0] * (shade + warm)),
    Math.min(255, tone[1] * (shade + warm * 0.8)),
    tone[2] * shade,
  ]
}
