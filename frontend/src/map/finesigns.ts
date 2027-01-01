import { type Canvas, type Ctx, raw } from './art'
// The traffic signs with small figures on them. Their pixels are half as large as those of
// the village, a quarter of a unit, so that one can tell arms, legs and wheels.
import { type Corner, inside } from './signs'

const FINE = 4,
  RED = '#c8241d',
  BLUE = '#1a57a5',
  WHITE = '#fbfbf7',
  INK = '#1c1c28',
  EDGE = '#2f2a20'

/** From one place to another, so wide at the first and so wide at the second. */
type Limb = readonly [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  wide: number,
  end?: number,
]

/** Fills all pixels that belong to a shape. All sizes here are in these pixels. */
function fill(
  g: Ctx,
  [left, top, right, low]: readonly number[],
  colour: string,
  within: (x: number, y: number) => boolean,
) {
  g.fillStyle = colour
  for (let y = Math.floor(top); y < low; y++)
    for (let x = Math.floor(left); x < right; x++)
      if (within(x + 0.5, y + 0.5)) g.fillRect(x / FINE, y / FINE, 0.25, 0.25)
}
const box = (
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: string,
) => fill(g, [x, y, x + w, y + h], colour, () => true)

/** A plate with round corners, smaller by `less` than its outermost edge. */
function plate(
  g: Ctx,
  corners: readonly Corner[],
  round: number,
  less: number,
  colour: string,
) {
  const xs = corners.map(([x]) => x),
    ys = corners.map(([, y]) => y)
  fill(
    g,
    [
      Math.min(...xs) - round,
      Math.min(...ys) - round,
      Math.max(...xs) + round,
      Math.max(...ys) + round,
    ],
    colour,
    (x, y) => inside(corners, x, y) + round > less,
  )
}
const area = (g: Ctx, corners: readonly Corner[], colour: string) =>
  plate(g, corners, 0, 0, colour)

function limbs(g: Ctx, list: readonly Limb[], colour: string) {
  for (const [ax, ay, bx, by, wide, end = wide] of list) {
    const u = bx - ax,
      v = by - ay,
      far = Math.max(wide, end) / 2
    fill(
      g,
      [
        Math.min(ax, bx) - far,
        Math.min(ay, by) - far,
        Math.max(ax, bx) + far,
        Math.max(ay, by) + far,
      ],
      colour,
      (x, y) => {
        const t = Math.max(
          0,
          Math.min(1, ((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1)),
        )
        return (
          Math.hypot(ax + u * t - x, ay + v * t - y) <
          (wide + (end - wide) * t) / 2
        )
      },
    )
  }
}
const disc = (g: Ctx, x: number, y: number, r: number, colour: string) =>
  limbs(g, [[x, y, x, y, r * 2]], colour)

/** The galvanised post, `x` its middle. */
function post(g: Ctx, x: number, y: number, h: number) {
  ;['#b4bac2', '#d5d9de', '#a5acb5', '#979ea8', '#8f969f', '#8f969f'].forEach(
    (colour, i) => box(g, x - 4 + i, y, 1, h, colour),
  )
  box(g, x + 2, y, 2, h, '#6f767f')
}
const square = (w: number, h: number): Corner[] => [
  [5, 5],
  [w - 5, 5],
  [w - 5, h - 5],
  [5, h - 5],
]
function blue(g: Ctx, w: number, h: number) {
  plate(g, square(w, h), 5, 0, WHITE)
  plate(g, square(w, h), 5, 2, BLUE)
}

/** Somebody who goes over a zebra crossing, to the left. */
const WALKER: Limb[] = [
    [34, 18.5, 34, 18.5, 6.6],
    [34, 25, 34.5, 32, 7, 6],
    [32, 24.5, 28, 29.5, 2.8],
    [28, 29.5, 24.5, 30.5, 2.6, 2],
    [36.5, 25, 40, 30, 2.8],
    [40, 30, 39.5, 34, 2.6, 2],
    [33.5, 32, 29.5, 38.5, 4.2, 3.4],
    [29.5, 38.5, 26, 45, 3.4, 2.6],
    [26, 45.6, 23.6, 45.2, 2.2, 1.8],
    [35.5, 32, 38.5, 38.5, 4.2, 3.4],
    [38.5, 38.5, 43.5, 43, 3.2, 2.6],
    [43.5, 43, 42.8, 45.6, 2.4, 1.8],
  ],
  /** Somebody who digs. */
  WORKER: Limb[] = [
    [33, 21.8, 33, 21.8, 6.4],
    [32.5, 28.5, 27.5, 36, 6.6, 6],
    [33.5, 28, 36.5, 33.5, 3, 2.6],
    [36.5, 33.5, 40, 38, 2.6, 2.2],
    [31.5, 29.5, 33, 35.5, 2.8, 2.4],
    [27.5, 36.5, 25.5, 43, 4.6, 3.4],
    [25.5, 43, 20.5, 48.8, 3.4, 2.6],
    [20.5, 49.4, 23.2, 49.6, 2.4, 2],
    [28.5, 36.5, 33, 41.5, 4.6, 3.4],
    [33, 41.5, 32, 48.8, 3.4, 2.6],
    [32, 49.4, 35, 49.6, 2.4, 2],
    // The shovel
    [32, 35, 44, 43.5, 1.5],
    [43.5, 43.2, 47, 45.8, 3, 4],
  ],
  ADULT: Limb[] = [
    [20, 15.5, 20, 15.5, 8.4],
    [20, 24.5, 20, 37, 9.6, 7.6],
    [16.5, 23.5, 12, 30.5, 3.6, 3.2],
    [12, 30.5, 11.5, 38, 3.2, 2.6],
    [23.5, 23.5, 28.5, 29.5, 3.6, 3.2],
    [28.5, 29.5, 34, 27.5, 3.2, 2.6],
    [18, 37, 16.5, 47, 5, 4],
    [16.5, 47, 12, 57, 4, 3.2],
    [12, 58, 9.6, 57.6, 3, 2.4],
    [22, 37, 25, 46.5, 5, 4],
    [25, 46.5, 25.5, 57, 4, 3.2],
    [25.5, 58, 29, 58, 3, 2.4],
  ],
  CHILD: Limb[] = [
    [43, 32.5, 43, 32.5, 7],
    [43, 39.5, 42, 46, 7, 5.6],
    [40.5, 39, 36, 41.5, 2.8, 2.4],
    [36, 41.5, 33.5, 38, 2.4, 2],
    [45.5, 39, 50, 41.5, 2.8, 2.4],
    [50, 41.5, 53, 38.5, 2.4, 2],
    [41, 46.5, 40.5, 52, 3.8, 3.2],
    [40.5, 52, 37, 57.6, 3.2, 2.6],
    [37, 58.3, 39.4, 58.4, 2.4, 2],
    [43.5, 46.5, 48, 50.5, 3.8, 3.2],
    [48, 50.5, 50.5, 55, 3.2, 2.6],
    [50.5, 55.4, 52.6, 54.2, 2.4, 2],
  ]

/** Two who run, the left one smaller. */
const CHILDREN: Limb[] = [
  [40, 25.6, 40, 25.6, 6],
  [39.5, 31.5, 38.5, 38, 6.2, 5.2],
  [37.5, 31, 33.5, 35, 2.5, 2.2],
  [33.5, 35, 31.5, 33, 2.2, 1.8],
  [41.5, 31, 45.5, 34.5, 2.5, 2.2],
  [45.5, 34.5, 47.5, 32, 2.2, 1.8],
  [37.5, 38.5, 36, 43.5, 3.6, 2.8],
  [36, 43.5, 38, 48.6, 2.8, 2.2],
  [38, 49.4, 35.6, 49.6, 2.2, 1.8],
  [39.5, 38.5, 43.5, 42.5, 3.6, 2.8],
  [43.5, 42.5, 48, 45, 2.8, 2.2],
  [48, 45, 48.4, 47, 2, 1.8],
  [25.8, 31.6, 25.8, 31.6, 5.4],
  [25.5, 37, 24.8, 42, 5.2, 4.4],
  [23.8, 36.8, 20.4, 39.4, 2.2, 1.8],
  [27.2, 36.8, 31.5, 38.8, 2.2, 1.8],
  [24, 42.5, 21.8, 46, 3, 2.4],
  [21.8, 46, 20.4, 49.4, 2.4, 1.8],
  [20.4, 49.8, 18.4, 49.6, 1.8],
  [25.6, 42.5, 28.4, 45.4, 3, 2.4],
  [28.4, 45.4, 31.4, 47.6, 2.4, 1.8],
]

/** A white triangle with a red rim, which warns of what is drawn in it. */
function warning(g: Ctx) {
  const corners: Corner[] = [
    [34, 6],
    [62, 54],
    [6, 54],
  ]
  post(g, 34, 56, 92)
  plate(g, corners, 5, 0, WHITE)
  plate(g, corners, 5, 1, RED)
  plate(g, corners, 5, 8, WHITE)
}

/** Size in pixels and how to draw it. */
type Sign = [w: number, h: number, draw: (g: Ctx) => void]
/** By their kind on the map; the numbers are those of the StVO. */
const DRAWN: Record<string, Sign> = {
  /** 102, a junction where the traffic from the right goes first */
  right_first: [
    68,
    148,
    (g) => {
      warning(g)
      // Two bars, the same to the left and to the right of the middle
      for (const side of [-1, 1])
        area(
          g,
          [
            [34 - side * 9.5, 33],
            [34 - side * 6, 29.5],
            [34 + side * 9.5, 45],
            [34 + side * 6, 48.5],
          ],
          INK,
        )
    },
  ],
  /** 136 */
  children: [
    68,
    148,
    (g) => {
      warning(g)
      limbs(g, CHILDREN, INK)
    },
  ],
  /** 133 */
  walkers: [
    68,
    148,
    (g) => {
      warning(g)
      // He stands a little lower than on the blue sign.
      limbs(
        g,
        WALKER.map(([ax, ay, bx, by, ...wide]) => [
          ax,
          ay + 3.6,
          bx,
          by + 3.6,
          ...wide,
        ]),
        INK,
      )
    },
  ],
  /** 123 */
  works_sign: [
    68,
    148,
    (g) => {
      warning(g)
      limbs(g, WORKER, INK)
      area(
        g,
        [
          [40, 51],
          [43.5, 48],
          [46, 47.4],
          [49, 44.6],
          [52, 46],
          [56.6, 51],
        ],
        INK,
      )
    },
  ],
  /** 350, with the blue and white sleeve that lets drivers see a zebra crossing early */
  crossing: [
    68,
    148,
    (g) => {
      post(g, 34, 64, 84)
      for (let i = 0; i < 4; i++) {
        box(g, 30, 92 + i * 12, 8, 12, i % 2 ? WHITE : BLUE)
        box(g, 36, 92 + i * 12, 2, 12, i % 2 ? '#d3d5d8' : '#144584')
      }
      blue(g, 68, 68)
      area(
        g,
        [
          [34, 6],
          [62, 59],
          [6, 59],
        ],
        WHITE,
      )
      limbs(g, WALKER, INK)
      // The stripes come towards whoever looks at them.
      for (let i = -2; i < 3; i++)
        area(
          g,
          [
            [34 + i * 8 - 2, 49],
            [34 + i * 8 + 2, 49],
            [34 + i * 9.6 + 2.7, 57],
            [34 + i * 9.6 - 2.7, 57],
          ],
          INK,
        )
    },
  ],
  /** 325.1 */
  living_street: [
    104,
    148,
    (g) => {
      post(g, 52, 64, 84)
      blue(g, 104, 68)
      limbs(g, ADULT, WHITE)
      limbs(g, CHILD, WHITE)
      disc(g, 58.5, 55.5, 3.8, WHITE)
      // The house
      box(g, 90, 8, 4, 10, WHITE)
      area(
        g,
        [
          [81, 5],
          [99, 22],
          [63, 22],
        ],
        WHITE,
      )
      box(g, 67, 22, 28, 16, WHITE)
      box(g, 71, 25, 7, 6, BLUE)
      box(g, 74, 25, 1, 6, WHITE)
      box(g, 85, 26, 6, 12, BLUE)
      // The car
      area(
        g,
        [
          [72, 43],
          [85, 43],
          [91, 50],
          [98, 51.5],
          [99, 58],
          [64, 58],
          [65, 50.5],
          [68, 50],
        ],
        WHITE,
      )
      area(
        g,
        [
          [73, 44.8],
          [77.5, 44.8],
          [77.5, 50],
          [70.5, 50],
        ],
        BLUE,
      )
      area(
        g,
        [
          [79.5, 44.8],
          [84, 44.8],
          [88.5, 50],
          [79.5, 50],
        ],
        BLUE,
      )
      for (const x of [72, 91]) {
        disc(g, x, 58, 5, BLUE)
        disc(g, x, 58, 3.6, WHITE)
        disc(g, x, 58, 1.2, BLUE)
      }
    },
  ],
}

export const fineSigns = Object.keys(DRAWN)

/** A sign with its dark edge, and its middle in units from the left. */
export function fineSign(kind: string): { c: Canvas; dx: number } {
  const [w, h, draw] = DRAWN[kind],
    wide = w + FINE * 2,
    high = h + FINE * 2,
    surface = () => {
      const [c, g] = raw(wide, high)
      g.scale(FINE, FINE)
      c.w = wide / FINE
      c.h = high / FINE
      return [c, g] as const
    },
    [plain, p] = surface(),
    [c, g] = surface()
  p.translate(1, 1)
  draw(p)
  const { data } = plain.getContext('2d')!.getImageData(0, 0, wide, high)
  // As thick as around everything else in the village: two of these pixels
  g.fillStyle = EDGE
  for (let y = 0; y < high; y++)
    for (let x = 0; x < wide; x++)
      if (data[(y * wide + x) * 4 + 3] > 40)
        for (const [u, v, a, b] of [
          [-2, 0, 5, 1],
          [0, -2, 1, 5],
          [-1, -1, 3, 3],
        ])
          g.fillRect((x + u) / FINE, (y + v) / FINE, a / FINE, b / FINE)
  g.drawImage(plain, 0, 0, c.w, c.h)
  return { c, dx: w / FINE / 2 + 1 }
}
