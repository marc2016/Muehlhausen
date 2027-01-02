// The fountain in front of the town hall of Unna: an octagonal basin of sandstone with two bowls
// above each other. Nobody had pictures of the real one, so its looks are invented.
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
  type SeasonName,
} from './art'

/** The water moves in so many pictures, each shown for `FLOW` milliseconds. */
export const FLOWS = 8
export const FLOW = 110

const WIDE = 82,
  TALL = 78,
  CX = 40,
  /** The middle of the water in the basin. */
  CY = 53,
  /** The water, in units to each side and up and down. */
  RX = 32,
  RY = 13.5,
  /** So high are the walls of the basin. */
  WALL = 7,
  DARK = '#3a3228'

export const STONE = ['#7d6f58', '#a39274', '#bfae8c', '#d8caa8', '#efe5c8'],
  WATER = ['#2c7fa6', '#3d9abf', '#58b3d2', '#86cfe3'],
  ICE = ['#a9c8dc', '#bcd7e7', '#d0e5f0', '#e8f4fa'],
  FOAM = '#f3fcff',
  SNOW = '#f8fbff'

/** How far out a place is in an octagon of this size, 1 at its edge. */
export const ring = (x: number, y: number, a: number, b: number) => {
  const u = Math.abs(x) / a,
    v = Math.abs(y) / b
  return Math.max(u, v, (u + v) / 1.38)
}

/** Fills an octagon around (cx, cy). */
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

/** The step around the basin, its walls with their blocks, and the rim. */
function basin(g: Ctx, sn: boolean) {
  const a = RX + 4,
    b = RY + 3
  octagon(g, CY + WALL + 2, a + 3.5, b + 2.5, () => STONE[1])
  octagon(g, CY + WALL + 0.5, a + 3.5, b + 2.5, (x, y, out) =>
    sn && out > 0.9
      ? SNOW
      : hash(x >> 2, y >> 1, 161) < 0.2
        ? STONE[2]
        : STONE[3],
  )
  for (let up = 0; up <= WALL; up += 0.5)
    octagon(g, CY + WALL - up, a, b, (x, y) => {
      if (y < 0) return null
      // The side to the left is in the light.
      const face = x < -a * 0.42 ? 2 : x > a * 0.42 ? 0 : 1,
        row = Math.floor(up / 3.5),
        block = (x + 100 + row * 4.5) % 9
      if (up % 3.5 < 0.5 || block < 0.5) return mix(STONE[face], DARK, 0.25)
      return hash(Math.floor((x + 100 + row * 4.5) / 9), row, 162) < 0.35
        ? mix(STONE[face], STONE[face + 1], 0.5)
        : STONE[face]
    })
  octagon(g, CY, a, b, (x, y, out) => {
    if (sn && noise(x * 2 + 200, y * 2 + 200, 9, 163) > 0.25) return SNOW
    if (out > 0.975) return y > 0 ? STONE[4] : STONE[3]
    return Math.abs(Math.atan2(y * 2.2, x) % 0.5236) < 0.03
      ? STONE[2]
      : STONE[3]
  })
  octagon(g, CY, RX + 0.5, RY + 0.5, () => STONE[0])
}

/** The water of the basin, with rings that run outwards, or its ice. */
function pool(g: Ctx, sn: boolean, beat: number) {
  const phase = beat / FLOWS
  octagon(g, CY + 0.5, RX, RY, (x, y, out) => {
    const grain = noise(x * 2 + 100, y * 4 + 100, 11, 164)
    if (sn)
      return grain > 0.62
        ? SNOW
        : ICE[Math.floor(grain * 3 + hash(x * 2, y * 2, 165) * 0.6)]
    // The wall in the south keeps its shade on the water, so it is darker there.
    const deep = y < -RY + 3.5 ? 0 : out > 0.8 ? 1 : 2
    let colour = WATER[Math.max(0, deep - (grain < 0.35 ? 1 : 0))]
    const wave = (out * 3.2 - phase + grain * 0.5 + 4) % 1
    if (wave < 0.13) colour = mix(colour, FOAM, 0.5 * (1.1 - out))
    if (hash(x * 2, y * 2 + beat * 31, 166) > 0.992) colour = FOAM
    return colour
  })
}

/** A round bowl of stone on its foot; `y` is the height of its water. */
function bowl(g: Ctx, y: number, r: number, foot: number, sn: boolean) {
  const flat = r * 0.34
  // The stem gets wider towards its foot.
  for (let v = y + flat; v < foot; v += 0.5) {
    const down = (v - y) / (foot - y),
      w = r * (0.16 + 0.12 * down ** 3)
    R(g, half(CX - w), v, half(w * 2), 0.5, STONE[1])
    R(g, half(CX - w), v, half(w * 0.7), 0.5, STONE[3])
    R(g, half(CX + w * 0.5), v, half(w * 0.5), 0.5, STONE[0])
  }
  for (let v = 0; v < r * 0.42; v += 0.5) {
    const k = Math.sqrt(1 - (v / (r * 0.5)) ** 2)
    disc(g, CX, y + 1 + v, r * k, flat * k, v < 1 ? STONE[2] : STONE[1])
  }
  disc(g, CX, y, r, flat, sn ? SNOW : STONE[4])
  disc(g, CX, y, r - 1.5, flat - 1, STONE[0])
  disc(g, CX, y + 0.5, r - 1.5, flat - 1, sn ? SNOW : WATER[2])
  if (!sn) disc(g, CX - r * 0.3, y, r * 0.35, flat * 0.3, WATER[3])
}

/** Water that runs over the rim of a bowl in threads, down to the next one. */
function curtain(
  g: Ctx,
  y: number,
  r: number,
  end: number,
  beat: number,
  sn: boolean,
) {
  const n = Math.round(r * 2.4)
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI,
      x = Math.cos(a) * (r + 0.5),
      top = y + Math.sin(a) * r * 0.34 + 0.5,
      fall = end - y
    if (sn) {
      // Icicles
      const long = 2 + hash(i, r, 167) * 5
      for (let v = 0; v < long; v += 0.5)
        R(
          g,
          half(CX + x),
          half(top + v),
          v < long / 2 ? 1 : 0.5,
          0.5,
          i % 2 ? '#dff0fa' : '#b4d3e6',
        )
      continue
    }
    for (let v = 0; v < fall; v += 0.5) {
      const at = (v * 2 - (beat * 16) / FLOWS + hash(i, r, 168) * 16 + 64) % 16
      if (at > 9 && i % 3) continue
      R(
        g,
        half(CX + x * (1 + (v / fall) * 0.12)),
        half(top + v),
        0.5,
        0.5,
        at < 4 ? FOAM : at < 9 ? '#bfe6f2' : '#8fcfe4',
      )
    }
  }
}

/** Where falling water meets water, it gets white. */
function foam(g: Ctx, y: number, r: number, beat: number) {
  for (let i = 0; i < r * 5; i++) {
    const a = hash(i, beat, 169) * Math.PI * 2,
      far = r * (0.95 + hash(i, beat, 170) * 0.22)
    R(
      g,
      half(CX + Math.cos(a) * far),
      half(y + Math.sin(a) * far * 0.36),
      i % 3 ? 1 : 1.5,
      0.5,
      i % 4 ? FOAM : '#cfeef7',
    )
  }
}

/** A thin jet from one point to another; drops run along the bow. */
export function bow(
  g: Ctx,
  [x0, y0]: readonly number[],
  [x1, y1]: readonly number[],
  high: number,
  beat: number,
) {
  const n = 44
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = x0 + (x1 - x0) * t,
      y = y0 + (y1 - y0) * t - 4 * high * t * (1 - t),
      drop = (i - (beat * 6) / FLOWS + 60) % 6
    if (drop > 4 && t > 0.35) continue
    R(
      g,
      half(x),
      half(y),
      0.5 + (drop < 2 ? 0.5 : 0),
      0.5,
      drop < 2 ? FOAM : '#a9dcec',
    )
  }
}

/** The jet at the top, which rises and falls back a little. */
function jet(g: Ctx, y: number, beat: number) {
  const high = 15 + Math.sin((beat / FLOWS) * Math.PI * 2) * 1
  for (let v = 0; v < high; v += 0.5)
    R(
      g,
      CX + 0.25,
      half(y - v),
      v > high - 3 ? 1 : 1.5,
      0.5,
      v % 2 ? FOAM : '#c6eaf5',
    )
  for (let i = 0; i < 26; i++) {
    const t = (i / 26 + beat / FLOWS) % 1,
      side = i % 2 ? 1 : -1,
      out = 2 + hash(i, 3, 171) * 4
    R(
      g,
      half(CX + 0.5 + side * out * t),
      half(y - high + t * t * (high - 1) - Math.sin(t * Math.PI) * 1.5),
      0.5,
      1,
      i % 3 ? FOAM : '#a9dcec',
    )
  }
}

/** The fountain at one moment. In winter its water is turned off, and ice and snow lie on it. */
export function fountain(
  season: SeasonName,
  beat: number,
): { c: Canvas; dx: number } {
  const [c, g] = mk(WIDE, TALL),
    sn = season === 'winter'
  basin(g, sn)
  pool(g, sn, beat)
  disc(g, CX, CY + 2, 5, 2, STONE[1])
  bowl(g, CY - 15, 15, CY + 3, sn)
  bowl(g, CY - 28, 7.5, CY - 14, sn)
  if (sn) disc(g, CX, CY - 29, 3, 2, SNOW)
  // Only the stone has an outline; around single drops it would be too dark.
  const solid = outline(c, DARK),
    [d, h] = mk(solid.w, solid.h)
  put(h, solid, 0, 0)
  h.translate(1, 1)
  if (!sn)
    for (const side of [-1, 1])
      bow(h, [CX + side * 25, CY - 7], [CX + side * 13, CY - 2], 11, beat)
  curtain(h, CY - 15, 15, CY + 1, beat, sn)
  curtain(h, CY - 28, 7.5, CY - 15, beat, sn)
  if (!sn) {
    foam(h, CY + 1, 16, beat)
    foam(h, CY - 15, 8, beat)
    jet(h, CY - 28, beat)
    for (const side of [-1, 1])
      bow(h, [CX + side * 25, CY + 8], [CX + side * 11, CY + 4], 13, beat)
  }
  return { c: d, dx: d.w / 2 }
}
