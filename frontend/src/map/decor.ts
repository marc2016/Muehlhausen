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
} from './art'
import type { Draw } from './houses'

// Pixel art of what people put into their gardens and beside their houses.

/** Body and lid of the bins for residual waste, paper, packaging and organic waste. */
const BINS = [
  ['#4a4e55', '#33363c'],
  ['#2f63a8', '#33363c'],
  ['#4a4e55', '#e8c020'],
  ['#4a4e55', '#3f8a45'],
]

/** Without a number its place is empty. */
const bins =
  (which: (number | null)[]): Draw =>
  (g, _, sn) => {
    which.forEach((n, i) => {
      if (n === null) return
      const [c, l] = BINS[n],
        x = i * 8
      R(g, x, 4, 7, 12, c)
      R(g, x + 5.5, 4, 1.5, 12, mix(c, '#000000', 0.3))
      R(g, x - 0.5, 2, 8, 2.5, l)
      R(
        g,
        x - 0.5,
        2,
        8,
        sn ? 1.5 : 0.5,
        sn ? '#ffffff' : mix(l, '#ffffff', 0.4),
      )
      R(g, x + 1, 7, 3, 0.5, '#0004')
      R(g, x + 0.5, 15.5, 2, 1.5, '#1c1c22')
    })
    return [which.length * 8, 17]
  }

const LONE = new Map<string, Canvas>()
/** A single bin for residual waste or, with a yellow lid, for packaging. */
export function lone(yellow: boolean, snow: boolean): Canvas {
  const key = `${yellow}${snow}`
  let c = LONE.get(key)
  if (!c) {
    const [d, g] = mk(8, 17)
    bins([yellow ? 2 : 0])(g, undefined as never, snow)
    LONE.set(key, (c = outline(d, '#2f2a20')))
  }
  return c
}

/** A pot with earth and something that suits the season */
function pot(g: Ctx, x: number, foot: number, clay: string) {
  R(g, x, foot - 6, 8, 1.5, mix(clay, '#ffffff', 0.25))
  R(g, x + 0.5, foot - 4.5, 7, 3, clay)
  R(g, x + 1, foot - 1.5, 6, 1.5, mix(clay, '#000000', 0.2))
  R(g, x + 6, foot - 4.5, 1.5, 3, mix(clay, '#000000', 0.2))
}

export const DECOR: Record<string, Draw> = {
  bins: bins([0, 1, 2, 3]),
  bins_three: bins([0, 1, 3]),
  bins_two: bins([2, 1]),
  // The same while the first one stands at the street
  bins_out: bins([null, 1, 2, 3]),
  bins_three_out: bins([null, 1, 3]),
  bins_two_out: bins([null, 1]),
  /** A wooden shed for the bins, with a green roof */
  bin_shed(g, _, sn) {
    R(g, 0, 4, 32, 15, '#8a5c36')
    for (let x = 0; x < 32; x += 2) R(g, x, 4, 0.5, 15, '#6b4527')
    for (const x of [1, 11.5, 22]) {
      R(g, x, 6, 9, 12, '#a97648')
      for (let y = 8; y < 18; y += 2) R(g, x, y, 9, 0.5, '#8a5c36')
      R(g, x + 7, 11, 1, 2, '#2b2b30')
    }
    R(g, 0, 1, 32, 3.5, sn ? '#ffffff' : '#5f8a3c')
    if (!sn)
      for (let i = 0; i < 22; i++)
        R(
          g,
          hash(i, 1, 141) * 31,
          0.5 + hash(i, 2, 141) * 3,
          1,
          0.5,
          i % 5 ? '#86b352' : '#e58ab0',
        )
    R(g, 0, 4.5, 32, 0.5, '#4d3119')
    return [32, 19]
  },
  water_butt(g, _, sn) {
    R(g, 1, 3, 9, 13, '#2f6b47')
    R(g, 2, 3, 1.5, 13, '#4c9166')
    R(g, 8, 3, 2, 13, '#1f4c32')
    for (const y of [6, 11]) R(g, 1, y, 9, 0.5, '#1f4c32')
    disc(g, 5.5, 3, 4.5, 1.5, sn ? '#ffffff' : '#3f7fae')
    if (!sn) R(g, 3, 2.5, 3, 0.5, '#a8d6ec')
    R(g, 5, 12.5, 1.5, 1.5, '#c9a23c')
    return [11, 16]
  },
  planter(g, S, sn) {
    pot(g, 0, 15, '#b8623c')
    if (!S.fl) {
      // A small conifer
      for (let i = 0; i < 5; i++)
        R(g, 3.5 - i * 0.6, 1 + i * 1.7, 1 + i * 1.2, 1.7, '#2f6c40')
      if (sn) {
        R(g, 3, 1, 2, 0.5, '#ffffff')
        R(g, 2, 5, 3, 0.5, '#ffffff')
      }
    } else {
      for (let i = 0; i < 9; i++)
        R(
          g,
          hash(i, 3, 142) * 6.5,
          4 + hash(i, 4, 142) * 4,
          2,
          2,
          i % 2 ? '#3f8a35' : '#5ba548',
        )
      for (let i = 0; i < 8; i++) {
        const x = hash(i, 5, 142) * 6.5,
          y = 2.5 + hash(i, 6, 142) * 5
        R(g, x, y, 1.5, 1.5, S.fl[i % 4])
        R(g, x + 0.5, y + 0.5, 0.5, 0.5, '#ffe88a')
      }
    }
    return [8, 15]
  },
  gnome(g, _, sn) {
    // Hat, face, beard, coat and boots
    for (let i = 0; i < 6; i++)
      R(g, 3.5 - i * 0.4, i, 1 + i * 0.8, 1, i % 2 ? '#d2322a' : '#e04a3c')
    if (sn) R(g, 2, 3.5, 3, 1, '#ffffff')
    R(g, 2, 6, 4, 2, '#f2b991')
    R(g, 2.5, 6.5, 0.5, 0.5, '#2b1a24')
    R(g, 4.5, 6.5, 0.5, 0.5, '#2b1a24')
    R(g, 3.5, 7, 1, 0.5, '#e08a78')
    R(g, 1.5, 9, 5, 4, '#2f63a8')
    R(g, 0.5, 9, 1, 3, '#2f63a8')
    R(g, 6.5, 9, 1, 3, '#24508a')
    R(g, 1.5, 8, 5, 1.5, '#f4f2ea')
    R(g, 2.5, 9.5, 3, 1, '#f4f2ea')
    R(g, 1.5, 11.5, 5, 0.5, '#2b1a14')
    R(g, 1.5, 13, 2, 1, '#5a3a24')
    R(g, 4.5, 13, 2, 1, '#5a3a24')
    return [8, 14]
  },
  bird_house(g, _, sn) {
    R(g, 6, 12, 1.5, 15, '#7a5a3c')
    R(g, 6, 12, 0.5, 15, '#9a7850')
    line(g, 6, 24, 2, 26.5, 1, '#6a4c30')
    line(g, 7, 24, 11, 26.5, 1, '#6a4c30')
    R(g, 1, 11, 11.5, 1.5, '#8a5c36')
    R(g, 2.5, 6, 1, 5, '#8a5c36')
    R(g, 10, 6, 1, 5, '#8a5c36')
    R(g, 3.5, 6, 6.5, 5, '#4d3524')
    R(g, 4, 10, 5, 1, '#d9b766')
    for (let i = 0; i < 6; i++)
      R(
        g,
        6.5 - i * 1.1,
        1 + i,
        0.5 + i * 2.2,
        1,
        sn ? '#ffffff' : i % 2 ? '#a8432f' : '#c2563c',
      )
    return [13, 27]
  },
  bird_bath(g, _, sn) {
    disc(g, 7, 13, 4, 1.5, '#8b8f96')
    R(g, 5.5, 5, 3, 8, '#a5a9b0')
    R(g, 7.5, 5, 1, 8, '#80848c')
    disc(g, 7, 4, 6.5, 2.5, '#9a9ea6')
    disc(g, 7, 3.5, 6.5, 2, '#c4c8cc')
    disc(g, 7, 3.5, 5, 1.5, sn ? '#ffffff' : '#5aa9d6')
    if (!sn) R(g, 4, 3, 3, 0.5, '#cfeaf6')
    return [14, 15]
  },
  windmill(g) {
    R(g, 6, 7, 1, 15, '#d9d5ca')
    R(g, 6.5, 7, 0.5, 15, '#a8a498')
    const c = ['#e8402f', '#ffd23c', '#3f8ae0', '#4fb04a']
    // Four sails, each a triangle with a bright and a dark half
    for (let k = 0; k < 4; k++)
      for (let i = 1; i < 6; i += 0.5)
        for (let j = 0; j < i * 0.7; j += 0.5) {
          const [x, y] = [
            [i, -j],
            [j, i],
            [-i, j],
            [-j, -i],
          ][k]
          R(
            g,
            6.5 + x,
            6 + y,
            0.5,
            0.5,
            j < i * 0.3 ? c[k] : mix(c[k], '#ffffff', 0.35),
          )
        }
    R(g, 6, 5.5, 1.5, 1.5, '#ffffff')
    return [13, 22]
  },
  lantern(g, _, sn) {
    R(g, 3, 7, 1, 8, '#2f3238')
    R(g, 1.5, 14.5, 4, 0.5, '#2f3238')
    R(g, 1, 2, 5, 5.5, '#2f3238')
    R(g, 1.5, 3, 4, 4, '#ffe08a')
    R(g, 2.5, 4, 1.5, 2.5, '#fff6cf')
    R(g, 0.5, 1.5, 6, 1, sn ? '#ffffff' : '#4a4e55')
    R(g, 2, 0.5, 3, 1, sn ? '#ffffff' : '#4a4e55')
    return [7, 15]
  },
  pond(g, S, sn) {
    // Round stones around still water
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.283,
        x = 19 + Math.cos(a) * 16.5,
        y = 11 + Math.sin(a) * 8.5
      disc(g, x, y, 2 + hash(i, 1, 143), 1.5, i % 3 ? '#8b8f96' : '#a5a096')
      R(g, x - 1, y - 1.5, 2, 0.5, sn ? '#ffffff' : '#c4c8cc')
    }
    disc(g, 19, 11, 14.5, 7, sn ? '#bfdcec' : '#2f78a8')
    disc(g, 19, 11.5, 12.5, 5.5, sn ? '#d6ebf5' : '#3f8fc0')
    if (sn) {
      line(g, 10, 9, 18, 13, 0.5, '#ffffff')
      line(g, 18, 13, 27, 10, 0.5, '#ffffff')
    } else {
      R(g, 12, 8, 6, 0.5, '#a8d6ec')
      R(g, 22, 13, 5, 0.5, '#a8d6ec')
      for (const [x, y] of [
        [11, 12],
        [15, 14],
        [25, 9],
      ]) {
        disc(g, x, y, 2, 1, '#3f8a45')
        R(g, x, y - 0.5, 1.5, 0.5, '#7cc26a')
      }
      if (S.n === 'Sommer') {
        R(g, 14, 12, 2.5, 1.5, '#f7b7d4')
        R(g, 14.5, 11.5, 1.5, 0.5, '#ffffff')
      }
      // Two goldfish
      R(g, 19, 10.5, 2.5, 1, '#f08a2a')
      R(g, 21.5, 10, 1, 0.5, '#f08a2a')
      R(g, 21, 15, 2, 0.5, '#e8662a')
    }
    // Rushes at the far bank
    for (let i = 0; i < 7; i++) {
      const x = 27 + i * 1.2,
        h = 5 + hash(i, 2, 143) * 5
      line(
        g,
        x,
        8 + i * 0.4,
        x + (i - 3) * 0.4,
        8 - h * 0.7,
        0.5,
        sn || S.n === 'Herbst' ? '#b09a70' : i % 2 ? '#4f9a44' : '#2f7038',
      )
    }
    return [38, 22]
  },
  garden_bench(g, _, sn) {
    for (const x of [1, 20]) {
      R(g, x, 1, 1.5, 14, '#3a3e46')
      R(g, x - 0.5, 7, 2.5, 1, '#3a3e46')
    }
    for (const y of [1, 3.5, 6]) R(g, 0.5, y, 22, 1.5, '#6f9a76')
    R(g, 0.5, 9.5, 22, 2.5, sn ? '#ffffff' : '#86b38c')
    R(g, 0.5, 11.5, 22, 0.5, '#4f7656')
    if (!sn) {
      R(g, 4, 5.5, 5, 4.5, '#e8c04a')
      R(g, 4, 5.5, 5, 0.5, '#fbe08a')
    }
    return [23, 15]
  },
  rose_arch(g, S, sn) {
    for (const x of [2, 22]) {
      R(g, x, 9, 1, 24, '#e8e4d8')
      R(g, x + 3, 9, 1, 24, '#c9c4b4')
      for (let y = 12; y < 32; y += 4) R(g, x, y, 4, 0.5, '#e8e4d8')
    }
    for (let a = 0; a <= Math.PI; a += 0.03)
      for (const r of [12, 9])
        R(g, 14 - Math.cos(a) * r, 11 - Math.sin(a) * r, 1, 1, '#e8e4d8')
    const leaves = sn
        ? ['#6f5642', '#8f7352']
        : S.n === 'Herbst'
          ? ['#7c8436', '#b08c30']
          : ['#2f6c36', '#4b8a40'],
      flowers =
        S.n === 'Sommer' ? ['#e02c44', '#f88cb0'] : ['#d8401c', '#c4261e']
    for (let i = 0; i < 130; i++) {
      const t = hash(i, 1, 144),
        out = (hash(i, 2, 144) - 0.5) * 5,
        [x, y] =
          t < 0.3
            ? [4 + out, 11 + (t / 0.3) * 20]
            : t > 0.7
              ? [24 + out, 11 + ((t - 0.7) / 0.3) * 20]
              : [
                  14.5 - Math.cos(((t - 0.3) / 0.4) * Math.PI) * (10.5 + out),
                  11.5 - Math.sin(((t - 0.3) / 0.4) * Math.PI) * (10 + out / 2),
                ]
      if (sn && i % 3) continue
      if (sn) R(g, x, y, 1.5, 0.5, i % 2 ? '#ffffff' : leaves[0])
      else {
        R(g, x, y, 2, 1.5, leaves[i % 2])
        if (i % 5 === 0 && S.n === 'Sommer')
          R(g, x, y, 1.5, 1.5, flowers[(i >> 1) % 2])
        else if (i % 11 === 0 && S.n === 'Herbst') R(g, x, y, 1, 1, flowers[0])
      }
    }
    return [28, 33]
  },
  sundial(g, _, sn) {
    R(g, 3, 5, 4, 10, '#b5ac9f')
    R(g, 5.5, 5, 1.5, 10, '#877e74')
    R(g, 2, 14, 6, 1.5, '#a39a8e')
    disc(g, 5, 4, 4.5, 1.5, '#8a6a34')
    disc(g, 5, 3.5, 4.5, 1.5, sn ? '#ffffff' : '#d3b05c')
    line(g, 5, 3.5, 7, 0.5, 0.5, '#5a431e')
    return [10, 16]
  },
  canopy_swing(g, _, sn) {
    line(g, 3, 5, 0.5, 29, 1, '#8a8f98')
    line(g, 28, 5, 31, 29, 1, '#8a8f98')
    R(g, 0, 28.5, 32, 1, '#6b7078')
    // The roof with its stripes and fringe
    for (let x = 0; x < 32; x += 4) {
      const c = x % 8 ? '#f4f2ea' : '#3f8a6a'
      R(g, x, 1, 4, 5, sn ? '#ffffff' : c)
      R(g, x, 6, 4, 1.5, c)
      R(g, x + 1, 7.5, 2, 0.5, c)
    }
    for (const x of [5, 26]) R(g, x, 7, 0.5, 12, '#6b7078')
    R(g, 5, 13, 21.5, 6, '#3f8a6a')
    R(g, 5, 13, 21.5, 0.5, '#6fb898')
    for (let x = 9; x < 26; x += 5) R(g, x, 13, 0.5, 6, '#2c6a50')
    R(g, 4, 19, 23.5, 3.5, sn ? '#ffffff' : '#56a383')
    R(g, 4, 22, 23.5, 1, '#2c6a50')
    return [32, 30]
  },
  fire_bowl(g, _, sn) {
    line(g, 3, 6, 2, 11, 1, '#2b2b30')
    line(g, 12, 6, 13, 11, 1, '#2b2b30')
    R(g, 7, 7, 1, 4.5, '#2b2b30')
    disc(g, 7.5, 5, 7, 3, '#3a3a40')
    disc(g, 7.5, 4, 7, 2, '#565660')
    disc(g, 7.5, 4, 5.5, 1.5, sn ? '#ffffff' : '#26211f')
    if (!sn) {
      line(g, 4, 4.5, 10, 2.5, 1.5, '#8a5c36')
      line(g, 5, 2.5, 11, 4.5, 1.5, '#6b4527')
    }
    return [15, 12]
  },
  hammock(g, _, sn) {
    for (const x of [0, 38]) {
      R(g, x, 0, 2, 20, '#7a5a3c')
      R(g, x, 0, 0.5, 20, '#9a7850')
    }
    for (let x = 2; x < 38; x += 0.5) {
      const t = (x - 2) / 36,
        y = 3 + Math.sin(t * Math.PI) * 9,
        cloth = t > 0.14 && t < 0.86
      if (!cloth) R(g, x, y, 0.5, 0.5, '#e8dcc0')
      else {
        const c = ['#d2553f', '#f4ead0', '#e8a83c', '#f4ead0'][(x >> 1) % 4]
        R(g, x, y, 0.5, 4, c)
        R(g, x, y, 0.5, 1, sn ? '#ffffff' : mix(c, '#ffffff', 0.3))
        R(g, x, y + 3.5, 0.5, 0.5, mix(c, '#000000', 0.3))
      }
    }
    return [40, 20]
  },
}

/** So small that they may stand in a bed among the flowers. */
export const SMALL: ReadonlySet<string> = new Set([
  'gnome',
  'bird_house',
  'bird_bath',
  'windmill',
  'lantern',
  'sundial',
  'planter',
])
