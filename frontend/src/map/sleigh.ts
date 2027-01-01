import {
  type Canvas,
  type Ctx,
  disc,
  line,
  type Look,
  mk,
  outline,
  person,
  put,
  R,
  reduced,
  TALL,
} from './art'

// Pixel art of Father Christmas, his sleigh and the reindeer. All of it looks to
// the right; for the other way the finished picture is mirrored.

/** The size of the whole team in units, and where it touches the ground. */
export const TEAM = { w: 130, h: 50, foot: 47 }
/** From the middle of the team back to the seat of the sleigh. */
export const SEAT = 44
/** From the middle of the team forward to Rudolf's nose, and its height. */
export const NOSE = { ahead: 61, up: 27 }

const LOOK: Look = {
  skin: '#f2b88c',
  hair: '#f4f0ea',
  hl: '#ffffff',
  shirt: '#d0342c',
  pants: '#b32a26',
  shoe: '#2a2228',
  beard: true,
}
const RED = '#d0342c',
  SHADE = '#9c2222',
  GOLD = '#f2c14a',
  FUR = '#fffaf0'

const mirror = (c: Canvas) => {
  const [m, g] = mk(c.w, c.h)
  g.scale(-1, 1)
  put(g, c, -c.w, 0)
  return m
}

/** Father Christmas on foot: side `d` and step `f` as for everyone else. */
export function santa(d: number, f: number, sack: boolean): Canvas {
  // The left side is the right one mirrored.
  if (d === 1) return mirror(santa(2, f, sack))
  const [c, g] = mk(28, 40),
    x = 4,
    y = 6,
    b = f % 2 ? 1 : 0
  const bag = () => {
    disc(g, d === 2 ? x + 1 : x + 14, y + 17 + b, 5, 6, '#3a2118')
    disc(g, d === 2 ? x + 1 : x + 14, y + 17 + b, 4.5, 5.5, '#a87442')
    disc(g, d === 2 ? x + 0.5 : x + 13.5, y + 16 + b, 2.5, 3, '#c4925c')
    R(g, d === 2 ? x + 3 : x + 12, y + 10 + b, 3, 2, '#7a4a2a')
  }
  if (sack && d !== 3) bag()
  put(g, person(LOOK, d, f, false, true), x, y)
  const X = x + 2,
    Y = y + 1 + b
  // Belt and the fur along the hem of the coat
  R(g, X + (d === 2 ? 4 : 3), Y + 19, d === 2 ? 9 : 11, 2, '#2a2228')
  if (d === 0) R(g, X + 7, Y + 19, 3, 2, GOLD)
  R(g, X + (d === 2 ? 4 : 3), Y + 22, d === 2 ? 9 : 11, 1.5, FUR)
  if (d === 0) {
    // The beard falls onto the coat.
    R(g, X + 4, Y + 10, 9, 5, '#f4f0ea')
    R(g, X + 5, Y + 15, 7, 1.5, '#f4f0ea')
    R(g, X + 7, Y + 16.5, 3, 1, '#dcd6cc')
    R(g, X + 7, Y + 11, 3, 1, '#a04a3a')
    R(g, X + 5, Y + 9.5, 7, 1, FUR)
  }
  if (d === 2) {
    R(g, X + 8, Y + 10, 7, 5, '#f4f0ea')
    R(g, X + 9, Y + 15, 4, 1, '#dcd6cc')
  }
  // The cap with its bobble
  R(g, X + 3, Y - 3, 11, 5, '#3a2118')
  R(g, X + 3.5, Y - 2.5, 10, 4, RED)
  R(g, X + 5, Y - 5, 7, 3, RED)
  R(g, X + 5, Y - 5.5, 7, 0.5, '#3a2118')
  R(g, X + 4, Y - 1, 9, 1, SHADE)
  R(g, X + 1.5, Y + 1, 14, 3, FUR)
  R(g, X + 1.5, Y + 3.5, 14, 0.5, '#d8d2c8')
  const bx = d === 0 ? X + 12 : X + 1
  R(g, bx + (d === 0 ? -2 : 1), Y - 4, 4, 3, RED)
  disc(g, bx + 1, Y - 1, 1.5, 1.5, FUR)
  if (sack && d === 3) bag()
  // The outline around the figure is one unit wide.
  return reduced(c, d === 2, y + 1, b, x + 1)
}

/** A present, wrapped in one of three colours. */
export function present(kind: number): Canvas {
  const [c, g] = mk(8, 9),
    [m, r] = [
      ['#3f8f5a', '#ffe08a'],
      ['#3f7fc0', '#ffffff'],
      ['#d0342c', '#ffe08a'],
    ][kind % 3]
  R(g, 0, 2, 8, 7, m)
  R(g, 0, 8, 8, 1, 'rgba(0,0,0,.25)')
  R(g, 3, 2, 2, 7, r)
  R(g, 0, 4.5, 8, 1, r)
  R(g, 1.5, 0, 2, 2, r)
  R(g, 4.5, 0, 2, 2, r)
  return outline(c)
}

/** A reindeer whose feet are at (x + 13, y). Rudolf has the red nose. */
function reindeer(
  g: Ctx,
  x: number,
  y: number,
  f: number,
  far: boolean,
  rudolf: boolean,
) {
  const [m, d, l] = far
      ? ['#7d5433', '#5f3d25', '#b99a72']
      : ['#a06a3c', '#7a4d2a', '#e6cfa8'],
    horn = far ? '#b59868' : '#ecd6a2',
    [c, q] = mk(34, 42),
    leg = (from: number, to: number, bend: number, col: string) => {
      line(q, from, 28, (from + to) / 2 + bend, 33, 2, col)
      line(q, (from + to) / 2 + bend, 33, to, 38, 1.5, col)
      R(q, to, 38.5, 2.5, 1.5, '#3a2a24')
    }
  // Gallop: gathered, stretched and the two pictures between; 4 is standing.
  const [h1, h2, f1, f2] = [
    [8, 11, 17, 20],
    [3, 7, 21, 25],
    [1, 4, 24, 28],
    [4, 8, 20, 24],
    [5, 8, 19, 22],
  ][f]
  leg(7, h1, -1, d)
  leg(19, f1, 1, d)
  leg(6, h2, -1, m)
  leg(20, f2, 1, m)
  // Body, light belly and tail
  disc(q, 13, 24, 9, 5, m)
  R(q, 6, 28, 14, 1.5, l)
  R(q, 6, 20, 13, 1, far ? m : '#ba8450')
  R(q, 2, 20, 2.5, 3, l)
  // Neck and head
  for (let i = 0; i < 9; i++)
    R(q, 18 + i * 0.5, 23 - i, 6, 2, i > 2 && i < 7 ? l : m)
  R(q, 21, 11, 7, 7, m)
  R(q, 26, 13.5, 5, 4.5, m)
  R(q, 27, 16.5, 4, 1.5, l)
  R(q, 19, 12, 3, 2, d)
  R(q, 25, 13, 1, 2, '#2b1a24')
  if (rudolf) disc(q, 30.5, 14.5, 1.5, 1.5, '#ff2f2a')
  else R(q, 30, 13.5, 1.5, 1.5, '#2b1a24')
  // Antlers
  for (const [o, col] of [
    [-2.5, '#a8895a'],
    [0, horn],
  ] as const) {
    line(q, 23 + o, 10, 20 + o, 5, 1, col)
    line(q, 20 + o, 5, 21 + o, 1, 1, col)
    line(q, 21 + o, 7, 24.5 + o, 4, 1, col)
    line(q, 24.5 + o, 4, 24.5 + o, 2, 1, col)
    line(q, 20 + o, 5, 17.5 + o, 3, 1, col)
  }
  // Harness with bells
  R(q, 16.5, 19, 2, 10, RED)
  for (const j of [20, 23, 26]) R(q, 17, j, 1, 1, GOLD)
  R(q, 21, 17.5, 5, 1.5, RED)
  R(q, 23, 19, 1.5, 1.5, GOLD)
  put(g, outline(c), x, y - 41)
}

/** Who sits in the sleigh: nobody, Father Christmas or somebody else. */
type Rider = boolean | Look

/** Somebody else, as large and in the same place as Father Christmas. */
function guest(look: Look): Canvas {
  const [c, g] = mk(25, 34),
    man = person(look, 2, 0)
  // A tall hat makes the picture higher.
  put(g, man, 4, 6 + TALL - man.h)
  return c
}

function sleigh(g: Ctx, x: number, y: number, rider: Rider) {
  const [c, q] = mk(50, 42)
  // Presents and the sack behind the seat
  disc(q, 9, 19, 7, 8, '#a87442')
  disc(q, 7, 17, 4, 4, '#c4925c')
  R(q, 6, 10, 6, 2, '#7a4a2a')
  put(q, present(0), 13, 11)
  put(q, present(1), 1, 7)
  // Runners
  line(q, 4, 39, 39, 39, 1.5, GOLD)
  line(q, 39, 39, 45, 35, 1.5, GOLD)
  line(q, 45, 35, 45, 31, 1.5, GOLD)
  line(q, 45, 31, 42, 30, 1.5, GOLD)
  for (const p of [11, 30]) line(q, p, 33, p - 1, 38, 1.5, '#b98a2c')
  if (rider) {
    // Only the upper half looks out of the sleigh.
    const s = rider === true ? santa(2, 0, false) : guest(rider)
    q.drawImage(s, 0, 0, s.width, 46, 15, 3, s.w, 23)
  }
  // The body: high at the back, low at the seat and curled up in front
  for (let i = 0; i < 82; i++) {
    const t = i / 2,
      top =
        t < 13
          ? 16 + (t / 13) ** 2 * 7
          : t < 28
            ? 23
            : 23 - ((t - 28) / 13) ** 2 * 9,
      low = 34 - Math.max(0, (t - 32) / 9) ** 2 * 11
    R(q, t + 1, top, 0.5, low - top, RED)
    R(q, t + 1, low - 4, 0.5, 4, SHADE)
    R(q, t + 1, top, 0.5, 1.5, GOLD)
    R(q, t + 1, top + 4 + Math.sin(t * 0.8), 0.5, 1, '#f7d98a')
  }
  R(q, 41, 13, 3, 3, GOLD)
  R(q, 0, 15, 3, 3, GOLD)
  put(g, outline(c), x, y - 41)
}

const pictures = new Map<string, Canvas>()
const kept = (key: string, draw: () => Canvas) => {
  let c = pictures.get(key)
  if (!c) pictures.set(key, (c = draw()))
  return c
}

/** The sleigh, four reindeer and Rudolf in front of them; step 0 to 3 is a gallop and 4 is standing. */
export const team = (way: 1 | -1, f: number, rider: boolean): Canvas =>
  kept(`team${way}${f}${rider}`, () => drawTeam(way, f, rider))

function drawTeam(way: 1 | -1, f: number, rider: Rider): Canvas {
  if (way < 0) return mirror(drawTeam(1, f, rider))
  const [c, g] = mk(TEAM.w, TEAM.h),
    y = TEAM.foot,
    next = f === 4 ? 4 : (f + 2) % 4
  for (const x of [73, 49]) reindeer(g, x + 4, y - 5, next, true, false)
  line(g, 44, y - 18, 114, y - 20, 0.5, '#5a3420')
  reindeer(g, 95, y, f, false, true)
  reindeer(g, 71, y, next, false, false)
  reindeer(g, 47, y, f, false, false)
  // Reins from his hands to Rudolf
  line(g, 32, y - 23, 116, y - 24, 0.5, '#5a3420')
  sleigh(g, 0, y, rider)
  return c
}

/** How far the front goes up or down for one step of the slope, per unit. */
const SLOPE = 0.11
/** The steepest slope: so many steps up or down. */
export const STEEPEST = 2
/** The room above and below that a slope needs. */
export const LEAN = Math.ceil((TEAM.w / 2) * SLOPE * STEEPEST)

/**
 * The team with a player in the sleigh or with nobody; for a positive `up` the front
 * is higher than the rear. There is room of `LEAN` above and below it.
 */
export function leaning(
  way: 1 | -1,
  f: number,
  up: number,
  rider: Look | null,
): Canvas {
  const flat = rider ? drawTeam(way, f, rider) : team(way, f, false),
    [c, g] = mk(TEAM.w, TEAM.h + LEAN * 2)
  for (let i = 0; i < flat.width; i++) {
    const x = i / 2,
      rise = Math.round((x - TEAM.w / 2) * way * SLOPE * up * 2) / 2
    g.drawImage(flat, i, 0, 1, flat.height, x, LEAN - rise, 0.5, flat.h)
  }
  return c
}

/** Father Christmas next to his sleigh. */
export const walker = (d: number, f: number, sack: boolean): Canvas =>
  kept(`santa${d}${f}${sack}`, () => santa(d, f, sack))

export const parcel = (kind: number): Canvas =>
  kept(`present${kind}`, () => present(kind))

/** What the team darkens on the ground below. */
export const shadow = (): Canvas =>
  kept('shadow', () => {
    const [c, g] = mk(TEAM.w, 12)
    disc(g, 24, 6, 22, 4, 'rgb(20,30,60)')
    disc(g, 88, 6, 36, 3, 'rgb(20,30,60)')
    const [s, q] = mk(c.w, c.h)
    q.globalAlpha = 0.24
    put(q, c, 0, 0)
    return s
  })
