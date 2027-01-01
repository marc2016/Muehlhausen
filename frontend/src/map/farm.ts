import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  noise,
  outline,
  pixels,
  R,
  rpix,
  wall,
} from './art'
import { COWS, sided } from './creatures'
import { type Draw, label, panels, TILES } from './houses'
import type { Building } from './map'
import type { Side } from './player'

// Pixel art of the dairy farm: its barns, silos and what stands in the yard.

export type FarmLook =
  'cows' | 'machines' | 'straw' | 'slurry' | 'silo' | 'dung' | 'hens'

const STRAW = ['#b8913c', '#d6b052', '#ecce76', '#8f6c2a']
const BOARDS = ['#6e4a2e', '#8a6040', '#a07450', '#4d3220']
const CONCRETE = ['#8f8c86', '#aaa7a0', '#c4c1b9', '#716e69']
const DARK = '#241c1e'

/** Boards that stand upright, side by side. */
function boards(g: Ctx, x: number, y: number, w: number, h: number) {
  pixels(g, x, y, w, h, (X, Y) => {
    const u = X % 7,
      n = Math.floor(X / 7)
    if (!u) return BOARDS[3]
    const k = hash(n, 0, w)
    return hash(X, Y >> 4, n) < 0.12
      ? BOARDS[0]
      : k < 0.3
        ? BOARDS[2]
        : BOARDS[1]
  })
}
function concrete(g: Ctx, x: number, y: number, w: number, h: number) {
  pixels(g, x, y, w, h, (X, Y) => {
    const k = hash(X, Y, w)
    return X % 48 === 0
      ? CONCRETE[3]
      : k < 0.08
        ? CONCRETE[0]
        : noise(X, Y, 18, 3) > 0.68
          ? CONCRETE[0]
          : k > 0.95
            ? CONCRETE[2]
            : CONCRETE[1]
  })
}
/** Straw or hay that fills a box. */
function straw(g: Ctx, x: number, y: number, w: number, h: number) {
  pixels(g, x, y, w, h, (X, Y) => {
    const k = hash(X >> 2, Y, 5)
    return k < 0.2
      ? STRAW[0]
      : k < 0.65
        ? STRAW[1]
        : k < 0.94
          ? STRAW[2]
          : STRAW[3]
  })
}
/** The end of a round bale, wound like a snail. */
function round(g: Ctx, x: number, y: number, r: number, c = STRAW) {
  disc(g, x, y, r, r, c[3])
  disc(g, x, y, r - 0.5, r - 0.5, c[1])
  for (let a = 0; a < 26; a += 0.16) {
    const far = (a / 26) * (r - 1)
    R(
      g,
      x + Math.cos(a) * far,
      y + Math.sin(a) * far,
      0.5,
      0.5,
      a % 1.3 < 0.7 ? c[0] : c[2],
    )
  }
}

/** A roof whose gable looks at the viewer; `skin` colours a point of it. */
function gable(
  g: Ctx,
  w: number,
  deep: number,
  slope: number,
  skin: (across: number, down: number, left: boolean) => string,
) {
  const m = w / 2
  for (let x = 0; x < w; x++)
    g.clearRect(x, 0, 1, deep + Math.abs(x + 0.5 - m) * slope)
  pixels(g, 0, 0, w, deep + m * slope + 1, (X, Y) => {
    const far = Math.abs(X / 2 + 0.25 - m),
      down = Y / 2 - far * slope
    return down >= 0 && down < deep ? skin(far, down, X / 2 < m) : null
  })
}
/** The board along the edge of such a roof. */
function verge(g: Ctx, w: number, deep: number, slope: number, sn: boolean) {
  for (let x = 0; x < w; x += 0.5) {
    const y = deep + Math.abs(x + 0.25 - w / 2) * slope
    R(g, x, y, 0.5, 2, sn ? '#fff' : '#d8d4c8')
    R(g, x, y + 2, 0.5, 1, '#6f6a62')
    if (x >= 4 && x < w - 4) R(g, x, y + 3, 0.5, 3, 'rgba(30,20,20,.35)')
  }
}

/** The large barn of the cows: open for air, with a door to go in. */
function cowBarn(b: Building, sn: boolean) {
  const ov = 4,
    w = b.w * 8,
    W = w + ov * 2,
    slope = 0.3,
    wh = 40,
    rise = Math.round((W / 2) * slope),
    deep = b.h * 8 - rise - 18,
    H = deep + rise + wh,
    [c, g] = mk(W, H),
    door = ov + (b.door?.[0] ?? b.w / 2) * 8
  boards(g, ov, deep, w, H - deep)
  concrete(g, ov, H - 13, w, 13)
  R(g, ov, H - 13.5, w, 1, CONCRETE[2])
  // An opening for fresh air, through which cows look out.
  for (const [x, a, heads] of [
    [ov + 46, 40, [10, 28]],
    [ov + 124, 28, [14]],
  ] as [number, number, number[]][]) {
    R(g, x - 1, H - 33, a + 2, 21, BOARDS[3])
    R(g, x, H - 32, a, 19, DARK)
    R(g, x, H - 32, a, 3, '#3a2e2c')
    heads.forEach((at, i) => head(g, x + at - 6, H - 27, COWS[i]))
    R(g, x, H - 15.5, a, 1.5, '#aeb4ba')
    R(g, x, H - 22, a, 0.5, '#8f959c')
  }
  // The door, with the light of the barn behind it.
  R(g, door - 15, H - 33, 30, 33, '#3c4a40')
  R(g, door - 13, H - 31, 26, 31, '#33282a')
  R(g, door - 13, H - 12, 26, 12, '#6d5a48')
  R(g, door - 9, H - 7, 18, 7, '#a08a64')
  for (let i = 0; i < 26; i++)
    R(
      g,
      door - 12 + hash(i, 4) * 23,
      H - 9 + hash(4, i) * 8,
      2,
      0.5,
      STRAW[i % 3],
    )
  R(g, door - 2, H - 31, 4, 1.5, '#fff6cf')
  R(g, door - 34, H - 34.5, 49, 1.5, '#5c636b')
  // It is a sliding door and stands open to the left.
  R(g, door - 33, H - 33, 19, 32, '#3f6e4c')
  for (let i = 0; i < 19; i += 4)
    R(g, door - 33 + i, H - 33, 0.5, 32, '#2f5439')
  line(g, door - 32, H - 3, door - 16, H - 31, 1, '#5a8c66')
  label(g, 'KUHSTALL', W / 2, deep + 17, 5, '#f4ead2')
  gable(g, W, deep, slope, (far, down, left) => {
    if (far < 5)
      return sn
        ? '#eaf1f8'
        : far < 3.5
          ? down % 12 < 1
            ? '#6b7178'
            : '#b9bfc4'
          : '#565b63'
    if (sn) return hash(far | 0, down | 0, 8) < 0.1 ? '#d3dfec' : '#eaf1f8'
    // Sheets of fibre cement; some are clear and let light in.
    const rib = Math.floor(down * 2) % 4,
      clear =
        !(b.solar && !left) && down % 56 > 44 && far > 14 && far < W / 2 - 12,
      tone = clear
        ? ['#a9c6cc', '#c4dce0', '#93b2ba']
        : left
          ? ['#737b88', '#838b98', '#646b77']
          : ['#5f6673', '#6b7280', '#525864']
    if (Math.floor(far * 2) % 52 === 0) return tone[2]
    return rib === 0 ? tone[2] : rib === 2 ? tone[1] : tone[0]
  })
  if (b.solar && !sn)
    panels(
      g,
      W / 2 + 12,
      W - 16,
      (x) => (x - W / 2) * slope + 10,
      Math.floor((deep - 20) / 11),
      slope,
    )
  verge(g, W, deep, slope, sn)
  return { c: outline(c), ov }
}
/** The head of a cow that looks at the viewer. */
function head(g: Ctx, x: number, y: number, [m, d, p]: string[]) {
  R(g, x - 3, y + 3, 4, 2, d)
  R(g, x + 11, y + 3, 4, 2, d)
  R(g, x + 1, y, 10, 11, p)
  R(g, x + 4, y, 4, 9, m)
  R(g, x + 1, y + 8, 10, 5, '#eba79a')
  R(g, x + 3, y + 10, 1, 1, '#2b1a24')
  R(g, x + 8, y + 10, 1, 1, '#2b1a24')
  R(g, x + 2, y + 4, 1, 1.5, '#2b1a24')
  R(g, x + 9, y + 4, 1, 1.5, '#2b1a24')
  // The yellow marks that every cow wears in its ears
  R(g, x - 2.5, y + 4.5, 2, 2, '#ffd21f')
  R(g, x + 12.5, y + 4.5, 2, 2, '#ffd21f')
}

/** The barn for the tractors, its eastern roof full of solar panels. */
function machineBarn(b: Building, sn: boolean) {
  const ov = 4,
    w = b.w * 8,
    W = w + ov * 2,
    slope = 0.45,
    wh = 42,
    rise = Math.round((W / 2) * slope),
    deep = b.h * 8 - rise - 18,
    H = deep + rise + wh,
    m = W / 2,
    p = TILES[sn ? 'snow' : b.roof],
    [c, g] = mk(W, H)
  wall(g, ov, H - wh - 4, w, wh + 4, 'ziegel')
  boards(g, ov, deep, w, H - wh - deep)
  R(g, ov, H - wh, w, 1.5, BOARDS[3])
  // A hole for the owls
  disc(g, m, deep + 13, 3.5, 3.5, BOARDS[3])
  disc(g, m, deep + 13, 2.5, 2.5, DARK)
  R(g, m - 24, H - 38, 48, 2, '#5c636b')
  for (const x of [m - 22, m + 0.5]) {
    R(g, x, H - 36, 21.5, 36, '#2f5439')
    R(g, x + 1, H - 35, 19.5, 34, '#3f7a4e')
    for (let i = 4; i < 20; i += 4) R(g, x + i, H - 35, 0.5, 34, '#2f5f3c')
    line(g, x + 2, H - 3, x + 19, H - 34, 1.5, '#5f9a6c')
    R(g, x + 1, H - 19, 19.5, 1.5, '#5f9a6c')
  }
  R(g, m - 2.5, H - 18, 1, 5, '#d8d3c0')
  R(g, m + 2, H - 18, 1, 5, '#d8d3c0')
  R(g, ov, H - 3, w, 3, '#6f6a66')
  gable(g, W, deep, slope, (far, down, left) =>
    rpix(far + 200, down + 8, left ? p : [p[3], p[0], p[1], p[3]]),
  )
  R(g, m - 1, 0, 2, deep, p[2])
  if (b.solar && !sn)
    panels(
      g,
      m + 4,
      W - 14,
      (x) => (x - m) * slope + 8,
      Math.floor((deep - 14) / 11),
      slope,
    )
  verge(g, W, deep, slope, sn)
  return { c: outline(c), ov }
}

/** An old barn that is open to the yard: straw, hay and tools under one long roof. */
function strawBarn(b: Building, sn: boolean) {
  const ov = 5,
    w = b.w * 8,
    W = w + ov * 2,
    wh = 42,
    deep = b.h * 8 - 22,
    H = deep + wh,
    p = TILES[sn ? 'snow' : b.roof],
    [c, g] = mk(W, H),
    bays = Math.round(w / 43),
    bay = w / bays,
    floor = H - 1
  R(g, ov, deep, w, wh, DARK)
  boards(g, ov, deep + 6, w, 14)
  R(g, ov, deep + 4, w, 18, 'rgba(20,12,16,.62)')
  R(g, ov, H - 8, w, 8, '#5d5148')
  for (let i = 0; i < bays; i++) {
    const x = ov + i * bay
    if (i === 0 || i === 3) {
      // Round bales on top of each other
      for (const [dx, dy] of [
        [9, 8],
        [23, 8],
        [36, 8],
        [16, 20],
        [30, 20],
        [23, 31],
      ])
        round(g, x + dx, floor - dy, 7)
    } else if (i === 1) {
      // Square bales, laid like bricks
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 3; k++) {
          const u = x + 4 + k * 12 + (r % 2) * 3,
            v = floor - 9 - r * 7
          if (r === 3 && k === 2) continue
          straw(g, u, v, 11.5, 6.5)
          R(g, u, v + 6, 11.5, 0.5, STRAW[3])
          R(g, u + 3, v, 0.5, 6.5, '#c4524a')
          R(g, u + 8, v, 0.5, 6.5, '#c4524a')
        }
    } else if (i === 2) {
      // The front of a tractor that is parked inside
      const m = x + bay / 2
      R(g, m - 9, floor - 32, 18, 11, '#2f7d3c')
      R(g, m - 8, floor - 30, 16, 9, '#5c86a0')
      R(g, m - 8, floor - 30, 16, 2, '#8fb9cf')
      R(g, m - 6, floor - 21, 12, 14, '#3a9a4a')
      R(g, m - 4.5, floor - 19, 9, 9, '#23262e')
      for (const s of [-5.5, 3.5]) R(g, m + s, floor - 20, 2, 2, '#fff3c0')
      for (const s of [-15, 8]) {
        R(g, m + s, floor - 18, 7, 17, '#1d1c22')
        R(g, m + s + 2, floor - 13, 3, 7, '#ffd21f')
      }
      R(g, m + 5, floor - 38, 1.5, 8, '#23262e')
    } else {
      // Loose hay with a fork in it
      for (let k = 0; k < 30; k++)
        straw(
          g,
          x + 4 + k * 1.2,
          floor - 5 - Math.sin((k / 30) * Math.PI) * 21,
          1.5,
          5 + Math.sin((k / 30) * Math.PI) * 21,
        )
      line(g, x + 12, floor - 32, x + 20, floor - 14, 1, '#a87442')
      for (const s of [18, 20, 22]) R(g, x + s, floor - 14, 0.5, 4, '#9aa0a8')
    }
  }
  R(g, ov, deep, w, 5, 'rgba(15,8,12,.55)')
  for (let i = 0; i <= bays; i++) {
    const x = Math.min(ov + w - 4, ov + i * bay - (i ? 2 : 0))
    R(g, x, deep, 4, wh, BOARDS[0])
    R(g, x, deep, 1, wh, BOARDS[2])
    R(g, x - 0.5, H - 3, 5, 3, CONCRETE[1])
    if (i < bays) line(g, x + 3, deep + 11, x + 10, deep + 3, 2, BOARDS[0])
    if (i) line(g, x, deep + 11, x - 7, deep + 3, 2, BOARDS[0])
  }
  R(g, ov, deep + 1, w, 3, BOARDS[1])
  pixels(g, 0, 0, W, deep, (X, Y) => rpix(X / 2, Y / 2, p))
  R(g, 0, 0, W, 2, p[2])
  for (let x = 0; x < W; x += 3) R(g, x, 0, 0.5, 2, p[0])
  R(g, 0, 0, 1, deep, sn ? '#fff' : '#d8d4ca')
  R(g, W - 1, 0, 1, deep, '#6a655f')
  if (!sn)
    // Moss on the old tiles
    for (let i = 0; i < 60; i++)
      R(
        g,
        3 + hash(i, 71) * (W - 8),
        deep - 3 - hash(71, i) ** 2 * 40,
        2,
        0.5,
        '#7f8a4a',
      )
  R(g, 0, deep - 1, W, 1, sn ? '#fff' : '#b9bcc0')
  R(g, 0, deep, W, 2, '#7a7f87')
  return { c: outline(c), ov }
}

/** The round tank for slurry, seen from above, open and with a stirrer. */
function slurryTank(b: Building, sn: boolean) {
  const w = b.w * 8,
    wh = 32,
    rx = w / 2 - 1,
    ry = (b.h * 8 - 14) / 2,
    H = ry * 2 + wh,
    [c, g] = mk(w, H),
    m = w / 2
  // The wall: green sheets that are bolted together
  pixels(g, 0, ry, w, wh + ry, (X, Y) => {
    const x = X / 2 - m,
      q = 1 - (x / rx) ** 2
    if (q <= 0) return null
    const edge = Math.sqrt(q) * ry,
      y = Y / 2 - edge
    if (y < 0 || y > wh - 1) return null
    const u = Math.asin(x / rx) * 9,
      part = ((u % 1) + 1) % 1,
      sun = x < -rx * 0.45 ? 1 : x > rx * 0.5 ? 2 : 0
    if (y > wh - 5) return CONCRETE[sun === 2 ? 3 : 1]
    if (Math.floor(y * 2) % 18 === 0) return '#24443a'
    if (part < 0.05) return Math.floor(y * 2) % 5 === 1 ? '#c4c8c0' : '#24443a'
    return ['#3f6f5c', '#54856f', '#2f594a'][sun]
  })
  disc(g, m - 0.5, ry, rx, ry - 0.5, sn ? '#f4f8fc' : '#9fb4a8')
  disc(g, m - 0.5, ry, rx - 2.5, ry - 2.5, '#1f2a26')
  pixels(g, 0, 0, w, ry * 2, (X, Y) => {
    const x = X / 2 - m,
      y = Y / 2 - ry - 2,
      far = Math.hypot(x / (rx - 4), y / (ry - 5))
    if (far > 1) return null
    // A crust, and the stirrer draws rings into it.
    const ring = Math.sin(Math.hypot(x - 16, (y + 4) * 1.3) * 0.55),
      n = noise(X, Y, 16, 9)
    if (sn && n > 0.52) return '#dfe6ec'
    return n > 0.66
      ? '#6f5c3a'
      : ring > 0.86
        ? '#66543a'
        : n > 0.4
          ? '#4b3b2a'
          : '#3c2f23'
  })
  line(g, m + 16, ry - 4, m + 38, ry - 26, 1.5, '#c4c8c0')
  disc(g, m + 16, ry - 4, 2.5, 1.5, '#8a8f98')
  // A ladder and the warning of the gases
  for (const x of [12, 17]) R(g, x, ry + 14, 1, wh + 4, '#d5d9dc')
  for (let y = 0; y < wh + 2; y += 4) R(g, 12, ry + 16 + y, 6, 1, '#d5d9dc')
  for (let y = 0; y < 9; y += 0.5) {
    const a = (y / 9) * 5.5
    R(
      g,
      m + 2 - a,
      H - 27 + y,
      a * 2,
      0.5,
      y > 8 || a < 1 ? '#1c1a18' : '#ffd21f',
    )
  }
  R(g, m + 1.5, H - 23.5, 1, 3, '#1c1a18')
  R(g, m + 1.5, H - 20, 1, 1, '#1c1a18')
  return { c: outline(c, '#1f2a26'), ov: 0 }
}

/** A bunker silo between walls of concrete, its sheet held down by old tyres. */
function bunkerSilo(b: Building, sn: boolean) {
  const w = b.w * 8,
    h = b.h * 8,
    up = 14,
    H = h + up,
    open = 34,
    face = H - open - 20,
    [c, g] = mk(w, H),
    sheet = sn
      ? ['#dfe8f1', '#f2f6fa', '#c3d0de']
      : b.roof === 'blau'
        ? ['#4f86a8', '#6a9fbe', '#3d6c8b']
        : ['#4c7f72', '#639688', '#3a665b']
  concrete(g, 0, H - open - 2, w, open + 2)
  for (let i = 0; i < 90; i++)
    R(
      g,
      6 + hash(i, 31) * (w - 14),
      H - open + hash(31, i) ** 2 * (open - 4),
      1.5,
      0.5,
      i % 3 ? '#8f8434' : STRAW[1],
    )
  pixels(g, 4, 2, w - 8, face, (X, Y) => {
    const n = noise(X, Y, 20, 41),
      fold = (Y + Math.round(n * 9)) % 46 < 2
    return fold ? sheet[2] : n > 0.6 ? sheet[1] : sheet[0]
  })
  // Rows of tyres, not all of them straight
  for (let y = 9, r = 0; y < face - 8; y += 13, r++)
    for (let x = 11 + (r % 2) * 5; x < w - 9; x += 11) {
      const u = x + hash(r, x, 5) * 3,
        v = y + hash(x, r, 6) * 4
      if (hash(x, r, 7) < 0.1) continue
      disc(g, u, v + 0.5, 4.5, 3.5, '#1b1b20')
      disc(g, u, v, 4, 3, sn ? '#e8eef5' : '#3a3a42')
      disc(g, u, v, 2, 1.5, sheet[2])
    }
  // Where the silage is cut off: layer upon layer
  pixels(g, 4, face, w - 8, 21, (X, Y) => {
    const n = hash(X >> 1, Y, 12)
    if (Y < 3) return sheet[2]
    return (Y + ((hash(X >> 4, 3) * 3) | 0)) % 9 === 0
      ? '#5f5222'
      : n < 0.25
        ? '#6f6228'
        : n < 0.75
          ? '#8a7a32'
          : '#a8963f'
  })
  R(g, 4, face + 21, w - 8, 2, 'rgba(20,15,10,.3)')
  for (const x of [0, w - 4]) {
    concrete(g, x, up, 4, h)
    R(g, x, 0, 4, H - up, sn ? '#fff' : CONCRETE[2])
    R(g, x + 3.5, 0, 0.5, H - up, CONCRETE[0])
    for (let y = 24; y < H - up; y += 24) R(g, x, y, 4, 0.5, CONCRETE[0])
  }
  R(g, 0, 0, w, 3, sn ? '#fff' : CONCRETE[2])
  return { c: outline(c, '#2f2a24'), ov: 0 }
}

/** The dung heap on its slab, with walls on three sides. */
function dungHeap(b: Building, sn: boolean) {
  const w = b.w * 8,
    h = b.h * 8,
    H = h + 10,
    [c, g] = mk(w, H)
  concrete(g, 0, 8, w, h + 2)
  R(g, 0, H - 9, w, 9, '#6b5a44')
  concrete(g, 0, 0, w, 14)
  R(g, 0, 0, w, 3, sn ? '#fff' : CONCRETE[2])
  pixels(g, 4, 2, w - 8, H - 7, (X, Y) => {
    const x = X / 2 / (w - 8) - 0.5,
      top = 9 - Math.cos(x * 3) * 8 + noise(X, 3, 9, 8) * 5,
      low = H - 9 - Math.abs(x) * 6 + noise(X, 9, 11, 7) * 5,
      y = Y / 2
    if (y < top || y > low) return null
    const k = hash(X >> 1, Y, 14),
      n = noise(X, Y, 9, 15)
    if (sn && y < top + 7 && n > 0.35) return '#eef3f8'
    return k < 0.1
      ? STRAW[1]
      : k < 0.17
        ? STRAW[0]
        : y > low - 3
          ? '#33241a'
          : n > 0.6
            ? '#6b4a2e'
            : n > 0.4
              ? '#573a24'
              : '#452d1d'
  })
  for (const x of [0, w - 4]) {
    concrete(g, x, 8, 4, h)
    R(g, x, 0, 4, h - 4, sn ? '#fff' : CONCRETE[2])
  }
  // The fork stands in it.
  line(g, w * 0.68, 2, w * 0.62, 26, 1, '#a87442')
  for (const s of [-2, 0, 2]) R(g, w * 0.62 + s, 25, 0.5, 5, '#c4c8d0')
  R(g, w * 0.62 - 2, 25, 5, 0.5, '#c4c8d0')
  return { c: outline(c, '#2a1d16'), ov: 0 }
}

/** The hen house: a small hatch into the run, a door for people and the nest beside it. */
function henBarn(b: Building, sn: boolean) {
  const ov = 4,
    w = b.w * 8,
    W = w + ov * 2,
    slope = 0.45,
    wh = 27,
    rise = Math.round((W / 2) * slope),
    deep = b.h * 8 - rise,
    H = deep + rise + wh,
    [c, g] = mk(W, H)
  // Red boards on a base of bricks, with white corners
  pixels(g, ov, deep, w, H - deep, (X, Y) => {
    const k = hash(X >> 3, Y >> 4, 7)
    return X % 8 === 7 ? '#842f24' : k < 0.25 ? '#c04a38' : '#ae3f30'
  })
  wall(g, ov, H - 6, w, 6, 'ziegel')
  for (const x of [ov, ov + w - 2]) R(g, x, deep, 2, H - deep - 6, '#f4f2ea')
  // The hatch of the hens, drawn up on a cord, and their ladder
  R(g, ov + 5, H - 17, 11, 14, '#f4f2ea')
  R(g, ov + 6.5, H - 15.5, 8, 12.5, DARK)
  R(g, ov + 5.5, H - 21, 10, 5, BOARDS[2])
  R(g, ov + 5.5, H - 17, 10, 0.5, BOARDS[3])
  R(g, ov + 10, H - 25, 0.5, 4, '#d8d4c8')
  for (let i = 0; i < 5; i += 0.5)
    R(g, ov + 6.5, H - 5 + i, 8, 0.5, i % 1.5 < 0.5 ? BOARDS[3] : BOARDS[2])
  // A hen looks out of the window in the gable.
  const m = W / 2
  R(g, m - 6.5, H - 36, 13, 10, '#f4f2ea')
  R(g, m - 5, H - 34.5, 10, 7, '#3c3034')
  R(g, m - 2, H - 32, 4, 4.5, '#f4efe2')
  R(g, m - 1, H - 33.5, 2, 1.5, '#d8281f')
  R(g, m - 1.5, H - 31, 1, 1, '#2b1a24')
  R(g, m + 0.5, H - 31, 1, 1, '#2b1a24')
  R(g, m - 0.5, H - 30, 1, 1, '#e0a030')
  // The nest: a box with a lid, straw and eggs
  const n = ov + 19
  R(g, n, H - 15, 12, 10, BOARDS[1])
  R(g, n, H - 5.5, 12, 0.5, BOARDS[3])
  R(g, n + 1, H - 12.5, 10, 5, DARK)
  straw(g, n + 1, H - 10, 10, 3)
  for (const x of [2.5, 5.5, 8]) R(g, n + x, H - 11.5, 2, 2, '#f6ead6')
  R(g, n - 1, H - 17, 14, 2.5, sn ? '#fff' : '#6a5660')
  // The door
  R(g, ov + 34, H - 23, 11, 23, '#f4f2ea')
  R(g, ov + 35.5, H - 21.5, 8, 21.5, '#3f6e4c')
  for (const x of [37.5, 40, 42]) R(g, ov + x, H - 21, 0.5, 20, '#2f5439')
  line(g, ov + 36, H - 3, ov + 43, H - 18, 1, '#5a8c66')
  R(g, ov + 42, H - 11, 1, 2, '#e8c04a')
  gable(g, W, deep, slope, (far, down) => {
    if (sn) return hash(far | 0, down | 0, 8) < 0.1 ? '#d3dfec' : '#eaf1f8'
    if (far < 1.5) return '#8b8690'
    const row = Math.floor(down / 3.5),
      across = far + (row % 2) * 2.5
    return down % 3.5 < 0.5 || across % 5 < 0.5
      ? '#3e3a44'
      : hash(Math.floor(across / 5), row, 12) < 0.25
        ? '#67616d'
        : '#57525e'
  })
  verge(g, W, deep, slope, sn)
  return { c: outline(c), ov }
}

const LOOKS: Record<
  FarmLook,
  (b: Building, sn: boolean) => { c: Canvas; ov: number }
> = {
  cows: cowBarn,
  machines: machineBarn,
  straw: strawBarn,
  slurry: slurryTank,
  silo: bunkerSilo,
  dung: dungHeap,
  hens: henBarn,
}
export const farmBuilding = (b: Building, sn: boolean) =>
  LOOKS[b.look as FarmLook](b, sn)

/** Round bales in stretch film, three below and two above. */
function wrapped(g: Ctx, sn: boolean) {
  for (const [x, y, k] of [
    [9, 27, 0],
    [25, 27, 1],
    [41, 27, 0],
    [17, 14, 1],
    [33, 14, 0],
  ]) {
    const c = k
      ? ['#8fa58c', '#b4c9ae', '#d5e4cf']
      : ['#c4c8c4', '#e6e8e2', '#ffffff']
    disc(g, x, y, 8, 8, c[0])
    disc(g, x - 0.5, y - 0.5, 7, 7, c[1])
    disc(g, x - 2, y - 3, 3, 2, c[2])
    for (let a = 0; a < 6; a++)
      line(
        g,
        x,
        y,
        x + Math.cos(a * 1.05) * 6,
        y + Math.sin(a * 1.05) * 6,
        0.5,
        c[0],
      )
    if (sn) R(g, x - 5, y - 8, 10, 2, '#fff')
  }
}

export const FARM: Record<string, Draw> = {
  feed_silo(g, _, sn) {
    for (const x of [2, 18]) R(g, x, 44, 2, 22, '#8a9098')
    for (const x of [7, 13]) R(g, x, 46, 1.5, 17, '#6a7078')
    line(g, 3, 64, 18, 50, 1, '#8a9098')
    for (let y = 0; y < 48; y += 0.5) {
      const a = y < 7 ? 3 + y : y > 36 ? 10 - (y - 36) * 0.7 : 10
      R(g, 11 - a, y, a * 2, 0.5, '#d9d6c8')
      R(g, 11 - a, y, a * 0.5, 0.5, '#f2f0e6')
      R(g, 11 + a * 0.45, y, a * 0.55, 0.5, '#b3b0a3')
    }
    for (const y of [7, 17, 27, 36]) R(g, 1, y, 20, 0.5, '#98958a')
    R(g, 7, 12, 8, 3, '#4f9448')
    R(g, 10, 10, 2, 7, '#4f9448')
    R(g, 9, 47, 4, 5, '#5a6068')
    if (sn) R(g, 6, 0, 10, 2.5, '#fff')
    return [22, 66]
  },
  calf_hutch(g, _, sn) {
    // An igloo of white plastic, with straw in its door
    disc(g, 10, 10, 10, 10, '#d5d8d6')
    R(g, 0, 10, 20, 12, '#d5d8d6')
    disc(g, 9, 9, 8, 8, '#f4f5f0')
    R(g, 1, 9, 13, 12, '#f4f5f0')
    disc(g, 10, 12, 5.5, 6, '#3a3434')
    R(g, 4.5, 12, 11.5, 10, '#3a3434')
    straw(g, 3, 19, 15, 4)
    R(g, 9, 1.5, 3, 1.5, '#a9adab')
    if (sn) {
      disc(g, 10, 2, 7, 2, '#fff')
    }
    return [21, 23]
  },
  wrapped_bales(g, _, sn) {
    wrapped(g, sn)
    return [50, 36]
  },
  straw_bales(g, _, sn) {
    round(g, 9, 26, 8.5)
    round(g, 27, 26, 8.5)
    round(g, 18, 11, 8.5)
    if (sn)
      for (const [x, y] of [
        [5, 18],
        [23, 18],
        [14, 2.5],
      ])
        R(g, x, y, 8, 1.5, '#fff')
    return [36, 35]
  },
  milk_cans(g) {
    for (const [x, y] of [
      [0, 2],
      [11, 0],
      [6, 5],
    ]) {
      R(g, x, y + 5, 9, 12, '#a9b0b8')
      R(g, x + 1, y + 5, 2, 12, '#e4e8ec')
      R(g, x + 7, y + 5, 2, 12, '#7d848d')
      R(g, x + 2, y + 2, 5, 3, '#98a0a8')
      R(g, x + 1, y, 7, 2, '#c9ced4')
      R(g, x, y + 12, 9, 0.5, '#6d747d')
    }
    return [21, 23]
  },
  water_tank(g, _, sn) {
    R(g, 0, 21, 20, 3, '#8a6240')
    R(g, 1, 2, 18, 19, '#dfe7e6')
    R(g, 1, 10, 18, 11, '#b9d3da')
    R(g, 7, 0, 5, 2, '#d2432f')
    for (let x = 0; x <= 19; x += 4.75) R(g, x, 2, 0.5, 19, '#8a9098')
    for (let y = 2; y < 22; y += 4.5) R(g, 0, y, 20, 0.5, '#8a9098')
    if (sn) R(g, 0, 0, 20, 2, '#fff')
    return [20, 24]
  },
  pallets(g, _, sn) {
    for (let i = 0; i < 4; i++) {
      R(g, (i % 2) * 1.5, 3 + i * 5, 22, 2, '#c49a66')
      R(g, (i % 2) * 1.5, 5 + i * 5, 22, 0.5, '#7a5432')
      for (const x of [0, 9, 18])
        R(g, x + (i % 2) * 1.5, 5 + i * 5, 4, 3, '#9a7146')
    }
    R(g, 0, 0, 23, 3, sn ? '#fff' : '#d8b07c')
    return [24, 23]
  },
  hen_house(g, _, sn) {
    // On legs, with a ladder for the hens and a nest box beside the door
    for (const x of [2, 43]) R(g, x, 32, 3, 10, '#7a4e33')
    pixels(g, 0, 7, 48, 28, (X, Y) =>
      Y % 8 === 7
        ? '#8e3528'
        : hash(X >> 3, Y >> 3, 3) < 0.3
          ? '#c24a38'
          : '#b84232',
    )
    for (const x of [0, 46]) R(g, x, 7, 2, 28, '#f4f2ea')
    R(g, 0, 33, 48, 2, '#f4f2ea')
    for (let i = 0; i < 14; i += 0.5)
      R(
        g,
        i * 0.35 - 4,
        8 - i * 0.6,
        56 - i * 0.7,
        0.5,
        sn && i > 4 ? '#ffffff' : i % 4 < 0.5 ? '#4a3a44' : '#6a5660',
      )
    R(g, 17, 15, 13, 18, '#f4f2ea')
    R(g, 18.5, 16.5, 10, 16.5, '#2f2026')
    R(g, 34, 13, 9, 9, '#f4f2ea')
    R(g, 35, 14, 7, 7, '#a9d3e6')
    R(g, 38, 14, 1, 7, '#f4f2ea')
    R(g, 4, 20, 10, 6, '#7a4e33')
    straw(g, 4.5, 18, 9, 3)
    for (let i = 0; i < 9; i += 0.5)
      R(g, 18.5 - i * 0.9, 33 + i, 9, 0.5, i % 3 < 1 ? '#7a4e33' : '#c08a52')
    return [56, 43]
  },
  hen_perch(g, _, sn) {
    // Three poles, each higher than the one before it
    for (const x of [2, 35]) line(g, x + 1, 3, x - 1, 20, 2, BOARDS[0])
    for (const [y, x] of [
      [4, 1],
      [10, 0],
      [16, -1],
    ]) {
      R(g, x + 1, y, 37, 2, BOARDS[2])
      R(g, x + 1, y + 1.5, 37, 0.5, BOARDS[3])
      if (sn) R(g, x + 1, y - 0.5, 37, 1, '#fff')
    }
    return [39, 21]
  },
  hen_feeder(g, _, sn) {
    R(g, 0, 11, 14, 3, '#c8372d')
    R(g, 0.5, 10.5, 13, 1.5, '#efcb62')
    R(g, 3, 2, 8, 9, '#f2f0ea')
    R(g, 9, 2, 2, 9, '#d0cdc4')
    R(g, 2.5, 0.5, 9, 2, sn ? '#fff' : '#c8372d')
    return [14, 14]
  },
  hen_water(g, _, sn) {
    R(g, 0, 11, 14, 3, '#3b6fa8')
    R(g, 0.5, 10.5, 13, 1.5, sn ? '#dfeaf2' : '#8fd0ea')
    R(g, 3, 2, 8, 9, '#dfeaf2')
    R(g, 4, 4, 2, 6, '#ffffff')
    R(g, 9, 2, 2, 9, '#b4c8d4')
    R(g, 2.5, 0.5, 9, 2, sn ? '#fff' : '#3b6fa8')
    return [14, 14]
  },
  hen_gate(g, _, sn) {
    // Two posts; the door of wire stands open to the inside.
    for (const x of [0, 14]) {
      R(g, x, 2, 2, 17, BOARDS[0])
      R(g, x, 1, 2, 1.5, sn ? '#fff' : BOARDS[2])
    }
    for (let i = 0; i < 9; i += 0.5) {
      const edge = i < 1 || i > 7.5
      if (edge) R(g, 2 + i * 0.45, 3 - i * 0.35, 0.5, 14, BOARDS[2])
      else {
        for (const y of [3, 9.5, 16])
          R(g, 2 + i * 0.45, y - i * 0.35, 0.5, 1, BOARDS[2])
        if (i % 2 === 0)
          R(g, 2 + i * 0.45, 4 - i * 0.35, 0.5, 12, 'rgba(111,154,124,.7)')
      }
    }
    return [16, 19]
  },
  kennel(g, _, sn) {
    R(g, 2, 9, 20, 14, '#a8743f')
    for (let y = 12; y < 23; y += 3) R(g, 2, y, 20, 0.5, '#7a4f2c')
    disc(g, 12, 16, 4.5, 4.5, DARK)
    R(g, 7.5, 16, 9.5, 7, DARK)
    for (let y = 0; y < 10; y += 0.5)
      R(
        g,
        11.5 - y * 1.2,
        y,
        y * 2.4 + 1,
        0.5,
        sn ? '#fff' : y % 3 < 0.5 ? '#6b2519' : '#ab4630',
      )
    R(g, 7, 7, 10, 2, '#f4ead2')
    return [24, 23]
  },
  trough(g, _, sn) {
    R(g, 2, 12, 2, 4, '#6a7078')
    R(g, 26, 12, 2, 4, '#6a7078')
    R(g, 0, 2, 30, 11, '#9aa2a8')
    R(g, 0, 9, 30, 0.5, '#747b82')
    R(g, 0, 0, 30, 4, '#c4cad0')
    R(g, 1.5, 1, 27, 2.5, sn ? '#dfeaf2' : '#5fb0d0')
    if (!sn) R(g, 5, 1.5, 8, 0.5, '#c6e8f2')
    return [30, 16]
  },
  hay_rack(g, _, sn) {
    straw(g, 3, 3, 26, 13)
    for (let i = 0; i < 14; i++)
      R(g, 2 + i * 2, 1 + hash(i, 3) * 3, 1, 4, sn ? '#eef3f8' : STRAW[i % 3])
    for (let x = 1; x < 31; x += 4) line(g, x, 6, x + 2, 18, 1, '#7d868e')
    R(g, 0, 5, 32, 1.5, '#a9b2ba')
    R(g, 0, 17, 32, 1.5, '#7d868e')
    for (const x of [1, 29]) R(g, x, 5, 1.5, 18, '#5f666e')
    return [32, 23]
  },
  patch_sign(g, _, sn) {
    R(g, 17, 9, 2, 9, BOARDS[0])
    R(g, 0, 1, 36, 10, BOARDS[3])
    R(g, 1, 2, 34, 8, '#f4ead2')
    label(g, 'Dein Beet', 18, 6, 5, '#2f6b3a')
    R(g, 0, 0, 36, 1.5, sn ? '#fff' : BOARDS[1])
    return [36, 18]
  },
  farm_sign(g, _, sn) {
    for (const x of [5, 43]) R(g, x, 6, 3, 34, BOARDS[0])
    R(g, 0, 3, 51, 22, BOARDS[3])
    R(g, 1, 4, 49, 20, '#f4ead2')
    label(g, 'Milchhof', 25.5, 10, 7, '#2f6b3a')
    label(g, 'Frische Milch', 25.5, 19, 4.5, '#5a4030')
    R(g, 0, 1, 51, 2.5, sn ? '#fff' : BOARDS[1])
    return [51, 40]
  },
}

/** A calf, seen from the front, the side or behind. */
export function calf([m, d, p]: string[], side: Side, f: number) {
  const s = f === 1 ? 1 : f === 3 ? -1 : 0
  if (side === 1 || side === 2)
    return sided(27, 23, side, (g) => {
      R(g, 7 - s, 13, 2, 8, d)
      R(g, 16 + s, 13, 2, 8, d)
      R(g, 5 + s, 13, 2.5, 9, m)
      R(g, 17.5 - s, 13, 2.5, 9, m)
      R(g, 4, 7, 16, 7, m)
      R(g, 6, 7, 5, 4, p)
      R(g, 13, 8, 4, 4, p)
      R(g, 3, 8, 1, 6, d)
      R(g, 18, 2, 6, 7, p)
      R(g, 20, 2, 2, 5, m)
      R(g, 22, 5, 4, 4, '#eba79a')
      R(g, 21, 4, 1, 1.5, '#2b1a24')
      R(g, 15.5, 3, 3, 2, d)
      R(g, 15.5, 4.5, 1.5, 1.5, '#ffd21f')
    })
  return sided(17, 24, side, (g) => {
    R(g, 4, 15, 3, 8 - (s > 0 ? 1 : 0), m)
    R(g, 10, 15, 3, 8 - (s < 0 ? 1 : 0), m)
    disc(g, 8, 12, 5.5, 5.5, m)
    R(g, 3.5, 9, 3, 5, p)
    if (side === 3) {
      R(g, 7.5, 8, 1.5, 9, d)
      return
    }
    R(g, 5, 2, 7, 8, p)
    R(g, 7, 2, 3, 6, m)
    R(g, 5, 8, 7, 4, '#eba79a')
    R(g, 6, 5, 1, 1.5, '#2b1a24')
    R(g, 10, 5, 1, 1.5, '#2b1a24')
    R(g, 2, 3, 3, 2, d)
    R(g, 12, 3, 3, 2, d)
    R(g, 13, 4.5, 1.5, 1.5, '#ffd21f')
  })
}

/** A cow that lies in the straw and chews. */
export function lyingCow([m, d, p]: string[], side: Side, chewing: boolean) {
  return sided(50, 25, side, (g) => {
    disc(g, 21, 15, 18, 8, d)
    disc(g, 21, 14, 17, 7.5, m)
    disc(g, 13, 12, 6, 4, p)
    R(g, 24, 9, 8, 7, p)
    R(g, 8, 20, 12, 3, m)
    R(g, 28, 20, 11, 3, m)
    R(g, 38, 20.5, 3, 2.5, '#4a3a34')
    R(g, 3, 12, 2, 9, d)
    R(g, 2, 20, 3, 3, p)
    R(g, 33, 5, 6, 9, m)
    R(g, 36, 2, 8, 8, p)
    R(g, 39, 2, 2, 7, m)
    R(g, 41, chewing ? 6.5 : 6, 6, chewing ? 5 : 4.5, '#eba79a')
    R(g, 40.5, 4.5, 1, 1, '#2b1a24')
    R(g, 33, 3, 4, 2, d)
    R(g, 33, 4.5, 2, 2, '#ffd21f')
    R(g, 37, 0, 1.5, 2, '#e8dcc0')
  })
}
