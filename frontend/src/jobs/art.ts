import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  outline,
  put,
  R,
} from '../map/art'
import type { Item } from '../map/map'
import type { Thing } from '../play/things'

const drawn = new Map<string, Canvas>()
const once = (key: string, w: number, h: number, draw: (g: Ctx) => void) => {
  let c = drawn.get(key)
  if (!c) {
    const [d, g] = mk(w, h)
    draw(g)
    drawn.set(key, (c = outline(d)))
  }
  return c
}

const RED = '#d9483a',
  STEEL = '#dfe3e8',
  SHADE = '#a4acb8'

/** A ladder of the fire brigade, seen from the front. */
export const ladder = () =>
  once('ladder', 13, 46, (g) => {
    for (let y = 3; y < 45; y += 5) {
      R(g, 2, y, 9, 1.5, STEEL)
      R(g, 2, y + 1.5, 9, 0.5, SHADE)
    }
    for (const x of [0.5, 10]) {
      R(g, x, 0, 2, 46, STEEL)
      R(g, x + 1.5, 0, 0.5, 46, SHADE)
      R(g, x, 0, 2, 2, RED)
    }
  })

/** What burns. None of it is a house. */
export const FUEL = ['bin', 'bale', 'leaves'] as const
export type Fuel = (typeof FUEL)[number]
/** How high the flames begin above the ground. */
export const TOP: Record<Fuel, number> = { bin: 17, bale: 11, leaves: 6 }

export const fuel = (what: Fuel, burnt: boolean) =>
  once(`${what}${burnt}`, 28, 24, (g) => {
    if (what === 'bin') {
      // A paper bin with a blue lid that hangs open
      R(g, 7, 6, 13, 16, '#4a5160')
      R(g, 17, 6, 3, 16, '#363c48')
      for (const x of [10, 13]) R(g, x, 9, 1, 10, '#5d6576')
      R(g, 6, 5, 15, 2, '#2f62a8')
      R(g, 21, 5, 2, 9, '#5a9be0')
      R(g, 8, 21, 3, 2, '#23272f')
      R(g, 17, 21, 3, 2, '#23272f')
      if (burnt) R(g, 7, 7, 13, 6, '#2b2a30')
    } else if (what === 'bale') {
      R(g, 2, 9, 24, 13, burnt ? '#5a4632' : '#d9b45a')
      R(g, 2, 18, 24, 4, burnt ? '#40321f' : '#b08a38')
      for (let i = 0; i < 46; i++)
        R(
          g,
          3 + hash(i, 1) * 21,
          10 + hash(i, 2) * 10,
          2,
          0.5,
          burnt ? '#2b2a30' : i % 2 ? '#f0d68a' : '#c49a44',
        )
      for (const x of [8, 18]) R(g, x, 9, 1, 13, '#8a4b20')
    } else {
      disc(g, 14, 18, 12, 4, burnt ? '#3a3034' : '#8a5230')
      disc(g, 14, 15, 7, 3, burnt ? '#4a3f40' : '#a86a34')
      for (let i = 0; i < 40; i++) {
        const x = 3 + hash(i, 3) * 21,
          y = 13 + hash(i, 4) * 8
        if (Math.abs(x - 14) > (y - 11) * 1.4) continue
        R(
          g,
          x,
          y,
          2,
          1,
          burnt ? '#2b2a30' : ['#e8a33a', '#c8402c', '#d9c04a'][i % 3],
        )
      }
    }
  })

export const FLAMES = 6
/** Flames that grow with `size`, from 1 to 4. */
export const flames = (size: number, frame: number): Canvas => {
  const key = `flames${size},${frame}`
  let c = drawn.get(key)
  if (c) return c
  const h = 8 + size * 8,
    w = 14 + size * 4,
    g = ([c] = mk(w, h + 2))[0].getContext('2d')!
  g.setTransform(2, 0, 0, 2, 0, 0)
  for (const [tone, part, thin] of [
    ['#d8481e', 1, 1],
    ['#f0862a', 0.76, 0.76],
    ['#ffc83a', 0.52, 0.52],
    ['#fff3b0', 0.28, 0.3],
  ] as const)
    for (let n = 0; n < 3; n++) {
      const middle = w / 2 + (n - 1) * w * 0.24,
        tall =
          h * part * (n === 1 ? 1 : 0.68) * (0.78 + 0.22 * hash(frame, n, size))
      for (let y = 0; y < tall; y += 0.5) {
        const up = y / tall,
          half = w * 0.19 * thin * Math.sqrt(1 - up) * (1 + 0.5 * up),
          sway = Math.sin(up * 4 + frame * 1.05 + n * 2) * up * 2.5
        R(
          g,
          Math.round((middle + sway - half) * 2) / 2,
          h - y,
          Math.max(0.5, Math.round(half * 4) / 2),
          0.5,
          tone,
        )
      }
    }
  drawn.set(key, c)
  return c
}

/** A note of music that is far too loud. */
export const note = (red: boolean) =>
  once(`note${red}`, 9, 11, (g) => {
    const tone = red ? '#e0405a' : '#ffd24a'
    R(g, 1, 8, 3, 2.5, tone)
    R(g, 6, 7, 3, 2.5, tone)
    R(g, 3, 1, 1, 8, tone)
    R(g, 8, 0.5, 1, 8, tone)
    R(g, 3, 0.5, 6, 2, tone)
  })

/** The lead between a hand and a collar. */
export const lead = (w: number, h: number, left: boolean) =>
  once(`lead${w},${h},${left}`, Math.max(2, w), Math.max(2, h), (g) => {
    line(g, left ? w : 0, 0, left ? 0 : w, h, 0.5, '#8a2a20')
  })

/** The bag of the ambulance service. */
export const medicineBag = () =>
  once('medicineBag', 15, 12, (g) => {
    R(g, 5, 0, 5, 1, '#3d4350')
    R(g, 4, 0, 1, 3, '#3d4350')
    R(g, 10, 0, 1, 3, '#3d4350')
    R(g, 0, 3, 15, 9, '#e8641e')
    R(g, 0, 10, 15, 2, '#b8470f')
    R(g, 0, 6.5, 15, 1, '#f4ead0')
    R(g, 6.5, 4, 2, 6, '#ffffff')
    R(g, 4.5, 6, 6, 2, '#ffffff')
  })

/** What a patient has got so far. */
export type Care = 'ice' | 'bandage' | 'water' | 'sling'

const patients = new WeakMap<Canvas, Map<Care, Canvas>>()
/** Somebody who sits on the ground, seen from the front, with what they got. */
export function cared(figure: Canvas, care?: Care): Canvas {
  if (!care) return figure
  let known = patients.get(figure)
  if (!known) patients.set(figure, (known = new Map()))
  let c = known.get(care)
  if (c) return c
  const g = ([c] = mk(figure.w, figure.h))[0].getContext('2d')!
  g.setTransform(2, 0, 0, 2, 0, 0)
  put(g, figure, 0, 0)
  const low = figure.h
  if (care === 'ice') {
    R(g, 4, low - 5.5, 5, 2.5, '#5a9be0')
    R(g, 4, low - 5.5, 5, 1, '#bfe2ff')
  } else if (care === 'bandage') {
    R(g, 4, low - 5.5, 5, 3.5, '#ffffff')
    for (const y of [4.5, 3]) R(g, 4, low - y, 5, 0.5, '#c9c2b4')
  } else if (care === 'water') {
    R(g, 13.5, low - 9.5, 3, 4.5, '#e8f6ff')
    R(g, 13.5, low - 8, 3, 3, '#5a9be0')
  } else {
    // The arm rests in a white cloth that hangs from the neck.
    R(g, 5, low - 9, 9, 3.5, '#ffffff')
    R(g, 5, low - 6, 9, 0.5, '#c9c2b4')
    for (let i = 0; i < 4; i++)
      R(g, 5 + i * 0.5, low - 9.5 - i, 1.5, 1, '#ffffff')
  }
  known.set(care, c)
  return c
}

export const PURSE: Thing = {
  name: 'Geldbörse',
  pixels: [
    '....yy....',
    '...y..y...',
    '..RRyyRR..',
    '.RrrrrrrR.',
    'RrprrrrrrR',
    'RrrrrrrrrR',
    'RrrrrrrrRR',
    '.RRRRRRRR.',
  ],
}

/** Pictures by name, each with an identity of its own as the scene needs it. */
export class Pictures {
  private readonly ids = new Map<string, object>()
  private readonly kept = new Map<string, Canvas>()

  /** Draws a picture once, as it is asked for in every frame, also far out of view. */
  keep(key: string, draw: () => Canvas): Canvas {
    let c = this.kept.get(key)
    if (!c) this.kept.set(key, (c = draw()))
    return c
  }

  /** The middle of the picture is at `x` and its lower edge at `y`. */
  at(name: string, c: Canvas, x: number, y: number, base = y): Item {
    let id = this.ids.get(name)
    if (!id) this.ids.set(name, (id = {}))
    return {
      id,
      c,
      x: Math.floor(x - c.w / 2),
      y: Math.floor(y - c.h + 1),
      base,
    }
  }
}

/** A cat on its branch, partly behind leaves. */
export const perch = (cat: Canvas, leaf: string, dark: string): Canvas => {
  const [c, g] = mk(26, 24)
  R(g, 1, 17.5, 24, 2.5, '#6b4630')
  R(g, 1, 17.5, 24, 1, '#987055')
  put(g, cat, 6, 3)
  for (let i = 0; i < 26; i++) {
    const x = hash(i, 1, 5) * 23,
      y = 17 + hash(i, 2, 5) * 5
    R(g, Math.round(x), Math.round(y), 2.5, 1.5, i % 3 ? leaf : dark)
  }
  return c
}
