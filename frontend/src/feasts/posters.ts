import { type Ctx, disc, line, R } from '../map/art'
import type { Poster } from '../map/posters'
import { type FeastName, FEASTS } from './feasts'

// The posters that announce the feasts, small at the lamps; `posterscenes.ts` has the large ones.

/** Small flames of two colours around x = 7, down to y = 11. */
function blaze(g: Ctx) {
  for (const [c, half, high] of [
    ['#e2502a', 3, 5.5],
    ['#ffc23c', 1.5, 3],
  ] as const)
    for (let y = 0; y < high; y += 0.5) {
      const w = half * Math.sqrt(1 - y / high)
      R(g, 7 - w, 10.5 - y, w * 2, 0.5, c)
    }
  line(g, 3.5, 11, 10.5, 10, 1, '#8a5a34')
  line(g, 3.5, 10, 10.5, 11, 1, '#6a4128')
}
function fir(g: Ctx, x: number, y: number, high: number) {
  for (let i = 0; i < high; i += 0.5) {
    const half = 0.5 + ((i % 2) + i) * 0.3
    R(g, x - half, y + i, half * 2, 0.5, '#2f7a4c')
  }
}

const SMALL: Record<FeastName, Pick<Poster, 'paper' | 'ink' | 'draw'>> = {
  knut: {
    paper: '#22305c',
    ink: '#ffffff',
    draw(g) {
      fir(g, 2.5, 6, 4)
      fir(g, 11.5, 6, 4)
      blaze(g)
    },
  },
  easterFire: { paper: '#3a2340', ink: '#ffe08a', draw: blaze },
  may: {
    paper: '#bfe4f4',
    ink: '#1f6a34',
    draw(g) {
      R(g, 6.75, 5, 0.5, 6.5, '#8a5a34')
      disc(g, 7, 6.5, 3, 1, '#3f8f4a')
      for (const [x, c] of [
        [4, '#c8322c'],
        [5.5, '#f0c030'],
        [8.5, '#2f6fb0'],
        [10, '#c8322c'],
      ] as const)
        R(g, x - 0.25, 7, 0.5, 3.5, c)
    },
  },
  barbecue: {
    paper: '#ffe7a8',
    ink: '#a8261e',
    draw(g) {
      R(g, 3, 8, 8, 2, '#3a3a44')
      R(g, 2.5, 7.5, 9, 0.5, '#8a8f98')
      for (const x of [3.5, 7.5]) R(g, x, 6.5, 3, 1, '#a8502a')
      line(g, 4.5, 10, 3.5, 11.5, 0.5, '#3a3a44')
      line(g, 9.5, 10, 10.5, 11.5, 0.5, '#3a3a44')
    },
  },
  summer: {
    paper: '#2f9fd0',
    ink: '#ffffff',
    draw(g) {
      for (const [x, y, c] of [
        [4, 7, '#e8447a'],
        [7, 6.5, '#ffd23c'],
        [10, 7.5, '#6ac060'],
      ] as const) {
        line(g, x, y + 1, 7, 11.5, 0.25, '#ffffff')
        disc(g, x, y, 1.5, 1.5, c)
      }
    },
  },
  christmas: {
    paper: '#8a1f2a',
    ink: '#ffe08a',
    draw(g) {
      fir(g, 7, 5.5, 5.5)
      R(g, 6.5, 11, 1, 0.5, '#6a4128')
      R(g, 6.5, 5, 1, 1, '#ffd24a')
      for (const [x, y] of [
        [6, 7.5],
        [8, 8.5],
        [5.5, 10],
        [8.5, 10.5],
      ])
        R(g, x, y, 0.5, 0.5, '#ffd24a')
    },
  },
}

/** The same form as the other posters, by the name of the feast. */
export const FEAST_POSTERS = Object.fromEntries(
  FEASTS.map(({ name, word }) => [name, { word, ...SMALL[name] }]),
) as Record<string, Poster>
