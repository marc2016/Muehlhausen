import type { Stage } from '../marks/marks'
import type { Canvas, SeasonName } from './art'
import type { Cast } from './cast'
import { CHUNK, type Flat, type GameMap, type World } from './map'
import type { Surface } from './squares'
import { standing } from './standing'
import type { Trading } from './weekly'

/** From this step of the zoom on, what stands on the ground is drawn in large pieces. */
export const WIDE = 4

/** The ground itself, the shadows on it, or what stands there. */
export type Layer = 'ground' | 'shade' | 'standing'

/** A square of the village at one step of the zoom. */
export interface Piece {
  layer: Layer
  /** Its place, counted in pieces of this size. */
  u: number
  v: number
  coarse: number
  /** Shows also what changes by itself, as in one moment; the game draws that on its own. */
  still?: boolean
}

/** The side of a piece in units: wide views need fewer, larger ones. */
export const spanOf = (coarse: number) => CHUNK * Math.max(1, coarse / 2)

export function paint(
  map: GameMap,
  { layer, u, v, coarse, still }: Piece,
): Canvas {
  const span = spanOf(coarse)
  return layer === 'ground'
    ? map.ground(u * span, v * span, span, coarse)
    : layer === 'shade'
      ? map.shade(u * span, v * span, span, coarse)
      : standing(map, u * span, v * span, span, coarse, still)
}

/** How the village looks now. */
export interface Dress {
  season: SeasonName
  advent: boolean
  thaw: boolean
  /** Are the windows of the houses lit? */
  lit: boolean
  /** The time by which they go on and off, see `GameMap.setNight`. */
  at?: number
  /** Where the shadows fall; without it there are none. */
  cast?: Cast
}

/** What has become of the trees that were felled, by their place in metres. */
export type Stages = ReadonlyMap<string, Stage>

/** The walls of the houses that were painted, by the number of the house. */
export type Walls = ReadonlyMap<number, string>

/** What the game tells the worker. */
export type Order =
  | {
      world: World
      images: Surface
      dress: Dress
      stages: Stages
      walls: Walls
      trading: Trading
    }
  | { trading: Trading }
  | { walls: Walls }
  | { stages: Stages }
  | { dress: Dress }
  | { id: number; piece: Piece }
  | { id: number; building: number; coarse: number }
  | { survey: true }

/** What the worker answers. */
export interface Painted {
  id: number
  width: number
  pixels: ArrayBuffer
}

/** The whole village from above: what a wide view shows at first, and the mini map. */
export interface Survey {
  season: SeasonName
  plain: Flat
  sheet: Flat
}

/** The picture of one building, as `GameMap.building` makes it, reduced for a wide view. */
export interface PaintedBuilding extends Painted {
  building: number
  height: number
  /** Its size in units, and how far it reaches over its ground to the left. */
  w: number
  h: number
  ov: number
}
