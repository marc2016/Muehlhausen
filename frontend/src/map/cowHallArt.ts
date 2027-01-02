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
  R,
} from './art'
import { COWS } from './creatures'
import { calf } from './farm'
import { EDGE } from './furniture'
import { label } from './houses'
import { WALL } from './interior'
import { type Calf, type CowHall, HALL } from './stable'

/** Draws the large cowshed in the north from the inside. */

const STRAW = ['#b8913c', '#d6b052', '#ecce76', '#8f6c2a']
const STEEL = ['#5f666e', '#8d959d', '#c4cad0']
const STONE = ['#a59f95', '#c0bab0', '#d2cdc4', '#857f77']
const PINK = '#eba79a'
const EYE = '#2b1a24'

/** The floor, the back wall, and the light that falls in through both gates. */
export function hallFloor({ w, h }: CowHall, night: boolean): Canvas {
  const [c, g] = mk(w + EDGE * 2, EDGE + WALL + h + EDGE),
    [back, front] = HALL.walls,
    [bed, litter] = HALL.straw
  R(g, 0, 0, w + EDGE * 2, EDGE + WALL + h + EDGE, '#4b3a3c')
  R(g, 0, 0, w + EDGE * 2, 1, '#6a5454')
  g.translate(EDGE, EDGE + WALL)
  backWall(g, w, night)
  // Slats, on which the cows walk
  for (const [from, to] of [
    [bed, back],
    [front, litter],
  ])
    pixels(g, 0, from, w, to - from, (X, Y) =>
      X % 14 < 3 && Y % 44 > 5
        ? '#3f3a37'
        : hash(X, Y, 18) < 0.05
          ? '#6d5a40'
          : noise(X, Y, 26, 17) > 0.62
            ? '#7d756a'
            : '#918a7f',
    )
  // Deep straw, along the back, along the front and in the pen of the calves
  for (const [x, y, wide, high] of [
    [0, 0, w, bed],
    [HALL.pen, litter, w - HALL.pen, h - litter],
    [0, HALL.fence, HALL.pen, h - HALL.fence],
  ])
    pixels(g, x, y, wide, high, (X, Y) => {
      const k = hash(X >> 2, Y, 21),
        hollow = noise(X, Y, 34, 22) > 0.66
      return k < 0.16
        ? STRAW[3]
        : k < (hollow ? 0.6 : 0.36)
          ? STRAW[0]
          : k < 0.88
            ? STRAW[1]
            : STRAW[2]
    })
  // The kerbs that keep the straw in
  for (const [x, y, wide] of [
    [0, bed, w],
    [HALL.pen, litter - 3, w - HALL.pen],
  ]) {
    R(g, x, y, wide, 3, STONE[0])
    R(g, x, y, wide, 1, STONE[2])
    R(g, x, y + 3, wide, 1, 'rgba(30,18,20,.3)')
  }
  // The alley: smooth concrete, on which the tractor has left its tracks
  const middle = (back + front) / 2
  pixels(g, -EDGE, back, w + EDGE * 2, front - back, (X, Y) => {
    const far = Math.abs(Y / 2 + back - middle)
    return hash(X, Y, 23) < 0.03
      ? STRAW[Y % 3]
      : X % 168 === 0
        ? STONE[0]
        : Math.abs(far - 9) < 2.5 && hash(X >> 2, Y, 29) < 0.7
          ? '#b3ada2'
          : noise(X, Y, 30, 24) > 0.62
            ? '#b8b2a7'
            : STONE[1]
  })
  // The feed in front of both walls; in the middle it stays clean.
  for (const top of [true, false])
    pixels(g, 4, top ? back : front - 19, w - 8, 19, (X, Y) => {
      const near = top ? Y : 37 - Y,
        rag = 21 + noise(X, 0, 15, 25) * 14 + hash(X, Y, 27) * 5
      if (near > rag) return null
      const k = hash(X >> 1, Y, 26)
      return k < 0.2
        ? '#5c6a2a'
        : k < 0.55
          ? '#7d8a3a'
          : k < 0.8
            ? '#98a04a'
            : '#c4a94e'
    })
  R(g, 0, 0, w, 4, 'rgba(30,18,20,.3)')
  for (const east of [false, true]) gate(g, east ? w : 0, east, night)
  return c
}

/** Concrete below, boards above, and a long opening in which the nets are rolled up. */
function backWall(g: Ctx, w: number, night: boolean) {
  pixels(g, 0, -WALL, w, WALL, (X, Y) =>
    Y > 62
      ? hash(X, Y, 4) < 0.1 || X % 84 === 0
        ? STONE[3]
        : STONE[0]
      : X % 9 === 0
        ? '#5a3c26'
        : hash(Math.floor(X / 9), 2, 6) < 0.4
          ? '#8a6040'
          : '#99704b',
  )
  R(g, 0, -WALL + 30.5, w, 1, STONE[2])
  const step = 84
  for (let x = 13; x + step - 8 < w; x += step) {
    const wide = step - 8
    R(g, x - 1, -WALL + 5, wide + 2, 22, '#4d3220')
    R(g, x, -WALL + 6, wide, 20, night ? '#1c2740' : '#a9d3e6')
    if (!night) {
      // The hills in the north
      pixels(g, x, -WALL + 16, wide, 10, (X, Y) =>
        Y < 5 + 4 * Math.sin((X + x * 2) / 41) ? null : '#8fbf6a',
      )
    }
    R(g, x, -WALL + 6, wide, 4, '#3f6e4c')
    R(g, x, -WALL + 6, wide, 1, '#5a8c66')
    for (let k = 19; k < wide; k += 19)
      R(g, x + k, -WALL + 10, 1, 16, '#4d3220')
  }
  // The board with what the cows gave today
  R(g, w / 2 - 48, -WALL + 2, 96, 26, '#4d3220')
  R(g, w / 2 - 47, -WALL + 3, 94, 24, '#2f3a35')
  label(g, 'Guten Morgen, ihr Lieben!', w / 2, -WALL + 8.5, 5.5, '#ffe28a')
  label(g, 'Rosa 34 l · Frieda 31 l', w / 2, -WALL + 15.5, 5.5, '#f4f2ea')
  label(g, 'Hilde 29 l · Emma 36 l', w / 2, -WALL + 22, 5.5, '#f4f2ea')
}

/** An open gate at one end of the alley, and the light that falls in. */
function gate(g: Ctx, x: number, east: boolean, night: boolean) {
  const [back, front] = HALL.walls,
    out = east ? x : x - EDGE,
    high = front - back - 6
  R(g, out, back + 3, EDGE, high, night ? '#3a4460' : '#e6e0d0')
  for (const y of [back, front - 3]) {
    R(g, out, y, EDGE, 3, '#f2c62e')
    R(g, out + 2, y, 2, 3, EYE)
  }
  if (!night)
    for (let i = 0; i < 6; i++)
      R(
        g,
        east ? x - 8 - i * 8 : x + i * 8,
        back + 3 + i * 2,
        8,
        high - i * 4,
        `rgba(255,240,180,${0.32 - i * 0.05})`,
      )
}

/** The low wall in front of which the feed lies. */
export function lowWall(w: number): Canvas {
  const [c, g] = mk(w, 9)
  pixels(g, 0, 0, w, 9, (X, Y) =>
    Y < 4
      ? STONE[2]
      : Y > 15
        ? STONE[3]
        : hash(X, Y, 31) < 0.1
          ? STONE[3]
          : STONE[0],
  )
  return c
}

/** The rail above it, with a bar between every two cows. */
export function feedRail(w: number): Canvas {
  const [c, g] = mk(w, 19),
    { pitch, from } = HALL
  for (let x = from - pitch / 2; x < w; x += pitch)
    for (const [at, wide] of [
      [0, 3],
      [7, 1.5],
      [pitch - 6, 1.5],
    ]) {
      R(g, x + at - 1, 0, wide, 19, STEEL[0])
      R(g, x + at - 1, 0, 1, 19, STEEL[1])
    }
  R(g, 0, 0, w, 3, STEEL[0])
  R(g, 0, 0, w, 2, STEEL[1])
  R(g, 0, 0, w, 0.5, STEEL[2])
  return c
}

/** A post of steel that carries the roof. */
export function post(): Canvas {
  const [c, g] = mk(6, 82)
  R(g, 0, 0, 6, 82, STEEL[0])
  R(g, 0, 0, 2, 82, STEEL[2])
  R(g, 2, 0, 1, 82, STEEL[1])
  for (let y = 68; y < 82; y += 5) R(g, 0, y, 6, 2.5, '#f2c62e')
  return outline(c, '#3a3f46')
}

/** The pen of the calves from the front, and its side seen from above. */
export function penFront(w: number): Canvas {
  const [c, g] = mk(w, 15)
  for (const y of [1, 6, 11]) {
    R(g, 0, y, w, 2, STEEL[1])
    R(g, 0, y, w, 0.5, STEEL[2])
  }
  for (let x = 0; x < w; x += 32) R(g, x, 0, 2.5, 15, STEEL[0])
  R(g, w - 2.5, 0, 2.5, 15, STEEL[0])
  // Two buckets with a teat, from which the calves drink
  for (const x of [44, 76]) {
    R(g, x, 3, 9, 8, '#d8432f')
    R(g, x, 3, 9, 1.5, '#fffdf4')
    R(g, x + 7, 4, 2, 7, '#a82f22')
  }
  return outline(c, '#3a3f46')
}
export function penSide(length: number): Canvas {
  const [c, g] = mk(4, length)
  R(g, 0, 0, 4, length, STEEL[0])
  R(g, 0, 0, 2.5, length, STEEL[1])
  R(g, 0, 0, 0.5, length, STEEL[2])
  for (let y = 0; y < length; y += 31) R(g, 0, y, 4, 3, STEEL[2])
  return outline(c, '#3a3f46')
}

/** The head of a cow that looks at the viewer, 24 wide and 14 high. */
function head(g: Ctx, x: number, y: number, [m, d, p]: string[]) {
  R(g, x + 1, y + 2, 5, 2, d)
  R(g, x + 18, y + 2, 5, 2, d)
  // The yellow marks in its ears
  R(g, x + 2, y + 3, 2, 2, '#ffd21f')
  R(g, x + 20, y + 3, 2, 2, '#ffd21f')
  R(g, x + 6, y, 12, 11, p)
  R(g, x + 10, y, 4, 9, m)
  R(g, x + 6.5, y + 8, 11, 6, PINK)
  R(g, x + 9, y + 10, 1, 1.5, EYE)
  R(g, x + 14, y + 10, 1, 1.5, EYE)
  R(g, x + 7, y + 4, 1.5, 2, EYE)
  R(g, x + 15.5, y + 4, 1.5, 2, EYE)
  R(g, x + 6, y - 2, 1.5, 2, '#e8dcc0')
  R(g, x + 16.5, y - 2, 1.5, 2, '#e8dcc0')
}

/**
 * A cow behind the low wall in the back: it looks at the viewer and eats over the wall, which
 * hides its legs.
 */
export function cowAhead(coat: string[], eating: boolean): Canvas {
  const [m, d, p] = coat,
    [c, g] = mk(28, 41)
  disc(g, 14, 14, 11, 11, m)
  R(g, 3, 14, 22, 12, m)
  R(g, 3, 24, 22, 2, d)
  R(g, 4, 8, 7, 11, p)
  R(g, 18, 12, 6, 9, p)
  R(g, 10, 3, 8, 1, d)
  // The neck
  R(g, 8, 17, 12, eating ? 14 : 8, d)
  R(g, 9, 17, 10, eating ? 14 : 8, m)
  head(g, 2, eating ? 25 : 18, coat)
  return outline(c)
}

/** One in front, seen from behind: its head is over the wall, beyond its back. */
export function cowBehind([m, d, p]: string[], eating: boolean): Canvas {
  const [c, g] = mk(28, 52),
    y = eating ? 1 : 4
  R(g, 3, y + 3, 5, 2, d)
  R(g, 20, y + 3, 5, 2, d)
  R(g, 4, y + 4, 2, 2, '#ffd21f')
  R(g, 22, y + 4, 2, 2, '#ffd21f')
  R(g, 8, y + 1, 12, 10, p)
  R(g, 12, y + 1, 4, 6, m)
  R(g, 8, y - 1, 1.5, 2, '#e8dcc0')
  R(g, 18.5, y - 1, 1.5, 2, '#e8dcc0')
  R(g, 9, y + 9, 10, 10, d)
  R(g, 10, y + 9, 8, 10, m)
  // Legs and back
  for (const x of [5, 18]) {
    R(g, x, 38, 5, 12, m)
    R(g, x + 3.5, 38, 1.5, 12, d)
    R(g, x, 49, 5, 2.5, '#4a3a34')
  }
  disc(g, 14, 26, 11, 11, m)
  R(g, 3, 26, 22, 15, m)
  R(g, 3, 39, 22, 2, d)
  R(g, 4, 20, 7, 12, p)
  R(g, 18, 28, 6, 9, p)
  R(g, 9, 40, 10, 4, PINK)
  // The tail
  R(g, 13, 20, 2.5, 20, d)
  R(g, 12, 38, 4.5, 7, p)
  return outline(c)
}

/** A calf in the pen; whoever lies there moves only the ears. */
export function calfPicture({ side, lying, luck }: Calf, pose: number): Canvas {
  const coat = COWS[luck < 0.6 ? 0 : 1]
  if (!lying) return calf(coat, side, pose)
  const [m, d, p] = coat,
    [c, g] = mk(30, 16),
    x = (v: number, wide: number) => (side === 2 ? v : 30 - v - wide)
  disc(g, side === 2 ? 12 : 18, 10, 11, 5, d)
  disc(g, side === 2 ? 12 : 18, 9.5, 10, 4.5, m)
  R(g, x(7, 7), 6, 7, 5, p)
  R(g, x(15, 7), 13, 7, 2, m)
  R(g, x(18, 7), 2, 7, 7, p)
  R(g, x(20, 2), 2, 2, 6, m)
  R(g, x(23, 5), 5, 5, 3.5, PINK)
  R(g, x(22.5, 1), 4, 1, 1, EYE)
  R(g, x(15.5, 3.5), pose ? 2 : 3, 3.5, 2, d)
  line(g, x(2, 1), 10, x(1, 1), 14, 1, p)
  return outline(c)
}
