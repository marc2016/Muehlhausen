import {
  type Canvas,
  disc,
  hash,
  line,
  mk,
  noise,
  outline,
  pixels,
  R,
} from './art'
import { COWS, cow } from './creatures'
import { lyingCow } from './farm'
import { EDGE } from './furniture'
import { label } from './houses'
import { WALL } from './interior'
import { BED, GATE, PITCH, RAILS, type Stable, type StableCow } from './stable'
import { cowAhead, cowBehind } from './cowHallArt'

/** Draws the cow barn from the inside. */

const STRAW = ['#b8913c', '#d6b052', '#ecce76', '#8f6c2a']
const STEEL = ['#5f666e', '#8d959d', '#c4cad0']

/** The floor and the walls. */
export function stableShell({ w, h, door }: Stable, night: boolean): Canvas {
  const [c, g] = mk(w + EDGE * 2, EDGE + WALL + h + 12)
  R(g, 0, 0, w + EDGE * 2, EDGE + WALL + h + EDGE, '#4b3a3c')
  R(g, 0, 0, w + EDGE * 2, 1, '#6a5454')
  g.translate(EDGE, EDGE + WALL)
  // The back wall: bricks below, boards above, and windows for the wind.
  pixels(g, 0, -WALL, w, WALL, (X, Y) => {
    if (Y > 58)
      return Y % 6 === 5 || (X + (Math.floor(Y / 6) % 2) * 8) % 16 === 15
        ? '#a59c90'
        : hash(X >> 4, Math.floor(Y / 6), 4) < 0.3
          ? '#9c4f3b'
          : '#ad5e47'
    return X % 9 === 0
      ? '#5a3c26'
      : hash(Math.floor(X / 9), 2, 6) < 0.4
        ? '#8a6040'
        : '#99704b'
  })
  R(g, 0, -WALL + 28, w, 1.5, '#5a3c26')
  for (const x of [14, 62, 104, 218, 258, 302]) {
    R(g, x - 1, -WALL + 6, 30, 16, '#4d3220')
    R(g, x, -WALL + 7, 28, 14, night ? '#1c2740' : '#a9d3e6')
    if (!night) R(g, x, -WALL + 16, 28, 5, '#8fbf6a')
    for (const k of [9, 18.5]) R(g, x + k, -WALL + 7, 1, 14, '#4d3220')
  }
  R(g, 142, -WALL + 3, 60, 17, '#4d3220')
  R(g, 143, -WALL + 4, 58, 15, '#2f3a35')
  label(g, 'Berta 32 l', 172, -WALL + 8.5, 6, '#f4f2ea')
  label(g, 'Lotte 29 l', 172, -WALL + 15, 6, '#f4f2ea')
  // Slats on which the cows walk
  for (const [from, to] of [
    [BED, RAILS[0]],
    [RAILS[1], w - BED],
  ])
    pixels(g, from, 0, to - from, h, (X, Y) => {
      const wet = noise(X, Y, 26, 17) > 0.62
      return Y % 14 < 3 && X % 60 > 5
        ? '#3f3a37'
        : hash(X, Y, 18) < 0.05
          ? '#6d5a40'
          : wet
            ? '#7d756a'
            : '#918a7f'
    })
  // Stalls with deep straw along both walls
  for (const x of [0, w - BED]) {
    pixels(g, x, 0, BED, h, (X, Y) => {
      const k = hash(X >> 2, Y, 21)
      return k < 0.16
        ? STRAW[3]
        : k < 0.4
          ? STRAW[0]
          : k < 0.88
            ? STRAW[1]
            : STRAW[2]
    })
    R(g, x ? x : BED - 3, 0, 3, h, '#a7a299')
    R(g, x ? x : BED - 3, 0, 0.5, h, '#c9c4ba')
  }
  // The alley: smooth concrete, and the feed in front of the rails
  pixels(g, RAILS[0], 0, RAILS[1] - RAILS[0], h, (X, Y) =>
    hash(X, Y, 23) < 0.04
      ? STRAW[Y % 3]
      : noise(X, Y, 30, 24) > 0.6
        ? '#b3ada2'
        : Y % 96 === 0
          ? '#98928a'
          : '#c0bab0',
  )
  for (const x of [RAILS[0] + 1, RAILS[1] - 16])
    pixels(g, x, 8, 15, h - 16, (X, Y) => {
      const rag = noise(X, Y, 7, 25) * 8,
        far = x < 172 ? 30 - X : X
      if (far < rag) return null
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
  // The open gate and the light that falls in
  R(g, door - GATE - 2, h, GATE * 2 + 4, 12, '#5a3c26')
  R(g, door - GATE, h, GATE * 2, 12, night ? '#3a4460' : '#d8d2c4')
  if (!night)
    for (let i = 0; i < 5; i++)
      R(
        g,
        door - GATE - i * 2,
        h - 5 - i * 5,
        GATE * 2 + i * 4,
        5,
        `rgba(255,240,180,${0.28 - i * 0.05})`,
      )
  return c
}

/** The rails, one post to the next; they stand in front of the cows behind them. */
export function rails(h: number): Canvas {
  const [c, g] = mk(4, h)
  R(g, 1, 0, 2, h, STEEL[1])
  R(g, 1, 0, 0.5, h, STEEL[2])
  R(g, 0, 0, 4, 2, STEEL[2])
  R(g, 0, h - 2, 4, 2, STEEL[0])
  return outline(c, '#3a3f46')
}
/** The upper rail between two posts, seen from above. */
export function bar(length: number): Canvas {
  const [c, g] = mk(3, length)
  R(g, 0, 0, 3, length, STEEL[0])
  R(g, 0, 0, 1.5, length, STEEL[1])
  R(g, 0, 0, 0.5, length, STEEL[2])
  return c
}
/** The curved pipe between two stalls. */
export function divider(right: boolean): Canvas {
  const [c, g] = mk(44, 20),
    x = (v: number) => (right ? 44 - v : v)
  line(g, x(1), 4, x(38), 4, 2, STEEL[1])
  line(g, x(38), 4, x(42), 8, 2, STEEL[1])
  line(g, x(42), 8, x(38), 12, 2, STEEL[1])
  line(g, x(38), 12, x(6), 12, 2, STEEL[1])
  line(g, x(1), 3.5, x(38), 3.5, 0.5, STEEL[2])
  R(g, x(8) - 1, 3, 2, 17, STEEL[0])
  return outline(c, '#3a3f46')
}
/** The cooled tank in which the milk is kept. */
export function milkTank(): Canvas {
  const [c, g] = mk(40, 40)
  for (const x of [5, 32]) R(g, x, 33, 3, 7, STEEL[0])
  for (let y = 0; y < 30; y += 0.5) {
    const q = 1 - ((y - 15) / 15) ** 2,
      a = 14 + Math.sqrt(Math.max(0, q)) * 6
    R(
      g,
      20 - a,
      y + 5,
      a * 2,
      0.5,
      y < 5 ? '#eef2f4' : y < 14 ? '#d3d9de' : y < 23 ? '#aeb6bd' : '#868f98',
    )
  }
  R(g, 14, 1, 12, 5, STEEL[1])
  R(g, 14, 1, 12, 1, '#fff')
  R(g, 11, 13, 18, 9, '#f4f2ea')
  label(g, 'MILCH', 20, 17.8, 4.5, '#2f63a8')
  disc(g, 34, 19, 2, 2, '#3ab05a')
  R(g, 18, 34, 4, 3, '#c4524a')
  return outline(c, '#2f343b')
}
/** The brush that turns when a cow leans against it. */
export function brush(turn: number): Canvas {
  const [c, g] = mk(12, 40)
  R(g, 4, 0, 4, 8, STEEL[0])
  for (let y = 8; y < 38; y += 0.5) {
    const k = Math.floor(y * 2 + turn * 4) % 8
    R(g, 1, y, 10, 0.5, k < 3 ? '#d99a1e' : k < 6 ? '#ffc93c' : '#ffe28a')
  }
  R(g, 4, 38, 4, 2, STEEL[0])
  return outline(c, '#4d3220')
}

/** A bucket under a cow, with more and more milk in it. */
export function pail(step: number): Canvas {
  const [c, g] = mk(12, 12)
  for (let y = 0; y < 9; y += 0.5) {
    const a = 5 - y * 0.2
    R(g, 6 - a, y + 2, a * 2, 0.5, STEEL[1])
    R(g, 7 - a, y + 2, 1.5, 0.5, STEEL[2])
    R(g, 4 + a, y + 2, 1.5, 0.5, STEEL[0])
  }
  disc(g, 6, 2.5, 5, 1.5, STEEL[0])
  if (step) disc(g, 6, 2.5, 2 + step * 0.8, 0.6 + step * 0.25, '#fffdf4')
  return outline(c, '#3a3f46')
}

/** Names the picture that a cow shows at a time in seconds. */
export function poseOf(cow: StableCow, time: number) {
  const t = time + cow.luck * 40,
    calm = time < cow.happy
  if (cow.doing === 'lying') return Math.floor(t * 1.6) % 5 < 2 ? 1 : 0
  if (cow.doing === 'eating') return !calm && t % 9 < 6.5 ? 1 : 0
  return 0
}
export function stableCow({ doing, coat, side }: StableCow, pose: number) {
  if (doing === 'eating' && side % 3 === 0)
    return side
      ? cowBehind(COWS[coat], pose === 1)
      : cowAhead(COWS[coat], pose === 1)
  return doing === 'lying'
    ? lyingCow(COWS[coat], side, pose === 1)
    : cow(COWS[coat], side, 0, pose === 1)
}

/** Where the pipes between the stalls stand, from the back wall. */
export const dividers = (h: number) =>
  Array.from(
    { length: Math.floor((h - 40) / PITCH) + 1 },
    (_, i) => 40 + i * PITCH,
  )
