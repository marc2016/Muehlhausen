import {
  type Ctx,
  hash,
  mix,
  mk,
  noise,
  pixels,
  put,
  R,
  rgb,
  type SeasonName,
} from './art'

/** How much of it there is: 0 is a village without a stain. */
export const WEAR = { much: 1 }

/** What the years have done to a house. */
export interface Age {
  /** Dirt on the walls and moss on the roof, from 0 (just painted) to 1. */
  wall: number
  roof: number
  /** What climbs up the wall: ivy, or vines that turn red in autumn. */
  climber: 'ivy' | 'vine' | null
  /** Plaster has come off in a place or two. */
  flaked: boolean
}
export function ageOf(id: number, garage = false): Age {
  const r = (n: number) => hash(id, n, 901),
    old = r(1),
    // One in four has been painted or roofed not long ago.
    grade = (v: number) => (v < 0.25 ? 0.12 : v < 0.8 ? 0.3 + v * 0.35 : 0.95),
    k = r(4),
    m = WEAR.much
  return {
    wall: m * grade(old),
    roof: m * grade(old * 0.5 + r(2) * 0.5),
    climber: garage || k > 0.075 * m ? null : k < 0.05 * m ? 'ivy' : 'vine',
    flaked: old > 0.8 && r(5) < 0.5,
  }
}

type Tint = [colour: string, strength: number] | null
/** Changes what has been painted, but never paints where nothing is. Whole pixels. */
function tint(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  f: (X: number, Y: number) => Tint,
) {
  const a = Math.max(0, Math.round(x * 2)),
    b = Math.max(0, Math.round(y * 2)),
    W = Math.min(g.canvas.width - a, Math.round(w * 2)),
    H = Math.min(g.canvas.height - b, Math.round(h * 2))
  if (W < 1 || H < 1) return
  const image = g.getImageData(a, b, W, H),
    { data } = image
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const o = (j * W + i) * 4
      if (data[o + 3] < 255) continue
      const t = f(i, j)
      if (!t) continue
      const c = rgb(t[0])
      for (let n = 0; n < 3; n++) data[o + n] += (c[n] - data[o + n]) * t[1]
    }
  g.putImageData(image, a, b)
}

const SOOT = '#4b443c',
  ALGAE = '#66713f'
interface Hole {
  x: number
  y: number
  w: number
  h: number
}
/**
 * The marks of the weather on a wall: splashes and green at its foot, streaks below
 * the eaves and the sills, and bricks or plaster that are not quite even.
 */
export function wornWall(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  id: number,
  { wall: age, flaked }: Age,
  kind: 'brick' | 'plaster' | 'other',
  sills: Hole[],
) {
  if (!WEAR.much) return
  const s = id * 7 + 3,
    brick = kind === 'brick',
    W = w * 2,
    H = h * 2
  // Steps of a few shades, as pixels are painted, not a smooth haze
  tint(g, x, y, w, h, (X, Y) => {
    const up = H - Y,
      n = noise(X, Y, 9, s),
      grain = hash(X, Y, s),
      // The foot: higher here, lower there, greenest at the downpipe and the corner
      corner = Math.max(0, 1 - Math.min(X, W - X) / 14),
      foot = 4 + 15 * age * noise(X, 0, 13, s + 1) + corner * 12 * age
    if (up < foot + (grain - 0.5) * 5) {
      const green = noise(X, 7, 22, s + 2) + corner * 0.3 > 0.52
      return [
        green ? ALGAE : SOOT,
        (up < foot * 0.5 ? 0.34 : 0.19) * (0.65 + age * 0.65),
      ]
    }
    // Water that came over the gutter
    const run = noise(X, 3, 3.2, s + 3) * noise(X, 9, 30, s + 4),
      deep = (run - 0.3) * 190 * age
    if (Y < deep && grain > (Y / deep) * 0.75)
      return [SOOT, brick ? 0.16 : 0.12]
    // Large patches that are a shade darker, or paler where brick has bloomed
    if (
      brick &&
      noise(X, Y, 20, s + 5) > 0.8 - age * 0.1 &&
      grain < 0.5 &&
      n > 0.45
    )
      return ['#e6dccb', 0.2]
    if (noise(X, Y, 34, s + 6) > 0.66 && grain < 0.8)
      return [SOOT, (brick ? 0.08 : 0.05) * (0.4 + age)]
    return null
  })
  // Streaks below both ends of the sills
  for (const [i, o] of sills.entries())
    for (const side of [0, 1]) {
      const k = hash(id, i * 2 + side, 911)
      if (k > 0.25 + age * 0.55) continue
      const long = 3 + k * 9 + age * 4
      tint(g, o.x + (side ? o.w : -1.5), o.y + o.h, 1.5, long, (X, Y) =>
        hash(X, Y >> 1, s + i) > (Y / (long * 2)) * 0.9
          ? [SOOT, brick ? 0.3 : 0.2]
          : null,
      )
    }
  const free = (a: number, b: number, c: number, d: number) =>
    sills.every(
      (o) =>
        a + c < o.x - 3 ||
        a > o.x + o.w + 3 ||
        b + d < o.y - 2 ||
        b > o.y + o.h + 4,
    )
  if (kind === 'plaster') {
    // A fine crack
    if (age > 0.35 && hash(id, 1, 912) < 0.55)
      for (let t = 0; t < 8; t++) {
        let a = x + 6 + hash(id, t, 913) * (w - 12),
          b = y + 6 + hash(id, t, 914) * (h * 0.5)
        if (!free(a - 4, b, 8, 12)) continue
        for (let n = 0; n < 22; n++) {
          R(g, a, b, 0.5, 0.5, 'rgba(70,60,50,.5)')
          b += 0.5
          a +=
            hash(n >> 1, id, 915) < 0.4
              ? 0.5
              : hash(n, id, 916) < 0.25
                ? -0.5
                : 0
        }
        break
      }
    // Plaster that has come off and shows the bricks
    if (flaked)
      for (let t = 0; t < 12; t++) {
        const a = Math.round(x + 4 + hash(id, t, 917) * (w - 20)),
          b = Math.round(y + h - 15 - hash(id, t, 918) * 6)
        if (!free(a, b, 11, 8)) continue
        pixels(g, a, b, 11, 8, (X, Y) => {
          const d =
            Math.hypot((X - 11) / 11, (Y - 8) / 8) +
            (noise(X, Y, 4, s) - 0.5) * 0.9
          if (d > 0.92) return null
          if (d > 0.76) return '#a89c86'
          const row = (Y / 3) | 0
          return Y % 3 === 2 || (X + (row & 1) * 4) % 8 === 7
            ? '#9c8d7c'
            : hash((X + (row & 1) * 4) >> 3, row, s) < 0.5
              ? '#a4583f'
              : '#b3674b'
        })
        break
      }
  }
}

const MOSS = ['#56692f', '#6c8038', '#879a4b'],
  LICHEN = ['#b9bd9c', '#c9a94e']
/**
 * Moss, lichen and uneven tiles on a slope. `up` tells how far a pixel is above the
 * lower edge of the roof, in units; null is not on this slope.
 */
export function wornRoof(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  id: number,
  { roof: age }: Age,
  up: (x: number, y: number) => number | null,
  stack?: { x: number; y: number } | null,
) {
  if (!WEAR.much) return
  const s = id * 5 + 1,
    // Moss likes one end of a roof more than the other, where a tree gives shade.
    side = hash(id, 1, 921) < 0.5
  tint(g, x, y, w, h, (X, Y) => {
    const a = X / 2,
      b = Y / 2,
      u = up(a, b)
    if (u === null) return null
    const row = Math.floor(Y / 8),
      tile = Math.floor((X + (row & 1) * 3) / 6),
      one = hash(tile, row, s),
      grain = hash(X, Y, s),
      end = side ? a / w : 1 - a / w
    // Cushions in the joints of the tiles, thick at the gutter
    const wet =
        noise(X, Y, 15, s + 1) * 0.62 +
        noise(X, Y, 5, s + 2) * 0.38 +
        Math.max(0, 1 - u / 13) * 0.16 +
        end * 0.12,
      bar = 0.97 - age * 0.24,
      joint = Y % 8 > 4 ? 0.06 : 0
    if (wet + joint > bar) {
      const d = wet + joint - bar
      return [
        MOSS[d < 0.025 ? 0 : grain < 0.3 ? 2 : grain < 0.45 ? 0 : 1],
        d < 0.025 ? 0.6 : 0.88,
      ]
    }
    // Soot below the chimney
    if (
      stack &&
      b + y > stack.y &&
      Math.abs(a + x - stack.x) < 5 + (b + y - stack.y) * 0.12 &&
      b + y - stack.y < 24 * age + 6 &&
      grain < 0.7
    )
      return [SOOT, 0.2]
    const spot = hash(X >> 1, Y >> 1, s + 3)
    if (spot > 1 - 0.012 * age && grain < 0.8)
      return [LICHEN[one < 0.75 ? 0 : 1], 0.6]
    // A few tiles were replaced, others have gone dark.
    if (one > 1 - 0.03 * age) return ['#d8b49a', 0.2]
    if (one < 0.07 * age) return ['#2a2320', 0.26]
    const shade = noise(X, Y * 0.35, 24, s + 4)
    if (shade > 0.64) return ['#2f2a26', 0.13 * (0.4 + age)]
    return null
  })
}

/** Dried puddles and moss along the edge of a flat roof. */
export function wornFlat(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  id: number,
  { roof: age }: Age,
) {
  if (!WEAR.much) return
  const s = id * 3 + 2
  tint(g, x, y, w, h, (X, Y) => {
    const n = noise(X, Y, 26, s) * 0.75 + noise(X, Y, 7, s + 1) * 0.25,
      rim = Math.max(0, 1 - Math.min(X, Y, w * 2 - X, h * 2 - Y) / 12),
      grain = hash(X, Y, s)
    if (noise(X, Y, 8, s + 2) + rim * 0.2 > 1.03 - age * 0.2)
      return [MOSS[grain < 0.3 ? 2 : 1], 0.7]
    const puddle = 0.72 - age * 0.12
    if (n > puddle) return [SOOT, n < puddle + 0.02 ? 0.28 : 0.13]
    return null
  })
}

const LEAVES: Record<string, string[]> = {
  ivy: ['#1f4a2c', '#2b5f35', '#3a7a40', '#5a9a4c'],
  vine: ['#2f6b2c', '#3f8a35', '#58a544', '#83c25a'],
  red: ['#6e1f1c', '#9c2d22', '#c2452a', '#e0793a'],
}
/** Ivy or vines that grow up a wall around its windows and doors. */
export function climbing(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  id: number,
  kind: 'ivy' | 'vine',
  season: SeasonName,
  holes: Hole[],
) {
  const s = id + 41,
    cold = season === 'winter' || season === 'kahl',
    bare = kind === 'vine' && cold,
    c = LEAVES[kind === 'vine' && season === 'herbst' ? 'red' : kind],
    left = hash(id, 1, 931) < 0.5,
    wide = Math.min(w * 0.66, 30 + hash(id, 2, 931) * 36),
    high = h * (0.72 + hash(id, 3, 931) * 0.3),
    reach = (a: number) => {
      // From the corner inwards it gets lower, with shoots that run ahead.
      const t = a / wide
      return t > 1
        ? 0
        : high * (1 - t ** 1.9) * (0.66 + 0.6 * noise(a * 2, 1, 9, s)) + 4
    },
    hit = (a: number, b: number, m: number) =>
      holes.some(
        (o) =>
          a > o.x - m && a < o.x + o.w + m && b > o.y - m && b < o.y + o.h + m,
      )
  const [layer, q] = mk(g.canvas.width / 2, g.canvas.height / 2)
  for (let n = 0; n < 9; n++) {
    // The stems
    let a = 2 + hash(id, n, 932) * wide * 0.55,
      b = 0
    const top = reach(a) * 0.95
    while (b < top) {
      const X = left ? x + a : x + w - a
      if (!hit(X, y + h - b, 1))
        R(
          q,
          X,
          y + h - b,
          b < top * 0.4 ? 1 : 0.5,
          1,
          bare ? '#6b4e39' : '#4a3a2a',
        )
      b += 0.5
      a += (hash(n, b * 2, s) - 0.42) * 1.1
      a = Math.max(0.5, a)
    }
  }
  // Dark below the leaves, so that they read as one plant and not as crumbs
  if (!bare)
    pixels(q, x - 1, y, w + 2, h + 1, (X, Y) => {
      const a = left ? X / 2 - 1 : w + 1 - X / 2,
        lush = reach(Math.max(0, a)) - (h - Y / 2)
      return a >= 0 &&
        lush > 1.5 + noise(X, Y, 5, s + 6) * 4 &&
        noise(X, Y, 9, s + 2) < 0.8 &&
        !hit(x - 1 + X / 2, y + Y / 2, -0.5)
        ? mix(c[0], '#101a14', 0.12)
        : null
    })
  if (!bare)
    for (let b = h; b > -1; b -= 1.5)
      for (let a = -1; a < wide; a += 1.5) {
        const A = a + (hash(a * 2, b * 2, s) - 0.5) * 2,
          B = b + (hash(b * 2, a * 2, s) - 0.5) * 2,
          lush = reach(Math.max(0, A)) - (h - B)
        if (A < 0 || lush < 0 || hash(a * 6, b * 6, s + 1) > 0.66 + lush / 9)
          continue
        if (noise(a * 2, (b - 0) * 2, 9, s + 2) > 0.88) continue
        const X = left ? x + A : x + w - A - 2,
          Y = y + B
        if (hit(X + 1, Y + 0.5, 0.5)) continue
        const k = hash(a * 4, b * 4, s + 3),
          tone = noise(a * 2, b * 2, 8, s + 4) + (k - 0.5) * 0.7,
          n = tone < 0.28 ? 0 : tone < 0.56 ? 1 : tone < 0.85 ? 2 : 3
        // A leaf: two points, lit from above
        R(q, X, Y + 1, 2, 0.5, 'rgba(25,30,20,.45)')
        R(q, X, Y, 2, 1, c[n])
        R(q, X + 0.5, Y + 1, 1, 0.5, c[Math.max(0, n - 1)])
        R(
          q,
          X + (k < 0.5 ? 0 : 1),
          Y,
          0.5,
          0.5,
          season === 'winter' && k < 0.45 ? '#ffffff' : c[Math.min(3, n + 1)],
        )
      }
  put(g, layer, 0, 0)
}

/** Grass and dandelions in the joint between the wall and the ground. */
export function atTheFoot(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  id: number,
  age: Age,
  season: SeasonName,
  doors: number[],
) {
  if (season === 'winter' || !WEAR.much) return
  const dry = season === 'herbst' || season === 'kahl',
    c = dry
      ? ['#5f6b2a', '#8a8434', '#b09a44']
      : ['#4c6b2a', '#5f8f2f', '#86b043']
  for (let a = 2; a < w - 4; a += 3) {
    const k = hash(id, a, 941)
    if (k > (noise(a, id, 11, 942) - 0.38) * (0.5 + age.wall * 1.5)) continue
    if (doors.some((d) => Math.abs(d - a) < 12)) continue
    for (let n = -2; n < 3; n++) {
      const tall = 1.5 + hash(a, n, id) * 4 - Math.abs(n) * 0.6
      for (let t = 0; t < tall; t += 0.5)
        R(
          g,
          x + a + n * 0.5 + (n * t) / 6,
          y - t,
          0.5,
          0.5,
          c[(n + 2 + (t > tall * 0.6 ? 1 : 0)) % 3],
        )
    }
    if (!dry && hash(a, 3, id) < 0.3) R(g, x + a, y - 5, 1.5, 1, '#ffd24a')
  }
}
