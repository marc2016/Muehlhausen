import {
  wintry,
  ofYear,
  mix,
  type SeasonName,
  type YearSeason,
} from '../map/art'
import type { Moment } from '../map/calendar'

// What the title shows, by the size of the screen, the season and the time.

/** The logo, the board below it and the texts need this height, in pixels of the title. */
const SIGN = 170
/** So high are the houses with the street, in pixels of the art. */
const VILLAGE = 240

/**
 * How many pixels of the screen one of the art gets: as many as leave the logo
 * free, but always fewer than one of the logo, which is drawn for larger ones.
 */
export function artZoom(height: number, title: number): number {
  const most = Math.max(1, Math.round(title * 0.67)),
    room = (height - SIGN * title) / VILLAGE
  return Math.max(1, Math.min(most, Math.round(room)))
}

export interface Sky {
  top: string
  horizon: string
}
const DAY: Record<YearSeason, Sky> = {
  fruehling: { top: '#5fb6e6', horizon: '#d3f0f5' },
  sommer: { top: '#48a6e2', horizon: '#c4ebf5' },
  herbst: { top: '#74abcf', horizon: '#f1e4cb' },
  winter: { top: '#86b4d6', horizon: '#eaf3f9' },
}
const DUSK: Sky = { top: '#5a659f', horizon: '#f8b47c' }
const NIGHT: Sky = { top: '#0f1740', horizon: '#33437c' }

/** The colours of the sky when the sun stands so many degrees high. */
export function skyAt(sun: number, season: SeasonName): Sky {
  const [a, b, part] =
      sun >= 0
        ? [DUSK, DAY[ofYear(season)], Math.min(1, sun / 8)]
        : [DUSK, NIGHT, Math.min(1, -sun / 8)],
    blend = (key: keyof Sky) => mix(a[key], b[key], part)
  return { top: blend('top'), horizon: blend('horizon') }
}

export type AnimalName =
  | 'dog'
  | 'cat'
  | 'cow'
  | 'horse'
  | 'stag'
  | 'doe'
  | 'fawn'
  | 'hare'
  | 'squirrel'
  | 'mouse'

/** Who may cross the meadow. At night the farm animals are in their stables. */
export function animalsOf(season: SeasonName, night: number): AnimalName[] {
  if (night > 0.5) return ['cat', 'hare', 'doe', 'stag', 'fawn', 'mouse']
  const all: AnimalName[] = ['dog', 'cow', 'cat', 'horse', 'hare', 'dog', 'doe']
  return wintry(season) ? all : [...all, 'squirrel', 'mouse', 'fawn']
}

/** How many of each are on the way on a screen of this width in pixels of the art. */
export function crowd(width: number, { night }: Pick<Moment, 'night'>) {
  const some = (one: number, least: number, most: number) =>
    Math.max(least, Math.min(most, Math.round(width / one)))
  return {
    people: night > 0.5 ? some(420, 1, 4) : some(190, 2, 9),
    animals: night > 0.5 ? some(420, 2, 4) : some(210, 3, 8),
    birds: night > 0.5 ? 0 : some(260, 2, 6),
  }
}

/** What stands along the street. */
export type Plot = 'mill' | 'farm' | 'barn' | 'tree' | 'fir' | 'square' | number

/** From the middle to each side; the numbers are houses. Repeats on wide screens. */
const RIGHT: Plot[] = ['mill', 'tree', 1, 3, 'tree', 'barn', 0, 'fir', 4]
const LEFT: Plot[] = [0, 'square', 'farm', 'tree', 2, 4, 'fir', 5, 'tree', 3]

/** The plots from left to right that fill `width`; the first one stands in the middle. */
export function street(
  width: number,
  widthOf: (plot: Plot) => number,
): { plot: Plot; x: number }[] {
  const out: { plot: Plot; x: number }[] = [],
    middle = Math.floor(width / 2)
  for (let x = middle, i = 0; x < width; i++) {
    const plot = RIGHT[i % RIGHT.length]
    out.push({ plot, x })
    x += widthOf(plot)
  }
  for (let x = middle, i = 0; x > 0; i++) {
    const plot = LEFT[i % LEFT.length]
    x -= widthOf(plot)
    out.unshift({ plot, x })
  }
  return out
}

/** Between the sign and the window below it, and to the edge of the screen. */
const GAP = 14
const EDGE = 12

/**
 * Where the sign and the window for signing in stand together. The sign slides up from
 * its place at `rest`, at least half of the way. If both do not fit, it leaves the screen for as long.
 * Both keep clear of what the notch and the home indicator take (`safe`).
 */
export function placeGate(
  height: number,
  rest: number,
  sign: number,
  panel: number,
  safe = { top: 0, bottom: 0 },
): { sign: number; panel: number } {
  const free = height - safe.top - safe.bottom,
    room = free - sign - GAP - panel
  if (room < EDGE)
    return {
      sign: -sign - EDGE,
      panel: safe.top + Math.max(EDGE, Math.round((free - panel) / 2)),
    }
  const top = safe.top + Math.round(Math.min(rest - safe.top, room) / 2)
  return { sign: top, panel: top + sign + GAP }
}
