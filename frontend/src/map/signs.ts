import { type Ctx, R, type Season } from './art'
// The signs of the German road traffic regulations (StVO), pixel by pixel. A pixel is half
// a unit; a sign of 60 centimetres is drawn 34 pixels wide, larger than life like the cars.

const RED = '#c8241d',
  BLUE = '#1a57a5',
  YELLOW = '#ffcb05',
  WHITE = '#fbfbf7',
  GREEN = '#1f7a3d',
  INK = '#1c1c28'

export type Corner = readonly [x: number, y: number]
/** From the rim inwards: how many pixels wide, and the colour. */
type Bands = readonly (readonly [wide: number, colour: string])[]

/** How deep a place lies inside a shape with straight sides; negative outside. */
export function inside(corners: readonly Corner[], x: number, y: number) {
  let least = Infinity,
    within = false
  corners.forEach(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % corners.length],
      u = bx - ax,
      v = by - ay,
      t = Math.max(
        0,
        Math.min(1, ((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1)),
      )
    least = Math.min(least, Math.hypot(ax + u * t - x, ay + v * t - y))
    if (ay > y !== by > y && x < (u * (y - ay)) / v + ax) within = !within
  })
  // A single corner has no inside: with a round rim it is a disc.
  return within ? least : -least
}

/** A plate whose corners are as round as `round` says, in bands from the rim inwards. */
function face(
  g: Ctx,
  corners: readonly Corner[],
  round: number,
  bands: Bands,
  wide = 34,
  high = 34,
) {
  for (let y = 0; y < high; y++)
    for (let x = 0; x < wide; x++) {
      let deep = inside(corners, x + 0.5, y + 0.5) + round
      if (deep <= 0) continue
      const band = bands.find(([w]) => (deep -= w) <= 0) ?? bands.at(-1)!
      R(g, x / 2, y / 2, 0.5, 0.5, band[1])
    }
}
/** A picture of `#`, its top left corner at a pixel. */
function picture(g: Ctx, rows: string, x: number, y: number, colour: string) {
  rows
    .trim()
    .split('\n')
    .forEach((row, j) => {
      for (const { index, 0: run } of row.trim().matchAll(/#+/g))
        R(g, (x + index) / 2, (y + j) / 2, run.length / 2, 0.5, colour)
    })
}
/** The galvanised post of a sign, `x` its middle in units. */
export function post(g: Ctx, x: number, y: number, h: number) {
  R(g, x - 1, y, 2, h, '#8f969f')
  R(g, x - 1, y, 0.5, h, '#d5d9de')
  R(g, x + 0.5, y, 0.5, h, '#6f767f')
}

const POINT_UP: Corner[] = [
    [17, 3],
    [31, 27],
    [3, 27],
  ],
  POINT_DOWN = POINT_UP.map(([x, y]): Corner => [x, 30 - y]),
  ON_TIP: Corner[] = [
    [17, 2],
    [32, 17],
    [17, 32],
    [2, 17],
  ],
  EIGHT: Corner[] = [
    [10, 0],
    [24, 0],
    [34, 10],
    [34, 24],
    [24, 34],
    [10, 34],
    [0, 24],
    [0, 10],
  ]
const box = (w: number, h: number): Corner[] => [
  [2, 2],
  [w - 2, 2],
  [w - 2, h - 2],
  [2, h - 2],
]

/* Letters as on German signs: narrow, without serifs. Stems are two pixels wide. */
const LETTERS: Record<string, string> = {}
for (const line of `
A .##./#..#/#..#/#..#/####/#..#/#..#
B ###./#..#/#..#/###./#..#/#..#/###.
C .###/#.../#.../#.../#.../#.../.###
D ###./#..#/#..#/#..#/#..#/#..#/###.
E ####/#.../#.../###./#.../#.../####
F ####/#.../#.../###./#.../#.../#...
G .###/#.../#.../#.##/#..#/#..#/.###
H #..#/#..#/#..#/####/#..#/#..#/#..#
I #/#/#/#/#/#/#
J ..#/..#/..#/..#/..#/#.#/.#.
K #..#/#..#/#.#./##../#.#./#..#/#..#
L #.../#.../#.../#.../#.../#.../####
M #...../##..##/#.##.#/#.##.#/#....#/#....#/#....#
N #...#/##..#/##..#/#.#.#/#..##/#..##/#...#
O .##./#..#/#..#/#..#/#..#/#..#/.##.
P ###./#..#/#..#/###./#.../#.../#...
Q .##./#..#/#..#/#..#/#..#/#.#./.#.#
R ###./#..#/#..#/###./#.#./#..#/#..#
S .###/#.../#.../.##./...#/...#/###.
T #####/..#../..#../..#../..#../..#../..#..
U #..#/#..#/#..#/#..#/#..#/#..#/####
V #...#/#...#/#...#/#...#/.#.#./.#.#./..#..
W #.....#/#.....#/#..#..#/#..#..#/#..#..#/.##.##./.#...#.
X #...#/#...#/.#.#./..#../.#.#./#...#/#...#
Y #...#/#...#/.#.#./..#../..#../..#../..#..
Z ####/...#/..#./..#./.#../#.../####
Ä #..#/..../.##./#..#/####/#..#/#..#
Ö #..#/..../.##./#..#/#..#/#..#/.##.
Ü #..#/..../#..#/#..#/#..#/#..#/####
a //.##./...#/.###/#..#/.###
b #.../#.../###./#..#/#..#/#..#/###.
c //.##/#../#../#../.##
d ...#/...#/.###/#..#/#..#/#..#/.###
e //.##./#..#/####/#.../.###
f .##/#../##./#../#../#../#..
g //.###/#..#/#..#/#..#/.###/...#/.##.
h #.../#.../###./#..#/#..#/#..#/#..#
i #/./#/#/#/#/#
j .#/../.#/.#/.#/.#/.#/.#/#.
k #.../#.../#..#/#.#./##../#.#./#..#
l #/#/#/#/#/#/#
m //####.##./#..##..#/#...#..#/#...#..#/#...#..#
n //###./#..#/#..#/#..#/#..#
o //.##./#..#/#..#/#..#/.##.
p //###./#..#/#..#/#..#/###./#.../#...
q //.###/#..#/#..#/#..#/.###/...#/...#
r //#.#/##./#../#../#..
s //.###/#.../.##./...#/###.
t #../#../###/#../#../#../.##
u //#..#/#..#/#..#/#..#/.###
v //#...#/#...#/.#.#./.#.#./..#..
w //#.....#/#..#..#/#..#..#/.##.##./.#...#.
x //#...#/.#.#./..#../.#.#./#...#
y //#..#/#..#/#..#/#..#/.###/...#/.##.
z //####/...#/.##./#.../####
ä #..#//.##./...#/.###/#..#/.###
ö #..#//.##./#..#/#..#/#..#/.##.
ü #..#//#..#/#..#/#..#/#..#/.###
ß .##./#..#/#.#./#..#/#..#/#..#/#.#.
é ..#./.#../.##./#..#/####/#.../.###
0 .##./#..#/#..#/#..#/#..#/#..#/.##.
1 ..#/.##/#.#/..#/..#/..#/..#
2 .##./#..#/...#/..#./.#../#.../####
3 .##./#..#/...#/.##./...#/#..#/.##.
4 ..#./.#../.#../#.../#.#./####/..#.
5 ####/#.../###./...#/...#/#..#/.##.
6 .##./#.../#.../###./#..#/#..#/.##.
7 ####/...#/..#./..#./.#../.#../.#..
8 .##./#..#/#..#/.##./#..#/#..#/.##.
9 .##./#..#/#..#/.###/...#/...#/.##.
- ////##
`
  .trim()
  .split('\n'))
  LETTERS[line[0]] = line.slice(2)
LETTERS['.'] = '//////#'

const rowsOf = (letter: string) => (LETTERS[letter] ?? LETTERS['-']).split('/'),
  wideOf = (letter: string) =>
    letter === ' '
      ? 3
      : Math.max(...rowsOf(letter).map((row) => row.length)) + 1

/** The letters of a text that signs cannot show. */
export const unknownLetters = (text: string) =>
  [...new Set(text)].filter((letter) => letter !== ' ' && !LETTERS[letter])

/** How wide a line of text is, in units. */
export const textWidth = (text: string) =>
  ([...text].reduce((sum, letter) => sum + wideOf(letter) + 1, 0) - 1) / 2

/** A line of text, its middle at `x` and the top of its capitals at `y`, in units. */
export function text(
  g: Ctx,
  words: string,
  x: number,
  y: number,
  colour: string,
) {
  let at = Math.round((x - textWidth(words) / 2) * 2)
  for (const letter of words) {
    if (letter !== ' ')
      rowsOf(letter).forEach((row, j) => {
        for (const { index, 0: run } of row.matchAll(/#+/g))
          R(g, (at + index) / 2, y + j / 2, (run.length + 1) / 2, 0.5, colour)
      })
    at += wideOf(letter) + 1
  }
}

const /** Right of way over oncoming traffic: theirs is red and points down. */
  OURS = `
...##...
..####..
.######.
########
...##...
...##...
...##...
...##...
...##...
...##...
...##...
...##...`,
  THEIRS = `
..#..
..#..
..#..
..#..
..#..
..#..
#####
.###.
..#..`

const SIZE: [number, number] = [17, 37]

/** An arrow that leads up and then to the right. */
const BENT = `
............#.......
............###.....
............#####...
..###############...
.##################.
####################
####################
.##################.
######......#####...
#####.......###.....
#####.......#.......
#####...............
#####...............
#####...............
#####...............
#####...............
#####...............
#####...............`
const LONG = Array.from({ length: 18 }, (_, y) => {
  const head = Math.floor(18 - Math.abs(y - 8.5) * 2),
    shaft = y > 2 && y < 15
  return (
    (shaft ? '#' : '.').repeat(33) +
    '#'.repeat(Math.max(0, head)).padEnd(19, '.')
  )
}).join('\n')
const flipped = (rows: string) =>
  rows
    .trim()
    .split('\n')
    .map((row) => [...row].reverse().join(''))
    .join('\n')

/** A round sign with a red ring. */
function ring(g: Ctx, inner = WHITE) {
  post(g, 8.5, 16, 21)
  face(g, [[17, 17]], 17, [
    [4, RED],
    [99, inner],
  ])
}
/** A stroke across a sign, its ends in pixels. */
function stroke(
  g: Ctx,
  [ax, ay]: Corner,
  [bx, by]: Corner,
  half: number,
  colour: string,
) {
  const long = Math.hypot(bx - ax, by - ay)
  for (let y = 0; y < 34; y++)
    for (let x = 0; x < 34; x++) {
      const u =
          ((x + 0.5 - ax) * (bx - ax) + (y + 0.5 - ay) * (by - ay)) / long,
        v = ((x + 0.5 - ax) * (by - ay) - (y + 0.5 - ay) * (bx - ax)) / long
      if (u > 0 && u < long && Math.abs(v) < half)
        R(g, x / 2, y / 2, 0.5, 0.5, colour)
    }
}
/* The large figures of speed limits, 7 by 11 pixels */
const FIGURES: Record<string, string> = {
  0: '.#####./##...##/##...##/##...##/##...##/##...##/##...##/##...##/##...##/##...##/.#####.',
  3: '.#####./##...##/.....##/.....##/.....##/..####./.....##/.....##/.....##/##...##/.#####.',
  5: '#######/##...../##...../##...../######./.....##/.....##/.....##/.....##/##...##/.#####.',
  7: '#######/.....##/.....##/....##./....##./...##../...##../..##.../..##.../..##.../..##...',
}
function speed(g: Ctx, figures: string, x: number, y: number) {
  ;[...figures].forEach((f, i) =>
    picture(g, FIGURES[f].replaceAll('/', '\n'), x + i * 9, y, INK),
  )
}
function limit(g: Ctx, figures: string) {
  ring(g)
  speed(g, figures, 9, 12)
  return SIZE
}

type Draw = (g: Ctx, S: Season, snow: boolean) => [number, number]
/**
 * The signs by their kind on the map; the numbers are those of the StVO. Those with small
 * figures are in finesigns.ts.
 */
export const SIGNS: Record<string, Draw> = {
  /** 205 */
  give_way(g) {
    post(g, 8.5, 12, 25)
    face(g, POINT_DOWN, 2.5, [
      [4, RED],
      [99, WHITE],
    ])
    return SIZE
  },
  /** 306 */
  priority(g) {
    post(g, 8.5, 15, 22)
    face(g, ON_TIP, 1.5, [
      [3.5, WHITE],
      [99, YELLOW],
    ])
    return SIZE
  },
  /** 274 */
  limit70: (g) => limit(g, '70'),
  limit50: (g) => limit(g, '50'),
  limit30: (g) => limit(g, '30'),
  /** 250, no vehicles of any kind */
  closed_sign(g) {
    ring(g)
    return SIZE
  },
  /** 209-20 and 209-10 */
  turn_right: (g) => turn(g, false),
  turn_left: (g) => turn(g, true),
  /** 220 */
  one_way: (g) => oneWay(g, false),
  one_way_left: (g) => oneWay(g, true),
  /** 267 */
  no_entry(g) {
    post(g, 8.5, 16, 21)
    face(g, [[17, 17]], 17, [
      [1.5, WHITE],
      [99, RED],
    ])
    R(g, 3, 7, 11, 3, WHITE)
    return SIZE
  },
  /** 327 */
  tunnel_sign(g) {
    post(g, 8.5, 16, 21)
    face(g, box(34, 34), 2, [
      [1.5, WHITE],
      [99, BLUE],
    ])
    for (let y = 0; y < 24; y++)
      for (let x = 0; x < 26; x++) {
        // A hill with a round opening, and the street that leads into it
        const hill = Math.hypot(x - 12.5, Math.min(0, y - 12) * 1.05),
          hole = Math.hypot(x - 12.5, Math.min(0, y - 14)),
          street = Math.abs(x - 12.5) < 2 + (y - 12) * 0.35 && y > 12
        if ((hill < 12.5 && hole > 7.5) || street)
          R(g, 2 + x / 2, 2.5 + y / 2, 0.5, 0.5, WHITE)
      }
    return SIZE
  },
  /** 283 */
  no_stopping(g) {
    ring(g, BLUE)
    stroke(g, [6, 6], [28, 28], 1.8, RED)
    stroke(g, [28, 6], [6, 28], 1.8, RED)
    return SIZE
  },
  /** 206 */
  stop_sign(g) {
    post(g, 8.5, 16, 21)
    face(g, EIGHT, 0, [
      [1.6, WHITE],
      [99, RED],
    ])
    text(g, 'STOP', 8.5, 6.5, WHITE)
    return SIZE
  },
  /** 274.1 */
  zone30(g) {
    post(g, 9, 22, 17)
    face(
      g,
      box(36, 46),
      2,
      [
        [1, WHITE],
        [1, '#9aa0a8'],
        [99, WHITE],
      ],
      36,
      46,
    )
    for (let y = 0; y < 30; y++)
      for (let x = 0; x < 30; x++) {
        const far = Math.hypot(x - 14.5, y - 14.5)
        if (far < 14.5 && far > 10.8)
          R(g, 1.5 + x / 2, 1.5 + y / 2, 0.5, 0.5, RED)
      }
    speed(g, '30', 10, 12)
    text(g, 'ZONE', 9, 18, INK)
    return [18, 39]
  },
  /** 224, with the timetable */
  bus_stop(g) {
    post(g, 8.5, 16, 26)
    face(g, [[17, 17]], 17, [
      [4, GREEN],
      [99, YELLOW],
    ])
    R(g, 5.5, 4, 1.5, 9, GREEN)
    R(g, 10, 4, 1.5, 9, GREEN)
    R(g, 7, 7.75, 3, 1.5, GREEN)
    R(g, 3, 20, 11, 11, '#9aa0a8')
    R(g, 3.5, 20.5, 10, 10, WHITE)
    R(g, 3.5, 20.5, 10, 2, YELLOW)
    for (let y = 23.5; y < 30; y += 1.5) {
      R(g, 4.5, y, 2, 0.5, INK)
      R(g, 7.5, y, 5, 0.5, '#8a8f98')
    }
    return [17, 42]
  },
  /** 314 */
  parking_sign(g) {
    post(g, 8.5, 16, 21)
    face(g, box(34, 34), 2, [
      [1, WHITE],
      [99, BLUE],
    ])
    for (let y = 0; y < 22; y++)
      for (let x = 0; x < 15; x++) {
        // A stem, and a bow that is half a ring at its end
        const d = Math.hypot(Math.max(0, x - 7.5), y - 6.5)
        if (x < 4.5 || (d < 7 && d > 2.8 && y < 14))
          R(g, 5 + x / 2, 3 + y / 2, 0.5, 0.5, WHITE)
      }
    return SIZE
  },
}

/** 209, where one may go only one way at the next street: an arrow with a bend. */
function turn(g: Ctx, mirrored: boolean) {
  post(g, 8.5, 16, 21)
  face(g, [[17, 17]], 17, [
    [1.5, WHITE],
    [99, BLUE],
  ])
  picture(g, mirrored ? flipped(BENT) : BENT, 7, 8, WHITE)
  return SIZE
}
/** 220, a long arrow on a blue board. */
function oneWay(g: Ctx, mirrored: boolean): [number, number] {
  post(g, 16.5, 12, 19)
  face(
    g,
    box(66, 26),
    1.5,
    [
      [1.5, WHITE],
      [99, BLUE],
    ],
    66,
    26,
  )
  picture(g, mirrored ? flipped(LONG) : LONG, 7, 4, WHITE)
  // The word is cut out of the arrow.
  text(g, 'Einbahn', mirrored ? 18 : 15, 4.5, BLUE)
  return [33, 31]
}

/** 308, above a traffic light where the road is narrow: 11 units wide and high */
export function rightOfWay(g: Ctx) {
  face(
    g,
    box(22, 22),
    2,
    [
      [1, WHITE],
      [99, BLUE],
    ],
    22,
    22,
  )
  picture(g, THEIRS, 4, 7, '#e8402f')
  picture(g, OURS, 11, 5, WHITE)
}
