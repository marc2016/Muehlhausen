// The springs where the brooks begin: a pool in a ring of mossy stones, with clear water
// that wells up through white sand, and more of it that runs out of a small ledge of rock.
import {
  type Canvas,
  type Ctx,
  disc,
  half,
  hash,
  line,
  mix,
  mk,
  noise,
  outline,
  put,
  R,
  pixels,
  type SeasonName,
  SEASONS,
} from './art'
import { PROPS } from './houses'
import { text } from './signs'

/** The water moves in so many pictures, each shown for `BEAT` milliseconds. */
export const BEATS = 6
export const BEAT = 170
/** From the foot of the picture up to the middle of the pool, in units. */
export const UP = 21

const WIDE = 92,
  CX = 45,
  CY = 42,
  TALL = CY + UP + 1,
  /** The open water, in units to each side and up and down. */
  RX = 16.5,
  RY = 14,
  DARK = '#2f2a20',
  /** Where sand boils up with the water, from the middle of the pool: place and size. */
  BOILS = [
    [-5, 2, 3],
    [4, 6, 2.4],
    [-1, -4, 1.9],
  ]

interface Tones {
  water: string[]
  foam: string
  moss: string[]
  rock: string[]
}
const TONES: Record<'warm' | 'cold', Tones> = {
  warm: {
    water: ['#b9bd93', '#86bdae', '#4fa3a8', '#2f8496', '#226a82'],
    foam: '#effafc',
    moss: ['#4d7d34', '#6b9f3f', '#93c153'],
    rock: ['#5f594c', '#8a8270', '#aaa189', '#cbc2a6'],
  },
  cold: {
    water: ['#a9b7ab', '#82b2b2', '#5299a9', '#357d95', '#286580'],
    foam: '#f4fbff',
    moss: ['#566b40', '#73874c', '#94a463'],
    rock: ['#5a5c60', '#83868a', '#a3a6a8', '#c3c6c6'],
  },
}

/** A stone that the water has rounded, its foot wet and its top in the light. */
function stone(
  g: Ctx,
  x: number,
  y: number,
  r: number,
  n: number,
  t: Tones,
  sn: boolean,
) {
  const grey = mix(
      t.rock[1],
      hash(n, 1, 71) < 0.5 ? '#7d8088' : '#9a8a6c',
      0.45,
    ),
    flat = 0.68 + hash(n, 2, 71) * 0.14
  disc(g, x, y + 0.5, r + 0.5, r * flat + 0.5, DARK)
  disc(g, x, y, r, r * flat, mix(grey, '#22303a', 0.28))
  disc(g, x - 0.5, y - 0.5, r - 0.5, r * flat - 0.5, grey)
  disc(
    g,
    x - r * 0.2,
    y - r * 0.3,
    r * 0.55,
    r * 0.3,
    mix(grey, '#fff6dc', 0.35),
  )
  if (sn) {
    disc(g, x - 0.5, y - r * 0.4, r * 0.75, r * 0.28, '#f6faff')
    R(g, x - r * 0.5, y - r * 0.05, r * 0.9, 0.5, '#c9d9ea')
  } else if (hash(n, 3, 71) < 0.55) {
    // Moss hangs over one side.
    const side = hash(n, 4, 71) < 0.5 ? -1 : 1
    disc(g, x + side * r * 0.35, y - r * 0.3, r * 0.5, r * 0.28, t.moss[1])
    R(g, x + side * r * 0.35 - 1, y - r * 0.55, 1.5, 0.5, t.moss[2])
    R(g, x + side * r * 0.55, y, 0.5, 1, t.moss[0])
  }
}

/** The ledge: layers of pale stone, a dark cleft and a mossy top. */
function ledge(t: Tones, sn: boolean): Canvas {
  const w = 31,
    h = 27,
    [c, g] = mk(w, h)
  pixels(g, 0, 0, w, h, (X, Y) => {
    const x = X / 2,
      y = Y / 2,
      top = 3.5 + noise(X, 4, 11, 71) * 3.5 + Math.abs(x - 17) ** 2 * 0.032,
      left = 1 + noise(3, Y, 9, 72) * 3 + Math.max(0, 9 - y) * 0.2,
      right = w - 1 - noise(8, Y, 9, 73) * 3
    if (y < top || x < left || x > right || y > h - 1 - noise(X, 9, 9, 74) * 2)
      return null
    // The cleft that the water comes out of
    const cleft = Math.hypot((x - 10.5) / 4, (y - 13) / 3.2)
    if (cleft < 1) return cleft < 0.7 ? '#141d22' : '#2a332f'
    const deep = y - top
    if (sn && deep < 2.5 + noise(X, 2, 7, 75) * 1.5)
      return deep < 1.8 ? '#f8fbff' : '#d3e0ee'
    if (!sn && deep < 1.5 + noise(X, 5, 5, 76) * 5)
      return t.moss[deep < 1 ? 2 : hash(X >> 1, Y >> 1, 77) < 0.55 ? 1 : 0]
    // Each layer lies a little askew, with a lit edge and a joint below it.
    const level = y + x * 0.16 + noise(X, 5, 17, 78) * 4,
      layer = Math.floor(level / 4.2),
      within = level - layer * 4.2
    if (within > 3.6) return t.rock[0]
    // Here and there a layer is cracked.
    const crack = (layer * 7.3 + hash(layer, 2, 79) * 9) % (w - 8)
    if (Math.abs(x - 5 - crack - within * 0.4) < 0.3) return t.rock[0]
    if (within < 0.6) return t.rock[3]
    const light = hash(layer, 1, 79) * 0.35 + (hash(X, Y, 80) - 0.5) * 0.2
    return mix(
      t.rock[1],
      t.rock[2],
      Math.max(0, Math.min(1, light + 0.9 - x / w)),
    )
  })
  return outline(c, DARK)
}

/** A plant of the banks, drawn from its foot. */
function plant(
  g: Ctx,
  name: string,
  x: number,
  foot: number,
  season: SeasonName,
  sn: boolean,
) {
  const [c, q] = mk(60, 72),
    [w, h] = PROPS[name](q, SEASONS[season], sn || season === 'kahl'),
    [d, e] = mk(w, h)
  put(e, c, 0, 0)
  // The fronds of a fern are too fine for an outline.
  const o = name === 'fern' ? d : outline(d, DARK)
  const left = half(x - o.w / 2),
    top = half(foot - o.h)
  if (name === 'fern') put(g, o, left + 0.5, top + 0.5)
  put(g, o, left, top)
}

/** Marsh marigolds: round shining leaves, and yellow flowers in spring. */
function marigolds(
  g: Ctx,
  x: number,
  y: number,
  n: number,
  season: SeasonName,
) {
  const faded = season === 'kahl' || season === 'herbst',
    leaves = faded
      ? ['#6a6a34', '#8d8a46', '#aca65e']
      : ['#2c6a34', '#43913f', '#73b94f']
  for (let i = 0; i < 7; i++) {
    const u = x + (hash(i, n, 81) - 0.5) * 11,
      v = y + (hash(i, n, 82) - 0.5) * 5
    disc(g, u, v + 0.5, 2, 1.2, leaves[0])
    disc(g, u, v, 1.5, 0.8, leaves[1])
    R(g, u - 1, v - 0.5, 1.5, 0.5, leaves[2])
  }
  if (season !== 'fruehling' && season !== 'sommer') return
  for (let i = 0; i < (season === 'sommer' ? 3 : 6); i++) {
    const u = half(x + (hash(i, n, 83) - 0.5) * 10),
      v = half(y - 1.5 + (hash(i, n, 84) - 0.5) * 5)
    R(g, u - 1, v, 2.5, 1, '#f2b81c')
    R(g, u - 0.5, v - 0.5, 1.5, 2, '#ffd92e')
    R(g, u, v, 0.5, 0.5, '#c77a12')
  }
}

/** Two posts with a board, so that everyone knows what this is. */
function board(sn: boolean): Canvas {
  const [c, g] = mk(27, 18)
  for (const x of [4, 21]) {
    R(g, x, 2, 2, 16, '#6b4a2e')
    R(g, x, 2, 0.5, 16, '#94683f')
  }
  R(g, 0, 2, 27, 8.5, '#a8733f')
  R(g, 0, 2, 27, 0.5, '#d09a5e')
  R(g, 0, 10, 27, 0.5, '#7b512b')
  for (let i = 0; i < 9; i++)
    R(g, hash(i, 1, 85) * 23, 3 + hash(i, 2, 85) * 6, 3, 0.5, '#9a6737')
  text(g, 'Quelle', 13.5, 4, '#2e1c10')
  if (sn) {
    R(g, 0, 1, 27, 1.5, '#fff')
    R(g, 0, 2.5, 27, 0.5, '#cddcec')
  }
  return outline(c, DARK)
}

/** The water of the pool. Where it gets shallow, the ground below the picture goes on. */
function water(g: Ctx, t: Tones, beat: number) {
  const phase = beat / BEATS
  pixels(g, CX - RX, CY - RY, RX * 2, RY * 2, (X, Y) => {
    const x = X / 2 - RX,
      y = Y / 2 - RY,
      d = Math.hypot(x / RX, y / RY) + (noise(X, Y, 9, 86) - 0.5) * 0.22
    if (d > 0.97) return null
    const grain = hash(X >> 1, Y >> 1, 87)
    let colour =
      t.water[
        Math.max(
          0,
          Math.min(4, Math.floor((1 - d) * 7 + ((X + Y) % 2) * 0.45 - 0.1)),
        )
      ]
    // Pebbles on the bed, as long as one can see it
    if (d > 0.5 && grain < 0.12) colour = mix(colour, '#e6dcb8', 0.4)
    else if (d > 0.5 && grain > 0.9) colour = mix(colour, '#3a4a42', 0.35)
    BOILS.forEach(([a, b, r], i) => {
      const far = Math.hypot(x - a, (y - b) * 1.25)
      // White sand dances above the vent.
      if (far < r)
        colour = mix(
          colour,
          '#f1e9cc',
          (1 - far / r) * 0.55 + hash(X, Y, 88 + beat) * 0.35,
        )
      // Rings run outwards over the water.
      const ring = (((far - r) / 4.5 - phase + i / 3) % 1) + 1
      if (far > r && far < r + 6.5 && ring % 1 < 0.16)
        colour = mix(colour, t.foam, 0.6 * (1 - (far - r) / 7.5))
    })
    return colour
  })
}

/** Water that falls from the cleft into the pool, from (x, y) down to `end`. */
function fall(
  g: Ctx,
  t: Tones,
  x: number,
  y: number,
  end: number,
  beat: number,
) {
  for (let v = y; v < end; v += 0.5) {
    const down = (v - y) / (end - y),
      wide = 3.5 + down * 2,
      left = half(x - wide / 2 - down * 2)
    R(g, left, v, half(wide), 0.5, '#8fcbdb')
    for (let i = 0; i < 4; i++) {
      // Threads of white that run down with the time
      const at = (v * 2 + hash(i, 1, 90) * 12 - (beat * 12) / BEATS + 48) % 12
      if (at < 6)
        R(g, left + (i * wide) / 4, v, 0.5 + (i % 2) * 0.5, 0.5, t.foam)
    }
  }
  const foot = x - 2
  disc(g, foot, end, 4.5, 1.6, '#a9dbe6')
  for (let i = 0; i < 11; i++) {
    const a = hash(i, beat, 91) * 6.28,
      r = 2 + hash(i, beat, 92) * 3.5
    R(
      g,
      half(foot + Math.cos(a) * r),
      half(end + Math.sin(a) * r * 0.45 - (i % 3)),
      i % 2 ? 1 : 1.5,
      0.5,
      t.foam,
    )
  }
}

/** In the cold the water of the spring is warmer than the air. */
function steam(g: Ctx, beat: number) {
  for (let i = 0; i < 7; i++) {
    const t = (beat / BEATS + hash(i, 1, 93)) % 1,
      x = CX + (hash(i, 2, 93) - 0.5) * 22 + Math.sin(t * 6.28 + i) * 1.5,
      y = CY + 5 - t * 19 - hash(i, 3, 93) * 7
    disc(
      g,
      half(x),
      half(y),
      2 + t * 2.5,
      1 + t,
      `rgba(255,255,255,${(Math.sin(t * Math.PI) * 0.2).toFixed(3)})`,
    )
  }
}

/**
 * A spring at one moment. `away` is the direction in which its brook leaves, as an
 * angle; no stones lie in its way.
 */
export function spring(season: SeasonName, away: number, beat: number) {
  const [c, g] = mk(WIDE, TALL),
    sn = season === 'winter',
    bare = sn || season === 'kahl',
    t = TONES[bare ? 'cold' : 'warm'],
    ring = Array.from({ length: 19 }, (_, i) => {
      const a = (i / 19) * Math.PI * 2 + (hash(i, 1, 94) - 0.5) * 0.12,
        r = 1.07 + hash(i, 2, 94) * 0.12
      return {
        a,
        n: i,
        x: CX + Math.cos(a) * RX * r,
        y: CY + Math.sin(a) * RY * r,
        r: 2.4 + hash(i, 3, 94) * 2.1,
      }
    })
      .filter(({ a }) => Math.cos(a - away) < 0.82)
      .sort((one, two) => one.y - two.y)
  water(g, t, beat)
  for (const one of ring)
    if (one.y < CY) stone(g, one.x, one.y, one.r, one.n, t, sn)

  const rock = ledge(t, sn)
  put(g, rock, CX + 5, CY - 30)
  if (!sn) plant(g, 'fern', CX + 29, CY - 16, season, sn)
  fall(g, t, CX + 16, CY - 15, CY - 3, beat)
  plant(g, 'fern', CX + 33, CY + 3, season, sn)

  // Cress drifts where the water is calm.
  if (!sn)
    for (let i = 0; i < 9; i++) {
      const x = half(CX - 12 + hash(i, 1, 95) * 6),
        y = half(CY + 3 + hash(i, 2, 95) * 6)
      disc(g, x, y, 1, 0.5, t.moss[i % 3])
    }
  for (const one of ring)
    if (one.y >= CY) stone(g, one.x, one.y, one.r, one.n, t, sn)

  // A flat slab to kneel on when one draws water
  disc(g, CX + 3, CY + 16.5, 9, 3.6, DARK)
  disc(g, CX + 3, CY + 16, 8.5, 3.2, t.rock[1])
  disc(g, CX + 3, CY + 15, 8.5, 3, sn ? '#eef4fb' : t.rock[2])
  disc(g, CX + 1, CY + 14.5, 5, 1.2, sn ? '#fff' : t.rock[3])
  if (!sn) line(g, CX + 5, CY + 13, CX + 8, CY + 17, 0.5, t.rock[1])

  plant(g, 'iris', CX - 21, CY + 8, season, sn)
  const sign = board(sn)
  put(g, sign, CX - 42, CY + 2)
  if (!sn) {
    marigolds(g, CX - 11, CY + 18, 1, season)
    marigolds(g, CX + 20, CY + 13, 2, season)
  }
  if (bare) steam(g, beat)
  return { c, dx: CX + 0.5 }
}
