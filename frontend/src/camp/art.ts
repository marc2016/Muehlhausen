import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  type Look,
  mix,
  mk,
  outline,
  put,
  R,
} from '../map/art'
import { mallow, poly } from './food'
import type { Roasted } from './dishes'

// Pixel art of a camp, from the drafts that the owner chose.

type Draw = (g: Ctx) => void

/** A picture and the point in it that stands on the ground. */
export interface Part {
  c: Canvas
  x: number
  y: number
}

const YELLOW = '#ffd24a'
const STEEL = '#c3c9d2'
const GREY = '#8a92a0'
const INK = '#3b3f52'
const WOOD = '#8a5230'
const LIGHT = '#c98f58'
const RED = '#d9483a'
const WHITE = '#fff8ea'
const BLUE = '#5a9be0'
const NIGHT = '#2b1a40'

/** Draws around the point (x, y) of a picture of w by h; `edged` parts get the dark edge. */
function part(
  w: number,
  h: number,
  x: number,
  y: number,
  draw: (g: Ctx, edged: (draw: Draw) => void) => void,
): Part {
  const [c, g] = mk(w, h),
    edged = (what: Draw) => {
      const [d, q] = mk(w, h)
      q.translate(x, y)
      what(q)
      g.save()
      g.setTransform(2, 0, 0, 2, 0, 0)
      put(g, outline(d), -1, -1)
      g.restore()
    }
  g.translate(x, y)
  draw(g, edged)
  return { c, x, y }
}

const kept = new Map<string, Part>()
const once = (key: string, make: () => Part) => {
  let found = kept.get(key)
  if (!found) kept.set(key, (found = make()))
  return found
}

const shade = (g: Ctx, x: number, y: number, rx: number, ry: number) =>
  disc(g, x, y, rx, ry, 'rgba(30,20,50,.25)')

/** Woven cloth, darker by `dark`. */
const cloth =
  (c: string, dark: number) =>
  (x: number, y: number): string => {
    const n = hash(x * 2, y * 2, 4)
    return n > 0.93
      ? mix(c, '#ffffff', 0.12)
      : mix(c, NIGHT, dark + (n < 0.08 ? 0.07 : 0))
  }

const rope = (g: Ctx, x0: number, y0: number, x1: number, y1: number) => {
  line(g, x0, y0, x1, y1, 0.5, '#f3ead0')
  R(g, x1 - 0.5, y1 - 1, 1.5, 3, INK)
}

/** Seen from the front like a gable, with the roof behind it. */
function ridge(c: string, lit: boolean): Part {
  return part(72, 56, 35, 50, (g, edged) => {
    const w = 23,
      h = 30,
      up = 17,
      pale = mix(c, '#fff3dc', 0.55)
    shade(g, 2, -5, 31, 8)
    rope(g, -22, -9, -32, -2)
    rope(g, 22, -9, 32, -2)
    edged((g) => {
      for (const [side, dark] of [
        [-1, 0.02],
        [1, 0.24],
      ]) {
        poly(
          g,
          [
            [side * w, 0],
            [0, -h],
            [0, -h - up],
            [side * (w - 3), -up],
          ],
          cloth(c, dark),
        )
        for (const t of [0.33, 0.66])
          line(
            g,
            side * (w - 3 * t),
            -up * t,
            0,
            -h - up * t,
            0.5,
            mix(c, NIGHT, dark + 0.2),
          )
      }
      R(g, -0.5, -h - up, 1.5, up, mix(c, '#ffffff', 0.4))
      poly(
        g,
        [
          [-w, 0],
          [0, -h],
          [w, 0],
        ],
        cloth(pale, 0),
      )
      poly(
        g,
        [
          [-11, 0],
          [0, -23],
          [11, 0],
        ],
        lit ? '#ffd77a' : '#4a2b38',
      )
      for (const [side, flap] of [
        [-1, mix(c, '#fff3dc', 0.2)],
        [1, mix(c, NIGHT, 0.15)],
      ] as const)
        poly(
          g,
          [
            [side * 12, 0],
            [0, -24],
            [side * 8, 0],
          ],
          flap,
        )
      if (!lit) {
        R(g, -7, -3, 14, 3, BLUE)
        R(g, -7, -3, 14, 1, '#8fc0f0')
      }
      line(g, -w, -0.5, 0, -h, 1, mix(c, NIGHT, 0.1))
      line(g, 0, -h, w - 0.5, -0.5, 1, mix(c, NIGHT, 0.3))
    })
    if (lit) sleeper(g)
  })
}

function dome(c: string, lit: boolean): Part {
  // Yellow would not stand out on every colour.
  return part(92, 50, 45, 44, (g, edged) => {
    const w = 33,
      h = 40,
      half = (y: number) => w * Math.sqrt(Math.max(0, 1 - (-y / h) ** 2.2))
    shade(g, 3, -4, w + 5, 9)
    rope(g, -25, -24, -42, -3)
    rope(g, 25, -24, 42, -3)
    edged((g) => {
      for (let y = -h; y < 0; y += 0.5) {
        const a = half(y),
          low = y > -3
        for (let x = Math.round(-a * 2) / 2; x < a; x += 0.5) {
          const u = x / (a || 1),
            dark = u < -0.62 ? 0.12 : u < 0.62 ? 0.04 : 0.3,
            seam = Math.abs(Math.abs(u) - 0.62) < 0.55 / (a || 1)
          let tone = low
            ? mix(c, NIGHT, 0.4 + dark)
            : seam
              ? YELLOW
              : cloth(c, dark)(x, y)
          if (lit && !low && !seam)
            tone = mix(tone, '#ffc860', 0.55 * (1 - Math.abs(u) * 0.6))
          R(g, x, y, 0.5, 0.5, tone)
        }
      }
      for (let y = -h; y < -h + 9; y += 0.5) {
        const a = Math.min(half(y), 24)
        R(g, -a, y, 2 * a, 0.5, y > -h + 8 ? mix(YELLOW, WOOD, 0.3) : YELLOW)
      }
      for (const [r, tone] of [
        [14, WHITE],
        [13, lit ? '#ffe39a' : '#2f2436'],
      ] as const)
        for (let y = -r * 1.45; y < 0; y += 0.5) {
          const a = r * Math.sqrt(1 - (y / (r * 1.45)) ** 2)
          R(g, -a, y - 1, 2 * a, 0.5, tone)
        }
      if (!lit) {
        R(g, -9, -5, 18, 4, RED)
        R(g, -9, -5, 18, 1, '#ef7a62')
        R(g, -8, -7, 6, 2.5, WHITE)
      }
      poly(
        g,
        [
          [13, -1],
          [6, -17],
          [9, -1],
        ],
        mix(c, '#ffffff', 0.25),
      )
    })
    if (lit) sleeper(g)
  })
}

function tipi(c: string, lit: boolean): Part {
  return part(86, 96, 41, 88, (g, edged) => {
    const w = 33,
      h = 66,
      hide = '#f0dfba'
    shade(g, 4, -4, w + 6, 9)
    edged((g) => {
      for (const [a, b] of [
        [-9, -80],
        [-4, -83],
        [3, -84],
        [8, -79],
      ])
        line(g, -a * 0.3, -h + 4, a, b, 1.5, b % 2 ? WOOD : LIGHT)
      for (let y = -h; y < 4; y += 0.5) {
        const t = (y + h) / h,
          a = 3 + (w - 3) * Math.min(1, t)
        for (let x = Math.round(-a * 2) / 2; x < a; x += 0.5) {
          const u = x / a
          if (y > 4 * Math.sqrt(Math.max(0, 1 - u * u))) continue
          const seam = [-0.55, 0.1, 0.62].some(
              (s) => Math.abs(u - s) < 0.5 / a,
            ),
            z = y + 3 * u * u,
            tooth = (((Math.round(u * 18) / 2) % 2) + 2) % 2
          let tone = seam
            ? mix(hide, '#5a3420', 0.35)
            : cloth(hide, u > 0.62 ? 0.24 : u > 0.1 ? 0.1 : 0.02)(x, y)
          if (z > -13 && z < -4)
            tone =
              z < -12 || z > -5
                ? c
                : Math.abs(tooth - 1) * 8 > z + 13
                  ? mix(c, NIGHT, 0.3)
                  : YELLOW
          if (z > -44 && z < -40) tone = c
          if (t < 0.13) tone = mix(c, NIGHT, u > 0 ? 0.2 : 0)
          if (u > 0.62) tone = mix(tone, NIGHT, 0.12)
          if (lit)
            tone = mix(tone, '#ffc860', 0.4 * t * (1 - Math.abs(u) * 0.6))
          R(g, x, y, 0.5, 0.5, tone)
        }
      }
      poly(
        g,
        [
          [-11, 4],
          [-1, -32],
          [9, 4],
        ],
        lit ? '#ffd77a' : '#3a2430',
      )
      poly(
        g,
        [
          [-11, 4],
          [-1, -32],
          [-7, 3.5],
        ],
        '#fff3d6',
      )
      poly(
        g,
        [
          [9, 4],
          [-1, -32],
          [5.5, 3.5],
        ],
        '#d8c294',
      )
      if (!lit) {
        R(g, -6, -1, 11, 4, '#7a4aa0')
        R(g, -6, -1, 11, 1, '#a87ac8')
      }
    })
    if (lit) sleeper(g)
  })
}

/** The shadow of whoever is inside. */
function sleeper(g: Ctx) {
  g.globalAlpha = 0.5
  disc(g, -0.5, -10, 3.5, 3.5, '#6a3a22')
  R(g, -5, -6.5, 10, 5.5, '#6a3a22')
  g.globalAlpha = 1
}

const TENT = [ridge, dome, tipi]

/** `lit` is a tent with somebody inside. */
export const tentPart = (tent: number, colour: string, lit = false) =>
  once(`tent${tent}${colour}${lit}`, () => TENT[tent](colour, lit))

function flames(g: Ctx, seed: number) {
  for (const [c, w, h] of [
    ['#e2502a', 7, 17],
    ['#ff8a2a', 5.5, 13.5],
    ['#ffc23c', 4, 9.5],
    ['#fff2b0', 2, 5],
  ] as const)
    for (let y = 0; y < h; y += 0.5) {
      const t = y / h,
        a = w * Math.sqrt(1 - t) * (0.72 + 0.5 * Math.sin(t * 3)),
        sway = Math.sin(t * 7 + seed * 1.57) * 1.6 * t
      R(g, sway - a, -2 - y, 2 * a, 0.5, c)
    }
  for (let i = 0; i < 7; i++)
    R(
      g,
      (hash(i, seed) - 0.5) * 20,
      -15 - hash(seed, i) * 20,
      1,
      1,
      i % 2 ? '#ffb03a' : '#ffe88a',
    )
}

/** How many pictures the flames have. */
export const FLAMES = 4

/** The fireplace, with one of the pictures of the flames or without fire. */
export const firePart = (flame: number | null) =>
  once(`fire${flame}`, () =>
    part(40, 48, 20, 40, (g, edged) => {
      disc(g, 0, -2, 15, 6, '#4a3a34')
      disc(g, 0, -2, 11, 4, '#2c2226')
      const stone = (angle: number, tone: string, light: string) => {
        const x = Math.cos(angle) * 14,
          y = -1.5 + Math.sin(angle) * 5
        disc(g, x, y, 2.5, 2, tone)
        R(g, x - 1.5, y - 1.5, 2, 1, light)
      }
      edged((q) => {
        void q
        for (let i = 0; i < 7; i++)
          stone(
            Math.PI + (i / 6) * Math.PI,
            i % 2 ? '#9a9aa4' : '#83838f',
            '#c3c3cc',
          )
      })
      edged((g) => {
        line(g, -8, 0, 6, -5, 2.5, WOOD)
        line(g, 8, 0, -6, -5, 2.5, '#6a3a1d')
        R(g, -8, 0, 2.5, 2.5, LIGHT)
        R(g, 8, 0, 2.5, 2.5, LIGHT)
      })
      if (flame !== null) flames(g, flame)
      for (let i = 0; i < 6; i++)
        stone(0.25 + (i / 5) * 2.65, i % 2 ? '#8f8f9a' : '#a5a5b0', '#d0d0d8')
    }),
  )

export const logPart = () =>
  once('log', () =>
    part(46, 14, 22, 9, (g, edged) => {
      shade(g, 0, 0, 21, 3)
      edged((g) => {
        R(g, -18, -7, 36, 7, WOOD)
        R(g, -18, -7, 36, 2, '#a86a40')
        for (let i = 3; i < 32; i += 5)
          R(g, -18 + i, -3.5 + (i % 2), 3, 0.5, '#5f3520')
        disc(g, 18, -4, 2, 3, LIGHT)
        disc(g, 18, -4, 0.5, 1, '#a86a40')
      })
    }),
  )

/** The table with the stove, if there is one, on which a pot stands while someone cooks. */
export const tablePart = (cooking: boolean, bare = false) =>
  once(`table${cooking}${bare}`, () =>
    part(48, 48, 22, 42, (g, edged) => {
      shade(g, 0, -1, 23, 4)
      edged((g) => {
        R(g, -20, -13, 40, 3, LIGHT)
        R(g, -20, -13, 40, 1, '#e2b27c')
        R(g, -17, -10, 2, 10, WOOD)
        R(g, 15, -10, 2, 10, WOOD)
        if (!bare) {
          // The cartridge, the burner and its grate.
          R(g, -6, -19, 8, 6, BLUE)
          R(g, -6, -19, 8, 1, '#9cc6f4')
          R(g, -6, -16.5, 8, 1.5, WHITE)
          R(g, 1, -19, 1, 6, '#2f62a8')
          R(g, -3.5, -21, 3, 2, GREY)
          R(g, -0.5, -21, 4, 1, RED)
          R(g, -8, -24, 12, 1, INK)
          line(g, -8, -24, -4, -21, 0.5, INK)
          line(g, 3.5, -24, 0, -21, 0.5, INK)
        }
        if (cooking) {
          for (let i = -6; i < 3; i += 2) {
            R(g, i, -23, 1, 2, '#6fb8ff')
            R(g, i, -22, 1, 1, '#e8f6ff')
          }
          R(g, -9, -32, 14, 8, STEEL)
          R(g, -9, -32, 14, 1, '#eef1f5')
          R(g, 3, -31, 2, 7, GREY)
          R(g, -8, -32, 12, 1.5, '#c8402a')
          R(g, 5, -30, 6, 1.5, INK)
        } else {
          R(g, 9, -21, 8, 8, STEEL)
          R(g, 9, -21, 8, 1, '#eef1f5')
        }
        R(g, 9, -17, 6, 4, RED)
        R(g, -17, -18, 4, 5, YELLOW)
      })
    }),
  )

export const steamPart = (frame: number) =>
  once(`steam${frame}`, () =>
    part(16, 20, 8, 18, (g) => {
      for (const [x, start] of [
        [-3, 0],
        [1, 2],
        [4, 4],
      ])
        for (let i = 0; i < 14; i++) {
          g.globalAlpha = 0.75 * (1 - i / 14)
          R(
            g,
            x + Math.sin((i + frame * 2) * 0.7 + start) * 1.5,
            -i,
            1,
            1,
            '#ffffff',
          )
        }
      g.globalAlpha = 1
    }),
  )

/** The kettle on its tripod over the fire; `turn` is how the spoon stands. */
export const kettlePart = (turn: number) =>
  once(`kettle${turn}`, () =>
    part(44, 58, 22, 50, (_, edged) => {
      edged((g) => {
        for (const x of [-16, 16]) line(g, x, 1, 0, -44, 1.5, '#4a4d55')
        line(g, 0, -44, 0, -30, 0.5, STEEL)
        line(g, -9, -20, 0, -31, 0.5, STEEL)
        line(g, 9, -20, 0, -31, 0.5, STEEL)
        disc(g, 0, -13, 10, 7, '#2f323c')
        disc(g, -3, -14, 5, 5, '#4a4d58')
        disc(g, 0, -19, 10, 3, '#565a66')
        disc(g, 0, -19, 8.5, 2, '#d9a050')
        for (let i = 0; i < 9; i++)
          disc(
            g,
            (hash(i, turn) - 0.5) * 13,
            -19 + (hash(turn, i) - 0.5) * 2,
            1,
            0.5,
            i % 3 ? '#fff3d0' : '#7cc050',
          )
        line(g, turn % 2 ? 3 : -3, -19, turn % 2 ? 7 : 1, -34, 1, LIGHT)
      })
    }),
  )

/** A small cask with a tap, beside the tent. */
export const kegPart = () =>
  once('keg', () =>
    part(30, 26, 14, 21, (g, edged) => {
      shade(g, 1, -1, 12, 3)
      edged((g) => {
        R(g, -9, -2, 4, 2, WOOD)
        R(g, 5, -2, 4, 2, WOOD)
        for (let y = -16; y < -1; y += 0.5) {
          const half = 9 + Math.sin(((y + 16) / 15) * Math.PI) * 1.5,
            tone = y < -12 ? LIGHT : y < -5 ? '#a8683a' : WOOD
          R(g, -half, y, half * 2, 0.5, tone)
        }
        for (const x of [-7.5, 5.5]) R(g, x, -16, 2, 15, '#7a7e8a')
        disc(g, 0, -8, 3.5, 3.5, '#c98f58')
        R(g, -1, -8, 2.5, 2, YELLOW)
        R(g, 0, -10, 1, 2, RED)
        R(g, -0.5, -6, 1, 2, YELLOW)
      })
    }),
  )

const CRUST = {
  raw: WHITE,
  golden: '#eab464',
  burnt: '#3a2620',
} satisfies Record<Roasted, string>

/** An arm with a stick over the fire, `reach` units to the right, or to the left if negative. */
export const stickPart = (look: Look, reach: number, state: Roasted) =>
  once(`stick${look.shirt}${look.skin}${reach}${state}`, () =>
    part(84, 30, 42, 26, (_, edged) =>
      edged((g) => {
        const s = Math.sign(reach)
        line(g, s * 2, -13, s * 7, -12, 2.5, look.shirt)
        R(g, s * 7, -12, 3, 2.5, look.skin)
        line(g, s * 8, -11.5, reach, -20, 1, WOOD)
        mallow(g, reach - 2, -22, CRUST[state])
      }),
    ),
  )

export const guitarPart = (look: Look) =>
  once(`guitar${look.skin}`, () =>
    part(40, 30, 14, 24, (_, edged) =>
      edged((g) => {
        disc(g, -5, -10, 5, 4.5, '#d08a3e')
        disc(g, 1, -11, 3.5, 3.5, '#d08a3e')
        disc(g, -3, -10.5, 1.5, 1.5, '#4a2b20')
        line(g, 3, -12, 16, -19, 1.5, WOOD)
        R(g, 15, -21, 4, 3, '#4a2b20')
        R(g, -3, -12, 3, 2.5, look.skin)
        R(g, 8, -16, 3, 2.5, look.skin)
      }),
    ),
  )

export const notePart = () =>
  once('note', () =>
    part(8, 10, 4, 9, (_, edged) =>
      edged((g) => {
        R(g, -3, -3, 2.5, 2, YELLOW)
        R(g, -1, -8, 1, 6, YELLOW)
        R(g, -1, -8, 3.5, 1.5, YELLOW)
      }),
    ),
  )

/** The letter Z of somebody who sleeps, in three sizes. */
export const sleepPart = (size: number) =>
  once(`sleep${size}`, () => {
    const s = 4 + size * 1.5
    return part(10, 10, 5, 9, (_, edged) =>
      edged((g) => {
        R(g, -s / 2, -s, s, 1, WHITE)
        R(g, -s / 2, -1, s, 1, WHITE)
        line(g, s / 2 - 1, -s + 0.5, -s / 2, -1.5, 1, WHITE)
      }),
    )
  })
