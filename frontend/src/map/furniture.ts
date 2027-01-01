import {
  type Canvas,
  type Ctx,
  disc,
  flowers,
  hash,
  line,
  type Look,
  mix,
  mk,
  noise,
  outline,
  person,
  pixels,
  put,
  R,
  shorter,
  TALL,
  win,
} from './art'
import { DOOR, type Interior, PARTITION, type Piece, WALL } from './interior'

/** Draws the rooms of a house in the look of the map. */

/** The thickness of the outer walls, seen from above. */
export const EDGE = 6
/** The floor of the picture reaches this far below the front wall. */
const STEP = 12
const TOP = '#4b3a3c'
const TOP_LIGHT = '#6a5454'
const WOOD = [
  ['#8a5a34', '#a87442', '#c08a52'],
  ['#5f3c28', '#7a4e33', '#936243'],
  ['#b08a5c', '#caa574', '#dcbb8c'],
]
const FABRIC = [
  ['#8c3a3a', '#b04a46', '#c9655c'],
  ['#35557f', '#466c9c', '#5f87b8'],
  ['#3f6b4b', '#54875f', '#6fa37a'],
  ['#8a6a2c', '#b18a3c', '#cda652'],
  ['#5d4a78', '#776096', '#927bb0'],
]
const PAPER = ['#e9dcc0', '#cfdcd2', '#d9cfe0', '#e6cdb8', '#c9d6e2', '#e8e2d4']
const pick = <T>(list: T[], seed: number, n: number) =>
  list[Math.floor(hash(seed, n, 141) * list.length)]

type Draw = (g: Ctx, w: number, h: number, p: Piece) => void

/** A cupboard with a top `d` deep and a front below it. */
function box(g: Ctx, w: number, h: number, d: number, c: string[]) {
  R(g, 0, 0, w, h, c[1])
  R(g, 0, 0, w, d, c[2])
  R(g, 0, d, w, 1, c[0])
  R(g, 0, h - 2, w, 2, c[0])
  for (let i = 0; i < w; i += 5)
    R(g, i, 1 + hash(i, w) * (d - 2), 3, 0.5, mix(c[2], c[1], 0.6))
}
/** Doors side by side, with knobs. */
function doors(
  g: Ctx,
  y: number,
  w: number,
  h: number,
  n: number,
  c: string[],
) {
  for (let i = 0; i < n; i++) {
    const x = (i * w) / n
    R(g, x + 1.5, y + 1.5, w / n - 3, h - 3, c[0])
    R(g, x + 2, y + 2, w / n - 4, h - 4, c[1])
    R(g, x + 2, y + 2, w / n - 4, 0.5, c[2])
    R(g, i % 2 ? x + 3 : x + w / n - 4, y + h / 2 - 1, 1, 2, '#e8cf86')
  }
}
const legs = (g: Ctx, y: number, w: number, h: number, c: string) => {
  R(g, 1, y, 2.5, h, c)
  R(g, w - 3.5, y, 2.5, h, c)
}
const WHITE = ['#b9bcc0', '#e4e6e6', '#f7f7f2'],
  STONE = ['#77777d', '#97979c', '#b6b6b8']

const PIECES: Record<string, Draw> = {
  sink(g, w, h, p) {
    const c = pick([...WOOD, WHITE], p.seed, 1)
    box(g, w, h, 11, c)
    doors(g, 12, w, h - 13, 2, c)
    R(g, 0, 0, w, 11, STONE[1])
    R(g, 0, 0, w, 1, STONE[2])
    R(g, 5, 3, 15, 6, '#5f666e')
    R(g, 6, 4, 13, 4.5, '#c3cbd0')
    R(g, 12, 0.5, 1, 4, '#eef2f4')
    R(g, 23, 3, 4, 5, pick(FABRIC, p.seed, 2)[2])
    R(g, 24, 2, 2, 1, '#fff')
  },
  stove(g, w, h) {
    box(g, w, h, 11, WHITE)
    R(g, 1, 1, w - 2, 9, '#2f3138')
    for (const [x, y] of [
      [4.5, 3],
      [12, 3],
      [4.5, 7],
      [12, 7],
    ])
      disc(g, x - 0.5, y, 2, 1, '#6b6e78')
    R(g, 9, 0, 6, 5, '#b04a46')
    R(g, 9, 0, 6, 1.5, '#d8d3c8')
    for (let i = 0; i < 4; i++) R(g, 2 + i * 4, 12, 1.5, 1.5, '#4a4d55')
    R(g, 2, 15, w - 4, 7, '#3a3d45')
    R(g, 3, 16, w - 6, 3, '#6a5a4a')
    R(g, 2, 14.5, w - 4, 0.5, '#8f949c')
  },
  fridge(g, w, h, p) {
    const c = pick([WHITE, STONE, FABRIC[0], FABRIC[2]], p.seed, 3)
    box(g, w, h, 6, c)
    R(g, 0, 19, w, 1, c[0])
    R(g, w - 3, 10, 1, 6, c[0])
    R(g, w - 3, 22, 1, 8, c[0])
    R(g, 3, 9, 3, 3, '#f2d98a')
    R(g, 5, 13, 3, 2.5, '#8fb9cf')
  },
  cupboard(g, w, h, p) {
    const c = pick(WOOD, p.seed, 1)
    box(g, w, h, 4, c)
    R(g, 2, 6, w - 4, 13, c[0])
    for (const y of [11, 18]) R(g, 2, y, w - 4, 1, c[2])
    for (let i = 0; i < 4; i++) {
      R(g, 3.5 + i * 4, 8, 3, 3, i % 2 ? '#f4f2ea' : '#8fb9cf')
      R(g, 3.5 + i * 4, 14.5, 3, 3.5, i % 2 ? '#c9655c' : '#f4f2ea')
    }
    doors(g, 20, w, h - 21, 2, c)
  },
  television(g, w, h, p) {
    const c = pick(WOOD, p.seed, 1),
      [d, q] = mk(w, 16)
    box(q, w, 16, 7, c)
    doors(q, 7, w, 8, 3, c)
    g.drawImage(d, 0, h - 16, w, 16)
    R(g, 5, 1, w - 10, 17, '#23252c')
    R(g, 6, 2, w - 12, 14, '#33465a')
    line(g, 9, 13, 17, 4, 1, '#4d667e')
    R(g, w / 2 - 3, 18, 6, 2, '#23252c')
  },
  bookshelf(g, w, h, p) {
    const c = pick(WOOD, p.seed, 1)
    box(g, w, h, 4, c)
    for (let s = 0; s < 3; s++) {
      const y = 6 + s * 11
      R(g, 2, y, w - 4, 9, c[0])
      for (let x = 2.5, i = 0; x < w - 5; i++) {
        const k = hash(i, s, p.seed),
          b = k < 0.3 ? 1.5 : 2.5,
          t = 5 + Math.floor(k * 7) / 2
        if (k < 0.88)
          R(g, x, y + 9 - t, b, t, pick(FABRIC, i + s * 9, p.seed)[1 + (i % 2)])
        x += b + 0.5
      }
    }
  },
  plant(g, w, h, p) {
    const m = w / 2
    for (let i = 0; i < 13; i++) {
      const a = (i / 12) * Math.PI,
        t = 7 + hash(i, p.seed) * 4,
        x = m + Math.cos(a) * t * 0.55,
        y = 14 - Math.sin(a) * t
      line(g, m - 0.5, 18, x - 0.5, y, 1, '#3f7a35')
      disc(g, x - 0.5, y, 1.5, 1, i % 2 ? '#5da544' : '#7cc24c')
    }
    R(g, 2, h - 10, w - 4, 10, '#a5532f')
    R(g, 1.5, h - 10, w - 3, 2.5, '#c97248')
    R(g, 3, h - 7, 1, 6, '#c97248')
  },
  fireplace(g, w, h) {
    R(g, 0, 0, w, h, '#8a4634')
    pixels(g, 0, 0, w, h, (x, y) => {
      const row = (y / 5) | 0,
        u = x + (row & 1) * 5
      return y % 5 === 4 || u % 10 === 9
        ? '#d0b9a0'
        : hash((u / 10) | 0, row, 3) < 0.4
          ? '#a95a43'
          : '#b7664c'
    })
    R(g, 0, 8, w, 4, '#7a4e33')
    R(g, 0, 8, w, 1, '#a87442')
    R(g, 4, 5, 3, 3, '#f2d98a')
    R(g, 15, 4, 5, 4, '#8fb9cf')
    R(g, 5, 18, w - 10, h - 20, '#2a1c1c')
    for (let i = 0; i < 6; i++) {
      const t = 4 + hash(i, 5) * 7
      R(g, 7 + i * 1.7, h - 4 - t, 2, t, i % 2 ? '#f08a3c' : '#ffc94d')
    }
    R(g, 6, h - 5, w - 12, 2.5, '#5f3c28')
    R(g, 2, h - 2, w - 4, 2, STONE[1])
  },
  bed(g, w, h, p) {
    const c = pick(WOOD, p.seed, 1),
      f = pick(FABRIC, p.seed, 2)
    R(g, 0, 0, w, 14, c[1])
    R(g, 0, 0, w, 1.5, c[2])
    R(g, 2, 4, w - 4, 8, c[0])
    R(g, 0, 11, w, h - 11, c[1])
    R(g, 1.5, 11, w - 3, h - 17, '#f4f2ea')
    for (const x of [3, w / 2 + 1]) {
      R(g, x, 13, w / 2 - 4, 7, '#ffffff')
      R(g, x, 19, w / 2 - 4, 1, '#cfd0cf')
    }
    R(g, 1, 23, w - 2, h - 29, f[1])
    R(g, 1, 23, w - 2, 3, f[2])
    R(g, 1, 26, w - 2, 0.5, f[0])
    for (let y = 30; y < h - 8; y += 6)
      for (let x = 4; x < w - 3; x += 6)
        R(g, x + ((y / 6) & 1) * 3 - 1, y, 1.5, 1.5, f[2])
    R(g, 0, h - 7, w, 7, c[1])
    R(g, 0, h - 7, w, 1, c[2])
    R(g, 0, h - 1.5, w, 1.5, c[0])
  },
  cot(g, w, h, p) {
    const c = pick(WOOD, p.seed + p.x, 1),
      f = pick(FABRIC, p.seed + p.x, 3)
    R(g, 0, 0, w, 10, c[1])
    R(g, 0, 0, w, 1.5, c[2])
    R(g, 0, 8, w, h - 8, c[1])
    R(g, 1.5, 8, w - 3, h - 13, '#f4f2ea')
    R(g, 3, 9, w - 6, 7, '#ffffff')
    R(g, 3, 15, w - 6, 1, '#cfd0cf')
    R(g, 1, 18, w - 2, h - 23, f[1])
    R(g, 1, 18, w - 2, 2, f[2])
    for (let y = 22; y < h - 7; y += 4)
      for (let x = 3; x < w - 3; x += 5)
        R(g, x + (y % 8 ? 2 : 0), y, 2, 1.5, '#ffd24a')
    R(g, 0, h - 6, w, 6, c[1])
    R(g, 0, h - 6, w, 1, c[2])
    R(g, 0, h - 1.5, w, 1.5, c[0])
  },
  wardrobe(g, w, h, p) {
    const c = pick(WOOD, p.seed, 1)
    box(g, w, h, 5, c)
    doors(g, 6, w, h - 8, 2, c)
  },
  nightstand(g, w, h, p) {
    const c = pick(WOOD, p.seed, 1)
    R(g, w / 2 - 0.5, 6, 1, 6, '#8a8f98')
    R(g, w / 2 - 3, 0, 6, 6, '#f2d98a')
    R(g, w / 2 - 3, 0, 6, 1, '#fff0bd')
    const [d, q] = mk(w, 14)
    box(q, w, 14, 5, c)
    R(q, 2, 8, w - 4, 3, c[0])
    R(q, w / 2 - 1, 9, 2, 1, '#e8cf86')
    g.drawImage(d, 0, h - 14, w, 14)
    R(g, w / 2 - 2, h - 12, 4, 1, '#8a8f98')
  },
  desk(g, w, h, p) {
    const c = pick(WOOD, p.seed, 1)
    legs(g, 11, w, h - 11, c[0])
    R(g, w - 11, 11, 10, h - 14, c[1])
    R(g, w - 10, 14, 8, 0.5, c[0])
    R(g, w - 7, 12, 2, 1, '#e8cf86')
    R(g, 0, 1, w, 10, c[2])
    R(g, 0, 10, w, 2, c[0])
    R(g, 4, 3, 7, 5, '#fff8e6')
    for (let i = 0; i < 3; i++) R(g, 5, 4 + i, 5, 0.5, '#8a8f98')
    R(g, 16, 2, 5, 3, pick(FABRIC, p.seed, 4)[1])
    R(g, 13, 4, 0.5, 4, '#b04a46')
  },
  tub(g, w, h) {
    R(g, 0, 1, w, h - 3, WHITE[1])
    R(g, 1, 0, w - 2, h - 1, WHITE[2])
    R(g, 3, 3, w - 6, 11, WHITE[0])
    R(g, 4, 4, w - 8, 9.5, '#8fd0e6')
    for (let i = 0; i < 9; i++)
      disc(g, 7 + i * 3, 6 + hash(i, 9) * 5, 1.5, 1, '#f4fbff')
    R(g, w - 6, 1, 2, 5, '#8a8f98')
    R(g, 1, h - 5, w - 2, 3, WHITE[1])
    R(g, 4, h - 2, 3, 2, '#8a8f98')
    R(g, w - 7, h - 2, 3, 2, '#8a8f98')
  },
  basin(g, w, h, p) {
    R(g, w / 2 - 2, 10, 4, h - 10, WHITE[1])
    R(g, w / 2 + 1, 10, 1, h - 10, WHITE[0])
    R(g, 0, 2, w, 9, WHITE[2])
    R(g, 0, 10, w, 2, WHITE[0])
    R(g, 3, 4, w - 6, 5, '#a9cddd')
    R(g, w / 2 - 0.5, 0, 1, 5, '#8a8f98')
    R(g, 1, 1, 2, 3, pick(FABRIC, p.seed, 5)[2])
  },
  toilet(g, w, h) {
    R(g, 0, 0, w, 10, WHITE[1])
    R(g, 0, 0, w, 3, WHITE[2])
    R(g, w / 2 - 1, 1, 2, 1, '#8a8f98')
    disc(g, w / 2 - 0.5, 16, 5, 5, WHITE[2])
    disc(g, w / 2 - 0.5, 16, 3, 3, WHITE[0])
    disc(g, w / 2 - 0.5, 16, 2, 2, '#a9cddd')
    R(g, 3, 20, w - 6, h - 20, WHITE[1])
  },
  washer(g, w, h) {
    box(g, w, h, 10, WHITE)
    R(g, 2, 11, 5, 1.5, '#8fb9cf')
    disc(g, w - 4, 11.5, 0.5, 0.5, '#4a4d55')
    disc(g, w / 2 - 0.5, 18, 4, 4, '#8a8f98')
    disc(g, w / 2 - 0.5, 18, 3, 3, '#4a6a80')
    R(g, w / 2 - 2, 16, 2, 1, '#c6e2ee')
  },
  chair(g, w, h, p) {
    const c = pick(WOOD, p.seed, 1)
    legs(g, 13, w, h - 13, c[0])
    R(g, 0, 0, w, 10, c[1])
    R(g, 0, 0, w, 1.5, c[2])
    for (const x of [2, 5.5]) R(g, x, 3, 2.5, 6, c[0])
    R(g, 0, 10, w, 4, pick(FABRIC, p.seed, 2)[1])
    R(g, 0, 14, w, 1, c[0])
  },
  table(g, w, h, p) {
    const c = pick(WOOD, p.seed, 1),
      f = pick(FABRIC, p.seed, 2)
    legs(g, 16, w, h - 16, c[0])
    R(g, 0, 1, w, 14, c[2])
    R(g, 0, 15, w, 2, c[0])
    for (let i = 0; i < 9; i++)
      R(g, hash(i, 3) * (w - 9), 2 + i * 1.4, 8, 0.5, c[1])
    R(g, w / 2 - 7, 1, 14, 14, f[1])
    R(g, w / 2 - 7, 1, 1, 14, f[2])
    R(g, w / 2 + 6, 1, 1, 14, f[2])
    for (const x of [6, w - 6]) {
      disc(g, x - 0.5, 8, 3, 2, '#f7f7f2')
      disc(g, x - 0.5, 8, 2, 1, '#d5d6d2')
    }
    R(g, w / 2 - 2, 5, 4, 5, '#8fb9cf')
    disc(g, w / 2 - 0.5, 3, 3, 2, '#5da544')
    R(g, w / 2 - 2, 2, 1.5, 1.5, '#ffd24a')
    R(g, w / 2 + 1, 1, 1.5, 1.5, '#e0563f')
  },
  coffee_table(g, w, h, p) {
    const c = pick(WOOD, p.seed, 1)
    legs(g, 9, w, h - 9, c[0])
    R(g, 0, 0, w, 9, c[2])
    R(g, 0, 8, w, 2, c[0])
    R(g, 4, 2, 7, 4, pick(FABRIC, p.seed, 6)[1])
    R(g, 15, 2, 3, 3, '#f7f7f2')
    R(g, 18, 3, 1, 1, '#f7f7f2')
  },
  // It faces the television, so its back is towards the viewer.
  sofa(g, w, h, p) {
    const f = pick(FABRIC, p.seed, 2)
    R(g, 0, 3, w, h - 5, f[1])
    R(g, 5, 0, w - 10, 7, f[2])
    R(g, w / 2 - 0.5, 0, 1, 7, f[0])
    R(g, 7, 1, 7, 5, pick(FABRIC, p.seed, 7)[2])
    R(g, 0, 2, 5, h - 4, f[2])
    R(g, w - 5, 2, 5, h - 4, f[2])
    R(g, 5, 7, w - 10, 2.5, f[2])
    R(g, 5, 9.5, w - 10, 0.5, f[0])
    R(g, 0, h - 3, w, 1, f[0])
    legs(g, h - 2, w, 2, '#3a2a20')
  },
  armchair(g, w, h, p) {
    const f = pick(FABRIC, p.seed, 4)
    R(g, 1, 0, w - 2, 15, f[1])
    R(g, 1, 0, w - 2, 2, f[2])
    R(g, 3, 12, w - 6, 5, f[2])
    R(g, 3, 17, w - 6, 4, f[1])
    R(g, 0, 9, 4, h - 11, f[2])
    R(g, w - 4, 9, 4, h - 11, f[2])
    R(g, 3, 12, 0.5, 9, f[0])
    R(g, w - 4, 12, 0.5, 9, f[0])
    legs(g, h - 2, w, 2, '#3a2a20')
  },
  basket(g, w, h, p) {
    R(g, 1, 0, w - 2, 6, pick(FABRIC, p.seed, 4)[2])
    R(g, 3, 1, 4, 3, '#f7f7f2')
    pixels(g, 0, 5, w, h - 5, (x, y) =>
      ((x >> 1) + (y >> 1)) % 2 ? '#b98550' : '#d9ab72',
    )
    R(g, 0, 5, w, 1.5, '#8a5a34')
  },
}

const SHADOW = 'rgba(30,18,30,.22)'

export function furniture(p: Piece): Canvas {
  const [c, g] = mk(p.w, p.h)
  PIECES[p.kind](g, p.w, p.h, p)
  return outline(c, '#2f2220')
}

/** How many can lie in a bed. */
export const places = ({ kind }: Piece) =>
  kind === 'bed' ? 2 : kind === 'cot' ? 1 : 0

/** A bed in which somebody sleeps, with the blanket up to the chin. */
export function slept(p: Piece, who: readonly Look[]): Canvas {
  const empty = furniture(p),
    [c, g] = mk(empty.w, empty.h + 4),
    /** The blanket begins here. */
    top = p.kind === 'bed' ? 24 : 19
  g.drawImage(empty, 0, 4, empty.w, empty.h)
  who.slice(0, places(p)).forEach((look, i) => {
    const head = person(look, 0, 0),
      high = 13,
      up = head.h - TALL - 2 + shorter(look),
      middle = places(p) === 2 ? [8.5, empty.w - 8.5][i] : empty.w / 2,
      [h, t] = mk(head.w, high)
    t.drawImage(head, 0, -up, head.w, head.h)
    // The eyes are closed.
    for (const x of [7, 10]) {
      R(t, x - 0.5, 6, 2, 3.5, look.skin)
      R(t, x - 0.5, 8.5, 2, 0.5, '#3a2118')
    }
    put(g, h, Math.round(middle - head.w / 2), top + 4 - high)
  })
  // The blanket lies over them.
  const from = top + 4
  g.drawImage(
    empty,
    0,
    (from - 4) * 2,
    empty.width,
    empty.height - (from - 4) * 2,
    0,
    from,
    empty.w,
    empty.h - from + 4,
  )
  return c
}

/** A wall between two rooms: its top from above and its end from the front. */
export function partition(house: Interior): Canvas {
  const h = WALL + house.partition,
    [c, g] = mk(PARTITION, h)
  R(g, 0, 0, PARTITION, h, TOP)
  R(g, 0, 0, 1, h, TOP_LIGHT)
  R(g, 0, h - WALL, PARTITION, WALL, '#d8ccb6')
  R(g, PARTITION - 1.5, h - WALL, 1.5, WALL, '#b9ab93')
  R(g, 0, h - WALL, PARTITION, 1, '#f4ecdc')
  R(g, 0, h - 4, PARTITION, 4, '#f4f2ea')
  R(g, 0, h - 4, PARTITION, 0.5, '#a89d8a')
  return c
}

/**
 * The empty rooms: walls, floors, windows and rugs. The floor begins EDGE to the
 * right of the left edge of the picture and EDGE + WALL below its top.
 */
export function shell(house: Interior, night: boolean): Canvas {
  const { w, h, door } = house,
    [c, g] = mk(w + EDGE * 2, EDGE + WALL + h + STEP)
  R(g, 0, 0, w + EDGE * 2, EDGE + WALL + h + EDGE, TOP)
  R(g, 0, 0, w + EDGE * 2, 1, TOP_LIGHT)
  R(g, 0, 0, 1, EDGE + WALL + h + EDGE, TOP_LIGHT)
  g.translate(EDGE, EDGE + WALL)
  house.rooms.forEach((room, i) => {
    const wet = room.kind === 'kitchen' || room.kind === 'bath',
      last = i === house.rooms.length - 1
    paper(g, room.x, room.w, room.seed, room.kind === 'bath')
    // The floor goes on under the opening to the next room.
    floor(g, room.x, room.w + (last ? 0 : PARTITION), h, room.seed, wet)
    const own = house.pieces.filter(
      (p) => p.x >= room.x && p.x < room.x + room.w,
    )
    for (const p of own) hang(g, p, night)
    const m = Math.round(room.x + room.w / 2)
    if (room.kind === 'living') rug(g, m - 32, 36, 64, 38, room.seed)
    if (room.kind === 'bedroom') rug(g, m - 24, 54, 34, 20, room.seed)
    if (room.kind === 'bath') rug(g, m - 12, 28, 24, 14, room.seed)
    for (const p of own) R(g, p.x - 1, p.y - 2, p.w + 3, 4, SHADOW)
  })
  R(g, 0, 0, w, 3, SHADOW)
  // The open door with daylight, and a mat in front of it.
  R(g, door - DOOR - 2, h, DOOR * 2 + 4, STEP, '#7a4e33')
  R(g, door - DOOR, h, DOOR * 2, STEP, '#e9dcb4')
  R(g, door - DOOR, h, DOOR * 2, 2, '#c4c0b6')
  for (let i = 0; i < 4; i++)
    R(
      g,
      door - DOOR - i * 2,
      h - 4 - i * 4,
      DOOR * 2 + i * 4,
      4,
      `rgba(255,240,180,${0.3 - i * 0.07})`,
    )
  R(g, door - 9, h - 11, 18, 8, '#5f6b52')
  R(g, door - 8, h - 10, 16, 6, '#7c8a6b')
  for (let i = 0; i < 7; i++) R(g, door - 7 + i * 2, h - 9, 1, 4, '#6b785c')
  return c
}

/** The back wall of a room. */
function paper(g: Ctx, x: number, w: number, seed: number, tiled: boolean) {
  const c = tiled ? '#dfe8ea' : pick(PAPER, seed, 11),
    dark = mix(c, '#7a6a60', 0.16),
    kind = Math.floor(hash(seed, 12) * 3)
  pixels(g, x, -WALL, w, WALL, (X, Y) =>
    tiled
      ? X % 12 === 0 || Y % 12 === 0
        ? '#b8c6cb'
        : ((Y / 12) | 0) === 4
          ? '#8fb9cf'
          : c
      : kind === 0
        ? X % 16 < 5
          ? dark
          : c
        : kind === 1
          ? (X + (((Y / 10) | 0) & 1) * 8) % 16 < 3 && Y % 10 < 3
            ? dark
            : c
          : hash(X, Y, seed) < 0.05
            ? dark
            : c,
  )
  R(g, x, -WALL, w, 2, mix(c, '#4b3a3c', 0.45))
  R(g, x, -4, w, 4, '#f4f2ea')
  R(g, x, -4, w, 0.5, '#a89d8a')
}

function floor(
  g: Ctx,
  x: number,
  w: number,
  h: number,
  seed: number,
  tiled: boolean,
) {
  const c = pick(WOOD, seed, 13),
    t = pick(
      [
        ['#d9d2c2', '#c6bca8', '#a99f8c'],
        ['#cdd6d8', '#b3c0c4', '#93a1a6'],
        ['#d8b092', '#c99b7c', '#a87c60'],
      ],
      seed,
      14,
    )
  pixels(g, x, 0, w, h, (X, Y) => {
    if (tiled) {
      const u = (X / 20) | 0,
        v = (Y / 20) | 0
      return X % 20 === 0 || Y % 20 === 0
        ? t[2]
        : hash(X, Y, seed) < 0.03
          ? t[2]
          : (u + v) % 2
            ? t[1]
            : t[0]
    }
    // Planks across the room, each with its own tone and grain.
    const v = (Y / 11) | 0,
      u = Math.floor((X + hash(v, seed) * 70) / 70),
      tone = hash(u, v, seed)
    if (Y % 11 === 10 || Math.floor(X + hash(v, seed) * 70) % 70 === 0)
      return c[0]
    const base = tone < 0.5 ? c[1] : mix(c[1], c[2], tone * 0.6)
    return noise(X, Y * 9, 18, seed) > 0.68 ? mix(base, c[0], 0.3) : base
  })
}

function rug(g: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  const f = pick(FABRIC, seed, 15)
  R(g, x, y, w, h, f[0])
  R(g, x + 1, y + 1, w - 2, h - 2, f[1])
  R(g, x + 3, y + 3, w - 6, h - 6, '#e9dcc0')
  R(g, x + 4, y + 4, w - 8, h - 8, f[1])
  for (let v = 7; v < h - 6; v += 5)
    for (let u = 7 + (v % 2) * 3; u < w - 6; u += 6)
      R(g, x + u, y + v, 2, 1, f[2])
}

/** What hangs on the wall above a piece of furniture. */
function hang(g: Ctx, p: Piece, night: boolean) {
  const m = Math.round(p.x + p.w / 2)
  if (p.y > 45 || p.kind === 'plant') return
  if (['sink', 'desk', 'tub', 'bed'].includes(p.kind)) {
    win(g, m - 8, -36, false, null, false, 16, 14)
    if (night) R(g, m - 8, -36, 16, 14, 'rgba(11,19,56,.72)')
    if (p.kind !== 'tub')
      for (const x of [m - 12, m + 8]) {
        const f = pick(FABRIC, p.seed, 16)
        R(g, x, -39, 4, 19, f[1])
        R(g, x + 1, -39, 0.5, 19, f[2])
        R(g, x + 3, -39, 0.5, 19, f[0])
      }
    if (p.kind === 'sink') flowers(g, m - 6, -23, 12, ['#e0563f', '#ffd24a'])
    if (night) return
    // Daylight on the floor.
    g.fillStyle = 'rgba(255,244,200,.13)'
    g.beginPath()
    g.moveTo(m - 9, p.y)
    g.lineTo(m + 9, p.y)
    g.lineTo(m + 23, p.y + 34)
    g.lineTo(m + 1, p.y + 34)
    g.fill()
  } else if (p.kind === 'stove') {
    R(g, m - 7, -30, 14, 4, '#8f949c')
    R(g, m - 4, -44, 8, 14, '#b6bac0')
    R(g, m + 3, -44, 1, 14, '#8f949c')
  } else if (p.kind === 'basin') {
    R(g, m - 7, -37, 14, 18, '#8a8f98')
    R(g, m - 6, -36, 12, 16, '#b9d8e6')
    line(g, m - 4, -24, m + 3, -33, 1, '#eaf6fb')
  } else if (p.kind === 'nightstand') {
    R(g, m - 6, -38, 12, 14, '#7a4e33')
    R(g, m - 5, -37, 10, 12, '#a9cddd')
    R(g, m - 5, -30, 10, 5, '#5da544')
    disc(g, m + 1, -34, 1, 1, '#ffd24a')
  }
}
