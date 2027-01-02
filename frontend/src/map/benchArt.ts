import { type Canvas, mirrored, mk, outline, R } from './art'

/** A bench that stands from north to south and faces the west, or the east. */
export function turnedBench(snow: boolean, east = false): Canvas {
  const [c, g] = mk(13, 40)
  // The legs, and the boards of the seat with gaps between them
  for (const y of [14, 33])
    for (const x of [1, 6]) R(g, x, y, 1.5, 6, '#4a2a18')
  for (const x of [0, 3, 6]) {
    R(g, x, 8, 2.5, 27, snow ? '#fff' : '#c98f58')
    R(g, x + 2, 8, 0.5, 27, snow ? '#dfe6ee' : '#a87442')
    R(g, x, 34, 2.5, 1.5, '#8a5230')
  }
  for (const y of [11, 31]) R(g, 0, y, 9, 1, '#6e4426')
  // The back rises above the seat; from here its upper edge and its southern end are seen.
  R(g, 9, 8, 1.5, 27, '#4a2a18')
  R(g, 10, 0, 2.5, 29, snow ? '#fff' : '#d9a56c')
  R(g, 12, 0, 0.5, 29, '#a87442')
  R(g, 10, 29, 2.5, 3, '#a87442')
  R(g, 10, 32, 2.5, 1, '#4a2a18')
  R(g, 10, 33, 2.5, 3, '#a87442')
  R(g, 10.5, 36, 1.5, 4, '#4a2a18')
  return east ? mirrored(outline(c)) : outline(c)
}
