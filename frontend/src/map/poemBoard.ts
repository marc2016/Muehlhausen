import { type Ctx, line, R } from './art'
import { type Big, edged } from './works'

const WOOD = ['#6b4428', '#8f6038', '#b88450']

/** A board of dark wood with a small roof; on it hangs a poem that is read up close. */
function board(g: Ctx, sn: boolean) {
  for (const x of [5, 32]) {
    R(g, x, 10, 3, 32, WOOD[0])
    R(g, x, 10, 1, 32, WOOD[1])
  }
  R(g, 3, 9, 34, 23, WOOD[1])
  R(g, 3, 9, 34, 1, WOOD[2])
  R(g, 6, 12, 28, 17, '#f6efdc')
  R(g, 6, 28, 28, 1, '#d9cdb0')
  // The title and four lines
  R(g, 13, 14, 14, 1.5, '#b8372a')
  for (const [y, w] of [
    [18, 18],
    [20.5, 15],
    [23, 19],
    [25.5, 14],
  ])
    R(g, 20 - w / 2, y, w, 0.5, '#4a4038')
  // A feather in the corner
  line(g, 30, 26, 32.5, 21, 0.5, '#3a6ea8')
  for (let i = 0; i < 7; i += 0.5)
    R(
      g,
      i * 0.6,
      7 - i,
      40 - i * 1.2,
      0.5,
      sn ? '#ffffff' : WOOD[i % 2 < 1 ? 0 : 1],
    )
  R(g, 0, 7, 40, 1.5, sn ? '#dfe7ee' : WOOD[2])
}

export const POEM_BOARD = {
  poem_board: {
    draw: (season: string): Big =>
      edged(40, 42, (g) => board(g, season === 'winter')),
    solid: [2.2, 0.5] as [number, number],
    reach: [24, 46] as [number, number],
  },
}
