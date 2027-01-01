import { type GoodName, goodsOn } from '../play/goods'
import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  outline,
  person,
  pixels,
  put,
  R,
  win,
} from './art'
import { EDGE } from './furniture'
import { DOOR, WALL } from './interior'
import {
  baskets,
  clock,
  crates,
  LINE,
  row,
  shelf,
  Shop,
  sign,
  type Stand,
} from './shop'

/** The small shop of the dairy farm: its front and the room inside. Both are invented. */

const BOARDS = ['#7a4e33', '#96633f', '#a87448', '#5f3c28'],
  GREEN = ['#2f5a3a', '#3f7549', '#5a9460'],
  PLASTER = ['#d9cfb8', '#efe7d2', '#f8f2e2'],
  STEEL = ['#8a919c', '#b9c0c9', '#e4e8ee']

/** Boards that stand side by side. */
const boards = (g: Ctx, x: number, y: number, w: number, h: number) =>
  pixels(g, x, y, w, h, (X, Y) => {
    if (X % 10 === 0) return BOARDS[3]
    const k = hash(Math.floor(X / 10), 3, 17)
    return hash(X, Y >> 4, 19) < 0.1 ? BOARDS[0] : BOARDS[k < 0.5 ? 1 : 2]
  })

/** A milk can as the farm had them once; x is its left edge, y its foot. */
function can(g: Ctx, x: number, y: number) {
  R(g, x, y - 11, 8, 11, STEEL[1])
  R(g, x, y - 11, 2, 11, STEEL[2])
  R(g, x + 6.5, y - 11, 1.5, 11, STEEL[0])
  R(g, x + 1.5, y - 14, 5, 3, STEEL[0])
  R(g, x + 0.5, y - 16, 7, 2, STEEL[2])
  R(g, x, y - 8, 8, 0.5, STEEL[0])
}

/** The front of the farm shop. The arguments are those of `shopFront`. */
export function farmFront(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  night: boolean,
) {
  const m = x + w / 2
  boards(g, x, y - 32, w, 32)
  R(g, x, y - 3, w, 3, '#8d8478')
  for (const a of [x + 5, m + 13]) {
    const b = w / 2 - 18,
      left = a < m
    R(g, a - 1.5, y - 22, b + 3, 18, PLASTER[2])
    R(g, a, y - 20.5, b, 15, '#ffe2a0')
    R(g, a, y - 20.5, b, 3, '#fff3c8')
    row(
      g,
      left ? ['bread', 'flour', 'appleJuice'] : ['milk', 'cheese', 'eggs'],
      a + 1,
      y - 13,
      b - 1,
    )
    R(g, a, y - 13, b, 0.5, BOARDS[2])
    row(
      g,
      left
        ? ['apples', 'potatoes', 'carrots']
        : ['lettuce', 'tomatoes', 'apples'],
      a + 1,
      y - 6,
      b - 1,
    )
    if (night)
      // The light in the windows, as in the homes.
      for (const [mode, colour] of [
        ['multiply', '#ffb63c'],
        ['lighter', '#b07a28'],
      ] as const) {
        g.globalCompositeOperation = mode
        R(g, a, y - 20.5, b, 15, colour)
        g.globalCompositeOperation = 'source-over'
      }
    R(g, a + b / 2 - 0.5, y - 20.5, 1, 15, PLASTER[2])
    for (const s of [4, b / 2 + 4])
      line(g, a + s, y - 7, a + s + 7, y - 18, 0.5, 'rgba(255,255,255,.8)')
    R(g, a - 2, y - 5, b + 4, 1.5, PLASTER[0])
  }
  // The door in two halves, as on a stable
  R(g, m - 9, y - 23, 18, 23, PLASTER[2])
  R(g, m - 7, y - 21, 14, 21, GREEN[1])
  R(g, m - 7, y - 21, 1, 21, GREEN[2])
  R(g, m - 5, y - 19, 10, 8, '#ffe2a0')
  R(g, m - 0.5, y - 19, 1, 8, GREEN[1])
  R(g, m - 7, y - 9.5, 14, 1, GREEN[0])
  line(g, m - 5, y - 2, m + 5, y - 8, 1, GREEN[2])
  line(g, m - 5, y - 8, m + 5, y - 2, 1, GREEN[2])
  R(g, m + 4.5, y - 12, 1.5, 2, '#ffd24a')
  R(g, m - 10, y - 1, 20, 2, '#c4c0b6')
  // The awning
  for (let i = 0; i < w - 2; i += 6) {
    const c = (i / 6) % 2 ? '#fff8ea' : GREEN[1],
      wide = Math.min(6, w - 2 - i)
    R(g, x + 1 + i, y - 29, wide, 6, c)
    R(g, x + 1.5 + i, y - 23, wide - 1, 1.5, c)
  }
  R(g, x + 1, y - 29, w - 2, 1, 'rgba(255,255,255,.4)')
  R(g, x + 1, y - 21.5, w - 2, 1.5, 'rgba(40,20,20,.3)')
}

/** The sign stands on the edge of the roof; x is its middle, y the ground. */
export function farmSign(g: Ctx, x: number, y: number) {
  const name = sign('HOFLADEN', '#5f3c28', 2, '#ffe9b0')
  for (const s of [-20, 18]) R(g, x + s, y - 34, 2, 4, BOARDS[3])
  put(g, name, Math.round(x - name.w / 2), y - 48)
}

/** An invented person. */
const KEEPER = {
  skin: '#f0c09a',
  hair: '#8a5230',
  hl: '#b87a48',
  shirt: '#c8443a',
  pants: '#3f6b4b',
  shoe: '#2a2420',
  long: true,
}

function counter(): Canvas {
  const w = 54,
    h = 32,
    [o, g] = mk(w, h)
  R(g, 0, 9, w, 8, BOARDS[2])
  R(g, 0, 9, w, 1, '#c98f58')
  boards(g, 0, 17, w, h - 17)
  R(g, 0, 17, w, 1, BOARDS[3])
  R(g, 0, h - 2, w, 2, BOARDS[3])
  // The scales, on which everything is weighed that players bring
  R(g, 33, 8, 14, 5, STEEL[0])
  R(g, 35, 9.5, 6, 2, '#8fe0a0')
  R(g, 32, 5, 16, 2, STEEL[2])
  disc(g, 37, 3.5, 2.5, 2, '#f08a30')
  disc(g, 42, 3.5, 2.5, 2, '#f08a30')
  return outline(o, LINE)
}

/** A fridge with a cow on it, a glass door at the left and the ice cream at the right. */
function dairy(): Canvas {
  const w = 42,
    h = 46,
    [o, g] = mk(w, h)
  R(g, 0, 0, w, h, '#f4f2ea')
  R(g, 0, 0, w, 7, GREEN[1])
  for (const [x, y, a, b] of [
    [5, 2, 4, 2],
    [14, 3, 5, 3],
    [25, 1, 4, 3],
    [34, 3, 4, 2],
  ])
    R(g, x, y, a, b, '#fff')
  R(g, 2, 9, w - 4, 31, '#dff0f6')
  const boardsOf: GoodName[][] = [
    ['milk', 'milk', 'eggs'],
    ['cheese', 'sausages'],
    ['iceCream', 'iceCream', 'milk'],
  ]
  boardsOf.forEach((names, i) => {
    row(g, names, 3, 19 + i * 10, w - 6, 6)
    R(g, 2, 19 + i * 10, w - 4, 1, '#9fb3bc')
  })
  for (const x of [0, w / 2 - 1, w - 2]) R(g, x, 8, 2, h - 12, '#d5d2c6')
  for (const x of [5, 25])
    line(g, x, 30, x + 7, 14, 0.5, 'rgba(255,255,255,.9)')
  R(g, 0, h - 4, w, 4, '#b9b6aa')
  return outline(o, LINE)
}

/** A bale of straw with milk cans and a lantern, to look at. */
function corner(): Canvas {
  const [o, g] = mk(34, 26)
  pixels(g, 0, 10, 24, 16, (X, Y) =>
    X === 14 || X === 34
      ? '#b83a2e'
      : ['#b8913c', '#d6b052', '#ecce76'][
          Math.floor(hash(X >> 2, Y, 5) * 2.99)
        ],
  )
  R(g, 0, 10, 24, 1, '#ecce76')
  can(g, 25, 26)
  // A pumpkin lies on the bale.
  disc(g, 10, 6, 6, 4.5, '#e8822a')
  disc(g, 8, 5.5, 2, 3.5, '#f6a04a')
  R(g, 9.5, 0, 1.5, 2.5, '#5f8a3a')
  return outline(o, LINE)
}

const harvest = (names: GoodName[]) => () => {
  const [c, g] = mk(47, 24)
  crates(g, names)
  return outline(c, LINE)
}

export class FarmShop extends Shop {
  override readonly w = 152
  override readonly h = 108
  override readonly door = 76
  protected override readonly behind = [48, 104, 42] as const

  override readonly stands: Stand[] = [
    { x: 2, y: 13, w: 44, d: 11, shelf: 'dairy', draw: dairy },
    {
      x: 110,
      y: 13,
      w: 40,
      d: 11,
      shelf: 'larder',
      draw: () =>
        shelf(
          38,
          [
            ['bread', 'buns'],
            ['appleJuice', 'appleJuice'],
            ['flour', 'flour'],
          ],
          BOARDS,
          GREEN[2],
        ),
    },
    { x: 48, y: 42, w: 56, d: 14, shelf: 'stall', draw: counter },
    { x: 66, y: 24, w: 20, d: 5, draw: () => person(KEEPER, 0, 0) },
    {
      x: 3,
      y: 74,
      w: 49,
      d: 14,
      shelf: 'harvest',
      draw: harvest(['apples', 'potatoes', 'carrots']),
    },
    {
      x: 100,
      y: 74,
      w: 49,
      d: 14,
      shelf: 'harvest',
      // The last crate holds what there is only now.
      draw: () =>
        harvest([
          'lettuce',
          'tomatoes',
          goodsOn('harvest', this.clock).slice(5)[0] ?? 'apples',
        ])(),
    },
    { x: 3, y: 104, w: 36, d: 9, draw: corner },
    { x: 134, y: 102, w: 15, d: 8, draw: baskets },
  ]

  override shell(night: boolean): Canvas {
    const { w, h, door, stands } = this,
      [c, g] = mk(w + EDGE * 2, EDGE + WALL + h + 12)
    R(g, 0, 0, c.w, EDGE + WALL + h + EDGE, '#4b3a3c')
    R(g, 0, 0, c.w, 1, '#6a5454')
    R(g, 0, 0, 1, c.h - 6, '#6a5454')
    g.translate(EDGE, EDGE + WALL)
    // Plaster between beams above, boards below
    pixels(g, 0, -WALL, w, WALL, (x, y) =>
      hash(x, y, 5) < 0.06 ? PLASTER[0] : PLASTER[1],
    )
    boards(g, 0, -16, w, 16)
    for (const x of [0, 46, 103, w - 3]) R(g, x, -WALL, 3, WALL, BOARDS[0])
    R(g, 0, -WALL, w, 3, BOARDS[0])
    R(g, 0, -17, w, 1.5, BOARDS[0])
    // Old bricks on the floor
    pixels(g, 0, 0, w, h, (x, y) => {
      const v = Math.floor(y / 8),
        u = Math.floor((x + (v % 2) * 8) / 16)
      if (y % 8 === 0 || (x + (v % 2) * 8) % 16 === 0) return '#8f6a54'
      const k = hash(u, v, 23)
      return k < 0.25 ? '#a8745a' : k < 0.8 ? '#b88468' : '#c69478'
    })
    R(g, 0, 0, w, 3, 'rgba(30,18,30,.22)')
    win(g, 50, -38, false, null, false, 16, 14)
    if (night) R(g, 50, -38, 16, 14, 'rgba(11,19,56,.72)')
    const word = sign('VOM HOF', '#3f6b4b')
    put(g, word, 102 - word.w, -31)
    clock(g, 85, -36)
    R(g, door - DOOR - 2, h, DOOR * 2 + 4, 12, '#7a4e33')
    R(g, door - DOOR, h, DOOR * 2, 12, '#e9dcb4')
    R(g, door - DOOR, h, DOOR * 2, 2, '#c4c0b6')
    for (let i = 0; i < 4; i++)
      R(
        g,
        door - DOOR - i * 2,
        h - 4 - i * 4,
        DOOR * 2 + i * 4,
        4,
        `rgba(255,240,180,${0.3 - i * 0.07})`,
      )
    R(g, door - 11, h - 11, 22, 8, GREEN[0])
    R(g, door - 10, h - 10, 20, 6, GREEN[1])
    for (const s of stands) R(g, s.x, s.y - 2, s.w, 4, 'rgba(30,18,30,.22)')
    return c
  }
}
