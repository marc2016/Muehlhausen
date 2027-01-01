import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  outline,
  R,
  type SeasonName,
  wintry,
} from './art'

// What becomes of tables, chairs, parasols and loungers in winter: they are stacked,
// folded up or covered, each where it stands in summer.

const SNOW = ['#dfe9f4', '#ffffff']
const WOOD = ['#5f4026', '#8a5f38', '#b0814f', '#d0a570']
const PLASTIC = ['#a9b0b8', '#d5d9dd', '#f4f2ea']
const IRON = ['#565a66', '#8a8f98', '#c4c8d0']
const BLUE = ['#1f4a80', '#2f6ab0', '#5a94d4']
/** Sheets and hoods: shadow, cloth and light. */
const GREEN = ['#3c5346', '#567362', '#759280'],
  GREY = ['#4c545e', '#6c7680', '#8e99a3'],
  SAND = ['#7d6d52', '#a3906c', '#c2b08a']

/** Draws into the upper left corner and returns its size. */
type Draw = (g: Ctx, sn: boolean) => readonly [w: number, h: number]

/** A sheet over something: its folds hang from a rounded top, and a cord holds it. */
function sheet(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  [dark, cloth, light]: readonly string[],
  sn: boolean,
) {
  for (let u = 0; u < w; u += 0.5) {
    const side = Math.min(u, w - 0.5 - u),
      top = y + (side < 1 ? 2 : side < 2.5 ? 1 : side < 5 ? 0.5 : 0),
      fold = hash(Math.floor(u / 2), w, 593),
      foot = y + h - (fold > 0.6 ? 1 : fold > 0.3 ? 0.5 : 0)
    R(g, x + u, top, 0.5, foot - top, u > w * 0.72 ? dark : cloth)
    // The top is lighter; below it the folds begin.
    R(g, x + u, top, 0.5, Math.min(4, h / 4), light)
    if (Math.floor(u) % 5 === 3) R(g, x + u, top + h / 3, 0.5, h / 2, dark)
    if (sn) {
      const deep = 2 + Math.round(fold * 3) / 2
      R(g, x + u, top, 0.5, deep, SNOW[1])
      R(g, x + u, top + deep, 0.5, 0.5, SNOW[0])
    }
  }
  R(g, x + 0.5, y + h * 0.7, w - 1, 0.5, '#e8e4da')
  R(g, x + w * 0.4, y + h * 0.7, 0.5, 3, '#e8e4da')
}

/** So many garden chairs in one another; the lowest stands on the ground at `foot`. */
function chairs(g: Ctx, x: number, foot: number, many: number, sn: boolean) {
  const [dark, plain, light] = PLASTIC,
    seat = foot - 7
  for (const u of [0.5, 9]) R(g, x + u, seat, 1.5, 7, u < 1 ? plain : dark)
  // The backs rise one behind the other, and the seats lie on each other.
  for (let i = many - 1; i >= 0; i--) {
    const up = seat - 9 - i * 2
    R(g, x + 0.5, up, 10, 9, plain)
    R(g, x + 0.5, up, 10, 1, light)
    for (const u of [3, 5.5, 8]) R(g, x + u, up + 2, 0.5, 6, dark)
  }
  for (let i = 0; i < many; i++) {
    const up = seat - i * 2
    R(g, x, up - 1, 11, 2, light)
    R(g, x, up + 0.5, 11, 0.5, dark)
  }
  if (sn) {
    R(g, x + 0.5, seat - 10 - many * 2 + 1.5, 10, 1.5, SNOW[1])
    R(g, x, seat - many * 2, 11, 1.5, SNOW[1])
  }
}

/** A parasol that is closed and tied up, in its foot. */
function parasol(
  g: Ctx,
  x: number,
  foot: number,
  high: number,
  [dark, cloth, light]: readonly string[],
  sn: boolean,
) {
  R(g, x - 0.5, foot - high, 1, high, IRON[1])
  R(g, x - 3, foot - 2, 6, 2, IRON[0])
  R(g, x - 3, foot - 2, 6, 0.5, IRON[1])
  const top = foot - high + 1.5,
    long = high * 0.62
  for (let v = 0; v < long; v += 0.5) {
    const t = v / long,
      half = Math.round((0.8 + Math.min(t * 3.4, 2.2)) * 2) / 2
    R(g, x - half, top + v, half * 2, 0.5, cloth)
    R(g, x - half, top + v, 0.5, 0.5, light)
    R(g, x + half - 1, top + v, 1, 0.5, dark)
  }
  R(g, x - 2.5, top + long * 0.6, 5, 1, '#f4f2ea')
  if (sn) R(g, x - 1, top - 0.5, 2, 2, SNOW[1])
}

/** The set of a garden: its chairs in one another, its table folded up against them. */
const set: Draw = (g, sn) => {
  parasol(g, 23, 32, 31, ['#8f2c20', '#d2432f', '#e8705a'], sn)
  // The table leans on its edge, with its legs folded in.
  R(g, 12, 18, 15, 13, WOOD[1])
  for (let y = 18; y < 31; y += 2.5) {
    R(g, 12, y, 15, 2, WOOD[2])
    R(g, 12, y, 15, 0.5, WOOD[3])
  }
  for (const x of [14, 24]) R(g, x, 18, 1, 14, IRON[1])
  if (sn) R(g, 12, 17, 15, 1.5, SNOW[1])
  chairs(g, 0, 33, 4, sn)
  return [28, 33]
}
/** The same below a sheet. */
const covered =
  (colours: readonly string[]): Draw =>
  (g, sn) => {
    sheet(g, 0, 6, 27, 18, colours, sn)
    // The chairs are higher than the table.
    sheet(g, 1, 0, 13, 23, colours, sn)
    return [27, 24]
  }
const SETS = [set, covered(GREEN), set, covered(GREY)]

/** Two loungers, folded flat and laid on each other. */
const loungers: Draw = (g, sn) => {
  for (const [x, y] of [
    [0, 7],
    [1, 2],
  ]) {
    R(g, x, y, 25, 3, WOOD[1])
    for (let u = 0; u < 25; u += 2.5) R(g, x + u, y, 2, 2, WOOD[2])
    R(g, x, y, 25, 0.5, WOOD[3])
    for (const u of [2, 21]) R(g, x + u, y + 3, 1.5, 2, WOOD[0])
  }
  // A strap holds them together.
  for (const x of [7, 18]) R(g, x, 1.5, 1, 9, BLUE[1])
  if (sn) {
    R(g, 1, 0.5, 25, 2, SNOW[1])
    R(g, 2, 2.5, 23, 0.5, SNOW[0])
  }
  return [26, 12]
}

const hood =
  (w: number, h: number, colours: readonly string[], legs = 2): Draw =>
  (g, sn) => {
    for (const x of [2, w - 3.5]) R(g, x, h - legs, 1.5, legs, IRON[0])
    sheet(g, 0, 0, w, h - legs, colours, sn)
    return [w, h]
  }

/** The cloth is taken in; its two posts stay. */
const hammock: Draw = (g, sn) => {
  for (const x of [0, 38]) {
    R(g, x, 0, 2, 20, '#7a5a3c')
    R(g, x, 0, 0.5, 20, '#9a7850')
    if (sn) R(g, x, 0, 2, 1, SNOW[1])
  }
  return [40, 20]
}

/** A table with two benches of a beer garden: folded, and the benches on top. */
const beerTable: Draw = (g, sn) => {
  for (const [x, y, w, c] of [
    [0, 9, 34, '#c08a52'],
    [1, 5.5, 32, '#a87442'],
    [2, 2, 32, '#b47e4a'],
  ] as const) {
    R(g, x, y, w, 3, c)
    R(g, x, y, w, 0.5, WOOD[3])
    R(g, x, y + 2.5, w, 0.5, '#7a4e33')
    // The legs lie folded below each board.
    for (const u of [4, w - 9]) R(g, x + u, y + 2.5, 5, 1, IRON[1])
  }
  for (const x of [0.5, 31]) R(g, x, 12.5, 2.5, 1.5, WOOD[0])
  if (sn) R(g, 2, 0.5, 32, 2, SNOW[1])
  return [34, 14]
}

/** The chairs of the restaurant lie upside down on their table. */
const terrace =
  (shade: boolean): Draw =>
  (g, sn) => {
    const y = shade ? 27 : 12
    if (shade) parasol(g, 12, y + 13, 39, BLUE, sn)
    for (const x of [3, 19]) R(g, x, y + 2, 2, 11, BLUE[0])
    for (const x of [1, 13]) {
      R(g, x, y - 2, 9.5, 2, BLUE[2])
      R(g, x, y - 0.5, 9.5, 0.5, BLUE[0])
      for (const u of [0.5, 7.5]) R(g, x + u, y - 9, 1.5, 7, BLUE[1])
      R(g, x + 0.5, y - 6, 8, 1, BLUE[1])
      if (sn) R(g, x, y - 3, 9.5, 1.5, SNOW[1])
    }
    R(g, 0, y, 24, 3, sn ? SNOW[1] : '#e8edf2')
    R(g, 0, y + 2.5, 24, 1, BLUE[1])
    return [24, y + 13]
  }

/** A lid of cloth on the barrel. */
const barrel: Draw = (g, sn) => {
  R(g, 1, 4, 11, 15, '#a87442')
  R(g, 1, 4, 3, 15, '#c08a52')
  R(g, 9, 4, 3, 15, '#8a5a34')
  R(g, 1, 15, 11, 1.5, IRON[0])
  R(g, 0, 3, 13, 6, GREEN[1])
  R(g, 9, 3, 4, 6, GREEN[0])
  disc(g, 6, 2.5, 6, 2.2, sn ? SNOW[1] : GREEN[2])
  R(g, 0, 7.5, 13, 0.5, '#e8e4da')
  return [13, 19]
}

interface Stowed {
  /** One of these, depending on the place. */
  looks: readonly Draw[]
  /** Half its width and its depth, in metres, if it takes less room than in summer. */
  solid?: readonly [half: number, deep: number]
}

/** By the kind of the map. Public benches and the tables at the motorway are fixed. */
export const STOWED: Record<string, Stowed> = {
  table: { looks: SETS, solid: [1.3, 0.8] },
  loungers: { looks: [loungers] },
  garden_bench: { looks: [hood(25, 17, GREEN), hood(25, 17, SAND)] },
  canopy_swing: { looks: [hood(32, 30, GREY), hood(32, 30, GREEN)] },
  hammock: { looks: [hammock] },
  barbecue: { looks: [hood(15, 21, GREY, 3)] },
  beer_table: { looks: [beerTable], solid: [2.1, 0.9] },
  barrel_table: { looks: [barrel] },
  pizza_table: { looks: [hood(21, 17, SAND, 3)], solid: [1.2, 1] },
  taverna_table: { looks: [terrace(false)], solid: [1.3, 0.9] },
  taverna_parasol: { looks: [terrace(true)], solid: [1.3, 0.9] },
}

/** Which look something has at its place, or -1 if it is not put away in this season. */
export const stowedAt = (kind: string, x: number, y: number, s: SeasonName) =>
  wintry(s) && Object.hasOwn(STOWED, kind)
    ? Math.floor(hash(x * 8, y * 8, 594) * STOWED[kind].looks.length)
    : -1

export function stowed(kind: string, look: number, sn: boolean): Canvas {
  const [c, g] = mk(60, 72),
    [w, h] = STOWED[kind].looks[look](g, sn),
    [d, q] = mk(w, h)
  q.drawImage(c, 0, 0, c.w, c.h)
  return outline(d, '#2f2a20')
}

/** The beach chairs of the lake, pushed together in two rows below sheets. */
export function beachChairs(sn: boolean): Canvas {
  const [c, g] = mk(66, 35)
  for (const x of [11, 33]) sheet(g, x, 0, 21, 24, SAND, sn)
  for (const x of [0, 22, 44]) sheet(g, x, 9, 21, 25, SAND, sn)
  // One rope around them all
  line(g, 0, 21, 65, 21, 1, BLUE[1])
  return outline(c, '#2f2a20')
}
