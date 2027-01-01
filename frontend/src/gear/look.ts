import {
  type Canvas,
  type Ctx,
  disc,
  half,
  hash,
  line,
  type Look,
  mk,
  outline,
  put,
  R,
  SCALE,
  SHORTER,
  shorter,
  shrunk,
} from '../map/art'
import { drawBall } from '../football/look'
import { bouquet, bouquetIcon } from '../flowers/bouquet'
import type { FlowerName } from '../map/plants'
import type { Side } from '../map/player'
import { sheltered } from '../map/umbrella'
import { pumpkin } from '../camp/food'
import { type GoodName, PIXELS } from '../play/goods'
import { FEED, isFood } from '../play/pantry'
import { plain } from '../play/things'
import { lantern, lanternIcon } from '../lanterns/look'
import { inHand, toyIcon } from '../toys/look'
import { firstOf } from '../toys/toys'
import { snowball } from '../snowballs/look'
import type { Device } from './gear'
import type { Held } from './held'

// How the devices look: in the bag and in the hand of a figure.

const YELLOW = '#ffd24a',
  STEEL = '#c3c9d2',
  GREY = '#8a92a0',
  INK = '#3b3f52',
  CASE = '#565c74',
  WOOD = '#8a5230',
  LIGHT = '#c98f58',
  RED = '#d9483a',
  WHITE = '#fff8ea',
  BLUE = '#5a9be0',
  SHINE = '#fff6c8'

type Draw = (g: Ctx) => void

/** The size of a figure with a device. */
const W = 96,
  H = 70
/** Where the feet are in such a picture, in units from its top. */
export const FEET = 60

function net(g: Ctx, x: number, y: number, big = 1) {
  disc(g, x, y, 4.5 * big, 4 * big, LIGHT)
  disc(g, x, y, 4.5 * big - 1, 4 * big - 1, '#e8f3ea')
  for (let i = -3 * big; i <= 3 * big; i += 1.5) {
    R(g, x + i + 0.5, y - 2.5 * big, 0.5, 5.5 * big, '#a9c4b2')
    R(g, x - 2.5 * big, y + i + 0.5, 6 * big, 0.5, '#a9c4b2')
  }
}

/** From the grip to the tip of the blade. */
function shovel(g: Ctx, x0: number, y0: number, x1: number, y1: number) {
  const long = Math.hypot(x1 - x0, y1 - y0),
    a = (x1 - x0) / long,
    b = (y1 - y0) / long
  line(g, x0, y0, x1 - a * 8, y1 - b * 8, 1.5, LIGHT)
  line(g, x0 - b * 2.5, y0 + a * 2.5, x0 + b * 2.5, y0 - a * 2.5, 1.5, WOOD)
  for (let i = 0; i <= 8; i += 0.5) {
    const w = i > 5 ? (6 * (9.5 - i)) / 9 : 3,
      x = x1 - a * (8 - i),
      y = y1 - b * (8 - i)
    line(g, x - b * w, y + a * w, x + b * w, y - a * w, 1, STEEL)
    R(g, x - b * w, y + a * w, 1, 1, '#eef1f5')
    R(g, x + b * w, y - a * w, 1, 1, GREY)
  }
}

/** The wide shovel for snow, from the grip to the edge of its blade; `full` of snow or not. */
function scoop(
  g: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  full = false,
) {
  const long = Math.hypot(x1 - x0, y1 - y0),
    a = (x1 - x0) / long,
    b = (y1 - y0) / long
  line(g, x0, y0, x1 - a * 8, y1 - b * 8, 1.5, LIGHT)
  line(g, x0 - b * 2.5, y0 + a * 2.5, x0 + b * 2.5, y0 - a * 2.5, 1.5, WOOD)
  for (let i = 0; i <= 8; i += 0.5) {
    const w = Math.min(7.5, 5 + i),
      x = x1 - a * (8 - i),
      y = y1 - b * (8 - i),
      tone = i > 6.5 ? '#a02e24' : i < 1.5 ? '#ef7a62' : RED
    line(g, x - b * w, y + a * w, x + b * w, y - a * w, 1, tone)
    if (i > 2 && i <= 6.5)
      for (const t of [-0.5, 0, 0.5])
        R(g, x - b * w * t, y + a * w * t, 0.5, 0.5, '#a02e24')
    R(g, x + b * w, y - a * w, 1, 1, '#a02e24')
    R(g, x - b * w, y + a * w, 1, 1, '#ef7a62')
  }
  if (!full) return
  for (let i = 0; i < 110; i++) {
    const t = hash(i, 3) * 2 - 1,
      q = hash(3, i) * 6 - 1
    R(
      g,
      x1 - a * q - b * t * 6.5,
      y1 - b * q + a * t * 6.5 - 1.5 - (1 - t * t) * 3 * hash(i, 5),
      1.5,
      1.5,
      i % 4 ? '#f8fbff' : '#c9d8ea',
    )
  }
}

/** A bucket of grit; (x, y) is the middle of its bottom. */
function bucket(g: Ctx, x: number, y: number) {
  for (let v = 0; v < 8; v += 0.5)
    R(
      g,
      x - 4.5 + v * 0.12,
      y - 8 + v,
      9 - v * 0.24,
      0.5,
      v < 1 ? BRIGHT : ORANGE,
    )
  R(g, x + 2.5, y - 7, 1.5, 7, BURNT)
  disc(g, x, y - 8, 4.5, 1.5, '#8a5a3a')
  for (let i = 0; i < 9; i++)
    R(g, x - 3 + hash(i, 1) * 6, y - 9 + hash(1, i) * 1.5, 1, 0.5, '#e2bb88')
  line(g, x - 4.5, y - 8, x - 3, y - 13, 0.5, INK)
  line(g, x + 4.5, y - 8, x + 3, y - 13, 0.5, INK)
  R(g, x - 3, y - 13.5, 6.5, 1, INK)
}

/** Grit in the air, from the hand to the ground. */
function flung(g: Ctx, x: number, y: number, u: number, v: number) {
  for (let i = 0; i < 40; i++) {
    const t = hash(i, 8),
      off = (hash(8, i) - 0.5) * 8 * (0.3 + t)
    R(
      g,
      x + u * t + (u ? 0 : off),
      y + v * t + (u ? t * t * 15 + off : 0),
      1,
      1,
      ['#6a4a34', LIGHT, '#f4efe2'][i % 3],
    )
  }
}

/** A small spreader on wheels, pushed to the right; the wheel stands at (x, y). */
function cart(g: Ctx, x: number, y: number) {
  line(g, x - 6, y - 7, x - 18, y - 17, 1.5, INK)
  line(g, x - 19, y - 17.5, x - 16, y - 17.5, 1.5, INK)
  for (let v = 0; v < 10; v += 0.5)
    R(
      g,
      x - 9 + v * 0.55,
      y - 15 + v,
      19 - v * 1.1,
      0.5,
      v < 1 ? '#8fd080' : '#4a9a4a',
    )
  R(g, x + 5, y - 14, 2, 5, '#2f6e34')
  disc(g, x, y - 15, 9, 2, '#8a5a3a')
  for (let i = 0; i < 16; i++)
    R(
      g,
      x - 7 + hash(i, 1) * 14,
      y - 16.5 + hash(1, i) * 2.5,
      1,
      0.5,
      '#e2bb88',
    )
  disc(g, x, y - 3, 4, 4, INK)
  disc(g, x, y - 3, 2, 2, GREY)
  R(g, x - 0.5, y - 3.5, 1, 1, '#eef1f5')
  R(g, x - 8, y - 4, 1.5, 5, INK)
}

/** The same from the front or from behind. */
function cartAhead(g: Ctx, y: number) {
  for (const x of [-7, 5.5]) R(g, x, y - 7, 1.5, 7, INK)
  for (let v = 0; v < 10; v += 0.5)
    R(
      g,
      -8 + v * 0.3,
      y - 15 + v,
      16 - v * 0.6,
      0.5,
      v < 1 ? '#8fd080' : '#4a9a4a',
    )
  disc(g, 0, y - 15, 7.5, 1.5, '#8a5a3a')
}

/** A broom, from the end of its handle to the bristles. */
function broom(g: Ctx, x0: number, y0: number, x1: number, y1: number) {
  line(g, x0, y0, x1, y1 - 4, 1.5, LIGHT)
  R(g, x1 - 5, y1 - 5, 11, 2, WOOD)
  for (let i = 0; i < 11; i++)
    R(
      g,
      x1 - 5 + i,
      y1 - 3,
      1,
      3 + (i % 2) * 0.5,
      i % 3 ? '#d8b04a' : '#a8802e',
    )
}

/** From the end of the handle to the head; `way` is where the blade points. */
function axe(g: Ctx, x0: number, y0: number, x1: number, y1: number, way = 1) {
  const long = Math.hypot(x1 - x0, y1 - y0),
    a = (x1 - x0) / long,
    b = (y1 - y0) / long
  line(g, x0, y0, x1, y1, 1.5, LIGHT)
  line(g, x0, y0, x0 + a * 4, y0 + b * 4, 1.5, WOOD)
  for (let i = -2; i <= 6; i += 0.5) {
    const h = i < 1 ? 2 : 2 + (i - 1) * 0.55,
      x = x1 - a * 2 - b * way * i,
      y = y1 - b * 2 + a * way * i
    line(
      g,
      x - a * h,
      y - b * h,
      x + a * h,
      y + b * h,
      1,
      i > 4.5 ? '#eef1f5' : i < 1 ? '#a02e24' : RED,
    )
  }
}

const ORANGE = '#f07a24',
  BRIGHT = '#ffb066',
  BURNT = '#b04f12'

/** The chainsaw from the side; (x, y) is the grip at the back, and the blade is turned. */
function saw(g: Ctx, x: number, y: number, turn = 0) {
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  R(g, -4, -1, 5, 1.5, INK)
  R(g, -4, -1, 1.5, 5, INK)
  R(g, -4, 3, 5, 1.5, INK)
  R(g, 1, -2, 10, 7, ORANGE)
  R(g, 1, -2, 10, 1.5, BRIGHT)
  R(g, 1, 3.5, 10, 1.5, BURNT)
  for (const v of [0.5, 1.5, 2.5]) R(g, 2.5, v, 4, 0.5, INK)
  disc(g, 8.5, 1.5, 1.5, 1.5, WHITE)
  R(g, 3, -5, 1.5, 3, INK)
  R(g, 3, -5.5, 7, 1.5, INK)
  R(g, 9, -5, 1.5, 3, INK)
  R(g, 11.5, -4.5, 1.5, 5, INK)
  R(g, 11, 0, 17, 4, STEEL)
  R(g, 28, 0.5, 1, 3, STEEL)
  R(g, 12, 1.5, 14, 0.5, '#eef1f5')
  for (let i = 12; i < 28; i += 2) {
    R(g, i, -0.5, 1, 1, INK)
    R(g, i + 1, 3.5, 1, 1, INK)
  }
  g.restore()
}

/** The chainsaw from the front or from behind: it points down or up. */
function sawAhead(g: Ctx, x: number, y: number, way: 1 | -1) {
  const blade = way > 0 ? y + 4 : y - 15
  R(g, x - 1, blade, 3, 13, STEEL)
  R(g, x, blade + 1, 0.5, 10, '#eef1f5')
  for (let i = 0; i < 13; i += 2) {
    R(g, x - 1.5, blade + i, 1, 1, INK)
    R(g, x + 1.5, blade + i + 1, 1, 1, INK)
  }
  R(g, x - 3.5, y - 3, 8, 8, ORANGE)
  R(g, x - 3.5, y - 3, 8, 1.5, BRIGHT)
  R(g, x - 3.5, y + 3.5, 8, 1.5, BURNT)
  R(g, x - 5, y - 5.5, 11, 1.5, INK)
  R(g, x - 5, y - 5, 1.5, 5, INK)
  R(g, x + 4.5, y - 5, 1.5, 5, INK)
}

/** A helmet with ear muffs and a visor; (0, 0) is between the feet. */
function helmet(g: Ctx, side: 0 | 2 | 3) {
  const aside = side === 2
  for (let v = 0; v < 6; v += 0.5) {
    const w = 8.5 * Math.sqrt(1 - ((6 - v) / 6.5) ** 2)
    R(g, -w, v - 35, w * 2, 0.5, v < 1.5 ? BRIGHT : ORANGE)
  }
  R(g, -8.5, -29, aside ? 18.5 : 17, 1.5, BURNT)
  if (side !== 3) {
    // One can see the face through the mesh.
    const from = aside ? 3 : -5.5,
      wide = aside ? 5 : 11
    g.globalAlpha = 0.55
    for (let i = 0; i < 8; i++) R(g, from, i - 27.5, wide, 0.5, INK)
    g.globalAlpha = 1
    if (aside) R(g, 7.5, -27.5, 1, 8, INK)
    else R(g, -5.5, -20, 11, 1, INK)
  }
  for (const x of aside ? [-3] : [-8, 7.5]) {
    R(g, x - 0.5, -28, 1, 3, INK)
    disc(g, x, -23.5, 2, 3, INK)
    disc(g, x, -23.5, 1, 2, ORANGE)
  }
}

/** A rocket on its stick; (x, y) is the tip. */
function rocket(g: Ctx, x: number, y: number) {
  R(g, x - 0.5, y + 4, 1, 17, LIGHT)
  for (let v = 0; v < 4; v += 0.5) R(g, x - v * 0.6, y + v, v * 1.2, 0.5, RED)
  R(g, x - 2, y + 4, 4, 7, BLUE)
  R(g, x - 2, y + 5.5, 4, 1, YELLOW)
  R(g, x - 2, y + 8, 4, 1, YELLOW)
  R(g, x - 2, y + 4, 1, 7, '#8fc1f2')
}

/** Standing on its tail, seen from below; `w` is half its width. */
function board(g: Ctx, x: number, y: number, long: number, w: number) {
  for (let v = 0; v < long; v += 0.5) {
    const end = Math.max(0, w - Math.min(v, long - v)),
      half = w - (end * end) / (2 * w)
    R(g, x - half, y + v, half * 2, 0.5, RED)
    R(g, x - half, y + v, 1, 0.5, '#ef7a62')
  }
  for (const v of [long * 0.22, long * 0.72]) {
    R(g, x - w, y + v, w * 2, 1, GREY)
    R(g, x - w - 0.5, y + v - 1, 1.5, 3, WHITE)
    R(g, x + w - 1, y + v - 1, 1.5, 3, WHITE)
  }
}

/** A boot on wheels, 9 wide and 11 high, its toe on the right. */
function skate(g: Ctx, x: number, y: number) {
  R(g, x, y, 5, 7, RED)
  R(g, x + 5, y + 4, 4, 3, RED)
  R(g, x, y, 5, 1.5, WHITE)
  R(g, x, y + 3, 5, 1, WHITE)
  R(g, x, y + 7, 9, 1, INK)
  for (const i of [0, 3.25, 6.5]) R(g, x + i, y + 8, 2.5, 2.5, YELLOW)
}

function kite(g: Ctx, x: number, y: number, r: number) {
  for (let v = -r; v < r * 1.4; v += 0.5) {
    const w = v < 0 ? r * (1 + v / r) : r * (1 - v / (r * 1.4))
    R(g, x - w, y + v, w, 0.5, v < 0 ? RED : YELLOW)
    R(g, x, y + v, w, 0.5, v < 0 ? YELLOW : RED)
  }
}

/** A white boot on a blade. */
function iceSkate(g: Ctx, x: number, y: number) {
  R(g, x, y, 5, 7, WHITE)
  R(g, x + 5, y + 4, 4, 3, WHITE)
  R(g, x, y, 5, 1.5, BLUE)
  for (const i of [2.5, 4.5]) R(g, x + 3, y + i, 2, 0.5, BLUE)
  R(g, x, y + 7, 9, 0.5, INK)
  for (const i of [1.5, 6.5]) R(g, x + i, y + 7.5, 1, 1.5, STEEL)
  R(g, x - 0.5, y + 9, 10.5, 1, STEEL)
  R(g, x + 9.5, y + 8, 1, 1, STEEL)
}

/** A sled from the side, 15 long and 8 high, its front on the right. */
function sled(g: Ctx, x: number, y: number) {
  R(g, x, y + 7, 12, 1, STEEL)
  R(g, x, y + 6, 12, 1, WOOD)
  line(g, x + 12, y + 6.5, x + 14, y + 3, 1.5, WOOD)
  for (const i of [2, 9]) R(g, x + i, y + 2, 1.5, 4, WOOD)
  R(g, x, y + 1, 12, 1.5, LIGHT)
  R(g, x, y, 12, 1, RED)
  R(g, x + 13, y + 1.5, 2, 1.5, RED)
}

/** The same upright from above, 9 wide and 16 high. */
function sledUpright(g: Ctx, x: number, y: number) {
  for (const i of [0, 7.5]) {
    R(g, x + i, y + 1, 1.5, 15, WOOD)
    R(g, x + i, y, 1.5, 1.5, STEEL)
  }
  R(g, x, y + 1.5, 9, 1.5, RED)
  for (const i of [1, 3.5, 6]) R(g, x + i, y + 5, 2, 10, LIGHT)
  for (const i of [6, 13]) R(g, x + 1, y + i, 7, 0.5, WOOD)
}

const ICONS: Record<
  Exclude<Device, 'bouquet' | 'duck' | 'boat' | 'lantern'>,
  Draw
> = {
  torch: (g) => {
    R(g, 1, 6, 9, 4, RED)
    R(g, 1, 6, 9, 1, '#ef7a62')
    R(g, 1, 9, 9, 1, '#a02e24')
    R(g, 5, 5.5, 2, 1, WHITE)
    R(g, 10, 4, 3, 8, STEEL)
    R(g, 10, 10, 3, 2, GREY)
    R(g, 13, 4, 1.5, 8, YELLOW)
  },
  binoculars: (g) => {
    for (const x of [1, 9]) {
      R(g, x + 1, 2, 4, 3, INK)
      R(g, x, 5, 6, 7, CASE)
      R(g, x, 5, 1.5, 7, '#7a819c')
      R(g, x, 12, 6, 2, BLUE)
      R(g, x + 1, 12, 2, 1, WHITE)
    }
    R(g, 7, 6, 2, 4, YELLOW)
  },
  camera: (g) => {
    R(g, 1, 4, 14, 9, INK)
    R(g, 1, 4, 14, 3, STEEL)
    R(g, 5, 2, 6, 2, STEEL)
    R(g, 2, 2.5, 2, 1.5, RED)
    disc(g, 7.5, 8.5, 3, 3, GREY)
    disc(g, 7.5, 8.5, 2, 2, BLUE)
    R(g, 7, 7, 1, 1, WHITE)
    R(g, 12, 5, 2, 1, YELLOW)
  },
  detector: (g) => {
    line(g, 4, 1, 9, 10, 1.5, STEEL)
    R(g, 2, 0, 3, 3, INK)
    R(g, 5.5, 3.5, 4, 3, YELLOW)
    R(g, 6.5, 4, 2, 1, '#5fae45')
    disc(g, 9.5, 12, 5, 2, INK)
    disc(g, 9.5, 12, 2.5, 1, YELLOW)
  },
  rod: (g) => {
    line(g, 1, 14, 11, 1, 1, LIGHT)
    line(g, 1, 14, 4, 10, 1.5, WOOD)
    disc(g, 5, 11, 1, 1, GREY)
    line(g, 11.5, 1, 13.5, 9, 0.5, WHITE)
    R(g, 12.5, 9, 2.5, 1.5, RED)
    R(g, 12.5, 10.5, 2.5, 1.5, WHITE)
  },
  net: (g) => {
    line(g, 1, 14, 7, 8, 1.5, WOOD)
    net(g, 10, 5)
  },
  kite: (g) => kite(g, 8, 6, 6),
  shovel: (g) => shovel(g, 2, 2, 13.5, 13.5),
  scoop: (g) => scoop(g, 1.5, 1.5, 11.5, 11.5),
  grit: (g) => bucket(g, 7.5, 14.5),
  axe: (g) => axe(g, 2, 14, 11, 3),
  rocket: (g) => {
    line(g, 7, 8, 1.5, 14, 1, LIGHT)
    line(g, 4.5, 10.5, 9.5, 5.5, 4, BLUE)
    line(g, 6, 9, 6.5, 8.5, 4, YELLOW)
    line(g, 9.5, 5.5, 12, 3, 3, RED)
    R(g, 13, 1.5, 1.5, 1.5, RED)
  },
  skateboard: (g) => board(g, 7.5, 0, 15, 3.5),
  skates: (g) => {
    skate(g, 0.5, 0)
    skate(g, 5, 4)
  },
  sled: (g) => {
    sled(g, 0.5, 5)
    line(g, 14, 7, 9, 2, 0.5, WHITE)
    line(g, 9, 2, 5, 3, 0.5, WHITE)
  },
  iceskates: (g) => {
    iceSkate(g, 0.5, 0)
    iceSkate(g, 5, 4.5)
  },
  saw: (g) => {
    R(g, 0, 7, 3, 1, INK)
    R(g, 0, 7, 1, 4, INK)
    R(g, 0, 10, 3, 1, INK)
    R(g, 2, 6, 6, 6, ORANGE)
    R(g, 2, 6, 6, 1, BRIGHT)
    R(g, 2, 11, 6, 1, BURNT)
    R(g, 3, 8, 3, 0.5, INK)
    R(g, 3, 9.5, 3, 0.5, INK)
    R(g, 3, 3.5, 5, 1, INK)
    R(g, 3, 4, 1, 2, INK)
    R(g, 7, 4, 1, 2, INK)
    R(g, 8, 7.5, 7, 3, STEEL)
    R(g, 9, 8.5, 5, 0.5, '#eef1f5')
    for (let i = 8; i < 15; i += 2) {
      R(g, i, 7, 1, 1, INK)
      R(g, i + 0.5, 10, 1, 1, INK)
    }
  },
  sparkler: (g) => {
    line(g, 2, 14, 8, 6, 0.5, GREY)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        r = i % 2 ? 5 : 3.5
      line(
        g,
        9 + Math.cos(a) * 2,
        5.5 + Math.sin(a) * 2,
        9 + Math.cos(a) * r,
        5.5 + Math.sin(a) * r,
        0.5,
        i % 2 ? '#ffb03a' : YELLOW,
      )
    }
    R(g, 8, 4.5, 2, 2, '#ffffff')
  },
  umbrella: (g) => {
    for (let x = 0; x < 14; x += 0.5) {
      const u = (x + 0.25 - 7) / 7,
        top = 8 - 6 * Math.sqrt(1 - u * u)
      R(g, 1 + x, top, 0.5, 8.5 - top, Math.floor(x / 2.8) % 2 ? WHITE : RED)
    }
    R(g, 7.5, 1, 1, 1.5, LIGHT)
    R(g, 7.5, 8, 1, 5, LIGHT)
    line(g, 7.5, 13, 10, 13, 1, WOOD)
    R(g, 10, 12, 1, 1, WOOD)
  },
  football: (g) => {
    disc(g, 7.5, 7.75, 6, 6, '#cfd3dc')
    disc(g, 6.5, 6.75, 5, 5, '#fdfaf0')
    for (const [x, y, w, h] of [
      [6, 5.5, 4, 4],
      [7, 1.5, 3, 1.5],
      [1.5, 5, 1.5, 3],
      [12.5, 5.5, 1.5, 3],
      [3.5, 11.5, 3, 1.5],
      [10, 11, 3, 1.5],
    ])
      R(g, x, y, w, h, INK)
    line(g, 7.5, 3, 7.5, 5.5, 0.5, INK)
    line(g, 3, 6.5, 6, 7, 0.5, INK)
    line(g, 10, 7, 12.5, 6.5, 0.5, INK)
    line(g, 6.5, 9.5, 5, 11.5, 0.5, INK)
    line(g, 9.5, 9.5, 11, 11, 0.5, INK)
  },
  snowball: (g) => {
    snowball(g, 7, 6.5, 5.5)
    for (const [x, y] of [
      [9, 4],
      [5, 9],
      [10, 8],
    ])
      R(g, x, y, 1, 1, '#c4d4e8')
    // It lies in a red mitten.
    R(g, 2, 11, 11, 4, RED)
    R(g, 11.5, 8, 2.5, 5, RED)
    R(g, 2, 14, 11, 1, '#a02e24')
  },
  whistle: (g) => {
    R(g, 7, 5, 8, 3, STEEL)
    R(g, 7, 5, 8, 1, WHITE)
    disc(g, 6, 8.5, 4, 4, STEEL)
    disc(g, 5, 7.5, 2, 1.5, WHITE)
    R(g, 7, 6, 2.5, 2.5, INK)
    disc(g, 6, 9.5, 1, 1, WOOD)
    line(g, 2, 10, 1, 14, 1, RED)
  },
}

const icons = new Map<Device, Canvas>()

/** The picture of a device in the bag. */
export function icon(
  device: Device,
  flowers: readonly FlowerName[] = [],
): Canvas {
  if (device === 'bouquet') return bouquetIcon(flowers)
  if (device === 'duck' || device === 'boat') return toyIcon(firstOf(device))
  if (device === 'lantern') return lanternIcon()
  let c = icons.get(device)
  if (!c) {
    const [d, g] = mk(16, 16)
    ICONS[device](g)
    icons.set(device, (c = outline(d)))
  }
  return c
}

/** The end of the rod, the hand that holds the line, and the sparks, from the feet in the drawing. */
export const TIPS = {
  rod: { 0: [15, -4], 1: [-32, -40], 2: [32, -40], 3: [15, -42] },
  kite: { 0: [9, -19], 1: [-10, -19], 2: [10, -19], 3: [9, -19] },
  /** Where the fuse of a rocket hangs. */
  fuse: { 0: [10.5, -25], 1: [-10.5, -25], 2: [10.5, -25], 3: [10.5, -25] },
  sparkler: { 0: [15, -34], 1: [-15, -31], 2: [15, -31], 3: [15, -34] },
  /** The lower rim of a sky lantern. */
  lantern: { 0: [12, -25], 1: [-14, -23], 2: [14, -23], 3: [12, -25] },
  /** The middle of the front of the torch, where its light begins. */
  torch: { 0: [7.75, -6], 1: [-17, -13.25], 2: [17, -13.25], 3: [7.75, -21] },
  /** Where a torch shines from that is on while something else is in hand. */
  chest: { 0: [0, -14], 1: [-4, -14], 2: [4, -14], 3: [0, -14] },
  /** The middle of the blade of the running saw. */
  saw: { 0: [6, 1], 1: [-29, -11], 2: [29, -11], 3: [9, -27] },
} as const

/** Such a place for somebody on foot, seen from a side. Children hold things lower. */
export function tipOf(
  name: keyof typeof TIPS,
  side: Side,
  child = false,
): readonly [x: number, y: number] {
  const [x, y] = TIPS[name][side]
  return [x * SCALE, y * SCALE + (child ? SHORTER : 0)]
}

/** What only the neighbours have who clear the snow. */
type Tool = 'cart' | 'broom'

/** Draws a device; (0, 0) is between the feet, and a figure from the side looks right. */
function hold(
  g: Ctx,
  device: Held | Tool,
  side: 0 | 2 | 3,
  on: boolean,
  { shirt, skin }: Look,
  flowers: readonly FlowerName[],
  toy?: number,
) {
  const arm = (x0: number, y0: number, x1: number, y1: number) => {
      line(g, x0, y0, x1, y1, 2.5, shirt)
      R(g, x1, y1, 3, 2.5, skin)
    },
    aside = side === 2,
    [rx, ry] = TIPS.rod[side],
    [sx, sy] = TIPS.sparkler[side],
    [tx, ty] = TIPS.torch[side]
  // From the front and from behind, the arm goes up at the side of the body.
  const up = () => (aside ? arm(1, -16, 7, -19) : arm(5, -17, 8, -21))
  if (device !== 'cart' && device !== 'broom' && isFood(device))
    return eaten(side, on && device !== FEED, arm)
  switch (device) {
    case 'pumpkins': {
      if (aside) arm(1, -16, 7, -15)
      else arm(5, -17, 8, -15)
      const [x, y] = aside ? [11, -9] : [10.5, -9]
      line(g, x, y - 5, aside ? 8.5 : 9.5, -13, 0.5, INK)
      pumpkin(g, x, y, on, 0.7, side !== 3)
      break
    }
    case 'torch': {
      const lens = on ? SHINE : GREY
      if (aside) {
        arm(1, -16, 6, -14)
        R(g, tx - 8, ty - 1.25, 5, 2.5, RED)
        R(g, tx - 3, ty - 2.25, 2, 4.5, STEEL)
        R(g, tx - 1, ty - 2.25, 1, 4.5, lens)
      } else {
        // The handle is behind the lens: below it from behind, above it from the front.
        const x = tx - 2.25
        R(g, x + 1, side ? ty + 3 : ty - 7, 2.5, 5, RED)
        R(g, x, side ? ty + 1 : ty - 3, 4.5, 2, STEEL)
        R(g, x, side ? ty : ty - 1, 4.5, 1, lens)
      }
      break
    }
    case 'binoculars':
      if (aside && on) {
        arm(1, -17, 5, -22)
        R(g, 5, -25, 6, 2, INK)
        R(g, 5, -23, 6, 2, CASE)
        R(g, 11, -25.5, 1.5, 5, BLUE)
      } else {
        // In front of the eyes, or on the chest.
        const y = on ? -26 : -15,
          x = aside ? 1 : -4.5
        for (const i of aside ? [0] : [0, 5]) {
          R(g, x + i, y, 4, 4, CASE)
          R(g, x + i, y + 3, 4, 1.5, BLUE)
        }
        if (!aside) R(g, -1, y + 1, 2, 2, YELLOW)
      }
      break
    case 'camera':
      if (aside) {
        arm(1, -17, 5, -20)
        R(g, 6, -24.5, 6, 5, INK)
        R(g, 6, -24.5, 6, 1.5, STEEL)
        R(g, 12, -23.5, 2.5, 3, GREY)
        R(g, 7, -26, 2, 1.5, YELLOW)
      } else {
        R(g, -5, -17, 10, 6, INK)
        R(g, -5, -17, 10, 1.5, STEEL)
        R(g, -4, -18, 2, 1, RED)
        disc(g, -0.5, -13.5, 2, 2, GREY)
        disc(g, -0.5, -13.5, 1, 1, BLUE)
      }
      break
    case 'detector': {
      const [x, y] = aside ? [28, -1] : side ? [10, -24] : [10, 0]
      if (aside) arm(1, -16, 6, -13)
      line(g, aside ? 5 : 7, aside ? -15 : -13, x - 1, y - 2, 1, STEEL)
      if (aside) R(g, 11, -14, 5, 3, YELLOW)
      else R(g, 5.5, side ? -17 : -13, 4, 3, YELLOW)
      disc(g, x, y - 1, 6, 2, INK)
      disc(g, x, y - 1, 3, 0.5, on ? SHINE : YELLOW)
      break
    }
    case 'rod':
      up()
      line(g, aside ? 5 : 8, -12, rx, ry, 1, LIGHT)
      line(g, aside ? 5 : 8, -12, aside ? 13 : 9, side ? -20 : -9, 1.5, WOOD)
      disc(g, aside ? 11 : 9, side ? -16 : -11, 1.5, 1.5, GREY)
      break
    case 'net':
      up()
      if (on) {
        const [x, y] = aside ? [28, -10] : side ? [12, -38] : [14, -4]
        line(g, aside ? 7 : 8, -17, x, y, 1.5, WOOD)
        net(g, x + (aside ? 5 : 1), y + (side === 3 ? -5 : 1), 1.5)
      } else {
        line(g, aside ? 4 : 8, -14, 18, -33, 1.5, WOOD)
        net(g, 21, -38, 1.5)
      }
      break
    case 'shovel':
      if (aside) {
        arm(1, -16, 6, -16)
        if (on) shovel(g, 4, -22, 21, 2)
        else shovel(g, 7, -27, 10, -2)
      } else {
        arm(5, -17, 8, -16)
        if (on) shovel(g, 7, -22, side ? 11 : 14, side ? -30 : 5)
        else shovel(g, 9, -27, 11, -1)
      }
      break
    case 'scoop':
      if (aside) {
        arm(0, -15, 5, -16)
        if (on) {
          scoop(g, 3, -19, 25, 0.5, true)
          arm(1, -13, 10, -12)
        } else scoop(g, 5, -31, 10, -1)
      } else {
        arm(5, -17, 8, -16)
        if (on) scoop(g, 7, -20, side ? 5 : 6, side ? -38 : 7, true)
        else scoop(g, 9, -31, 11, -1)
      }
      break
    case 'grit':
      if (aside) {
        bucket(g, -8, -1)
        arm(-3, -14, -8, -14)
        if (on) {
          arm(2, -15, 9, -17)
          flung(g, 13, -14, 20, 0)
        }
      } else {
        bucket(g, -11, -1)
        arm(-6, -16, -12, -14)
        if (on) {
          arm(5, -17, 8, -15)
          flung(g, 9, -13, 0, side ? -18 : 15)
        }
      }
      break
    case 'cart':
      if (aside) {
        arm(1, -15, 6, -16)
        cart(g, 24, 0)
      } else cartAhead(g, side ? -10 : 5)
      break
    case 'broom':
      if (aside) {
        arm(1, -15, 6, -15)
        broom(g, 1, -21, on ? 16 : 11, 0)
      } else {
        arm(5, -17, 8, -15)
        broom(g, 9, -26, on ? 12 : 9, 1)
      }
      break
    case 'axe':
      if (on) {
        if (aside) {
          arm(1, -16, 7, -15)
          axe(g, 5, -13, 20, -15)
        } else {
          arm(5, -17, 8, -16)
          axe(g, 8, -17, side ? 12 : 13, side ? -34 : 0, side ? 1 : -1)
        }
      } else {
        if (aside) arm(1, -16, 7, -18)
        else arm(5, -17, 8, -18)
        axe(g, aside ? 8 : 9, -8, aside ? 11 : 12, -27)
      }
      break
    case 'skateboard':
      // Under the arm
      if (aside) {
        board(g, 3, -19, 16, 3)
        arm(1, -16, 4, -11)
      } else {
        arm(5, -17, 8, -12)
        board(g, 11, -20, 16, 3)
      }
      break
    case 'sled':
      if (aside) {
        // It follows on its rope.
        arm(-1, -16, -6, -12)
        line(g, -6, -11.5, -12, -5, 0.5, WHITE)
        sled(g, -26, -7)
      } else {
        arm(5, -17, 8, -12)
        sledUpright(g, 7, -20)
      }
      break
    case 'skates':
    case 'iceskates':
      if (aside) arm(1, -16, 6, -13)
      else arm(5, -17, 8, -13)
      ;(device === 'skates' ? skate : iceSkate)(g, aside ? 6 : 7, -11)
      break
    case 'saw':
      if (aside) {
        arm(-1, -16, 5, on ? -13 : -11)
        // It hangs down while it is only carried.
        if (on) {
          saw(g, 8, -13)
          arm(2, -17, 13, -18.5)
        } else saw(g, 7, -11, 0.5)
      } else {
        arm(5, -17, 7, -14)
        sawAhead(g, 7, on ? -13 : -11, side ? -1 : 1)
      }
      break
    case 'kite':
      up()
      if (on) R(g, aside ? 9 : 8, -20, 2, 5, LIGHT)
      else kite(g, aside ? 13 : 13, -23, 6)
      break
    case 'sparkler':
      up()
      line(g, aside ? 9 : 10, -20, sx - 0.5, sy, 0.5, GREY)
      if (!on) R(g, sx - 0.5, sy, 1, 5, '#6b5a50')
      break
    case 'rocket':
      up()
      rocket(g, 10.5, -37)
      break
    case 'umbrella': {
      // Closed it hangs down like a stick; open it is drawn by `sheltered`.
      const x = aside ? 7 : 8
      if (aside) arm(1, -16, 6, -14)
      line(g, x, -15.5, x, -17, 1, WOOD)
      line(g, x, -17, x + 2, -17, 1, WOOD)
      for (let y = 0; y < 11; y += 0.5) {
        const w = 3.5 * (1 - y / 13)
        R(g, x + 0.5 - w / 2, y - 12, w, 0.5, RED)
        R(g, x + 0.5, y - 12, w / 4, 0.5, WHITE)
      }
      R(g, x, -1.5, 1, 1.5, STEEL)
      break
    }
    case 'duck':
    case 'boat':
      if (aside) arm(1, -16, 7, -13)
      else arm(5, -17, 8, -13)
      inHand(g, toy ?? firstOf(device), aside ? 13 : 12, -12)
      break
    case 'lantern': {
      const [x, y] = TIPS.lantern[side]
      up()
      // A lit one shines above the night; GearEffects shows it.
      if (!on) lantern(g, toy ?? 0, x, y, false)
      break
    }
    case 'football':
      // Under the arm.
      if (aside) arm(1, -16, 6, -12)
      else arm(5, -17, 9, -13)
      drawBall(g, aside ? 4 : 7, aside ? -15.5 : -16.5)
      break
    case 'snowball': {
      // Red mittens; the ball is held up, ready to be thrown.
      const [x, y] = on ? (aside ? [7, -19] : [8, -21]) : [aside ? 6 : 8, -13]
      if (on) up()
      else arm(aside ? 1 : 5, aside ? -16 : -17, x, y)
      if (on) snowball(g, x + 1.5, y - 2.5, 3)
      R(g, x - 0.5, y, 4, 3, RED)
      R(g, x - 0.5, y + 2, 4, 1, WHITE)
      break
    }
    case 'bouquet':
      up()
      bouquet(g, aside ? 11 : 12, -19, flowers)
      break
    case 'whistle': {
      // In the mouth, or on a ribbon in front of the chest.
      const x = aside ? (on ? 7 : 3) : -1.5,
        y = on ? -20.5 : -14
      if (on && aside) arm(1, -16, 5, -19)
      if (on && !aside && !side) arm(5, -15, 1, -18)
      if (!on) line(g, x + 1, y - 3, x + 1, y, 1, RED)
      if (side !== 3 || on) {
        R(g, x, y, 4, 2.5, STEEL)
        R(g, x, y, 4, 1, WHITE)
        R(g, x + 1, y + 1, 1, 1, INK)
      }
    }
  }
}

/** The arm that holds food, or that brings it to the mouth. */
function eaten(
  side: 0 | 2 | 3,
  on: boolean,
  arm: (x0: number, y0: number, x1: number, y1: number) => void,
) {
  if (side === 2) arm(1, -16, on ? 5 : 7, on ? -19 : -13)
  else if (on) arm(5, -16, 2, -18)
  else arm(5, -17, 8, -13)
}

/** How large one pixel of a picture of food is in the hand, in units. */
const BITE = 0.625

const bites = new Map<GoodName, Canvas>()

/**
 * Food in the hand, or at the mouth while it is eaten; (0, 0) is between the feet. It does
 * not shrink with the figure, because one could hardly tell then what it is.
 */
function snack(g: Ctx, name: GoodName, side: 0 | 2 | 3, on: boolean) {
  let c = bites.get(name)
  if (!c) bites.set(name, (c = plain(PIXELS[name])))
  const aside = side === 2,
    [x, y] = on
      ? aside
        ? [9, -20]
        : [0, -18]
      : aside
        ? [11, -14]
        : [10, side ? -17 : -13],
    w = c.w * BITE,
    h = c.h * BITE
  g.drawImage(c, half(x * SCALE - w / 2), half(y * SCALE - h / 2), w, h)
}

/** The figure `body`, which is at step `step`, with a device in hand. */
export function carrying(
  body: Canvas,
  look: Look,
  side: Side,
  step: number,
  device: Held | Tool,
  on: boolean,
  flowers: readonly FlowerName[] = [],
  toy?: number,
): Canvas {
  // An open umbrella is held as the passers-by hold theirs.
  if (device === 'umbrella' && on) return sheltered(look, side, step, 'red')
  const [tool, t] = mk(W - 2, H - 2),
    [c, g] = mk(W, H),
    // It is drawn as large as the figure is at first, and then shrinks towards the feet.
    low = Math.round(shorter(look) / SCALE),
    small = (drawing: Canvas) => shrunk(drawing, W / 2 - 1, FEET - 2),
    way = side === 1 ? 2 : side
  t.translate(W / 2 - 1, FEET - 2 + low)
  if (side === 1) t.scale(-1, 1)
  hold(t, device, way, on, look, flowers, toy)
  const held = small(tool)
  if (device !== 'cart' && device !== 'broom' && isFood(device)) {
    const s = held.getContext('2d')!
    s.translate(W / 2 - 1, FEET - 2 + (look.child ? SHORTER : 0))
    if (side === 1) s.scale(-1, 1)
    snack(s, device as GoodName, way, on && device !== FEED)
  }
  const thing = outline(held),
    figure = () => put(g, body, (W - body.w) / 2, FEET - body.h),
    /** Whoever turns their back hides what is in front of them. */
    before = side !== 3
  if (before) figure()
  put(g, thing, 0, 0)
  if (!before) figure()
  if (device === 'saw' && on) {
    const [hat, h] = mk(W - 2, H - 2)
    h.translate(W / 2 - 1, FEET - 2 + low)
    if (side === 1) h.scale(-1, 1)
    helmet(h, way)
    put(g, outline(small(hat)), 0, 0)
  }
  return c
}

let flown: Canvas[] | undefined

/** The kite in the air, with its tail to one side or the other. */
export function flyingKite(pose: number): Canvas {
  flown ??= [-1, 1].map((way) => {
    const [d, g] = mk(38, 56)
    let x = 18,
      y = 28
    for (let i = 1; i < 6; i++) {
      const u = 18 + way * (Math.sin(i * 1.3) * 4 + i * 1.5),
        v = 28 + i * 5
      line(g, x, y, u, v, 0.5, WHITE)
      R(g, u - 2, v - 1, 4.5, 2, i % 2 ? BLUE : RED)
      x = u
      y = v
    }
    kite(g, 18, 12, 12)
    R(g, 17.75, 0.5, 0.5, 28, WOOD)
    return outline(d)
  })
  return flown[pose % 2]
}

let bobber: Canvas | undefined

/** The float on the water. */
export function float(): Canvas {
  if (!bobber) {
    const [d, g] = mk(3, 4)
    R(g, 0, 0, 3, 2, RED)
    R(g, 0, 2, 3, 2, WHITE)
    bobber = outline(d)
  }
  return bobber
}
