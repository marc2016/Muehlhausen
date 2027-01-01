import type { Canvas } from './art'
import { DOOR } from './interior'
import { fits } from './player'
import {
  balls,
  bar,
  barShelf,
  bench,
  fireplace,
  footballTable,
  jukebox,
  rack,
  stool,
  table,
} from './pubArt'
import {
  amphorae,
  counter,
  oliveTree,
  tavernaTable,
  wineShelf,
} from './tavernaArt'

/**
 * The pub in the old barn and the bowling alley in its cellar, and the Greek restaurant,
 * which has the same plan. All sizes are in units.
 */

/** What can be done at a place in the pub. */
export type PubSpot = 'bar' | 'lane'

interface Stand {
  draw(): Canvas
  /** Its left edge, its foot, its width with the outline and how much floor it takes. */
  x: number
  y: number
  w: number
  d: number
}

/** A place where a villager sits or stands. */
export interface Seat {
  /** The point between the feet. */
  x: number
  y: number
  side: 0 | 1 | 2 | 3
  /** In front of or behind what it is drawn, if not by its feet. */
  depth?: number
  sits: boolean
}

/** Where the ball runs: the middle of the lane and half its width. */
export interface Alley {
  x: number
  half: number
}

/** From here on the floor belongs to the lanes. */
export const FOUL = 112
/** Half the width in which one can go up or down the stairs. */
const STEPS = 10
/** From so many units away one reaches the bar. */
const REACH = 12

const TABLES: [x: number, y: number, on: 'cards' | 'food' | 'beer'][] = [
  [34, 104, 'cards'],
  [184, 108, 'food'],
  [34, 142, 'beer'],
]

const DINNERS: [x: number, y: number, on: 'salad' | 'gyros' | 'wine'][] = [
  [34, 74, 'wine'],
  [34, 116, 'salad'],
  [200, 86, 'gyros'],
  [184, 128, 'salad'],
]

export class Pub {
  readonly level: 0 | -1
  readonly greek: boolean
  readonly w: number
  readonly h: number
  /** The middle of the door; the cellar has none. */
  readonly door: number | null
  /** The middle of the stairs in the back wall; the restaurant has none. */
  readonly stairs: number
  readonly stands: Stand[]
  readonly seats: Seat[]
  readonly alleys: Alley[]
  readonly name: string

  constructor(level: 0 | -1, greek = false) {
    this.level = level
    this.greek = greek
    this.stairs = greek ? NaN : 20
    const cellar = level === -1
    this.name = greek
      ? 'Griechisches Restaurant'
      : cellar
        ? 'Keller mit Kegelbahn'
        : 'Kneipe'
    this.w = cellar ? 228 : 270
    this.h = cellar ? 160 : 150
    this.door = cellar ? null : 130
    this.alleys = cellar
      ? [
          { x: 104, half: 25 },
          { x: 190, half: 25 },
        ]
      : []
    this.stands = cellar
      ? [
          { x: 139, y: 138, w: 16, d: 20, draw: balls },
          { x: 6, y: 70, w: 32, d: 8, draw: bench },
          { x: 6, y: 112, w: 32, d: 8, draw: bench },
          { x: 42, y: 14, w: 26, d: 10, draw: rack },
        ]
      : [
          { x: 44, y: 14, w: 36, d: 12, draw: fireplace },
          { x: 92, y: 12, w: 106, d: 10, draw: barShelf },
          { x: 92, y: 54, w: 106, d: 14, draw: bar },
          { x: 206, y: 14, w: 26, d: 11, draw: jukebox },
          { x: 210, y: 145, w: 46, d: 17, draw: footballTable },
          ...[100, 124, 182].map((x) => ({
            x,
            y: 66,
            w: 12,
            d: 5,
            draw: stool,
          })),
          ...TABLES.map(([x, y, on]) => ({
            x,
            y,
            w: 38,
            d: 12,
            draw: () => table(on),
          })),
        ]
    this.seats = cellar
      ? [{ x: 22, y: 111, side: 2, sits: true, depth: 112.5 }]
      : [
          // At the bar
          { x: 106, y: 67, side: 3, sits: false },
          // The regulars' table
          { x: 24, y: 101, side: 2, sits: true },
          { x: 82, y: 101, side: 1, sits: true },
          { x: 53, y: 93, side: 0, sits: true },
          // The table with the food
          { x: 174, y: 105, side: 2, sits: true },
          { x: 232, y: 105, side: 1, sits: true },
          // The small table beside the door
          { x: 24, y: 139, side: 2, sits: true },
        ]
    if (!greek) return
    this.stands = [
      { x: 92, y: 12, w: 106, d: 10, draw: wineShelf },
      { x: 92, y: 54, w: 106, d: 14, draw: counter },
      { x: 6, y: 16, w: 24, d: 9, draw: oliveTree },
      { x: 238, y: 16, w: 24, d: 9, draw: amphorae },
      { x: 240, y: 146, w: 24, d: 9, draw: oliveTree },
      ...DINNERS.map(([x, y, on]) => ({
        x,
        y,
        w: 38,
        d: 12,
        draw: () => tavernaTable(on),
      })),
    ]
    this.seats = DINNERS.flatMap(([x, y], n) =>
      // At one of the tables only one chair is taken, so that it does not look too full.
      [
        { x: x - 10, y: y - 3, side: 2 as const, sits: true },
        { x: x + 48, y: y - 3, side: 1 as const, sits: true },
      ].slice(n ? 0 : 1),
    )
  }

  /** Behind the bar. */
  readonly host = { x: 158, y: 36 }

  blocked(x: number, y: number): boolean {
    const { door, h, w, alleys } = this
    if (y >= h) return door === null || Math.abs(x - door) > DOOR || y > h + 12
    if (y < 0) return y < -12 || !this.onStairs(x, y)
    if (x < 0 || x >= w) return true
    // Nobody walks behind the bar or on the lanes.
    if (!alleys.length && x >= 92 && x < 198 && y < 42) return true
    if (alleys.length && y < FOUL + 2 && x >= 76) return true
    return (
      this.stands.some(
        (s) => x >= s.x && x < s.x + s.w && y >= s.y - s.d && y < s.y,
      ) ||
      this.seats.some((s) => Math.abs(s.x - x) < 7 && y > s.y - 7 && y <= s.y)
    )
  }

  /** Has somebody at this point walked into the stairs? */
  onStairs(x: number, y: number): boolean {
    return y < 0 && Math.abs(x - this.stairs) <= STEPS
  }

  /** Where one comes out of the stairs: in front of them, where there is room. */
  get landing(): number {
    let y = 14
    while (!fits(this, this.stairs, y)) y++
    return y
  }

  /** What the player can reach. */
  reach(x: number, y: number): PubSpot | null {
    if (this.level === 0)
      return x > 88 && x < 202 && y >= 54 && y < 54 + REACH + 6 ? 'bar' : null
    return y >= FOUL && this.alleyAt(x) ? 'lane' : null
  }

  /** The lane at whose end one stands. */
  alleyAt(x: number): Alley | undefined {
    return this.alleys.find((a) => Math.abs(a.x - x) <= a.half + 4)
  }
}
