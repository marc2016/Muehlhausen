import {
  wintry,
  type Ctx,
  disc,
  hash,
  type Look,
  mix,
  noise,
  person,
  put,
  R,
  type Rgb,
  rgb,
  type SeasonName,
} from './art'
import { label } from './houses'
import { type Big, edged } from './works'

// The lake: its jetty, its slipway, its ice in winter, and what stands on its shore.

const INK = '#3a2118',
  SNOW = '#f4f8fc'

const WOOD = ['#c9a06a', '#b98d58', '#a67a48', '#8a5f38'].map(rgb),
  WHITE = rgb('#f1f6fb'),
  CONCRETE = ['#b7b2a7', '#a39e93', '#8d887e', '#d8d3c8'].map(rgb),
  ICE = ['#a9cde2', '#b8d8ea', '#c6e2f0'].map(rgb),
  CRACK = rgb('#8db8d2'),
  MARK = rgb('#e8f5fb'),
  DRIFT = ['#f3f8fc', '#d6e4f1'].map(rgb)

/** Half a unit of a jetty; `u` and `v` count from its corner, `w` is its width. */
export function plankAt(u: number, v: number, w: number, winter: boolean): Rgb {
  const row = Math.floor(v / 8),
    shade = hash(row, w, 3)
  if (v % 8 === 7 || u < 2 || u >= w - 2) return WOOD[3]
  if (winter && noise(u, v, 14, 4) > 0.42) return WHITE
  return hash(u >> 2, v, 5) < 0.08
    ? WOOD[2]
    : WOOD[shade < 0.3 ? 0 : shade < 0.8 ? 1 : 2]
}

/** Half a unit of the slipway: ribbed concrete that goes on below the water. */
export function rampAt(
  u: number,
  v: number,
  w: number,
  deep: number,
  winter: boolean,
): Rgb {
  const h = hash(u, v, 8),
    k =
      u < 4 || u >= w - 4
        ? CONCRETE[3]
        : v % 12 < 2
          ? CONCRETE[2]
          : h < 0.1
            ? CONCRETE[1]
            : CONCRETE[0]
  if (winter && deep < 0 && noise(u, v, 16, 3) > 0.55) return WHITE
  if (deep < 0) return k
  const part = Math.min(0.8, 0.3 + deep / 45)
  return k.map((c, i) => c * (1 - part) + [63, 127, 150][i] * part) as Rgb
}

/** Half a unit of ice, `w` units inside the shore (negative). */
export function iceAt(X: number, Y: number, w: number): Rgb {
  const x = X / 2,
    y = Y / 2,
    h = hash(X, Y, 63),
    cloud = noise(x, y, 46, 61) * 0.7 + noise(x, y, 11, 62) * 0.3,
    // Nobody has swept the snow off along the shore.
    swept = w + noise(x, y, 22, 68) * 34 < -8
  if (cloud > 0.72 || (!swept && noise(x, y, 9, 64) > 0.35))
    return DRIFT[h < 0.12 ? 1 : 0]
  if (Math.abs(noise(x, y, 60, 65) - 0.5) < 0.007) return CRACK
  if (Math.abs(noise(x + 900, y, 34, 66) - 0.5) < 0.012) return MARK
  if (noise(x * 0.35 + y * 0.9, x * 0.5, 7, 67) > 0.86 || h < 0.03) return MARK
  return ICE[cloud > 0.64 ? 0 : cloud > 0.45 ? 1 : 2]
}

/** The posts that carry a jetty, in units from the corner of the picture. */
export function posts(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  winter: boolean,
) {
  R(g, x, y + h, w, 1.5, '#5a3a22')
  const post = (a: number, b: number) => {
    R(g, a - 0.5, b - 6, 4, 9, INK)
    R(g, a, b - 5.5, 3, 8, '#8a5f38')
    R(g, a, b - 5.5, 3, 1.5, winter ? '#ffffff' : '#e8e2d0')
  }
  if (h > w)
    for (let b = y + 60; b < y + h; b += 44) {
      post(x - 2, b)
      post(x + w - 1, b)
    }
  else
    for (const a of [x, x + w - 3]) {
      post(a, y + 2)
      post(a, y + h)
    }
}

/** An invented person, dressed for the cold. */
const SELLER: Look = {
  skin: '#e8b08a',
  hair: '#6e4630',
  hl: '#9a6a48',
  shirt: '#3f7f5a',
  pants: '#3a4a6a',
  shoe: '#2a2420',
  hat: '#d9483a',
  headgear: 'beanie',
  scarf: '#fff3dc',
  apron: true,
}

/** Who sells hot cocoa in winter, between the pot and the cups. */
function cocoaBar(g: Ctx) {
  g.save()
  g.beginPath()
  g.rect(12, 32, 52, 16)
  g.clip()
  put(g, person(SELLER, 0, 0), 31, 32)
  g.restore()
  R(g, 15, 40, 11, 8, '#c3c9d2')
  R(g, 15, 40, 1.5, 8, '#eef1f5')
  R(g, 14, 39, 13, 1.5, '#8a92a0')
  R(g, 20, 37.5, 1.5, 1.5, INK)
  for (const x of [50, 56]) {
    R(g, x, 43.5, 4, 4.5, '#d9483a')
    R(g, x, 43, 4, 1, '#fff8ea')
    R(g, x + 4, 44.5, 1, 2, '#d9483a')
    R(g, x + 1, 40, 0.5, 2, '#cfe0ec')
    R(g, x + 2, 38, 0.5, 2, '#cfe0ec')
  }
}

const hut = (sn: boolean, cocoa: boolean) =>
  edged(76, 64, (g) => {
    for (let i = 0; i < 68; i++)
      R(
        g,
        4 + i,
        24,
        1,
        40,
        i % 6 === 5 ? '#8a4a30' : i % 6 ? '#c0684a' : '#d27a54',
      )
    R(g, 12, 32, 52, 16, '#4a2b28')
    R(g, 12, 32, 52, 1, '#2b1a24')
    if (cocoa) cocoaBar(g)
    else
      for (const [x, colour] of [
        [18, '#ffd24a'],
        [25, '#5fae45'],
        [32, '#fff3dc'],
        [48, '#66a8e0'],
        [55, '#fff3dc'],
      ] as [number, string][])
        R(g, x, 41, 4, 7, colour)
    R(g, 10, 48, 56, 4, '#e8c896')
    R(g, 10, 51, 56, 1, '#8a5f38')
    for (let i = 0; i < 9; i++) {
      R(g, 2 + i * 8, 22, 8, 8, i % 2 ? '#fff8ea' : '#d9483a')
      R(g, 3 + i * 8, 30, 6, 1.5, i % 2 ? '#e4d8c0' : '#a83426')
    }
    R(g, 0, 8, 76, 14, sn ? SNOW : '#7a4a34')
    if (!sn) for (let y = 8; y < 22; y += 3.5) R(g, 0, y, 76, 0.5, '#5a3424')
    R(g, 14, 0, 48, 13, '#fff3dc')
    label(g, cocoa ? 'Heißer Kakao' : 'Bootsverleih', 38, 6.5, 7, INK)
  })

const ring = () =>
  edged(14, 34, (g) => {
    R(g, 6, 12, 2, 22, '#e8e2d0')
    disc(g, 6.5, 8, 6, 6, '#f2f2ea')
    for (const [x, y] of [
      [1, 3],
      [9, 3],
      [1, 11],
      [9, 11],
    ])
      R(g, x, y, 3.5, 3.5, '#d9483a')
    disc(g, 6.5, 8, 2.6, 2.6, '#7a5a3a')
  })

function board(w: number, lines: [string, number][], bg: string, fg: string) {
  const h = lines.reduce((sum, [, size]) => sum + size * 1.3 + 1, 4)
  return edged(w, h + 14, (g) => {
    R(g, 5, h, 3, 14, '#8a5f38')
    R(g, w - 8, h, 3, 14, '#8a5f38')
    R(g, 0, 0, w, h, bg)
    for (const y of [1.5, h - 2]) R(g, 1.5, y, w - 3, 0.5, mix(bg, fg, 0.4))
    let y = 3
    for (const [text, size] of lines) {
      label(g, text, w / 2, y + size * 0.75, size, fg)
      y += size * 1.3 + 1
    }
  })
}

/** A wicker beach chair with its hood, as they stand on German beaches. */
const chair = (sn: boolean) =>
  edged(20, 25, (g) => {
    R(g, 0, 2, 20, 21, '#d8b070')
    for (let y = 3; y < 23; y += 2) R(g, 0, y, 20, 0.5, '#b0854a')
    R(g, 0, 0, 20, 4, sn ? SNOW : '#e8c88a')
    for (let x = 2; x < 18; x += 2)
      R(g, x, 6, 2, 12, x % 4 ? '#4a86c4' : '#fff8ea')
    R(g, 2, 6, 16, 1, '#2a5690')
    R(g, 1, 17, 18, 4, sn ? SNOW : '#66a8e0')
    R(g, 1, 20.5, 18, 0.5, '#2a5690')
    R(g, 1, 23, 3, 2, '#8a5f38')
    R(g, 16, 23, 3, 2, '#8a5f38')
  })

/** What stands at the lake; like `LARGE` of the building sites. */
export const SHORE: Record<string, (season: SeasonName) => Big> = {
  boat_hut: (s) => hut(s === 'winter', wintry(s)),
  lifebuoy: ring,
  slip_sign: () =>
    board(
      50,
      [
        ['Boote', 8],
        ['einlassen', 8],
      ],
      '#3f7fc0',
      '#ffffff',
    ),
  lake_board: (s) =>
    wintry(s)
      ? board(
          58,
          [
            ['Eisfläche', 8],
            ['Schlittschuhe frei', 5.5],
          ],
          '#2f6f8f',
          '#ffffff',
        )
      : board(
          58,
          [
            ['Badesee', 8],
            ['Rundweg 2 km', 5.5],
          ],
          '#3f7f5a',
          '#fff8ea',
        ),
  beach_chair: (s) => chair(s === 'winter'),
}
