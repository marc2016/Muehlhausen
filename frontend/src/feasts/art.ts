import {
  bulb,
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  litFir,
  mk,
  outline,
  person,
  put,
  R,
} from '../map/art'
import { PEOPLE } from '../map/passers'
import { text, wide as widthOf } from '../map/shop'
import { dressed } from '../map/wardrobe'
import type { FeastName } from './feasts'
import { isStall, type Piece, type StallName } from './sites'

// Pixel art of what stands at the feasts.

const WOOD = ['#5f3c28', '#8a5a34', '#a87442', '#c98f58']
const LINE = '#2f2a20'
const WHITE = '#fffaf0'
const BULBS = ['#ffd24a', '#ff7a5a', '#8fd06a', '#7ab8f0']

/** A picture, and where the middle of the foot is in it. */
export interface Art {
  c: Canvas
  dx: number
  dy: number
}

/** How a feast looks. */
interface Style {
  roof: readonly [string, string]
  /** Wooden huts with chains of lights instead of a striped cloth. */
  hut?: true
  flags: readonly string[]
}
const STYLES: Record<FeastName, Style> = {
  knut: {
    roof: ['#c8322c', WHITE],
    flags: ['#c8322c', WHITE, '#2f6fb0'],
  },
  easterFire: {
    roof: ['#e0a020', WHITE],
    flags: ['#f0c030', '#8fd06a', '#f08ab0'],
  },
  may: {
    roof: ['#3f8f4a', WHITE],
    flags: ['#4aa050', WHITE, '#f0c030'],
  },
  barbecue: {
    roof: ['#c8322c', WHITE],
    flags: ['#c8322c', WHITE, '#f0c030'],
  },
  summer: {
    roof: ['#2f7fc0', WHITE],
    flags: ['#f0c030', '#e8447a', '#4aa0d8', '#6ac060'],
  },
  christmas: {
    roof: ['#7a4e33', '#936243'],
    hut: true,
    flags: ['#c8322c', '#3f8f4a', '#f0c030'],
  },
}
const SIGNS: Record<StallName, string> = {
  grill: 'GRILL',
  drinks: 'GETRÄNKE',
  sweets: 'NASCHEN',
}

const arts = new Map<string, Art>()
/** Draws a thing only once. `draw` has its origin at the middle of the foot. */
function once(
  key: string,
  w: number,
  h: number,
  draw: (g: Ctx) => void,
  below = 0,
): Art {
  let art = arts.get(key)
  if (!art) {
    const [c, g] = mk(w, h + below)
    g.translate(w / 2, h)
    draw(g)
    // The outline is one unit wide on each side.
    arts.set(key, (art = { c: outline(c, LINE), dx: w / 2 + 1, dy: h + 1 }))
  }
  return art
}

/** What lies on the counter. */
function wares(g: Ctx, kind: StallName, winter: boolean) {
  const mug = (x: number, c: string) => {
    R(g, x, -24, 3, 4, c)
    R(g, x, -24.5, 3, 1, WHITE)
  }
  if (kind === 'grill') {
    R(g, -22, -24, 22, 4, '#3a3f4a')
    R(g, -22, -24, 22, 1, '#6a7280')
    for (let i = 0; i < 5; i++) {
      R(g, -21 + i * 4.2, -25, 3.2, 1.5, '#a8502a')
      R(g, -21 + i * 4.2, -25, 3.2, 0.5, '#e08a54')
    }
    R(g, 6, -24, 2, 4, '#d9402f')
    R(g, 9, -24, 2, 4, '#f0c030')
    for (let i = 0; i < 3; i++) disc(g, 15 + i * 3, -21.5, 1.8, 1.5, '#dca860')
  } else if (kind === 'drinks') {
    for (let i = 0; i < 4; i++)
      mug(-22 + i * 5, winter ? ['#c8322c', '#3f6fb0'][i % 2] : '#f0b030')
    // A barrel, or the pot with punch
    if (winter) {
      R(g, 4, -28, 14, 8, '#a8acb6')
      R(g, 3, -28, 16, 1.5, '#dfe8ee')
      R(g, 5, -27.5, 12, 1, '#8a2038')
    } else {
      disc(g, 11, -24.5, 6, 4.5, WOOD[2])
      disc(g, 11, -24.5, 4, 3, WOOD[3])
      R(g, 10.5, -24, 1, 3, '#d8a840')
    }
  } else {
    const hearts = ['#8a4a26', '#a85a2e']
    for (let i = 0; i < 4; i++) {
      disc(g, -20 + i * 6, -22.5, 2.2, 1.8, hearts[i % 2])
      R(g, -20.5 + i * 6, -23, 1, 1, WHITE)
    }
    for (let i = 0; i < 4; i++) {
      R(g, 5 + i * 4.5, -26, 2.5, 6, ['#f08ab0', '#8fd0f0', '#f0d060'][i % 3])
      R(g, 5 + i * 4.5, -26, 2.5, 1, WHITE)
    }
  }
}

/** A stall. Between its counter and its roof one sees who sells there. */
function stall(feast: FeastName, kind: StallName, snow: boolean): Art {
  const { roof, hut } = STYLES[feast],
    winter = feast === 'knut' || feast === 'christmas'
  return once(`${feast}${kind}${snow}`, 64, 62, (g) => {
    for (const x of [-27, 25]) {
      R(g, x, -48, 2, 48, WOOD[0])
      R(g, x, -48, 0.5, 48, WOOD[2])
    }
    R(g, -27, -20, 54, 20, WOOD[1])
    for (let x = -27; x < 27; x += 6) {
      R(g, x, -18, 5.5, 18, hash(x, 3) < 0.5 ? WOOD[1] : WOOD[2])
      R(g, x + 5.5, -18, 0.5, 18, WOOD[0])
    }
    R(g, -29, -21, 58, 3, WOOD[3])
    R(g, -29, -21, 58, 0.5, '#ecc08a')
    wares(g, kind, winter)
    // The board with what it is
    const word = SIGNS[kind],
      w = widthOf(word) + 6
    R(g, -w / 2, -14, w, 10, '#fff3d0')
    R(g, -w / 2, -14, w, 0.5, WOOD[0])
    text(g, word, -widthOf(word) / 2, -11.5, '#7a2a1e')
    for (let i = 0; i < 12; i += 0.5) {
      const half = 26 + i * 0.5
      for (let x = -half; x < half; x += 0.5) {
        const stripe = hut
          ? (i | 0) % 3 === 2
          : Math.floor((x / half + 1) * 5.5) % 2 === 1
        R(
          g,
          x,
          -61 + i,
          0.5,
          0.5,
          snow && i < 6 + hash(x >> 1, 7) * 3
            ? i < 1
              ? '#ffffff'
              : '#e8f0fa'
            : stripe
              ? roof[0]
              : roof[1],
        )
      }
    }
    if (hut)
      for (let k = 0; k < 10; k++) bulb(g, -29 + k * 6.4, -47.5, k % 2 === 0)
    else
      for (let k = 0; k < 11; k++)
        disc(g, -29 + k * 5.8, -49, 2.9, 2.5, roof[k % 2 ? 0 : 1])
  })
}

const backBench = () =>
  once('bench', 54, 14, (g) => {
    R(g, -25, -8, 50, 3, WOOD[3])
    R(g, -25, -5, 50, 1, WOOD[0])
    for (const x of [-21, 18]) R(g, x, -4, 3, 4, '#4a5a52')
  })
const table = (winter: boolean) =>
  once(
    `table${winter}`,
    56,
    20,
    (g) => {
      for (const x of [-20, 17]) R(g, x, -8, 3, 8, '#4a5a52')
      R(g, -26, -15, 52, 7, WOOD[3])
      R(g, -26, -15, 52, 0.5, '#ecc08a')
      R(g, -26, -8, 52, 1.5, WOOD[1])
      for (const [i, x] of [-19, -5, 9, 20].entries()) {
        R(g, x, -16, 3, 4, winter ? ['#c8322c', '#3f6fb0'][i % 2] : '#f0b030')
        R(g, x, -16.5, 3, 1, WHITE)
      }
      disc(g, -12, -11.5, 3.5, 1.5, WHITE)
      R(g, -14, -12.5, 4, 1.2, '#a8502a')
      disc(g, 15, -11.5, 3.5, 1.5, WHITE)
      R(g, 13, -12.5, 4, 1.2, '#dca860')
      // The bench in front
      R(g, -25, 1, 50, 3, WOOD[2])
      R(g, -25, 1, 50, 0.5, WOOD[3])
      for (const x of [-21, 18]) R(g, x, 4, 3, 3, '#4a5a52')
    },
    8,
  )

/** Three musicians on a stage; `beat` is one of two pictures. */
function band(feast: FeastName, beat: number, snow: boolean): Art {
  const { roof, flags } = STYLES[feast],
    winter = feast === 'christmas'
  return once(`band${feast}${beat}${snow}`, 72, 66, (g) => {
    for (const x of [-33, 31]) R(g, x, -60, 2, 52, WOOD[0])
    for (let x = -31; x < 31; x += 4)
      R(g, x, -56, 4, 44, (x / 4) % 2 ? '#5a2a3a' : '#6a3446')
    R(g, -34, -12, 68, 3, WOOD[3])
    for (let x = -34; x < 34; x += 6) R(g, x, -9, 5.5, 9, WOOD[1])
    R(g, -35, -63, 70, 6, roof[0])
    R(g, -35, -57, 70, 1, roof[1])
    if (snow) R(g, -35, -64, 70, 2, '#ffffff')
    for (let k = 0; k < 9; k++) {
      if (winter) bulb(g, -32 + k * 8, -54, k % 2 === beat)
      else
        for (let i = 0; i < 5; i++)
          R(
            g,
            -33 + k * 8 + i * 0.5,
            -56 + i,
            5 - i,
            1,
            flags[k % flags.length],
          )
    }
    for (const [i, x] of [-20, 0, 20].entries()) {
      const who = [3, 6, 1][i],
        c = person(
          dressed(PEOPLE[who], who, winter ? 'winter' : 'sommer'),
          0,
          0,
        ),
        up = (i + beat) % 2
      put(g, c, x - c.w / 2, -9 - c.h - up)
      const y = -20 - up
      if (i === 0) {
        // Guitar
        line(g, x - 3, y + 1, x + 8, y - 5, 1, '#5f3c28')
        disc(g, x - 3, y + 2, 4, 3, '#c98436')
        disc(g, x - 3, y + 2, 1.2, 1, '#3a2118')
      } else if (i === 1) {
        // The accordion goes in and out.
        const w = beat ? 6 : 4
        R(g, x - w - 3, y - 2, 3, 7, '#c8322c')
        R(g, x + w, y - 2, 3, 7, '#c8322c')
        for (let a = -w; a < w; a++)
          R(g, x + a, y - 2, 1, 7, a % 2 ? '#f4efe4' : '#9a948a')
        R(g, x + w + 1, y - 1, 1, 5, WHITE)
      } else {
        // Drum
        R(g, x - 5, y + 1, 10, 7, '#3f6fb0')
        R(g, x - 5, y, 10, 1.5, WHITE)
        R(g, x - 5, y + 7, 10, 1, '#d8a840')
        line(g, x - 6, y - 5 + beat * 4, x - 2, y, 0.5, WOOD[3])
        line(g, x + 6, y - 1 - beat * 4, x + 2, y, 0.5, WOOD[3])
      }
    }
  })
}

/** How many pictures the flames have, and how long each is seen, in seconds. */
const FLAMES = 4

function fire(feast: FeastName, flame: number | null): Art {
  return once(
    `fire${feast}${flame}`,
    56,
    84,
    (g) => {
      disc(g, 0, -1, 20, 7, '#3a302c')
      for (let i = 0; i < 9; i++) {
        const a = (i / 8 - 0.5) * 2
        line(g, a * 18, 0, a * -3, -26, 3, i % 2 ? WOOD[0] : WOOD[1])
      }
      // At the Knutfest it is the old Christmas trees that burn.
      if (feast === 'knut')
        for (const [x, lean] of [
          [-15, 6],
          [14, -5],
          [-3, 2],
        ])
          for (let i = 0; i < 20; i += 0.5) {
            const half = 1 + ((i % 5) + i) * 0.35
            R(
              g,
              x + lean * (1 - i / 20) - half,
              -24 + i,
              half * 2,
              0.5,
              hash(i * 2, x) < 0.5 ? '#2a6b4a' : '#3b8652',
            )
          }
      if (flame === null) return
      for (const [c, w, h] of [
        ['#e2502a', 17, 58],
        ['#ff8a2a', 13, 45],
        ['#ffc23c', 9, 31],
        ['#fff2b0', 4.5, 16],
      ] as const)
        for (let y = 0; y < h; y += 0.5) {
          const t = y / h,
            lick = 0.92 + 0.08 * Math.sin(y * 0.28 + flame * 1.57 + w),
            a = w * Math.sqrt(1 - t) * (0.72 + 0.5 * Math.sin(t * 3)) * lick,
            sway = Math.sin(t * 7 + flame * 1.57) * 4 * t
          R(g, sway - a, -4 - y, 2 * a, 0.5, c)
        }
      for (let i = 0; i < 14; i++)
        R(
          g,
          (hash(i, flame) - 0.5) * 44,
          -40 - hash(flame, i) * 42,
          1,
          1,
          i % 2 ? '#ffb03a' : '#ffe88a',
        )
    },
    8,
  )
}

const maypole = () =>
  once('maypole', 52, 112, (g) => {
    for (let y = 0; y < 104; y += 0.5)
      R(g, -1.5, -104 + y, 3, 0.5, (y / 6) % 2 < 1 ? '#3f6fb0' : WHITE)
    const green = (x: number, y: number) =>
      disc(g, x, y, 2, 1.6, hash(x * 2, y * 2) < 0.5 ? '#3f8f4a' : '#5fae45')
    for (let a = 0; a < 6.3; a += 0.25)
      green(Math.cos(a) * 17, -84 + Math.sin(a) * 5)
    for (const x of [-17, 17]) line(g, 0, -98, x, -84, 0.5, WOOD[0])
    for (let i = 0; i < 6; i++) green((i % 3) * 2 - 2, -106 + i * 1.5)
    const ribbons = ['#e8447a', '#f0c030', '#4aa0d8', '#c8322c', WHITE]
    for (const [i, c] of ribbons.entries())
      for (let y = 0; y < 22; y += 0.5)
        R(
          g,
          -16 + i * 8 + Math.sin(y * 0.35 + i) * 1.5,
          -81 + y + (i % 2) * 3,
          1,
          0.5,
          c,
        )
  })

const castle = (part: 'back' | 'front') =>
  once(`castle${part}`, 72, part === 'back' ? 66 : 20, (g) => {
    const tube = (x: number, y: number, w: number, h: number, c: string) => {
      R(g, x, y, w, h, c)
      R(g, x + 1, y, 1.5, h, 'rgba(255,255,255,.45)')
      R(g, x + w - 1.5, y, 1.5, h, 'rgba(40,15,30,.2)')
    }
    if (part === 'front') {
      for (let x = -33; x < 33; x += 11)
        tube(x, -9, 11, 9, (x / 11) % 2 ? '#f0c030' : '#e8483a')
      for (const x of [-34, 24]) {
        tube(x, -16, 10, 16, '#3f8fd0')
        disc(g, x + 5, -16, 5, 2.5, '#7ac0f0')
      }
      return
    }
    for (let x = -28; x < 28; x += 8)
      tube(x, -44, 8, 42, (x / 8) % 2 ? '#f0c030' : '#f5d870')
    for (const x of [-34, 24]) {
      tube(x, -56, 10, 54, '#e8483a')
      for (let i = 0; i < 8; i++)
        R(g, x + 4.5 - i * 0.6, -64 + i, 1 + i * 1.2, 1, '#3f8fd0')
    }
    for (let x = -22; x < 22; x += 12) tube(x, -49, 7, 6, '#3f8fd0')
  })

/** A chain of lights between two posts; the flags are for the day. */
function lights(feast: FeastName, wide: number, phase: number): Art {
  const { flags } = STYLES[feast]
  return once(`lights${feast}${wide}${phase}`, wide + 8, 54, (g) => {
    for (const x of [-wide / 2, wide / 2]) {
      R(g, x - 1, -52, 2, 52, WOOD[1])
      R(g, x - 1, -52, 0.5, 52, WOOD[3])
    }
    const n = Math.round(wide / 9),
      low = (t: number) => -51 + Math.sin(((t * 2) % 1) * Math.PI) * 6
    for (let x = 0; x < wide; x += 0.5)
      R(g, x - wide / 2, low(x / wide), 0.5, 0.5, '#4a3a34')
    for (let k = 1; k < n; k++) {
      const x = -wide / 2 + (k * wide) / n,
        y = low(k / n)
      if (k % 2)
        for (let i = 0; i < 5; i++)
          R(g, x - 2.5 + i * 0.5, y + i, 5 - i, 1, flags[k % flags.length])
      else {
        R(g, x - 0.5, y, 1, 1, '#4a3a34')
        R(
          g,
          x - 1,
          y + 1,
          2,
          2.5,
          (k / 2) % 2 === phase ? '#fff6c0' : BULBS[(k / 2) % BULBS.length],
        )
      }
    }
  })
}

function banner(feast: FeastName, word: string, wide: number): Art {
  const { roof } = STYLES[feast]
  return once(`banner${feast}${word}`, wide + 8, 56, (g) => {
    for (const x of [-wide / 2, wide / 2]) R(g, x - 1, -54, 2, 54, WOOD[1])
    R(g, -wide / 2 + 1, -51, wide - 2, 15, WHITE)
    R(g, -wide / 2 + 1, -51, wide - 2, 2, roof[0])
    R(g, -wide / 2 + 1, -38, wide - 2, 2, roof[0])
    const size = widthOf(word, 1.5) < wide - 6 ? 1.5 : 1
    text(g, word, -widthOf(word, size) / 2, -43.5 - 2.5 * size, '#7a2a1e', size)
  })
}

/** What is to be seen of a thing. `aside` moves its foot, and so what it hides. */
export interface Layer extends Art {
  aside: number
}
const flat = (art: Art, aside = 0): Layer => ({ ...art, aside })

/** The pictures of a thing at this moment, `time` in seconds. */
export function layersOf(
  { kind, wide = 0 }: Piece,
  feast: FeastName,
  title: string,
  { snow, open, time }: { snow: boolean; open: boolean; time: number },
): Layer[] {
  const winter = feast === 'knut' || feast === 'christmas'
  if (isStall(kind)) return [flat(stall(feast, kind, snow))]
  switch (kind) {
    case 'table': {
      const bench = backBench()
      return [
        // Who sits on it is in front of it.
        { ...bench, dy: bench.dy + 11, aside: -11 },
        flat(table(winter)),
      ]
    }
    case 'band':
      return [flat(band(feast, open ? Math.floor(time * 3.8) % 2 : 0, snow))]
    case 'fire':
      return [flat(fire(feast, open ? Math.floor(time * 7) % FLAMES : null))]
    case 'maypole':
      return [flat(maypole())]
    case 'castle': {
      const back = castle('back')
      return [{ ...back, dy: back.dy + 8, aside: -34 }, flat(castle('front'))]
    }
    case 'lights':
      return [flat(lights(feast, wide, Math.floor(time / 0.9) % 2))]
    case 'banner':
      return [flat(banner(feast, title.toUpperCase(), wide))]
    default: {
      const phase = Math.floor(time / 0.9) % 2,
        key = `fir${snow}${phase}`
      let art = arts.get(key)
      if (!art) {
        const c = litFir(snow ? 'winter' : 'kahl', 4, phase)
        arts.set(key, (art = { c, dx: c.w / 2, dy: c.h - 1 }))
      }
      return [flat(art)]
    }
  }
}
