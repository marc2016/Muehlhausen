import type { Canvas } from './art'
import { barrel, casks, counter, sack, sink, vat } from './breweryArt'
import { DOOR } from './interior'

/** The brewery in the old barn. All sizes are in units. */

/** What can be done at a place in the brewery. */
export type Spot = 'vat' | 'cellar' | 'counter'

interface Stand {
  draw(): Canvas
  /** Its left edge, its foot, its width with the outline and how much floor it takes. */
  x: number
  y: number
  w: number
  d: number
  spot?: Spot
}

/** From so many units away one reaches something. */
const REACH = 16
/** Beer on the counter: so many places, so far apart. */
const PLACES = 6
const APART = 11

export class Brewery {
  readonly w = 208
  readonly h = 128
  readonly door = 104
  readonly stands: Stand[] = [
    { x: 8, y: 26, w: 42, d: 20, spot: 'vat', draw: () => vat(false) },
    { x: 58, y: 30, w: 42, d: 20, spot: 'vat', draw: () => vat(true) },
    { x: 138, y: 22, w: 62, d: 14, spot: 'cellar', draw: casks },
    { x: 108, y: 16, w: 20, d: 10, draw: sink },
    { x: 6, y: 58, w: 19, d: 8, draw: () => sack('barley') },
    { x: 6, y: 74, w: 19, d: 8, draw: () => sack('darkMalt') },
    { x: 6, y: 90, w: 19, d: 8, draw: () => sack('hops') },
    { x: 124, y: 92, w: 76, d: 13, spot: 'counter', draw: counter },
    { x: 8, y: 122, w: 26, d: 9, draw: () => barrel() },
  ]

  blocked(x: number, y: number): boolean {
    if (y >= this.h) return Math.abs(x - this.door) > DOOR || y > this.h + 12
    if (x < 0 || x >= this.w || y < 0) return true
    return this.stands.some(
      (s) => x >= s.x && x < s.x + s.w && y >= s.y - s.d && y < s.y,
    )
  }

  /** What the player can reach. */
  reach(x: number, y: number): Spot | null {
    let best: Spot | null = null,
      near = REACH
    for (const { spot, ...s } of this.stands) {
      if (!spot) continue
      const far = Math.hypot(
        Math.max(s.x - x, 0, x - s.x - s.w),
        Math.max(s.y - s.d - y, 0, y - s.y),
      )
      if (far < near) [best, near] = [spot, far]
    }
    return best
  }

  /** Where the beers stand on the counter: their middle and their foot. */
  readonly places = Array.from({ length: PLACES }, (_, n) => ({
    x: 134 + n * APART,
    y: 78,
  }))
}

/**
 * Where on the map the beer of each place on the counter is, in units: below the roof
 * of the barn, so that nobody sees it there, and in reach of who stands at the door.
 */
export const shelfOf = (
  { x, y, w, h }: { x: number; y: number; w: number; h: number },
  n: number,
) => ({
  x: Math.round((x + w / 2) * 8 + (n - (PLACES - 1) / 2) * APART),
  y: (y + h) * 8 - 24,
})
