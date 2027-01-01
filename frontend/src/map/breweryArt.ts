import { foodIcon } from '../camp/food'
import type { Food } from '../play/pantry'
import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mix,
  mk,
  noise,
  outline,
  pixels,
  put,
  R,
} from './art'
import type { Brewery } from './brewery'
import { EDGE } from './furniture'
import { DOOR, WALL } from './interior'
import { sign } from './shop'

/** Draws the brewery, from the drafts that the owner chose. */

const COPPER = ['#7a3a20', '#a9552c', '#cf7a42', '#f0ab74']
const OAK = ['#6a4028', '#8a5a34', '#a87442', '#c08a52']
const IRON = ['#3a3d48', '#565a66', '#7a7e8a', '#a8acb6']
const LINEN = ['#a08258', '#c4a474', '#d8bc8c', '#ecd8b0']
const LINE = '#2f2220'

/** A round body, with the light from the left. */
function round(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string[],
) {
  for (let i = 0; i < w; i += 0.5) {
    const u = i / w,
      tone =
        u < 0.08
          ? 1
          : u < 0.18
            ? 2
            : u < 0.3
              ? 3
              : u < 0.62
                ? 2
                : u < 0.86
                  ? 1
                  : 0
    R(g, x + i, y, 0.5, h, c[tone])
  }
}
const picture = (w: number, h: number, draw: (g: Ctx) => void) => {
  const [c, g] = mk(w, h)
  draw(g)
  return outline(c, LINE)
}

/** Foam and hops on what is boiling. */
export function brew(g: Ctx, x: number, y: number, rx: number, ry: number) {
  disc(g, x, y, rx, ry, '#d9a050')
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      far = (rx - 1.5) * Math.sqrt(hash(i, 3))
    disc(
      g,
      x + Math.cos(a) * far,
      y + (Math.sin(a) * far * ry) / rx,
      1,
      0.7,
      i % 3 ? '#fff3d0' : '#5fae45',
    )
  }
}

/** A copper vat: open, or below a dome with a pipe. */
export const vat = (open: boolean): Canvas =>
  picture(40, open ? 40 : 66, (g) => {
    const r = 19.5,
      y = open ? 40 : 66
    g.translate(20, y)
    for (const x of [-15, 12]) R(g, x, -5, 3, 5, '#4a4d55')
    disc(g, 0, -8, r, 5, COPPER[1])
    round(g, -r, -32, r * 2, 24, COPPER)
    for (const up of [29, 12]) R(g, -r, -up, r * 2, 1, COPPER[0])
    for (let x = -17; x < r; x += 4)
      for (const up of [31, 11]) R(g, x, -up, 1, 1, COPPER[3])
    disc(g, 0, -32, r, 6, COPPER[2])
    if (open) {
      disc(g, 0, -32, r - 2, 4.5, '#6a4020')
      brew(g, 0, -31.5, r - 3, 3.5)
    } else {
      for (let i = 0; i < 15; i += 0.5) {
        const half = r * Math.sqrt(1 - (i / 15.5) ** 2) * 0.96 + 1
        round(g, -half, -33 - i, half * 2, 0.5, COPPER)
      }
      round(g, -3, -66, 6, 19, COPPER)
      R(g, -4, -50, 8, 2, COPPER[3])
      disc(g, -5, -38, 4, 3, COPPER[0])
      disc(g, -5, -38, 3, 2, '#ffd77a')
    }
    disc(g, 5, -21, 4, 4, '#4a4d55')
    disc(g, 5, -21, 3, 3, '#fff')
    line(g, 5, -21, 6.5, -23, 0.5, '#d9483a')
    R(g, -10, -14, 5, 2, '#ffd24a')
    R(g, -9, -16, 1, 3, '#d9483a')
  })

function cask(g: Ctx, x: number, y: number, r: number, tap: boolean) {
  disc(g, x, y - r, r, r, '#5f3c28')
  disc(g, x, y - r, r - 1.5, r - 1.5, '#4a4d55')
  disc(g, x, y - r, r - 2.5, r - 2.5, '#a87442')
  for (let i = 3 - r; i < r - 2; i += 3.5) {
    const half = Math.sqrt((r - 2.5) ** 2 - i * i)
    R(g, x + i, y - r - half, 0.5, half * 2, '#7a4e33')
  }
  R(g, x - r + 4, y - r - 1.5, r * 2 - 8, 3, '#c08a52')
  R(g, x - r + 4, y - r + 1.5, r * 2 - 8, 0.5, '#7a4e33')
  if (!tap) return
  R(g, x - 1, y - 6, 3, 2, '#ffd24a')
  R(g, x, y - 9, 1, 3, '#8a5230')
  R(g, x, y - 4, 1, 2, '#ffd24a')
}
/** The casks on their rack. */
export const casks = (): Canvas =>
  picture(60, 41, (g) => {
    R(g, 1, 37, 58, 4, '#5f3c28')
    R(g, 1, 37, 58, 1, '#8a5a34')
    for (const x of [11, 30, 49]) cask(g, x, 38, 10, true)
    for (const x of [20.5, 39.5]) cask(g, x, 21, 10, false)
  })

/** A standing barrel; `lock` lets the gas out while beer ferments in it. */
export const barrel = (lock = false): Canvas =>
  picture(24, lock ? 39 : 30, (g) => {
    const r = 11.5,
      h = 26
    g.translate(12, lock ? 39 : 30)
    const half = (up: number) =>
        r * (0.84 + 0.16 * Math.sin((up / h) * Math.PI)),
      hoop = (up: number) =>
        [0.1, 0.28, 0.72, 0.9].some((at) => Math.abs(up / h - at) < 0.035)
    for (let up = 0; up < h; up += 0.5) {
      const w = half(up)
      round(g, -w, -up - 0.5, w * 2, 0.5, hoop(up) ? IRON : OAK)
      if (!hoop(up))
        for (let s = -2; s < 3; s++)
          R(g, (s * 4 * w) / r, -up - 0.5, 0.5, 0.5, OAK[0])
    }
    disc(g, 0, -h, r * 0.84, 3, OAK[0])
    disc(g, 0, -h, r * 0.84 - 1, 2, OAK[3])
    if (!lock) return
    R(g, -1.5, -h - 3, 3, 3, '#e8c890')
    R(g, -0.5, -h - 11, 1, 8, '#cfe8f4')
    R(g, -0.5, -h - 11, 6, 1, '#cfe8f4')
    R(g, 4.5, -h - 11, 1, 6, '#cfe8f4')
    R(g, 2.5, -h - 6, 5, 5, '#8fc8e8')
    R(g, 2.5, -h - 6, 5, 1.5, '#e8f6ff')
  })

const FILLED = { barley: '#e8c060', darkMalt: '#8a4a28', hops: '#7cc050' }
export const sack = (what: keyof typeof FILLED): Canvas =>
  picture(17, 19, (g) => {
    const c = FILLED[what]
    g.translate(8.5, 19)
    for (let up = 0; up < 14; up += 0.5) {
      const half = 8 - Math.abs(up - 5) * 0.18
      round(g, -half, -up - 0.5, half * 2, 0.5, LINEN)
    }
    disc(g, 0, -14, 8, 3.5, LINEN[3])
    disc(g, 0, -14.5, 6.5, 2.5, c)
    for (let i = 0; i < 12; i++)
      R(
        g,
        hash(i, 1) * 10 - 5,
        hash(i, 2) * 3 - 16,
        1,
        0.5,
        mix(c, i % 2 ? '#ffffff' : LINE, 0.35),
      )
  })

export const sink = (): Canvas =>
  picture(18, 26, (g) => {
    R(g, 0, 10, 18, 9, '#d8dee4')
    R(g, 0, 10, 18, 2, '#f4f7fa')
    R(g, 2, 11.5, 14, 2, '#8a92a0')
    R(g, 3, 19, 2, 7, '#8a92a0')
    R(g, 13, 19, 2, 7, '#8a92a0')
    R(g, 8, 1, 2, 7, '#c3c9d2')
    R(g, 8, 1, 5, 1.5, '#e4e7ec')
    R(g, 11.5, 1, 1.5, 4, '#c3c9d2')
    R(g, 7, 0, 4, 1, '#d9483a')
  })

/** The counter on which beer stands that everybody may take. */
export const counter = (): Canvas =>
  picture(74, 27, (g) => {
    R(g, 0, 0, 74, 9, OAK[3])
    for (const y of [2.5, 5.5]) R(g, 0, y, 74, 0.5, OAK[2])
    R(g, 0, 9, 74, 18, OAK[1])
    R(g, 0, 9, 74, 1, OAK[0])
    for (let x = 1; x < 74; x += 9) R(g, x, 12, 7, 12, OAK[2])
    R(g, 0, 25, 74, 2, OAK[0])
    R(g, 22, 14, 30, 7, '#2f3b34')
    for (const [x, w] of [
      [25, 5],
      [32, 3],
      [37, 6],
      [45, 4],
    ])
      R(g, x, 17, w, 1, '#f4f2ea')
  })

/** A spoon with a long handle, from the hand of somebody at a kettle. */
export const spoon = (left: boolean): Canvas =>
  picture(24, 24, (g) => {
    if (left) line(g, 2, 1, 21, 22, 1.5, '#c98f58')
    else line(g, 21, 1, 2, 22, 1.5, '#c98f58')
  })

/** A glass of beer that stands somewhere. */
const glasses = new Map<Food, Canvas>()
export function glass(beer: Food): Canvas {
  let c = glasses.get(beer)
  if (!c) {
    const whole = foodIcon(beer),
      [small, g] = mk(whole.w * 0.62, whole.h * 0.62)
    g.imageSmoothingEnabled = false
    g.drawImage(whole, 0, 0, whole.w * 0.62, whole.h * 0.62)
    glasses.set(beer, (c = small))
  }
  return c
}

/** Steam above a kettle; `step` is from 0 to 8. */
export function steam(step: number): Canvas {
  const [c, g] = mk(16, 24)
  for (const [x, turn] of [
    [4, 0],
    [9, 2],
    [13, 4],
  ])
    for (let i = 0; i < 16; i++) {
      g.globalAlpha = 0.7 * (1 - i / 16)
      R(
        g,
        x + Math.sin((i + step * 1.4) * 0.7 + turn) * 1.5,
        23 - i,
        1,
        1,
        '#ffffff',
      )
    }
  g.globalAlpha = 1
  return c
}

/** The empty room: brick walls with beams, and a floor of stone. */
export function breweryShell({ w, h, door }: Brewery, night: boolean): Canvas {
  const [c, g] = mk(w + EDGE * 2, EDGE + WALL + h + 12)
  R(g, 0, 0, c.w, EDGE + WALL + h + EDGE, '#4b3a3c')
  R(g, 0, 0, c.w, 1, '#6a5454')
  g.translate(EDGE, EDGE + WALL)
  pixels(g, 0, -WALL, w, WALL, (X, Y) => {
    const v = Math.floor(Y / 10),
      u = X + (v % 2) * 10
    return Y % 10 === 9 || u % 20 === 19
      ? '#8a7a6c'
      : ['#a8503c', '#b45a44', '#9c4836'][
          Math.floor(hash(Math.floor(u / 20), v, 7) * 3)
        ]
  })
  for (const x of [0, 52, 101, 133, w - 6]) {
    R(g, x, -WALL, 6, WALL, '#5f3c28')
    R(g, x, -WALL, 1.5, WALL, '#8a5a34')
  }
  R(g, 0, -WALL, w, 6, '#5f3c28')
  R(g, 0, -WALL, w, 1.5, '#8a5a34')
  for (const x of [109, 160]) {
    R(g, x, -36, 22, 18, '#5f3c28')
    R(g, x + 2, -34, 18, 14, night ? '#1c2740' : '#a8dcf4')
    if (!night) R(g, x + 2, -25, 18, 5, '#7cc050')
    R(g, x + 10.5, -34, 1, 14, '#8a5a34')
    R(g, x + 2, -27.5, 18, 1, '#8a5a34')
  }
  pixels(g, 0, 0, w, h, (X, Y) => {
    const v = Math.floor(Y / 26),
      u = X + (v % 2) * 20
    if (Y % 26 === 0 || u % 40 === 0) return '#867a72'
    return noise(X, Y, 14, 2) > 0.75
      ? '#b4a89c'
      : hash(Math.floor(u / 40), v) > 0.5
        ? '#a2968c'
        : '#aa9e92'
  })
  R(g, 0, 0, w, 3, 'rgba(30,18,30,.25)')
  R(g, door - DOOR - 2, h, DOOR * 2 + 4, 12, '#5f3c28')
  R(g, door - DOOR, h, DOOR * 2, 12, night ? '#3a4460' : '#d8d2c4')
  if (!night)
    for (let i = 0; i < 4; i++)
      R(
        g,
        door - DOOR - i * 2,
        h - 4 - i * 4,
        DOOR * 2 + i * 4,
        4,
        `rgba(255,240,180,${0.26 - i * 0.06})`,
      )
  return c
}

/** Hop cones among the leaves. */
function cone(g: Ctx, x: number, y: number) {
  R(g, x + 0.5, y, 2, 1, '#5a9a3a')
  R(g, x, y + 1, 3, 2, '#a4dc6c')
  R(g, x + 0.5, y + 3, 2, 1, '#7cc050')
  R(g, x + 2, y + 1.5, 1, 1, '#7cc050')
}
/** A pole with hops, in every season. Returns its size. */
export function hopPole(g: Ctx, season: string, sn: boolean): [number, number] {
  const high = { Frühling: 22, Winter: 0 }[season] ?? 50,
    leaves =
      season === 'Herbst'
        ? ['#7a8a34', '#98983a', '#b8a848']
        : ['#2f7a34', '#3f9440', '#56ac4a']
  R(g, 9, 2, 1.5, 54, '#8a5230')
  R(g, 9, 2, 0.5, 54, '#b07a48')
  if (season === 'Winter') {
    if (sn) R(g, 8.5, 1, 2.5, 1.5, '#ffffff')
    for (let up = 6; up < 40; up += 7)
      line(g, 8, 54 - up, 12, 50 - up, 0.5, '#a08a5c')
  }
  for (let up = 0; up < high; up += 2.2) {
    const x = 9.5 + Math.sin(up * 0.9) * (2.4 + 2 * Math.sin(up * 0.5))
    disc(g, x, 53 - up, 3.2, 2.2, leaves[Math.floor(hash(up, 4) * 3)])
    R(g, x - 1, 52 - up, 2, 0.5, '#8ccc60')
  }
  if (high === 50)
    for (let up = 6; up < high; up += 5)
      cone(g, 8 + (hash(up, 2) - 0.5) * 9, 50 - up)
  return [19, 56]
}

/** Two barrels beside the gate. Returns their size. */
export function barrels(g: Ctx, snow: boolean): [number, number] {
  const one = barrel()
  g.drawImage(one, 0, 0, one.w, one.h)
  if (snow) disc(g, 13, 4.5, 9, 2, '#ffffff')
  return [one.w, one.h]
}

/** The front of the barn with a sign above its gate. */
export function breweryFront<Barn extends { c: Canvas }>(barn: Barn): Barn {
  const { c } = barn,
    name = sign('BRAUEREI', '#3f6b4b'),
    [d, g] = mk(c.w, c.h),
    x = c.w / 2,
    y = c.h - 51
  put(g, c, 0, 0)
  put(g, name, Math.round(x - name.w / 2), y)
  for (const side of [-name.w / 2 - 4, name.w / 2 + 1]) {
    disc(g, x + side + 1.5, y + 3, 3, 2.5, '#3f9440')
    cone(g, x + side, y + 3)
  }
  return { ...barn, c: d }
}
