import {
  type Canvas,
  hash,
  line,
  mk,
  noise,
  outline,
  pixels,
  R,
  type SeasonName,
} from '../map/art'
import { plain } from '../play/things'
import { LARGE, LOOSE, SMALL } from './places'

const kept = new Map<string, Canvas>()
const once = (key: string, draw: () => Canvas): Canvas => {
  let c = kept.get(key)
  if (!c) kept.set(key, (c = draw()))
  return c
}

/** Half the size of a pothole, in units. */
const LONG = 11
const WIDE = 7.5

/**
 * A hole in the asphalt with cracks around it. After two strokes it is full of fresh
 * asphalt, after the third that is flat.
 */
export const pothole = (look: number, strokes: number, snow: boolean) =>
  once(`hole${look},${strokes},${snow}`, () => {
    const w = 2 * LONG + 12,
      h = 2 * WIDE + 12,
      [c, g] = mk(w, h),
      flat = strokes >= 3
    if (!flat)
      for (let k = 0; k < 5; k++) {
        const turn = ((k + hash(look, k, 551) * 0.7) / 5) * 2 * Math.PI,
          u = Math.cos(turn),
          v = Math.sin(turn) * 0.7,
          bend = hash(look, k, 552) * 3 - 1.5,
          x = w / 2 + u * (LONG - 2),
          y = h / 2 + v * (LONG - 2)
        line(g, x, y, x + u * 3 + bend, y + v * 3, 0.5, '#45454f')
        line(
          g,
          x + u * 3 + bend,
          y + v * 3,
          x + u * 6,
          y + v * 6,
          0.5,
          '#45454f',
        )
      }
    pixels(g, 0, 0, w, h, (i, j) => {
      const x = i / 2 + 0.25 - w / 2,
        y = j / 2 + 0.25 - h / 2,
        e =
          Math.hypot(x / LONG, y / WIDE) +
          (noise(i, j, 9, 560 + look) - 0.5) * 0.5,
        grain = hash(i, j, 561)
      if (e > 1) return null
      if (flat) {
        if (e > 0.9) return '#3e3e48'
        return grain > 0.85 ? '#5b5b66' : grain < 0.12 ? '#484852' : '#50505b'
      }
      // The light comes from above left: the upper rim is dark, the lower one bright.
      if (e > 0.82) return y + x * 0.4 < 0 ? '#2b2a32' : '#a9a7ac'
      if (strokes === 2)
        return grain > 0.75 ? '#55555f' : grain < 0.3 ? '#2c2c34' : '#3d3d47'
      if (strokes === 1 && noise(i, j, 7, 570 + look) > 0.45)
        return grain > 0.7 ? '#55555f' : '#383841'
      if (e > 0.62) return grain > 0.6 ? '#5a4c40' : '#4a3f37'
      if (snow && e < 0.5) return grain > 0.5 ? '#c8d8e8' : '#b4c6da'
      if (grain > 0.93) return '#8d857a'
      return grain > 0.5 ? '#6a5846' : '#5d4d3e'
    })
    return c
  })

/** The stones of a square, as the ground has them, and the sand below. */
const PAVING = ['#b4afa4', '#beb9ae']
const COBBLES = ['#8d8983', '#98948d']
const SAND = ['#c2a06a', '#b08c58', '#d0b27c']
/**
 * Stones that have come loose and lie beside their gaps. With each of the first three
 * strokes one goes back; the last makes them firm. Seen from above, so that a stone is
 * as large as those of the ground: 10 x 5 pixels.
 */
export const looseStones = (look: number, strokes: number, round: boolean) =>
  once(`stones${look},${strokes},${round}`, () => {
    const { w, h } = LOOSE,
      [c, g] = mk(w, h),
      tones = round ? COBBLES : PAVING,
      // Of one stone, in pixels
      long = round ? 8 : 10,
      deep = round ? 8 : 5,
      corner = (i: number, j: number) =>
        round && (i < 2 || i > 6) && (j < 2 || j > 6)
    pixels(g, 0, 0, w, h, (X, Y) => {
      const row = Math.floor(Y / deep),
        u = X + ((row & 1) * long) / 2,
        col = Math.floor(u / long),
        // The middle of this stone, from that of the patch
        x = (col + 0.5) * long - ((row & 1) * long) / 2 - w,
        y = (row + 0.5) * deep - h
      if (Math.hypot(x / 17, y / 9) + hash(col, row, 601 + look) * 0.4 > 1)
        return null
      const joint = Y % deep === 0 || u % long === 0,
        grain = hash(X, Y, 602)
      // From left to right the gaps are closed.
      if (x < -17 + strokes * 12) {
        if (joint || corner(u % long, Y % deep))
          return SAND[grain > 0.5 ? 0 : 1]
        return tones[hash(col, row, 603) > 0.6 ? 1 : 0]
      }
      if (Y % deep === 0) return '#6f5636'
      return SAND[grain > 0.8 ? 2 : grain > 0.35 ? 0 : 1]
    })
    for (let k = strokes; k < 3; k++) {
      const x = [20, 3, 21][k] + hash(look, k, 604) * 3,
        y = [3, 13, 13][k] + hash(look, k, 605) * 2
      R(g, x - 0.5, y - 0.5, 6.5, 5, '#3f3a3c')
      R(g, x, y, 5.5, 2.5, '#c8c3bb')
      R(g, x, y + 2.5, 5.5, 1.5, '#8a857f')
      R(g, x + 1, y + 1, 1.5, 0.5, '#aaa59e')
    }
    return c
  })

const LITTER = [
  // A can
  ['.ss.', 'rrrS', 'rwrS', 'rrrS', '.SS.'],
  // A paper cup on its side
  ['ww...', 'wWwwo', 'wWwwo', 'ww...'],
  // Crumpled paper
  ['.ww..', 'wwsw.', 'wswws', '.sws.'],
  // A bag of crisps
  ['y.y.', 'yyyY', 'yryY', 'yyyY', 'Y.Y.'],
  // The peel of a banana
  ['..b..', '.yyY.', 'y.y.Y', 'y.Y.Y'],
  // A newspaper
  ['wwwwww', 'wSSwSw', 'wwwwww', 'wSwSSs', 'ssssss'],
]
export const litter = (salt: number) => {
  const look = Math.abs(Math.round(salt)) % LITTER.length
  return once(`litter${look}`, () => outline(plain(LITTER[look]), '#4a4450'))
}

/** What sticks out of a full bin; later a bag and more lie beside it. */
export const rubbish = (much: number, salt: number) =>
  once(`rubbish${much},${salt % 2}`, () => {
    const [c, g] = mk(26, 20),
      turn = salt % 2 ? 1 : -1
    // Above the rim
    R(g, 10, 3, 6, 3, '#fff8ea')
    R(g, 9, 4, 2, 2, '#d9483a')
    R(g, 14, 2, 2, 3, '#ffd24a')
    R(g, 12, 2, 2, 2, '#c3c9d2')
    R(g, 10, 5, 6, 0.5, '#8a92a0')
    if (much) {
      const x = 13 + turn * 8
      R(g, x - 3, 13, 6, 6, '#3a3f4c')
      R(g, x - 2, 12, 4, 1, '#3a3f4c')
      R(g, x - 0.5, 10.5, 1.5, 2, '#5a6070')
      R(g, x - 2, 14, 1, 3, '#5a6070')
      R(g, x - 3, 18.5, 6, 0.5, '#23262f')
      R(g, 13 - turn * 7, 17, 3, 2, '#fff8ea')
      R(g, 13 - turn * 7, 18.5, 3, 0.5, '#c3c9d2')
    }
    return c
  })

const GREENS = ['#4c6b2a', '#5f7f2f', '#7a9a3c']
/** Seen in summer and in spring: dandelions; in autumn the tufts turn yellow. */
export const weed = (salt: number, season: SeasonName) => {
  const look = Math.abs(Math.round(salt)) % 5,
    autumn = season === 'herbst',
    key = autumn ? 'autumn' : 'green'
  return once(`weed${look}${key}`, () => {
    const [c, g] = mk(9, 9),
      greens = autumn ? ['#5f6b2a', '#8a8434', '#b09a44'] : GREENS
    R(g, 2, 8, 5, 0.5, '#4c6b2a66')
    for (let k = 0; k < 7; k++) {
      const lean = (k - 3) * (0.9 + hash(look, k, 581) * 0.5),
        high = 3 + hash(look, k, 582) * 3.5 - Math.abs(k - 3) * 0.5
      line(g, 4.5, 8, 4.5 + lean, 8 - high, 0.5, greens[k % 3])
    }
    R(g, 3, 7, 3, 1, greens[0])
    if (look < 2 && !autumn) {
      R(g, 4, 1.5, 2, 1.5, '#ffd24a')
      R(g, 4.5, 3, 0.5, 4, greens[1])
      R(g, 4.5, 1.5, 1, 0.5, '#fff0a0')
    }
    return c
  })
}

/** What the sprayers paint: nothing that means anybody. */
const MOTIFS = {
  large: ['MOIN', 'HUI', 'WOW', 'cat', 'fish', 'PLOPP', 'dino'],
  small: ['heart', 'star', 'smile', 'JO', 'snail'],
}
/** Main colour, light, and the one around it. */
const SPRAYS = [
  ['#e85a9a', '#ffb0d0', '#5a2a72'],
  ['#3fa8e0', '#a8e4ff', '#1f3a78'],
  ['#62b84a', '#c8f08a', '#1f5a4a'],
  ['#f0913a', '#ffe07a', '#8a2f3a'],
]
const LETTERS: Record<string, string[]> = {
  H: ['x.x', 'x.x', 'xxx', 'x.x', 'x.x'],
  I: ['x', 'x', 'x', 'x', 'x'],
  J: ['..x', '..x', '..x', 'x.x', '.x.'],
  L: ['x..', 'x..', 'x..', 'x..', 'xxx'],
  M: ['x...x', 'xx.xx', 'x.x.x', 'x...x', 'x...x'],
  N: ['x..x', 'xx.x', 'x.xx', 'x..x', 'x..x'],
  O: ['.x.', 'x.x', 'x.x', 'x.x', '.x.'],
  P: ['xx.', 'x.x', 'xx.', 'x..', 'x..'],
  U: ['x.x', 'x.x', 'x.x', 'x.x', 'xxx'],
  W: ['x...x', 'x...x', 'x.x.x', 'xx.xx', 'x...x'],
}
const SHAPES: Record<string, string[]> = {
  heart: ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
  star: ['...x...', '..xxx..', 'xxxxxxx', '.xxxxx.', '.xx.xx.', '.x...x.'],
  smile: [
    '.xxxxx.',
    'xxxxxxx',
    'xx.x.xx',
    'xxxxxxx',
    'x.xxx.x',
    'xx...xx',
    '.xxxxx.',
  ],
  snail: [
    '..xxx...',
    '.x...x.x',
    'x.xx.xx.',
    'x.x..xx.',
    '.xxxxxx.',
    'xxxxxxx.',
  ],
  cat: [
    'x...x.......x',
    'xx.xx........x',
    'xxxxx........x',
    'x.x.xxxxxxx.x',
    'xxxxxxxxxxxx.',
    '.xxxxxxxxxx..',
    '..x.x...x.x..',
  ],
  fish: [
    '....xxxx.....x',
    '..xxxxxxxx..xx',
    '.xx.xxxxxxxxxx',
    'xxxxxxxxxxxxx.',
    '.xxxxxxxxxxxxx',
    '..xxxxxxxx..xx',
    '....xxxx.....x',
  ],
  dino: [
    '........xxxx.',
    '........x.xxx',
    '........xxxxx',
    'x......xxx...',
    'xx..xxxxxx...',
    '.xxxxxxxxxx..',
    '...xxxxxx....',
    '...x...x.....',
  ],
}

/** A picture on a wall. `gone` is how much of it is painted over, from 0 to 1. */
export const graffiti = (salt: number, large: boolean, gone: number) => {
  const motifs = large ? MOTIFS.large : MOTIFS.small,
    motif = motifs[salt % motifs.length],
    tint = Math.floor(hash(salt, 1, 591) * SPRAYS.length)
  return once(`spray${motif},${tint},${large},${gone}`, () => {
    const { w, h } = large ? LARGE : SMALL,
      [c, g] = mk(w, h),
      [main, light, dark] = SPRAYS[tint],
      rows =
        SHAPES[motif] ??
        [0, 1, 2, 3, 4].map((y) =>
          [...motif].map((letter) => LETTERS[letter][y]).join('.'),
        ),
      wide = Math.max(...rows.map((row) => row.length)),
      size = Math.min(2, (w - 4) / wide, (h - 4) / rows.length),
      dot = Math.floor(size * 2) / 2,
      left = (w - wide * dot) / 2,
      top = (h - rows.length * dot) / 2,
      dots = (draw: (x: number, y: number, row: number) => void) =>
        rows.forEach((row, y) =>
          [...row].forEach((one, x) => {
            if (one === 'x') draw(left + x * dot, top + y * dot, y)
          }),
        )
    // A cloud of spray behind it
    pixels(g, 0, 0, w, h, (i, j) => {
      const e = Math.hypot((i / 2 - w / 2) / (w / 2), (j / 2 - h / 2) / (h / 2))
      return e < 1 && hash(i, j, 592) > 0.35 + e * 0.6 ? `${light}88` : null
    })
    dots((x, y) => R(g, x - 1, y - 1, dot + 2, dot + 2, dark))
    dots((x, y, row) =>
      R(g, x, y, dot, dot, row < rows.length * 0.4 ? light : main),
    )
    // Where the paint ran down
    for (let k = 0; k < 3; k++) {
      const x = left + Math.floor(hash(salt, k, 593) * wide) * dot
      R(g, x, top + rows.length * dot, 0.5, 1 + hash(salt, k, 594) * 2, dark)
    }
    g.clearRect(0, 0, w * gone, h)
    return c
  })
}
