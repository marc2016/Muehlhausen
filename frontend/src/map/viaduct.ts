import { type Canvas, type Ctx, hash, mk, R } from './art'
import type { Point } from './map'

// The motorway on its viaducts. The deck is drawn above everything that goes on below it.

const M = 8
/** Length of a piece in units. A phone draws only those in view. */
const LONG = 256
/** From the middle of a carriageway to the edge of the deck, and the height of its face. */
const HALF = 54,
  FACE = 20

/** One piece of a deck. */
export interface Span {
  /** Left edge and top of the picture, and its lower edge without the shadow. */
  x: number
  y: number
  foot: number
  w: number
  h: number
  /** Where the whole viaduct begins and ends */
  from: number
  to: number
  /** Heights of both carriageways, for every x of the piece. */
  north: (x: number) => number
  south: (x: number) => number
}

/** The y of a line, which leads from west to east, at an x; all in units. */
const height = (line: Point[]) => (x: number) => {
  let i = 1
  while (i < line.length - 1 && line[i][0] * M < x) i++
  const [ax, ay] = line[i - 1],
    [bx, by] = line[i]
  return (ay + ((by - ay) * (x / M - ax)) / (bx - ax || 1)) * M
}

/** The decks of a viaduct, cut into pieces. */
export function spans([a, b]: [Point[], Point[]]): Span[] {
  const north = height(a),
    south = height(b),
    from = Math.round(Math.max(a[0][0], b[0][0]) * M),
    to = Math.round(Math.min(a.at(-1)![0], b.at(-1)![0]) * M),
    out: Span[] = []
  for (let x = from; x < to; x += LONG) {
    const w = Math.min(LONG, to - x),
      top = Math.min(north(x), north(x + w)) - HALF - 10,
      foot = Math.max(south(x), south(x + w)) + HALF + FACE,
      y = Math.floor(top)
    out.push({
      x,
      y,
      foot,
      w,
      h: Math.ceil(foot + 46 - y),
      from,
      to,
      north,
      south,
    })
  }
  return out
}

/** Is this place below the viaduct to which the piece belongs? */
export const below = (s: Span, x: number, y: number) =>
  x >= s.from &&
  x < s.to &&
  y > s.north(x) - HALF - 4 &&
  y < s.south(x) + HALF + FACE + 16

function rail(g: Ctx, i: number, y: number, x: number, snow: boolean) {
  R(g, i, y - 6, 1, 2.5, snow ? '#eef3f9' : '#c3c8cd')
  R(g, i, y - 4, 1, 1, '#8b9198')
  if (x % 24 < 2) R(g, i, y - 4, 1, 5, '#6f757c')
}

/** Asphalt with its lines, rails and the face of concrete, with a shadow below it. */
export function deck(s: Span, snow: boolean): Canvas {
  const [c, g] = mk(s.w, s.h),
    asphalt = snow
      ? ['#7f8a9e', '#8a95a9', '#707b90']
      : ['#5f5d66', '#68666f', '#53515a'],
    concrete = snow
      ? ['#c3cad4', '#aeb6c2', '#8f98a6']
      : ['#b9b4a8', '#a39e92', '#827d72']
  for (let i = 0; i < s.w; i++) {
    const x = s.x + i,
      up = Math.round(s.north(x) - s.y),
      low = Math.round(s.south(x) - s.y),
      end = low + HALF
    for (let j = up - HALF; j < end; j++) {
      const h = hash(x, s.y + j, 41)
      R(g, i, j, 1, 1, asphalt[h < 0.08 ? 1 : h > 0.93 ? 2 : 0])
    }
    // Two lanes and a hard shoulder on the outside, for each direction
    for (const [mid, out] of [
      [up, -1],
      [low, 1],
    ]) {
      R(g, i, mid - out * 40, 1, 1.5, '#eeeae0')
      R(g, i, mid + out * 24, 1, 2, '#eeeae0')
      if (x % 144 < 48) R(g, i, mid - out * 8, 1, 1.5, '#eeeae0')
    }
    // Rails in the middle and on both edges
    const middle = Math.round((up + low) / 2)
    R(g, i, middle - 3, 1, 6, snow ? '#e6eef7' : '#8a8577')
    rail(g, i, middle, x, snow)
    R(g, i, up - HALF - 2, 1, 4, concrete[0])
    rail(g, i, up - HALF + 1, x, snow)
    R(g, i, end - 4, 1, 4, snow ? '#f4f7fb' : concrete[0])
    rail(g, i, end - 2, x, snow)
    // The face, with a joint every sixteen metres and streaks of rain
    for (let j = 0; j < FACE; j++)
      R(
        g,
        i,
        end + j,
        1,
        1,
        x % 128 < 1 || j === 5 || j === FACE - 1
          ? concrete[2]
          : hash(x >> 1, 3, 44) < 0.13 && j < 4 + hash(x >> 1, 4, 44) * 14
            ? concrete[2]
            : j < 5
              ? concrete[0]
              : concrete[1],
      )
    g.fillStyle = 'rgba(25,28,48,.3)'
    g.fillRect(i, end + FACE, 1, 26)
    g.fillStyle = 'rgba(25,28,48,.14)'
    g.fillRect(i, end + FACE + 26, 1, 12)
  }
  return c
}

/** A pillar of concrete; it stands in front of the deck's shadow. */
export function pillar(snow: boolean): Canvas {
  const [c, g] = mk(26, 42)
  R(g, 0, 0, 26, 42, '#3f3b38')
  R(g, 1, 0, 24, 41, '#a39e92')
  R(g, 1, 0, 7, 41, '#c2bdb1')
  R(g, 20, 0, 5, 41, '#827d72')
  for (let j = 6; j < 40; j += 9) R(g, 1, j, 24, 0.5, '#8d887d')
  R(g, 1, 0, 24, 5, 'rgba(25,28,48,.35)')
  if (snow) R(g, 0, 40, 26, 2, '#eef3f9')
  return c
}
