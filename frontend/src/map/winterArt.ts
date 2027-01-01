import {
  bulb,
  type Canvas,
  type Ctx,
  disc,
  half,
  hash,
  line,
  mk,
  outline,
  put,
  R,
  type Sprite,
} from './art'

// Pixel art of what the village wears at Christmas and through the winter.

type D = (g: Ctx) => void
const cut = (w: number, h: number, draw: D, edge = '#2f2a20'): Canvas => {
  const [c, g] = mk(w, h)
  draw(g)
  return outline(c, edge)
}
/** With a shadow on the ground below it. */
const stood = (c: Canvas, rx: number): Canvas => {
  const [o, g] = mk(c.w + 8, c.h + 3)
  disc(g, o.w / 2, o.h - 4, rx, 2.5, 'rgba(48,66,108,.28)')
  put(g, c, 4, 0)
  return o
}
const GOLD = '#ffe7a0',
  WHITE = '#fffbe6'
const light = (g: Ctx, x: number, y: number, c = GOLD) => {
  R(g, x - 0.5, y - 0.5, 2, 2, 'rgba(255,214,110,.35)')
  R(g, x, y, 1, 1, c)
}
/** A wire frame set with little lights. */
const wire = (g: Ctx, pts: number[][], close = false) => {
  const all = close ? [...pts, pts[0]] : pts
  for (let i = 1; i < all.length; i++)
    line(g, all[i - 1][0], all[i - 1][1], all[i][0], all[i][1], 1, '#ffc93c')
  let carry = 0
  for (let i = 1; i < all.length; i++) {
    const [a, b] = all[i - 1],
      [c, d] = all[i],
      l = Math.hypot(c - a, d - b)
    let t = carry
    for (; t < l; t += 2)
      R(
        g,
        half(a + ((c - a) * t) / l),
        half(b + ((d - b) * t) / l),
        1,
        1,
        '#ffffff',
      )
    carry = t - l
  }
}

/* ---- Christmas ---- */
export function reindeer(graze = false): Canvas {
  const [c, g] = mk(36, 36)
  wire(
    g,
    [
      [8, 17],
      [24, 17],
      [25, 22],
      [22, 25],
      [10, 25],
      [7, 22],
    ],
    true,
  )
  for (const [x, k] of [
    [9, -1],
    [12, 1],
    [21, -1],
    [24, 1],
  ])
    wire(g, [
      [x, 24],
      [x + k, 30],
      [x, 35],
    ])
  wire(g, [
    [8, 17],
    [5, 15],
  ])
  if (graze) {
    wire(g, [
      [24, 18],
      [29, 23],
    ])
    wire(
      g,
      [
        [28, 22],
        [33, 26],
        [31, 29],
        [27, 26],
      ],
      true,
    )
    wire(g, [
      [30, 22],
      [34, 17],
      [33, 14],
    ])
    wire(g, [
      [33, 19],
      [35, 19],
    ])
  } else {
    wire(g, [
      [23, 18],
      [27, 11],
    ])
    wire(
      g,
      [
        [26, 8],
        [32, 11],
        [31, 14],
        [26, 13],
      ],
      true,
    )
    wire(g, [
      [27, 8],
      [24, 3],
      [25, 0],
    ])
    wire(g, [
      [29, 8],
      [31, 3],
      [30, 0],
    ])
    wire(g, [
      [25, 5],
      [22, 3],
    ])
    wire(g, [
      [31, 5],
      [34, 3],
    ])
  }
  if (!graze) {
    R(g, 31.5, 11.5, 2.5, 2.5, 'rgba(255,60,40,.5)')
    R(g, 32, 12, 1.5, 1.5, '#ff5a46')
  }
  return outline(c, '#5a3410')
}
export function wireSleigh(): Canvas {
  const [c, g] = mk(42, 30)
  wire(
    g,
    [
      [4, 6],
      [8, 18],
      [30, 18],
      [36, 10],
      [33, 6],
      [28, 12],
      [14, 11],
      [10, 4],
    ],
    true,
  )
  wire(g, [
    [2, 27],
    [36, 27],
    [40, 23],
    [38, 20],
  ])
  wire(g, [
    [12, 18],
    [12, 27],
  ])
  wire(g, [
    [28, 18],
    [28, 27],
  ])
  put(g, gift(12, 9, '#c8332b', '#ffe08a'), 11, 1)
  put(g, gift(9, 7, '#2f7a4a', '#fff'), 20, 4)
  return outline(c, '#5a3410')
}
const gift = (w: number, h: number, a: string, b: string) =>
  cut(w, h + 2, (g) => {
    R(g, 0, 2, w, h, a)
    R(g, 0, 2, w, 1.5, 'rgba(255,255,255,.3)')
    R(g, w - 1.5, 2, 1.5, h, 'rgba(0,0,0,.2)')
    R(g, half(w / 2) - 1, 2, 2, h, b)
    R(g, 0, half(h / 2) + 2, w, 1.5, b)
    R(g, half(w / 2) - 3, 0, 2.5, 2, b)
    R(g, half(w / 2) + 0.5, 0, 2.5, 2, b)
  })
/** Between two poles across the street; `w` is the distance of the poles. */
export function arch(w: number): Canvas {
  const H = 74,
    [c, g] = mk(w + 12, H),
    a = 6,
    b = w + 6
  for (const x of [a, b]) {
    R(g, x - 1.5, 4, 3, H - 4, '#3a4454')
    R(g, x - 1.5, 4, 1, H - 4, '#6a7890')
    R(g, x - 3, H - 3, 6, 3, '#2c3442')
    for (let y = 6; y < H - 6; y++) {
      R(g, x - 2.5 + ((y * 0.75) % 4), y, 2, 1.5, y % 2 ? '#2f6b3a' : '#24552f')
      if (y % 5 === 1) bulb(g, x - 2 + ((y * 0.75) % 4), y, true)
    }
  }
  const sag = (x: number) => 7 + Math.sin(((x - a) / w) * Math.PI) * 9
  for (let x = a; x < b; x += 1) {
    R(
      g,
      x,
      half(sag(x)) - 1 + (x % 2) * 0.5,
      2,
      2.5,
      x % 3 ? '#2f6b3a' : '#4f9448',
    )
    if (x % 9 === 4) R(g, x, half(sag(x)) + 1, 1.5, 1.5, '#d2322a')
  }
  for (let x = a + 3; x < b; x += 5) {
    const long = [5, 9, 6, 12][((x / 5) | 0) % 4]
    for (let d = 2; d <= long; d += 2) light(g, x, half(sag(x)) + d)
  }
  const shape = (x: number, kind: number) => {
    const y = half(sag(x)) + 15
    R(g, x, half(sag(x)), 0.5, 7, '#3a4454')
    if (kind === 0) {
      const r = 9
      for (let i = 0; i < 10; i++) {
        const p = (i * Math.PI) / 5 - Math.PI / 2,
          q = p + Math.PI / 5,
          f = i % 2 ? 4 : r,
          h = i % 2 ? r : 4
        wire(g, [
          [x + Math.cos(p) * f, y + Math.sin(p) * f],
          [x + Math.cos(q) * h, y + Math.sin(q) * h],
        ])
      }
      disc(g, x, y, 2, 2, '#ffd23c')
    } else {
      wire(
        g,
        [
          [x, y - 7],
          [x - 4, y - 3],
          [x - 5, y + 4],
          [x - 7, y + 6],
          [x + 7, y + 6],
          [x + 5, y + 4],
          [x + 4, y - 3],
        ],
        true,
      )
      disc(g, x, y + 8, 1.5, 1.5, '#ff7a62')
      R(g, x - 3, y - 8, 7, 2, '#d2322a')
    }
  }
  shape(a + w / 2, 0)
  shape(half(a + w * 0.22), 1)
  shape(half(a + w * 0.78), 1)
  return c
}
/** The pyramid of the Ore Mountains: three floors that turn with the wings at the top. */
export function pyramid(phase = 0): Canvas {
  const c = cut(54, 82, (g) => {
    const m = 27,
      wood = '#b9793f',
      dark = '#7a4a2a',
      pale = '#dca566'
    for (let i = -4; i <= 4; i++) {
      const x = m + i * 5,
        odd = Math.abs(i + phase) % 2
      line(g, m, 8, x, 7 + odd, 1, dark)
      R(g, x - 2, 6 + odd * 1.5, 4, 3, odd ? pale : wood)
    }
    R(g, m - 0.5, 2, 1.5, 12, dark)
    disc(g, m, 2, 1.5, 1.5, '#ffd23c')
    for (const [y, w, h] of [
      [14, 14, 16],
      [32, 24, 18],
      [52, 36, 20],
    ]) {
      R(g, m - w / 2 + 2, y, w - 4, h, 'rgba(70,35,20,.55)')
      R(g, m - w / 2 + 2, y + 2, w - 4, h - 3, '#e8a84c')
      R(g, m - w / 2 + 2, y + h - 7, w - 4, 6, '#f6cd7a')
      for (const s of [-1, 1]) {
        R(g, m + s * (w / 2 - 1) - 1, y, 2, h, wood)
        R(g, m + s * (w / 2 - 1) - 1, y, 0.5, h, pale)
      }
      R(g, m - w / 2 - 3, y + h, w + 6, 2.5, wood)
      R(g, m - w / 2 - 3, y + h, w + 6, 0.5, pale)
      for (let x = m - w / 2 + 1; x < m + w / 2 - 1; x += 3) {
        R(g, x, y, 1.5, 2, wood)
      }
      const n = w > 30 ? 5 : w > 20 ? 3 : 1,
        cl = ['#c8332b', '#3a6fb0', '#f4ead2', '#2f7a4a', '#8a4a9a']
      for (let i = 0; i < n; i++) {
        const x = m + (i - (n - 1) / 2) * 6.5,
          q = y + h
        R(g, x - 1.5, q - 7, 3.5, 7, cl[(i + w + phase) % 5])
        R(g, x - 1, q - 10, 2.5, 3, '#f0c49a')
        R(g, x - 1, q - 11, 2.5, 1, dark)
      }
      for (const s of [-1, 1]) {
        const x = m + s * (w / 2 + 2)
        R(g, x - 0.5, y + h - 5, 1.5, 5, '#f4ead2')
        R(g, x - 1, y + h - 8, 2.5, 3, 'rgba(255,200,80,.6)')
        R(g, x - 0.5, y + h - 7.5, 1, 2, WHITE)
      }
    }
    R(g, m - 24, 74, 48, 8, dark)
    R(g, m - 24, 74, 48, 1, pale)
    for (let x = m - 22; x < m + 23; x += 3) {
      R(g, x, 75.5, 2.5, 3, hash(x, 1) < 0.5 ? '#2f6b3a' : '#4f9448')
      if (hash(x, 2) < 0.4) R(g, x, 76, 1.5, 1.5, '#d2322a')
    }
  })
  return stood(c, 27)
}
/** A stable with the holy family, an ox and a donkey, and a comet on the roof. */
export function crib(): Canvas {
  const c = cut(64, 50, (g) => {
    R(g, 6, 20, 52, 30, '#4a2c1a')
    R(g, 9, 24, 46, 26, '#7a4a2a')
    for (let y = 25; y < 48; y += 3) R(g, 9, y, 46, 0.5, '#5e371f')
    R(g, 9, 38, 46, 12, '#e0a850')
    for (let i = 0; i < 90; i++)
      R(
        g,
        9 + hash(i, 3) * 45,
        39 + hash(i, 4) * 10,
        2,
        0.5,
        hash(i, 5) < 0.5 ? '#f6d27c' : '#b9843a',
      )
    for (let y = 0; y < 15; y += 0.5) {
      const w = 10 + y * 3.2
      R(
        g,
        32 - w / 2,
        7 + y,
        w,
        0.5,
        y % 3 < 0.6 ? '#b9843a' : hash(y, 1) < 0.5 ? '#d8a552' : '#c99544',
      )
    }
    R(g, 5, 21, 54, 2, '#8a5a2a')
    for (const x of [6, 55.5]) {
      R(g, x, 22, 3, 28, '#8a5631')
      R(g, x, 22, 1, 28, '#b07a48')
    }
    const who = (
      x: number,
      y: number,
      h: number,
      robe: string,
      hood: string,
    ) => {
      R(g, x - 3, y - h, 6, h, robe)
      R(g, x - 3, y - h, 1.5, h, 'rgba(255,255,255,.25)')
      R(g, x - 2.5, y - h - 4, 5, 5, '#f0c49a')
      R(g, x - 3, y - h - 5, 6, 2, hood)
      R(g, x - 3, y - h - 4, 1, 4, hood)
      R(g, x + 2, y - h - 4, 1, 4, hood)
      R(g, x - 1.5, y - h - 2, 0.5, 1, '#3a2118')
      R(g, x + 1, y - h - 2, 0.5, 1, '#3a2118')
    }
    who(24, 48, 10, '#3f6fb8', '#dfe8f6')
    who(41, 48, 12, '#8a5a3a', '#5a3a24')
    R(g, 29, 43, 8, 4, '#8a5631')
    R(g, 28, 42, 10, 2, '#f6d27c')
    R(g, 30, 40.5, 5, 2, '#fff')
    R(g, 30, 40, 2, 2, '#f0c49a')
    R(g, 29.5, 47, 1, 2, '#5e371f')
    R(g, 35.5, 47, 1, 2, '#5e371f')
    R(g, 11, 38, 9, 7, '#8a5a38')
    R(g, 17, 34, 5, 6, '#9a6a44')
    R(g, 20, 37, 2.5, 3, '#e6cdb0')
    R(g, 16, 33, 1.5, 1.5, '#f4ead2')
    R(g, 21, 33, 1.5, 1.5, '#f4ead2')
    R(g, 19, 35.5, 1, 1, '#1c1410')
    R(g, 12, 45, 1.5, 4, '#5e371f')
    R(g, 17, 45, 1.5, 4, '#5e371f')
    R(g, 46, 38, 8, 7, '#8f949c')
    R(g, 44, 34, 5, 5, '#9ea4ac')
    R(g, 43, 37, 2, 2, '#e3e6ea')
    R(g, 45, 30, 1.5, 4, '#8f949c')
    R(g, 47.5, 30, 1.5, 4, '#8f949c')
    R(g, 45.5, 35.5, 1, 1, '#1c1410')
    R(g, 47, 45, 1.5, 4, '#6c7078')
    R(g, 52, 45, 1.5, 4, '#6c7078')
    R(g, 31.5, 22, 1, 3, '#3a2118')
    R(g, 30, 25, 4, 4, '#ffd23c')
    R(g, 31, 26, 2, 2, WHITE)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        f = i % 2 ? 3 : 5
      line(g, 32, 6, 32 + Math.cos(a) * f, 6 + Math.sin(a) * f, 1, '#ffd23c')
    }
    R(g, 31, 5, 2.5, 2.5, WHITE)
    for (let i = 0; i < 4; i++)
      line(g, 36, 5 + i, 47 - i, 9 + i, 0.5, i % 2 ? '#ffe27a' : '#ffd23c')
  })
  return stood(c, 32)
}
export function sheep(): Canvas {
  return stood(
    cut(12, 10, (g) => {
      disc(g, 5, 4, 4.5, 3, '#f4f1e8')
      R(g, 8, 2, 3.5, 4, '#4a4038')
      R(g, 2, 7, 1, 3, '#4a4038')
      R(g, 7, 7, 1, 3, '#4a4038')
      R(g, 3, 2, 2, 1, '#fff')
    }),
    6,
  )
}
/** Father Christmas as a doll who climbs up a rope ladder to a window. */
export function climber(h: number): Canvas {
  const [c, g] = mk(18, h)
  for (const x of [5, 12]) R(g, x, 0, 0.5, h, '#c9a064')
  for (let y = 2; y < h; y += 4) R(g, 5, y, 7.5, 0.5, '#8a5631')
  for (let y = 2; y < h; y += 4) {
    light(g, 4, y)
    light(g, 12.5, y + 2)
  }
  const s = cut(14, 21, (g) => {
    R(g, 3, 7, 8, 9, '#c8332b')
    R(g, 3, 7, 1.5, 9, '#e8594c')
    R(g, 3, 14, 8, 2, '#2a211c')
    R(g, 4, 1, 6, 6, '#c8332b')
    R(g, 3.5, 5.5, 7, 2, '#fff')
    R(g, 9, 0, 2.5, 2.5, '#fff')
    R(g, 1, 3, 2.5, 6, '#c8332b')
    R(g, 11, 5, 2.5, 5, '#c8332b')
    R(g, 1, 1.5, 2.5, 2, '#fff')
    R(g, 11, 3.5, 2.5, 2, '#fff')
    R(g, 3.5, 16, 3, 3, '#a8281f')
    R(g, 7.5, 16, 3, 2, '#a8281f')
    R(g, 3, 18.5, 3.5, 2, '#2a211c')
    R(g, 7.5, 17.5, 3.5, 2, '#2a211c')
    R(g, 5, 8, 6, 7, '#8a5f34')
    R(g, 5, 8, 1.5, 7, '#a97c48')
    R(g, 6.5, 7, 3, 1.5, '#ffe08a')
  })
  put(g, s, 1.5, 8)
  return c
}
/** The star with many points that hangs at a door or below a gable. */
export function star(col = ['#ffcf4a', '#fff2b4', '#e8632c']): Canvas {
  const c = cut(
    21,
    25,
    (g) => {
      R(g, 10, 0, 0.5, 6, '#2a211c')
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          f = i % 2 ? 6 : 9.5
        for (let t = 0; t < f; t += 0.5) {
          const w = Math.max(0.5, (1 - t / f) * 3.5)
          R(
            g,
            half(10.5 + Math.cos(a) * t - w / 2),
            half(15 + Math.sin(a) * t - w / 2),
            w,
            w,
            i % 2 ? col[2] : col[0],
          )
        }
      }
      disc(g, 10, 15, 2, 2, col[1])
    },
    '#7a3a14',
  )
  return c
}
export function nutcracker(coat = '#c8332b'): Canvas {
  const c = cut(18, 46, (g) => {
    R(g, 2, 42, 14, 4, '#7a4a2a')
    R(g, 2, 42, 14, 1, '#b9793f')
    for (const x of [4.5, 10]) {
      R(g, x, 33, 3.5, 9, '#f4ead2')
      R(g, x - 0.5, 37, 4, 5, '#2a211c')
    }
    R(g, 3.5, 19, 11, 14, coat)
    R(g, 3.5, 19, 2, 14, 'rgba(255,255,255,.25)')
    R(g, 3.5, 28.5, 11, 2, '#2a211c')
    R(g, 8, 28.5, 2.5, 2, '#ffd23c')
    for (const y of [21, 24]) {
      R(g, 6, y, 2, 1, '#ffd23c')
      R(g, 10, y, 2, 1, '#ffd23c')
    }
    for (const x of [0.5, 14.5]) {
      R(g, x, 20, 3, 11, coat)
      R(g, x - 0.5, 19, 4, 2, '#ffd23c')
      R(g, x, 29, 3, 2.5, '#fff')
    }
    R(g, 4.5, 9, 9, 10, '#f0c49a')
    R(g, 6, 11.5, 1.5, 1.5, '#1c1410')
    R(g, 10.5, 11.5, 1.5, 1.5, '#1c1410')
    R(g, 5.5, 10.5, 2.5, 0.5, '#3a2118')
    R(g, 10, 10.5, 2.5, 0.5, '#3a2118')
    R(g, 8.5, 12, 1.5, 2, '#d99a70')
    R(g, 5, 14, 8, 1, '#3a2118')
    R(g, 6, 15, 6, 2, '#fff')
    R(g, 7.5, 15, 0.5, 2, '#9a8a7a')
    R(g, 9.5, 15, 0.5, 2, '#9a8a7a')
    R(g, 6.5, 17, 5, 4, '#f4f4f0')
    R(g, 3.5, 10, 1, 7, '#f4f4f0')
    R(g, 13.5, 10, 1, 7, '#f4f4f0')
    R(g, 4, 1, 10, 8, '#2a2f4a')
    R(g, 4, 1, 2, 8, '#4a5278')
    R(g, 3.5, 7.5, 11, 1.5, '#ffd23c')
    R(g, 7.5, 3, 3, 3, '#ffd23c')
  })
  return stood(c, 9)
}
export function gifts(): Canvas {
  const [c, g] = mk(34, 24)
  put(g, gift(15, 11, '#c8332b', '#ffe08a'), 0, 9)
  put(g, gift(13, 8, '#2f7a4a', '#fff'), 15, 12)
  put(g, gift(10, 7, '#3a6fb0', '#ffe08a'), 9, 1)
  return c
}
export function cane(): Canvas {
  const c = cut(
    9,
    21,
    (g) => {
      const p: number[][] = []
      for (let y = 20; y > 4; y -= 0.5) p.push([1, y])
      for (let a = Math.PI; a < 2 * Math.PI + 0.5; a += 0.15)
        p.push([3.5 + Math.cos(a) * 2.7, 4 + Math.sin(a) * 3])
      p.forEach(([x, y], i) =>
        R(g, half(x), half(y), 2, 1.5, ((i / 5) | 0) % 2 ? '#fff' : '#d2322a'),
      )
    },
    '#6a1c18',
  )
  return c
}

/* ---- Winter ---- */
export function igloo(): Canvas {
  const c = cut(
    46,
    28,
    (g) => {
      for (let y = 0; y < 28; y += 0.5) {
        const w = 19 * Math.sqrt(Math.max(0, 1 - ((27 - y) / 27) ** 2))
        for (let x = -w; x < w; x += 0.5) {
          const s =
            (x / 19) * 0.8 +
            (y / 28) * 0.5 +
            (hash(x * 2 + 50, y * 2) - 0.5) * 0.15
          R(
            g,
            20 + half(x),
            y,
            0.5,
            0.5,
            s > 0.85 ? '#b7c9e2' : s > 0.35 ? '#dbe6f4' : '#fff',
          )
        }
      }
      for (let r = 0; r < 4; r++) {
        const y = 6 + r * 6,
          w = 19 * Math.sqrt(1 - ((27 - y) / 27) ** 2)
        R(g, 20.5 - w, y, w * 2 - 1, 0.5, '#a9bfdc')
        for (let x = -w + (r % 2 ? 4 : 7); x < w - 1; x += 8)
          R(g, 20 + half(x), y, 0.5, 6, '#a9bfdc')
      }
      for (let y = 0; y < 16; y += 0.5) {
        const w = 8.5 * Math.sqrt(1 - ((15.5 - y) / 16) ** 2)
        R(g, half(33 - w), 12 + y, half(w * 2), 0.5, '#eef4fb')
      }
      for (let y = 0; y < 11; y += 0.5) {
        const w = 5.5 * Math.sqrt(1 - ((10.5 - y) / 11) ** 2)
        R(g, half(33.5 - w), 17 + y, half(w * 2), 0.5, '#46587c')
      }
    },
    '#6f86ad',
  )
  return stood(c, 22)
}
export function fireBowl(phase = 0): Canvas {
  const c = cut(
    30,
    32,
    (g) => {
      const flame = (x: number, h: number, w: number, col: string) => {
        for (let y = 0; y < h; y += 0.5) {
          const t = y / h,
            v = w * (1 - t) * (0.75 + 0.35 * Math.sin(t * 7))
          R(
            g,
            half(x - v / 2 + Math.sin(t * 5 + phase * 2.1) * 1.2),
            21 - y,
            Math.max(0.5, half(v)),
            0.5,
            col,
          )
        }
      }
      const [a, b, d] = [
        [20, 12, 13],
        [17, 14, 11],
        [19, 10, 15],
      ][phase]
      flame(15, a, 15, '#e8501c')
      flame(10, b, 8, '#e8501c')
      flame(21, d, 8, '#e8501c')
      flame(15, 15, 10, '#ff9a2a')
      flame(15, 9, 7, '#ffe27a')
      R(g, 7, 18, 7, 2.5, '#6b3f22')
      R(g, 15, 17, 8, 2.5, '#8a5631')
      for (let y = 0; y < 7; y += 0.5) {
        const w = 13 * Math.sqrt(1 - (y / 7) ** 2)
        R(
          g,
          half(15 - w),
          20 + y,
          half(w * 2),
          0.5,
          y < 1 ? '#8a8f97' : y < 4 ? '#4a4e56' : '#33363c',
        )
      }
      for (const x of [6, 14, 22.5]) R(g, x, 25, 1.5, 7, '#33363c')
    },
    '#2a1a14',
  )
  return stood(c, 15)
}
/** A log that burns from above, cut crosswise. */
export function torch(phase = 0): Canvas {
  const c = cut(12, 28, (g) => {
    for (let y = 0; y < 9; y += 0.5)
      R(
        g,
        half(6 - (1 - y / 9) * 4 + Math.sin(y * 0.6 + phase * 2.1) * (y / 9)),
        10 - y,
        half((1 - y / 9) * 7) || 0.5,
        0.5,
        y < 4 ? '#ffe27a' : y < 7 ? '#ff9a2a' : '#e8501c',
      )
    R(g, 1, 10, 10, 18, '#7a4a2a')
    R(g, 1, 10, 2.5, 18, '#9a6a44')
    for (let y = 12; y < 27; y += 3) R(g, 1 + (y % 4), y, 3, 0.5, '#4a2c1a')
    R(g, 1, 9.5, 10, 2, '#e0b070')
    R(g, 5.5, 10, 1, 12, '#ff9a2a')
    R(g, 5.5, 12, 0.5, 8, '#ffe27a')
  })
  return stood(c, 6)
}
export function logSeat(fur = '#d9d2c4'): Canvas {
  const c = cut(26, 11, (g) => {
    R(g, 1, 3, 23, 8, '#7a4a2a')
    R(g, 1, 3, 23, 1.5, '#a5713f')
    disc(g, 22.5, 6.5, 2, 3.5, '#e0b070')
    disc(g, 22.5, 6.5, 1, 2, '#b9843a')
    R(g, 5, 0.5, 12, 6.5, fur)
    R(g, 5, 0.5, 12, 1.5, '#f6f2ea')
    for (let x = 5; x < 17; x += 2) R(g, x, 7, 1, 1.5, fur)
  })
  return stood(c, 13)
}
/** Candle lanterns in two sizes, warm by night. */
export function lanterns(): Canvas {
  const one = (w: number, h: number, col: string) =>
    cut(w, h, (g) => {
      R(g, w / 2 - 1.5, 0, 3, 1, col)
      R(g, 1, 2, w - 2, 2, col)
      R(g, 0, 4, w, 1.5, col)
      R(g, 0, h - 2, w, 2, col)
      R(g, 0.5, 5, w - 1, h - 7, '#ffe9b0')
      R(g, w / 2 - 1, h - 7, 2, 5, '#f4ead2')
      R(g, w / 2 - 0.5, h - 9.5, 1, 2.5, '#ff9a2a')
      for (const x of [0, w - 1]) R(g, x, 4, 1, h - 4, col)
    })
  const [c, g] = mk(26, 24)
  disc(g, 12, 21, 11, 2, 'rgba(48,66,108,.28)')
  put(g, one(7, 14, '#f1ede4'), 2, 6)
  put(g, one(6, 10, '#8a5631'), 14, 12)
  put(g, one(5, 8, '#4a4e56'), 9, 15)
  return c
}
/** A wooden sledge and two pairs of skis that lean against the wall. */
export function sledge(): Canvas {
  return cut(14, 26, (g) => {
    for (const x of [1.5, 10.5]) {
      R(g, x, 2, 2, 23, '#c98f4a')
      R(g, x, 2, 0.5, 23, '#e6b878')
      R(g, x + (x < 5 ? 1 : -1), 0.5, 2, 2, '#c98f4a')
    }
    for (let y = 6; y < 23; y += 4) {
      R(g, 1, y, 12, 2, '#b57a3c')
      R(g, 1, y, 12, 0.5, '#e6b878')
    }
    R(g, 3, 2, 8, 0.5, '#c8332b')
    R(g, 6.5, 2, 0.5, 5, '#c8332b')
  })
}
export function skis(): Canvas {
  return cut(16, 32, (g) => {
    for (const [x, a, b] of [
      [1, '#c8332b', '#fff'],
      [4, '#c8332b', '#fff'],
      [9, '#3a6fb0', '#ffe08a'],
      [12, '#3a6fb0', '#ffe08a'],
    ] as const) {
      R(g, x, 1, 2, 30, a)
      R(g, x + 0.5, 0, 1, 1, a)
      R(g, x, 8, 2, 2, b)
      R(g, x, 18, 2, 3, '#2a211c')
    }
    line(g, 7, 31, 8, 9, 0.5, '#8a8f97')
  })
}
/** Firewood below a little roof. */
export function wood(sn: boolean): Canvas {
  const c = cut(38, 25, (g) => {
    R(g, 0, 3, 2, 22, '#6b3f22')
    R(g, 36, 3, 2, 22, '#6b3f22')
    R(g, 2, 6, 34, 18, '#3a2118')
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 8; i++) {
        const x = 3.5 + i * 4.2 + (r % 2),
          y = 21 - r * 4.3
        disc(
          g,
          half(x),
          half(y),
          1.5,
          1.5,
          hash(i, r) < 0.5 ? '#e0b070' : '#cf9a58',
        )
        R(g, half(x), half(y), 1, 1, '#a5713f')
      }
    R(g, 0, 1, 38, 4, sn ? '#fff' : '#8a5631')
    R(g, 0, 4, 38, 1, '#5e371f')
  })
  return stood(c, 19)
}
/** Icicles along an eave, from its left end on; `at` gives its height. */
export function icicles(
  g: Ctx,
  w: number,
  seed: number,
  at: (x: number) => number,
) {
  for (let x = 4; x < w; x += 2) {
    const k = hash(x, seed, 9),
      h = k < 0.3 ? 0 : 2 + k * k * 8,
      y = half(at(x))
    for (let d = 0; d < h; d += 0.5) {
      const t = d / h
      R(
        g,
        x + (t > 0.6 ? 0.5 : 0),
        y + d,
        t < 0.5 ? 1.5 : t < 0.8 ? 1 : 0.5,
        0.5,
        t < 0.35 ? '#ffffff' : '#bfe0f6',
      )
    }
    if (h) R(g, x + 1.5, y, 0.5, h * 0.5, '#7fb0d8')
  }
}
/** A lamp of ice with a candle in it. */
export function iceLamp(): Canvas {
  const c = cut(
    8,
    9,
    (g) => {
      R(g, 0.5, 1, 7, 8, '#bfe0f6')
      R(g, 0, 2.5, 8, 5.5, '#d6ecfa')
      R(g, 0.5, 2, 1.5, 6, '#fff')
      disc(g, 3.5, 5, 1.5, 2, '#ffe9b0')
      R(g, 3.5, 3.5, 1, 2.5, '#ff9a2a')
      R(g, 0.5, 0, 7, 1, '#fff')
    },
    '#5f8fc0',
  )
  return stood(c, 6)
}
/** A zinc tub with fir green, berries, cones and white heather. */
export function tub(twigs = false): Canvas {
  const c = cut(20, 27, (g) => {
    if (twigs)
      for (let i = 0; i < 9; i++) {
        const x = 4 + i * 1.5
        line(
          g,
          10,
          18,
          half(x + (i - 4) * 0.8),
          1 + (i % 3) * 2,
          0.5,
          '#8a2a24',
        )
        for (let t = 0; t < 3; t++)
          R(
            g,
            half(10 + ((x + (i - 4) * 0.8 - 10) * (t + 4)) / 7),
            half(18 - ((16 - (i % 3) * 2) * (t + 4)) / 7),
            1,
            1,
            '#e23a30',
          )
      }
    else
      for (let i = 0; i < 5; i++) {
        const w = 3 + i * 2.6
        for (let x = -w; x < w; x += 1)
          R(
            g,
            half(10 + x / 1),
            2 + i * 3 + (Math.abs(x) / w) * 1.5,
            1,
            2.5,
            hash(x * 2 + 30, i) < 0.4 ? '#4f9448' : '#2f6b3a',
          )
      }
    for (let x = 1; x < 19; x += 1) {
      const k = hash(x, 7)
      R(
        g,
        x,
        15 + k * 2,
        2,
        3,
        k < 0.35
          ? '#2f6b3a'
          : k < 0.6
            ? '#4f9448'
            : k < 0.85
              ? '#f6f0f6'
              : '#e0b8d0',
      )
    }
    for (const x of [3, 9, 15]) {
      disc(g, x, 17, 1, 1.5, '#7a4a2a')
      R(g, x, 16, 0.5, 0.5, '#b9843a')
    }
    for (const x of [6, 12.5]) R(g, x, 16, 2, 2, '#d2322a')
    R(g, 2, 19, 16, 8, '#98a2ae')
    R(g, 2, 19, 3, 8, '#c3cbd4')
    R(g, 15, 19, 3, 8, '#717b88')
    R(g, 1, 18.5, 18, 1.5, '#b4bdc8')
    R(g, 2, 23, 16, 0.5, '#717b88')
  })
  return stood(c, 9)
}
/** Dried twigs with berries: a wreath that suits the whole winter. */
export function winterWreath(): Canvas {
  const c = cut(12, 14, (g) => {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2
      R(
        g,
        half(5.5 + Math.cos(a) * 4.2 - 0.5),
        half(5.5 + Math.sin(a) * 4.2 - 0.5),
        2,
        2,
        i % 3 === 0 ? '#c9a064' : i % 3 === 1 ? '#8a6a44' : '#7f9a80',
      )
      if (i % 5 === 0)
        R(
          g,
          half(5.5 + Math.cos(a) * 4),
          half(5.5 + Math.sin(a) * 4),
          1.5,
          1.5,
          '#d2322a',
        )
    }
    R(g, 4, 9, 4, 2, '#f4ead2')
    R(g, 4, 11, 1, 3, '#f4ead2')
    R(g, 7, 11, 1, 3, '#f4ead2')
  })
  return c
}
/** Fat balls and a ring of seeds on a stand, with two tits. */
export function birds(): Canvas {
  const c = cut(32, 38, (g) => {
    R(g, 15, 4, 2, 34, '#8a5631')
    R(g, 3, 5, 26, 1.5, '#8a5631')
    line(g, 16, 13, 8, 6, 1, '#6b3f22')
    line(g, 16, 13, 24, 6, 1, '#6b3f22')
    for (const [x, l] of [
      [5, 5],
      [11, 9],
    ]) {
      R(g, x, 6, 0.5, l, '#4a4038')
      disc(g, x, 6 + l + 2, 2, 2.5, '#d8b070')
      R(g, x - 1, 6 + l + 1, 1, 1, '#8a5a2a')
      R(g, x + 1, 6 + l + 3, 1, 1, '#f6e2b0')
    }
    R(g, 25, 6, 0.5, 5, '#4a4038')
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2
      R(
        g,
        half(24.5 + Math.cos(a) * 3.5),
        half(14.5 + Math.sin(a) * 3.5),
        2,
        2,
        i % 2 ? '#d8b070' : '#8a5a2a',
      )
    }
    const tit = (x: number, y: number, blue: boolean) => {
      disc(g, x, y, 2.5, 2, '#f2d23c')
      R(g, x - 2, y - 2, 5, 1.5, blue ? '#4a8ad0' : '#4a5a3a')
      R(g, x + 1, y - 4.5, 3.5, 3.5, blue ? '#4a8ad0' : '#1c1c22')
      R(g, x + 2, y - 3, 2, 1.5, '#fff')
      R(g, x + 4.5, y - 3, 1, 0.5, '#3a3030')
      R(g, x - 5, y - 1, 3, 1, blue ? '#3a6fb0' : '#3a4454')
    }
    tit(20, 3, true)
    tit(7, 21, false)
  })
  return stood(c, 7)
}

/** A street lamp after Christmas, with a snowflake of cold light on one side. */
export function winterLamp(
  lamp: Canvas,
  hang?: (g: Ctx, mid: number) => void,
): Sprite {
  const mid = 18,
    [c, g] = mk(mid * 2, lamp.h),
    [d, q] = mk(17, 17),
    m = 8
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 2,
      x = m + Math.cos(a) * 4.5,
      y = m + Math.sin(a) * 4.5
    line(q, m, m, m + Math.cos(a) * 7.5, m + Math.sin(a) * 7.5, 1, '#eaf6ff')
    for (const s of [-1, 1])
      line(
        q,
        x,
        y,
        x + Math.cos(a + s) * 3,
        y + Math.sin(a + s) * 3,
        0.5,
        '#bfe4ff',
      )
  }
  R(q, 7, 7, 3, 3, '#fff')
  put(g, lamp, mid - lamp.w / 2, 0)
  hang?.(g, mid)
  put(g, outline(d, '#4a7ab0'), mid - 1, 4)
  return { c, dx: mid }
}
/** Winds warm lights around the trunk and the boughs of a bare tree. */
export function wound(tree: Canvas): Canvas {
  const g = tree.getContext('2d')!,
    w = tree.width,
    { data } = g.getImageData(0, 0, w, tree.height)
  for (let y = 2, row = 0; y < tree.h - 3; y += 2.5, row++)
    for (let x = 2 + (row % 2) * 1.5; x < tree.w - 2; x += 3)
      if (
        data[(Math.floor(y * 2) * w + Math.floor(x * 2)) * 4 + 3] > 200 &&
        hash(x, y, 536) < 0.75
      )
        light(g, x, y, hash(y, x, 536) < 0.5 ? WHITE : GOLD)
  return tree
}
