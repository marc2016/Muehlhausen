// Pixel art from the approved drafts, drawn in code: houses, trees, people and cars.
// All sizes are in units of an eighth of a metre. A unit has two by two pixels, so halves are
// allowed everywhere and give the fine detail.
import { PixelCanvas } from './pixels'

/** A drawing surface; w and h are its size in units. */
export type Canvas = HTMLCanvasElement & { w: number; h: number }
export type Ctx = CanvasRenderingContext2D
/** A colour as red, green and blue. */
export type Rgb = number[]
/** A sprite: dx is the distance from its left edge to the point it stands on. */
export interface Sprite {
  c: Canvas
  dx: number
}

export const raw = (w: number, h: number): [Canvas, Ctx] => {
  // In the worker that draws the ground there is no document.
  const c = (
    typeof document === 'undefined'
      ? new PixelCanvas()
      : document.createElement('canvas')
  ) as Canvas
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.imageSmoothingEnabled = false
  return [c, g]
}
export const mk = (w: number, h: number): [Canvas, Ctx] => {
  w = Math.ceil(w)
  h = Math.ceil(h)
  const [c, g] = raw(w * 2, h * 2)
  g.scale(2, 2)
  c.w = w
  c.h = h
  return [c, g]
}
export const put = (g: Ctx, c: Canvas, x: number, y: number) =>
  g.drawImage(c, x, y, c.w, c.h)
export const half = (v: number) => Math.floor(v * 2 + 1e-6) / 2
export const R = (
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
) => {
  g.fillStyle = c
  g.fillRect(half(x), half(y), half(w), half(h))
}
const COLOURS = new Map<string, Rgb>()
const tone = (c: string) => {
  let v = COLOURS.get(c)
  if (!v) COLOURS.set(c, (v = rgb(c)))
  return v
}
// Fill a box pixel by pixel; f gets whole pixels from the corner and returns a colour or null.
export function pixels(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  f: (x: number, y: number) => string | null,
) {
  w = Math.round(w * 2)
  h = Math.round(h * 2)
  if (w < 1 || h < 1) return
  const [c, q] = raw(w, h),
    id = q.createImageData(w, h),
    D = id.data
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = f(i, j)
      if (k) {
        const v = tone(k),
          o = (j * w + i) * 4
        D[o] = v[0]
        D[o + 1] = v[1]
        D[o + 2] = v[2]
        D[o + 3] = 255
      }
    }
  q.putImageData(id, 0, 0)
  g.drawImage(c, half(x), half(y), w / 2, h / 2)
}
export const mix = (a: string, b: string, t: number) => {
  const p = tone(a),
    q = tone(b)
  return (
    '#' +
    p
      .map((v, i) =>
        Math.round(v + (q[i] - v) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
export const hash = (x: number, y: number, s = 0) => {
  let n =
    Math.imul(x | 0, 374761393) +
    Math.imul(y | 0, 668265263) +
    Math.imul(s | 0, 69069)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export const noise = (x: number, y: number, k: number, s = 0) => {
  x /= k
  y /= k
  const a = Math.floor(x),
    b = Math.floor(y),
    f = (t: number) => t * t * (3 - 2 * t),
    u = f(x - a),
    v = f(y - b)
  const L = (p: number, q: number, t: number) => p + (q - p) * t
  return L(
    L(hash(a, b, s), hash(a + 1, b, s), u),
    L(hash(a, b + 1, s), hash(a + 1, b + 1, s), u),
    v,
  )
}
export const rgb = (h: string) =>
  h.length < 7
    ? [1, 2, 3].map((i) => parseInt(h[i] + h[i], 16))
    : [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
export function line(
  g: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  w: number,
  c: string,
) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2
  for (let i = 0; i <= n; i++)
    R(
      g,
      Math.round((x0 + ((x1 - x0) * i) / n) * 2) / 2,
      Math.round((y0 + ((y1 - y0) * i) / n) * 2) / 2,
      w,
      w,
      c,
    )
}
export function disc(
  g: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  c: string,
) {
  for (let y = -ry; y < ry + 1; y += 0.5) {
    const t = (y - 0.25) / (ry + 0.5),
      w = Math.round(2 * (rx + 0.5) * Math.sqrt(Math.max(0, 1 - t * t))) / 2
    if (w) R(g, cx + 0.5 - w, cy + y, 2 * w, 0.5, c)
  }
}
/** The same picture, with left and right exchanged. */
export const mirrored = (c: Canvas) => {
  const [m, g] = mk(c.w, c.h)
  g.scale(-1, 1)
  put(g, c, -c.w, 0)
  return m
}
export function outline(c: Canvas, col = '#3a2118') {
  const w = c.width,
    h = c.height,
    [o, g] = mk(c.w + 2, c.h + 2),
    W = o.width,
    d = c.getContext('2d')!.getImageData(0, 0, w, h).data,
    [t, q] = raw(W, o.height),
    id = q.createImageData(W, o.height),
    k =
      col[0] === '#'
        ? [...rgb(col), 255]
        : col.match(/[\d.]+/g)!.map((v, i) => (i === 3 ? +v * 255 : +v)),
    // Written out, because it runs for every picture: what is solid, with an empty border.
    S = w + 4,
    solid = new Uint8Array(S * (h + 4)),
    D = id.data
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 40) solid[(y + 2) * S + x + 2] = 1
  for (let y = 1; y < h + 3; y++)
    for (let x = 1; x < w + 3; x++) {
      const i = y * S + x
      if (
        solid[i] ||
        !(solid[i - 1] | solid[i + 1] | solid[i - S] | solid[i + S])
      )
        continue
      const o = (y * W + x) * 4
      D[o] = k[0]
      D[o + 1] = k[1]
      D[o + 2] = k[2]
      D[o + 3] = k[3]
    }
  q.putImageData(id, 0, 0)
  g.drawImage(t, 0, 0, o.w, o.h)
  put(g, c, 1, 1)
  return o
}
const FONT: Record<string, string> = {
  M: '101111111101101',
  U: '101101101101111',
  Ü: '101000101101111',
  H: '101101111101101',
  L: '100100100100111',
  A: '010101111101101',
  S: '111100111001111',
  E: '111100110100111',
  N: '111101101101101',
  G: '111100101101111',
  T: '111010010010010',
  O: '111101101101111',
  F: '111100110100100',
}
/** The four seasons of the calendar. */
export type YearSeason = 'fruehling' | 'sommer' | 'herbst' | 'winter'
/** What the village looks like: `winter` has snow, and `kahl` is winter without it. */
export type SeasonName = YearSeason | 'kahl'

/** The season of the calendar that a look belongs to. */
export const ofYear = (season: SeasonName): YearSeason =>
  season === 'kahl' ? 'winter' : season
/** Is it winter, with snow or without? */
export const wintry = (season: SeasonName) => ofYear(season) === 'winter'
export interface Season {
  /** The name shown to the player. */
  n: string
  /** Grass, leaves (none in winter), flowers and paths. */
  g: string[]
  leaf: string[][] | null
  fl: string[] | null
  path: string[]
}

export const SEASONS: Record<SeasonName, Season> = {
  fruehling: {
    n: 'Frühling',
    g: ['#6fb544', '#7ec24c', '#94d35a', '#4f9438'],
    leaf: [
      ['#3f8a35', '#58a83c', '#7cc64a', '#a8e066'],
      ['#c96a94', '#e58fb0', '#f6b6cb', '#ffe0ea'],
    ],
    fl: ['#fff', '#ffe14d', '#f08ac0', '#8fa5ff'],
    path: ['#d9b06a', '#c99a55', '#ecca8a', '#a5763d'],
  },
  sommer: {
    n: 'Sommer',
    g: ['#55a53a', '#64b341', '#7cc64c', '#3c8430'],
    leaf: [
      ['#246b34', '#35863a', '#51a542', '#82c84f'],
      ['#2e7836', '#44963b', '#66b445', '#9cd658'],
    ],
    fl: ['#ff5a47', '#ffd23c', '#fff', '#5a7cf0'],
    path: ['#dcb673', '#cda05c', '#efd197', '#a87a42'],
  },
  herbst: {
    n: 'Herbst',
    g: ['#a8963c', '#b7a545', '#cdb956', '#7f7030'],
    leaf: [
      ['#9c3b1e', '#c9561f', '#ea8429', '#ffb845'],
      ['#a8671a', '#d2912a', '#edb93b', '#ffe06a'],
    ],
    fl: ['#e2702a', '#c94420', '#f2b93a', '#8c4a9c'],
    path: ['#c79a5c', '#b5864a', '#dcb377', '#8d6233'],
  },
  winter: {
    n: 'Winter',
    g: ['#dfeaf6', '#eaf2fb', '#fbfdff', '#b7cbe2'],
    leaf: null,
    fl: null,
    path: ['#c9cfdb', '#b6bfd0', '#e2e8f1', '#8d9ab2'],
  },
  kahl: {
    n: 'Winter',
    // The grass has faded, but one still sees that it is a meadow.
    g: ['#a29e73', '#ada97e', '#bcb78f', '#85825c'],
    leaf: null,
    fl: null,
    path: ['#a98a62', '#987a54', '#bda079', '#775c40'],
  },
}

/* Bäume */

/** Which tuft of leaves is in front at each pixel, and the light within it. */
export interface Tufts {
  /** The number of the tuft, or -1 where there is none. */
  of: Int32Array
  shade: Float32Array
  /** The light on each tuft, as `lit` said. */
  light: number[]
}

/** A tuft around its middle: the light at each pixel, from -reach on, or NaN beside it. */
interface Tuft {
  reach: number
  wide: number
  shade: Float32Array
}
const SHAPES = 24
const shapes = new Map<number, Tuft[]>()

function shapesOf(size: number): Tuft[] {
  let list = shapes.get(size)
  if (list) return list
  list = Array.from({ length: SHAPES }, (_, i) => {
    const r = size * (0.72 + hash(i, 1, 33) * 0.3),
      turn = hash(i, 2, 34) * 6.28,
      reach = Math.ceil(r * 1.2),
      wide = reach * 2,
      shade = new Float32Array(wide * wide).fill(NaN)
    for (let y = 0; y < wide; y++)
      for (let x = 0; x < wide; x++) {
        const dx = (x + 0.5 - reach) / r,
          dy = (y + 0.5 - reach) / (r * 0.85),
          d = Math.hypot(dx, dy),
          // The tips of single leaves stick out.
          leaf = Math.cos(Math.atan2(dy, dx) * 5 + turn),
          edge = 0.92 + leaf * 0.2
        if (d > edge) continue
        // Light falls from the top left; between the leaves it is a little darker.
        shade[y * wide + x] =
          -dy * 0.3 -
          dx * 0.12 +
          (d > edge - 0.3 ? (dy > 0.1 ? -0.16 : 0.1) : 0) +
          (d > 0.35 && leaf < -0.55 ? -0.13 : 0)
      }
    return { reach, wide, shade }
  })
  shapes.set(size, list)
  return list
}

/**
 * Lays tufts of leaves over a box, all measures in pixels. The lower ones hang over
 * those above them. They depend only on the place, so boxes side by side fit together.
 * `lit` tells how much light a tuft gets, or null where none grows.
 */
export function tufts(
  x0: number,
  y0: number,
  w: number,
  h: number,
  size: number,
  seed: number,
  lit: (x: number, y: number) => number | null = () => 0,
): Tufts {
  const of = new Int32Array(w * h).fill(-1),
    shade = new Float32Array(w * h),
    light: number[] = [],
    list = shapesOf(size),
    down = size * 0.62,
    rim = Math.ceil(size * 1.4) + 1
  for (
    let row = Math.floor((y0 - rim) / down) - 1;
    row * down < y0 + h + rim;
    row++
  )
    for (
      let col = Math.floor((x0 - rim) / size) - 1;
      col * size < x0 + w + rim;
      col++
    ) {
      const cx = Math.round(
          (col + (row & 1) / 2 + (hash(col, row, seed + 31) - 0.5) * 0.7) *
            size,
        ),
        cy = Math.round((row + (hash(row, col, seed + 32) - 0.5) * 0.8) * down),
        l = lit(cx, cy)
      if (l === null) continue
      const tuft = list[Math.floor(hash(col, row, seed + 33) * SHAPES)],
        left = cx - tuft.reach,
        top = cy - tuft.reach,
        n = light.push(l) - 1
      for (
        let y = Math.max(y0, top);
        y < Math.min(y0 + h, top + tuft.wide);
        y++
      )
        for (
          let x = Math.max(x0, left);
          x < Math.min(x0 + w, left + tuft.wide);
          x++
        ) {
          const value = tuft.shade[(y - top) * tuft.wide + x - left]
          if (Number.isNaN(value)) continue
          const o = (y - y0) * w + x - x0
          of[o] = n
          shade[o] = value
        }
    }
  return { of, shade, light }
}

/** A crown or a bush: balls of leaves, each given by its middle and its radius. */
export function blob(
  w: number,
  h: number,
  cs: number[][],
  p: string[],
  seed: number,
) {
  const [c, g] = mk(w, h),
    sh = [
      mix(p[0], '#102018', 0.38),
      mix(p[0], '#102018', 0.12),
      mix(p[0], p[1], 0.45),
      p[1],
      mix(p[1], p[2], 0.5),
      p[2],
      mix(p[2], p[3], 0.55),
      p[3],
    ],
    top = Math.min(...cs.map(([, y, r]) => y - r)),
    tall = Math.max(...cs.map(([, y, r]) => y + r)) - top,
    // Small bushes have smaller tufts than large trees.
    size = Math.round(
      Math.max(4, Math.min(9, 3 + Math.max(...cs.map((b) => b[2])) * 0.36)),
    ),
    W = c.width,
    lightAt = (X: number, Y: number) => {
      let light: number | null = null
      for (const [cx, cy, r] of cs) {
        // Tufts reach out from where they grow, so that they end further in.
        const inner = r - size * 0.3,
          dx = (X / 2 - cx) / inner,
          dy = (Y / 2 - cy) / inner,
          q = 1 - dx * dx - dy * dy
        if (q <= 0) continue
        const l = (-dx * 0.45 - dy * 0.85) * 0.5 + q * 0.12
        if (light === null || l > light) light = l
      }
      return light === null
        ? null
        : light +
            (0.42 - (Y / 2 - top) / tall) * 0.42 +
            (noise(X, Y, 15, seed + 9) - 0.5) * 0.4
    },
    { of, shade, light } = tufts(0, 0, W, c.height, size, seed, lightAt)
  pixels(g, 0, 0, w, h, (X, Y) => {
    const o = Y * W + X,
      n = of[o]
    if (n < 0) return null
    const l = light[n] + shade[o] + (hash(X, Y, seed + 3) - 0.5) * 0.1
    return sh[Math.max(0, Math.min(7, Math.round((l + 0.52) * 6.2)))]
  })
  return c
}

/** How a trunk is coloured: the bark, its lit side and its dark side. */
export type Bark = readonly [main: string, light: string, dark: string]

/** A trunk with furrows in its bark, roots at its foot and the shade of the crown at its top. */
export function trunk(
  g: Ctx,
  mid: number,
  top: number,
  foot: number,
  wide: number,
  [main, light, dark]: Bark,
  seed: number,
  { smooth = false, shaded = true } = {},
) {
  const x = mid - wide / 2 - 5,
    deep = mix(dark, '#181018', 0.35),
    tones = [deep, dark, main, mix(main, light, 0.5), light]
  pixels(g, x, top, wide + 10, foot - top, (X, Y) => {
    const fromFoot = foot - top - Y / 2,
      near = Math.max(0, 6 - fromFoot),
      side = (X / 2 + 0.25 - 5 - wide / 2) / (wide / 2),
      // Roots run out into the grass, never the same on both sides.
      root = near * near * (0.012 + hash(seed, side < 0 ? 1 : 2, 40) * 0.018),
      wave = (noise(3, Y, 13, seed + 41) - 0.5) * 0.16,
      s = (side + wave) / (1 + root * (6 / wide) * 1.6)
    if (Math.abs(s) > 1) return null
    // Furrows wind upwards and part again.
    const lane = X + (noise(X, Y, 9, seed + 42) - 0.5) * 6,
      furrow = smooth ? 0 : noise(lane * 2.6, Y, 5, seed + 43),
      l =
        2.5 -
        s * 1.5 -
        Math.max(0, s - 0.5) * 1.2 +
        (smooth
          ? (noise(X, Y, 6, seed + 44) - 0.5) * 1.3
          : furrow < 0.34
            ? -1.3
            : furrow > 0.68
              ? 0.8
              : 0) -
        (shaded && Y < 14 ? (14 - Y) / 6 : 0)
    return tones[Math.max(0, Math.min(4, Math.round(l)))]
  })
}

/** Bare branches with snow on them. The trunk ends at `top`; `rise` goes from 0 for wide to 1 for upright. */
export function branches(
  g: Ctx,
  w: number,
  [wide, top]: readonly [width: number, top: number],
  bark: Bark,
  rise: number,
  seed: number,
  snow: boolean,
) {
  const twig = mix(bark[0], '#9a7a68', 0.35)
  const grow = (x: number, y: number, a: number, l: number, w: number) => {
    const X = x + Math.cos(a) * l,
      Y = y + Math.sin(a) * l
    line(g, x, y, X, Y, w, w > 1.5 ? bark[0] : twig)
    if (w > 2) line(g, x, y, X, Y, 0.5, bark[1])
    if (snow && Math.abs(Math.cos(a)) > 0.35)
      for (let i = 0; i < l; i += 1.5)
        R(
          g,
          x + Math.cos(a) * i,
          y + Math.sin(a) * i - 0.5,
          1.5,
          0.5,
          '#f4f9ff',
        )
    if (l < 4) return
    const spread = 0.62 - rise * 0.3,
      next = w > 1 ? w * 0.68 : 0.5
    grow(X, Y, a - spread * (0.7 + hash(l * 9, x, seed) * 0.6), l * 0.74, next)
    grow(X, Y, a + spread * (0.7 + hash(x, l * 9, seed) * 0.6), l * 0.72, next)
  }
  const mid = w / 2,
    tall = top - 4,
    up = -Math.PI / 2
  // The branches of a crown get shorter by about a quarter each time.
  line(
    g,
    mid - wide / 4,
    top + 4,
    mid - wide / 4,
    top * 0.55,
    wide / 2,
    bark[0],
  )
  grow(mid, top * 0.6, up, tall * 0.18, wide * 0.36)
  const levels = rise === 1 ? 6 : 3
  for (let i = 0; i < levels; i++)
    for (const side of [-1, 1]) {
      const lean = 1.15 - rise * 0.72 - i * 0.12,
        y = top + 1 - (i * top * 0.42) / levels - (side > 0 ? 2 : 0)
      grow(
        mid,
        y,
        up + side * Math.max(0.2, lean),
        Math.min(tall * 0.27, w * 0.23) * (1 - i * 0.08),
        wide * 0.3,
      )
    }
}

/** A spruce: tiers of boughs that hang over each other. */
function spruce(season: SeasonName, seed: number): Canvas {
  const [c, g] = mk(58, 74),
    snow = season === 'winter',
    p = snow
      ? ['#163a34', '#20493f', '#2f6052', '#467a66', '#6b9a84']
      : ['#123c34', '#1b4f3e', '#286748', '#3c8552', '#66ab61'],
    tiers = 7
  trunk(g, 29, 60, 73, 5, ['#6b4a34', '#8b6549', '#46301f'], seed)
  // From the bottom up, so that each tier hangs over the one below it.
  for (let i = tiers - 1; i >= 0; i--) {
    const y0 = 1.5 + i * 7.9,
      wide = 9 + i * 6.6 + (hash(i, seed, 47) - 0.5) * 3
    pixels(g, 0, y0, 58, 17, (X, Y) => {
      const d = X + 0.5 - 58,
        t = Math.abs(d) / wide,
        // Each bough ends in a tip and droops a little.
        bough = 7 + (i % 2),
        k = Math.floor((d + i * 4 + 200) / bough),
        u = (d + i * 4 + 200) / bough - k - 0.5,
        high = t * (13 + i * 0.6),
        low =
          20 +
          i * 0.7 -
          t * t * 4 +
          (hash(k, i, seed + 48) - Math.abs(u) * 2) * 4
      if (t > 1 || Y < high || Y > low) return null
      const depth = (Y - high) / (low - high + 1)
      if (snow) {
        const lies = 0.42 + (noise(X, i * 9, 6, seed + 49) - 0.5) * 0.7
        if (depth < lies) return depth > lies - 0.16 ? '#cbdcec' : '#ffffff'
      }
      const l =
        3.6 -
        depth * 3.1 -
        (d / wide) * 0.8 -
        Math.abs(u) * 1.1 +
        // Needles point down and out.
        ((X * (d < 0 ? 1 : -1) + Y * 2 + 400) % 5 < 2 ? 0.45 : -0.2) +
        (hash(X, Y, seed) - 0.5) * 0.5
      return p[Math.max(0, Math.min(4, Math.round(l)))]
    })
  }
  return outline(c, '#122b26')
}

export function tree(season: SeasonName, kind: string, seed: number): Canvas {
  const S = SEASONS[season],
    [c, g] = mk(58, 74)
  if (kind === 'tanne') return spruce(season, seed)
  const birch = kind === 'birke',
    bark: Bark = birch
      ? ['#d9d6cc', '#f4f2ea', '#a9a59a']
      : ['#76503a', '#987055', '#523626']
  const tr = (w: number, top: number, shaded = true) => {
    trunk(g, 29, top, 73, w, bark, seed, { smooth: birch, shaded })
    if (!birch) return
    for (let i = 0; i < 13; i++) {
      const y = top + 2 + i * 3.1 + hash(seed, i, 49)
      if (y > 70) break
      R(
        g,
        half(27 + hash(i, seed, 50) * 2.5),
        half(y),
        1 + hash(i, 7, seed),
        i % 4 ? 0.5 : 1,
        '#4a4640',
      )
    }
  }
  if (kind === 'kopfweide') {
    // A pollard willow: a thick trunk with a knotty head, from which the shoots rise
    const wood = ['#6b5644', '#8c745c', '#4c3b2e']
    for (let y = 34; y < 73; y++) {
      const w =
        6 + Math.sin(y * 0.4 + seed) * 0.5 + (y > 66 ? (y - 66) * 0.6 : 0)
      R(g, 29 - w, y, w * 2, 1, wood[0])
      for (let x = -w; x < w; x += 1.5)
        R(
          g,
          29 + x,
          y,
          0.5,
          1,
          wood[hash((x + seed) | 0, y >> 2, 5) < 0.55 ? 2 : 1],
        )
      R(g, 29 - w, y, 1, 1, wood[1])
    }
    const shoots = wintry(season) ? '#a5793f' : '#7f8a3c'
    for (let i = 0; i < 26; i++) {
      const a = -Math.PI * (0.1 + (0.8 * (i + 0.5)) / 26),
        l = 17 + hash(i, seed, 6) * 12
      line(
        g,
        29 + Math.cos(a) * 6,
        32 + Math.sin(a) * 3,
        29 + Math.cos(a) * l * 0.95,
        32 + Math.sin(a) * l,
        0.5,
        shoots,
      )
    }
    if (S.leaf) {
      const p =
        season === 'herbst'
          ? ['#8f8430', '#b3a53c', '#d2c650', '#eee07a']
          : season === 'fruehling'
            ? ['#7f9c3a', '#a3bf4a', '#c5dc62', '#e2f08a']
            : ['#4c7f3c', '#6a9e4a', '#8fbf5e', '#bcdc82']
      const thin = season === 'fruehling' ? 0.45 : 0.85
      for (let i = 0; i < 420; i++) {
        const a = -Math.PI * (0.04 + 0.92 * hash(i, seed, 7)),
          l = 7 + Math.sqrt(hash(seed, i, 8)) * 20
        if (hash(i, 3, seed) > thin) continue
        const x = 29 + Math.cos(a) * l,
          y = 32 + Math.sin(a) * l * 1.05
        R(
          g,
          half(x),
          half(y),
          1.5,
          2,
          p[
            (hash(i, 9, seed) * 2 +
              (Math.cos(a) < 0 ? 1 : 0) +
              (l > 22 ? 1 : 0)) |
              0
          ],
        )
      }
    }
    for (const [x, y, w] of [
      [23, 34, 4],
      [29, 32, 5],
      [35, 34, 4],
      [27, 37, 4],
      [33, 37, 4],
    ]) {
      disc(g, x, y, w, w * 0.8, wood[0])
      disc(g, x - 1, y - 1, w * 0.6, w * 0.4, wood[1])
    }
    if (season === 'winter') R(g, 23, 28.5, 12, 1.5, '#fff')
    return outline(c, '#33291f')
  }
  if (kind === 'efeu') {
    // Ivy keeps its leaves in winter.
    const t = tree(season, 'laub', seed),
      q = t.getContext('2d')!,
      p = ['#1f4a2c', '#2f6a38', '#4a8a45']
    for (let i = 0; i < 130; i++) {
      const y = 44 + hash(i, seed, 11) * 27,
        x = 25 + hash(seed, i, 12) * 10
      R(q, half(x), half(y), 1.5, 1.5, p[(hash(i, 4, seed) * 3) | 0])
    }
    return t
  }
  if (wintry(season)) {
    const thick = birch ? 4.5 : kind === 'weide' ? 10 : 7,
      top = kind === 'weide' ? 40 : 44
    tr(thick, top, false)
    branches(
      g,
      58,
      [thick, top],
      birch ? ['#8f7f76', '#d9d6cc', '#5d504a'] : bark,
      birch ? 0.75 : 0.3,
      seed,
      season === 'winter',
    )
    return outline(c, birch ? '#4a3d38' : '#3f2a26')
  }
  const p =
    kind === 'birke' && season !== 'herbst'
      ? ['#4f8a35', '#6da843', '#93c556', '#c4e27a']
      : // Winter has no leaves; its trees were drawn above.
        S.leaf![kind === 'bluete' ? 1 : kind === 'gelb' ? 1 : 0]
  if (birch) {
    tr(4.5, 30)
    put(
      g,
      blob(
        58,
        58,
        [
          [29, 15, 12],
          [22, 27, 11],
          [37, 26, 11],
          [29, 38, 12],
          [20, 42, 8],
          [38, 42, 8],
        ],
        p,
        seed,
      ),
      0,
      0,
    )
    return outline(c, '#2c4a26')
  }
  if (kind === 'weide') {
    tr(12, 34)
    put(
      g,
      blob(
        58,
        50,
        [
          [29, 18, 15],
          [15, 24, 11],
          [43, 24, 11],
          [21, 14, 11],
          [37, 14, 11],
        ],
        p,
        seed,
      ),
      0,
      7,
    )
    return outline(c, '#22331c')
  }
  tr(8, 46)
  put(
    g,
    blob(
      58,
      60,
      [
        [29, 17, 15],
        [16, 26, 13],
        [42, 26, 13],
        [29, 34, 16],
        [18, 38, 11],
        [40, 38, 11],
      ],
      p,
      seed,
    ),
    0,
    0,
  )
  return outline(
    c,
    season === 'herbst' ? '#4d2415' : kind === 'bluete' ? '#6b2f4c' : '#1c3a22',
  )
}
/** One light of a chain. */
export function bulb(g: Ctx, x: number, y: number, bright: boolean) {
  R(
    g,
    x - 1,
    y - 1,
    3,
    3,
    bright ? 'rgba(255,214,110,.45)' : 'rgba(255,214,110,.2)',
  )
  R(g, x, y, 1, 1, bright ? '#fffbe6' : '#ffd873')
}
/** A fir of the gardens with a chain of lights. */
export function litFir(season: SeasonName, seed: number, phase: number) {
  const c = tree(season, 'tanne', seed),
    g = c.getContext('2d')!
  for (let i = 0; i < 5; i++) {
    const hw = 6 + i * 4
    for (let k = 0; k <= i + 2; k++) {
      const u = k / (i + 2)
      bulb(
        g,
        half(30 - hw + 2 * hw * u),
        half(12 + i * 11 + Math.sin(u * Math.PI) * 4),
        (k + i) % 2 === phase,
      )
    }
  }
  return c
}
/** The Christmas tree of the village, twelve metres high. */
export function christmasTree(sn: boolean, phase: number) {
  const W = 78,
    [c, g] = mk(W, 112),
    cx = W / 2
  R(g, cx - 4, 98, 8, 13, '#6b3f22')
  R(g, cx - 4, 98, 2, 13, '#8a5631')
  const p = sn
    ? ['#1f4a3c', '#2c6350', '#4d8468', '#f4f9ff']
    : ['#1d5240', '#2a6b4a', '#3b8652', '#5aa65c']
  for (let i = 0; i < 8; i++) {
    const y0 = 9 + i * 11,
      hw = 8 + i * 4
    pixels(g, 0, y0, W, 18, (X: number, Y: number) => {
      const d = Math.abs(X + 0.5 - W),
        n = hash(X >> 1, Y >> 2, i * 7)
      if (d > (hw * 2 * (Y + 4)) / 38 || Y > 31 + n * 4 - (d % 9 < 2 ? 4 : 0))
        return null
      const l =
        (Y < 5 ? 2.5 : Y < 14 ? 1.7 : Y < 25 ? 0.9 : 0.1) +
        (X < W ? 0.35 : -0.4) +
        (hash(X, Y, 3) - 0.5) * 0.8
      return p[Math.max(0, Math.min(3, Math.round(l)))]
    })
  }
  const balls = ['#d2322a', '#f2c14a', '#d2322a', '#e9edf2']
  for (let i = 0; i < 8; i++) {
    const hw = 4 + i * 4
    for (let k = 0; k <= i + 2; k++) {
      const u = k / (i + 2),
        x = half(cx - hw + 2 * hw * u),
        y = half(19 + i * 11 + Math.sin(u * Math.PI) * 5)
      bulb(g, x, y, (k + i) % 2 === phase)
      if (k && (k + i) % 2) {
        disc(g, x + 2, y + 5, 1.5, 1.5, balls[(k * 3 + i) % 4])
        R(g, x + 1.5, y + 4, 0.5, 0.5, '#fff')
      }
    }
  }
  // The star at the top
  for (const [x, y, w, h] of [
    [-1, 0, 2, 12],
    [-5, 4, 10, 3],
    [-3, 3, 6, 6],
  ])
    R(g, cx + x, y, w, h, phase ? '#ffe27a' : '#ffd23c')
  R(g, cx - 1, 4, 2, 3, '#fffbe6')
  return outline(c, '#17332c')
}
export function streetLamp(sn: boolean) {
  const [c, g] = mk(11, 38)
  R(g, 4, 12, 3, 24, '#3a4454')
  R(g, 4, 12, 1, 24, '#6a7890')
  R(g, 2, 35, 7, 3, '#3a4454')
  R(g, 2, 3, 7, 9, '#3a4454')
  R(g, 3, 4, 5, 7, '#cfe0e4')
  R(g, 1, 2, 9, 2, sn ? '#fff' : '#566276')
  R(g, 4, 0, 3, 2, '#566276')
  return outline(c, '#1c2230')
}
/** Snow in the light from the top left, from its shadow to where the sun hits it. */
const POWDER = [
  '#7f99bd',
  '#9db4d1',
  '#bccfe4',
  '#d9e6f3',
  '#f0f6fd',
  '#ffffff',
]

/** The tone of snow whose surface leans so far to the right and down, from -1 to 1. */
function powder(dx: number, dy: number, X: number, Y: number, seed: number) {
  const light = 2.9 - dx * 1.5 - dy * 2.3 + (noise(X, Y, 5, seed) - 0.5) * 1.7
  // Neighbouring tones mix only where they meet.
  return POWDER[
    Math.max(0, Math.min(5, Math.round(light + (hash(X, Y, seed) - 0.5) * 0.5)))
  ]
}

/** Heaps of snow; each has a middle at its foot, half a width and a height. */
export function snowHeap(
  g: Ctx,
  w: number,
  h: number,
  heaps: readonly (readonly [x: number, y: number, r: number, tall: number])[],
  seed: number,
) {
  for (const [i, [cx, cy, r, tall]] of heaps.entries()) {
    const s = seed * 7 + i
    // Its shadow falls to the bottom right.
    g.fillStyle = 'rgba(48,66,108,.26)'
    for (let v = -1; v < 2.5; v += 0.5) {
      const q = half((r + 1) * Math.sqrt(1 - ((v - 0.5) / 2.2) ** 2 || 0))
      if (q > 0) g.fillRect(cx + 1 - q, cy + v, q * 2, 0.5)
    }
    pixels(g, 0, 0, w, h, (X, Y) => {
      const dx = (X / 2 + 0.25 - cx) / r,
        up = cy - Y / 2 - 0.25,
        // The foot is round, too, but much flatter than the top.
        dy = up > 0 ? -up / tall : -up / 2.6,
        rough = (noise(X, Y, 4, s) - 0.5) * 0.5,
        d = dx * dx + dy * dy + rough
      if (d > 1) return null
      const low = up < 0.6 || d > 0.88
      return low && dy > -0.75 && (dx > -0.4 || up < 0.6)
        ? POWDER[up < 0 ? 0 : 1]
        : powder(dx, (up > 0 ? 1 - up / tall : 1) * 1.7 - 1, X, Y, s)
    })
    // Clods that rolled down
    for (let k = 0; k < r * 0.6; k++) {
      const a = hash(k, s, 21) * 2 - 1,
        x = half(cx + a * (r + 2.5)),
        y = half(cy + 1.5 + hash(s, k, 22) * 3 * (1 - a * a))
      R(g, x, y, 1.5, 1, '#eef5fc')
      R(g, x, y + 1, 1.5, 0.5, POWDER[0])
    }
  }
}

export function bush(season: SeasonName, seed: number) {
  const S = SEASONS[season],
    winter = season === 'winter',
    lobes =
      seed % 2
        ? [
            [8, 11, 7],
            [16, 11, 7],
            [12, 8, 7],
          ]
        : [
            [12, 10, 9],
            [6, 13, 5],
            [18, 13, 5],
          ],
    c = blob(
      24,
      18,
      lobes,
      wintry(season)
        ? ['#2f4a3c', '#41644a', '#5d8459', '#8aa67c']
        : S.leaf![0],
      seed,
    ),
    g = c.getContext('2d')!
  if (winter) {
    // Snow lies on top of each part, and the leaves look out below it.
    for (const [cx, cy, r] of lobes)
      pixels(g, 0, 0, 24, 18, (X, Y) => {
        const dx = (X / 2 + 0.25 - cx) / r,
          dy = (Y / 2 + 0.25 - cy) / r,
          edge =
            0.02 - dx * dx * 0.35 + (noise(X, 1, 3, seed + cx) - 0.5) * 0.75
        if (dx * dx + dy * dy > 0.92 || dy > edge) return null
        return dy > edge - 0.13
          ? POWDER[1]
          : powder(dx, dy * 1.5 + 0.55, X, Y, seed + cx)
      })
    for (let i = 0; i < 9; i++)
      R(
        g,
        half(4 + hash(i, seed, 23) * 15),
        half(10 + hash(seed, i, 24) * 5),
        1.5,
        0.5,
        '#e3edf8',
      )
  }
  if (S.fl && seed % 3)
    for (let i = 0; i < 11; i++) {
      const x = 4 + hash(i, seed) * 16,
        y = 3 + hash(seed, i) * 11,
        f = S.fl[seed % 4]
      R(g, x, y, 1.5, 1.5, f)
      R(g, x + 0.5, y + 0.5, 0.5, 0.5, '#ffe88a')
    }
  return outline(c, winter ? '#2b3a44' : '#1f3a20')
}

/* Häuser */
export function wall(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  t: string,
) {
  if (t === 'ziegel' || t === 'stein') {
    const br = t === 'ziegel',
      bh = br ? 4 : 7,
      bw = br ? 8 : 11
    R(g, x, y, w, h, br ? '#8c4030' : '#76806a')
    for (let r = 0; r * bh < h; r++)
      for (let i = -1; i * bw < w; i++) {
        let a = x + i * bw + (r % 2) * (bw >> 1),
          b = Math.max(a, x),
          e = Math.min(a + bw - 1, x + w),
          k = hash(i, r, w)
        if (e > b) {
          const H = Math.min(bh - 1, h - r * bh)
          R(
            g,
            b,
            y + r * bh,
            e - b,
            H,
            br
              ? k < 0.3
                ? '#b0553d'
                : k < 0.7
                  ? '#bd6246'
                  : '#cb7253'
              : k < 0.3
                ? '#98a386'
                : k < 0.7
                  ? '#a8b295'
                  : '#b7c0a3',
          )
          R(g, b, y + r * bh, e - b, 1, br ? '#d6846a' : '#ccd3b8')
        }
      }
    return
  }
  R(g, x, y, w, h, '#f4e8cc')
  for (let i = 0; i < (w * h) / 22; i++)
    R(g, x + hash(i, w) * w, y + hash(w, i) * h, 2, 1, '#e6d5b1')
}
const BEAM = '#5a3420',
  BL = '#7c4c2c'
const beamH = (g: Ctx, x: number, y: number, w: number) => {
    R(g, x, y, w, 3, BEAM)
    R(g, x, y, w, 1, BL)
  },
  beamV = (g: Ctx, x: number, y: number, h: number) => {
    R(g, x, y, 3, h, BEAM)
    R(g, x, y, 1, h, BL)
  }
export function timber(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
) {
  const n = Math.max(2, Math.round(w / step))
  for (let i = 0; i <= n; i++) beamV(g, x + Math.round((i * (w - 3)) / n), y, h)
  beamH(g, x, y, w)
  beamH(g, x, y + (h >> 1), w)
  beamH(g, x, y + h - 3, w)
  const s = (w - 3) / n
  line(g, x + 2, y + h - 4, x + s, y + (h >> 1) + 2, 2, BEAM)
  line(g, x + w - 4, y + h - 4, x + w - s - 2, y + (h >> 1) + 2, 2, BEAM)
}
export function win(
  g: Ctx,
  x: number,
  y: number,
  lit: boolean,
  sh: string | null,
  snow: boolean,
  w = 11,
  h = 12,
) {
  R(g, x - 2, y - 2, w + 4, h + 4, '#5a3420')
  R(g, x - 1, y - 1, w + 2, h + 2, '#fff8e6')
  R(g, x, y, w, h, lit ? '#ffc94d' : '#5b93b5')
  if (lit) R(g, x + 1, y + 1, w - 2, h / 2, '#ffe695')
  else {
    R(g, x, y, w, 3, '#86bdd6')
    line(g, x + 2, y + h - 4, x + 5, y + h - 7, 1, '#c6e8f2')
  }
  R(g, x + (w >> 1), y, 1, h, '#fff8e6')
  R(g, x, y + (h >> 1) - 1, w, 1, '#fff8e6')
  if (sh)
    for (const X of [x - 7, x + w + 2]) {
      R(g, X, y - 2, 5, h + 4, sh)
      for (let i = 0; i < h + 3; i += 3)
        R(g, X + 1, y - 1 + i, 3, 1, 'rgba(255,255,255,.28)')
    }
  R(g, x - 3, y + h + 1, w + 6, 2, snow ? '#fff' : '#c9a06a')
}
export function flowers(g: Ctx, x: number, y: number, w: number, c: string[]) {
  R(g, x, y, w, 4, '#8a4b20')
  R(g, x, y, w, 1, '#b86d35')
  for (let i = 0; i < w; i += 3) {
    R(g, x + i, y - 2, 2, 3, '#3f8a35')
    R(g, x + i, y - 3 - (i % 2), 2, 2, c[((i / 3) | 0) % c.length])
  }
}
function door(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
  arch: boolean,
) {
  R(g, x - 2, y - 2, w + 4, h + 2, '#4a2a18')
  R(g, x, y, w, h, c)
  for (let i = 0; i < w; i += 4) R(g, x + i, y, 1, h, 'rgba(0,0,0,.28)')
  R(g, x, y, w, 1, 'rgba(255,255,255,.3)')
  if (arch) {
    R(g, x + (w >> 1), y, 1, h, '#2e1a10')
    for (const Y of [y + 4, y + h - 6]) R(g, x, Y, w, 2, 'rgba(0,0,0,.3)')
    line(
      g,
      x + 2,
      y + h - 7,
      x + (w >> 1) - 3,
      y + 7,
      1,
      'rgba(255,255,255,.25)',
    )
    line(
      g,
      x + w - 3,
      y + h - 7,
      x + (w >> 1) + 3,
      y + 7,
      1,
      'rgba(255,255,255,.25)',
    )
  }
  R(g, x + w - 4, y + (h >> 1), 2, 2, '#ffd75e')
}
export const ROOF: Record<string, string[]> = {
  grau: ['#6d7078', '#83868e', '#9b9ea6', '#50535b'],
  hell: ['#a8aaa8', '#c2c4c1', '#d8dad6', '#858783'],
  gruen: ['#4c9370', '#62ad86', '#86c9a3', '#357456'],
  rot: ['#8f3626', '#b84a30', '#d2643f', '#6b2519'],
  braun: ['#6d4432', '#8b5a3f', '#a87350', '#4c2d22'],
  schiefer: ['#4a5670', '#5f6d8a', '#7c8ba8', '#343d52'],
  snow: ['#cbd9ea', '#e8f0f9', '#fff', '#a4b8d1'],
}
export function rpix(x: number, v: number, p: string[]) {
  const X = Math.floor(x * 2),
    V = Math.floor(v * 2),
    r = Math.floor(V / 8),
    m = V - r * 8,
    o = (((X + (r & 1) * 3) % 6) + 6) % 6,
    k = hash(Math.floor((X + (r & 1) * 3) / 6), r, 3)
  return m === 7
    ? p[3]
    : m === 6 && o !== 2
      ? p[0]
      : o === 0
        ? m < 5
          ? p[0]
          : p[3]
        : o === 2 && m < 5
          ? p[2]
          : m === 0
            ? p[2]
            : k < 0.14
              ? p[0]
              : k > 0.93
                ? p[2]
                : p[1]
}
function chimney(g: Ctx, x: number, y: number, snow: boolean) {
  R(g, x, y, 10, 18, '#a34e38')
  for (let i = 3; i < 18; i += 4) R(g, x, y + i, 10, 1, '#7c3626')
  R(g, x + 7, y, 3, 18, '#8c4030')
  R(g, x - 1, y, 12, 3, snow ? '#fff' : '#c98a70')
  R(g, x + 2, y, 6, 1, '#3a2118')
}
/** A gabled house: width, height of its wall and depth of its roof. */
export interface Gable {
  w: number
  wh: number
  D: number
  season: SeasonName
  roof: string
  /** Bricks; without it the wall is half-timbered. */
  mat?: string
  /** With a barn door. */
  tor?: boolean
  /** Hangs along the roof at Christmas. */
  lights?: (g: Ctx, W: number, edge: (x: number) => number) => void
  /** What the years have done to the wall, before its doors are painted, and to the roof. */
  worn?: {
    wall: (g: Ctx, x: number, y: number, w: number, h: number) => void
    roof: (g: Ctx, W: number, h: number, fall: number) => void
  }
}
export function giebel(o: Gable) {
  const { w, wh, D, season } = o,
    ov = 6,
    sl = 0.72,
    W = w + ov * 2,
    cx = W / 2,
    gh = Math.round((w / 2) * sl),
    H = D + gh + wh + 8,
    top = D + gh + 4,
    [c, g] = mk(W, H),
    sn = season === 'winter',
    p = ROOF[sn ? 'snow' : o.roof],
    yr = (x: number) => D + Math.round(Math.abs(x + 0.5 - cx) * sl)
  wall(g, ov, D, w, H - D, o.mat || 'fach')
  if (!o.mat) {
    timber(g, ov, top, w, H - top, 16)
    beamH(g, ov, D + gh - 10 - (gh >> 2), w)
    for (let i = -2; i <= 2; i++) beamV(g, cx - 1 + i * 15, D, gh + 4)
    line(g, cx - 16, top, cx - 31, top - 18, 2, BEAM)
    line(g, cx + 14, top, cx + 29, top - 18, 2, BEAM)
  }
  o.worn?.wall(g, ov, D, w, H - D)
  R(g, ov, H - 5, w, 5, '#8b957c')
  for (let i = 0; i < w; i += 9) R(g, ov + i, H - 5, 1, 5, '#66705a')
  if (o.tor) {
    door(g, cx - 15, H - 36, 30, 36, '#3f7a4e', true)
  } else door(g, cx - 7, H - 25, 14, 25, '#a5432c', false)
  const ws = o.tor
    ? [cx - 41, cx + 30]
    : [cx - (w >> 1) + 10, cx + (w >> 1) - 21]
  for (const X of ws) {
    win(g, X, H - 26, false, null, sn)
    const { fl } = SEASONS[season]
    if (fl) flowers(g, X - 3, H - 9, 17, fl)
  }
  win(g, cx - 5, D + (gh >> 1) - (o.tor ? 2 : 4), false, null, sn)
  if (o.tor)
    for (const X of [cx - 27, cx + 16])
      win(g, X, top - 15, false, null, sn, 9, 9)
  for (let x = 0; x < W; x++) g.clearRect(x, 0, 1, yr(x))
  const dk = [p[3], p[0], p[1], p[3]]
  pixels(g, 0, 0, W, H, (X: number, Y: number) => {
    const x = X / 2,
      b = D + Math.abs(x + 0.25 - cx) * sl,
      y = Y / 2
    return y < b && y >= b - D
      ? rpix(x < cx ? x : W - x, y - b + D * 4, x < cx ? p : dk)
      : null
  })
  if (!sn) o.worn?.roof(g, W, D, sl)
  for (let x = 0; x < W; x += 1) {
    const Y = yr(x)
    R(g, x, Y, 1, 1, sn ? '#fff' : '#e9c48b')
    R(g, x, Y + 1, 1, 2, sn ? '#cfdeee' : '#b07c48')
    if (x >= ov && x < W - ov) R(g, x, Y + 3, 1, 3, 'rgba(60,30,20,.35)')
  }
  R(g, cx - 1, 0, 2, D, p[2])
  if (!sn) for (let y = 2; y < D; y += 6) R(g, cx - 1, y, 2, 1, p[3])
  const [C, G] = mk(W, H + 10)
  put(G, c, 0, 10)
  o.lights?.(G, W, (x) => 14 + D + Math.abs(x + 0.5 - cx) * sl)
  chimney(G, cx + 14, (D * 0.3 + 10) | 0, sn)
  return { c: outline(C), ov }
}
export type Whiskers =
  'stubble' | 'goatee' | 'chops' | 'curled' | 'circle' | 'long' | 'braided'
/* Figuren: d = 0 vorn, 1 links, 2 rechts, 3 hinten */
export interface Look {
  skin: string
  hair: string
  /** The light on the hair. */
  hl: string
  shirt: string
  pants: string
  shoe: string
  scarf?: string
  hat?: string
  apron?: boolean
  long?: boolean
  beard?: boolean
  moustache?: boolean
  /** Instead of `beard` and `moustache`. */
  whiskers?: Whiskers
  /** The colour of the beard, unless it is that of the hair. */
  beardHair?: string
  /** The colour of the eyes, which are dark without it. */
  eyes?: string
  /** What somebody has in the face. */
  mark?: 'freckles' | 'mole' | 'scar' | 'plaster' | 'paint'
  /** The colour of the earrings. */
  ears?: string
  /** Instead of short or long hair. */
  cut?:
    | 'bob'
    | 'tail'
    | 'plaits'
    | 'bun'
    | 'curls'
    | 'mohawk'
    | 'bald'
    | 'spikes'
    | 'mullet'
    | 'dreads'
    | 'ring'
    | 'buns'
    | 'fringe'
  glasses?: 'clear' | 'dark' | 'round' | 'thick' | 'hearts' | 'patch'
  /** Without it, a plain pullover. */
  top?:
    | 'tshirt'
    | 'stripes'
    | 'check'
    | 'jacket'
    | 'overall'
    | 'coat'
    | 'puffer'
    | 'rain'
    | 'vest'
  /** Without it, long trousers. */
  bottom?: 'shorts' | 'skirt'
  /** Without it, a hat with a brim is worn if there is a colour for it. */
  headgear?:
    | 'cap'
    | 'beanie'
    | 'straw'
    | 'hood'
    | 'helmet'
    | 'peaked'
    | 'band'
    | 'beret'
    | 'cowboy'
    | 'topper'
    | 'phones'
    | 'wreath'
  /** The colour of a vest that everybody sees from afar, for `top: 'vest'`. */
  vest?: string
  /** High boots in this colour, over the trousers. */
  boots?: string
  /** Gloves in this colour. */
  gloves?: string
  /** Holds something up with the hand on the right of the picture. */
  raised?: boolean
  /** Smaller, with a large head as children have it. */
  child?: boolean
}
const INK = '#2b1a24',
  DIM = 'rgba(40,15,30,.22)',
  /** The body is one unit further in than the canvas. */
  X = 1

/**
 * Figures, and what they hold, are drawn larger than they are on the map: clothes
 * and faces have their places in units of the drawing. This is how large they become.
 */
export const SCALE = 0.8
/** From the feet to the top of a grown-up without a hat, in units. */
export const TALL = 25
/** How much shorter children are, in units. */
export const SHORTER = 5
/** How much shorter somebody is than a grown-up, in units. */
export const shorter = (look: Look) => (look.child ? SHORTER : 0)

/** What a child's body lacks: where from the top, and how much. */
const LESS = { trunk: [15, 3], legs: [23.5, 1.5], feet: [26.5, 1.5] } as const
/** Below the head a child is narrower too: which columns are missing. */
const NARROW = { front: [4, 12], side: [5, 11] } as const

/** Makes a child of a grown-up: the head stays, trunk and legs lose rows and columns. */
function small(
  c: Canvas,
  side: boolean,
  high: number,
  Y: number,
  sat: boolean,
) {
  const { trunk, legs, feet } = LESS,
    gone: [number, number][] = [[trunk[0] + Y, trunk[1]]]
  if (!sat) for (const [from, tall] of [legs, feet]) gone.push([from, tall])
  const less = gone.reduce((sum, [, tall]) => sum + tall, 0),
    [d, g] = mk(c.w, c.h - less),
    neck = high + Y + 14,
    /** Copies rows of the picture to where they are now. */
    rows = (from: number, to: number, y: number) => {
      const copy = (x0: number, x1: number, x: number) =>
        g.drawImage(
          c,
          x0 * 2,
          from * 2,
          (x1 - x0) * 2,
          (to - from) * 2,
          x,
          y,
          x1 - x0,
          to - from,
        )
      if (to <= neck) return copy(0, c.w, 0)
      const [a, b] = NARROW[side ? 'side' : 'front'].map((x) => X + x)
      copy(0, a, 1)
      copy(a + 1, b, a + 1)
      copy(b + 1, c.w, b)
    }
  rows(0, neck, 0)
  let from: number = neck,
    y: number = neck
  for (const [at, tall] of [...gone, [c.h - high, 0]]) {
    rows(from, high + at, y)
    y += high + at - from
    from = high + at + tall
  }
  return d
}

/**
 * Which pixels of the drawing are left out to make it smaller. Chosen by hand, so that
 * nothing of a face is lost and both sides stay the same. Rows of the head and the
 * trunk count from the top of the head, and those of the legs from where it is when
 * somebody stands still.
 */
const OUT = {
  rows: [5, 7, 11, 17, 30, 33, 37, 40, 44],
  legs: [50, 53, 57],
  child: [5, 7, 11, 17, 31, 33, 38, 41, 43, 46],
  front: [7, 12, 17, 20, 25, 30],
  side: [7, 9, 13, 18, 21, 27],
} as const

/** A new picture of the pixels that `at` finds for each place. */
function sampled(
  c: Canvas,
  w: number,
  h: number,
  at: (x: number, y: number) => [x: number, y: number],
): Canvas {
  const [d, g] = mk(w, h),
    { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height),
    image = g.createImageData(d.width, d.height)
  for (let y = 0; y < d.height; y++)
    for (let x = 0; x < d.width; x++) {
      const [u, v] = at(x, y)
      if (u < 0 || v < 0 || u >= c.width || v >= c.height) continue
      const from = (v * c.width + u) * 4
      image.data.set(data.subarray(from, from + 4), (y * d.width + x) * 4)
    }
  g.putImageData(image, 0, 0)
  return d
}

/**
 * Makes the drawing of a figure as small as it is on the map. Its head begins `top`
 * units and its body `left` units from the corner, and `nod` of that is the step.
 */
export function reduced(
  c: Canvas,
  side: boolean,
  top: number,
  nod = 0,
  left = 0,
  child = false,
): Canvas {
  const gone = new Set<number>(
      (child ? OUT.child : OUT.rows).map((y) => y + (top + nod) * 2),
    ),
    less = child ? OUT.child.length : OUT.rows.length + OUT.legs.length
  if (!child) for (const y of OUT.legs) gone.add(y + top * 2)
  // The legs of somebody who sits begin lower, so that two of the rows can be one.
  for (let y = (top + nod) * 2 + 27; gone.size < less; y += 2) gone.add(y)
  const columns = new Set(
      (side ? OUT.side : OUT.front).map((x) => x + left * 2),
    ),
    rest = (n: number, out: Set<number>) =>
      Array.from({ length: n }, (_, i) => i).filter((i) => !out.has(i)),
    xs = rest(c.width, columns),
    ys = rest(c.height, gone)
  return sampled(c, xs.length / 2, ys.length / 2, (x, y) => [xs[x], ys[y]])
}

/** Makes what a figure holds just as small, around the point (x, y) in units. */
export const shrunk = (c: Canvas, x: number, y: number): Canvas =>
  sampled(c, c.w, c.h, (u, v) => [
    Math.floor((u + 0.5 - x * 2) / SCALE + x * 2),
    Math.floor((v + 0.5 - y * 2) / SCALE + y * 2),
  ])

/** What stays on the ground below someone who jumps. */
export function shadow() {
  const [c, g] = mk(12, 4)
  R(g, 1.5, 0, 9, 4, 'rgba(40,15,30,.28)')
  R(g, 0, 1, 1.5, 2, 'rgba(40,15,30,.28)')
  R(g, 10.5, 1, 1.5, 2, 'rgba(40,15,30,.28)')
  return c
}

/** The legs; whoever sits and is seen from the front stretches them towards the viewer. */
function legs(g: Ctx, p: Look, side: boolean, s: number, sitting: boolean) {
  const cloth = p.bottom === 'skirt' ? p.skin : p.pants,
    shorts = p.bottom === 'shorts'
  if (sitting && side) {
    // Seen from the side, the knees are bent over the edge of the seat.
    R(g, X + 5, 23, 10, 4, cloth)
    if (shorts) R(g, X + 11, 23, 4, 4, p.skin)
    if (p.bottom === 'skirt') R(g, X + 4, 23, 9, 4, p.pants)
    R(g, X + 5, 26, 7, 1, DIM)
    R(g, X + 12, 26, 3, 3, p.bottom === 'shorts' ? p.skin : cloth)
    R(g, X + 12, 29, 5, 2, p.shoe)
    return
  }
  if (sitting) {
    for (const x of [3, 9]) {
      R(g, X + x, 25, 5, 4, cloth)
      if (shorts) R(g, X + x, 27, 5, 2, p.skin)
      R(g, X + x, 28, 5, 1, DIM)
      R(g, X + x, 29, 5, 2, p.shoe)
    }
    if (p.bottom === 'skirt') R(g, X + 3, 24, 11, 3, p.pants)
    return
  }
  if (side) {
    for (const x of [X + 5 + s * 2, X + 7 - s * 2]) {
      R(g, x, 24, 4, 5, cloth)
      if (shorts) R(g, x + 0.5, 26, 3, 2, p.skin)
    }
    R(g, X + 5 + s * 2, 28, 5, 2, p.shoe)
    R(g, X + 7 - s * 2, 28, 5, 2, p.shoe)
  } else
    for (const [x, up] of [
      [4, s > 0 ? 1 : 0],
      [9, s < 0 ? 1 : 0],
    ]) {
      R(g, X + x, 23, 4, 6 - up, cloth)
      if (shorts) R(g, X + x, 26, 4, 2, p.skin)
      R(g, X + x, 28 - up, 4, 2, p.shoe)
    }
  if (p.boots) {
    const high = (x: number, w: number, up = 0) => {
      R(g, x, 25 - up, w, 5, p.boots!)
      R(g, x, 25 - up, w, 1, mix(p.boots!, '#ffffff', 0.4))
      R(g, x + 1, 27 - up, 0.5, 2, 'rgba(255,255,255,.5)')
      R(g, x, 29.5 - up, w, 0.5, DIM)
    }
    if (side) {
      for (const x of [X + 5 + s * 2, X + 7 - s * 2]) {
        high(x, 4)
        R(g, x + 4, 28, 1, 2, p.boots)
      }
    } else {
      high(X + 4, 4, s > 0 ? 1 : 0)
      high(X + 9, 4, s < 0 ? 1 : 0)
    }
  }
}

/** What makes the upper part of the clothes more than one colour. */
function pattern(g: Ctx, p: Look, d: number, Y: number) {
  const side = d === 1 || d === 2,
    x = X + (side ? 4 : 3),
    w = side ? 9 : 11
  if (p.top === 'stripes')
    for (const y of [15, 18]) R(g, x, Y + y, w, 1.5, '#fff6e6')
  if (p.top === 'check') {
    for (const y of [15, 18]) R(g, x, Y + y, w, 1, 'rgba(30,10,30,.3)')
    for (let i = 1.5; i < w; i += 3)
      R(g, x + i, Y + 13, 1, 7.5, 'rgba(255,250,230,.35)')
  }
  if (p.top === 'jacket') {
    if (d === 0) {
      R(g, X + 7, Y + 13, 3, 8, '#fff6e6')
      R(g, X + 6.5, Y + 13, 0.5, 8, INK)
      R(g, X + 10, Y + 13, 0.5, 8, INK)
    } else if (side) R(g, X + 11.5, Y + 13, 1.5, 8, '#fff6e6')
    R(g, x, Y + 19.5, w, 1.5, DIM)
  }
  if (p.top === 'vest') {
    // Over the shirt, whose sleeves are still seen, with two bright bands
    const vest = p.vest ?? '#f08a20'
    R(g, x, Y + 13, w, 9, vest)
    R(g, x, Y + 21.5, w, 0.5, DIM)
    for (const y of [15.5, 18.5]) R(g, x, Y + y, w, 1.5, '#f0f2ee')
    if (d === 0) {
      R(g, X + 7, Y + 13, 3, 2, p.shirt)
      R(g, X + 8, Y + 15, 0.5, 7, INK)
    }
  }
  if (p.top === 'overall') {
    // Trousers and bib are one piece, so no hem of the shirt is seen.
    R(g, x, Y + 21, w, 3, p.pants)
    if (d === 0) {
      R(g, X + 5, Y + 16, 7, 6, p.pants)
      R(g, X + 5, Y + 13, 1.5, 3, p.pants)
      R(g, X + 10.5, Y + 13, 1.5, 3, p.pants)
      R(g, X + 7, Y + 17.5, 3, 2, DIM)
      R(g, X + 5.5, Y + 16, 0.5, 1, '#ffe08a')
      R(g, X + 11, Y + 16, 0.5, 1, '#ffe08a')
    } else if (d === 3) {
      R(g, X + 5, Y + 18, 7, 4, p.pants)
      R(g, X + 5, Y + 13, 1.5, 5, p.pants)
      R(g, X + 10.5, Y + 13, 1.5, 5, p.pants)
    } else {
      R(g, x, Y + 18, w, 4, p.pants)
      R(g, X + 10.5, Y + 13, 1.5, 5, p.pants)
    }
  }
}

/** Coats and jackets for bad weather; they reach over the trousers. */
function cover(g: Ctx, p: Look, d: number, Y: number) {
  const side = d === 1 || d === 2,
    x = X + (side ? 4 : 3),
    w = side ? 9 : 11,
    light = mix(p.shirt, '#ffffff', 0.35),
    deep = mix(p.shirt, '#201030', 0.35)
  if (p.top === 'puffer') {
    R(g, x - 0.5, Y + 13, w + 1, 10, p.shirt)
    for (const y of [13.5, 16, 18.5]) R(g, x, Y + y, w - 1.5, 0.5, light)
    for (const y of [15.5, 18, 20.5]) R(g, x - 0.5, Y + y, w + 1, 0.5, deep)
    if (d === 0) R(g, X + 8, Y + 13, 0.5, 10, deep)
    return
  }
  const long = p.top === 'coat' ? 13.5 : 12
  R(g, x, Y + 13, w, long - 3, p.shirt)
  R(g, x - 1, Y + 10 + long, w + 2, 3, p.shirt)
  R(g, x - 1, Y + 12.5 + long, w + 2, 0.5, deep)
  if (p.top === 'coat') {
    R(g, x, Y + 19.5, w, 1, deep)
    if (d === 0) {
      R(g, X + 8, Y + 14, 0.5, long - 1, deep)
      for (const y of [15.5, 18, 21.5]) R(g, X + 9.5, Y + y, 1, 1, '#ffe08a')
      R(g, X + 5, Y + 13, 2, 2, light)
      R(g, X + 10, Y + 13, 2, 2, light)
    }
  } else {
    R(g, x - 0.5, Y + 20.5, w + 1, 1.5, '#f4f6ee')
    R(g, x + 1, Y + 14, 0.5, 5, light)
    if (d === 0) {
      R(g, X + 8, Y + 13, 0.5, long, deep)
      R(g, X + 4.5, Y + 22.5, 2.5, 0.5, deep)
      R(g, X + 10, Y + 22.5, 2.5, 0.5, deep)
    }
  }
}

/** The hair at the sides or at the back; its top is already there. */
function locks(g: Ctx, p: Look, d: number, Y: number) {
  const { cut, hair } = p,
    tall = p.long ? 10 : cut === 'bob' ? 7.5 : 5
  if (cut === 'bald' || (cut === 'mohawk' && d)) return
  if (cut === 'ring') {
    // Bald on top, with hair around it
    if (d === 3) R(g, X + 2.5, Y + 4.5, 12, 5, hair)
    else if (d) R(g, X + 2.5, Y + 4.5, 6, 4.5, hair)
    else for (const x of [2, 13]) R(g, X + x, Y + 4.5, 2, 4, hair)
    return
  }
  if (d === 0) {
    const high = cut === 'mohawk' ? 1.5 : tall
    R(g, X + 2, Y + 3, 2, high, hair)
    R(g, X + 13, Y + 3, 2, high, hair)
    if (cut !== 'mohawk') R(g, X + 4, Y + 4, 4, 1, hair)
    if (cut === 'bob') R(g, X + 4, Y + 4, 9, 1.5, hair)
    if (cut === 'fringe') {
      R(g, X + 4, Y + 4, 9, 2.5, hair)
      for (const x of [2, 13]) R(g, X + x, Y + 3, 2, 10, hair)
      for (const x of [6, 9, 11.5]) R(g, X + x, Y + 4, 0.5, 2.5, DIM)
    }
    if (cut === 'mullet')
      for (const x of [1.5, 13]) R(g, X + x, Y + 8, 2.5, 6, hair)
    if (cut === 'dreads')
      for (const [x, h] of [
        [1, 9],
        [2.5, 11],
        [12.5, 11],
        [14, 9],
      ]) {
        R(g, X + x, Y + 3, 1.5, h, hair)
        for (let y = 5; y < h + 2; y += 2) R(g, X + x, Y + y, 1.5, 0.5, DIM)
        R(g, X + x, Y + h + 1, 1.5, 1, '#ffd24a')
      }
    if (cut === 'tail') R(g, X + 14.5, Y + 5, 2, 7, hair)
    if (cut === 'curls')
      for (const [x, y] of [
        [0.5, 2],
        [0, 5],
        [1, 8],
        [13.5, 2],
        [14, 5],
        [13, 8],
      ])
        R(g, X + x, Y + y, 3, 3, hair)
  } else if (d === 3) {
    const down =
      p.long || cut === 'fringe'
        ? 12
        : cut === 'mullet'
          ? 13.5
          : cut === 'bob'
            ? 9.5
            : 8
    R(g, X + 2, Y + 2, 13, down, hair)
    if (cut === 'mullet')
      for (const x of [4.5, 8, 11.5]) R(g, X + x, Y + 10, 0.5, 5, DIM)
    if (cut === 'dreads')
      for (let x = 1.5; x < 15; x += 2) {
        const h = x % 4 === 1.5 ? 13 : 12
        R(g, X + x, Y + 3, 1.5, h, hair)
        R(g, X + x + 1.5, Y + 6, 0.5, h - 4, DIM)
        R(g, X + x, Y + h + 1, 1.5, 1, '#ffd24a')
      }
    R(g, X + 5, Y + 3, 6, 1, p.hl)
    if (cut === 'tail') {
      R(g, X + 6.5, Y + 7, 4, 9, hair)
      R(g, X + 6.5, Y + 7, 4, 1, '#d2342c')
      R(g, X + 7.5, Y + 9, 0.5, 5, p.hl)
    }
    if (cut === 'curls')
      for (const [x, y] of [
        [0.5, 2],
        [0, 5],
        [1, 8],
        [5, 9],
        [9, 9],
        [13.5, 2],
        [14, 5],
        [13, 8],
      ])
        R(g, X + x, Y + y, 3, 3, hair)
  } else {
    const down = p.long || cut === 'fringe' ? 10 : cut === 'bob' ? 8 : 6
    R(g, X + 2, Y + 3, 6, down, hair)
    if (cut === 'fringe') R(g, X + 8, Y + 4, 5.5, 2.5, hair)
    if (cut === 'mullet') {
      R(g, X + 1, Y + 7, 5, 7, hair)
      R(g, X + 0.5, Y + 12, 3, 2.5, hair)
      R(g, X + 3.5, Y + 8, 0.5, 5, DIM)
    }
    if (cut === 'dreads')
      for (const [x, h] of [
        [1, 10],
        [3, 12],
        [5, 11],
        [7, 7],
      ]) {
        R(g, X + x, Y + 3, 1.5, h, hair)
        R(g, X + x + 1.5, Y + 6, 0.5, h - 4, DIM)
        R(g, X + x, Y + h + 1, 1.5, 1, '#ffd24a')
      }
    if (cut === 'tail') {
      R(g, X - 0.5, Y + 4, 3, 9, hair)
      R(g, X + 1.5, Y + 4, 1, 2, '#d2342c')
    }
    if (cut === 'curls')
      for (const [x, y] of [
        [0.5, 2],
        [0, 5],
        [1.5, 8],
        [5.5, 7],
      ])
        R(g, X + x, Y + y, 3, 3, hair)
  }
  if (cut === 'plaits')
    for (const x of d === 1 || d === 2 ? [4] : [1, 13.5]) {
      R(g, X + x, Y + 8, 2.5, 8, hair)
      for (const y of [9.5, 11.5]) R(g, X + x, Y + y, 2.5, 0.5, DIM)
      R(g, X + x, Y + 13.5, 2.5, 1, '#d2342c')
    }
}

/** What stands up from the head; hats leave no room for it. */
function crest(g: Ctx, p: Look, d: number, Y: number) {
  const { cut, hair, hl } = p,
    side = d === 1 || d === 2
  if (cut === 'bun') {
    const x = side ? 3 : 6
    R(g, X + x, Y - 3, 5, 4, hair)
    R(g, X + x + 1, Y - 3, 2, 0.5, hl)
    R(g, X + x + 0.5, Y, 4, 0.5, '#d2342c')
  }
  if (cut === 'buns')
    for (const x of side ? [4] : [1.5, 10.5]) {
      R(g, X + x + 0.5, Y - 3, 4, 4.5, hair)
      R(g, X + x, Y - 2, 5, 2.5, hair)
      R(g, X + x + 1, Y - 2.5, 1.5, 0.5, hl)
      R(g, X + x + 1, Y + 1, 3, 0.5, '#d2342c')
    }
  if (cut === 'spikes')
    for (const [i, x] of [2, 4.5, 7, 9.5, 12].entries()) {
      const h = [1.5, 2.5, 3, 2.5, 1.5][i]
      R(g, X + x, Y - h + 1.5, 2.5, 2, hair)
      R(g, X + x + 0.5, Y - h, 1.5, 2, hair)
      R(g, X + x + 0.5, Y - h + 0.5, 0.5, 1.5, hl)
    }
  if (cut === 'curls')
    for (const [i, x] of [1.5, 4.5, 7.5, 10.5, 12.5].entries()) {
      R(g, X + x, Y - (i % 2 ? 2 : 1), 3, 3, hair)
      R(g, X + x + 1, Y - (i % 2 ? 1.5 : 0.5), 1, 0.5, hl)
    }
  if (cut === 'mohawk') {
    if (side) R(g, X + 3, Y - 2, 10, 4, hair)
    else R(g, X + 7, Y - 3, 3, 7, hair)
    if (d === 3) R(g, X + 7, Y + 3, 3, 7, hair)
    R(g, X + 7.5, Y - 2.5, 1, 2, hl)
  }
}

function glasses(g: Ctx, p: Look, d: number, Y: number, shut = false) {
  if (!p.glasses) return
  if (p.glasses === 'patch') {
    // The band runs across the head, over the eye on the right of the picture.
    if (d === 3 || d === 1) R(g, X + 3, Y + 5.5, 11, 0.5, INK)
    if (d === 0) {
      for (let i = 0; i < 6; i++)
        R(g, X + 4 + i * 1.5, Y + 4 + i * 0.5, 1.5, 0.5, INK)
      R(g, X + 9, Y + 6.5, 3.5, 3.5, INK)
      R(g, X + 9.5, Y + 10, 2.5, 0.5, INK)
      R(g, X + 12.5, Y + 6.5, 1.5, 0.5, INK)
    } else if (d === 2) {
      R(g, X + 3, Y + 6.5, 8, 0.5, INK)
      R(g, X + 10.5, Y + 6.5, 3, 3.5, INK)
    }
    return
  }
  if (d === 3) return
  const pupil = (x: number) =>
    shut
      ? R(g, X + x - 1, Y + 9, 2, 0.5, INK)
      : R(g, X + x - 0.5, Y + 7.5, 1, 2.5, INK)
  if (p.glasses === 'hearts') {
    const heart = (x: number, w: number) => {
      R(g, X + x, Y + 6.5, w, 2, '#e8407a')
      R(g, X + x + w / 2 - 0.5, Y + 6.5, 1, 0.5, '#8a1c48')
      R(g, X + x + 0.5, Y + 8.5, w - 1, 1, '#e8407a')
      R(g, X + x + w / 2 - 0.5, Y + 9.5, 1, 1, '#e8407a')
      R(g, X + x + 0.5, Y + 7, 1, 0.5, '#ffc0d8')
    }
    if (d === 0) {
      heart(4, 4)
      heart(9, 4)
      R(g, X + 8, Y + 7.5, 1, 0.5, INK)
    } else {
      heart(10.5, 3.5)
      R(g, X + 7, Y + 7.5, 3.5, 0.5, INK)
    }
    return
  }
  if (p.glasses === 'round' || p.glasses === 'thick') {
    const thick = p.glasses === 'thick',
      rim = thick ? '#c8402c' : '#c89a2a',
      lens = (x: number, w: number) => {
        if (thick) R(g, X + x, Y + 6, w, 5, rim)
        else {
          R(g, X + x + 0.5, Y + 6, w - 1, 5, rim)
          R(g, X + x, Y + 6.5, w, 4, rim)
        }
        const e = thick ? 1 : 0.5
        R(g, X + x + e, Y + 6 + e, w - 2 * e, 5 - 2 * e, '#eef8fb')
        pupil(x + w / 2)
      }
    if (d === 0) {
      lens(4, 4)
      lens(9, 4)
      R(g, X + 8, Y + 7.5, 1, thick ? 1 : 0.5, rim)
    } else {
      lens(10, 3.5)
      R(g, X + 6.5, Y + 7.5, 3.5, thick ? 1 : 0.5, rim)
    }
    return
  }
  const lens = (x: number, w: number) => {
    R(g, X + x, Y + 6.5, w, 4, INK)
    if (p.glasses === 'dark') R(g, X + x + 0.5, Y + 7, 1, 0.5, '#8a8fb0')
    else {
      R(g, X + x + 0.5, Y + 7, w - 1, 3, '#d8f0f8')
      pupil(x + w / 2)
    }
  }
  if (d === 0) {
    lens(4.5, 3.5)
    lens(9, 3.5)
    R(g, X + 8, Y + 7.5, 1, 0.5, INK)
  } else {
    lens(10.5, 3)
    R(g, X + 7, Y + 7.5, 3.5, 0.5, INK)
  }
}

function hat(g: Ctx, p: Look, d: number, Y: number) {
  const side = d === 1 || d === 2,
    colour = p.hat!
  if (p.headgear === 'cap') {
    R(g, X + 2.5, Y + 0.5, 12, 3, colour)
    R(g, X + 4, Y - 1, 9, 2, colour)
    R(g, X + 5, Y - 0.5, 3, 0.5, 'rgba(255,255,255,.4)')
    if (d === 0) {
      R(g, X + 3, Y + 3, 11, 1.5, colour)
      R(g, X + 3, Y + 3.5, 11, 1, 'rgba(0,0,0,.3)')
    } else if (side) {
      R(g, X + 11, Y + 2.5, 6, 1.5, colour)
      R(g, X + 11, Y + 3.5, 6, 0.5, 'rgba(0,0,0,.3)')
    }
  } else if (p.headgear === 'helmet') {
    // Round, with a ridge on top and a narrow brim
    R(g, X + 2.5, Y + 0.5, 12, 3, colour)
    R(g, X + 3, Y - 1, 11, 2, colour)
    R(g, X + 5, Y - 2, 7, 1.5, colour)
    R(g, X + 7.5, Y - 2, 1.5, 5, 'rgba(255,255,255,.45)')
    R(g, X + 2, Y + 3, 13, 1, colour)
    R(g, X + 2, Y + 3.5, 13, 0.5, 'rgba(0,0,0,.25)')
    if (d === 1 || d === 2) R(g, X + 14.5, Y + 3, 2, 1, colour)
  } else if (p.headgear === 'peaked') {
    // The cap of a uniform: a wide top, a dark band and a peak
    R(g, X + 2, Y - 1.5, 13, 3, colour)
    R(g, X + 3.5, Y - 2.5, 10, 1.5, colour)
    R(g, X + 3, Y + 1.5, 11, 1.5, mix(colour, '#0c1020', 0.55))
    if (d !== 3) {
      const from = d ? X + 10 : X + 3.5
      R(g, from, Y + 3, d ? 6.5 : 10, 1, '#14161f')
    }
    if (d === 0) R(g, X + 7.5, Y - 0.5, 2, 2, '#f2d98a')
  } else if (p.headgear === 'beanie') {
    R(g, X + 3, Y - 1.5, 11, 5, colour)
    R(g, X + 2, Y, 13, 3, colour)
    R(g, X + 2, Y + 2.5, 13, 2, mix(colour, '#ffffff', 0.35))
    for (let x = 3.5; x < 15; x += 2) R(g, X + x, Y + 2.5, 0.5, 2, DIM)
    R(g, X + 7, Y - 3, 3, 2, '#fff6e6')
  } else if (p.headgear === 'hood') {
    const deep = mix(colour, '#201030', 0.35)
    R(g, X + 3.5, Y - 1.5, 10, 2, colour)
    R(g, X + 2, Y - 0.5, 13, 4, colour)
    if (d === 3) R(g, X + 1.5, Y + 2, 14, 11.5, colour)
    else if (side) {
      R(g, X + 1.5, Y + 1, 7.5, 12, colour)
      R(g, X + 9, Y + 3, 0.5, 10, deep)
    } else {
      R(g, X + 1.5, Y + 1, 2.5, 12, colour)
      R(g, X + 13, Y + 1, 2.5, 12, colour)
      R(g, X + 4, Y + 3.5, 9, 0.5, deep)
      R(g, X + 3, Y + 12.5, 11, 1.5, colour)
    }
    R(g, X + 5, Y - 0.5, 4, 0.5, 'rgba(255,255,255,.5)')
  } else if (p.headgear === 'band') {
    R(g, X + 2, Y + 3, 13, 2, colour)
    R(g, X + 2, Y + 4.5, 13, 0.5, 'rgba(0,0,0,.25)')
    if (d === 3 || side) {
      const x = side ? 1 : 7
      R(g, X + x, Y + 3, 2.5, 2.5, colour)
      R(g, X + x - 0.5, Y + 5.5, 1.5, 4, colour)
      R(g, X + x + 1.5, Y + 5.5, 1.5, 3, colour)
    }
  } else if (p.headgear === 'beret') {
    const x = side ? -0.5 : d === 3 ? 1.5 : 0.5
    R(g, X + 3, Y + 2, 11, 1.5, mix(colour, '#201030', 0.35))
    R(g, X + x, Y - 0.5, 14.5, 3, colour)
    R(g, X + x + 1.5, Y - 1.5, 11, 1.5, colour)
    R(g, X + x + 6.5, Y - 2.5, 1, 1.5, colour)
    R(g, X + x + 3, Y - 1, 4, 0.5, 'rgba(255,255,255,.35)')
  } else if (p.headgear === 'cowboy') {
    R(g, X - 1, Y + 2, 18, 1.5, colour)
    if (!side) for (const a of [-1, 14.5]) R(g, X + a, Y + 1, 2.5, 1.5, colour)
    R(g, X + 3.5, Y - 2, 10, 4, colour)
    R(g, X + 4, Y - 3, 3.5, 1.5, colour)
    R(g, X + 9.5, Y - 3, 3.5, 1.5, colour)
    R(g, X + 7.5, Y - 2, 2, 1.5, DIM)
    R(g, X + 3.5, Y + 1, 10, 1, mix(colour, '#201030', 0.55))
    R(g, X - 1, Y + 3, 18, 0.5, DIM)
    if (d === 0) R(g, X + 8, Y + 1, 1, 1, '#ffd24a')
  } else if (p.headgear === 'topper') {
    R(g, X + 0.5, Y + 2, 16, 1.5, colour)
    R(g, X + 3.5, Y - 3, 10, 5, colour)
    R(g, X + 3.5, Y + 0.5, 10, 1.5, '#a5382c')
    R(g, X + 4.5, Y - 2.5, 1, 3, 'rgba(255,255,255,.4)')
    R(g, X + 0.5, Y + 3, 16, 0.5, 'rgba(0,0,0,.3)')
  } else if (p.headgear === 'phones') {
    R(g, X + 3, Y - 1, 11, 1.5, colour)
    if (side) {
      R(g, X + 6, Y - 0.5, 2, 6, colour)
      R(g, X + 5, Y + 5, 4, 5, colour)
      R(g, X + 6, Y + 6, 2, 3, mix(colour, '#ffffff', 0.4))
    } else
      for (const x of [1, 14]) {
        R(g, X + x + (x > 9 ? -0.5 : 1), Y, 1.5, 5, colour)
        R(g, X + x - 0.5, Y + 5, 3, 5, colour)
        R(g, X + x, Y + 6, 1, 3, mix(colour, '#ffffff', 0.4))
      }
  } else if (p.headgear === 'wreath') {
    R(g, X + 2, Y + 2, 13, 1.5, '#4f8a3a')
    for (let i = 0; i < 5; i++) {
      const x = 1.5 + i * 2.75,
        y = i % 2 ? 1 : 1.5
      R(g, X + x, Y + y + 0.5, 2.5, 1.5, i % 2 ? '#fff6e6' : colour)
      R(g, X + x + 0.5, Y + y, 1.5, 2.5, i % 2 ? '#fff6e6' : colour)
      R(g, X + x + 1, Y + y + 1, 0.5, 0.5, '#ffd24a')
    }
  } else if (p.headgear === 'straw') {
    R(g, X - 1, Y + 2, 18, 2, colour)
    R(g, X + 3.5, Y - 1.5, 10, 4, colour)
    R(g, X + 3.5, Y + 1, 10, 1, '#a5382c')
    for (let x = -0.5; x < 17; x += 1.5) R(g, X + x, Y + 2.5, 0.5, 1, DIM)
    R(g, X + 5, Y - 1, 4, 0.5, 'rgba(255,255,255,.4)')
  } else {
    R(g, X + 1, Y + 2, 15, 2, colour)
    R(g, X + 3, Y - 1, 11, 3, colour)
    R(g, X + 3, Y + 1, 11, 1, 'rgba(0,0,0,.3)')
  }
}

/** Beards other than the plain ones; what hangs down comes over a scarf. */
function whiskers(g: Ctx, p: Look, d: number, Y: number) {
  if (!p.whiskers || d === 3) return
  const hair = p.beardHair ?? p.hair,
    light = mix(hair, '#ffffff', 0.25),
    deep = mix(hair, '#201030', 0.3),
    r = (x: number, y: number, w: number, h: number, c = hair) =>
      R(g, X + x, Y + y, w, h, c)
  if (d === 0) {
    switch (p.whiskers) {
      case 'stubble': {
        const c = mix(p.skin, hair, 0.35)
        r(3, 9.5, 1.5, 3.5, c)
        r(12.5, 9.5, 1.5, 3.5, c)
        r(4, 11, 9, 2, c)
        r(6, 10.5, 5, 1, c)
        return
      }
      case 'goatee':
        r(7, 12, 3.5, 2.5)
        r(7.5, 14.5, 2.5, 1)
        return
      case 'chops':
        for (const x of [3, 11.5]) r(x, 5, 2.5, 7)
        r(4, 11, 2.5, 1.5)
        r(10.5, 11, 2.5, 1.5)
        return
      case 'curled':
        r(5.5, 10.5, 6, 1.5)
        for (const x of [4, 11.5]) r(x, 9.5, 1.5, 1.5)
        for (const x of [3.5, 12.5]) r(x, 8.5, 1, 1.5)
        return
      case 'circle':
        r(6, 10, 5.5, 4)
        r(7, 14, 3.5, 0.5)
        r(7.5, 11, 2.5, 1, p.skin)
        return
    }
    r(3, 8, 1.5, 4)
    r(12.5, 8, 1.5, 4)
    r(3.5, 10, 10, 4.5)
    if (p.whiskers === 'long') {
      r(4.5, 14, 8, 3)
      r(5.5, 17, 6, 2)
      r(7, 19, 3, 1.5)
      r(6, 13.5, 0.5, 4, light)
      r(10.5, 13.5, 0.5, 4, deep)
      r(8.5, 14.5, 0.5, 4, deep)
    } else {
      r(5, 14, 7, 1)
      r(7, 14.5, 3, 5.5)
      for (const y of [15.5, 17]) r(7, y, 3, 0.5, deep)
      r(7, 18.5, 3, 1, '#ffd24a')
    }
    r(6, 10, 5.5, 0.5, light)
    return
  }
  switch (p.whiskers) {
    case 'stubble':
      return r(8, 10.5, 6, 2.5, mix(p.skin, hair, 0.35))
    case 'goatee':
      r(11.5, 12, 2.5, 2)
      return r(12, 14, 1.5, 1)
    case 'chops':
      r(8, 5, 2.5, 7)
      return r(9, 11, 3, 1.5)
    case 'curled':
      r(11.5, 10.5, 3, 1.5)
      return r(11, 9.5, 1, 1.5)
    case 'circle':
      r(11, 10.5, 3.5, 1)
      r(11, 11, 1, 2)
      return r(11, 12.5, 3, 1.5)
  }
  r(8, 8, 1.5, 4)
  r(8, 10, 6.5, 4)
  if (p.whiskers === 'long') {
    r(9, 14, 5.5, 3)
    r(10, 17, 4, 2)
    r(11, 19, 2, 1)
    r(12, 12, 0.5, 5, light)
  } else {
    r(11, 14, 3, 5.5)
    for (const y of [15.5, 17]) r(11, y, 3, 0.5, deep)
    r(11, 18.5, 3, 1, '#ffd24a')
  }
}

/** Freckles, a scar and the like; the side `d` = 1 is drawn mirrored. */
function mark(g: Ctx, p: Look, d: number, Y: number) {
  if (!p.mark || d === 3) return
  const r = (x: number, y: number, w: number, h: number, c: string) =>
      R(g, X + x, Y + y, w, h, c),
    deep = mix(p.skin, '#8a3a1c', 0.5)
  if (p.mark === 'freckles')
    for (const [x, y] of d
      ? [
          [9.5, 9.5],
          [10.5, 10.5],
          [12, 10],
        ]
      : [
          [4, 9.5],
          [5, 10.5],
          [6, 9.5],
          [7, 10.5],
          [9.5, 10.5],
          [10.5, 9.5],
          [11.5, 10.5],
          [12.5, 9.5],
        ])
      r(x, y, 0.5, 0.5, deep)
  if (p.mark === 'paint')
    for (const x of d ? [9.5] : [4, 11])
      for (const [i, c] of ['#d2342c', '#fff6e6', '#3f5a94'].entries())
        r(x, 10 + i * 0.5, 2.5, 0.5, c)
  // The others are on one side of the face only.
  if (d === 1) return
  if (p.mark === 'mole') r(d ? 12 : 11, 11, 0.5, 0.5, INK)
  if (p.mark === 'scar') {
    r(d ? 11.5 : 11, 5, 0.5, 6, mix(p.skin, '#c03a3a', 0.6))
    for (const y of [6, 10])
      r(d ? 11 : 10.5, y, 1.5, 0.5, mix(p.skin, '#c03a3a', 0.6))
  }
  if (p.mark === 'plaster') {
    r(d ? 9.5 : 11, 10, 3, 1.5, '#f7e2b8')
    r(d ? 10.5 : 12, 10, 1, 1.5, '#d8b888')
  }
}

/** The colour of the eyes and the plain beards. */
function eyesAndBeard(g: Ctx, p: Look, side: boolean, Y: number) {
  const beard = p.beardHair ?? p.hair
  if (p.eyes)
    for (const x of side ? [11] : [6, 10]) R(g, X + x, Y + 8, 1, 1.5, p.eyes)
  if (side) {
    if (p.beard) R(g, X + 8, Y + 10, 6, 4, beard)
    if (p.moustache) R(g, X + 11, Y + 10.5, 3.5, 1.5, beard)
  } else if (p.beard) R(g, X + 4, Y + 10, 9, 4, beard)
}

/** What lies over a scarf: marks, long beards and earrings. */
function trimmings(g: Ctx, p: Look, d: number, Y: number) {
  mark(g, p, d, Y)
  whiskers(g, p, d, Y)
  if (p.ears && d !== 3)
    for (const x of d ? [8] : [2.5, 13.5]) {
      R(g, X + x, Y + 9, 1, 2, p.ears)
      R(g, X + x, Y + 9, 0.5, 0.5, '#ffffff')
    }
}

/** The mouth from the front, and the moustache above it. */
function mouth(g: Ctx, p: Look, Y: number) {
  const low = p.moustache || p.whiskers === 'curled'
  if (p.moustache) R(g, X + 6, Y + 10.5, 5, 1.5, p.beardHair ?? p.hair)
  R(g, X + 7.5, Y + (low ? 12 : 11), 2.5, 0.5, '#a04a3a')
  if (p.beard) R(g, X + 7, Y + 11, 3, 1, '#a04a3a')
}

/**
 * Side `d` and step `f` of someone; whoever sits is seen from the front or the side. With `large`
 * it is as large as the drawing, for those who get more clothes drawn on top.
 */
export function person(
  p: Look,
  d: number,
  f: number,
  sitting = false,
  large = false,
  /**
   * Seen from the front: closed eyes. And arms that hold something, which is drawn
   * elsewhere. With `upper` only head and body are drawn, looking to the right from the
   * side, without an edge and with three units of room above the head; it is called to
   * draw more on top of them.
   */
  {
    shut = false,
    bent = false,
    upper,
  }: { shut?: boolean; bent?: boolean; upper?: (g: Ctx) => void } = {},
) {
  const high =
      (upper ||
        (p.hat
          ? p.headgear
          : p.cut &&
            ['bun', 'buns', 'curls', 'mohawk', 'spikes'].includes(p.cut))) &&
      !sitting
        ? 3
        : 0,
    [c, g] = mk(18, 31 + high),
    s = f === 1 ? 1 : f === 3 ? -1 : 0,
    b = f % 2 ? 1 : 0,
    Y = sitting ? 3 : b,
    side = d === 1 || d === 2,
    bald = p.cut === 'bald',
    shaved = bald || p.cut === 'mohawk' || p.cut === 'ring',
    thick = p.top === 'coat' || p.top === 'puffer' || p.top === 'rain',
    hand = p.gloves ?? p.skin,
    sleeve = p.top === 'tshirt' ? 3 : 6
  // Room above the head; the feet stay at the lower edge.
  g.translate(0, high)
  if (!upper) legs(g, p, side, s, sitting)
  R(g, X + (side ? 4 : 3), Y + 13, side ? 9 : 11, 11, p.shirt)
  R(g, X + (side ? 4 : 3), Y + 21, side ? 9 : 11, 2, p.pants)
  pattern(g, p, d, Y)
  if (p.bottom === 'skirt' && !sitting) {
    R(g, X + (side ? 4 : 3), Y + 21, side ? 9 : 11, 2, p.pants)
    R(g, X + (side ? 3 : 2), Y + 23, side ? 11 : 13, 3, p.pants)
    for (let x = 4; x < 14; x += 3) R(g, X + x, Y + 23, 0.5, 3, DIM)
  }
  if (thick) cover(g, p, d, Y)
  R(g, X + 11, Y + 13, 2, 10, DIM)
  if (p.apron && d !== 3) R(g, X + 5, Y + 16, 7, 8, '#fff3dc')
  if (upper) {
    // The arms reach for the vehicle and are drawn along with it.
  } else if (side) {
    if (p.raised) {
      // The arm is bent, the hand in front of the chest.
      R(g, X + 7, Y + 14, 3, 4, p.shirt)
      R(g, X + 7, Y + 16, 6, 2.5, p.shirt)
      R(g, X + 7, Y + 18, 6, 0.5, DIM)
      R(g, X + 12.5, Y + 15.5, 2.5, 2.5, hand)
    } else if (!bent) {
      R(g, X + 7 + s, Y + 14, 3, 8, hand)
      R(g, X + 7 + s, Y + 14, 3, sleeve, p.shirt)
      R(g, X + 7 + s, Y + 14, 1, 6, DIM)
    }
  } else
    for (const [a, k] of [
      [1, s],
      [14, -s],
    ]) {
      const up = p.raised && a === (d === 3 ? 1 : 14)
      if (up) {
        R(g, X + a, Y + 14, 2, 4, p.shirt)
        R(g, X + a, Y + 12, 2.5, 3, hand)
        continue
      }
      if (bent) {
        R(g, X + a, Y + 14, 2, 4, p.shirt)
        continue
      }
      R(g, X + a, Y + 14, 2, 7 + k, hand)
      R(g, X + a, Y + 14, 2, sleeve === 3 ? 3 : 5 + k, p.shirt)
    }
  R(g, X + 3, Y + 3, 11, 10, p.skin)
  R(g, X + 4, Y + 12, 9, 1, 'rgba(150,60,30,.35)')
  const // Some things are worn over the hair and hide nothing that stands up from it.
    open = !p.hat || ['band', 'phones', 'wreath'].includes(p.headgear as string)
  const crown = shaved ? p.skin : p.hair
  R(g, X + (shaved ? 4 : 3), Y, shaved ? 9 : 11, 4, crown)
  if (shaved) R(g, X + 3, Y + 1, 11, 3, crown)
  if (!shaved) R(g, X + 2, Y + 1, 13, 3, crown)
  R(g, X + 4, Y + 1, 5, 1, shaved ? mix(p.skin, '#ffffff', 0.35) : p.hl)
  locks(g, p, d, Y)
  if (d === 0) {
    if (shut) for (const x of [5.5, 9.5]) R(g, X + x, Y + 9, 2, 0.5, INK)
    else for (const x of [6, 10]) R(g, X + x, Y + 7, 1, 3, INK)
    R(g, X + 4, Y + 10, 2, 1, '#ef9a80')
    R(g, X + 11, Y + 10, 2, 1, '#ef9a80')
    eyesAndBeard(g, shut ? { ...p, eyes: undefined } : p, false, Y)
  } else if (side) {
    R(g, X + 11, Y + 7, 1, 3, INK)
    R(g, X + 14, Y + 9, 1, 1, p.skin)
    eyesAndBeard(g, p, true, Y)
  }
  if (p.scarf) {
    R(g, X + 3, Y + 12, 11, 2, p.scarf)
    R(g, X + (d === 3 ? 8 : 4), Y + 13, 3, 5, p.scarf)
  }
  trimmings(g, p, d, Y)
  if (open) {
    crest(g, p, d, Y)
    if (!shaved) {
      R(g, X + 5, Y + 0.5, 3, 0.5, p.hl)
      R(g, X + 8.5, Y + 1.5, 3, 0.5, p.hl)
    }
  }
  if (p.hat) hat(g, p, d, Y)
  if (p.top !== 'overall' && p.top !== 'jacket' && !thick)
    for (let i = 0; i < 4; i++)
      R(
        g,
        X + (side ? 5 : 4) + i * 2.5,
        Y + 14 + (i % 2) * 3,
        0.5,
        2.5,
        'rgba(255,255,255,.2)',
      )
  if (p.top !== 'overall' && !thick)
    R(g, X + (side ? 4 : 3), Y + 20.5, side ? 9 : 11, 0.5, '#3a2a20')
  if (d === 0) {
    if (!shut) for (const x of [6.5, 10.5]) R(g, X + x, Y + 7, 0.5, 0.5, '#fff')
    R(g, X + 8, Y + 9.5, 1.5, 0.5, 'rgba(150,60,30,.5)')
    mouth(g, p, Y)
  }
  glasses(g, p, d, Y, shut)
  upper?.(g)
  const drawing = p.child ? small(c, side, high, Y, sitting) : c
  if (upper) return reduced(drawing, side, high, 0, 0, p.child)
  let o = outline(large ? drawing : reduced(drawing, side, high, Y, 0, p.child))
  if (d === 1) {
    const [m, h] = mk(o.w, o.h)
    h.scale(-1, 1)
    put(h, o, -o.w, 0)
    o = m
  }
  return o
}
export const P: Record<'du', Look> = {
  du: {
    skin: '#f2b88c',
    hair: '#8a4a24',
    hl: '#b86d35',
    shirt: '#e0563f',
    pants: '#3f5a94',
    shoe: '#5a3420',
    scarf: '#ffd24a',
  },
}
/* Autos: d = 0 nach unten, 1 links, 2 rechts, 3 nach oben */
/** The paint of a car: main, light and dark tone. */
export interface Paint {
  m: string
  r: string
  d: string
}
export function auto(p: Paint, d: number, f: number, drv: boolean) {
  const sd = d === 1 || d === 2
  if (sd) {
    const [c, g] = mk(52, 29)
    R(g, 14, 1, 22, 3, p.r)
    R(g, 12, 3, 27, 2, p.r)
    R(g, 10, 5, 31, 8, p.m)
    R(g, 13, 5, 11, 7, '#8fd0e6')
    R(g, 27, 5, 11, 7, '#8fd0e6')
    R(g, 38, 8, 2, 4, '#8fd0e6')
    R(g, 13, 5, 11, 2, '#c8ecf5')
    R(g, 27, 5, 11, 2, '#c8ecf5')
    if (drv) {
      R(g, 29, 5, 6, 7, P.du.skin)
      R(g, 28, 4, 7, 3, P.du.hair)
      R(g, 28, 5, 2, 5, P.du.hair)
      R(g, 33, 8, 1, 2, '#2b1a24')
    }
    R(g, 1, 12, 49, 10, p.m)
    R(g, 2, 11, 46, 2, p.r)
    R(g, 1, 18, 49, 4, p.d)
    R(g, 25, 12, 1, 8, p.d)
    R(g, 20, 14, 4, 1, p.d)
    R(g, 0, 20, 51, 2, '#c4c8d0')
    R(g, 48, 13, 3, 4, '#ffe695')
    R(g, 0, 13, 3, 4, '#d2342c')
    for (const x of [11, 39]) {
      disc(g, x, 22, 6, 6, p.d)
      disc(g, x, 22, 5, 5, '#26242c')
      disc(g, x, 22, 2, 2, '#c4c8d0')
      const a = f * 0.8
      R(g, x + Math.cos(a) * 3.4, 22 + Math.sin(a) * 3.4, 1, 1, '#8a8f98')
    }
    R(g, 4, 15, 16, 0.5, p.r)
    R(g, 27, 15, 20, 0.5, p.r)
    R(g, 24.5, 5, 2.5, 7, p.m)
    line(g, 16, 11, 20, 6, 0.5, '#eef9fc')
    line(g, 30, 11, 33, 6, 0.5, '#eef9fc')
    R(g, 21, 16.5, 3, 0.5, '#c4c8d0')
    R(g, 48.5, 13.5, 1.5, 1, '#fff')
    for (const x of [11, 39])
      for (let i = 0; i < 5; i++) {
        const a = f * 0.8 + i * 1.257
        R(
          g,
          x + 0.5 + Math.cos(a) * 3.2,
          22.5 + Math.sin(a) * 3.2,
          0.5,
          0.5,
          '#e4e7ec',
        )
      }
    R(g, 5, 24, 41, 0.5, 'rgba(0,0,0,.35)')
    R(g, 38, 2, 0.5, 3, '#3a3a44')
    let o = outline(c, '#241a24')
    if (d === 1) {
      const [m, h] = mk(o.w, o.h)
      h.scale(-1, 1)
      put(h, o, -o.w, 0)
      o = m
    }
    return o
  }
  const [c, g] = mk(30, 40),
    up = d === 3
  R(g, 1, 29, 5, 10, '#26242c')
  R(g, 24, 29, 5, 10, '#26242c')
  R(g, 5, 0, 20, 2, p.r)
  R(g, 3, 2, 24, 12, p.r)
  R(g, 4, 3, 2, 9, '#fff8')
  R(g, 3, 13, 24, 9, p.m)
  R(g, 5, 14, 20, 7, '#8fd0e6')
  R(g, 5, 14, 20, 2, '#c8ecf5')
  if (drv) {
    const x = up ? 8 : 16
    R(g, x, 15, 7, 6, up ? P.du.hair : P.du.skin)
    R(g, x, 14, 7, 3, P.du.hair)
    if (!up) {
      R(g, x + 1, 18, 1, 2, '#2b1a24')
      R(g, x + 5, 18, 1, 2, '#2b1a24')
    }
  }
  R(g, 1, 21, 28, 15, p.m)
  R(g, 2, 21, 26, 2, p.r)
  R(g, 1, 31, 28, 5, p.d)
  if (!up) {
    R(g, 8, 24, 1, 5, p.d)
    R(g, 21, 24, 1, 5, p.d)
  }
  for (const x of [2, 23]) R(g, x, 27, 5, 4, up ? '#d2342c' : '#ffe695')
  R(g, 0, 33, 30, 2, '#c4c8d0')
  line(g, 7, 20, 12, 15, 0.5, '#eef9fc')
  line(g, 9, 20, 14, 15, 0.5, '#eef9fc')
  R(g, 4, 0.5, 21, 0.5, '#fff6')
  R(g, 2, 22.5, 26, 0.5, p.d)
  for (let i = 0; i < 4; i++) R(g, 9, 24 + i, 12, 0.5, up ? p.d : '#26242c')
  for (const x of [2, 23]) {
    R(g, x, 27, 5, 0.5, '#c4c8d0')
    R(g, x + 1, 28, 1.5, 1.5, '#fff')
  }
  R(g, 14.5, 22.5, 1.5, 1.5, '#c4c8d0')
  R(g, 8, 30, 14, 4.5, '#fff')
  R(g, 8, 30, 1.5, 4.5, '#2f5ac0')
  plate(g, 'UN', 10.5, 31)
  R(g, 15, 32, 1, 0.5, '#c98a2c')
  plate(g, 'MH', 16.5, 31)
  for (const x of [1, 24])
    for (let y = 34; y < 39; y++) R(g, x, y, 5, 0.5, '#3c3a44')
  return outline(c, '#241a24')
}
export const plate = (g: Ctx, s: string, x: number, y: number) =>
  [...s].forEach((ch, i) =>
    [...FONT[ch]].forEach(
      (b, k) =>
        b === '1' &&
        R(
          g,
          x + i * 2 + (k % 3) / 2,
          y + ((k / 3) | 0) / 2,
          0.5,
          0.5,
          '#1c1c28',
        ),
    ),
  )
export const LACK = [
  { m: '#d2432f', r: '#ee6a4a', d: '#962a22' },
  { m: '#3f7fc0', r: '#66a8e0', d: '#2a5690' },
  { m: '#e8b030', r: '#ffd35c', d: '#b07a1c' },
]
