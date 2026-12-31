import type { MotorhomeKind } from '../vehicles/motorhomes'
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
  pixels,
  R,
  win,
} from './art'
import { EDGE } from './furniture'
import { WALL } from './interior'
import type { Fitting, Motorhome } from './motorhome'

/** Draws the inside of a motorhome in the look of the houses. */

type Tones = readonly [dark: string, main: string, light: string]

const OAK: Tones = ['#a87c4c', '#cda06a', '#e2bd88'],
  PALE: Tones = ['#c9c2b2', '#ece6d8', '#fbf8ef'],
  STEEL: Tones = ['#77777d', '#97979c', '#c2c3c6'],
  LINE = '#2f2220',
  SHADOW = 'rgba(30,18,30,.22)'

/** The colours of the seats and of the curtains. */
const FABRIC: Record<MotorhomeKind, { seat: Tones; curtain: Tones }> = {
  alcove: {
    seat: ['#2f6a70', '#458a8e', '#66a9aa'],
    curtain: ['#b86a24', '#e8953a', '#ffc27a'],
  },
  sleek: {
    seat: ['#35557f', '#466c9c', '#5f87b8'],
    curtain: ['#b08a2c', '#e0b84a', '#f6dc8c'],
  },
  liner: {
    seat: ['#7a3038', '#a04650', '#c06a70'],
    curtain: ['#4a7044', '#6c9460', '#98bc88'],
  },
  camper: {
    seat: ['#a8542a', '#cf7440', '#eca06c'],
    curtain: ['#2f6a70', '#4f9a9c', '#8cc8c4'],
  },
}

/** Doors or drawers side by side, each with a handle. */
function doors(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  c: Tones,
) {
  for (let i = 0; i < n; i++) {
    const u = x + (i * w) / n
    R(g, u + 1, y + 1, w / n - 2, h - 2, c[0])
    R(g, u + 1.5, y + 1.5, w / n - 3, h - 3, c[1])
    R(g, u + 1.5, y + 1.5, w / n - 3, 0.5, c[2])
    R(g, u + w / n / 2 - 2, y + 3, 4, 0.5, '#8a8f98')
  }
}

const drawn = (w: number, h: number, draw: (g: Ctx) => void) => {
  const [c, g] = mk(w, h)
  draw(g)
  return outline(c, LINE)
}

/** The bed, with somebody in it if there is a look for them. */
export const bed = (kind: MotorhomeKind, who?: Look) =>
  drawn(50, 50, (g) => {
    const { seat } = FABRIC[kind]
    R(g, 0, 0, 50, 50, OAK[1])
    R(g, 0, 0, 50, 1, OAK[2])
    R(g, 0, 2, 4, 36, OAK[2])
    R(g, 4, 2, 45, 34, '#f4f2ea')
    for (const y of [4, 20]) {
      R(g, 5, y, 10, 14, '#fff')
      R(g, 5, y + 13, 10, 1, '#cfd0cf')
      R(g, 14, y, 1, 14, '#dcdcd6')
    }
    R(g, 18, 2, 32, 34, seat[1])
    R(g, 18, 2, 4, 34, seat[2])
    R(g, 22, 2, 0.5, 34, seat[0])
    for (let y = 6; y < 34; y += 6)
      for (let x = 26; x < 48; x += 7)
        R(g, x + ((y / 6) & 1) * 3, y, 1.5, 1.5, '#ffd98a')
    R(g, 0, 36, 50, 1, OAK[0])
    doors(g, 0, 37, 50, 13, 3, OAK)
    if (!who) return
    disc(g, 11, 26, 4, 4, who.cut === 'bald' ? who.skin : who.hair)
    disc(g, 12.5, 26.5, 3, 3, who.skin)
    // Closed eyes
    for (const y of [25, 27.5]) R(g, 13, y, 0.5, 1.5, LINE)
    for (let i = 0; i < 24; i++)
      R(g, 19 + i, 27 - Math.sin((i / 24) * 3) * 4, 1, 9, seat[i % 9 ? 2 : 1])
  })

const bath = () =>
  drawn(30, 56, (g) => {
    R(g, 0, 0, 30, 56, PALE[1])
    R(g, 0, 0, 30, 2, PALE[2])
    pixels(g, 2, 3, 26, 40, (x, y) =>
      x % 10 === 0 || y % 10 === 0 ? '#a9c4cc' : '#d8e8ec',
    )
    R(g, 2, 43, 26, 10, '#b9c6ca')
    R(g, 2, 43, 26, 1, '#94a4aa')
    // The shower
    R(g, 7, 7, 1, 20, '#8a8f98')
    R(g, 5, 7, 5, 2, '#8a8f98')
    // The toilet, a mirror and a towel
    R(g, 16, 26, 10, 9, '#e4e6e6')
    R(g, 16, 26, 10, 2, '#fff')
    disc(g, 20.5, 39, 5, 4, '#fff')
    disc(g, 20.5, 39, 3, 2.5, '#a9cddd')
    R(g, 17, 43, 8, 5, '#dfe2e2')
    R(g, 17, 9, 8, 9, '#8a8f98')
    R(g, 18, 10, 6, 7, '#b9d8e6')
    line(g, 19, 16, 22, 11, 0.5, '#fff')
    R(g, 25, 21, 2, 4, '#c97248')
    R(g, 0, 53, 30, 3, PALE[0])
    for (const x of [0, 28]) R(g, x, 0, 2, 56, OAK[1])
    R(g, 0, 0, 0.5, 56, OAK[2])
    // A glass door, half open
    R(g, 2, 5, 9, 49, 'rgba(200,236,245,.35)')
    R(g, 11, 5, 0.5, 49, '#8a8f98')
  })

const fridge = () =>
  drawn(15, 44, (g) => {
    R(g, 0, 0, 15, 44, STEEL[1])
    R(g, 0, 0, 15, 5, STEEL[2])
    R(g, 0, 5, 15, 0.5, STEEL[0])
    R(g, 0, 18, 15, 1, STEEL[0])
    R(g, 12, 10, 1, 6, '#4a4d55')
    R(g, 12, 22, 1, 9, '#4a4d55')
    // Notes and a postcard
    R(g, 3, 8, 3, 3, '#f2d98a')
    R(g, 6, 12, 4, 3, '#8fb9cf')
    R(g, 3, 24, 4, 5, '#fff')
    R(g, 3, 27, 4, 2, '#5da544')
    R(g, 0, 42, 15, 2, '#4a4d55')
  })

/** Sink and hob; `flame` is 0 while nobody cooks, else 1 or 2 in turn. */
export const kitchen = (flame: number) =>
  drawn(46, 27, (g) => {
    R(g, 0, 0, 46, 27, PALE[1])
    R(g, 0, 0, 46, 12, OAK[2])
    for (let i = 0; i < 10; i++) R(g, hash(i, 4) * 36, 1 + i, 8, 0.5, OAK[1])
    R(g, 0, 11, 46, 1, OAK[0])
    doors(g, 0, 12, 46, 13, 3, PALE)
    R(g, 0, 25, 46, 2, '#6a5a4a')
    R(g, 3, 2, 14, 7.5, '#5f666e')
    R(g, 4, 3, 12, 6, '#c3cbd0')
    R(g, 9.5, 0, 1, 4, '#eef2f4')
    R(g, 9.5, 0, 3, 1, '#eef2f4')
    // A jar, the hob and a pan
    R(g, 19, 3, 4, 5, '#fff')
    R(g, 19.5, 2, 3, 2, '#f0d88a')
    R(g, 25, 1, 18, 9, '#2f3138')
    for (const x of [29.5, 38.5]) disc(g, x, 5, 3, 2.5, '#6b6e78')
    if (flame)
      for (let i = 0; i < 6; i++)
        R(g, 34.5 + i * 1.5, 5.5 + ((i + flame) % 2), 1, 1.5, '#7cc4ff')
    disc(g, 38.5, 3, 4, 2, '#b04a46')
    R(g, 34.5, 0, 8, 4, '#c9554c')
    disc(g, 38.5, 1, 4, 1.5, '#d8d3c8')
    disc(g, 38.5, 1, 3, 1, flame ? '#e8953a' : '#4a4d55')
    R(g, 43, 1, 3, 1, '#2a2831')
  })

const dinette = ([dark, main, light]: Tones) =>
  drawn(48, 34, (g) => {
    for (const [x, right] of [
      [0, 0],
      [34, 1],
    ]) {
      const back = x + right * 9,
        flat = x + (1 - right) * 5
      R(g, x, 0, 14, 34, OAK[1])
      R(g, flat, 2, 9, 24, main)
      R(g, back, 0, 5, 27, light)
      R(g, right ? back : back + 4.5, 0, 0.5, 27, dark)
      R(g, flat + 1, 10, 5, 7, right ? '#ffd98a' : '#e8953a')
      R(g, x, 26, 14, 1, dark)
      R(g, x, 32, 14, 2, OAK[0])
    }
    R(g, 22, 17, 4, 15, '#8a8f98')
    R(g, 18, 31, 12, 2, '#6b6e78')
    R(g, 12, 5, 24, 15, OAK[2])
    R(g, 12, 20, 24, 2, OAK[0])
    R(g, 13, 6, 22, 0.5, '#f0d4a8')
    for (const x of [17.5, 30.5]) {
      disc(g, x, 13, 3, 2, '#fff')
      disc(g, x, 13, 2, 1, '#d5d6d2')
    }
    // Flowers
    R(g, 23, 8, 3, 4, '#8fb9cf')
    disc(g, 24, 7, 3, 2, '#5da544')
    R(g, 22, 6, 1.5, 1.5, '#e0563f')
    R(g, 25, 5, 1.5, 1.5, '#ffd24a')
  })

const seat = ([dark, main, light]: Tones) =>
  drawn(17, 24, (g) => {
    R(g, 3, 19, 11, 5, '#4a4d55')
    R(g, 4, 9, 13, 11, main)
    R(g, 4, 9, 13, 1, light)
    R(g, 4, 19, 13, 1.5, dark)
    R(g, 0, 0, 6, 18, light)
    R(g, 0, 0, 6, 5, '#ffd98a')
    R(g, 5.5, 0, 0.5, 18, dark)
    R(g, 6, 6, 9, 2.5, '#4a4d55')
  })

/** The dashboard with the steering wheel, which stands out to the left. */
const dash = () =>
  drawn(16, 62, (g) => {
    R(g, 4, 0, 12, 62, '#4a4854')
    R(g, 4, 0, 12, 50, '#5f5d6b')
    R(g, 4, 0, 1, 50, '#787686')
    R(g, 4, 50, 12, 1, '#26242c')
    R(g, 7, 24, 5, 9, '#26242c')
    R(g, 8, 25, 3, 7, '#8fd0e6')
    R(g, 9, 27, 1, 4, '#ffd24a')
    for (const y of [4, 40]) R(g, 6, y, 4, 5, '#33323c')
    for (let a = 0; a < 40; a++)
      R(
        g,
        2 + Math.cos(a / 6.4) * 2,
        12 + Math.sin(a / 6.4) * 6,
        1,
        1,
        '#26242c',
      )
  })

export function fitting({ kind }: Fitting, home: MotorhomeKind): Canvas {
  const fabric = FABRIC[home].seat
  switch (kind) {
    case 'bed':
      return bed(home)
    case 'bath':
      return bath()
    case 'fridge':
      return fridge()
    case 'kitchen':
      return kitchen(0)
    case 'dinette':
      return dinette(fabric)
    case 'seat':
      return seat(fabric)
    case 'dash':
      return dash()
  }
}

/** How far the nose with the windscreen reaches beyond the floor. */
export const NOSE = 24

/** The outer walls from above: white metal, and the windscreen on the right. */
function skin(g: Ctx, w: number, h: number, night: boolean) {
  R(g, 2, 0, w + 10, h + 12, '#8f949e')
  R(g, 0, 3, w + 14, h + 6, '#8f949e')
  R(g, 2, 1, w + 8, h + 9, '#f4f4ee')
  R(g, 1, 3, w + 10, h + 5, '#f4f4ee')
  const glass = night ? '#1d2a52' : '#9fd6ea'
  for (let i = 0; i < 14; i++)
    R(
      g,
      w + 11 + i * 0.7,
      12 + i * 1.5,
      1,
      h - 14 - i * 1.6,
      i < 2 ? '#8f949e' : i > 12 ? '#26242c' : glass,
    )
  if (!night)
    for (let i = 0; i < 9; i++) R(g, w + 13 + i * 0.5, 40 - i, 1, 20, '#d8f2fa')
}

function pane(
  g: Ctx,
  [x, y, w, h]: number[],
  [dark, main, light]: Tones,
  night: boolean,
) {
  win(g, x, y, false, null, false, w, h)
  if (night) R(g, x, y, w, h, 'rgba(11,19,56,.72)')
  for (const u of [x - 4, x + w]) {
    R(g, u, y - 3, 4, h + 5, main)
    R(g, u + 1, y - 3, 0.5, h + 5, light)
    R(g, u + 3, y - 3, 0.5, h + 5, dark)
  }
}

/**
 * What is over the driver: a second bed, a cupboard or a television, or in the small
 * van the cloth of the raised roof.
 */
function overDriver(g: Ctx, kind: MotorhomeKind) {
  const { seat, curtain } = FABRIC[kind]
  if (kind === 'sleek') {
    R(g, 196, -40, 34, 14, PALE[1])
    R(g, 196, -40, 34, 1.5, OAK[1])
    doors(g, 196, -38.5, 34, 12, 2, PALE)
    R(g, 196, -26.5, 34, 1, OAK[0])
  } else if (kind === 'camper') {
    R(g, 190, -44, 40, 22, curtain[1])
    for (let x = 192; x < 230; x += 5) R(g, x, -44, 1, 22, curtain[0])
    for (let x = 194; x < 230; x += 5) R(g, x, -44, 0.5, 22, curtain[2])
    R(g, 190, -23, 40, 1.5, OAK[0])
  } else if (kind === 'liner') {
    R(g, 200, -40, 26, 17, '#23252c')
    R(g, 201, -39, 24, 14, '#33465a')
    line(g, 204, -28, 212, -37, 1, '#4d667e')
    R(g, 212, -23, 2, 3, '#23252c')
  } else {
    R(g, 196, -44, 34, 20, OAK[1])
    R(g, 196, -42, 34, 10, '#f4f2ea')
    R(g, 202, -42, 28, 10, seat[1])
    R(g, 202, -42, 28, 1.5, seat[2])
    R(g, 197, -41, 5, 7, '#fff')
    R(g, 196, -32, 34, 1, OAK[2])
    R(g, 196, -25, 34, 1, OAK[0])
    R(g, 222, -45, 7, 21, curtain[1])
    for (const x of [224, 227]) R(g, x, -45, 0.5, 21, curtain[0])
  }
}

/** The ladder to the second bed, which leans over the bench. */
export function ladder(): Canvas {
  const [c, g] = mk(8, 36)
  for (const x of [0, 5.5]) R(g, x, 0, 1, 34, '#8a8f98')
  for (let y = 4; y < 32; y += 5) R(g, 0, y, 6, 1, '#c4c8d0')
  return c
}

function rug(g: Ctx) {
  R(g, 118, 44, 54, 15, '#8c3a3a')
  R(g, 119, 45, 52, 13, '#c9655c')
  R(g, 121, 47, 48, 9, '#e9dcc0')
  R(g, 122, 48, 46, 7, '#c9655c')
  for (let x = 125; x < 166; x += 6) R(g, x, 51, 2, 1, '#e9dcc0')
}

/**
 * The empty motorhome: outer walls, floor, windows and what hangs on the wall. As
 * with the houses the floor begins EDGE to the right and EDGE + WALL below the top.
 */
export function motorhomeShell(home: Motorhome, night: boolean): Canvas {
  const { w, h, door, kind, fittings } = home,
    stove = home.left('kitchen')!,
    table = home.left('dinette'),
    [c, g] = mk(w + EDGE * 2 + 18, WALL + h + EDGE * 2 + 12),
    { curtain } = FABRIC[kind]
  skin(g, w, WALL + h, night)
  g.translate(EDGE, EDGE + WALL)
  // A strip of light under the ceiling, and wood on the lower part of the wall
  pixels(g, 0, -WALL, w, WALL, (x, y) => {
    if (y < 3) return '#b9ab93'
    if (y < 5) return night ? '#ffe9a8' : '#fff8e2'
    if (y < 62) return '#efe6d2'
    if (y === 62 || x % 24 === 0) return OAK[0]
    return hash(x >> 3, y, 5) < 0.2 ? OAK[1] : OAK[2]
  })
  pixels(g, 0, 0, w, h, (x, y) => {
    const row = (y / 9) | 0,
      along = x + row * 37
    return y % 9 === 8 || along % 58 === 0
      ? '#8a6a48'
      : mix('#b08a5c', '#c9a573', hash((along / 58) | 0, row, 3))
  })
  R(g, 0, 0, w, 3, SHADOW)
  for (const at of [
    [18, -32, 18, 13],
    [stove + 3, -20, 18, 9],
    ...(table ? [[table + 8, -34, 24, 15]] : []),
  ])
    pane(g, at, curtain, night)
  // Cupboards over the kitchen, a picture and a lamp over the bed
  R(g, stove + 1, -40, 44, 14, PALE[1])
  R(g, stove + 1, -40, 44, 1.5, OAK[1])
  doors(g, stove + 1, -38.5, 44, 12, 3, PALE)
  R(g, stove + 1, -26.5, 44, 1, OAK[0])
  R(g, 3, -30, 11, 9, OAK[0])
  R(g, 4, -29, 9, 7, '#a9cddd')
  R(g, 4, -25, 9, 3, '#5da544')
  R(g, 7, -27, 2, 4, '#e8d9b8')
  R(g, 40, -34, 6, 6, night ? '#fff0bd' : '#f2d98a')
  R(g, 42.5, -28, 1, 3, '#8a8f98')
  g.save()
  // From the front, as the large ones have it
  g.translate(w - 230, 0)
  overDriver(g, kind)
  g.restore()
  if (table) rug(g)
  // The open door with its step, and a mat
  R(g, door - 12, h, 24, EDGE + 1, '#8a8f98')
  R(g, door - 10, h, 20, EDGE + 1, night ? '#4a5a8a' : '#e9dcb4')
  R(g, door - 9, h + EDGE + 1, 18, 4, '#6b6e78')
  R(g, door - 9, h + EDGE + 1, 18, 1, '#b4bac4')
  R(g, door - 9, h - 9, 18, 7, '#5f6b52')
  R(g, door - 8, h - 8, 16, 5, '#7c8a6b')
  for (const f of fittings) R(g, f.x + 1, f.y - 1, f.w - 1, 3, SHADOW)
  if (night) return c
  g.fillStyle = 'rgba(255,244,200,.14)'
  for (const [x, y] of [[22, 44], ...(table ? [[table + 16, 24]] : [])]) {
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + 18, y)
    g.lineTo(x + 32, h)
    g.lineTo(x + 10, h)
    g.fill()
  }
  return c
}

/** Lies over everything at night and darkens it, but for the light of the lamps. */
export function dusk(home: Motorhome): Canvas {
  const { w, h } = home,
    [c, g] = mk(w, WALL + h),
    table = home.left('dinette')
  R(g, 0, 0, w, WALL + h, '#a98f8c')
  for (const [x, y, size] of [
    [43, 18, 56],
    [home.left('kitchen')! + 22, 28, 60],
    ...(table ? [[table + 20, 28, 60]] : []),
  ]) {
    const light = g.createRadialGradient(x, y, 2, x, y, size)
    light.addColorStop(0, 'rgba(255,240,196,1)')
    light.addColorStop(1, 'rgba(255,220,150,0)')
    g.fillStyle = light
    g.fillRect(0, 0, w, WALL + h)
  }
  return c
}
