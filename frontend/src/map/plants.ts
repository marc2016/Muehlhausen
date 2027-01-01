import {
  wintry,
  blob,
  bush,
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  outline,
  put,
  R,
  type SeasonName,
} from './art'

// Pixel art of what grows between the trees: grasses, wild flowers, shrubs and dead wood.

type Tones = readonly string[]

/** Blades and stems: dark, middle, light, tip. */
const GREEN: Record<SeasonName, Tones> = {
  fruehling: ['#4f9438', '#66ad40', '#8fd058', '#b5e274'],
  sommer: ['#37792d', '#4f9a38', '#77bd48', '#cfc873'],
  herbst: ['#7d6d2c', '#a08d3a', '#c4ad52', '#e2cd80'],
  winter: ['#8a7750', '#ab9668', '#cdba8c', '#ffffff'],
  kahl: ['#7a6a44', '#9a8858', '#b9a676', '#cdbd90'],
}

/** One blade from the ground up; it leans more towards its tip. */
function blade(
  g: Ctx,
  x: number,
  foot: number,
  h: number,
  lean: number,
  [dark, mid, light, tip]: Tones,
  ear = false,
) {
  for (let i = 0; i < h; i += 0.5) {
    const t = i / h
    R(
      g,
      x + lean * t * t,
      foot - i,
      0.5,
      0.5,
      t < 0.3 ? dark : t < 0.7 ? mid : t < 0.92 ? light : tip,
    )
  }
  if (ear)
    for (let i = 0; i < 3; i += 0.5)
      R(
        g,
        x + lean + (i % 1 ? 0.5 : -0.5),
        foot - h - i + 1,
        1,
        0.5,
        i % 1 ? tip : light,
      )
}

function tuft(
  g: Ctx,
  s: SeasonName,
  v: number,
  w: number,
  foot: number,
  tall: number,
  n: number,
) {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5
    blade(
      g,
      w / 2 + t * w * 0.42,
      foot,
      tall * (0.55 + hash(i, v, 61) * 0.45),
      t * w * 0.6 + (hash(v, i, 62) - 0.5) * 2,
      GREEN[s],
      tall > 8 && hash(i, v, 63) < 0.45,
    )
  }
}

/** Paints a flower whose middle is at x, y. */
type Bloom = (g: Ctx, x: number, y: number, i: number, v: number) => void

const flat =
  (petals: string, heart: string): Bloom =>
  (g, x, y) => {
    R(g, x - 1, y - 0.5, 2.5, 1.5, petals)
    R(g, x - 0.5, y - 1, 1.5, 2.5, petals)
    R(g, x, y, 0.5, 0.5, heart)
  }
const small =
  (petals: string, heart: string): Bloom =>
  (g, x, y) => {
    R(g, x - 0.5, y, 1.5, 0.5, petals)
    R(g, x, y - 0.5, 0.5, 1.5, petals)
    R(g, x, y, 0.5, 0.5, heart)
  }
const spike =
  (a: string, b: string): Bloom =>
  (g, x, y, i) => {
    for (let k = 0; k < 5; k += 0.5)
      R(
        g,
        x - (k > 1 ? 0.5 : 0),
        y + k,
        k > 1 ? 1.5 : 0.5,
        0.5,
        (k * 2 + i) % 2 ? a : b,
      )
  }
const umbel =
  (light: string, shade: string): Bloom =>
  (g, x, y) => {
    R(g, x - 1.5, y, 3.5, 0.5, light)
    R(g, x - 1, y - 0.5, 2.5, 0.5, light)
    R(g, x - 1, y + 0.5, 0.5, 0.5, shade)
    R(g, x + 1, y + 0.5, 0.5, 0.5, shade)
  }

interface Flower {
  stems: number
  tall: number
  bloom: Bloom
  /** Leaves along the stem, not only at its foot. */
  leafy?: boolean
}

const FLOWERS = {
  daisy: { stems: 6, tall: 2, bloom: small('#ffffff', '#ffd23c') },
  dandelion: {
    stems: 4,
    tall: 3.5,
    bloom: (g, x, y, i) =>
      i % 3 === 2
        ? flat('#eef2ee', '#c9cfc6')(g, x, y, i, 0)
        : flat('#ffd21f', '#f0a818')(g, x, y, i, 0),
  },
  buttercup: { stems: 6, tall: 6, bloom: small('#ffe03a', '#e0a818') },
  clover: { stems: 5, tall: 3, bloom: small('#e59ac4', '#c56a9e') },
  cowparsley: {
    stems: 5,
    tall: 11,
    bloom: umbel('#fffdf4', '#c9d8b0'),
    leafy: true,
  },
  yarrow: {
    stems: 5,
    tall: 7,
    bloom: umbel('#f7efe6', '#d3b8b8'),
    leafy: true,
  },
  poppy: { stems: 5, tall: 7, bloom: flat('#e8382a', '#2b1a24') },
  cornflower: { stems: 5, tall: 7, bloom: flat('#4f6fe8', '#2c3aa0') },
  camomile: { stems: 6, tall: 5, bloom: flat('#ffffff', '#ffc928') },
  knapweed: { stems: 5, tall: 7, bloom: small('#b05ac0', '#7c3890') },
  chicory: {
    stems: 4,
    tall: 8,
    bloom: small('#8fb0ff', '#5a7cf0'),
    leafy: true,
  },
  loosestrife: {
    stems: 5,
    tall: 12,
    bloom: spike('#c44aa4', '#e07cc4'),
    leafy: true,
  },
  marigold: { stems: 6, tall: 3, bloom: flat('#ffc81f', '#e08f12') },
  daffodil: { stems: 4, tall: 5, bloom: flat('#ffe14d', '#f08a1f') },
  anemone: { stems: 7, tall: 2.5, bloom: flat('#fbfbff', '#f2d24a') },
  goldenrod: {
    stems: 5,
    tall: 9,
    bloom: spike('#e8b422', '#ffd95a'),
    leafy: true,
  },
  aster: { stems: 6, tall: 6, bloom: flat('#a583dc', '#ffd23c') },
  // Those of the gardens
  tulip: {
    stems: 6,
    tall: 6,
    bloom: (g, x, y, i, v) => {
      const [dark, light] = [
        ['#d3263a', '#f2566a'],
        ['#f0a81c', '#ffd84a'],
        ['#e0669c', '#f9a5c6'],
        ['#7c3a9c', '#a868c8'],
      ][v % 4]
      R(g, x - 0.5, y - 1, 2, 2, i % 2 ? dark : light)
      R(g, x - 0.5, y - 1.5, 0.5, 0.5, light)
      R(g, x + 1, y - 1.5, 0.5, 0.5, light)
      R(g, x + 1, y, 0.5, 1, dark)
    },
  },
  hyacinth: { stems: 6, tall: 4.5, bloom: spike('#4c5cd0', '#8c9cf4') },
  forgetmenot: { stems: 9, tall: 3.5, bloom: small('#7fb4ff', '#ffe36a') },
  lavender: { stems: 9, tall: 8, bloom: spike('#7a52c0', '#ab8ae8') },
  phlox: {
    stems: 7,
    tall: 9,
    bloom: (g, x, y, i, v) => {
      const [dark, light] = [
        ['#d0489a', '#f58cc8'],
        ['#e8dff0', '#ffffff'],
      ][v % 2]
      disc(g, x, y, 1.5, 1, dark)
      R(g, x - 1 + (i % 2), y - 1, 1.5, 1, light)
    },
    leafy: true,
  },
  delphinium: {
    stems: 5,
    tall: 14,
    bloom: spike('#3450c8', '#7b9cff'),
    leafy: true,
  },
  marguerite: {
    stems: 8,
    tall: 7,
    bloom: flat('#ffffff', '#ffc21c'),
    leafy: true,
  },
  coneflower: {
    stems: 7,
    tall: 8,
    bloom: flat('#ffc020', '#4a2a18'),
    leafy: true,
  },
  sunflower: {
    stems: 3,
    tall: 17,
    bloom: (g, x, y) => {
      disc(g, x, y, 2.5, 2.5, '#f5a81a')
      disc(g, x, y, 2, 2, '#ffd02e')
      disc(g, x, y, 1, 1, '#5a3318')
    },
    leafy: true,
  },
  dahlia: {
    stems: 6,
    tall: 9,
    bloom: (g, x, y, _, v) => {
      const [dark, light] = [
        ['#b8203c', '#ea4a5a'],
        ['#e0701c', '#ffa848'],
        ['#a83a8c', '#e070c0'],
      ][v % 3]
      disc(g, x, y, 1.5, 1.5, dark)
      disc(g, x - 0.5, y - 0.5, 0.5, 0.5, light)
    },
    leafy: true,
  },
  stonecrop: {
    stems: 8,
    tall: 5,
    bloom: (g, x, y, i) => {
      disc(g, x, y, 1.5, 0.5, '#a83c5c')
      R(g, x - 1, y - 0.5, 2, 0.5, i % 2 ? '#dc7490' : '#c85a78')
    },
    leafy: true,
  },
  // These bloom in the snow.
  christmasrose: { stems: 5, tall: 4, bloom: flat('#fdeef0', '#d8c43a') },
  snowdrop: {
    stems: 6,
    tall: 4,
    bloom: (g, x, y) => {
      R(g, x, y - 1, 0.5, 0.5, '#7cc75a')
      R(g, x - 0.5, y - 0.5, 1.5, 1.5, '#ffffff')
      R(g, x - 1, y + 0.5, 0.5, 0.5, '#dfe8f4')
      R(g, x + 1, y + 0.5, 0.5, 0.5, '#dfe8f4')
    },
  },
} satisfies Record<string, Flower>

export type FlowerName = keyof typeof FLOWERS

/** Paints a single flower of a kind, without its stem. */
export const blossom = (
  g: Ctx,
  name: FlowerName,
  x: number,
  y: number,
  i: number,
) => (FLOWERS[name] as Flower).bloom(g, x, y, i, i)

function flower(
  g: Ctx,
  s: SeasonName,
  name: FlowerName,
  v: number,
  w: number,
  foot: number,
) {
  const f: Flower = FLOWERS[name],
    tones = GREEN[wintry(s) || s === 'herbst' ? 'sommer' : s]
  for (let i = 0; i < 5; i++)
    blade(g, w / 2 - 2 + i, foot, 1.5 + hash(i, v, 64) * 2, (i - 2) * 1.2, [
      tones[0],
      tones[1],
      tones[2],
      tones[2],
    ])
  for (let i = 0; i < f.stems; i++) {
    const t = (i + 0.5) / f.stems - 0.5,
      x = w / 2 + t * 5,
      h = f.tall * (0.5 + hash(i, v, 65) * 0.5),
      // The stems do not all stand in one line.
      from = foot - Math.floor(hash(v, i, 79) * 5) / 2,
      lean = t * (4 + f.tall * 0.5)
    blade(g, x, from, h, lean, [tones[0], tones[0], tones[1], tones[1]])
    if (f.leafy)
      for (let k = 1.5; k < h - 2; k += 2)
        R(
          g,
          x + lean * (k / h) ** 2 - (k % 4 < 2 ? 1 : 0),
          from - k,
          1.5,
          0.5,
          tones[1],
        )
    f.bloom(
      g,
      Math.round((x + lean) * 2) / 2,
      Math.round((from - h) * 2) / 2,
      i,
      v,
    )
  }
}

/** What flowers leave behind for the winter: brown stalks, with snow on them if it lies. */
function stalks(g: Ctx, s: SeasonName, v: number, w: number, foot: number) {
  for (let i = 0; i < 4; i++) {
    const x = w / 2 - 3 + i * 2,
      h = 6 + hash(i, v, 66) * 5
    blade(g, x, foot, h, (i - 1.5) * 1.3, [
      '#6b5238',
      '#7d6245',
      '#8f7352',
      '#8f7352',
    ])
    const X = x + (i - 1.5) * 1.3
    R(g, X - 1, foot - h, 2.5, 0.5, '#6b5238')
    if (s === 'winter') R(g, X - 1, foot - h - 0.5, 2.5, 0.5, '#fff')
  }
}

function fern(g: Ctx, s: SeasonName, v: number, w: number, foot: number) {
  const p = {
    fruehling: ['#3f8a35', '#64b341', '#94d35a'],
    sommer: ['#235f2c', '#35803a', '#5ba548'],
    herbst: ['#8a4f1e', '#b8742a', '#d99b3f'],
    winter: ['#6d5236', '#8c6d4a', '#f4f9ff'],
    kahl: ['#5f4a32', '#7c6242', '#9a7d56'],
  }[s]
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * (0.1 + (0.8 * (i + 0.5)) / 7),
      l = 7 + hash(i, v, 67) * 3
    for (let k = 1; k < l; k += 0.5) {
      const t = k / l,
        x = w / 2 + Math.cos(a) * k * 1.1,
        y = foot + Math.sin(a) * k + t * t * 3.5 * Math.abs(Math.cos(a)),
        leaf = (1 - t) * 1.8 + 0.5
      R(g, x, y, 0.5, 0.5, p[0])
      if (k % 1) {
        R(g, x - leaf / 2, y - 0.5, leaf, 0.5, p[2])
        R(g, x - leaf / 2, y + 0.5, leaf, 0.5, p[1])
      }
    }
  }
}

function nettle(g: Ctx, s: SeasonName, v: number, w: number, foot: number) {
  const p =
    s === 'herbst'
      ? ['#5d6a2c', '#7b8436', '#9c9c48']
      : ['#1f5a30', '#2f7438', '#549448']
  for (let i = 0; i < 5; i++) {
    const x = w / 2 - 4 + i * 2,
      h = 7 + hash(i, v, 68) * 4
    R(g, x, foot - h, 0.5, h, p[0])
    for (let k = 0; k < h - 1; k += 1.5) {
      const r = 0.5 + Math.min(1.5, k * 0.4)
      R(g, x - r, foot - h + k, r * 2 + 0.5, 0.5, p[2])
      R(g, x - r, foot - h + k + 0.5, r * 2 + 0.5, 0.5, p[1])
    }
  }
}

function mushrooms(g: Ctx, v: number, w: number, foot: number) {
  const red = v % 2 === 0
  for (let i = 0; i < 3; i++) {
    const x = w / 2 - 3.5 + i * 3,
      h = 1.5 + hash(i, v, 69) * 2
    R(g, x, foot - h, 1, h, '#efe4cc')
    R(g, x - 1, foot - h - 0.5, 3, 1, red ? '#c93222' : '#8f5a30')
    R(g, x - 0.5, foot - h - 1, 2, 0.5, red ? '#e2503a' : '#b07a48')
    if (red) R(g, x + (i % 2) * 0.5, foot - h - 0.5, 0.5, 0.5, '#fff')
  }
}

/** Broad leaves that arch over each other. */
function hosta(g: Ctx, s: SeasonName, v: number, w: number, foot: number) {
  const p = {
    fruehling: ['#3f8a45', '#66b45a', '#a6dc84'],
    sommer: ['#2c6e4a', '#4a9560', '#a9d79a'],
    herbst: ['#8f7424', '#bd9c34', '#e6cc62'],
    winter: ['#6d5236', '#8c6d4a', '#f4f9ff'],
    kahl: ['#5f4a32', '#7c6242', '#9a7d56'],
  }[s]
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (0.06 + (0.88 * ((i * 4) % 9)) / 8),
      l = 4.5 + hash(i, v, 85) * 2,
      x = w / 2 + Math.cos(a) * l,
      y = foot - 1 + Math.sin(a) * l * 0.8
    disc(g, x, y + 0.5, 2, 1.5, p[0])
    disc(g, x, y, 1.5, 1, p[1])
    R(g, x - 1.5, y - 1, 2.5, 0.5, p[2])
  }
}

/** Tall grass with feathery plumes; it stays until spring. */
function plume(g: Ctx, s: SeasonName, v: number, foot: number) {
  tuft(g, s, v, 20, foot, 9, 17)
  for (let i = 0; i < 5; i++) {
    const h = 9 + hash(i, v, 86) * 4,
      x = 10 + (i - 2) * 2.5
    blade(g, x, foot, h, (i - 2) * 0.8, GREEN[s])
    for (let k = 0; k < 5; k += 0.5)
      R(
        g,
        x + (i - 2) * 0.8 - (k > 1 && k < 4 ? 0.5 : 0),
        foot - h - 4 + k,
        k > 1 && k < 4 ? 1.5 : 0.5,
        0.5,
        (k * 2 + i) % 3 ? '#e8d8b4' : '#cbb486',
      )
  }
}

/** Box, cut to a ball */
function boxball(s: SeasonName, v: number): Canvas {
  const [c, g] = mk(15, 14),
    r = 5.5 + (v % 3) * 0.7
  put(
    g,
    blob(
      15,
      14,
      [[7.5, 13 - r, r]],
      ['#1f5230', '#2f6c36', '#478a40', '#74ad52'],
      v,
    ),
    0,
    0,
  )
  if (s === 'winter')
    for (let i = 0; i < 11; i++)
      R(
        g,
        7.5 + (hash(i, v, 87) - 0.5) * r * 1.4,
        14 - r * 2 + hash(v, i, 88) * 3,
        2,
        1,
        '#f4f9ff',
      )
  return outline(c, '#17331c')
}

/** A shrub: a round picture of leaves, flowers or berries, and bare twigs in winter. */
function shrub(
  s: SeasonName,
  v: number,
  leaves: Tones,
  autumn: Tones,
  flowers: string | null,
  berries: string | null,
  tall: number,
  blooms: SeasonName = 'fruehling',
  evergreen = false,
): Canvas {
  const w = 30,
    [c, g] = mk(w, tall)
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9 - 0.5
    line(
      g,
      w / 2 + t * 5,
      tall - 0.5,
      w / 2 + t * 24,
      tall * (0.16 + Math.abs(t) * 0.55 + hash(i, v, 70) * 0.14),
      0.5,
      i % 2 ? '#6f5642' : '#584334',
    )
  }
  const spread = (
    n: number,
    dot: (x: number, y: number, i: number) => void,
  ) => {
    for (let i = 0; i < n; i++) {
      const a = hash(i, v, 71) * 6.28,
        r = Math.sqrt(hash(v, i, 72)) * 0.86
      dot(
        w / 2 + Math.cos(a) * r * 12,
        tall * 0.45 + Math.sin(a) * r * tall * 0.36,
        i,
      )
    }
  }
  if (wintry(s) && !evergreen) {
    spread(26, (x, y, i) => {
      line(g, x, y, x + (i % 2 ? 2 : -2), y - 2, 0.5, '#6f5642')
      if (s === 'winter') R(g, x - 0.5, y - 0.5, 3, 1, '#f4f9ff')
    })
  } else
    put(
      g,
      blob(
        w,
        tall,
        [
          [11 + v * 2.5, tall * 0.33, tall * 0.31],
          [6.5, tall * (0.62 - v * 0.05), tall * 0.24],
          [23, tall * (0.47 + v * 0.05), tall * 0.25],
          [15, tall * 0.64, tall * 0.29],
        ],
        (s === 'herbst' ? autumn : leaves) as string[],
        v + tall,
      ),
      0,
      0,
    )
  if (s === 'winter' && evergreen)
    spread(24, (x, y) => R(g, x - 1, y - tall * 0.12, 3, 1, '#f4f9ff'))
  if (flowers && s === blooms)
    spread(60, (x, y, i) =>
      R(g, x, y, i % 3 ? 1 : 1.5, 1, i % 4 ? flowers : '#fff'),
    )
  if (berries && (s === 'herbst' || wintry(s)))
    spread(s === 'herbst' ? 30 : 9, (x, y) => R(g, x, y, 1, 1, berries))
  return outline(
    c,
    wintry(s) ? '#4a3a34' : s === 'herbst' ? '#4d2a18' : '#1f3a20',
  )
}

const SHRUBS: Record<string, (s: SeasonName, v: number) => Canvas> = {
  hawthorn: (s, v) =>
    shrub(
      s,
      v,
      ['#2c5f2e', '#417a36', '#639a44', '#93bf5c'],
      ['#8a3a1c', '#b05a22', '#cf8230', '#e8ac4c'],
      '#fff4f0',
      '#c4261e',
      26,
    ),
  elder: (s, v) =>
    shrub(
      s,
      v,
      ['#2a6a33', '#3f8538', '#66a646', '#a2cd62'],
      ['#7f7a28', '#a39a34', '#c6b848', '#e2d774'],
      '#fbf6d8',
      '#2a2038',
      25,
      'sommer',
    ),
  hazel: (s, v) =>
    shrub(
      s,
      v,
      ['#3c7030', '#56893a', '#7ba84a', '#abcb6c'],
      ['#a07a1e', '#c69c2c', '#e2c046', '#f4e07c'],
      null,
      null,
      28,
    ),
  dogrose: (s, v) =>
    shrub(
      s,
      v,
      ['#2f6a38', '#458540', '#6ba54c', '#9dca66'],
      ['#7d5a24', '#a07c30', '#c09c42', '#dcc068'],
      '#f7b7cc',
      '#e23a1c',
      19,
      'sommer',
    ),
  rhododendron: (s, v) =>
    shrub(
      s,
      v,
      ['#1f5434', '#2f6e3c', '#4a8c48', '#7bb060'],
      ['#1f5434', '#2f6e3c', '#4a8c48', '#7bb060'],
      ['#d650a0', '#e87a5a', '#b45ad0', '#f07ab0'][v % 4],
      null,
      23,
      'fruehling',
      true,
    ),
  forsythia: (s, v) =>
    s === 'fruehling'
      ? shrub(
          s,
          v,
          ['#b88a10', '#dcae18', '#f6cf2c', '#ffe866'],
          [],
          '#ffe23a',
          null,
          24,
        )
      : shrub(
          s,
          v,
          ['#3a7a30', '#549438', '#7cb448', '#b0d668'],
          ['#8c6a24', '#b08c30', '#cfae40', '#e8cf66'],
          null,
          null,
          24,
        ),
  lilac: (s, v) =>
    shrub(
      s,
      v,
      ['#2f6a3c', '#458846', '#6ca850', '#a0cd6c'],
      ['#7a7430', '#9c963c', '#bcb44e', '#d8d078'],
      v % 2 ? '#a878d8' : '#d8a8e8',
      null,
      28,
    ),
  currant: (s, v) =>
    shrub(
      s,
      v,
      ['#357a34', '#4e943c', '#76b24a', '#a8d36a'],
      ['#8a5a20', '#ac7a2c', '#c89a3c', '#e2bc5c'],
      '#d81f2c',
      null,
      16,
      'sommer',
    ),
  rose: (s, v) =>
    shrub(
      s,
      v,
      ['#2a6034', '#3f7c3c', '#609c48', '#90c062'],
      ['#5c6a2c', '#7c8436', '#9c9c48', '#bcb864'],
      ['#e02c44', '#f88cb0', '#ffd0a0', '#fff0e4'][v % 4],
      '#d8401c',
      16,
      'sommer',
    ),
}

function bramble(s: SeasonName, v: number): Canvas {
  const [c, g] = mk(26, 15)
  if (s !== 'winter')
    put(
      g,
      blob(
        26,
        15,
        [
          [7, 10, 5.5],
          [14, 8, 6],
          [20, 10, 5],
        ],
        s === 'herbst'
          ? ['#5a3a24', '#7a4a28', '#8f7434', '#b89a48']
          : ['#1f5230', '#2f6c36', '#4b8a40', '#7bb052'],
        v,
      ),
      0,
      0,
    )
  // Shoots that arch to the ground
  for (let i = 0; i < 5; i++)
    for (let t = 0; t <= 1; t += 0.04)
      R(
        g,
        13 + (i - 2) * 5.5 * t,
        14 - Math.sin(t * Math.PI * 0.86) * (7 + (i % 2) * 4),
        0.5,
        0.5,
        s === 'winter' ? '#7a4a4a' : '#7c5a4a',
      )
  if (s === 'winter')
    for (let i = 0; i < 9; i++)
      R(g, 5 + i * 2, 5 + hash(i, v) * 6, 1.5, 0.5, '#fff')
  else if (s !== 'fruehling')
    for (let i = 0; i < 12; i++)
      R(
        g,
        5 + hash(i, v, 73) * 16,
        6 + hash(v, i, 74) * 6,
        1,
        1,
        i % 3 ? '#251c3a' : '#a82a3a',
      )
  return outline(c, s === 'winter' ? '#54403c' : '#1f3a20')
}

function stump(s: SeasonName): Canvas {
  const [c, g] = mk(14, 10)
  disc(g, 6.5, 7, 6, 2, '#5a4231')
  R(g, 2, 3, 10, 5, '#75563f')
  for (let i = 0; i < 6; i++)
    R(g, 2.5 + i * 1.6, 4, 0.5, 4, i % 2 ? '#5a4231' : '#927056')
  disc(g, 6.5, 2.5, 4.5, 1.5, s === 'winter' ? '#ffffff' : '#d3ac74')
  if (s !== 'winter') {
    disc(g, 6.5, 2.5, 2, 0.5, '#b48a54')
    R(g, 2, 5, 3, 1.5, '#5f8f3e')
  }
  return outline(c, '#33261d')
}

function log(s: SeasonName, v: number): Canvas {
  const [c, g] = mk(32, 10)
  R(g, 3, 3, 27, 5, '#6d5240')
  R(g, 3, 3, 27, 1, s === 'winter' ? '#ffffff' : '#8f6f58')
  R(g, 3, 7, 27, 1, '#4c392d')
  for (let i = 0; i < 14; i++)
    R(
      g,
      5 + hash(i, v, 75) * 22,
      4 + hash(v, i, 76) * 3,
      2.5,
      0.5,
      i % 2 ? '#4c392d' : '#8f6f58',
    )
  if (s !== 'winter')
    for (let i = 0; i < 12; i++)
      R(
        g,
        8 + hash(i, v, 77) * 15,
        2.5 + hash(v, i, 78),
        2.5,
        1,
        i % 2 ? '#5f8f3e' : '#7dae50',
      )
  disc(g, 3, 5, 1.5, 2, '#d3ac74')
  disc(g, 3, 5, 0.5, 1, '#a67c4a')
  return outline(c, '#33261d')
}

const GRASSES = {
  grass: { w: 16, tall: 7, n: 13 },
  tallgrass: { w: 18, tall: 12, n: 15 },
  sedge: { w: 20, tall: 10, n: 17 },
}

export type PlantName =
  | FlowerName
  | keyof typeof GRASSES
  | 'stalks'
  | 'fern'
  | 'hosta'
  | 'plume'
  | 'boxball'
  | 'rhododendron'
  | 'forsythia'
  | 'lilac'
  | 'currant'
  | 'rose'
  | 'nettle'
  | 'mushrooms'
  | 'hawthorn'
  | 'elder'
  | 'hazel'
  | 'dogrose'
  | 'bush'
  | 'bramble'
  | 'stump'
  | 'log'

/** These are stiff and are also seen from further away. */
export const WOODY: ReadonlySet<PlantName> = new Set<PlantName>([
  'hawthorn',
  'elder',
  'hazel',
  'dogrose',
  'boxball',
  'rhododendron',
  'forsythia',
  'lilac',
  'currant',
  'rose',
  'bush',
  'bramble',
  'stump',
  'log',
])

export const isFlower = (name: PlantName): name is FlowerName => name in FLOWERS

/** Insects come to these. */
export const inBloom = (name: PlantName, season: SeasonName) =>
  isFlower(name) ||
  ((name === 'bramble' || name === 'rose') && season === 'sommer')

/** How many pictures there are of each plant. */
export const VARIANTS = 4

export function plant(season: SeasonName, name: PlantName, v: number): Canvas {
  if (name === 'bush') return bush(season, v)
  if (name === 'bramble') return bramble(season, v)
  if (name === 'boxball') return boxball(season, v)
  if (name === 'stump') return stump(season)
  if (name === 'log') return log(season, v)
  if (SHRUBS[name]) return SHRUBS[name](season, v)
  const w = 24,
    h = name === 'sunflower' || name === 'delphinium' ? 22 : 18,
    [c, g] = mk(w, h)
  if (name in GRASSES) {
    const { tall, n, w: wide } = GRASSES[name as keyof typeof GRASSES]
    g.translate((w - wide) / 2, 0)
    tuft(g, season, v, wide, h - 0.5, tall, n)
  } else if (name === 'fern') fern(g, season, v, w, h - 1)
  else if (name === 'hosta') hosta(g, season, v, w, h - 0.5)
  else if (name === 'plume') {
    g.translate(2, 0)
    plume(g, season, v, h - 0.5)
  } else if (name === 'nettle') nettle(g, season, v, w, h - 0.5)
  else if (name === 'mushrooms') mushrooms(g, v, w, h)
  else if (name === 'stalks') stalks(g, season, v, w, h - 0.5)
  else flower(g, season, name as FlowerName, v, w, h - 0.5)
  return c
}

/** The same plant in the wind: its top moves by so many pixels, its foot stays. */
export function bent(c: Canvas, by: number): Canvas {
  if (!by) return c
  const [o, g] = mk(c.w, c.h)
  for (let y = 0; y < c.height; y++) {
    const t = 1 - y / c.height
    g.drawImage(
      c,
      0,
      y,
      c.width,
      1,
      Math.round(by * t * t * 1.6) / 2,
      y / 2,
      c.w,
      0.5,
    )
  }
  return o
}
