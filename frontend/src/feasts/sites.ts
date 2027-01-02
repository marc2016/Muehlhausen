import type { Seat } from '../map/bench'
import type { FeastName, SiteName } from './feasts'

// What stands where at each feast. All places are metres on the map.

const M = 8

/** What a stall sells, by the name of its shelf in `play/goods.ts`. */
export type StallName = 'grill' | 'drinks' | 'sweets'
export type PieceKind =
  | StallName
  | 'table'
  | 'band'
  | 'fire'
  | 'maypole'
  | 'castle'
  | 'lights'
  | 'fir'
  | 'banner'

/** One thing at a feast; `x` and `y` are the middle of its foot. */
export interface Piece {
  kind: PieceKind
  x: number
  y: number
  /** How wide a chain of lights or a banner is. */
  wide?: number
}

type Row = readonly [kind: PieceKind, x: number, y: number, wide?: number]

// The west of the yard stays free, as the fire engine leaves that way, and the fence
// of the sports ground bounds it in the east.
const FIRE_STATION: Row[] = [
  ['grill', 156, 656.5],
  ['drinks', 163.4, 656.5],
  ['table', 156, 661.5],
  ['lights', 156, 659, 8.5],
]
const FAIRGROUND: Row[] = [
  ['grill', 306, 662],
  ['drinks', 314, 662],
  ['sweets', 322, 662],
  ['band', 332.5, 662],
  ['table', 306, 666],
  ['table', 314.5, 666],
  ['table', 306, 670],
  ['table', 314.5, 670],
  ['lights', 310.5, 664, 18],
  ['lights', 332.5, 669.5, 14],
  ['banner', 297, 665, 9],
]
const LAYOUTS: Record<FeastName, readonly Row[]> = {
  knut: [...FIRE_STATION, ['table', 156, 665.6], ['fire', 165, 666]],
  easterFire: [...FIRE_STATION, ['table', 156, 665.6], ['fire', 165, 666]],
  may: [...FAIRGROUND, ['maypole', 343, 666]],
  barbecue: [...FIRE_STATION, ['table', 170.3, 668.2], ['castle', 163, 666]],
  summer: [...FAIRGROUND, ['castle', 344.5, 667]],
  christmas: [
    ['drinks', 845.4, 818.6],
    ['sweets', 853.5, 818.5],
    ['grill', 861, 817.3],
    ['band', 837.7, 820.6],
    ['table', 820.2, 822],
    ['table', 828.5, 822],
    ['fir', 849.4, 816.6],
    ['fir', 829.6, 818.6],
    ['lights', 823.8, 818.7, 13],
  ],
}

/** Where posters say that it is; the player is led there. */
export const MIDDLE: Record<SiteName, readonly [number, number]> = {
  fireStation: [158, 660],
  fairground: [322, 666],
  stream: [850, 821],
}

export const layoutOf = (feast: FeastName): Piece[] =>
  LAYOUTS[feast].map(([kind, x, y, wide]) => ({
    kind,
    x: x * M,
    y: y * M,
    ...(wide && { wide: wide * M }),
  }))

/** A rectangle in which nobody can walk, in units. */
export interface Rect {
  left: number
  top: number
  right: number
  bottom: number
}

/** Half the width, and from where to where around its foot somebody is stopped. */
const SOLID: Partial<Record<PieceKind, readonly [number, number, number]>> = {
  grill: [28, -10, 0],
  drinks: [28, -10, 0],
  sweets: [28, -10, 0],
  // With both of its benches
  table: [25, -16, 8],
  band: [32, -24, 0],
  fire: [17, -14, 4],
  maypole: [4, -4, 0],
  castle: [33, -36, 0],
  fir: [4, -5, 0],
}

export function solidsOf({ kind, x, y, wide = 0 }: Piece): Rect[] {
  const post = (at: number) => ({
    left: at - 2,
    right: at + 2,
    top: y - 3,
    bottom: y,
  })
  if (kind === 'lights' || kind === 'banner')
    return [post(x - wide / 2), post(x + wide / 2)]
  const [half, top, bottom] = SOLID[kind]!
  return [{ left: x - half, right: x + half, top: y + top, bottom: y + bottom }]
}

/** How far behind the table those sit who can be seen, and where they come from. */
const BENCH = -10
const BEHIND = -19
/** On the bench behind each table there is room for three. */
export const seatsOf = ({ kind, x, y }: Piece): Seat[] =>
  kind === 'table'
    ? [-15, 0, 15].map((dx) => ({ x: x + dx, y: y + BENCH }))
    : []
/** Where somebody stands before they sit down. */
export const behind = ({ x, y }: Seat): Seat => ({
  x,
  y: y - BENCH + BEHIND,
})

/** What guests do at a place. */
export type Doing = 'sit' | 'queue' | 'watch' | 'dance' | 'chat' | 'hop'
/** A place for a guest, who looks towards `to`. */
export interface Post extends Seat {
  doing: Doing
  to: Seat
  /** Where the row of a seat ends. */
  aisle?: number
  /** Only children use it. */
  kids?: true
}

/** Where guests find something to do around a thing. */
export function postsOf(piece: Piece): Post[] {
  const { kind, x, y } = piece,
    at = (doing: Doing, dx: number, dy: number, tx = 0, ty = 0): Post => ({
      doing,
      x: x + dx,
      y: y + dy,
      to: { x: x + tx, y: y + ty },
    })
  switch (kind) {
    case 'table':
      return [
        ...seatsOf(piece).map((seat): Post => ({
          ...seat,
          doing: 'sit',
          aisle: x + 34,
          to: { x: seat.x, y: y + 10 },
        })),
        at('chat', 36, -8, 0, -8),
      ]
    case 'grill':
    case 'drinks':
    case 'sweets':
      // In the middle there is room for the player.
      return [at('queue', -18, 10, -18), at('queue', 18, 11, 18)]
    case 'band':
      return [-30, -10, 10, 30].flatMap((dx, i) => [
        at('dance', dx, 20 + (i % 2) * 8, dx / 2),
        ...(i % 3 ? [] : [at('watch', dx * 1.1, 42, dx / 2)]),
      ])
    case 'fire':
      return [
        at('watch', -36, 2),
        at('watch', -28, 20),
        at('watch', 0, 30),
        at('watch', 28, 20),
        at('watch', 38, 0),
      ]
    case 'maypole':
      return [
        at('dance', -20, -4),
        at('dance', 20, -4),
        at('dance', -14, 14),
        at('dance', 14, 14),
      ]
    default:
      return []
  }
}

export const isStall = (kind: PieceKind): kind is StallName =>
  kind === 'grill' || kind === 'drinks' || kind === 'sweets'
