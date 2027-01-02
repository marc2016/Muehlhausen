import {
  bulb,
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mix,
  mk,
  noise,
  outline,
  put,
  R,
  type Rgb,
  rgb,
  rpix,
} from './art'
import { type Draw, label, TILES } from './houses'
import type { Building, World } from './map'

// The small station at the level crossing: its brick building, the platforms
// and what stands on them.

const INK = '#2f2220',
  BRICK = ['#7d3d2e', '#a3543e', '#b56249', '#c8795a'],
  SAND = ['#b9a582', '#d8c7a2', '#efe2c2'],
  GREEN = ['#234434', '#2f6a50', '#6fae90'],
  SNOW = '#f4f8fc'

function bricks(g: Ctx, x: number, y: number, w: number, h: number) {
  R(g, x, y, w, h, '#8f5a48')
  for (let r = 0; r * 2 < h; r++)
    for (let i = -1; i * 5 < w; i++) {
      const left = i * 5 + (r % 2) * 2.5,
        a = Math.max(0, left),
        b = Math.min(w, left + 4.5),
        k = hash(i, r, w)
      if (b > a)
        R(
          g,
          x + a,
          y + r * 2,
          b - a,
          Math.min(1.5, h - r * 2),
          BRICK[k < 0.12 ? 0 : k < 0.5 ? 1 : k < 0.88 ? 2 : 3],
        )
    }
}

/** A window or a door below a round arch of sandstone. */
function arch(
  g: Ctx,
  cx: number,
  foot: number,
  w: number,
  h: number,
  lit: boolean,
  door = false,
) {
  const r = w / 2,
    spring = foot - h + r,
    round = (size: number, c: string) => {
      for (let y = -size; y < 0; y += 0.5) {
        const u = Math.sqrt(Math.max(0, size * size - y * y))
        R(g, cx - u, spring + y, u * 2, 0.5, c)
      }
    },
    [glass, glint] = lit ? ['#ffc94d', '#ffe695'] : ['#5f98b5', '#9fd0e0']
  round(r + 2, SAND[1])
  R(g, cx - r - 2, spring, w + 4, foot - spring, SAND[1])
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1 + i / 8),
      c = Math.cos(a),
      s = Math.sin(a)
    line(
      g,
      cx + c * (r + 0.5),
      spring + s * (r + 0.5),
      cx + c * (r + 1.5),
      spring + s * (r + 1.5),
      0.5,
      SAND[0],
    )
  }
  const frame = door ? GREEN[1] : '#fbf7ea'
  round(r, frame)
  R(g, cx - r, spring, w, foot - spring, frame)
  round(r - 1, glint)
  if (door) {
    R(g, cx - 0.5, spring - r + 1, 1, r, GREEN[1])
    for (const x of [cx - r + 1.5, cx + 1]) {
      R(g, x, spring + 2, r - 2.5, 7, glass)
      R(g, x, spring + 2, r - 2.5, 2, glint)
      R(g, x, spring + 11, r - 2.5, foot - spring - 13, '#3f7a5c')
      R(g, x, spring + 11, r - 2.5, 0.5, '#5f9a7a')
    }
    R(g, cx - 0.5, spring + 0.5, 1, foot - spring, GREEN[0])
    R(g, cx + 1.5, spring + 9.5, 1, 1, '#ffd75e')
    return
  }
  R(g, cx - r + 1, spring + 1, w - 2, foot - spring - 2, glass)
  R(g, cx - r + 1, spring + 1, w - 2, 2.5, glint)
  if (!lit) line(g, cx - r + 2.5, foot - 3, cx - 1.5, foot - 7, 0.5, '#d2ecf4')
  R(g, cx - 0.5, spring - r + 1, 1, foot - spring + r - 1, frame)
  R(g, cx - r - 2.5, foot, w + 5, 2, SAND[2])
  R(g, cx - r - 2.5, foot + 1.5, w + 5, 0.5, SAND[0])
}

/** A round clock. Without the time of day, in hours, it shows four o’clock. */
export function clock(g: Ctx, x: number, y: number, r: number, hours?: number) {
  disc(g, x, y, r + 1, r + 1, '#2b2e38')
  disc(g, x, y, r, r, '#fffdf4')
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    R(
      g,
      x + 0.25 + Math.cos(a) * (r - 1),
      y + 0.25 + Math.sin(a) * (r - 1),
      0.5,
      0.5,
      '#2b2e38',
    )
  }
  if (hours !== undefined) {
    for (const [turn, long, thick] of [
      [hours / 12, r * 0.5, 1],
      [hours % 1, r - 1.5, 0.5],
    ]) {
      const a = (turn - 0.25) * Math.PI * 2
      line(
        g,
        x + 0.25,
        y,
        x + 0.25 + Math.cos(a) * long,
        y + Math.sin(a) * long,
        thick,
        '#1c1c28',
      )
    }
    return
  }
  line(g, x + 0.25, y, x + 0.25, y - r + 2, 0.5, '#1c1c28')
  line(g, x + 0.25, y, x + r * 0.5, y + r * 0.3, 0.5, '#1c1c28')
}

/** The block in the middle, the wings, and how far the roofs reach over. */
const MIDDLE = 88,
  OVER = 6,
  WALL = 66,
  ROOF = 30,
  STEEP = 0.68

/** Where light falls out of the windows: from the left, and above the ground. */
export const STATION_WINDOWS: [number, number][] = [
  [18, 20],
  [28, 20],
  [60, 20],
  [88, 20],
  [116, 20],
  [148, 20],
  [160, 20],
  [62, 55],
  [88, 55],
  [114, 55],
]

/** The station as one sees it from the platforms. */
export function stationHouse(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const w = b.w * 8,
    W = w + OVER * 2,
    wing = (w - MIDDLE) / 2,
    gable = Math.round((MIDDLE / 2 + OVER) * STEEP),
    H = ROOF + gable + WALL + 6,
    [c, g] = mk(W, H),
    cx = W / 2,
    foot = H - 1,
    tiles = TILES[sn ? 'snow' : b.roof],
    shade = [tiles[3], tiles[0], tiles[1], tiles[3]],
    rim = sn ? '#fff' : '#f0e8d4'
  for (const s of [-1, 1]) {
    const x = s < 0 ? OVER : cx + MIDDLE / 2,
      base = foot - 3,
      high = 33,
      deep = 34,
      left = s < 0 ? x - 5 : x,
      top = base - high - deep
    bricks(g, x, base - high, wing, high)
    R(g, x, base - 5, wing, 5, SAND[0])
    R(g, x, base - 5, wing, 1, SAND[2])
    for (const at of [0.27, 0.74])
      arch(g, x + Math.round(wing * at), base - 8, 10, 18, lit)
    for (let j = 0; j < deep + 2; j += 0.5)
      for (let i = 0; i < wing + 5; i += 0.5)
        R(g, left + i, top + j, 0.5, 0.5, rpix(i, j, tiles))
    R(g, left, top, wing + 5, 2, tiles[2])
    R(g, left, top + deep + 1, wing + 5, 1, sn ? '#fff' : '#d5d0c4')
    R(g, left, top + deep + 2, wing + 5, 1.5, '#6c6a6b')
    R(g, x, top + deep + 3.5, wing, 2, 'rgba(40,20,25,.35)')
  }
  const x = cx - MIDDLE / 2,
    eave = foot - WALL,
    edge = (at: number) => eave - gable + Math.abs(at - cx) * STEEP,
    [front, q] = mk(MIDDLE, H)
  bricks(q, 0, 0, MIDDLE, H)
  for (let i = 0; i < MIDDLE; i += 0.5) q.clearRect(i, 0, 0.5, edge(x + i))
  put(g, front, x, 0)
  // Corners of sandstone
  for (let y = eave - 4; y < foot; y++) {
    const long = Math.floor((y - eave) / 5) % 2 ? 5 : 3.5,
      tone = SAND[(y - eave + 40) % 5 < 1 ? 0 : 1]
    R(g, x, y, long, 1, tone)
    R(g, x + MIDDLE - long, y, long, 1, tone)
  }
  R(g, x, foot - 5, MIDDLE, 5, SAND[0])
  R(g, x, foot - 5, MIDDLE, 1, SAND[2])
  R(g, x, eave - 1, MIDDLE, 2.5, SAND[1])
  R(g, x, eave + 1, MIDDLE, 0.5, SAND[0])
  arch(g, cx, foot, 16, 28, lit, true)
  for (const s of [-1, 1]) arch(g, cx + s * 28, foot - 8, 12, 20, lit)
  for (const s of [-1, 0, 1]) arch(g, cx + s * 26, foot - 48, 10, 15, lit)
  clock(g, cx, eave - 15, 7.5)
  const wide = MIDDLE + OVER * 2
  for (let i = 0; i < wide; i += 0.5) {
    const at = x - OVER + i,
      y = Math.floor(edge(at) * 2) / 2,
      west = i < wide / 2
    for (let j = 0; j < ROOF; j += 0.5)
      R(
        g,
        at,
        y - ROOF + j,
        0.5,
        0.5,
        rpix(west ? i : wide - i, j + 6, west ? tiles : shade),
      )
    R(g, at, y, 0.5, 2.5, rim)
    R(g, at, y + 2, 0.5, 1, '#a88a5c')
    if (i > OVER && i < MIDDLE + OVER)
      R(g, at, y + 3, 0.5, 2, 'rgba(40,20,25,.35)')
  }
  R(g, cx - 1, eave - gable - ROOF, 2, ROOF, tiles[2])
  for (const s of [-1, 1]) {
    const at = cx + s * 27 - 4,
      y = edge(at) - ROOF - 3
    R(g, at, y, 8, 16, '#8a4634')
    R(g, at + 5.5, y, 2.5, 16, '#5c332c')
    for (let j = 3; j < 16; j += 2) R(g, at, y + j, 8, 0.5, '#5c332c')
    R(g, at - 1, y, 10, 2.5, sn ? '#fff' : SAND[1])
  }
  return { c: outline(c, INK), ov: OVER }
}

const NAME = 'Mühlhausen'
/** How wide the board with this name is. */
const wideOf = (name: string) => Math.max(60, name.length * 5 + 10)

function board(g: Ctx, x: number, y: number, name: string) {
  const w = wideOf(name)
  R(g, x, y, w, 12, INK)
  R(g, x + 0.5, y + 0.5, w - 1, 11, '#fffbea')
  R(g, x + 1.5, y + 1.5, w - 3, 0.5, '#2b2e38')
  R(g, x + 1.5, y + 10, w - 3, 0.5, '#2b2e38')
  label(g, name, x + w / 2, y + 6.5, 7, '#2b2e38')
}

/** A board with a name on a wall, around `x`. */
export const nameplate = (g: Ctx, x: number, y: number, name: string) =>
  board(g, x - wideOf(name) / 2, y, name)

/** How wide the canopy is, and how high its edge hangs. */
const CANOPY = 176
const EDGE = 43

/** Where the bulbs hang along the canopy at Christmas, from its middle. */
export const CANOPY_LIGHTS = Array.from({ length: 11 }, (_, i) => i * 16 - 80)

/** The roof before the building on green iron posts, with the name on it. */
export function canopy(sn: boolean, advent: boolean, name = NAME) {
  const [c, g] = mk(CANOPY, 60)
  for (let i = 0; i < CANOPY; i += 0.5)
    for (let j = 0; j < 12; j += 0.5) {
      const k = hash(i * 2, j * 2, 4)
      R(
        g,
        i,
        j + 2,
        0.5,
        0.5,
        sn
          ? k < 0.06
            ? '#dbe6f2'
            : j > 10
              ? '#cfdcea'
              : SNOW
          : i % 8 < 0.5
            ? '#5f8f7e'
            : j < 1
              ? '#c3dcd2'
              : k < 0.06
                ? '#9cc0b2'
                : j > 9
                  ? '#75a392'
                  : '#86b2a2',
      )
    }
  R(g, 0, 14, CANOPY, 3, GREEN[1])
  R(g, 0, 14, CANOPY, 0.5, GREEN[2])
  for (let i = 0; i < CANOPY; i += 4) {
    R(g, i, 17, 3, 1, GREEN[1])
    R(g, i + 1, 18, 1, 1, GREEN[1])
  }
  for (const x of [3, 45, 127, 169]) {
    R(g, x, 17, 3, 43, GREEN[1])
    R(g, x, 17, 1, 43, GREEN[2])
    R(g, x - 1, 56, 5, 4, GREEN[1])
    R(g, x - 0.5, 24, 4, 1, GREEN[2])
    for (const s of [-1, 1])
      line(g, x + 1, 25, x + 1 + s * 6, 18.5, 1, GREEN[1])
  }
  const half = wideOf(name) / 2
  board(g, CANOPY / 2 - half, 10, name)
  if (advent)
    for (let x = 4; x < CANOPY - 2; x += 5)
      if (Math.abs(x - CANOPY / 2) > half + 2) bulb(g, x, 60 - EDGE, x % 10 < 5)
  return { c: outline(c, INK), dx: CANOPY / 2 + 1 }
}

/** A piece of roof over a platform: how wide, how deep, and how high it is. */
const PANE = { wide: 76, deep: 26, high: 34 }

/**
 * A piece of the glass roof over a platform with its post. One looks through it
 * at the train and the people below. It falls by `slope`, as the track does.
 */
export function platformRoof(sn: boolean, slope: number) {
  const { wide, deep, high } = PANE,
    half = Math.ceil((wide / 2) * Math.abs(slope)) + 1,
    [c, g] = mk(wide, half * 2 + deep + high),
    cx = wide / 2,
    foot = half * 2 + deep + high,
    // The rear edge of the glass at a place along it.
    rear = (x: number) =>
      foot - high - deep + Math.round((x - cx) * slope * 2) / 2
  for (let x = 0; x < wide; x += 0.5) {
    const y = rear(x)
    R(g, x, y, 0.5, deep, sn ? 'rgba(244,248,252,.5)' : 'rgba(190,226,236,.26)')
    // Steel between the panes, along both edges and in the middle.
    if (x % 19 < 1) R(g, x, y, 0.5, deep, 'rgba(66,74,84,.75)')
    R(g, x, y, 0.5, 1, '#6c757f')
    R(g, x, y + deep / 2, 0.5, 1, '#59626c')
    R(g, x, y + deep - 1.5, 0.5, 2.5, '#434b55')
    R(g, x, y + deep - 1.5, 0.5, 0.5, sn ? '#fff' : '#9aa4ae')
  }
  const top = foot - high - deep / 2
  R(g, cx - 1, top, 2.5, foot - top, '#434b55')
  R(g, cx - 1, top, 0.5, foot - top, '#8a949e')
  R(g, cx - 2, foot - 3, 4.5, 3, '#343b44')
  for (const s of [-1, 1])
    line(
      g,
      cx + s,
      foot - high + 8,
      cx + s * 9,
      rear(cx + s * 9) + deep,
      1,
      '#434b55',
    )
  return { c, dx: cx }
}

/** The board with the name of the station, and its size. */
export function stationSign(g: Ctx, sn: boolean, name = NAME) {
  const w = wideOf(name)
  for (const x of [7, w - 10]) {
    R(g, x, 11, 2, 23, GREEN[1])
    R(g, x, 11, 0.5, 23, GREEN[2])
  }
  board(g, 0, 1, name)
  if (sn) R(g, 0, 0, w, 1.5, '#fff')
  return [w, 34]
}

/** What stands on the platforms; each draws itself and returns its size. */
export const STATION: Record<string, Draw> = {
  station_lamp(g, _, sn) {
    R(g, 6, 8, 2, 38, GREEN[1])
    R(g, 6, 8, 0.5, 38, GREEN[2])
    R(g, 5, 42, 4, 4, GREEN[1])
    R(g, 4, 2.5, 6, 6, '#ffeeb0')
    R(g, 6.5, 2.5, 1, 6, GREEN[1])
    R(g, 3, 1, 8, 1.5, sn ? '#fff' : GREEN[1])
    R(g, 5, 0, 4, 1, sn ? '#fff' : GREEN[1])
    R(g, 4, 8, 6, 1, GREEN[1])
    return [14, 46]
  },
  station_clock(g, _, sn) {
    R(g, 7, 14, 2, 34, '#5f656e')
    R(g, 7, 14, 0.5, 34, '#9aa0a8')
    clock(g, 7.5, 7.5, 6.5)
    if (sn) R(g, 4, 0, 8, 1, '#fff')
    return [17, 48]
  },
  luggage_cart(g) {
    R(g, 0, 11, 26, 3, '#a87442')
    R(g, 0, 11, 26, 0.5, '#d8a868')
    R(g, 0, 3, 1.5, 9, GREEN[1])
    for (const x of [5, 20]) {
      disc(g, x, 16, 3, 3, INK)
      disc(g, x, 16, 1, 1, '#9aa0a8')
    }
    R(g, 4, 5, 9, 6, '#7a4a2c')
    R(g, 7, 4, 3, 1, '#4a2c1c')
    R(g, 14, 2, 9, 9, '#3f6a94')
    R(g, 14, 5, 9, 1, '#e8c896')
    return [26, 20]
  },
  /** The end of a siding: a red and white beam across the track on two struts of old rail. */
  buffer_stop(g, _, sn) {
    for (const y of [5, 19]) {
      R(g, 6, y, 9, 2, '#6b4a36')
      R(g, 6, y, 9, 0.5, '#9a7458')
      R(g, 3, y - 3, 4, 6, '#4a3a30')
    }
    R(g, 2, 1, 5, 24, INK)
    for (let y = 2; y < 24; y += 4)
      R(g, 3, y, 3, 4, (y / 2) % 4 ? '#c8402e' : '#f1ede2')
    R(g, 3, 2, 0.5, 22, 'rgba(255,255,255,.3)')
    if (sn) R(g, 2, 0, 5, 1.5, '#fff')
    return [16, 26]
  },
}

/** The middle of its track from end to end in metres, its side and its depth. */
export type Platform = NonNullable<World['platforms']>[number]

/** A platform begins so far from the middle of its track, in units. */
const NEAR = 11
/** So high is its edge, which one sees below it, in units. */
const FACE = 5
/** At its ends it falls to the ground over so many units. */
const RAMP = 24

/** Is this place in units on a platform? */
export function onPlatform(
  [x0, y0, x1, y1, side, depth]: Platform,
  x: number,
  y: number,
) {
  const a = x0 * 8,
    b = x1 * 8,
    middle = (y0 + ((y1 - y0) * (x - a)) / (b - a)) * 8,
    across = (y - middle) * side
  return x >= a && x < b && across >= NEAR && across < NEAR + FACE + depth * 8
}

/**
 * The colour of the platform at a point in units, or null beside it. People
 * walk on what is painted as its top, so its edge towards the viewer lies in
 * the gap beside the track.
 */
export function platformAt(
  [x0, y0, x1, y1, side, depth, island]: Platform,
  x: number,
  y: number,
  winter: boolean,
): Rgb | null {
  const a = x0 * 8,
    b = x1 * 8
  if (x < a || x >= b) return null
  const middle = (y0 + ((y1 - y0) * (x - a)) / (b - a)) * 8,
    deep = depth * 8,
    top =
      Math.round((side < 0 ? middle - NEAR - FACE - deep : middle + NEAR) * 2) /
      2,
    v = y - top,
    high =
      Math.round(FACE * 2 * Math.min(1, (x - a) / RAMP, (b - x) / RAMP)) / 2
  if (v < 0 || v >= deep + high + 1) return null
  if (v >= deep + high) return rgb('#5f544c')
  if (v >= deep)
    return rgb(v < deep + 0.5 ? '#6c6660' : x % 5 < 0.5 ? '#6f3a2c' : '#8f4d3a')
  // An island has a track on both sides, and so two edges.
  const e = island
      ? Math.min(deep - v - 0.5, v)
      : side < 0
        ? deep - v - 0.5
        : v,
    row = Math.floor(v / 4),
    i = x + (row % 2) * 4,
    k = hash(Math.floor(i / 8), row, 7)
  // The white line stays free, as people keep it swept.
  if (e < 2) return rgb('#dedad0')
  if (e >= 5.5 && e < 8.5)
    return rgb(Math.floor(x * 2) % 3 ? '#f4f1e6' : '#cfcabb')
  if (winter && noise(x, y, 9, 5) + e / deep / 3 > 0.55)
    return rgb(hash(x * 2, y * 2, 6) < 0.1 ? '#dbe6f2' : SNOW)
  const c =
    i % 8 < 0.5 || v % 4 < 0.5 ? '#8f7a6a' : k < 0.3 ? '#bba48f' : '#a8917e'
  return rgb(hash(x * 2, y * 2, 5) < 0.03 ? mix(c, '#5a5048', 0.25) : c)
}
