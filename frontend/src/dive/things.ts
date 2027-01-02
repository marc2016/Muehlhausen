import { type Canvas, hash, noise, person, P } from '../map/art'
import { type Ink, Pixels } from './pixels'

const { abs, atan2, cos, floor, hypot, PI, round, sin } = Math

/** A picture, and where the point is in it that stands on the ground. */
export interface Drawn {
  c: Canvas
  x: number
  y: number
}

const INK = '#2b1a24',
  WOOD = '#8e6240',
  LIGHTER = '#a87446',
  DARKER = '#5a3c2c',
  MOSS = '#5f8a4c',
  HOLE = '#1e141c'

/** Draws around the point where it stands; `x` and `y` count from there. */
function standing(
  w: number,
  h: number,
  draw: (p: Pixels, x: number, y: number) => void,
  { foot = 4, edge = true } = {},
): Drawn {
  const p = new Pixels(w, h + foot),
    x = round(w / 2)
  draw(p, x, h)
  if (edge) p.outline(INK)
  return { c: p.canvas(), x, y: h }
}

/** Some of what is there already becomes green. */
function overgrow(p: Pixels, much: number, s: number) {
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++)
      if (p.has(x, y) && noise(x, y, 8, 200 + s) > 1 - much)
        p.set(x, y, hash(x, y, s) < 0.3 ? '#7aa85c' : MOSS)
}

/** The old sailing boat, which lies on its side a little. */
export const wreck = () =>
  standing(100, 78, (p, cx, y) => {
    const cy = y - 3,
      t = -0.13,
      at = (a: number, b: number): [number, number] => [
        cx + a * cos(t) - b * sin(t),
        cy + a * sin(t) + b * cos(t),
      ]
    for (let a = -38; a <= 38; a += 0.5) {
      const top = -15 - (abs(a) / 38) ** 3 * 9,
        low = 4 - (abs(a) / 38) ** 2.6 * 13
      for (let b = top; b < low; b += 0.5) {
        const hole =
            hypot((a - 13) / 8, (b + 6) / 5) +
              (hash(floor(a), floor(b), 2) - 0.5) * 0.25 <
            1,
          row = floor((b + 40) / 4)
        p.set(
          ...at(a, b),
          hole
            ? HOLE
            : b < top + 2.5
              ? '#c08a54'
              : (b + 40) % 4 < 0.6
                ? '#4a2e22'
                : hash(row, floor((a + 99) / 17), 3) < 0.35
                  ? '#7a5034'
                  : WOOD,
        )
      }
    }
    p.line(...at(-8, -16), ...at(-3, -62), '#7a5034', 3)
    p.line(...at(-28, -46), ...at(16, -48), '#7a5034', 2)
    for (let i = 0; i < 40; i++) {
      const [a, b] = at(-27 + i, -45),
        l = 22 - abs(i - 10) * 0.5 - hash(i >> 2, 3) * 13
      for (let j = 0; j < l; j++)
        if (hash(i >> 1, j >> 2, 6) > 0.1)
          p.set(
            a + sin(j / 5) * 1.5,
            b + j,
            (i >> 3) % 2 ? '#c4564a' : '#e4dcc4',
          )
    }
    overgrow(p, 0.34, 8)
  })

/** A chest; empty once its gold is on board. */
export const chest = (full: boolean) =>
  standing(44, 26, (p, x, y) => {
    p.rect(x - 9, y - 9, 18, 10, '#8a5230')
    p.rect(x - 9, y - 1, 18, 1, '#4a2a1c')
    p.rect(x - 9, y - 9, 18, 1, full ? '#ffd24a' : HOLE)
    for (const a of [-9, -1, 7]) p.rect(x + a, y - 8, 2, 8, '#d8a83c')
    p.rect(x - 10, y - 18, 18, 6, '#a8683c')
    p.rect(x - 10, y - 18, 18, 1, '#e0a060')
    for (const a of [-10, -2, 6]) p.rect(x + a, y - 18, 2, 5, '#d8a83c')
    if (!full) return
    for (let a = -7; a < 8; a++) {
      p.set(x + a, y - 10 - hash(a, 2) * 2, a % 3 ? '#ffd24a' : '#fff6cf')
      p.set(x + a, y - 10, '#ffe47a')
    }
    for (const a of [-17, -13, 13]) {
      p.set(x + a, y, '#ffd24a')
      p.set(x + a + 1, y, '#fff6cf')
    }
  })

/** A tractor that somebody did not stop on the slipway. */
export const tractor = () =>
  standing(92, 62, (p, cx, y) => {
    const x = cx - 2,
      red = (t: number) =>
        t < 0.3 ? '#d8604a' : t < 0.7 ? '#b8402f' : '#8a2f26'
    for (let b = 0; b < 15; b++) p.rect(x - 2, y - 33 + b, 36, 1, red(b / 15))
    p.rect(x + 30, y - 31, 4, 11, '#3a3a44')
    for (let b = 0; b < 4; b++) p.rect(x + 30, y - 30 + b * 3, 4, 1, '#8a8a94')
    p.rect(x + 16, y - 46, 3, 13, '#4a4854')
    for (let b = 0; b < 16; b++) p.rect(x - 26, y - 32 + b, 24, 1, red(b / 16))
    // The cabin, with a cracked window
    p.rect(x - 24, y - 56, 24, 4, '#b8402f')
    p.rect(x - 24, y - 56, 24, 1, '#e88a74')
    p.rect(x - 23, y - 52, 2, 20, '#3a3a44')
    p.rect(x - 4, y - 52, 2, 20, '#3a3a44')
    p.rect(x - 21, y - 52, 17, 20, '#5f92a4')
    p.line(x - 19, y - 50, x - 9, y - 38, '#a8d4de')
    p.line(x - 12, y - 51, x - 7, y - 44, '#a8d4de')
    p.rect(x - 9, y - 37, 1, 6, '#3a3a44')
    const wheel = (a: number, r: number) =>
      p.disc(x + a, y - r + 1, r, (i, j) => {
        const d = hypot(i, j)
        return d < r * 0.5
          ? d < r * 0.16
            ? '#8a6a2a'
            : '#d8b040'
          : d > r - 2 && floor((atan2(j, i) / PI) * r * 0.9 + 50) % 2
            ? '#4a4650'
            : '#2f2c36'
      })
    wheel(-17, 17)
    wheel(25, 10)
    overgrow(p, 0.33, 21)
  })

export interface HouseLook {
  w: number
  roof: 'red' | 'grey'
  lit: boolean
  wheel?: number
  s: number
}

/** A timber-framed house of the sunken village; the mill has a wheel, which turns. */
export const house = ({ w, roof, lit, wheel, s }: HouseLook) =>
  standing(
    w + 110,
    98,
    (p, cx, y) => {
      const x = cx - round(w / 2),
        rows = 32,
        tiles =
          roof === 'red'
            ? ['#6e3228', '#8e4232', '#c46a4c', '#b0563e']
            : ['#33343e', '#454855', '#6c7080', '#5a5e6c']
      p.rect(x, y - 16, w, 20, '#8c8078')
      for (let j = 0; j < 5; j++)
        for (let i = 0; i <= w / 8; i++)
          for (let k = 0; k < 6; k++) {
            const a = i * 8 - (j % 2) * 4 + 1 + k
            if (a >= 0 && a < w)
              p.rect(
                x + a,
                y - 15 + j * 4,
                1,
                3,
                hash(i, j, 4 + s) < 0.5 ? '#a89c90' : '#988a80',
              )
          }
      for (let j = 0; j < 36; j++)
        for (let i = 0; i < w; i++) {
          const h = hash(i, j, s)
          p.set(
            x + i,
            y - 52 + j,
            h < 0.06 ? '#b8ac90' : h > 0.94 ? '#e8dec4' : '#d8ccb0',
          )
        }
      const posts = round(w / 18)
      for (let i = 0; i <= posts; i++)
        p.rect(x + round((i * (w - 3)) / posts), y - 52, 3, 36, DARKER)
      for (const b of [-52, -35, -18]) p.rect(x, y + b, w, 3, DARKER)
      p.line(x + 2, y - 20, x + 16, y - 34, DARKER, 2)
      p.line(x + w - 18, y - 34, x + w - 4, y - 20, DARKER, 2)
      for (let i = 0; i < posts; i++) {
        if ((i + s) % 2) continue
        const a = x + round(((i + 0.5) * (w - 3)) / posts) - 3,
          on = lit && i === (s % 2 ? 1 : 2)
        p.rect(a, y - 48, 10, 11, on ? '#ffd070' : '#1c1c2c')
        p.rect(a, y - 48, 10, 1, '#8a6248')
        p.rect(a + 5, y - 48, 1, 11, '#8a6248')
      }
      p.rect(x + 22, y - 31, 13, 33, '#1c1620')
      p.rect(x + 21, y - 33, 15, 2, '#8a6248')
      p.line(x + 34, y - 30, x + 40, y, '#7a5034', 3)
      for (let j = 0; j < rows; j++)
        for (let a = x - 8 + j * 0.95; a < x + w + 8 - j * 0.95; a++) {
          const v = (a + (j >> 2) * 3) % 6,
            gone =
              hypot((a - x - w * 0.68) / 9, (j - 13) / 6) +
                (hash(a >> 1, j >> 1, 2) - 0.5) * 0.4 <
              1
          p.set(
            a,
            y - 52 - j,
            gone
              ? (a | 0) % 9 < 2
                ? DARKER
                : HOLE
              : j % 4 === 0
                ? tiles[0]
                : v < 1
                  ? tiles[1]
                  : noise(a, j, 8, 3 + s) > 0.66
                    ? MOSS
                    : v < 3
                      ? tiles[2]
                      : tiles[3],
          )
        }
      if (wheel === undefined) return
      const ax = x + w + 20,
        ay = y - 25,
        r = 25
      for (let a = 0; a < 12; a++) {
        const t = ((a + wheel) / 12) * PI * 2
        p.line(
          ax + cos(t) * 4,
          ay + sin(t) * 4,
          ax + cos(t) * (r - 2),
          ay + sin(t) * (r - 2),
          '#7a5034',
        )
        p.line(
          ax + cos(t) * (r - 2),
          ay + sin(t) * (r - 2),
          ax + cos(t) * (r + 3),
          ay + sin(t) * (r + 3),
          a % 3 ? LIGHTER : '#6f9a50',
          2,
        )
      }
      p.disc(ax, ay, r, (i, j) => {
        const d = hypot(i, j)
        return d > r - 3 || d < 4
          ? WOOD
          : d > r - 4
            ? DARKER
            : d < 5
              ? '#6a4630'
              : undefined
      })
      p.line(x + w, ay, ax, ay, DARKER, 3)
    },
    { foot: 12 },
  )

/** The old locomotive, rusty, with its tender. */
export const loco = () =>
  standing(190, 76, (p, cx, y) => {
    const x = cx - 84,
      steel = (t: number, s: number): Ink =>
        noise(s, t * 30, 7, 44) > 0.62
          ? '#a8603a'
          : t < 0.2
            ? '#8a929e'
            : t < 0.6
              ? '#565c68'
              : '#3a3e4a'
    for (let b = 0; b < 26; b++)
      for (let a = 0; a < 74; a++)
        p.set(x + 74 + a, y - 48 + b, steel(b / 26, a + 74))
    for (const a of [88, 108, 128]) p.rect(x + a, y - 48, 2, 26, '#c8903c')
    p.disc(x + 148, y - 35, 7, '#4a4e5a', 13)
    p.disc(x + 149, y - 35, 3, '#c8903c')
    p.rect(x + 130, y - 64, 9, 17, '#3a3e4a')
    p.rect(x + 128, y - 67, 13, 4, '#565c68')
    p.disc(x + 104, y - 49, 7, '#c8903c', 6)
    // The cab and the tender with coal
    p.rect(x + 50, y - 62, 27, 44, '#8e3026')
    p.rect(x + 46, y - 66, 34, 5, '#3a3e4a')
    p.rect(x + 56, y - 56, 14, 13, HOLE)
    p.rect(x + 56, y - 56, 14, 1, '#c8903c')
    p.rect(x + 2, y - 44, 42, 26, '#565c68')
    for (let a = 0; a < 42; a++)
      p.set(x + 2 + a, y - 31, a % 6 === 0 ? '#c8903c' : '#8e3026')
    for (let a = 0; a < 38; a++) {
      const h = 5 * sin((a / 38) * PI) + hash(a >> 1, 2) * 3
      for (let b = 0; b < h; b++)
        p.set(
          x + 4 + a,
          y - 45 - b,
          hash(a >> 1, b >> 1, 5) < 0.25 ? '#6a6a80' : '#26242e',
        )
    }
    p.rect(x, y - 20, 152, 5, '#3a3e4a')
    p.rect(x + 150, y - 18, 6, 12, '#8e3026')
    p.rect(x + 150, y - 30, 5, 5, '#fff6cf')
    const wheel = (a: number, r: number) =>
      p.disc(x + a, y - r, r, (i, j) => {
        const d = hypot(i, j)
        return d > r - 2.4
          ? '#9aa0aa'
          : d < 2.5
            ? '#c8903c'
            : floor((atan2(j, i) / PI) * 4 + 8) % 2
              ? '#8e3026'
              : '#3a2a30'
      })
    for (const a of [12, 33]) wheel(a, 8)
    for (const a of [66, 91, 116]) wheel(a, 12)
    wheel(140, 7)
    p.line(x + 66, y - 9, x + 126, y - 9, '#b4bac4', 2)
    overgrow(p, 0.3, 33)
  })

/** A wagon of the miners; some are still full. */
export const wagon = (full: boolean) =>
  standing(48, 40, (p, x, y) => {
    for (let j = 0; j < 18; j++)
      for (let i = -14 - j * 0.16; i < 14 + j * 0.16 - 2; i++)
        p.set(
          x + i,
          y - 26 + j,
          j < 2
            ? '#b0a8a4'
            : round(i + 40) % 8 === 0
              ? '#5a3a30'
              : noise(i, j, 6, 3) > 0.66
                ? '#a06a4a'
                : '#84503c',
        )
    p.rect(x - 15, y - 8, 28, 3, '#4a3a3a')
    for (const a of [-9, 8])
      p.disc(x + a, y - 4, 4, (i, j) =>
        hypot(i, j) < 1.5 ? '#c0c4cc' : '#54505c',
      )
    if (!full) return
    for (let i = 0; i < 24; i++) {
      const h = 7 * sin((i / 24) * PI) + hash(i >> 1, 2) * 3
      for (let j = 0; j < h; j++)
        p.set(
          x - 13 + i,
          y - 27 - j,
          hash(i >> 1, j >> 1, 5) < 0.25 ? '#6a6a80' : '#26242e',
        )
    }
  })

/** A frame of timber that holds the roof of a gallery, `high` units above the rails. */
export const frame = (high: number, lamp: boolean) =>
  standing(
    64,
    high,
    (p, x, y) => {
      for (const a of [-25, 20]) {
        p.rect(x + a, y - high + 4, 6, high, '#8a5c38')
        p.rect(x + a, y - high + 4, 2, high, '#b8804c')
      }
      p.rect(x - 30, y - high, 61, 6, '#9a6a40')
      p.rect(x - 30, y - high, 61, 1, '#d0a068')
      if (!lamp) return
      p.rect(x, y - high + 6, 1, 5, INK)
      p.rect(x - 3, y - high + 11, 7, 2, '#5a4a4a')
      p.rect(x - 2, y - high + 13, 5, 6, '#ffe695')
      p.rect(x - 2, y - high + 19, 5, 1, '#5a4a4a')
    },
    { foot: 1 },
  )

/** Rails with sleepers, `w` units of them. */
export const rails = (w: number) =>
  standing(
    w,
    4,
    (p, _x, y) => {
      for (let x = 0; x < w; x++) {
        if (x % 11 < 5) p.rect(x, y, 1, 3, '#6a4630')
        p.rect(x, y - 2, 1, 2, '#8a93a0')
        p.set(x, y - 2, '#c0c8d2')
      }
    },
    { edge: false },
  )

/** A lamp of the miners, which still burns. */
export const pitLamp = () =>
  standing(16, 20, (p, x, y) => {
    p.rect(x - 4, y - 3, 9, 4, '#c8903c')
    p.rect(x - 3, y - 10, 7, 7, '#ffe695')
    p.rect(x - 1, y - 8, 3, 5, '#ffffff')
    p.rect(x - 4, y - 13, 9, 3, '#c8903c')
    p.rect(x - 2, y - 15, 5, 2, '#8a5a2a')
    p.line(x - 2, y - 17, x + 2, y - 17, '#5a4a4a')
  })

export type Hue = 'cyan' | 'pink' | 'gold' | 'green'
export const HUES: Record<Hue, [string, string, string]> = {
  cyan: ['#d8fff8', '#66e0e0', '#2a94b4'],
  pink: ['#ffe0fa', '#e684d8', '#9a48a8'],
  gold: ['#fff6cf', '#ffd070', '#c8803a'],
  green: ['#eaffc8', '#9ae07a', '#3f9a5c'],
}

/** Crystals that shine; `up` is -1 for those that hang. */
export const crystals = (
  hue: Hue,
  n: number,
  big: number,
  up: number,
  s = 0,
) => {
  const reach = 20 * big + 4,
    p = new Pixels(n * 4 * big + 20, reach),
    [light, main, dark] = HUES[hue],
    x = p.w / 2,
    foot = up > 0 ? reach - 1 : 0
  for (let k = 0; k < n; k++) {
    const long = (7 + hash(s + 516, k, 1) * 12) * big,
      lean = (k - (n - 1) / 2) * 0.35
    for (let j = 0; j < long; j++) {
      const w = j > long - 4 * big ? (long - j) / 2 : 2.2 * big
      for (let i = -w; i <= w; i++)
        p.set(
          x + (k - (n - 1) / 2) * 4 * big + lean * j + i,
          foot - up * j,
          i < -0.25 * w ? light : i < 0.45 * w ? main : dark,
        )
    }
  }
  return { c: p.canvas(), x: round(x), y: foot }
}

/** What is left of a mammoth: it stands in the ground up to its knees. */
export const mammoth = () =>
  standing(190, 112, (p, cx, y) => {
    const bone = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      thick = 3,
    ) => {
      p.line(x0, y0, x1, y1, '#c8bc98', thick)
      p.line(x0, y0, x1, y1, '#f4ecd0', thick - 1)
    }
    const x = cx - 8
    for (const a of [-52, -38, 18, 32]) {
      bone(x + a, y - 74, x + a + (a % 4 ? 3 : -2), y - 24, 5)
      bone(x + a + (a % 4 ? 3 : -2), y - 24, x + a, y + 2, 4)
    }
    for (let i = 0; i < 22; i++) {
      const a = -58 + i * 4.4,
        b = -72 - sin((i / 21) * PI * 0.95) * 16
      p.disc(x + a, y + b, 3, (u, v) => (u + v < 0 ? '#f4ecd0' : '#c8bc98'))
      p.rect(x + a, y + b - 6, 2, 5, '#e4dab8')
    }
    // The ribs bend down and forwards
    for (let i = 0; i < 9; i++) {
      const a = -34 + i * 7.5
      for (let t = 0; t < 1; t += 0.03)
        p.rect(
          x + a + sin(t * PI) * 7,
          y - 82 + t * (40 - abs(i - 4) * 3),
          2,
          2,
          t < 0.4 ? '#f4ecd0' : '#dcd0ac',
        )
    }
    p.disc(x + 54, y - 76, 17, (a, b) =>
      hypot(a - 3, b + 3) < 4.5 ? HOLE : a + b < -6 ? '#fbf5de' : '#e8dfc0',
    )
    p.rect(x + 50, y - 62, 15, 10, '#dcd0ac')
    for (let i = 0; i < 4; i++) p.rect(x + 52 + i * 4, y - 53, 2, 4, '#f4ecd0')
    // Two tusks in a large bow
    for (const near of [0, 1])
      for (let t = 0; t < 1; t += 0.012) {
        const a = 0.6 * PI - t * 1.25 * PI
        p.disc(
          x + 70 - near * 5 + cos(a) * 24,
          y - 48 + sin(a) * 24 + near * 3,
          3.2 * (1 - t * 0.75),
          near ? '#fff8e0' : '#d8cca8',
        )
      }
    for (let i = 0; i < 26; i++)
      p.set(x - 70 + hash(i, 7) * 150, y - hash(i, 8) * 3, '#b8ac88')
  })

/** An ammonite as large as a cart wheel, in its slab of stone. */
export const ammonite = () =>
  standing(112, 96, (p, x, y) => {
    for (let b = 0; b < 92; b++) {
      const w = 48 - ((b - 44) / 44) ** 4 * 14 + (noise(b, 1, 9, 5) - 0.5) * 7
      for (let a = -w; a < w; a++) {
        const h = hash(x + a, b, 3)
        p.set(
          x + a,
          y + 2 - b,
          a < -w + 2 || b > 89
            ? '#c8bca4'
            : h < 0.08
              ? '#7a6e62'
              : h > 0.9
                ? '#a89c88'
                : '#90847a',
        )
      }
    }
    const cy = y - 46
    for (let t = 0; t < 5.6 * PI; t += 0.02) {
      const r = 3 + 35 * (t / (5.6 * PI)) ** 1.25,
        thick = 2.5 + r * 0.26,
        rib = floor(t * 3.4) % 2
      for (let d = -thick / 2; d < thick / 2; d += 0.7)
        p.set(
          x + cos(t) * (r + d),
          cy + sin(t) * (r + d),
          abs(d) > thick / 2 - 1
            ? '#5f4a34'
            : rib
              ? '#e8c88a'
              : d < 0
                ? '#c8a060'
                : '#a8804a',
        )
    }
  })

/** A mound out of which something comes: air or warm water. */
export const mound = (warm: boolean) =>
  standing(
    warm ? 64 : 30,
    warm ? 24 : 9,
    (p, x, y) => {
      const w = warm ? 29 : 13,
        h = warm ? 22 : 7
      for (let j = 0; j < h; j++) {
        const half = w * (1 - (j / h) ** 1.4) + 3
        for (let i = -half; i <= half; i++)
          p.set(
            x + i,
            y - j,
            j > h - 4 && abs(i) < 4
              ? warm
                ? '#ffe7a0'
                : '#e8f8fa'
              : i + j < -w * 0.4
                ? '#d8b88c'
                : i > w * 0.3
                  ? '#6a5048'
                  : '#a88468',
          )
      }
    },
    { edge: warm },
  )

/** A giant clam with a pearl, or without it. */
export const clam = (full: boolean) =>
  standing(60, 46, (p, x, y) => {
    const shell = (up: number) => {
      for (let i = -24; i <= 24; i++) {
        const h =
          Math.sqrt(1 - (i / 25) ** 2) * (up ? 22 : 15) + (i % 6 ? 0 : 2)
        for (let j = 0; j < h; j++)
          p.set(
            x + i - up * j * 0.3,
            up ? y - 15 - j : y - j,
            i % 6 === 0 ? '#8a7aa8' : j > h - 3 ? '#e8dcf4' : '#b4a4cc',
          )
      }
    }
    shell(1)
    for (let i = -20; i <= 20; i++)
      p.rect(x + i, y - 17, 1, 4 + Math.round(2 * sin(i)), '#f0a4b4')
    shell(0)
    if (full)
      p.disc(x, y - 20, 6, (a, b) =>
        a + b < -4 ? '#ffffff' : a + b > 4 ? '#c8d4e4' : '#f0f4fa',
      )
  })

export const bottle = () =>
  standing(26, 14, (p, x, y) => {
    for (let i = 0; i < 20; i++) {
      const r = i < 13 ? 4 : 2
      for (let j = -r; j <= r; j++)
        p.set(
          x - 9 + i,
          y - 4 + j - i * 0.2,
          i > 2 && i < 11 && abs(j) < 2
            ? '#fff3dc'
            : j < -1
              ? '#a8e0b8'
              : '#5fae8a',
        )
    }
    p.rect(x + 10, y - 10, 3, 4, '#c08a54')
  })

/** A dwarf out of a garden, who fishes. */
export const gnome = () =>
  standing(44, 34, (p, x, y) => {
    for (let j = 0; j < 12; j++)
      p.rect(
        x - 1 - j * 0.55,
        y - 32 + j,
        2 + j * 1.1,
        1,
        j < 5 ? '#e0563f' : '#c0402f',
      )
    p.rect(x - 5, y - 20, 11, 5, '#f2b88c')
    p.rect(x, y - 18, 3, 2, '#d99a70')
    p.set(x - 3, y - 19, INK)
    p.set(x + 4, y - 19, INK)
    for (let j = 0; j < 8; j++)
      p.rect(x - 5 + j * 0.6, y - 16 + j, 11 - j * 1.2, 1, '#f4f4ee')
    p.rect(x - 7, y - 13, 2, 9, '#3f7fc0')
    p.rect(x + 6, y - 13, 2, 9, '#3f7fc0')
    for (let j = 0; j < 6; j++) p.rect(x - 5, y - 9 + j, 11, 1, '#3f7fc0')
    p.rect(x - 5, y - 5, 11, 1, '#5a3420')
    p.rect(x - 6, y - 3, 5, 4, '#5a3420')
    p.rect(x + 2, y - 3, 5, 4, '#5a3420')
    p.line(x + 7, y - 6, x + 18, y - 22, '#8a5a34')
    p.line(x + 18, y - 22, x + 18, y - 8, '#e8f4f4')
  })

export const key = () =>
  standing(26, 16, (p, x, y) => {
    p.disc(x - 7, y - 5, 5, (a, b) =>
      hypot(a, b) < 2.4 ? undefined : a + b < 0 ? '#e0a060' : '#a8683c',
    )
    p.rect(x - 3, y - 6, 13, 3, '#c07a48')
    p.rect(x - 3, y - 6, 13, 1, '#e0a060')
    p.rect(x + 5, y - 3, 2, 4, '#a8683c')
    p.rect(x + 8, y - 3, 2, 3, '#a8683c')
  })

/** A bathtub with a duck in it. */
export const bathtub = () =>
  standing(72, 42, (p, x, y) => {
    for (const a of [-20, 17]) p.rect(x + a, y - 4, 4, 5, '#c8903c')
    for (let j = 0; j < 20; j++) {
      const w = 28 - (j / 20) ** 3 * 9
      for (let i = -w; i < w; i++)
        p.set(
          x + i,
          y - 23 + j,
          j < 3
            ? '#ffffff'
            : i < -w + 5
              ? '#ffffff'
              : i > w - 7
                ? '#b8c4d0'
                : '#e4ecf0',
        )
    }
    p.rect(x - 27, y - 36, 3, 14, '#c8ccd4')
    p.rect(x - 27, y - 38, 9, 3, '#e4e7ec')
    p.disc(x + 4, y - 27, 7, '#ffd24a', 4)
    p.disc(x + 9, y - 32, 4, '#ffe07a')
    p.rect(x + 13, y - 32, 4, 2, '#f08a24')
    p.set(x + 10, y - 33, INK)
  })

/** A bell in which people went down before there were submarines. */
export const bell = () =>
  standing(52, 60, (p, x, y) => {
    for (let j = 0; j < 46; j++) {
      const w = 9 + 11 * Math.sqrt(j / 46) + (j > 42 ? 2 : 0)
      for (let i = -w; i < w; i++)
        p.set(
          x + i,
          y - 46 + j,
          j % 15 < 2
            ? '#8a5a2a'
            : i < -w * 0.5
              ? '#e0b060'
              : i > w * 0.4
                ? '#8a5a34'
                : '#b8803a',
        )
    }
    p.disc(x, y - 22, 6, (a, b) =>
      hypot(a, b) > 4.4 ? '#f6d98a' : a + b < -3 ? '#c8ecf5' : '#5f92a4',
    )
    for (let j = 0; j < 12; j += 3) p.disc(x, y - 49 - j, 2, '#747a88')
    overgrow(p, 0.3, 61)
  })

export const egg = () =>
  standing(34, 36, (p, x, y) => {
    p.disc(
      x,
      y - 15,
      12,
      (a, b) =>
        noise(a, b, 5, 9) > 0.62
          ? '#7a9a7a'
          : a + b < -9
            ? '#f4f0dc'
            : a > 6
              ? '#a8a890'
              : '#d0ccb4',
      16,
    )
    p.line(x - 2, y - 28, x + 3, y - 23, INK)
    p.line(x + 3, y - 23, x, y - 18, INK)
    p.line(x, y - 18, x + 4, y - 14, INK)
  })

export const crown = () =>
  standing(38, 30, (p, x, y) => {
    for (let j = 0; j < 7; j++)
      p.rect(x - 12, y - 7 + j, 25, 1, j < 2 ? '#fff0a8' : '#f0b83a')
    for (const a of [-10, 0, 10]) {
      for (let j = 0; j < 12; j++)
        p.rect(
          x + a - (12 - j) * 0.28,
          y - 8 - j,
          1 + (12 - j) * 0.56,
          1,
          '#ffd24a',
        )
      p.disc(x + a, y - 21, 2, a ? '#5fc8f0' : '#f05a5a')
    }
    for (const a of [-8, 0, 8]) p.rect(x + a, y - 5, 2, 2, '#d2432f')
  })

/** Iron bars before the vault. */
export const bars = (high: number) =>
  standing(30, high, (p, x, y) => {
    for (let a = -10; a <= 10; a += 7) {
      p.rect(x + a, y - high, 3, high + 3, '#6a6e7a')
      p.rect(x + a, y - high, 1, high + 3, '#a8aeb8')
    }
    for (const b of [0.25, 0.75])
      p.rect(x - 13, y - round(high * b), 29, 4, '#54586a')
    p.rect(x - 5, y - round(high / 2) - 6, 12, 13, '#c8903c')
    p.rect(x, y - round(high / 2) - 2, 2, 6, INK)
  })

/** What grows on the ground below the water. */
export type PlantKind = 'weed' | 'olive' | 'red' | 'glow' | 'cap'
const LEAF: Record<Exclude<PlantKind, 'cap'>, [string, string, string]> = {
  weed: ['#3f8a4a', '#63b45a', '#a0da70'],
  olive: ['#7a7a30', '#a89c3c', '#d8cc60'],
  red: ['#8a3c50', '#b85a68', '#e88c8c'],
  glow: ['#1f7a78', '#3fc8b0', '#c8fff0'],
}
export function plant(kind: PlantKind, high: number, s: number): Drawn {
  if (kind === 'cap')
    // A mushroom that shines
    return standing(
      26,
      high + 6,
      (p, x, y) => {
        p.rect(x - 1, y - high, 3, high + 2, '#e8dcf0')
        p.disc(
          x,
          y - high,
          9,
          (a, b) =>
            b > 1
              ? undefined
              : hash(a >> 1, b >> 1, s) < 0.2
                ? '#ffffff'
                : a < -3
                  ? '#f4b8f0'
                  : '#c86ad0',
          6,
        )
      },
      { edge: false },
    )
  const [stem, leaf, tip] = LEAF[kind],
    q = hash(s, high, 8) * 6
  return standing(
    34,
    high + 2,
    (p, x, y) => {
      for (let j = -2; j < high; j++) {
        const a = x + sin(j / 9 + q) * (1 + j / 16)
        p.rect(a, y - j, 2, 1, stem)
        if (j < 4 || j % 5 > 2) continue
        const side = j % 10 < 5 ? 1 : -1
        for (let k = 1; k < 6 - (j % 5); k++)
          p.set(
            a + (side > 0 ? 1 : 0) + side * k,
            y - j - k * 0.6,
            k > 2 ? tip : leaf,
          )
      }
    },
    { edge: false },
  )
}

export const stone = (r: number) =>
  standing(
    r * 2 + 4,
    Math.ceil(r * 0.75) + 2,
    (p, x, y) =>
      p.disc(
        x,
        y,
        r,
        (a, b) =>
          a + b < -r * 0.5
            ? '#c0b4a4'
            : a + b > r * 0.5
              ? '#5c5258'
              : '#8c8280',
        r * 0.75,
      ),
    { edge: false },
  )

/** A dripstone; `up` is 1 for one that stands and -1 for one that hangs. */
export function dripstone(long: number, wide: number, up: 1 | -1, s: number) {
  const p = new Pixels(wide * 2 + 6, long + 2),
    x = wide + 3,
    foot = up > 0 ? long + 1 : 0
  for (let j = 0; j < long; j++) {
    const w = wide * (1 - j / long) ** 0.8 * (0.9 + 0.16 * sin(j / 3 + s)) + 0.6
    for (let i = -w; i <= w; i++)
      p.set(
        x + i,
        foot - up * j,
        i < -w * 0.4 ? '#d8c8ac' : i < w * 0.35 ? '#a8967e' : '#6e6058',
      )
  }
  return { c: p.canvas(), x, y: foot }
}

/** Signs that the miners left on the rock: they glow, but only without the lamp. */
export function sign(s: number): Drawn {
  const p = new Pixels(30, 30),
    ink = '#a8ffd8',
    soft = '#3fb890'
  p.disc(15, 15, 13, (a, b) => {
    const d = hypot(a, b)
    return d > 11.6 ? soft : d > 10.4 ? ink : undefined
  })
  if (s % 2) {
    // An eye
    p.disc(
      15,
      15,
      8,
      (a, b) =>
        hypot(a, b) < 3
          ? ink
          : (a / 8) ** 2 + (b / 4) ** 2 > 0.66
            ? ink
            : undefined,
      4,
    )
  } else {
    // Hammer and pick, crossed
    p.line(9, 21, 20, 10, ink, 2)
    p.line(21, 21, 10, 10, ink, 2)
    p.line(7, 12, 13, 7, ink, 2)
    p.line(17, 7, 23, 12, ink, 2)
  }
  return { c: p.canvas(), x: 15, y: 15 }
}

/** Somebody who fishes from a rowing boat and has no idea what goes on below. */
export const angler = () => {
  const p = new Pixels(96, 130),
    x = 34,
    y = 46,
    man = Pixels.of(
      person(
        {
          ...P.du,
          hat: '#e8c868',
          headgear: 'straw',
          shirt: '#3f8f68',
          scarf: undefined,
        },
        2,
        0,
      ),
    )
  for (let j = 0; j < 38; j++)
    for (let i = 0; i < man.w; i++) {
      const k = (j * man.w + i) * 4
      if (man.data[k + 3] > 100)
        p.set(x - 14 + i, y - 42 + j, [
          man.data[k],
          man.data[k + 1],
          man.data[k + 2],
        ])
    }
  for (let i = -28; i <= 28; i++) {
    const end = (abs(i) / 28) ** 3
    for (let j = round(-9 - end * 4); j < 7 - end * 8; j++)
      p.set(
        x + i,
        y + j,
        j < -8
          ? '#6fb890'
          : (j + 20) % 5 === 0
            ? '#6a4228'
            : j > 1
              ? '#7a8a70'
              : '#b87a44',
      )
  }
  p.line(x + 7, y - 18, x + 42, y - 36, '#6a4228')
  p.line(x + 42, y - 36, x + 44, y + 76, '#e8f4f4')
  p.rect(x + 43, y - 2, 3, 4, '#e0563f')
  return { c: p.canvas(), x, y }
}

export const duck = (drake: boolean) => {
  const p = new Pixels(36, 28),
    x = 16,
    y = 16
  p.disc(x, y - 3, 9, drake ? '#c4bcb0' : '#a8784a', 5)
  p.disc(x - 3, y - 4, 5, drake ? '#8a7c74' : '#7a5230', 3)
  p.rect(x + 6, y - 11, 4, 8, drake ? '#2f7a4a' : '#8a5c38')
  p.rect(x + 6, y - 13, 6, 5, drake ? '#3f9a5c' : '#9a6a40')
  p.rect(x + 12, y - 11, 4, 2, '#f6b824')
  p.set(x + 10, y - 12, INK)
  p.line(x, y + 2, x - 3, y + 7, '#f08a3c')
  p.rect(x - 6, y + 7, 4, 2, '#f08a3c')
  return { c: p.canvas(), x, y }
}

export const lily = (s: number) => {
  const long = 34 + hash(s, 1) * 40,
    p = new Pixels(28, 100),
    x = 13,
    y = 12
  for (let j = 0; j < long; j++)
    p.set(x + sin(j / 9 + s) * 2.5, y + j, '#4f8a4a')
  p.rect(x - 9, y - 1, 19, 2, '#4f9a44')
  p.rect(x - 8, y - 2, 17, 1, '#8fd064')
  if (s % 2) {
    p.rect(x - 3, y - 6, 6, 4, '#f6a8c0')
    p.rect(x - 1, y - 8, 3, 3, '#ffffff')
    p.set(x, y - 5, '#ffd24a')
  }
  return { c: p.canvas(), x, y }
}

export const reed = (high: number, s: number, winter = false) =>
  standing(
    40,
    high + 12,
    (p, x, y) => {
      const lean = (hash(s, 4) - 0.5) * 5
      p.line(
        x,
        y,
        x - lean * 1.6 - 3,
        y - high * 0.7,
        winter ? '#8a7048' : '#4f8a30',
      )
      p.line(x, y, x + lean, y - high, winter ? '#a88a58' : '#6d9a3c')
      p.rect(round(x + lean) - 1, y - high - 6, 3, 8, '#7a4a2a')
      p.set(x + lean, y - high - 7, '#d8b070')
    },
    { edge: false },
  )
