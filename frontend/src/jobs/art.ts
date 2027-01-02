import {
  type Canvas,
  type Ctx,
  disc,
  half,
  hash,
  line,
  mk,
  outline,
  put,
  R,
  snowHeap,
} from '../map/art'
import { text, textWidth } from '../map/signs'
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
/** How high the flames begin above the ground: in the bin, on the other two. */
export const TOP: Record<Fuel, number> = { bin: 17, bale: 8, leaves: 5 }

export const fuel = (what: Fuel, burnt: boolean) =>
  once(`${what}${burnt}`, 28, 24, (g) => {
    if (what === 'bin') {
      // A paper bin with a blue lid that hangs open
      R(g, 7, 6, 13, 16, '#4a5160')
      R(g, 17, 6, 3, 16, '#363c48')
      for (const x of [10, 13]) R(g, x, 9, 1, 10, '#5d6576')
      R(g, 21, 5, 2, 9, '#5a9be0')
      // The opening: the far rim, the glow inside and the near rim
      R(g, 7, 3, 13, 1, '#2f62a8')
      R(g, 6, 4, 15, 3, '#2f62a8')
      R(g, 7, 4, 13, 3, burnt ? '#2b2a30' : '#7a2a1c')
      R(g, 6, 7, 15, 1.5, '#4a84cc')
      R(g, 8, 21, 3, 2, '#23272f')
      R(g, 17, 21, 3, 2, '#23272f')
      if (burnt) R(g, 7, 8.5, 13, 5, '#2b2a30')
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

export const FLAMES = 12
/** How wide the fire is, and of how many tongues. */
const FIRE: Record<Fuel, { wide: number; tongues: number }> = {
  bin: { wide: 12, tongues: 3 },
  bale: { wide: 23, tongues: 5 },
  leaves: { wide: 17, tongues: 4 },
}
/** How high the flames reach at `size`, from 1 to 4. */
export const blaze = (size: number) => 8 + size * 5.5

/**
 * Flames that grow with `size`, from 1 to 4. The pictures follow each other
 * without a jump. In the bin they end at its rim, elsewhere they lie on top.
 */
export const flames = (what: Fuel, size: number, frame: number): Canvas => {
  const key = `flames${what}${size},${frame}`
  let c = drawn.get(key)
  if (c) return c
  const high = blaze(size),
    { wide, tongues } = FIRE[what],
    broad = wide * (0.52 + size * 0.12),
    w = wide + 16,
    h = Math.ceil(high) + 8,
    // The opening of the bin is half a pixel left of the middle.
    middle = w / 2 - (what === 'bin' ? 0.5 : 0),
    turn = (frame / FLAMES) * Math.PI * 2,
    g = ([c] = mk(w, h))[0].getContext('2d')!
  const list = Array.from({ length: tongues }, (_, n) => {
    const aside = (n / (tongues - 1)) * 2 - 1
    return {
      aside,
      x: middle + aside * broad * 0.33,
      half: (broad / tongues) * (1.05 - 0.2 * Math.abs(aside)),
      tall:
        high *
        (1 - 0.42 * Math.abs(aside) - 0.16 * (n % 2)) *
        (0.88 + 0.12 * Math.sin(turn + n * 2.4)),
      // A round lower edge, which hangs down in the middle
      low: what === 'bin' ? 0 : 2.5 * Math.abs(aside),
      n,
    }
  })
  /** How hot it is there, from 0 at the edge to 1. */
  const heat = (x: number, y: number) => {
    let most = 0
    for (const { aside, x: from, half: thick, tall, low, n } of list) {
      const up = (y - low) / tall
      if (up < 0 || up >= 1) continue
      const sway =
          Math.sin(up * 4.5 - turn + n * 1.9) * up * 2.2 - aside * up * 2,
        round = what === 'bin' ? 1 : Math.min(1, 0.55 + (y - low) * 0.2),
        part =
          (x - from - sway) /
          (thick * round * (1 - up) ** 0.75 * (1 + 1.3 * up))
      if (Math.abs(part) < 1)
        most = Math.max(most, (1 - part * part) * (1 - up) ** 0.8)
    }
    return most
  }
  for (let y = 0; y < high; y += 0.5)
    for (let x = 0; x < w; x += 0.5) {
      const hot = heat(x + 0.25, y)
      if (hot > 0.02)
        R(
          g,
          x,
          h - y - 0.5,
          0.5,
          0.5,
          hot > 0.78
            ? '#fff3b0'
            : hot > 0.45
              ? '#ffc83a'
              : hot > 0.18
                ? '#f0862a'
                : '#d8481e',
        )
    }
  // Sparks that come loose and go out on their way up
  for (let i = 0; i < size + 1; i++) {
    const part = (frame / FLAMES + hash(i, 7)) % 1,
      s = part < 0.6 ? 1 : 0.5
    R(
      g,
      half(middle + (hash(i, 8) - 0.5) * broad + Math.sin(part * 5 + i) * 2),
      half(h - high * (0.55 + part * 0.5) - 2),
      s,
      s,
      part < 0.5 ? '#ffe88a' : '#f0862a',
    )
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

/** A warning triangle behind a broken car. */
export const triangle = () =>
  once('triangle', 13, 13, (g) => {
    for (let y = 0; y < 11; y++)
      R(g, 6 - y * 0.55, y, 1 + y * 1.1, 1, '#e03a2a')
    for (let y = 4; y < 9; y++) R(g, 6.5 - (y - 3) / 2, y, y - 3, 1, '#fff6ee')
    R(g, 1, 11, 11, 1.5, '#4a4f5a')
  })

/** Pictures without an outline, as what lies flat on the ground or is in the air. */
const plainly = (key: string, w: number, h: number, draw: (g: Ctx) => void) => {
  let c = drawn.get(key)
  if (!c) {
    const [d, g] = mk(w, h)
    draw(g)
    drawn.set(key, (c = d))
  }
  return c
}

/** A small cloud of steam, `size` from 2 to 7. */
export const smoke = (size: number) =>
  plainly(`smoke${size}`, 16, 16, (g) => {
    disc(g, 8, 8, size, size, 'rgba(214,218,226,.8)')
    disc(g, 7, 7, size * 0.6, size * 0.6, 'rgba(244,246,250,.85)')
  })

export const mud = () =>
  plainly('mud', 60, 28, (g) => {
    disc(g, 30, 14, 29, 13, '#7a5636')
    disc(g, 26, 14, 23, 10, '#64442a')
    disc(g, 38, 16, 15, 6, '#5a3b24')
    for (let i = 0; i < 40; i++) {
      const turn = hash(i, 3) * 6.3,
        far = hash(i, 5)
      R(
        g,
        Math.round(30 + Math.cos(turn) * far * 26),
        Math.round(14 + Math.sin(turn) * far * 11),
        2,
        0.5,
        i % 2 ? '#8f6a46' : '#4a2f1c',
      )
    }
  })

/** What hangs above the yard where cars are mended. */
export const workshopSign = () => {
  const words = 'WERKSTATT',
    w = Math.ceil(textWidth(words)) + 8
  return once('workshop', w, 11, (g) => {
    R(g, 0, 0, w, 11, '#2f4a7a')
    R(g, 0, 9.5, w, 1.5, '#22365c')
    text(g, words, w / 2, 3.5, '#fff6e0')
  })
}

/** The teddy that somebody has left in the bus. */
export const teddy = () =>
  once('teddy', 13, 15, (g) => {
    const fur = '#b9814a',
      dark = '#8f5e32',
      light = '#e6c08e',
      black = '#2a1c16'
    for (const x of [3.5, 9.5]) disc(g, x, 2.5, 2, 2, dark)
    disc(g, 6.5, 11, 4, 4, fur)
    for (const x of [2.3, 10.7]) disc(g, x, 10, 1.6, 2, dark)
    disc(g, 6.5, 5, 4, 4, fur)
    disc(g, 6.5, 6.3, 2, 1.5, light)
    for (const x of [4.5, 7.5]) R(g, x, 4, 1, 1, black)
    R(g, 6, 5.5, 1, 1, black)
    disc(g, 6.5, 11.5, 2, 2, light)
    R(g, 4, 8.5, 5, 1, '#d8432f')
  })

/** A smooth place on a street; once salted only wet spots are left of it. */
export const glaze = (salted: boolean) =>
  plainly(`glaze${salted}`, 46, 26, (g) => {
    if (!salted) {
      disc(g, 23, 13, 22, 12, 'rgba(150,200,236,.95)')
      disc(g, 21, 12, 18, 9, 'rgba(190,226,250,.95)')
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 6; k++)
          R(g, 11 + i * 7 + k, 17 - k, 1.5, 0.5, '#ffffff')
      return
    }
    for (let i = 0; i < 70; i++) {
      const turn = hash(i, 7) * 6.3,
        far = Math.sqrt(hash(i, 8))
      R(
        g,
        Math.round(23 + Math.cos(turn) * far * 21),
        Math.round(13 + Math.sin(turn) * far * 11),
        1,
        0.5,
        i % 4 ? '#f4f8fc' : '#e8b84a',
      )
    }
  })

/** Snow that lies on a street, to be cleared; one of four shapes. */
export const lumps = (shape: number) =>
  plainly(`lumps${shape}`, 34, 20, (g) =>
    snowHeap(
      g,
      34,
      20,
      [
        [10 + shape, 9, 8, 3 + (shape % 2)],
        [23, 13 - shape, 9, 4],
      ],
      shape + 3,
    ),
  )

/** A heap of snow across a street, lower after each push; `left` is 1 to 3. */
export const drift = (left: number) =>
  plainly(`drift${left}`, 44, 36, (g) =>
    snowHeap(g, 44, 36, [[22, 30, 12 + left * 2.5, 5 + left * 6]], left + 11),
  )
