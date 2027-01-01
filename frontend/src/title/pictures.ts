import {
  wintry,
  type Canvas,
  disc,
  hash,
  line,
  mix,
  noise,
  outline,
  mk,
  pixels,
  R,
  raw,
  SEASONS,
  type SeasonName,
} from '../map/art'
import type { Building } from '../map/map'

// Pictures that only the title needs. Sizes are in units of two pixels, as in art.ts.

const plain = {
  x: 0,
  y: 0,
  h: 6,
  form: 'haus',
  shape: 'gabled',
  ridge: 'side',
  floors: 2,
} as const
/** Invented houses in the styles of the village; none copies a real one. */
export const HOUSES: Building[] = [
  { ...plain, w: 9, wall: 'rot', roof: 'anthrazit', ridge: 'front', h: 9 },
  { ...plain, w: 11, wall: 'weiss', roof: 'rot' },
  { ...plain, w: 10, wall: 'creme', roof: 'braun', floors: 1, h: 7 },
  { ...plain, w: 9, wall: 'dunkel', roof: 'rot', shape: 'hipped' },
  { ...plain, w: 8, wall: 'weiss', roof: 'anthrazit', ridge: 'front', h: 9 },
  { ...plain, w: 12, wall: 'sand', roof: 'grau', solar: 1 },
]

/** The wheel of the mill, turned by the angle `a`. */
export function wheel(a: number, snow: boolean): Canvas {
  const [c, g] = mk(50, 50),
    q = 25,
    at = (t: number, r: number): [number, number] => [
      q + Math.cos(t) * r,
      q + Math.sin(t) * r,
    ]
  for (let i = 0; i < 8; i++)
    line(g, q, q, ...at(a + (i * Math.PI) / 4, 20), 2, '#8a5a32')
  for (let i = 0; i < 120; i++) {
    const t = (i * Math.PI) / 60
    R(g, ...at(t, 20), 2, 2, '#6b4024')
    R(g, ...at(t, 14), 1, 1, '#7a4a2a')
  }
  for (let i = 0; i < 16; i++) {
    const t = a + (i * Math.PI) / 8
    line(g, ...at(t, 17), ...at(t, 23), 2, '#b07c48')
    if (snow && Math.sin(t) < -0.4) R(g, ...at(t, 23), 2, 1, '#ffffff')
  }
  disc(g, q, q, 3, 3, '#4a2a18')
  R(g, q - 1, q - 1, 2, 2, '#c9a06a')
  return outline(c)
}

/** The water below the wheel; `wave` moves its light. */
export function race(wave: number, snow: boolean): Canvas {
  const [c, g] = mk(60, 11)
  R(g, 0, 0, 60, 11, snow ? '#a9b6c8' : '#8a8478')
  for (let x = 0; x < 60; x += 6) R(g, x, 0, 0.5, 11, '#6a655f')
  R(g, 2, 2, 56, 9, '#3f86b8')
  for (let i = 0; i < 16; i++) {
    const x = (hash(i, 3) * 50 + wave * 3) % 50
    R(g, 3 + x, 3 + (i % 4) * 2, 4, 0.5, i % 3 ? '#7cc0e2' : '#e6f7fc')
  }
  return outline(c)
}

/** A cloud with a flat foot, light above and grey below. */
export function cloud(seed: number): Canvas {
  const w = 44 + Math.floor(hash(seed, 1) * 40),
    h = 26,
    [c, g] = mk(w, h),
    n = 4 + Math.floor(w / 18),
    puffs = Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1),
        r = 5 + Math.sin(t * Math.PI) * 6 + hash(seed, i, 2) * 3
      return [r + t * (w - 2 * r), h - 2 - r * 0.8, r]
    })
  pixels(g, 0, 0, w, h - 2, (X, Y) => {
    const x = X / 2,
      y = Y / 2
    let light = -9
    for (const [cx, cy, r] of puffs) {
      const dx = (x - cx) / r,
        dy = (y - cy) / r
      if (dx * dx + dy * dy < 1) light = Math.max(light, -dy - dx * 0.35)
    }
    if (light < -8) return null
    light += (noise(X, Y, 9, seed) - 0.5) * 0.5
    return light > 0.25
      ? '#ffffff'
      : light > -0.3
        ? '#eef5fb'
        : y > h - 6
          ? '#bccfe0'
          : '#d6e3ef'
  })
  return c
}

/** Hills repeat after so many pixels. */
export const HILL = 1024
/** A row of hills with woods, fields and, on the nearer one, small houses. */
export function hills(season: SeasonName, near: boolean): Canvas {
  const h = near ? 100 : 130,
    [c, g] = raw(HILL, h),
    S = SEASONS[season],
    haze = near ? 0.25 : 0.58,
    air = wintry(season) ? '#b9cfe2' : '#a9d0e2',
    far = (colour: string) => mix(colour, air, haze),
    grass = S.g.map(far),
    bare =
      season === 'winter'
        ? ['#5f7488', '#7d93a6', '#a3b6c6', '#e6eef6']
        : ['#5f5148', '#75655a', '#8d7c6e', '#a39284'],
    wood = (S.leaf?.[0] ?? bare).map(far),
    turn = (x: number, k: number) => Math.sin((x / HILL) * Math.PI * 2 * k),
    top = (x: number) =>
      Math.round(
        near
          ? 48 + turn(x + 90, 2) * 14 + turn(x, 5) * 6
          : 40 + turn(x + 300, 1) * 16 + turn(x + 40, 3) * 12,
      ),
    box = (x: number, y: number, w: number, high: number, colour: string) => {
      g.fillStyle = colour
      // What reaches over one edge comes in at the other.
      for (const at of [x, x - HILL]) g.fillRect(at, y, w, high)
    }
  for (let x = 0; x < HILL; x += 2) {
    const y = top(x) & ~1,
      field = Math.floor((x + turn(x, 7) * 12) / 86) % 3
    for (let Y = y; Y < h; Y += 2) {
      const furrow = field === 1 && (Y - y + (x >> 2)) % 10 < 4
      box(
        x,
        Y,
        2,
        2,
        Y === y
          ? grass[2]
          : furrow
            ? grass[3]
            : grass[hash(x, Y, 5) < 0.2 ? 0 : 1],
      )
    }
  }
  // Woods along the ridge
  for (let i = 0; i < HILL / 9; i++) {
    const x = i * 9,
      r = 6 + Math.floor(hash(i, 8) * 7)
    if (noise(x, 3, 90, near ? 4 : 9) < 0.5) continue
    const y = top(x)
    for (let k = -r; k < r; k += 2) {
      const high = Math.sqrt(r * r - k * k) * 1.3
      box(x + k + r, y - (high & ~1), 2, (high & ~1) + 4, wood[k < 0 ? 1 : 0])
      box(x + k + r, y - (high & ~1), 2, 2, wood[k < r / 2 ? 2 : 1])
    }
  }
  if (near)
    for (let i = 0; i < 13; i++) {
      const x = Math.floor((i + hash(i, 4) * 0.6) * (HILL / 13)) & ~1,
        w = 20 + (Math.floor(hash(i, 6) * 6) << 1),
        y = (top(x + w / 2) + 12) & ~1,
        roof = far(
          season === 'winter'
            ? '#f4f9ff'
            : ['#a84530', '#5a6070', '#8b5a3f'][i % 3],
        ),
        wall = far(['#f3f0e8', '#b7664c', '#efe0ba'][(i * 2) % 3])
      box(x, y, w, 12, wall)
      for (let k = 0; k < 5; k++)
        box(x - 2 + k * 2, y - 2 - k * 2, w + 4 - k * 4, 2, roof)
      for (let k = 4; k < w - 4; k += 8) box(x + k, y + 4, 4, 4, far('#4d6a80'))
    }
  return c
}

/** The ground: `road` for the street, else grass. */
export function ground(season: SeasonName, road: boolean): Canvas {
  const w = 256,
    h = road ? 64 : 256,
    [c, g] = raw(w, h),
    S = SEASONS[season],
    snow = season === 'winter',
    tar = snow
      ? ['#a7b0bf', '#b7c0ce', '#c9d2de']
      : ['#6b6d75', '#74767e', '#7f8189']
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      const k = hash(x, y, 12)
      let colour: string
      if (road)
        colour =
          y < 4 || y >= h - 4
            ? snow
              ? '#eaf2fb'
              : y % 4
                ? '#a9a69e'
                : '#c9c6bd'
            : // The snow stays between the tracks.
              tar[k < 0.12 ? 0 : k > 0.9 || (snow && y > 26 && y < 36) ? 2 : 1]
      else colour = S.g[k < 0.07 ? 3 : k < 0.2 ? 0 : k > 0.94 ? 2 : 1]
      g.fillStyle = colour
      g.fillRect(x, y, 2, 2)
    }
  return c
}

/** A soft light in steps, for lamps, windows and the sun. */
export function glow(): Canvas {
  const [c, g] = raw(64, 64)
  for (let y = 0; y < 64; y += 2)
    for (let x = 0; x < 64; x += 2) {
      const far = Math.hypot(x - 31, y - 31) / 32
      if (far >= 1) continue
      g.fillStyle = `rgba(255,255,255,${Math.ceil((1 - far) ** 2 * 8) / 8})`
      g.fillRect(x, y, 2, 2)
    }
  return c
}

/** The sun, or the moon with its craters. */
export function star(moon: boolean): Canvas {
  const [c, g] = mk(26, 26)
  disc(g, 13, 13, 11, 11, moon ? '#d9dfee' : '#ffd75e')
  disc(g, 12, 12, 9, 9, moon ? '#f4f6fc' : '#ffef9e')
  if (moon)
    for (const [x, y, r] of [
      [9, 10, 2.5],
      [16, 15, 2],
      [14, 7, 1.5],
    ])
      disc(g, x, y, r, r, '#ccd4e6')
  return c
}
