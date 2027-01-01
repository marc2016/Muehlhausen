import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  noise,
  outline,
  pixels,
  put,
  R,
  type SeasonName,
} from '../map/art'
import { TILES } from '../map/houses'
import { WORKS } from '../map/works'

// What craftspeople bring along and what they work on.

const drawn = new Map<string, Canvas>()
/** Pictures that are needed again; `bare` ones get no outline. */
function once(
  key: string,
  w: number,
  h: number,
  draw: (g: Ctx) => void,
  bare = false,
): Canvas {
  let c = drawn.get(key)
  if (!c) {
    const [d, g] = mk(w, h)
    draw(g)
    drawn.set(key, (c = bare ? d : outline(d)))
  }
  return c
}

const STEEL = '#c3c9d2',
  LIGHT = '#dfe4ea',
  GREY = '#8a92a0',
  WOOD = '#d9b070',
  DARK = '#8a5f38'

export const ladder = (high: number) => {
  const h = Math.round(high)
  return once(`ladder${h}`, 10, h, (g) => {
    for (let y = 3; y < h - 1; y += 4.5) {
      R(g, 1, Math.round(y), 8, 1.5, STEEL)
      R(g, 1, Math.round(y) + 1, 8, 0.5, GREY)
    }
    R(g, 0, 0, 1.5, h, LIGHT)
    R(g, 8.5, 0, 1.5, h, '#aab1bd')
  })
}

/** The rows of tiles in an opening of a roof. */
const ROWS = 3
/**
 * An open roof: the old tiles are taken off, and new ones follow from below.
 * `done` is from 0 to 1.
 */
export const openRoof = (w: number, h: number, roof: string, done: number) => {
  const each = 6,
    per = Math.floor(w / each),
    laid = Math.min(ROWS * per, Math.floor(done * (ROWS * per + 1))),
    [main, light, pale, dark] = TILES[roof] ?? TILES.anthrazit
  return once(`roof${w},${h},${roof},${laid}`, w, h, (g) => {
    R(g, 0, 0, w, h, '#6a4428')
    for (let y = 1; y < h; y += 4.5) {
      R(g, 0, y, w, 1.5, '#d9a864')
      R(g, 0, y + 1.5, w, 0.5, DARK)
    }
    for (let x = 5; x < w; x += 12) R(g, x, 0, 1.5, h, '#b87a44')
    const high = h / ROWS
    for (let i = 0; i < laid; i++) {
      const row = Math.floor(i / per),
        // Nobody lays them from the side on which they do not stand.
        x = (per - 1 - (i % per)) * each,
        y = h - (row + 1) * high
      R(g, x, y, each, high, hash(i, row, 5) < 0.5 ? light : main)
      R(g, x, y, each, 0.5, pale)
      R(g, x, y + high - 0.5, each, 0.5, dark)
      R(g, x, y, 0.5, high, dark)
    }
  })
}

/** Tiles that wait for their turn. */
export const tiles = (roof: string) =>
  once(`tiles${roof}`, 13, 9, (g) => {
    const [main, light, , dark] = TILES[roof] ?? TILES.anthrazit
    for (let i = 0; i < 4; i++) {
      R(g, (i % 2) * 1.5, 6.5 - i * 2, 11, 2, i % 2 ? light : main)
      R(g, (i % 2) * 1.5, 8 - i * 2, 11, 0.5, dark)
    }
  })

/** A scaffold for the upper storey, with its feet on the ground. */
export const scaffold = (w: number, deck: number) =>
  once(`scaffold${w}`, w, deck + 26, (g) => {
    const h = deck + 26,
      n = Math.max(2, Math.round(w / 44))
    for (let i = 0; i <= n; i++) {
      const x = Math.round(((w - 1.5) * i) / n)
      R(g, x, 0, 1.5, h, STEEL)
      R(g, x + 1, 0, 0.5, h, GREY)
    }
    line(g, 1, h - 2, (w - 2) / n, h - deck + 3, 1, GREY)
    R(g, 0, h - deck, w, 2.5, WOOD)
    R(g, 0, h - deck + 2, w, 1, DARK)
    R(g, 0, h - deck - 12, w, 1, STEEL)
  })

const TINTS: Record<string, string> = {
  gelb: '#f3cf74',
  weiss: '#f3f0e8',
  blau: '#b9d2e2',
  creme: '#f1e3bd',
  rosa: '#eec2b2',
  gruen: '#c6d7ab',
}
export const tint = (wall: string) => TINTS[wall] ?? '#f3f0e8'

export const pail = (wall: string) =>
  once(`pail${wall}`, 8, 9, (g) => {
    line(g, 0.5, 3, 4, 0, 0.5, GREY)
    line(g, 4, 0, 7, 3, 0.5, GREY)
    R(g, 0, 2, 8, 7, '#e8e8ec')
    R(g, 6, 2, 2, 7, '#b0b4bc')
    R(g, 0, 2, 8, 1.5, tint(wall))
    R(g, 1.5, 3, 1.5, 3, tint(wall))
  })

/** A plank on two trestles, which gets shorter bit by bit. */
export const bench = (done: number) => {
  const long = 26 - Math.floor(done * 4) * 3
  return once(`bench${long}`, 30, 15, (g) => {
    for (const x of [4, 16]) {
      line(g, x + 3, 4, x, 14, 1.5, DARK)
      line(g, x + 3, 4, x + 6, 14, 1.5, '#a8703e')
      R(g, x, 4, 7, 1.5, DARK)
    }
    R(g, 1, 1, long, 3, '#e8bc7c')
    R(g, 1, 1, long, 1, '#f6d8a4')
    R(g, 1, 3.5, long, 0.5, DARK)
    R(g, long, 1, 1, 3, '#c98f58')
  })
}
/** Sawdust below the bench. */
export const dust = () =>
  once(
    'dust',
    34,
    9,
    (g) => {
      for (let i = 0; i < 60; i++) {
        const a = hash(i, 1) * 6.28,
          r = Math.sqrt(hash(i, 2))
        R(
          g,
          Math.round(16 + Math.cos(a) * r * 15),
          Math.round(4 + Math.sin(a) * r * 3.5),
          1,
          0.5,
          i % 3 ? '#f0d49c' : '#d9b070',
        )
      }
    },
    true,
  )

const CUT: Record<SeasonName, string[]> = {
  fruehling: ['#57a85a', '#86c853', '#3f8f4a'],
  sommer: ['#57a85a', '#7cbc52', '#2f7040'],
  herbst: ['#f0a03a', '#e0662c', '#f4cc4a', '#c04f20'],
  winter: ['#8a6a48', '#6a4f34', '#a8825a'],
  kahl: ['#5a4028', '#7a5a38', '#98744a'],
}
/** What was cut off or raked together; it grows in six steps. */
export const heap = (season: SeasonName, done: number) => {
  const n = Math.ceil(done * 6),
    w = 10 + n * 2.5,
    h = 2 + n * 1.2,
    colours = CUT[season]
  return once(`heap${season}${n}`, Math.ceil(w) + 2, Math.ceil(h) + 3, (g) => {
    for (let i = 0; i < 24 + n * 22; i++) {
      const t = hash(i, 3) * 2 - 1,
        up = hash(3, i) * (1 - t * t)
      R(
        g,
        Math.round(w / 2 + (t * w) / 2),
        Math.round(h - up * h),
        1.5,
        1.5,
        colours[i % colours.length],
      )
    }
  })
}

export const sparks = (beat: number) =>
  once(
    `sparks${beat}`,
    20,
    18,
    (g) => {
      for (let i = 0; i < 4; i++) {
        const x = 3 + hash(i, beat, 1) * 13,
          y = 3 + hash(i, beat, 2) * 11
        R(g, x - 1, y, 3.5, 0.5, '#ffd24a')
        R(g, x + 0.5, y - 1.5, 0.5, 3.5, '#ffd24a')
        R(g, x, y - 0.5, 1.5, 1.5, '#fff2b0')
      }
    },
    true,
  )

/** Water on the street; `size` is from 0 to 1. */
export const puddle = (size: number, beat: number) => {
  const step = Math.ceil(size * 6),
    w = 14 + step * 9,
    h = 7 + step * 3.5
  return once(
    `puddle${step},${beat}`,
    Math.ceil(w),
    Math.ceil(h),
    (g) => {
      pixels(g, 0, 0, Math.ceil(w), Math.ceil(h), (X, Y) => {
        const u = X / w - 1,
          v = Y / h - 1,
          edge = u * u + v * v + (noise(X, Y, 12, 4) - 0.5) * 0.5
        if (edge > 0.85) return null
        const wave = noise(X, Y * 3 + beat * 5, 9, 2)
        return wave > 0.78 ? '#d5ecf8' : wave > 0.62 ? '#8dbfe0' : '#6ea3cb'
      })
    },
    true,
  )
}

/** How many pictures the water has. */
export const SPRAYS = 4
/** The hole with the broken pipe; the water shoots up as long as it is `open`. */
export const burst = (beat: number, high: number) => {
  const step = Math.ceil(high * 4)
  return once(
    `burst${beat},${step}`,
    36,
    42,
    (g) => {
      disc(g, 18, 36, 12, 5, '#5a5460')
      disc(g, 18, 36, 10.5, 4, '#3a2a24')
      R(g, 8, 36, 20, 2.5, GREY)
      R(g, 8, 36, 20, 0.5, LIGHT)
      if (step) disc(g, 18, 37, 9, 3, '#4f94cc')
      for (let i = 0; i < step * 32; i++) {
        const a = hash(i, 1) * 2 - 1,
          t = (hash(i, 2) + beat / SPRAYS) % 1
        R(
          g,
          Math.round((18 + a * t * 15) * 2) / 2,
          Math.round(36 - Math.sin(t * 3) * step * 7.5 * (1 - Math.abs(a) / 2)),
          1.5,
          2,
          ['#ffffff', '#bfe4f8', '#7ec0ea'][i % 3],
        )
      }
    },
    true,
  )
}

/** A striped barrier with two yellow lamps. */
export const barrier = () =>
  once('barrier', 32, 17, (g) => {
    for (const x of [3, 27]) {
      R(g, x, 3, 2, 14, GREY)
      disc(g, x + 1, 1.5, 1.5, 1.5, '#ffd24a')
    }
    for (const y of [4, 10])
      for (let i = 0; i < 32; i += 0.5)
        R(g, i, y, 0.5, 3.5, Math.floor(i / 5) % 2 ? '#d9483a' : '#fff8ea')
  })

export const cone = () => once('cone', 9, 13, (g) => void WORKS.cone(g, false))

export const box = (colour: string, draw: (g: Ctx) => void) =>
  once(`box${colour}`, 14, 11, draw)

/** The part of a house between these places of its picture. */
export function cut(
  c: Canvas,
  x: number,
  y: number,
  w: number,
  h: number,
): Canvas {
  const [d, g] = mk(w, h)
  put(g, c, -x, -y)
  return d
}
