import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mix,
  mk,
  outline,
  R,
  type Rgb,
  rgb,
  wintry,
  type SeasonName,
} from './art'
import { letters, widthOf } from './halls'
import { facade, panels } from './houses'
import type { Building } from './map'
import { type Big, edged } from './works'

/**
 * The kindergarten beside the Osterfeldschule. Plan, flat roofs and solar panels are those of
 * the aerial image, which also shows slides and a sandpit; the coloured front, the fence of
 * pencils and the wooden ship are invented.
 */

const INK = '#2f2a2c',
  SNOW = '#f4f8fc',
  FRAME = '#f8f6ee',
  /** Crayons: red, orange, yellow, green, blue and violet, each with its light and its shade */
  CRAYONS = [
    ['#d9483a', '#f07a68', '#96302a'],
    ['#e8872e', '#f8ae62', '#a85a18'],
    ['#f2c12e', '#ffe07a', '#b58a14'],
    ['#4a9a52', '#7cc47c', '#2f6a3a'],
    ['#3a7ad8', '#74a8f0', '#25549a'],
    ['#8a5bb0', '#b48ad4', '#5f3a80'],
  ],
  [RED, , YELLOW, GREEN, BLUE] = CRAYONS,
  WOOD = ['#8a5a34', '#b07f4c', '#d0a06a']

/** So high is the front. */
const WALL = 34

/** Each part of the building has a colour. */
const GROUPS: Record<string, string[]> = { rot: RED, gelb: YELLOW, blau: BLUE }
const groupOf = (b: Building) => GROUPS[b.roof] ?? GREEN

/* The front */

/** How wide the parts of a front are, before they are fitted to it. */
const WIDE: Record<string, number> = { w: 30, d: 17, p: 21, e: 52 }

function pane(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  lit: boolean,
) {
  R(g, x, y, w, h, lit ? '#ffd98a' : '#6ea3b8')
  R(g, x, y, w, h * 0.4, lit ? '#fff0bd' : '#a5d3df')
  if (!lit) R(g, x + w * 0.2, y, w * 0.2, h, '#c9e8ee')
}

const PICTURES: ((g: Ctx, x: number, y: number) => void)[] = [
  // A tree frog, as they live in the village
  (g, x, y) => {
    disc(g, x, y + 2, 6, 4.5, GREEN[0])
    disc(g, x, y + 3.5, 4, 2.5, '#cfe8a0')
    for (const s of [-1, 1]) {
      disc(g, x + s * 3.5, y - 3, 2, 2, GREEN[0])
      disc(g, x + s * 3.5, y - 3, 1, 1, '#ffffff')
      R(g, x + s * 3.5, y - 3, 0.5, 0.5, INK)
      R(g, x + s * 6 - 1, y + 5.5, 3, 1, GREEN[2])
    }
    R(g, x - 2.5, y + 1, 5, 0.5, INK)
  },
  // A hedgehog
  (g, x, y) => {
    disc(g, x - 1, y + 1, 6, 5, '#7a5238')
    for (let i = 0; i < 9; i++)
      R(g, x - 6 + i * 1.2, y - 3 + Math.abs(i - 4) * 0.6, 0.5, 2, '#b98a60')
    disc(g, x + 4.5, y + 3, 2.5, 2, '#e8c094')
    R(g, x + 6.5, y + 2.5, 1, 1, INK)
    R(g, x + 4.5, y + 2, 0.5, 0.5, INK)
    for (const u of [-4, 0]) R(g, x + u, y + 5.5, 2, 1, '#4a3222')
  },
  // A ladybird
  (g, x, y) => {
    disc(g, x, y - 3.5, 3, 2.5, INK)
    disc(g, x, y + 1.5, 5.5, 5, RED[0])
    R(g, x, y - 3, 0.5, 9.5, INK)
    for (const [u, v] of [
      [-3, 0],
      [3, 0],
      [-2, 3.5],
      [2.5, 3.5],
    ])
      disc(g, x + u, y + v, 1, 1, INK)
  },
  // The sun
  (g, x, y) => {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      line(
        g,
        x,
        y,
        x + Math.cos(a) * 7.5,
        y + Math.sin(a) * 7.5,
        1,
        CRAYONS[1][0],
      )
    }
    disc(g, x, y, 4.5, 4.5, YELLOW[0])
    for (const u of [-1.5, 1.5]) R(g, x + u, y - 1, 0.5, 1, INK)
    R(g, x - 1, y + 1.5, 2.5, 0.5, INK)
  },
]

/** The print of a small hand */
function hand(g: Ctx, x: number, y: number, tone: string) {
  R(g, x, y, 2, 2, tone)
  for (const u of [0, 1]) R(g, x + u, y - 1.5, 0.5, 1.5, tone)
  R(g, x + 2, y + 0.5, 1, 0.5, tone)
}

/** The parts of the front, fitted to its width. */
function partsOf(b: Building) {
  const kinds = [...(b.hall?.front ?? '')],
    all = kinds.reduce((sum, kind) => sum + WIDE[kind], 0),
    k = (b.w * 8) / all
  let x = 0
  return kinds.map((kind, n) => {
    const w = WIDE[kind] * k
    x += w
    return { kind, n, x: x - w, w }
  })
}

function front(g: Ctx, b: Building, y: number, sn: boolean, lit: boolean) {
  const w = b.w * 8,
    tones = groupOf(b)
  facade(g, 1, y - WALL, w, WALL, 'creme')
  R(g, 1, y - 5, w, 5, tones[0])
  R(g, 1, y - 5, w, 0.5, tones[1])
  R(g, 1, y - 1, w, 1, tones[2])
  for (const { kind, n, x: from, w: wide } of partsOf(b)) {
    const x = 1 + from,
      mid = Math.round(x + wide / 2)
    if (kind === 'w') {
      // Low windows, so that the small ones can look out
      const left = x + 3,
        each = (wide - 7) / 3,
        tone = CRAYONS[(n * 2 + b.x) % 6]
      R(g, left - 1, y - 27, wide - 4, 21, tone[0])
      R(g, left - 1, y - 27, wide - 4, 0.5, tone[1])
      for (let i = 0; i < 3; i++) {
        const at = left + i * each
        pane(g, at + 0.5, y - 25.5, each - 1, 4, lit)
        pane(g, at + 0.5, y - 20.5, each - 1, 12.5, lit)
        // What they have cut out of paper
        const k = hash(b.x + n, i, 971)
        if (k < 0.7)
          disc(
            g,
            at + each / 2,
            y - 12,
            2,
            2,
            CRAYONS[Math.floor(k * 50) % 6][k < 0.35 ? 1 : 0],
          )
      }
      R(g, left - 2, y - 6.5, wide - 2, 1.5, sn ? SNOW : '#e4dfd2')
    } else if (kind === 'd') {
      R(g, mid - 7, y - 26, 14, 26, FRAME)
      R(g, mid - 6, y - 25, 12, 25, tones[0])
      pane(g, mid - 4.5, y - 23.5, 9, 18, lit)
      R(g, mid + 4.5, y - 11, 1, 3, FRAME)
    } else if (kind === 'p') {
      R(g, mid - 10, y - 28, 20, 20, CRAYONS[(n + b.x) % 6][2])
      R(g, mid - 9, y - 27, 18, 18, n % 2 ? '#dcecf4' : '#fbf0d0')
      PICTURES[(b.x + n) % PICTURES.length](g, mid, y - 18)
    } else if (kind === 'e') {
      // The entrance below a roof on two crayons
      for (const u of [-9, 1]) {
        R(g, mid + u - 0.5, y - 25, 9, 25, FRAME)
        R(g, mid + u, y - 24, 8, 24, GREEN[0])
        pane(g, mid + u + 1, y - 22.5, 6, 15, lit)
      }
      for (const u of [-20, 17]) {
        R(g, mid + u, y - 28, 3, 28, u < 0 ? RED[0] : YELLOW[0])
        R(g, mid + u, y - 28, 1, 28, u < 0 ? RED[1] : YELLOW[1])
        R(g, mid + u, y - 3, 3, 3, WOOD[2])
      }
      R(g, mid - 23, y - 31, 46, 4, sn ? SNOW : RED[0])
      R(g, mid - 23, y - 28, 46, 1, RED[2])
      // Prints of hands beside the door, one for each child
      for (let i = 0; i < 4; i++) {
        hand(g, mid - 16.5 + (i % 2) * 3.5, y - 18 + i * 3.4, CRAYONS[i][0])
        hand(g, mid + 11 + (i % 2) * 3, y - 18 + i * 3.4, CRAYONS[5 - i][0])
      }
    }
  }
}

/** Letters of all colours, which stand on the edge of the roof. */
function name(g: Ctx, text: string, mid: number, y: number, lit: boolean) {
  let x = Math.round(mid - (widthOf(text, 1) + text.length - 1) / 2)
  ;[...text].forEach((c, i) => {
    const [main, light] = CRAYONS[i % 6]
    for (const [u, v] of [
      [-0.5, 0],
      [0.5, 0],
      [0, -0.5],
      [0, 0.5],
      [0.5, 1],
    ])
      letters(g, c, x + u, y + v, 1, INK)
    letters(g, c, x, y, 1, lit ? light : main)
    x += widthOf(c, 1) + 2
  })
}

/** One of the buildings, and how far it reaches to the left of its place. */
export function kitaHouse(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const joins = b.hall?.joins ?? '',
    tones = groupOf(b),
    W = b.w * 8 + 2,
    D = b.h * 8 + 14 - WALL,
    [c, g] = mk(W, D + WALL)
  front(g, b, D + WALL, sn, lit)
  // Gravel and moss on the flat roof, and the seams of its sheets
  for (let x = 0; x < W; x += 0.5)
    for (let y = 0; y < D; y += 0.5) {
      const k = hash(x * 2, y * 2, 972)
      R(
        g,
        x,
        y,
        0.5,
        0.5,
        sn
          ? k < 0.1
            ? '#dbe6f2'
            : '#eef3fa'
          : x % 46 < 0.5
            ? '#8a9186'
            : k < 0.12
              ? '#98a094'
              : k > 0.92
                ? '#bcc3b6'
                : '#aab2a5',
      )
    }
  // Domes that let in light
  for (let x = 22; x < W - 20; x += b.solar ? 88 : 46) {
    const y = b.solar ? 9 : D / 2 - 8
    R(g, x + 1, y + 2, 15, 13, 'rgba(25,30,50,.3)')
    R(g, x, y, 15, 13, '#dfe4e4')
    R(g, x + 1, y + 1, 13, 11, lit ? '#ffd98a' : '#8cc0cf')
    if (!lit) R(g, x + 2, y + 2, 5, 3, '#e6f7fa')
    if (sn) R(g, x + 1, y + 1, 13, 5, SNOW)
  }
  if (b.solar) {
    const rows = Math.floor((D - 36) / 11)
    for (const x of [14, W / 2 + 12]) {
      const wide = Math.floor((W / 2 - 28) / 8.5) * 8.5
      R(g, x, 27 + rows * 11, wide + 1, 2, 'rgba(25,30,50,.3)')
      panels(g, x, x + wide - 8.5, () => 27, rows, 0)
    }
  }
  // The coloured edge
  const top = sn ? SNOW : tones[0]
  for (const [side, x] of [
    ['w', 0],
    ['e', W - 3],
  ] as const)
    if (!joins.includes(side)) {
      R(g, x, 0, 3, D, top)
      R(g, x + (x ? 0 : 2.5), 3, 0.5, D - 6, tones[2])
    }
  R(g, 0, 0, W, 3, top)
  R(g, 0, 3, W, 0.5, tones[2])
  R(g, 0, D - 4, W, 5, tones[0])
  R(g, 0, D - 4, W, 1, sn ? SNOW : tones[1])
  R(g, 0, D + 1, W, 2, 'rgba(30,25,45,.32)')
  if (b.hall?.front.includes('e')) name(g, 'KINDERGARTEN', W / 2, D - 12, lit)
  else if (b.solar) name(g, 'VORSTADTSTROLCHE', W / 2, D - 12, lit)
  return { c: outline(c, INK), ov: 2 }
}

/** The lights behind the windows: from the left and above the ground. */
export const kitaLights = (b: Building): [number, number][] =>
  partsOf(b).flatMap(({ kind, x, w }): [number, number][] =>
    kind === 'p' ? [] : [[x + w / 2, 16]],
  )

/* The track for the trikes */

const LANE = ['#6d6b74', '#77757e'].map((tone) => rgb(tone)),
  SOFT = ['#5aa886', '#66b391', '#4f9a7a'].map((tone) => rgb(tone)),
  PALE = rgb('#f4f2e8'),
  SUNNY = rgb('#f2c12e')

/** The ground of the track, seen from its middle; `w` and `h` are its size in units. */
export function track(
  x: number,
  y: number,
  w: number,
  h: number,
  win: boolean,
  snow: Rgb[],
): Rgb {
  const k = hash(x * 2, y * 2, 973)
  if (win) return snow[k < 0.12 ? 1 : 0]
  // A lane that leads around an island, like a street
  const long = w / 2 - h / 2,
    r = Math.hypot(Math.max(0, Math.abs(x) - long), y),
    out = h / 2 - 3,
    inside = out - 17,
    mid = (out + inside) / 2
  if (r > out || r < inside) {
    if (r < inside && Math.hypot(Math.abs(x) - 14, y) < 5)
      return Math.hypot(Math.abs(x) - 14, y) < 2 ? SUNNY : PALE
    return SOFT[k < 0.1 ? 1 : k > 0.9 ? 2 : 0]
  }
  if (r > out - 1 || r < inside + 1) return PALE
  // Where one crosses
  if (y > 0 && Math.abs(x) < 9 && Math.floor((x + 90) / 3) % 2) return PALE
  const along = r > Math.abs(y) + 0.01 ? Math.atan2(y, x) * mid : x
  if (
    Math.abs(r - mid) < 0.6 &&
    ((along % 10) + 10) % 10 < 5 &&
    !(y > 0 && Math.abs(x) < 11)
  )
    return PALE
  return LANE[k < 0.12 ? 1 : 0]
}

/* The fence */

/** Unit `i` of a fence of crayons; its foot is at x and y. */
export function pencils(
  g: Ctx,
  x: number,
  y: number,
  i: number,
  flat: boolean,
  sn: boolean,
) {
  // One crayon takes four units along the fence. Seen from the end they overlap.
  const n = Math.floor(i / 4),
    u = i % 4,
    [main, light, dark] = CRAYONS[n % 6],
    up = n % 2 ? 12 : 11
  if (!flat) {
    if (u) return
    R(g, x - 1, y - up + 2, 3, up - 1, main)
    R(g, x - 1, y - up + 2, 1, up - 1, light)
    R(g, x + 1.5, y - up + 2, 0.5, up - 1, dark)
    R(g, x - 0.5, y - up + 0.5, 2, 1.5, WOOD[2])
    R(g, x, y - up - 0.5, 1, 1, sn ? SNOW : dark)
    return
  }
  for (const v of [8, 4]) R(g, x, y - v, 1, 1.5, '#a9afb8')
  if (u === 3) return
  R(g, x, y - up + 2, 1, up - 2, [light, main, dark][u])
  if (u === 1) R(g, x, y - up - 1, 1, 3, sn ? SNOW : main)
  R(g, x, y - up + 0.5, 1, 1.5, WOOD[2])
  if (u === 1) R(g, x, y - up - 1, 1, 1.5, sn ? SNOW : main)
}

/* What stands in the garden */

/** A large crayon beside the gate */
const post =
  ([main, light, dark]: string[]) =>
  (sn: boolean) =>
    edged(7, 34, (g) => {
      R(g, 0.5, 8, 6, 25, main)
      R(g, 0.5, 8, 2, 25, light)
      R(g, 5, 8, 1.5, 25, dark)
      for (const y of [11, 30]) R(g, 0.5, y, 6, 1, dark)
      for (let y = 0; y < 8; y += 0.5) {
        const w = 1 + (y / 8) * 5
        R(g, 3.5 - w / 2, y, w, 0.5, y < 3 ? main : WOOD[2])
      }
      if (sn) R(g, 2, 0, 3, 2, SNOW)
    })

/** A wooden ship to climb on, with a mast, a sail and a net. */
const ship = (sn: boolean) =>
  edged(92, 78, (g) => {
    // Mast, sail and flag
    R(g, 43, 4, 3, 50, WOOD[1])
    R(g, 43, 4, 1, 50, WOOD[2])
    for (let y = 0; y < 27; y += 0.5) {
      const swell = Math.sin((y / 27) * Math.PI) * 3
      R(
        g,
        24 - swell,
        11 + y,
        42 + swell * 2,
        0.5,
        Math.floor(y / 5.4) % 2 ? RED[0] : '#fbf7ea',
      )
    }
    R(g, 22, 9, 46, 2, WOOD[0])
    if (sn) R(g, 22, 8.5, 46, 1, SNOW)
    // The moon bear sails along.
    disc(g, 45, 24, 7, 6.5, WOOD[0])
    for (const u of [-5.5, 5.5]) disc(g, 45 + u, 18.5, 2.5, 2.5, WOOD[0])
    disc(g, 45, 26.5, 3.5, 2.5, '#e8c094')
    for (const u of [-3, 3]) R(g, 44.5 + u, 22.5, 1, 1.5, INK)
    R(g, 44, 25, 2, 1.5, INK)
    for (let x = 0; x < 15; x += 0.5)
      R(g, 46 + x, 0.5 + Math.sin(x / 3), 0.5, 7, x < 7.5 ? BLUE[0] : YELLOW[0])
    // The net up to the crow's nest
    for (let i = 0; i <= 4; i++) {
      line(g, 44, 10 + i * 9, 8 + i * 2, 50, 0.5, '#4a3a30')
      line(g, 46, 10 + i * 9, 80 - i * 2, 50, 0.5, '#4a3a30')
    }
    // The hull of boards, higher at bow and stern
    for (let x = 2; x < 90; x += 0.5) {
      const u = (x - 46) / 44,
        rise = Math.abs(u) ** 3 * 13,
        rim = 52 - rise,
        foot = 76 - Math.abs(u) ** 4 * 15
      for (let y = rim; y < foot; y += 0.5) {
        const board = Math.floor((y - rim) / 5),
          seam = (y - rim) % 5 < 0.5,
          k = hash(Math.floor((x + board * 11) / 22), board, 974)
        R(
          g,
          x,
          y,
          0.5,
          0.5,
          seam ? '#5f3c22' : WOOD[k < 0.4 ? 1 : k < 0.5 ? 0 : 2],
        )
      }
      R(g, x, rim - 1.5, 0.5, 2, sn ? SNOW : BLUE[0])
      R(g, x, rim + 5, 0.5, 2.5, BLUE[0])
    }
    for (const x of [25, 45, 65]) {
      disc(g, x, 64, 4.5, 4.5, YELLOW[0])
      disc(g, x, 64, 3, 3, '#35302f')
    }
    // The wheel, and a ladder
    disc(g, 70, 44, 5, 5, WOOD[0])
    disc(g, 70, 44, 3.5, 3.5, WOOD[2])
    line(g, 65, 44, 75, 44, 1, WOOD[0])
    line(g, 70, 39, 70, 49, 1, WOOD[0])
    for (const x of [34, 54]) R(g, x, 53, 1, 23, '#4a3a30')
    R(g, 11, 47, 3, 3, YELLOW[2])
  })

/** A frame of wood with sand, a castle, a bucket and a sail against the sun */
const sandpit = (sn: boolean) =>
  edged(58, 52, (g) => {
    R(g, 1, 24, 56, 26, WOOD[0])
    R(g, 1, 24, 56, 3, sn ? SNOW : WOOD[2])
    R(g, 1, 46, 56, 4, WOOD[1])
    R(g, 1, 46, 56, 1, sn ? SNOW : WOOD[2])
    R(g, 4, 27, 50, 19, sn ? '#e8eff7' : '#e8c988')
    if (!sn) {
      for (let i = 0; i < 90; i++)
        R(
          g,
          4 + hash(i, 1, 975) * 49,
          27 + hash(i, 2, 975) * 18,
          1,
          0.5,
          i % 3 ? '#d2ae6a' : '#f6dfa8',
        )
      // The castle
      R(g, 13, 33, 14, 9, '#d2ae6a')
      for (const x of [12, 18, 24]) {
        R(g, x, 29, 4, 13, '#dfbb78')
        R(g, x, 28, 1, 1, '#dfbb78')
        R(g, x + 3, 28, 1, 1, '#dfbb78')
      }
      R(g, 18.5, 37, 3, 5, '#9a7a44')
      R(g, 20, 23, 0.5, 5, INK)
      R(g, 20.5, 23, 4, 2.5, RED[0])
      // Bucket and spade
      R(g, 36, 36, 6, 6, BLUE[0])
      R(g, 35.5, 35, 7, 1.5, BLUE[1])
      R(g, 46, 32, 1, 8, YELLOW[0])
      R(g, 45, 39, 3, 4, YELLOW[2])
    }
    // The sail
    for (const x of [3, 53]) R(g, x, 6, 1.5, 42, '#a9afb8')
    for (let x = 0; x < 56; x += 0.5) {
      const sag = Math.sin((x / 56) * Math.PI) * 4
      R(
        g,
        1 + x,
        2 + sag,
        0.5,
        15 - sag * 0.6,
        x % 14 < 7 ? YELLOW[0] : CRAYONS[1][0],
      )
      if (sn) R(g, 1 + x, 2 + sag, 0.5, 3, SNOW)
      R(g, 1 + x, 16 + sag * 0.4, 0.5, 1, CRAYONS[1][2])
    }
  })

/** A hut of living willow */
const tipi = (season: SeasonName) =>
  edged(44, 54, (g) => {
    const bare = wintry(season) || season === 'kahl',
      leaves =
        season === 'herbst'
          ? ['#a87a2c', '#cf9f3c', '#e8c25a']
          : ['#3f7a3a', '#5c9c4a', '#86bf62']
    for (let i = -4; i <= 4; i++) {
      line(g, 22 + i * 0.8, 3, 22 + i * 4.8, 52, 1, WOOD[i % 2 ? 0 : 1])
      line(g, 22 + i * 1.5, 0, 22 - i * 0.8, 9, 1, WOOD[0])
    }
    for (let y = 12; y < 50; y += 6)
      for (const s of [-1, 1])
        line(g, 22 + s * 3, y, 22 + s * (2 + y * 0.35), y + 2, 0.5, WOOD[0])
    for (let i = 0; i < (bare ? 0 : 420); i++) {
      const y = 7 + hash(i, 1, 976) * 43,
        half = 2 + y * 0.38,
        x = 22 + (hash(i, 2, 976) * 2 - 1) * half
      if (y > 27 && Math.abs(x - 22) < 6) continue
      R(g, x, y, 2, 1, leaves[Math.floor(hash(i, 3, 976) * 3)])
    }
    for (let y = 27; y < 52; y += 0.5) {
      const w = Math.min(11, 3 + (y - 27) * 1.2)
      R(g, 22 - w / 2, y, w, 0.5, '#33291f')
    }
    if (wintry(season) && season !== 'kahl') R(g, 17, 2, 10, 2, SNOW)
  })

/** A kitchen for soup of mud */
const mud = (sn: boolean) =>
  edged(40, 40, (g) => {
    R(g, 1, 2, 38, 18, WOOD[1])
    for (let x = 1; x < 39; x += 6) R(g, x, 2, 0.5, 18, WOOD[0])
    R(g, 0, 0, 40, 3, sn ? SNOW : GREEN[0])
    R(g, 3, 12, 34, 1.5, WOOD[2])
    for (const [x, tone] of [
      [5, RED[0]],
      [11, BLUE[0]],
      [27, YELLOW[0]],
    ] as const)
      R(g, x, 8, 4, 4, tone)
    for (const x of [19, 23]) {
      R(g, x, 5, 0.5, 6, '#a9afb8')
      disc(g, x, 11, 1, 1, '#d5d9de')
    }
    R(g, 0, 20, 40, 5, sn ? SNOW : WOOD[2])
    R(g, 1, 25, 38, 14, WOOD[1])
    R(g, 1, 25, 38, 1, WOOD[0])
    disc(g, 9, 22, 5.5, 2, '#a9afb8')
    disc(g, 9, 22, 4, 1, '#6b4a2e')
    R(g, 23, 17, 10, 5, '#5f6774')
    R(g, 22, 18, 12, 1, '#8a919c')
    disc(g, 28, 17, 5, 1.5, '#6b4a2e')
    // The oven
    R(g, 21, 27, 14, 10, '#4a4750')
    R(g, 23, 29, 10, 6, '#2f2a2c')
    R(g, 23, 28, 10, 0.5, '#a9afb8')
    for (const x of [5, 11]) disc(g, x, 30, 1.5, 1.5, RED[0])
  })

/** Beds in boxes that are low enough for everybody */
const beds = (season: SeasonName) =>
  edged(52, 30, (g) => {
    const cold = wintry(season),
      [red, , yellow, , blue] = CRAYONS
    ;[red, yellow, blue].forEach((tones, n) => {
      const x = 1 + n * 17
      R(g, x, 16, 15, 13, tones[0])
      R(g, x, 16, 15, 1, tones[1])
      R(g, x, 22, 15, 0.5, tones[2])
      R(g, x + 1, 13, 13, 4, '#5a3d2a')
      if (cold) {
        if (season !== 'kahl') R(g, x + 1, 12.5, 13, 3, SNOW)
        return
      }
      for (let i = 0; i < 4; i++) {
        const at = x + 2 + i * 3.2,
          // Sunflowers, lettuce and strawberries
          up = n === 0 ? (season === 'fruehling' ? 5 : 11 - (i % 2) * 2) : 3
        R(g, at, 15 - up, 1, up, GREEN[2])
        R(g, at - 1, 14 - up / 2, 3, 1, GREEN[0])
        if (n === 0) {
          disc(g, at, 14 - up, 2, 2, YELLOW[0])
          disc(g, at, 14 - up, 0.5, 0.5, WOOD[0])
        } else {
          disc(g, at, 13, 2, 1.5, n === 1 ? GREEN[1] : GREEN[0])
          if (n === 2) R(g, at, 13.5, 1, 1, RED[0])
        }
      }
    })
  })

/** A table and stools like toadstools */
const stools = (sn: boolean) =>
  edged(40, 20, (g) => {
    const cap = (x: number, y: number, r: number) => {
      R(g, x - r * 0.35, y, r * 0.7, r * 1.1, '#f1e8d6')
      disc(g, x, y, r, r * 0.55, sn ? SNOW : RED[0])
      if (sn) return
      for (const [u, v] of [
        [-0.5, -0.1],
        [0.1, -0.3],
        [0.5, 0.1],
        [-0.1, 0.2],
      ])
        R(g, x + u * r, y + v * r, 1, 1, '#ffffff')
    }
    cap(20, 7, 9)
    cap(6, 12, 5)
    cap(34, 12, 5)
  })

/** A shed of many colours, with a board for chalk */
const shed = (sn: boolean) =>
  edged(38, 50, (g) => {
    for (let x = 2; x < 36; x += 4) {
      const [main, light] = CRAYONS[((x - 2) / 4) % 6]
      R(g, x, 18, 4, 31, mix(main, '#f4ecd8', 0.25))
      R(g, x, 18, 0.5, 31, light)
    }
    R(g, 5, 26, 13, 23, '#3a3440')
    R(g, 7, 40, 8, 1.5, RED[0])
    disc(g, 8, 45, 2.5, 2.5, '#1f1c22')
    disc(g, 14, 45, 2.5, 2.5, '#1f1c22')
    R(g, 21, 27, 12, 10, WOOD[2])
    R(g, 22, 28, 10, 8, '#2f4a40')
    line(g, 24, 34, 27, 30, 0.5, '#f4f2ea')
    line(g, 27, 30, 30, 34, 0.5, '#f4f2ea')
    for (let y = 0; y < 18; y += 0.5)
      R(
        g,
        y < 15 ? 1.5 - y * 0.1 : 0,
        y,
        36 + (y < 15 ? y * 0.2 : 2),
        0.5,
        sn ? SNOW : y % 4 < 0.5 ? GREEN[2] : GREEN[0],
      )
    R(g, 0, 18, 38, 1.5, WOOD[0])
  })

const trike = () =>
  edged(16, 13, (g) => {
    for (const [x, r] of [
      [3, 2.5],
      [13, 3],
    ]) {
      disc(g, x, 12.5 - r, r, r, '#25242c')
      disc(g, x, 12.5 - r, 1, 1, '#d5d9de')
    }
    line(g, 3, 8, 11, 7, 1.5, BLUE[0])
    line(g, 13, 9, 11, 2, 1, BLUE[0])
    R(g, 9, 1, 4, 1, INK)
    R(g, 3, 5, 5, 1.5, INK)
  })

/** A small red car to push oneself along */
const car = () =>
  edged(18, 13, (g) => {
    R(g, 1, 5, 16, 5, RED[0])
    R(g, 1, 5, 16, 1, RED[1])
    R(g, 11, 2, 5, 4, RED[0])
    R(g, 7, 3.5, 1, 3, INK)
    R(g, 6, 2.5, 3, 1, INK)
    R(g, 1, 7, 2, 1.5, '#fff0bd')
    for (const x of [4, 14]) {
      disc(g, x, 10, 2.5, 2.5, '#25242c')
      disc(g, x, 10, 1, 1, '#d5d9de')
    }
  })

const thing = (
  solid: [half: number, deep: number],
  reach: [side: number, up: number],
  draw: (sn: boolean, season: SeasonName) => Big,
) => ({
  solid,
  reach,
  draw: (season: string) => draw(season === 'winter', season as SeasonName),
})

/** Kinds of things on the map, see `YARD`. */
export const KITA_THINGS = {
  kita_post_red: thing([0.45, 0.5], [8, 40], post(RED)),
  kita_post_blue: thing([0.45, 0.5], [8, 40], post(BLUE)),
  kita_ship: thing([5.2, 1.8], [50, 82], ship),
  kita_sandpit: thing([3.6, 3], [34, 56], sandpit),
  kita_tipi: thing([2.4, 1.4], [26, 58], (_, season) => tipi(season)),
  kita_mud: thing([2.4, 1.2], [24, 44], mud),
  kita_beds: thing([3.2, 1.4], [30, 34], (_, season) => beds(season)),
  kita_stools: thing([2.3, 0.9], [24, 24], stools),
  kita_shed: thing([2.4, 2.2], [24, 54], shed),
  kita_trike: thing([0.9, 0.4], [12, 16], trike),
  kita_car: thing([1, 0.5], [12, 16], car),
}
