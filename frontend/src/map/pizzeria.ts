import { type Canvas, type Ctx, disc, outline, mk, put, R } from './art'
import { sign } from './shop'

/** The front of the pizzeria and the tables in its garden. */

const LINE = '#2f2220'
const WIDE = 50
const AWNING = ['#3c8a48', '#fff8ea', '#c8372c', '#fff8ea']

/** The awning and the sign above the door; x is the middle of the door, y the ground. */
export function pizzeriaFront(g: Ctx, x: number, y: number) {
  const [c, a]: [Canvas, Ctx] = mk(WIDE, 9),
    board = sign('PIZZERIA', '#b8372a', 1.5)
  for (let i = 0; i < WIDE; i += 5) {
    const colour = AWNING[(i / 5) % 4]
    R(a, i, 0, 5, 7, colour)
    R(a, i + 0.5, 7, 4, 1.5, colour)
  }
  R(a, 0, 0, WIDE, 1, 'rgba(255,255,255,.4)')
  const awning = outline(c, LINE)
  put(g, awning, x - awning.w / 2, y - 30)
  put(g, board, x - board.w / 2, y - 43)
}

/** A table with a checked cloth, and a pizza on it. */
export function pizzaTable(g: Ctx): [number, number] {
  R(g, 0, 4, 20, 6, '#d9483a')
  for (let x = 0; x < 20; x += 4)
    for (let y = 4; y < 10; y += 2)
      R(g, x + (y % 4 ? 2 : 0), y, 2, 2, '#fff3dc')
  disc(g, 7, 6, 4, 2, '#ffffff')
  disc(g, 7, 5.7, 3, 1.3, '#ffb84a')
  R(g, 14, 2, 1.5, 4, '#2f6a3c')
  R(g, 1, 10, 2, 7, '#7a4e33')
  R(g, 17, 10, 2, 7, '#7a4e33')
  return [20, 17]
}
