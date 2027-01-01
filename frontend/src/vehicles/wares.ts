import { hash } from '../map/art'
import type { Model, Tones } from './model'
import { model } from './parts'

const { abs, hypot } = Math
/** As in map.ts, which needs this file itself. */
const M = 8

/** What forklifts carry. New ones go to the end, because their places are told and kept. */
export const WARES = [
  'boxes',
  'pallets',
  'crates_blue',
  'crates_green',
  'mesh',
  'container_blue',
  'container_red',
  'container_green',
  'container_orange',
  'container_white',
  'bale_straw',
  'bale_hay',
  'bale_wrapped',
] as const
export type Ware = (typeof WARES)[number]
export const isContainer = (ware: number) =>
  !!WARES[ware]?.startsWith('container')
export const isBale = (ware: number) => !!WARES[ware]?.startsWith('bale')
/** Only what is alike is put on each other. */
export const alike = (a: number, b: number) =>
  isContainer(a) === isContainer(b) && isBale(a) === isBale(b)

/** One of them as it stands on the ground: along the fork and across it. */
export interface Measure {
  length: number
  width: number
  high: number
}
const PALLET: Measure = { length: 14, width: 16, high: 13.5 },
  // As high as a pallet, so that a fork goes up by the same steps.
  BALE: Measure = { length: 14, width: 14, high: 13.5 },
  CONTAINER: Measure = { length: 19, width: 48, high: 21 }
export const measure = (ware: number) =>
  isContainer(ware) ? CONTAINER : isBale(ware) ? BALE : PALLET

const HULLS: Record<string, Tones> = {
  blue: ['#5b8fd0', '#3a68a8', '#294a7c'],
  red: ['#e0685a', '#b8402f', '#842a1f'],
  green: ['#6fae7c', '#47805a', '#315c40'],
  orange: ['#ffab5c', '#e07f2c', '#a65a1a'],
  white: ['#fbfbf8', '#dcdfe2', '#a9aeb6'],
}
const TUBS: Record<string, Tones> = {
  blue: ['#8cc4ea', '#5a94c8', '#3c6c9c'],
  green: ['#a4dcb4', '#68ac80', '#44805a'],
}
const FILM: Record<string, Tones> = {
  film: ['#ffffff', '#e6e8e2', '#b9c2b6'],
  fold: ['#dfe3da', '#c4cbc0', '#97a293'],
}
/** The colours of a ware that it does not share with others. */
export function wareTones(ware: number): Record<string, Tones> {
  if (WARES[ware] === 'bale_wrapped') return FILM
  const colour = WARES[ware]?.split('_')[1],
    hull = HULLS[colour],
    tub = TUBS[colour]
  return isContainer(ware)
    ? { hull, rib: [hull[1], hull[2], hull[2]] }
    : tub
      ? { tub, brim: [tub[0], tub[0], tub[1]] }
      : {}
}

/** What is at a place of a ware, `h` above its foot and seen from its middle. */
export function wareAt(
  ware: number,
  x: number,
  y: number,
  h: number,
): string | undefined {
  const { length, width, high } = measure(ware),
    a = abs(x),
    b = abs(y)
  if (h < 0 || h >= high || a > length / 2 || b > width / 2) return undefined
  if (isContainer(ware)) {
    const edge = [a > length / 2 - 1, b > width / 2 - 1, h < 1.2 || h > 19.8]
    if (edge.filter(Boolean).length > 1) return 'rib'
    // The doors at one end, with their bars
    if (y > width / 2 - 1)
      return a < 0.4 || abs(a - 4) < 0.5 ? 'chrome' : 'hull'
    if (h > 19.8) return (y + 48) % 4 < 1 ? 'rib' : 'hull'
    return (y + 48) % 3 < 1.1 ? 'rib' : 'hull'
  }
  const name = WARES[ware]
  if (isBale(ware)) {
    // It lies as it was rolled, and the fork takes it at one end.
    const r = hypot(y, h - high / 2)
    if (r >= 6.7) return undefined
    const wound = ((r * 1.2) | 0) % 2 > 0
    if (name === 'bale_wrapped')
      return (a > 6.4 ? wound : a % 3.5 < 0.6) ? 'fold' : 'film'
    return (a > 6.4 ? wound : r > 5.8 && a % 3 < 0.6)
      ? 'husk'
      : name === 'bale_hay'
        ? 'grass'
        : 'straw'
  }
  if (name === 'pallets') {
    // Six empty ones
    const k = h % 2.25
    return k > 1.5 || ((a > 5 || a < 1.2) && (b > 6 || b < 1.2))
      ? k > 1.5 && (x + 20) % 3 > 2.5
        ? 'log'
        : 'wood'
      : undefined
  }
  if (h < 2.2)
    return h > 1.5 || h < 0.5 || b > 6.6 || b < 1 ? 'wood' : undefined
  if (name === 'mesh') {
    if (
      (a > 6.3 || b > 7.3) &&
      ((x + 20) % 2.5 < 0.6 || (y + 20) % 2.5 < 0.6 || (h + 1) % 3 < 0.6)
    )
      return 'steel'
    if (a > 6.3 || b > 7.3) return h < 9 ? 'shade' : undefined
    return h < 9
      ? hash(x >> 1, y >> 1, 3) < 0.5
        ? 'rear'
        : 'leather'
      : undefined
  }
  if (a > 6.5 || b > 7.5) return undefined
  if (name === 'boxes') {
    const seam = a < 0.3 || b < 0.3 || abs(h - 7.7) < 0.3
    return seam ? 'log' : x > 0 === y > 0 ? 'leather' : 'grain'
  }
  // Two layers of tubs
  const layer = (h - 2.2) % 5.6
  if (layer > 4.6) return a < 0.4 || b < 0.4 ? undefined : 'brim'
  return a < 0.4 || b < 0.4 ? 'black' : 'tub'
}

const models = new Map<number, Model>()
/** A ware that stands alone. */
export function wareModel(ware: number): Model {
  let made = models.get(ware)
  if (!made) {
    const { length, width, high } = measure(ware)
    made = model(length, width, Math.ceil(high), (x, y, z) =>
      wareAt(ware, x, y, z),
    )
    models.set(ware, made)
  }
  return made
}

/** What stands on a trailer has colours of its own, as several wares share it. */
const OWN = ['tub', 'brim', 'film', 'fold']
export const loadedAt = (ware: number, x: number, y: number, h: number) => {
  const part = wareAt(ware, x, y, h)
  return part && OWN.includes(part) ? `${part}${ware}` : part
}
export const LOADED_TONES: Record<string, Tones> = Object.fromEntries(
  WARES.flatMap((_, ware) =>
    Object.entries(wareTones(ware)).map(([part, tones]) => [
      `${part}${ware}`,
      tones,
    ]),
  ),
)

/** Where one of them stands. */
export interface Piece {
  ware: number
  x: number
  y: number
  /** Eighths of half a turn, because both ends look alike. */
  turn: number
  /** So many were below it when it was set down. */
  level: number
}
export const TURNS = 8
export const LEVELS = 3
/** The angle from which a fork reaches into it. */
export const angleOf = (piece: Pick<Piece, 'turn'>) =>
  (piece.turn * Math.PI) / TURNS
export const turnOf = (angle: number) =>
  ((Math.round((angle / Math.PI) * TURNS) % TURNS) + TURNS) % TURNS

/**
 * One number says what it is, how it is turned and how high it stands. The wares are
 * numbered in tens, so that the numbers that are kept stay true when there are more.
 */
const TEN = 10
const BLOCK = TEN * TURNS * LEVELS
export const cargoSort = ({ ware, turn, level }: Omit<Piece, 'x' | 'y'>) =>
  Math.floor(ware / TEN) * BLOCK + (level * TURNS + turn) * TEN + (ware % TEN)
export function cargoOf(sort: number): Omit<Piece, 'x' | 'y'> | null {
  const rest = Math.floor((sort % BLOCK) / TEN),
    ware = Math.floor(sort / BLOCK) * TEN + (sort % TEN)
  return WARES[ware]
    ? { ware, turn: rest % TURNS, level: Math.floor(rest / TURNS) }
    : null
}

/** The things of the map that forklifts can move, and how many pieces each of them is. */
const STOCK: Record<string, { wares: Ware[]; apart: number; high?: number[] }> =
  {
    pallet_stack: { wares: ['boxes', 'pallets', 'boxes'], apart: 16.5 },
    crates_blue: { wares: Array(3).fill('crates_blue'), apart: 16.5 },
    crates_green: { wares: Array(3).fill('crates_green'), apart: 16.5 },
    mesh_boxes: { wares: Array(3).fill('mesh'), apart: 16.5 },
    wrapped_bales: {
      wares: Array(3).fill('bale_wrapped'),
      apart: 14.5,
      high: [2, 2, 1],
    },
    straw_bales: {
      wares: Array(2).fill('bale_straw'),
      apart: 14.5,
      high: [2, 1],
    },
    ...Object.fromEntries(
      Object.keys(HULLS).map((colour) => {
        const name = `container_${colour}` as Ware
        return [name, { wares: [name, name], apart: 49 }]
      }),
    ),
  }
/** Are they drawn as pieces or as vehicles, not as a part of the map? */
export const isMovable = (kind: string) =>
  kind === 'forklift' || Object.hasOwn(STOCK, kind)

/** What lies ready for the telescopic loaders, in metres: on their field and on the dairy farm. */
export const FOR_LOADERS: [string, number, number][] = [
  ['straw_bales', 1174, 781],
  ['straw_bales', 1180, 781],
  ['wrapped_bales', 1177, 776],
  ['pallet_stack', 909.5, 588],
]

/** Every piece where it is in the beginning, the same in every game. */
export function stock(
  things: readonly (readonly [string, number, number, ...unknown[]])[],
): Piece[] {
  return things.flatMap(([kind, u, v]) => {
    const {
      wares,
      apart,
      high: levels,
    } = STOCK[kind] ?? { wares: [], apart: 0 }
    return wares.flatMap((name, i): Piece[] => {
      const ware = WARES.indexOf(name),
        piece: Piece = {
          ware,
          x: Math.round(u * M + (i - (wares.length - 1) / 2) * apart),
          y: Math.round(v * M - measure(ware).length / 2),
          turn: TURNS / 2,
          level: 0,
        },
        high = levels
          ? levels[i] > 1
          : !isContainer(ware) && hash(piece.x, piece.y, 71) < 0.4
      return high ? [piece, { ...piece, level: 1 }] : [piece]
    })
  })
}
