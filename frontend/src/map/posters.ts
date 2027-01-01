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
  type SeasonName,
  type Sprite,
} from './art'
import type { GameMap, Point } from './map'
import { text, wide } from './shop'

// Small advertising posters that hang on some of the street lamps.

const M = 8
/** The size of a poster. */
const W = 14,
  H = 16
/** How far its upper edge is below the top of the lamp, with and without the star. */
const TOP = 15,
  BELOW_STAR = 19
/** The height of the picture of a lamp. */
const LAMP = 40
/** Of the lamps with room for a poster, so many get one. */
const SHARE = 0.4
/** Metres between two posters. */
const APART = 45

interface Poster {
  word: string
  paper: string
  ink: string
  /** When it hangs there; always if left out. */
  seasons?: SeasonName[]
  /** What is to be seen below the word, around x = 7 and from y = 5.5 to 15. */
  draw: (g: Ctx) => void
}

/** All of them advertise what there is in the game; none shows a real brand. */
export const POSTERS: Record<string, Poster> = {
  shop: {
    word: 'LADEN',
    paper: '#fff3d0',
    ink: '#b3261e',
    draw(g) {
      disc(g, 5.5, 11, 3, 3, '#d9402f')
      disc(g, 8.5, 11, 3, 3, '#d9402f')
      R(g, 4, 9.5, 1.5, 1.5, '#ff8a70')
      line(g, 7, 9, 7.5, 6.5, 1, '#5f3c28')
      R(g, 8, 6.5, 3, 1.5, '#4d9a3c')
    },
  },
  brewery: {
    word: 'BIER',
    paper: '#1f5a3a',
    ink: '#ffe9a8',
    draw(g) {
      R(g, 9, 8.5, 3, 5, '#e8eef0')
      R(g, 9, 9.5, 2, 3, '#1f5a3a')
      R(g, 4, 7.5, 6, 7, '#f0b030')
      R(g, 5, 9, 1, 4.5, '#ffd978')
      R(g, 7.5, 9, 1, 4.5, '#ffd978')
      R(g, 3.5, 6, 7, 2.5, '#fffaf0')
      R(g, 4, 8.5, 1.5, 1, '#fffaf0')
    },
  },
  farm: {
    word: 'MILCH',
    paper: '#8fd0ee',
    ink: '#1d3f78',
    draw(g) {
      R(g, 0, 13, W, 3, '#62b04a')
      R(g, 3, 8, 7, 4, '#fbfbf7')
      R(g, 4, 8, 2, 2, '#2b2a30')
      R(g, 7, 9.5, 2, 2, '#2b2a30')
      R(g, 9, 6.5, 3, 3, '#fbfbf7')
      R(g, 10.5, 8, 2, 1.5, '#f0a8a8')
      R(g, 10.5, 7, 0.5, 0.5, '#2b2a30')
      for (const x of [3, 5, 7.5, 9]) R(g, x, 12, 1, 2, '#fbfbf7')
      R(g, 6, 12, 1.5, 0.5, '#f0a8a8')
    },
  },
  mill: {
    word: 'MÜHLE',
    paper: '#f4e3bf',
    ink: '#5f3420',
    draw(g) {
      R(g, 0, 13.5, W, 2.5, '#3f8fc4')
      disc(g, 7, 10.5, 4, 4, '#7a4a2a')
      disc(g, 7, 10.5, 2.5, 2.5, '#f4e3bf')
      R(g, 6.5, 6.5, 1, 8, '#7a4a2a')
      R(g, 3, 10, 8, 1, '#7a4a2a')
      R(g, 2, 14, 3, 0.5, '#d8f0fa')
      R(g, 8, 15, 4, 0.5, '#d8f0fa')
    },
  },
  train: {
    word: 'BAHN',
    paper: '#ffd23c',
    ink: '#26242c',
    draw(g) {
      R(g, 3, 6.5, 8, 7, '#c8322c')
      R(g, 4, 7.5, 6, 2.5, '#cfeaf4')
      R(g, 6.5, 7.5, 1, 2.5, '#c8322c')
      R(g, 4, 11.5, 1.5, 1, '#fffbe6')
      R(g, 8.5, 11.5, 1.5, 1, '#fffbe6')
      line(g, 4, 13.5, 2, 15, 0.5, '#26242c')
      line(g, 9.5, 13.5, 11.5, 15, 0.5, '#26242c')
      R(g, 2.5, 14.5, 9, 0.5, '#26242c')
    },
  },
  football: {
    word: 'KICKEN',
    paper: '#4a9a45',
    ink: '#ffffff',
    draw(g) {
      R(g, 0, 13, W, 0.5, '#d8f0cc')
      disc(g, 7, 10, 4, 4, '#ffffff')
      disc(g, 7, 10, 1.5, 1.5, '#26242c')
      for (const [x, y] of [
        [6.5, 6],
        [3.5, 8.5],
        [9.5, 8.5],
        [4.5, 12],
        [8.5, 12],
      ])
        R(g, x, y, 1, 1, '#26242c')
    },
  },
  boats: {
    word: 'BOOTE',
    paper: '#bfe6f5',
    ink: '#14506e',
    seasons: ['fruehling', 'sommer', 'herbst'],
    draw(g) {
      R(g, 0, 13, W, 3, '#2f86ba')
      R(g, 6.5, 5.5, 0.5, 6.5, '#5f3c28')
      for (let i = 0; i < 5; i++) R(g, 7.5, 6 + i, 0.5 + i * 0.75, 1, '#fffaf0')
      for (let i = 0; i < 4; i++)
        R(g, 5.5 - i * 0.5, 7 + i, 0.5 + i * 0.5, 1, '#e8604a')
      R(g, 2.5, 12, 9, 1, '#a8683a')
      R(g, 3.5, 13, 7, 1, '#8a5230')
    },
  },
  flowers: {
    word: 'BLUMEN',
    paper: '#fff6f8',
    ink: '#b0336a',
    seasons: ['fruehling', 'sommer'],
    draw(g) {
      for (const [x, y, c] of [
        [3.5, 9, '#f0c020'],
        [10.5, 9, '#8a5ac8'],
        [7, 7.5, '#e8447a'],
      ] as [number, number, string][]) {
        line(g, x, y, 7, 15, 0.5, '#4d9a3c')
        disc(g, x, y, 2, 2, c)
        R(g, x - 0.5, y - 0.5, 1, 1, '#fff6c0')
      }
      R(g, 5.5, 13, 3, 1, '#b0336a')
    },
  },
  swimming: {
    word: 'BADEN',
    paper: '#ffe27a',
    ink: '#d2432f',
    seasons: ['sommer'],
    draw(g) {
      disc(g, 10.5, 7.5, 1.5, 1.5, '#ff9a3c')
      R(g, 0, 12, W, 4, '#3aa0d0')
      disc(g, 6, 11.5, 3.5, 2.5, '#fffaf0')
      disc(g, 6, 11.5, 1.5, 1, '#3aa0d0')
      for (const [x, y] of [
        [3, 11],
        [8, 11],
        [5.5, 9],
        [5.5, 13],
      ])
        R(g, x, y, 1.5, 1, '#d2432f')
      R(g, 9.5, 13.5, 3, 0.5, '#d8f0fa')
    },
  },
  pumpkins: {
    word: 'KÜRBIS',
    paper: '#3c2a4a',
    ink: '#ffb347',
    seasons: ['herbst'],
    draw(g) {
      disc(g, 4.5, 11, 3, 3.5, '#d9701c')
      disc(g, 9.5, 11, 3, 3.5, '#d9701c')
      disc(g, 7, 11, 2.5, 4, '#f08a2c')
      R(g, 6.5, 5.5, 1, 2, '#62b04a')
      R(g, 6, 8.5, 1, 2, '#ffb060')
    },
  },
  sledging: {
    word: 'RODELN',
    paper: '#2f6fb0',
    ink: '#ffffff',
    seasons: ['winter'],
    draw(g) {
      for (let x = 0; x < W; x += 0.5)
        R(g, x, 9.5 + x * 0.35, 0.5, H - 9.5 - x * 0.35, '#f4f9fe')
      line(g, 3, 9.5, 10, 12, 1, '#a8683a')
      R(g, 5, 6.5, 2, 3.5, '#d9402f')
      R(g, 7, 8, 1.5, 1, '#d9402f')
      R(g, 5, 5.5, 2, 1, '#f4c8a0')
      for (const [x, y] of [
        [2, 6],
        [10, 7],
        [12, 9],
      ])
        R(g, x, y, 0.5, 0.5, '#ffffff')
    },
  },
  cocoa: {
    word: 'KAKAO',
    paper: '#f7dcc0',
    ink: '#6a3820',
    seasons: ['winter', 'kahl'],
    draw(g) {
      R(g, 9, 10, 2.5, 3, '#c8322c')
      R(g, 9, 11, 1.5, 1, '#f7dcc0')
      R(g, 3.5, 9, 6, 5.5, '#c8322c')
      R(g, 4, 9, 5, 1, '#5a2e1a')
      R(g, 5, 8.5, 1.5, 1, '#fffaf0')
      R(g, 4, 11.5, 5, 0.5, '#fffaf0')
      for (const x of [5, 7.5]) {
        R(g, x, 6, 0.5, 1, '#a88a78')
        R(g, x + 0.5, 7, 0.5, 1, '#a88a78')
      }
    },
  },
}

/** What is advertised in a season, always in the same order. */
export const inSeason = (season: SeasonName) =>
  Object.keys(POSTERS).filter(
    (name) => POSTERS[name].seasons?.includes(season) ?? true,
  )

/** The printed board. */
function board(name: string, snow: boolean): Canvas {
  const { word, paper, ink, draw } = POSTERS[name],
    [c, g] = mk(W, H)
  R(g, 0, 0, W, H, paper)
  draw(g)
  text(g, word, (W - wide(word, 0.5)) / 2, 1.5, ink, 0.5)
  if (snow) R(g, 0, 0, W, 1, '#ffffff')
  return outline(c, '#2f2a20')
}

/** Hangs a poster on the picture of a street lamp; `decorate` adds to the lamp. */
export function withPoster(
  lamp: Canvas,
  name: string,
  snow: boolean,
  decorate?: (lamp: Canvas, hang: (g: Ctx, mid: number) => void) => Sprite,
): Sprite {
  const hang = (g: Ctx, mid: number) =>
    put(
      g,
      board(name, snow),
      mid - W / 2 - 1,
      (decorate ? BELOW_STAR : TOP) - 1,
    )
  if (decorate) return decorate(lamp, hang)
  const mid = 10,
    [c, g] = mk(mid * 2, lamp.h)
  put(g, lamp, mid - lamp.w / 2, 0)
  hang(g, mid)
  return { c, dx: mid }
}

/**
 * The places of the lamps that carry a poster, the same in every game. Only lamps
 * whose poster does not hang over a street come into question.
 */
export function posterPlaces(map: Pick<GameMap, 'world' | 'edge'>): Point[] {
  const places: Point[] = []
  for (const [kind, x, y] of map.world.things)
    if (
      kind === 'street_lamp' &&
      hash(x * 10, y * 10, 405) < SHARE &&
      places.every(([a, b]) => Math.hypot(a - x, b - y) >= APART) &&
      clear(map, x * M, y * M)
    )
      places.push([x, y])
  return places
}

/** What hangs at each place in a season, with the same posters far from each other. */
export function postersIn(
  season: SeasonName,
  places: readonly Point[],
  /** Here nobody advertises beer. */
  school?: Point,
): Map<string, string> {
  const hung = inSeason(season).map((name) => ({ name, at: [] as Point[] })),
    out = new Map<string, string>()
  for (const [x, y] of places) {
    let best = hung[0],
      far = -1
    for (const each of hung) {
      if (
        each.name === 'brewery' &&
        school &&
        Math.hypot(school[0] - x, school[1] - y) < 120
      )
        continue
      const near = Math.min(
        ...each.at.map(([a, b]) => Math.hypot(a - x, b - y)),
      )
      if (near > far) [best, far] = [each, near]
    }
    best.at.push([x, y])
    out.set(`${x},${y}`, best.name)
  }
  return out
}

/** Is there no street behind the board, wherever it hangs on the lamp? */
function clear(map: Pick<GameMap, 'edge'>, x: number, y: number) {
  for (let up = LAMP - BELOW_STAR - H; up <= LAMP - TOP; up += 3)
    for (let aside = -W / 2; aside <= W / 2; aside += W / 4)
      if (map.edge(1, x + aside, y - up) < 1) return false
  return true
}
