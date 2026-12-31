import { type Canvas, type Ctx, disc, mk, outline, put, R } from './art'
import type { GameMap } from './map'
import { fits, type Side, type Walker } from './player'

// Pixel art of the animals and of the bubbles in which they and passers-by speak.

/** Main colour, shade, and a second colour for patches, paws or the belly. */
export type Coat = [main: string, shade: string, patch: string]

export const COWS: Coat[] = [
  ['#f4f0e6', '#cfc8ba', '#2e2a30'],
  ['#f4f0e6', '#cfc8ba', '#8a4a28'],
  ['#a65f35', '#7f4526', '#f4f0e6'],
]
export const DOGS: Coat[] = [
  ['#b9743a', '#8f5427', '#f0dfc0'],
  ['#35313a', '#221f27', '#b9743a'],
  ['#ead9b8', '#c6b08a', '#fff8e6'],
]
export const CATS: Coat[] = [
  ['#d98436', '#ad5f20', '#fff3dc'],
  ['#3a3640', '#25222a', '#f4f0e6'],
  ['#9a9aa4', '#74747f', '#e6e6ea'],
]
export const HORSES: Coat[] = [
  ['#8a4f2a', '#6a3a1d', '#2b1d1a'],
  ['#e9e4da', '#c4bdb0', '#a9a298'],
  ['#c98d4e', '#a06c36', '#f3e3c0'],
  ['#4a3a38', '#33282a', '#1f1819'],
]
export const MICE: Coat[] = [
  ['#a89a92', '#83766f', '#efe6de'],
  ['#c39a6c', '#9c774e', '#f7ead6'],
]
const EYE = '#2b1a24'
const PINK = '#eba79a'

const mirror = (c: Canvas) => {
  const [m, g] = mk(c.w, c.h)
  g.scale(-1, 1)
  put(g, c, -c.w, 0)
  return m
}
/** Two legs that swing against each other; `f` counts the pictures of a step. */
const swing = (f: number) => (f === 1 ? 1 : f === 3 ? -1 : 0)

/** A picture for one side; the left one is the right one mirrored. */
export const sided = (
  w: number,
  h: number,
  side: Side,
  draw: (g: Ctx) => void,
): Canvas => {
  const [c, g] = mk(w, h)
  draw(g)
  const o = outline(c)
  return side === 1 ? mirror(o) : o
}

export function cow([m, d, p]: Coat, side: Side, f: number, grazing: boolean) {
  const s = swing(f)
  if (side === 1 || side === 2)
    return sided(48, 34, side, (g) => {
      // Legs of the far side first
      R(g, 13 - s, 21, 3, 11, d)
      R(g, 30 + s, 21, 3, 11, d)
      R(g, 9 + s, 21, 4, 12, m)
      R(g, 34 - s, 21, 4, 12, m)
      for (const x of [9 + s, 34 - s]) R(g, x, 31, 4, 2, '#4a3a34')
      R(g, 14, 21, 7, 3, PINK)
      R(g, 7, 8, 32, 13, m)
      R(g, 8, 7, 29, 1, m)
      R(g, 8, 19, 30, 2, d)
      // Patches
      R(g, 11, 7, 8, 7, p)
      R(g, 13, 14, 4, 2, p)
      R(g, 25, 9, 9, 8, p)
      R(g, 27, 8, 5, 1, p)
      // Tail
      R(g, 5, 8, 2, 11, d)
      R(g, 4, 18, 3, 4, p)
      const x = 37,
        y = grazing ? 19 : 3
      if (grazing) R(g, 36, 10, 6, 11, m)
      else R(g, 35, 7, 5, 8, m)
      R(g, x, y, 8, 8, p)
      R(g, x + 3, y, 2, 7, m)
      R(g, x + 5, y + 4, 5, 5, PINK)
      R(g, x + 8.5, y + 5.5, 0.5, 1, EYE)
      R(g, x + 4.5, y + 2.5, 1, 1.5, EYE)
      R(g, x - 3, y + 1, 4, 2, d)
      R(g, x + 1, y - 2, 1.5, 2, '#e8dcc0')
    })
  return sided(26, 36, side, (g) => {
    R(g, 5, 23, 4, 11 - (s > 0 ? 1 : 0), m)
    R(g, 17, 23, 4, 11 - (s < 0 ? 1 : 0), m)
    R(g, 5, 32 - (s > 0 ? 1 : 0), 4, 2, '#4a3a34')
    R(g, 17, 32 - (s < 0 ? 1 : 0), 4, 2, '#4a3a34')
    disc(g, 12.5, 16, 9, 9, m)
    R(g, 4, 11, 6, 8, p)
    R(g, 17, 14, 5, 8, p)
    if (side === 3) {
      R(g, 9, 23, 7, 3, PINK)
      R(g, 12, 9, 2, 14, d)
      R(g, 11, 21, 4, 5, p)
      return
    }
    const y = grazing ? 15 : 2
    R(g, 8, y, 10, 11, p)
    R(g, 11, y, 4, 9, m)
    R(g, 8, y + 9, 10, 5, PINK)
    R(g, 10, y + 11, 1, 1, EYE)
    R(g, 15, y + 11, 1, 1, EYE)
    R(g, 9, y + 4, 1, 2, EYE)
    R(g, 16, y + 4, 1, 2, EYE)
    R(g, 4, y + 2, 4, 2, d)
    R(g, 18, y + 2, 4, 2, d)
    R(g, 8, y - 2, 1.5, 2, '#e8dcc0')
    R(g, 16.5, y - 2, 1.5, 2, '#e8dcc0')
  })
}

export function dog([m, d, p]: Coat, side: Side, f: number) {
  const s = swing(f)
  if (side === 1 || side === 2)
    return sided(25, 19, side, (g) => {
      R(g, 7 - s, 12, 2, 5, d)
      R(g, 14 + s, 12, 2, 5, d)
      R(g, 5 + s, 12, 2, 6, m)
      R(g, 16 - s, 12, 2, 6, m)
      R(g, 5 + s, 17, 3, 1, p)
      R(g, 16 - s, 17, 3, 1, p)
      R(g, 4, 7, 14, 6, m)
      R(g, 6, 12, 11, 1, p)
      // The tail wags with the steps.
      R(g, 2 - (f % 2), 3 + (f % 2), 2, 5, m)
      R(g, 15, 5, 4, 6, m)
      R(g, 15, 1, 7, 7, m)
      R(g, 20, 4, 4, 3, p)
      R(g, 23, 4, 1, 1, EYE)
      R(g, 19, 3, 1, 1.5, EYE)
      R(g, 14, 1, 3, 6, d)
      R(g, 15, 8, 4, 1, '#d8432f')
    })
  return sided(16, 21, side, (g) => {
    R(g, 4, 14, 3, 5 - (s > 0 ? 1 : 0), m)
    R(g, 9, 14, 3, 5 - (s < 0 ? 1 : 0), m)
    R(g, 3, 8, 10, 8, m)
    if (side === 3) {
      R(g, 7 + s, 5, 2, 7, d)
      R(g, 4, 2, 8, 7, m)
    } else {
      R(g, 6, 10, 4, 6, p)
      R(g, 4, 2, 8, 8, m)
      R(g, 6, 6, 4, 4, p)
      R(g, 7, 6, 2, 1, EYE)
      R(g, 5, 4, 1, 1.5, EYE)
      R(g, 10, 4, 1, 1.5, EYE)
      R(g, 5, 10, 6, 1, '#d8432f')
    }
    R(g, 2, 2, 2, 6, d)
    R(g, 12, 2, 2, 6, d)
  })
}

export function cat([m, d, p]: Coat, side: Side, f: number, sitting: boolean) {
  const s = swing(f)
  if (sitting)
    return sided(14, 16, side, (g) => {
      disc(g, 6, 11, 4, 4, m)
      R(g, 10, 13, 3, 1.5, d)
      head(g, 2, 1)
      R(g, 5, 10, 3, 5, p)
    })
  if (side === 1 || side === 2)
    return sided(20, 14, side, (g) => {
      R(g, 6 - s, 9, 1.5, 3, d)
      R(g, 12 + s, 9, 1.5, 3, d)
      R(g, 4 + s, 9, 1.5, 4, m)
      R(g, 13 - s, 9, 1.5, 4, m)
      R(g, 3, 6, 12, 4, m)
      for (let x = 5; x < 12; x += 2.5) R(g, x, 6, 1, 2.5, d)
      R(g, 1.5, 1, 1.5, 7, m)
      R(g, 1.5, 1, 1.5, 1.5, p)
      R(g, 12, 3, 6, 5, m)
      R(g, 12, 1, 1.5, 2, d)
      R(g, 15.5, 1, 1.5, 2, d)
      R(g, 16, 4, 0.5, 1.5, EYE)
      R(g, 16, 6, 2.5, 2, p)
      R(g, 18, 5.5, 0.5, 0.5, PINK)
    })
  return sided(12, 16, side, (g) => {
    R(g, 3, 11, 2, 4 - (s > 0 ? 1 : 0), m)
    R(g, 7, 11, 2, 4 - (s < 0 ? 1 : 0), m)
    R(g, 2.5, 6, 7, 6, m)
    if (side === 3) {
      R(g, 2, 2, 8, 6, m)
      R(g, 2, 0, 2, 2, d)
      R(g, 8, 0, 2, 2, d)
      R(g, 5 + s / 2, 3, 1.5, 8, d)
    } else head(g, 1, 0)
  })

  /** The face from the front */
  function head(g: Ctx, x: number, y: number) {
    R(g, x, y + 2, 9, 6, m)
    R(g, x, y, 2.5, 2, d)
    R(g, x + 6.5, y, 2.5, 2, d)
    R(g, x + 3, y + 5.5, 3, 2.5, p)
    R(g, x + 4, y + 5.5, 1, 0.5, PINK)
    R(g, x + 1.5, y + 3.5, 1, 1.5, EYE)
    R(g, x + 6.5, y + 3.5, 1, 1.5, EYE)
  }
}

/** The third colour of a horse is that of its mane and tail. */
export function horse(
  [m, d, p]: Coat,
  side: Side,
  f: number,
  grazing: boolean,
) {
  const s = swing(f) * 1.5,
    hoof = '#3a2c28'
  if (side === 1 || side === 2)
    return sided(50, 45, side, (g) => {
      R(g, 13 - s, 27, 3, 14, d)
      R(g, 29 + s, 27, 3, 14, d)
      R(g, 9 + s, 27, 3.5, 16, m)
      R(g, 32 - s, 27, 3.5, 16, m)
      for (const x of [9 + s, 32 - s]) R(g, x, 41, 3.5, 2.5, hoof)
      R(g, 8, 15, 28, 12, m)
      R(g, 9, 14, 9, 1, m)
      R(g, 12, 26, 20, 2, d)
      R(g, 5, 15, 3.5, 5, p)
      R(g, 4, 18, 3, 14, p)
      if (grazing) {
        R(g, 34, 18, 6, 8, m)
        R(g, 37, 24, 5, 9, m)
        R(g, 34, 16, 4, 4, p)
        R(g, 39, 20, 2, 9, p)
        R(g, 38, 32, 6, 5, m)
        R(g, 41, 36, 5, 6, m)
        R(g, 42, 40, 5, 3, d)
        R(g, 42, 34, 1, 1.5, EYE)
        return
      }
      R(g, 31, 9, 7, 10, m)
      R(g, 33, 4, 7, 9, m)
      R(g, 31, 3, 2.5, 12, p)
      R(g, 29, 9, 2.5, 8, p)
      R(g, 34, 2, 7, 6, m)
      R(g, 39, 4, 6, 5, m)
      R(g, 43, 5, 3.5, 5, d)
      R(g, 45, 6, 1, 1, EYE)
      R(g, 38, 4, 1, 1.5, EYE)
      R(g, 34, 0, 2, 3, m)
      R(g, 36, 1.5, 3, 1.5, p)
    })
  return sided(22, 46, side, (g) => {
    R(g, 5, 28, 4, 16 - (s > 0 ? 1 : 0), m)
    R(g, 13, 28, 4, 16 - (s < 0 ? 1 : 0), m)
    R(g, 5, 42 - (s > 0 ? 1 : 0), 4, 2, hoof)
    R(g, 13, 42 - (s < 0 ? 1 : 0), 4, 2, hoof)
    R(g, 4, 16, 14, 14, m)
    if (side === 3) {
      R(g, 7, 4, 8, 13, m)
      R(g, 9.5, 3, 3, 14, p)
      R(g, 7, 1, 2, 4, m)
      R(g, 13, 1, 2, 4, m)
      R(g, 9, 18, 4, 17, p)
      return
    }
    const y = grazing ? 20 : 3
    R(g, 6, 28, 10, 1, d)
    R(g, 7, y + 5, 8, 12, m)
    R(g, 7.5, y, 7, 12, m)
    R(g, 7.5, y + 11, 7, 5, d)
    R(g, 7, y - 2, 2, 3, m)
    R(g, 13, y - 2, 2, 3, m)
    R(g, 9.5, y - 1, 3, 5, p)
    R(g, 8, y + 5, 1, 1.5, EYE)
    R(g, 13, y + 5, 1, 1.5, EYE)
    R(g, 9, y + 13, 1, 1, EYE)
    R(g, 12, y + 13, 1, 1, EYE)
  })
}

export function mouse([m, d, p]: Coat, side: Side, f: number) {
  const s = swing(f) / 2
  if (side === 1 || side === 2)
    return sided(16, 9, side, (g) => {
      // The tail, then the body and a large round ear
      R(g, 0.5, 4 + s, 3, 0.5, PINK)
      R(g, 3, 4.5, 2, 0.5, PINK)
      R(g, 4.5, 3, 6.5, 4, m)
      R(g, 5.5, 2.5, 4.5, 0.5, m)
      R(g, 5.5, 6.5, 5, 0.5, p)
      R(g, 10, 3, 3, 3.5, m)
      R(g, 13, 4.5, 1, 1.5, p)
      R(g, 14, 4.5, 0.5, 0.5, PINK)
      R(g, 8.5, 0.5, 3, 3, d)
      R(g, 9, 1, 2, 2, PINK)
      R(g, 11.5, 3.5, 1, 1, EYE)
      R(g, 5.5 + s, 7, 1.5, 0.5, PINK)
      R(g, 9.5 - s, 7, 1.5, 0.5, PINK)
    })
  return sided(11, 11, side, (g) => {
    R(g, 2.5, 3.5, 6, 5.5, m)
    R(g, 1, 1, 3, 3, d)
    R(g, 7, 1, 3, 3, d)
    if (side === 3) {
      R(g, 5 + s, 8, 0.5, 2.5, PINK)
      return
    }
    R(g, 1.5, 1.5, 2, 2, PINK)
    R(g, 7.5, 1.5, 2, 2, PINK)
    R(g, 4, 6, 3, 3, p)
    R(g, 5, 6, 1, 0.5, PINK)
    R(g, 3.5, 4.5, 1, 1, EYE)
    R(g, 6.5, 4.5, 1, 1, EYE)
    R(g, 3, 9, 1.5, 0.5, PINK)
    R(g, 6.5, 9, 1.5, 0.5, PINK)
  })
}

export type DeerKind = 'stag' | 'doe' | 'fawn'
const HORN = '#8a6a48'

/** A deer; a stag has antlers, a fawn is small and spotted. */
export function deer(kind: DeerKind, side: Side, f: number, grazing: boolean) {
  const s = swing(f),
    [m, d] = kind === 'stag' ? ['#8f5a34', '#6b4024'] : ['#b5743f', '#8d5429'],
    light = '#f3e6cf',
    nose = '#2b1a24'
  if (kind === 'fawn') {
    if (side === 1 || side === 2)
      return sided(22, 18, side, (g) => {
        R(g, 6 - s, 10, 1.5, 6, d)
        R(g, 12 + s, 10, 1.5, 6, d)
        R(g, 4 + s, 10, 1.5, 7, m)
        R(g, 13.5 - s, 10, 1.5, 7, m)
        R(g, 3, 6, 12, 5, m)
        R(g, 5, 10.5, 8, 0.5, light)
        R(g, 2, 6, 2, 3, light)
        for (const [x, y] of [
          [5, 7],
          [7.5, 8.5],
          [8.5, 6.5],
          [11, 8],
          [12.5, 6.5],
        ])
          R(g, x, y, 1, 1, light)
        const y = grazing ? 10 : 1
        if (grazing) R(g, 14, 7, 3, 5, m)
        else R(g, 13, 4, 3, 4, m)
        R(g, 14, y, 5, 4, m)
        R(g, 18, y + 2, 2, 2, light)
        R(g, 19.5, y + 2, 0.5, 1, nose)
        R(g, 16.5, y + 1, 1, 1.5, EYE)
        R(g, 12.5, y - 0.5, 2.5, 1.5, d)
      })
    return sided(14, 19, side, (g) => {
      R(g, 4, 12, 1.5, 6 - (s > 0 ? 1 : 0), m)
      R(g, 8.5, 12, 1.5, 6 - (s < 0 ? 1 : 0), m)
      R(g, 3.5, 6, 7, 7, m)
      if (side === 3) {
        for (const [x, y] of [
          [4.5, 7],
          [8.5, 7],
          [4.5, 9.5],
          [8.5, 9.5],
        ])
          R(g, x, y, 1, 1, light)
        R(g, 5.5, 9, 3, 3.5, light)
      }
      const y = grazing && side === 0 ? 7 : 1
      R(g, 4.5, y, 5, 5, m)
      R(g, 2, y, 2.5, 1.5, d)
      R(g, 9.5, y, 2.5, 1.5, d)
      if (side === 3) return
      R(g, 5.5, y + 4, 3, 2, light)
      R(g, 6.5, y + 5, 1, 0.5, nose)
      R(g, 5, y + 2, 1, 1.5, EYE)
      R(g, 8, y + 2, 1, 1.5, EYE)
    })
  }
  // The antlers need room above the head.
  const stag = kind === 'stag',
    top = stag ? 11 : 1
  if (side === 1 || side === 2)
    return sided(36, top + 29, side, (g) => {
      R(g, 8 - s, top + 17, 2, 10, d)
      R(g, 20 + s, top + 17, 2, 10, d)
      R(g, 5 + s, top + 16, 2.5, 12, m)
      R(g, 22 - s, top + 16, 2.5, 12, m)
      for (const x of [5 + s, 22 - s]) R(g, x, top + 26.5, 2.5, 1.5, nose)
      R(g, 4, top + 9, 21, 8, m)
      R(g, 6, top + 8.5, 17, 1, d)
      R(g, 8, top + 16.5, 13, 1, light)
      R(g, 3, top + 9.5, 2.5, 5, light)
      if (grazing) {
        R(g, 23, top + 11, 4, 6, m)
        R(g, 25, top + 14, 4, 6, m)
      } else {
        R(g, 21, top + 6, 5, 6, m)
        R(g, 23, top + 3, 4, 7, m)
        R(g, 25, top + 7, 1.5, 3, light)
      }
      const x = grazing ? 25 : 23,
        y = grazing ? top + 18 : top
      R(g, x, y, 7, 5, m)
      R(g, x + 6, y + 2, 3, 3, light)
      R(g, x + 8.5, y + 2, 1, 1.5, nose)
      R(g, x + 4, y + 1.5, 1, 1.5, EYE)
      R(g, x - 3, y - 0.5, 4, 2, d)
      if (!stag) return
      // One antler leans back, with three points to the front.
      R(g, x + 1.5, y - 4, 1.5, 4, HORN)
      R(g, x + 0.5, y - 8, 1.5, 5, HORN)
      R(g, x - 0.5, y - 11, 1.5, 4, HORN)
      R(g, x + 3, y - 3.5, 3, 1.5, HORN)
      R(g, x + 5, y - 5.5, 1.5, 3, HORN)
      R(g, x + 2, y - 7, 3, 1.5, HORN)
      R(g, x + 4, y - 9, 1.5, 3, HORN)
    })
  return sided(22, top + 29, side, (g) => {
    R(g, 6, top + 17, 2.5, 11 - (s > 0 ? 1 : 0), m)
    R(g, 13.5, top + 17, 2.5, 11 - (s < 0 ? 1 : 0), m)
    R(g, 5, top + 9, 12, 10, m)
    if (side === 3) {
      R(g, 8, top + 12, 6, 6, light)
      R(g, 10, top + 11, 2, 4, d)
    } else R(g, 9, top + 9, 4, 7, light)
    const y = grazing && side === 0 ? top + 11 : top
    R(g, 8, y + 4, 6, 6, m)
    R(g, 7.5, y, 7, 6, m)
    R(g, 3.5, y, 4, 2, d)
    R(g, 14.5, y, 4, 2, d)
    if (side === 0) {
      R(g, 9, y + 5, 4, 3.5, light)
      R(g, 10, y + 7, 2, 1, nose)
      R(g, 8, y + 2.5, 1, 1.5, EYE)
      R(g, 13, y + 2.5, 1, 1.5, EYE)
    }
    if (!stag) return
    for (const [x, out] of [
      [8, -1],
      [12.5, 1],
    ]) {
      R(g, x, y - 3, 1.5, 3, HORN)
      R(g, x + out * 2, y - 5, 1.5, 3, HORN)
      R(g, x + out * 4, y - 10, 1.5, 6, HORN)
      R(g, x + out * 2, y - 8, 1.5, 2, HORN)
      R(g, x + out * 3, y - 7, 1.5, 1.5, HORN)
      R(g, x + out * 5.5, y - 7, 1.5, 1.5, HORN)
    }
  })
}

export function frog(side: Side, hopping: boolean) {
  const m = '#6cc63a',
    d = '#3f8f2a'
  return sided(10, 9, side, (g) => {
    const y = hopping ? 1 : 3
    R(g, 1.5, y + 1, 6, 3, m)
    R(g, 2, y + 0.5, 4, 0.5, '#a4e86a')
    R(g, 6, y, 2.5, 3, m)
    // The dark stripe along the side of a tree frog
    R(g, 2, y + 2.5, 5.5, 0.5, '#5a3a24')
    R(g, 3, y + 3.5, 4.5, 0.5, '#e4eec0')
    R(g, 7, y + 0.5, 1, 1, '#2b1a24')
    if (hopping) {
      R(g, 0, y + 4, 2, 2, d)
      R(g, 7, y + 4, 1, 1.5, d)
    } else {
      R(g, 1, y + 3, 2.5, 1.5, d)
      R(g, 6.5, y + 3.5, 1, 1.5, d)
    }
  })
}

/** Said by an animal that is petted; the bubble shows it as a picture. */
export const HEART = '♥'
const HEART_ROWS = [
  '.##.##.',
  '#######',
  '#######',
  '.#####.',
  '..###..',
  '...#...',
]

/** What someone says, as a bubble whose tip points down. */
export function bubble(text: string): Canvas {
  if (text === HEART) {
    const [c, g] = mk(7, 6)
    HEART_ROWS.forEach((row, y) =>
      [...row].forEach((k, x) => k === '#' && R(g, x, y, 1, 1, '#e0405a')),
    )
    R(g, 1, 1, 1, 1, '#ffb0bc')
    return outline(c)
  }
  const font = '4px "Press Start 2P", monospace',
    [, measure] = mk(1, 1)
  measure.font = font
  const w = Math.ceil(measure.measureText(text).width) + 7,
    [c, g] = mk(w, 14)
  R(g, 1, 0, w - 2, 10, '#fff8e6')
  R(g, 0, 1, w, 8, '#fff8e6')
  R(g, w / 2 - 2, 10, 4, 1, '#fff8e6')
  R(g, w / 2 - 1, 11, 2, 1, '#fff8e6')
  g.font = font
  g.textBaseline = 'top'
  g.fillStyle = '#3a2118'
  g.fillText(text, 4, 3)
  return outline(c)
}

/** The vehicle that the player drives; only what creatures need to know of it. */
export interface Car {
  x: number
  y: number
  angle: number
  speed: number
  size: { length: number; width: number }
}
/** So fast creatures get out of the way, in units per second. */
const LEAP = 120

/** Where someone is from a car: how far before its front and beside its middle. */
export function seenFrom(car: Car, { x, y }: { x: number; y: number }) {
  const way = car.speed < 0 ? -1 : 1,
    c = Math.cos(car.angle) * way,
    s = Math.sin(car.angle) * way,
    dx = x - car.x,
    dy = y - car.y
  return {
    ahead: dx * c + dy * s - car.size.length / 2,
    beside: dy * c - dx * s,
    /** The direction in which `beside` grows. */
    aside: { x: -s, y: c },
  }
}

/** Something that lives on the map and moves by itself. */
export abstract class Creature implements Walker {
  readonly map: GameMap
  protected readonly random: () => number
  x: number
  y: number
  side: Side = 0
  step = 0
  /** How close the player can come, in units; 0 lets the player through. */
  girth = 0
  /** It passes below bridges. */
  readonly swims: boolean = false
  /** Set when it has left for good. */
  gone = false
  /** What it says at the moment. */
  words = ''
  private speaking = 0

  constructor(map: GameMap, random: () => number, x: number, y: number) {
    this.map = map
    this.random = random
    this.x = x
    this.y = y
  }

  /** How high it is above the ground, in units. */
  get height() {
    return 0
  }

  /** Names the picture to show, so that each is drawn only once. */
  abstract look(): string
  abstract draw(): Canvas
  /** Moves on by `seconds`; the player stands at `man`. */
  protected abstract live(seconds: number, man: Walker): void
  /** May it stand here? */
  allowed(x: number, y: number) {
    return fits(this.map, x, y)
  }
  /** What it says when a car comes. */
  protected startled() {}

  update(seconds: number, man: Walker, car: Car | null = null) {
    if (this.gone) return
    this.speaking -= seconds
    if (this.speaking <= 0) this.words = ''
    if (!car || !this.beware(seconds, car)) this.live(seconds, man)
  }
  /** Leaps out of the way of a car, or waits until it has passed. */
  private beware(seconds: number, car: Car) {
    const pace = Math.abs(car.speed)
    if (pace < 15) return false
    const { ahead, beside, aside } = seenFrom(car, this),
      lane = car.size.width / 2 + 10
    if (
      ahead < -car.size.length ||
      ahead > pace * 0.8 + 10 ||
      Math.abs(beside) > lane + 6
    )
      return false
    this.step = 0
    if (Math.abs(beside) > lane) return true
    this.startled()
    const near = beside < 0 ? -1 : 1
    for (const side of [near, -near]) {
      const dx = aside.x * side,
        dy = aside.y * side,
        x = this.x + dx * LEAP * seconds,
        y = this.y + dy * LEAP * seconds
      if (!this.allowed(x, y)) continue
      this.x = x
      this.y = y
      this.turn(dx, dy)
      this.step = 1
      break
    }
    return true
  }
  say(words: string, seconds: number) {
    this.words = words
    this.speaking = seconds
  }
  distance(to: { x: number; y: number }) {
    return Math.hypot(to.x - this.x, to.y - this.y)
  }
  /** The picture of the step, from 0 to 3. */
  protected get frame() {
    return Math.floor(this.step) % 4
  }
  turn(dx: number, dy: number) {
    if (Math.abs(dx) > Math.abs(dy) * 1.15) this.side = dx < 0 ? 1 : 2
    else if (Math.abs(dy) > Math.abs(dx) * 1.15) this.side = dy < 0 ? 3 : 0
  }
}
