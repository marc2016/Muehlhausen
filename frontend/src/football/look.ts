import { falling } from '../map/cast'
import { type Canvas, type Ctx, disc, mk, outline, R } from '../map/art'
import type { Item } from '../map/map'
import { type Ball, heightOf } from './football'

const WHITE = '#fdfaf0',
  SHADE = '#cfd3dc',
  INK = '#3b3f52'

/** Half the width of a ball without its outline. */
const HALF = 2.5
/** The dark patches of a ball that rolls: where they are in each picture. */
const PATCHES = [
  [
    [2, 2],
    [0, 0.5],
    [4, 3.5],
  ],
  [
    [3, 1],
    [0.5, 3],
    [3, 4],
  ],
  [
    [1, 0.5],
    [4, 2],
    [1.5, 3.5],
  ],
  [
    [0, 2],
    [2.5, 3],
    [3, 0.5],
  ],
]

/** Draws a ball whose upper left corner is at (x, y). */
export function drawBall(g: Ctx, x: number, y: number, turn = 0) {
  disc(g, x + 2, y + 2.25, 2, 2, SHADE)
  disc(g, x + 1.5, y + 1.75, 1.5, 1.5, WHITE)
  for (const [a, b] of PATCHES[turn]) R(g, x + a, y + b, 1, 1, INK)
}

const turns: Canvas[] = []

function ballCanvas(turn: number): Canvas {
  if (!turns[turn]) {
    const [c, g] = mk(5, 5)
    drawBall(g, 0, 0, turn)
    turns[turn] = outline(c)
  }
  return turns[turn]
}

let dark: Canvas | undefined

function shade(): Canvas {
  if (!dark) {
    const [c, g] = mk(6, 2)
    R(g, 1, 0, 4, 2, 'rgba(40,15,30,.28)')
    R(g, 0, 0.5, 6, 1, 'rgba(40,15,30,.28)')
    dark = c
  }
  return dark
}

/** Stands for the shadow of each ball, which is a picture of its own. */
const shadows = new WeakMap<Ball, object>()

/** The balls in view and their shadows. */
export function ballItems(
  balls: Iterable<Ball>,
  view: { x: number; y: number; w: number; h: number },
): Item[] {
  const items: Item[] = []
  for (const ball of balls) {
    const x = ball.x + ball.aside.x,
      y = ball.y + ball.aside.y
    if (
      x < view.x - 10 ||
      y < view.y - 10 ||
      x > view.x + view.w + 10 ||
      y > view.y + view.h + 30
    )
      continue
    let shadow = shadows.get(ball)
    if (!shadow) shadows.set(ball, (shadow = {}))
    items.push(
      {
        id: shadow,
        c: shade(),
        x: x - 3 + falling().x * heightOf(ball),
        y: y - 0.5 + falling().y * heightOf(ball),
        base: y - 0.2,
      },
      {
        id: ball,
        c: ballCanvas(Math.floor(ball.rolled / 5) % PATCHES.length),
        x: x - HALF - 1,
        y: y - 2 * HALF - 1 - heightOf(ball),
        base: y,
      },
    )
  }
  return items
}
