import {
  type Bark,
  blob,
  branches,
  type Canvas,
  type Ctx,
  disc,
  half,
  hash,
  line,
  mix,
  mk,
  noise,
  outline,
  pixels,
  put,
  R,
  type SeasonName,
  tree,
  trunk,
  wintry,
} from './art'

// The kinds of broad-leaved trees that grow around Mühlhausen, and the pine.

/** Four colours from dark to light. */
type Leaves = [string, string, string, string]

interface Kind {
  /** The size of the picture in units. */
  w: number
  h: number
  /** Width of the trunk and where it goes into the crown. */
  trunk: [width: number, top: number]
  bark: Bark
  /** Balls of leaves: middle and radius. */
  crown: number[][]
  summer: Leaves
  autumn: Leaves
  /** How steeply the bare branches rise, from 0 for wide to 1 for upright. */
  rise: number
}

const KINDS = {
  oak: {
    w: 78,
    h: 82,
    trunk: [11, 48],
    bark: ['#66503c', '#86705a', '#46362a'],
    crown: [
      [39, 18, 16],
      [20, 25, 14],
      [58, 25, 14],
      [12, 39, 11],
      [66, 39, 11],
      [39, 37, 18],
      [26, 46, 12],
      [53, 46, 12],
    ],
    summer: ['#28552a', '#3d7130', '#5b8f3a', '#8bb350'],
    autumn: ['#6b3d1c', '#8f5a26', '#b37c34', '#d6a955'],
    rise: 0.1,
  },
  beech: {
    w: 64,
    h: 92,
    trunk: [9, 56],
    bark: ['#8a8780', '#aeaba3', '#65625c'],
    crown: [
      [32, 14, 12],
      [22, 26, 13],
      [43, 27, 13],
      [32, 40, 17],
      [17, 45, 13],
      [48, 46, 13],
      [32, 54, 14],
    ],
    summer: ['#1d5a35', '#2e783e', '#4c9a48', '#86c65f'],
    autumn: ['#8c3f18', '#b8621f', '#d98a2f', '#f2b950'],
    rise: 0.6,
  },
  lime: {
    w: 62,
    h: 84,
    trunk: [8, 56],
    bark: ['#6d5a49', '#8d7963', '#4c3e33'],
    crown: [
      [31, 14, 11],
      [31, 28, 17],
      [18, 36, 14],
      [44, 36, 14],
      [31, 46, 17],
      [15, 50, 10],
      [47, 50, 10],
    ],
    summer: ['#336d2b', '#4b8e34', '#71b045', '#a9d568'],
    autumn: ['#a0801c', '#caa82a', '#e8ce48', '#fbee8a'],
    rise: 0.5,
  },
  maple: {
    w: 62,
    h: 78,
    trunk: [8, 46],
    bark: ['#7a5a42', '#9c7859', '#573f2e'],
    crown: [
      [31, 17, 15],
      [17, 27, 13],
      [45, 27, 13],
      [31, 36, 17],
      [16, 41, 11],
      [46, 41, 11],
    ],
    summer: ['#246b34', '#35863a', '#51a542', '#82c84f'],
    autumn: ['#9c3b1e', '#c9561f', '#ea8429', '#ffb845'],
    rise: 0.35,
  },
  ash: {
    w: 64,
    h: 92,
    trunk: [7, 42],
    bark: ['#7d7667', '#9f9786', '#5b5548'],
    crown: [
      [34, 14, 11],
      [20, 23, 12],
      [47, 25, 12],
      [32, 33, 15],
      [14, 40, 10],
      [51, 42, 11],
      [30, 48, 13],
    ],
    summer: ['#3a6f33', '#55893c', '#7aa84c', '#aecb6e'],
    autumn: ['#84872c', '#a7a838', '#c9c652', '#e6e27e'],
    rise: 0.7,
  },
  alder: {
    w: 46,
    h: 82,
    trunk: [6, 48],
    bark: ['#4b4037', '#655649', '#332b25'],
    crown: [
      [23, 11, 9],
      [16, 23, 10],
      [31, 24, 10],
      [23, 36, 13],
      [14, 45, 9],
      [32, 46, 9],
    ],
    summer: ['#1d4a30', '#2b6238', '#417c42', '#6b9f52'],
    autumn: ['#3f5429', '#587032', '#7a8a3e', '#a3a552'],
    rise: 0.6,
  },
  poplar: {
    w: 32,
    h: 106,
    trunk: [5, 74],
    bark: ['#6f6654', '#8f8570', '#4e4739'],
    crown: [
      [16, 9, 7],
      [16, 22, 9],
      [15, 36, 11],
      [17, 50, 12],
      [15, 64, 12],
      [16, 77, 10],
    ],
    summer: ['#2d6530', '#438239', '#66a247', '#9cc964'],
    autumn: ['#a3821e', '#c9a62c', '#e6cc4a', '#f8ea8c'],
    rise: 1,
  },
  chestnut: {
    w: 74,
    h: 82,
    trunk: [10, 54],
    bark: ['#6b5240', '#8a6e57', '#4a382b'],
    crown: [
      [37, 17, 15],
      [21, 28, 15],
      [54, 28, 15],
      [37, 40, 19],
      [15, 45, 12],
      [59, 45, 12],
    ],
    summer: ['#1f5630', '#2f7037', '#4a8f3f', '#7cb552'],
    autumn: ['#7a4a1c', '#a56a24', '#cc9434', '#e8bf5c'],
    rise: 0.2,
  },
  fruit: {
    w: 48,
    h: 54,
    trunk: [6, 32],
    bark: ['#6e5645', '#8e735e', '#4d3b2f'],
    crown: [
      [24, 13, 11],
      [13, 20, 10],
      [35, 20, 10],
      [24, 27, 12],
      [15, 29, 8],
      [33, 29, 8],
    ],
    summer: ['#2f6b32', '#458639', '#68a546', '#9ccb62'],
    autumn: ['#94702a', '#b98f34', '#d8b248', '#efd578'],
    rise: 0.15,
  },
} satisfies Record<string, Kind>

/** `birch` is the tree of the drafts; the others are drawn here. */
export type TreeKind = keyof typeof KINDS | 'birch' | 'pine'

/** The colours of this season; in spring the leaves are young and light. */
const coloursOf = (kind: Kind, season: SeasonName): Leaves =>
  season === 'herbst'
    ? kind.autumn
    : season === 'fruehling'
      ? (kind.summer.map((c) => mix(c, '#cbe56a', 0.32)) as Leaves)
      : kind.summer

/** Something in the crown: flowers or fruit, only where there are leaves. */
function dots(
  c: Canvas,
  g: Ctx,
  seed: number,
  count: number,
  dot: (x: number, y: number, i: number) => void,
) {
  const { data } = g.getImageData(0, 0, c.width, c.height),
    leaf = (x: number, y: number) =>
      data[(Math.floor(y * 2) * c.width + Math.floor(x * 2)) * 4 + 3] > 0
  for (let i = 0; i < count; i++) {
    const x = half(3 + hash(i, seed, 51) * (c.w - 6)),
      y = half(3 + hash(seed, i, 52) * (c.h - 6))
    if (leaf(x, y) && leaf(x - 2, y) && leaf(x + 3, y) && leaf(x, y + 3))
      dot(x, y, i)
  }
}

export function species(
  season: SeasonName,
  name: TreeKind,
  seed: number,
): Canvas {
  if (name === 'birch') return tree(season, 'birke', seed)
  if (name === 'pine') return pine(season, seed)
  const k: Kind = KINDS[name],
    [c, g] = mk(k.w, k.h)
  trunk(g, k.w / 2, k.trunk[1], k.h - 1, k.trunk[0], k.bark, seed, {
    smooth: name === 'beech',
    shaded: !wintry(season),
  })
  if (wintry(season)) {
    branches(g, k.w, k.trunk, k.bark, k.rise, seed, season === 'winter')
    return outline(c, mix(k.bark[2], '#201818', 0.4))
  }
  const leaves = coloursOf(k, season),
    // No two trees of a kind are quite the same.
    crown = k.crown.map(([x, y, r], i) => [
      x + (hash(i, seed, 53) - 0.5) * 4,
      y + (hash(seed, i, 54) - 0.5) * 3,
      r * (0.92 + hash(i, seed, 55) * 0.12),
    ]),
    [crownC, q] = mk(k.w, k.h)
  put(q, blob(k.w, k.h, crown, leaves, seed + name.length * 7), 0, 0)
  if (name === 'fruit' && season === 'fruehling') {
    const pink = seed % 2
    dots(crownC, q, seed, 330, (x, y, i) =>
      R(q, x, y, 1.5, 1.5, i % 3 ? '#fff6f4' : pink ? '#f6b6cb' : '#ffe3ea'),
    )
  } else if (name === 'fruit')
    dots(crownC, q, seed, season === 'herbst' ? 34 : 14, (x, y) => {
      disc(q, x, y, 1, 1, seed % 2 ? '#d43a2a' : '#e0b32e')
      R(q, x, y - 0.5, 0.5, 0.5, '#fff0c8')
    })
  if (name === 'chestnut' && season === 'fruehling')
    dots(crownC, q, seed, 90, (x, y) => {
      R(q, x + 0.5, y - 1, 0.5, 1, '#fff')
      R(q, x, y, 1.5, 2, '#fffaf0')
      R(q, x, y + 1.5, 1.5, 0.5, '#f2b8b8')
    })
  if (name === 'lime' && season === 'sommer')
    dots(crownC, q, seed, 70, (x, y) => R(q, x, y, 1, 0.5, '#e4eba0'))
  put(g, crownC, 0, 0)
  return outline(c, mix(leaves[0], '#101820', 0.55))
}

/** A pine: a tall reddish trunk that carries flat clouds of needles. */
function pine(season: SeasonName, seed: number): Canvas {
  const [c, g] = mk(56, 92),
    snow = season === 'winter',
    bow = (y: number) => Math.sin(y * 0.045 + seed) * 2.5
  for (let y = 14; y < 91; y += 0.5) {
    const w = 3 + (y / 91) * 3.5 + Math.max(0, y - 87) * 0.6,
      x = 28 + bow(y) - bow(90) - w / 2,
      // The rough bark of the foot ends in flakes.
      low = y > 58 + (hash(y * 2, seed, 47) - 0.5) * 9
    R(g, x, y, w, 0.5, low ? '#6d4c38' : '#b06a3e')
    R(g, x, y, 1, 0.5, low ? '#8b6750' : '#d08a55')
    R(g, x + w - 1, y, 1, 0.5, low ? '#4b3427' : '#874c2c')
    if (hash(y * 2, seed, 45) < 0.4)
      R(
        g,
        x + hash(seed, y * 2, 46) * w,
        y,
        1,
        0.5,
        low ? '#4b3427' : '#874c2c',
      )
  }
  const p = ['#1d4a38', '#2c6245', '#467f50', '#76a563']
  for (const [x, y, rx, ry] of [
    [42, 41, 11, 5],
    [14, 35, 12, 5.5],
    [40, 26, 13, 6],
    [18, 20, 13, 6],
    [30, 11, 13, 7],
  ]) {
    line(g, 28, y + 9, x, y + 2, 1.5, '#874c2c')
    const w = rx * 2 + 6,
      h = ry * 2 + 6,
      mid = w / 2,
      cloud = blob(
        w,
        h,
        [
          [mid - rx * 0.55, h / 2 + 1, ry * 0.85],
          [mid + rx * 0.55, h / 2 + 1, ry * 0.8],
          [mid, h / 2, ry * 1.1],
        ],
        p,
        seed + x,
      )
    if (snow) {
      // The snow lies on top, and the needles look out below it.
      const q = cloud.getContext('2d')!,
        { data } = q.getImageData(0, 0, cloud.width, cloud.height)
      pixels(q, 0, 0, w, h, (X, Y) => {
        const at = (Y: number) =>
          Y >= 0 && data[(Y * cloud.width + X) * 4 + 3] > 0
        if (!at(Y)) return null
        const deep = 4 + Math.round(noise(X, y, 5, seed + x) * 6)
        return !at(Y - deep) ? '#f8fbff' : !at(Y - deep - 1) ? '#c3d5e8' : null
      })
    }
    put(g, cloud, x - mid, y - h / 2)
  }
  return outline(c, '#17332c')
}
