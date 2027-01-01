import { type Ctx, disc, hash, line, R, type SeasonName } from './art'
import { label } from './houses'
import { type Big, edged } from './works'

// What stands in the yards of the industrial estate: lorries and trailers, containers,
// goods on pallets, signs and lamps.

const INK = '#2f2a2c',
  SNOW = '#f4f8fc',
  TYRE = '#25242c'

interface YardThing {
  draw: (season: SeasonName) => Big
  /** Half of its width and its depth in metres, where nobody can walk. */
  solid: [half: number, deep: number]
  /** How far its picture reaches to the sides and up in units. */
  reach: [side: number, up: number]
}

/** Tarpaulins and boxes: the side, its light and its shade. */
const TINTS: Record<string, [string, string, string]> = {
  white: ['#e6e6e0', '#f8f8f4', '#b9bab8'],
  grey: ['#a9afb8', '#c6cbd2', '#838a95'],
  blue: ['#3f6fa8', '#6a95c6', '#2d5180'],
  red: ['#bd4032', '#d9695a', '#8d2b21'],
  green: ['#4b8a5e', '#70aa80', '#366848'],
  orange: ['#d97a2c', '#eea05c', '#a95a1a'],
}
type Tint = (typeof TINTS)[string]

const wheel = (g: Ctx, x: number, y: number) => {
  disc(g, x, y, 4, 4, TYRE)
  disc(g, x, y, 2, 2, '#b4bac4')
  disc(g, x, y, 0.5, 0.5, '#5f646e')
}
/** A box seen from its side, its top `deep` and its side `high`. */
function box(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  deep: number,
  high: number,
  [base, light, dark]: Tint,
  sn: boolean,
) {
  R(g, x, y, w, deep, sn ? SNOW : light)
  R(g, x, y, w, 1, sn ? '#ffffff' : '#ffffff99')
  R(g, x, y + deep, w, high, base)
  R(g, x, y + deep, w, 1, dark)
  R(g, x + w - 1, y + deep, 1, high, dark)
}

/** A trailer that stands with its back to the east; `cab` if a lorry pulls it. */
const fromSide = (tint: Tint, sn: boolean, cab: boolean) => {
  const left = cab ? 19 : 0,
    w = left + 109
  return edged(w, 56, (g) => {
    R(g, left + 2, 44, 105, 4, '#4a4e58')
    for (const x of [left + 72, left + 83, left + 94]) wheel(g, x, 51)
    R(g, left + 64, 43, 40, 3, '#33343c')
    box(g, left, 0, 109, 20, 24, tint, sn)
    // The tarpaulin is held by straps.
    for (let x = 8; x < 108; x += 10) {
      R(g, left + x, 21, 0.5, 21, tint[2])
      R(g, left + x, 41, 1.5, 3, '#4a4e58')
    }
    if (!sn)
      for (let x = 12; x < 108; x += 16) R(g, left + x, 1, 0.5, 19, tint[0])
    R(g, left, 42, 109, 2, '#8a919c')
    for (let x = 3; x < 106; x += 12)
      R(g, left + x, 42.5, 5, 1, x % 24 < 12 ? '#f2d22e' : '#d2342c')
    if (!cab) {
      // It stands on its own legs.
      for (const x of [20, 24]) R(g, left + x, 44, 2, 11, '#6c727d')
      R(g, left + 18, 54, 10, 1.5, '#4a4e58')
      return
    }
    wheel(g, 9, 51)
    wheel(g, 33, 51)
    R(g, 3, 45, 40, 3, '#33343c')
    R(g, 1, 4, 20, 17, sn ? SNOW : tint[1])
    R(g, 1, 21, 20, 25, tint[0])
    R(g, 0, 24, 2, 11, '#8fd0e6')
    R(g, 4, 24, 9, 10, '#33343c')
    R(g, 5, 25, 7.5, 8.5, '#8fd0e6')
    R(g, 5, 25, 7.5, 3, '#c8ecf5')
    R(g, 14, 23, 0.5, 21, tint[2])
    R(g, 11, 36, 2.5, 1, '#33343c')
    R(g, 0, 41, 2, 3, '#fff3c0')
  })
}
/** A trailer or a lorry that stands with its back to a gate in the north. */
const fromFront = (tint: Tint, sn: boolean) =>
  edged(26, 128, (g) => {
    const [base, light, dark] = tint
    R(g, 2.5, 0, 21, 84, sn ? SNOW : light)
    if (!sn) for (let y = 8; y < 84; y += 12) R(g, 2.5, y, 21, 0.5, base)
    R(g, 2.5, 0, 1, 84, '#ffffff88')
    R(g, 22.5, 0, 1, 84, dark)
    R(g, 2.5, 84, 21, 10, base)
    R(g, 2.5, 84, 21, 0.5, dark)
    // The cab, a little lower than the box
    R(g, 3, 89, 20, 11, sn ? SNOW : light)
    R(g, 3, 89, 20, 1, '#ffffff99')
    R(g, 3, 100, 20, 23, base)
    R(g, 3.5, 99, 19, 1.5, '#33343c')
    R(g, 4, 101, 18, 9, '#33343c')
    R(g, 4.5, 101.5, 17, 7.5, '#8fd0e6')
    R(g, 4.5, 101.5, 17, 2.5, '#c8ecf5')
    line(g, 9, 108.5, 12, 104, 0.5, '#33343c')
    line(g, 15, 108.5, 18, 104, 0.5, '#33343c')
    for (const x of [0.5, 23]) R(g, x, 102, 2, 7, '#33343c')
    R(g, 7, 112, 12, 5, '#33343c')
    for (const y of [113, 114.5, 116]) R(g, 7.5, y, 11, 0.5, '#8a919c')
    R(g, 3, 118, 20, 4, dark)
    for (const x of [4, 18.5]) R(g, x, 118.5, 3.5, 2, '#fff3c0')
    R(g, 9.5, 119, 7, 2, '#ffffff')
    for (const x of [3.5, 18.5]) R(g, x, 122, 4, 5, TYRE)
  })

/** The long side of a container with its ribs. */
function container(
  g: Ctx,
  x: number,
  y: number,
  tint: Tint,
  sn: boolean,
  top = true,
) {
  const from = top ? y : y + 20
  if (top) {
    R(g, x, y, 98, 20, sn ? SNOW : tint[1])
    if (!sn) for (let u = 4; u < 98; u += 5) R(g, x + u, y + 1, 1, 18, tint[0])
  }
  R(g, x, from + (top ? 20 : 0), 98, 21, tint[0])
  const side = y + 20
  for (let u = 2; u < 97; u += 4) {
    R(g, x + u, side + 2, 1, 17, tint[2])
    R(g, x + u + 1, side + 2, 0.5, 17, tint[1])
  }
  for (const v of [0, 19]) R(g, x, side + v, 98, 2, tint[2])
  for (const u of [0, 96]) {
    R(g, x + u, side, 2, 21, tint[2])
    R(g, x + u, side, 2, 2, INK)
    R(g, x + u, side + 19, 2, 2, INK)
  }
  R(g, x + 70, side + 5, 18, 5, '#ffffffbb')
}

/** An open skip for waste, wider at its top. */
const skip = (tint: Tint, sn: boolean) =>
  edged(48, 27, (g) => {
    for (let y = 0; y < 15; y += 0.5)
      R(g, 1 + y * 0.35, 12 + y, 46 - y * 0.7, 0.5, tint[0])
    R(g, 0, 0, 48, 13, tint[1])
    R(g, 2, 1.5, 44, 10, '#4b4048')
    for (let i = 0; i < 26; i++)
      R(
        g,
        3 + hash(i, 3) * 38,
        2 + hash(3, i) * 7,
        3 + hash(i, 5) * 3,
        2,
        sn
          ? SNOW
          : ['#c99a5c', '#8a919c', '#a8553f', '#d9d4c6', '#6f9a80'][i % 5],
      )
    for (const x of [10, 23, 36]) R(g, x, 13, 1.5, 13, tint[2])
    R(g, 0, 12.5, 48, 1.5, tint[2])
  })

/** Goods in rows on pallets, `n` beside each other and two behind each other. */
const stacks = (
  n: number,
  high: number,
  sn: boolean,
  draw: (g: Ctx, x: number, y: number, k: number) => void,
) =>
  edged(n * 12 + 1, high + 22, (g) => {
    for (const row of [0, 1])
      for (let i = 0; i < n; i++) {
        const up = Math.round(hash(i, row, n + high) * 2) * 4
        draw(g, i * 12, row * 10 + up, i + row * n)
        if (sn) R(g, i * 12, row * 10 + up, 11.5, 4, SNOW)
      }
  })
const slats = (g: Ctx, x: number, y: number, foot: number) => {
  for (let v = y; v < foot; v += 3) {
    R(g, x, v, 11.5, 1.5, '#d8b07c')
    R(g, x, v + 1.5, 11.5, 0.5, '#8a6240')
    for (const u of [0, 5, 9.5]) R(g, x + u, v + 1.5, 2, 1.5, '#a87c4c')
  }
}

const forklift = (sn: boolean) =>
  edged(31, 28, (g) => {
    R(g, 23, 0, 1.5, 25, '#4a4e58')
    R(g, 25.5, 3, 1, 22, '#8a919c')
    R(g, 24, 24, 7, 1.5, '#4a4e58')
    for (const x of [4, 20]) R(g, x, 3, 1.5, 13, '#33343c')
    R(g, 3, 1, 20, 3, sn ? SNOW : '#4a4e58')
    R(g, 1, 14, 21, 9, '#e0902c')
    R(g, 1, 14, 21, 2, '#f6b95c')
    R(g, 1, 20, 21, 3, '#a9621a')
    R(g, 8, 11, 6, 4, '#33343c')
    line(g, 18, 14, 15.5, 9, 1, '#33343c')
    disc(g, 6, 23.5, 3.5, 3.5, TYRE)
    disc(g, 18, 23.5, 3.5, 3.5, TYRE)
    disc(g, 6, 23.5, 1, 1, '#b4bac4')
    disc(g, 18, 23.5, 1, 1, '#b4bac4')
  })

const van = (sn: boolean) =>
  edged(21, 46, (g) => {
    R(g, 1, 0, 19, 24, sn ? SNOW : '#f6f6f2')
    for (let y = 5; y < 22; y += 5) R(g, 2, y, 17, 0.5, '#cfd2d4')
    R(g, 19, 0, 1, 24, '#b9bab8')
    R(g, 1, 24, 19, 19, '#e6e6e0')
    R(g, 2, 24.5, 17, 9, '#33343c')
    R(g, 2.5, 25, 16, 8, '#8fd0e6')
    R(g, 2.5, 25, 16, 2.5, '#c8ecf5')
    R(g, 1, 34, 19, 2, '#2f7fc0')
    R(g, 7, 37.5, 7, 2.5, '#33343c')
    for (const x of [2, 15.5]) R(g, x, 37, 3.5, 2.5, '#fff3c0')
    R(g, 7.5, 41, 6, 1.5, '#ffffff')
    for (const x of [0, 19.5]) R(g, x, 27, 1.5, 4, '#33343c')
    for (const x of [2, 15]) R(g, x, 42, 4, 4, TYRE)
  })

/** The board at the entrance of the estate, with a plan of its streets. */
const estateBoard = (sn: boolean) =>
  edged(112, 84, (g) => {
    for (const x of [9, 99]) {
      R(g, x, 58, 4, 26, '#8a919c')
      R(g, x, 58, 1, 26, '#d5d9de')
    }
    R(g, 0, 0, 112, 66, '#f8f7f2')
    R(g, 0, 0, 112, 17, '#2f63a0')
    if (sn) R(g, 0, 0, 112, 2, SNOW)
    label(g, 'Gewerbegebiet', 56, 8.5, 11, '#ffffff')
    R(g, 4, 21, 46, 41, '#dfe8d2')
    for (const [x, y, w, h] of [
      [12, 21, 3, 41],
      [12, 33, 21, 3],
      [30, 24, 3, 20],
      [12, 48, 38, 3],
      [42, 21, 3, 41],
    ])
      R(g, x, y, w, h, '#8a919c')
    for (const [x, y, w, h, c] of [
      [18, 25, 9, 6, '#2f7fc0'],
      [18, 38, 10, 7, '#2f63a0'],
      [35, 26, 5, 15, '#c8402f'],
      [18, 53, 9, 7, '#e0902c'],
      [30, 53, 9, 8, '#3f9a6a'],
      [46, 27, 4, 30, '#b3261e'],
    ] as [number, number, number, number, string][])
      R(g, x, y, w, h, c)
    disc(g, 13, 24, 2, 2, '#d2342c')
    ;[
      ['Stadtwerke', '#2f7fc0'],
      ['Werkzeuge', '#2f63a0'],
      ['Metallbau', '#c8402f'],
      ['Druckerei', '#e0902c'],
      ['Lagerhaus', '#3f9a6a'],
      ['Logistik', '#b3261e'],
    ].forEach(([name, c], i) => {
      R(g, 54, 21 + i * 7, 5, 5, c)
      for (const [k, part] of [name].entries())
        label(g, part, 84 + k, 24 + i * 7, 6.5, '#33343c')
    })
  })

/** A narrow sign beside the gate of a yard, with stripes for the firms. */
const pylon = (sn: boolean) =>
  edged(18, 48, (g) => {
    R(g, 0, 0, 18, 46, '#3c424e')
    R(g, 0, 0, 18, 1.5, sn ? SNOW : '#6c727d')
    for (const [i, c] of [
      '#c8402f',
      '#2f7fc0',
      '#3f9a6a',
      '#e0902c',
    ].entries()) {
      R(g, 2, 4 + i * 9, 14, 7, '#f8f7f2')
      R(g, 3, 5 + i * 9, 4, 5, c)
      R(g, 8.5, 6 + i * 9, 6, 1, '#4a4e58')
      R(g, 8.5, 8.5 + i * 9, 4, 1, '#8a919c')
    }
    R(g, -1, 45, 20, 3, '#8f8c86')
  })

const flags = (sn: boolean) =>
  edged(74, 74, (g) => {
    for (const [i, c] of ['#2f7fc0', '#f8f7f2', '#c8402f'].entries()) {
      const x = 2 + i * 25
      R(g, x, 2, 1.5, 72, '#c9ced6')
      R(g, x + 1, 2, 0.5, 72, '#8a919c')
      R(g, x - 0.5, 0, 2.5, 2, sn ? SNOW : '#ffcf1f')
      for (let y = 0; y < 34; y += 0.5) {
        const w = 15 + Math.sin(y / 5 + i) * 2
        R(g, x + 2, 4 + y, w, 0.5, c)
        R(g, x + 2 + w * 0.7, 4 + y, w * 0.3, 0.5, 'rgba(30,25,50,.14)')
      }
      disc(g, x + 9, 15, 3.5, 3.5, i === 1 ? '#3f9a6a' : '#ffffff')
    }
  })

const yardLamp = (sn: boolean) =>
  edged(25, 66, (g) => {
    R(g, 11.5, 3, 2, 62, '#8a919c')
    R(g, 11.5, 3, 0.5, 62, '#d5d9de')
    R(g, 1, 2, 23, 1.5, '#6c727d')
    for (const x of [0, 17]) {
      R(g, x, 0, 8, 3, sn ? SNOW : '#4a4e58')
      R(g, x + 1, 3, 6, 1.5, '#fff0bd')
    }
    R(g, 9.5, 62, 6, 4, '#8f8c86')
  })

const shelter = (sn: boolean) =>
  edged(58, 34, (g) => {
    R(g, 2, 10, 54, 22, '#8fb9c655')
    for (const x of [1, 28, 55]) R(g, x, 9, 1.5, 25, '#6c727d')
    for (let i = 0; i < 6; i++) {
      const x = 7 + i * 8.5
      if (hash(i, 8) < 0.2) continue
      const c = ['#c8402f', '#2f63a0', '#3f9a6a', '#33343c'][i % 4]
      disc(g, x, 29, 3.5, 3.5, TYRE)
      disc(g, x, 29, 2, 2, '#9fb4b0')
      line(g, x, 29, x, 19, 1, c)
      R(g, x - 2.5, 18, 6, 1, '#33343c')
    }
    R(g, 0, 0, 58, 9, sn ? SNOW : '#b9dbe4')
    R(g, 0, 8, 58, 2, '#6c727d')
    if (!sn) for (let x = 7; x < 58; x += 9) R(g, x, 0, 0.5, 8, '#86b3c2')
  })

/** A barrier across an entrance, half open. */
const barrierGate = (sn: boolean) =>
  edged(54, 40, (g) => {
    R(g, 0, 24, 7, 15, '#e0902c')
    R(g, 0, 24, 7, 2, sn ? SNOW : '#f6b95c')
    R(g, 5, 26, 2, 13, '#a9621a')
    for (let i = 0; i < 48; i += 0.5)
      R(g, 5 + i, 27 - i * 0.52, 0.5, 2.5, i % 10 < 5 ? '#d9342c' : '#ffffff')
  })

const TWO = ['#2f7fc0', '#3f9a6a']
const crates = (c: string, edge: string) => (sn: boolean) =>
  stacks(4, 22, sn, (g, x, y) => {
    R(g, x, y, 11.5, 22, c)
    R(g, x, y, 11.5, 5, edge)
    R(g, x + 1, y + 1, 9.5, 3, '#33343c66')
    for (let v = 9; v < 22; v += 4) R(g, x, y + v, 11.5, 0.5, '#1f304a88')
  })

const TRAILER: Pick<YardThing, 'solid' | 'reach'> = {
  solid: [7, 2.6],
  reach: [66, 60],
}
const LORRY: Pick<YardThing, 'solid' | 'reach'> = {
  solid: [8, 2.6],
  reach: [70, 60],
}
const snowy = (draw: (sn: boolean) => Big) => (season: SeasonName) =>
  draw(season === 'winter')

const tinted = Object.entries(TINTS).flatMap(
  ([name, tint]): [string, YardThing][] => [
    [
      `trailer_w_${name}`,
      { ...TRAILER, draw: snowy((sn) => fromSide(tint, sn, false)) },
    ],
    [
      `lorry_${name}`,
      { ...LORRY, draw: snowy((sn) => fromSide(tint, sn, true)) },
    ],
    [
      `trailer_s_${name}`,
      {
        solid: [1.4, 13],
        reach: [18, 132],
        draw: snowy((sn) => fromFront(tint, sn)),
      },
    ],
    [
      `container_${name}`,
      {
        solid: [6.2, 2.5],
        reach: [54, 46],
        draw: snowy((sn) => edged(98, 41, (g) => container(g, 0, 0, tint, sn))),
      },
    ],
    [
      `skip_${name}`,
      {
        solid: [3, 1.8],
        reach: [28, 32],
        draw: snowy((sn) => skip(tint, sn)),
      },
    ],
  ],
)

export const YARD: Record<string, YardThing> = {
  ...Object.fromEntries(tinted),
  /** Two containers high and three deep */
  container_stack: {
    solid: [6.2, 6],
    reach: [54, 92],
    draw: snowy((sn) =>
      edged(98, 84, (g) => {
        container(g, 0, 0, TINTS.red, sn)
        container(g, 0, 21, TINTS.blue, sn)
        container(g, 0, 43, TINTS.orange, sn, false)
      }),
    ),
  },
  swap_body: {
    solid: [4, 2.5],
    reach: [36, 56],
    draw: snowy((sn) =>
      edged(62, 50, (g) => {
        for (const x of [5, 16, 44, 55]) R(g, x, 40, 1.5, 9, '#6c727d')
        box(g, 0, 0, 62, 20, 21, ['#e8b030', '#ffd45c', '#b07a1c'], sn)
        for (let x = 6; x < 60; x += 6) R(g, x, 22, 0.5, 18, '#c8921f')
        R(g, 18, 27, 26, 7, '#33343c')
      }),
    ),
  },
  /** The cushion around a dock in a western wall */
  dock: {
    solid: [0.8, 3],
    reach: [14, 40],
    draw: () =>
      edged(13, 30, (g) => {
        R(g, 0, 0, 13, 9, '#4c4e5a')
        R(g, 0, 9, 13, 21, '#23242c')
        R(g, 0, 9, 2, 21, '#f2d22e')
        for (const y of [13, 19, 25]) R(g, 0, y, 2, 3, INK)
      }),
  },
  pallet_stack: {
    solid: [2.4, 2.4],
    reach: [28, 50],
    draw: snowy((sn) => stacks(4, 24, sn, (g, x, y) => slats(g, x, y, y + 21))),
  },
  crates_blue: {
    solid: [2.4, 2.4],
    reach: [28, 50],
    draw: snowy(crates(TWO[0], '#6aa9d8')),
  },
  crates_green: {
    solid: [2.4, 2.4],
    reach: [28, 50],
    draw: snowy(crates(TWO[1], '#7fc49c')),
  },
  mesh_boxes: {
    solid: [2.4, 2.4],
    reach: [28, 50],
    draw: snowy((sn) =>
      stacks(4, 24, sn, (g, x, y, k) => {
        R(g, x, y, 11.5, 23, '#6c727d')
        R(g, x + 1, y + 3, 9.5, 8, k % 3 ? '#8a7458' : '#a8553f')
        R(g, x + 1, y + 14, 9.5, 8, k % 2 ? '#5f86ab' : '#8a7458')
        for (let u = 1; u < 11; u += 2) R(g, x + u, y, 0.5, 23, '#c9ced6')
        for (let v = 0; v < 23; v += 3) R(g, x, y + v, 11.5, 0.5, '#c9ced6')
      }),
    ),
  },
  /** Empty racks of steel, folded together */
  racks: {
    solid: [4, 2.2],
    reach: [40, 40],
    draw: snowy((sn) =>
      edged(66, 28, (g) => {
        for (let i = 0; i < 4; i++) {
          R(g, i * 1, i * 6, 62, 2, sn ? SNOW : '#8fb0c4')
          R(g, i * 1, i * 6 + 2, 62, 1, '#4b6a80')
          for (let x = 0; x < 62; x += 10)
            R(g, i + x, i * 6 + 2, 1.5, 8, '#6a8ca2')
        }
      }),
    ),
  },
  /** Pipes for water, gas and cables, each in its colour */
  pipe_stack: {
    solid: [4.2, 2.4],
    reach: [40, 40],
    draw: snowy((sn) =>
      edged(70, 29, (g) => {
        for (const [i, c] of [
          ['#3f6fa8', '#7aa4d2', '#2d5180'],
          ['#e0a02c', '#f6c86a', '#a9721a'],
          ['#33343c', '#6c727d', '#1f2026'],
          ['#3f6fa8', '#7aa4d2', '#2d5180'],
          ['#d2622c', '#f09a68', '#9a431a'],
        ].entries()) {
          const y = i * 5
          R(g, 1, y, 68, 5, c[0])
          R(g, 1, y + 1, 68, 1, sn && !i ? SNOW : c[1])
          R(g, 1, y + 4, 68, 1, c[2])
          disc(g, 1.5, y + 2, 1.5, 1.5, INK)
        }
        for (const x of [14, 52]) {
          R(g, x, 0, 2, 26, '#8a5f38')
          R(g, x - 2, 25, 6, 3, '#6a4526')
        }
      }),
    ),
  },
  beam_stack: {
    solid: [4.2, 2],
    reach: [40, 34],
    draw: snowy((sn) =>
      edged(70, 22, (g) => {
        for (let i = 0; i < 4; i++) {
          const y = i * 4.5,
            x = (i % 2) * 2
          R(g, x, y, 66, 2, sn ? SNOW : '#b98a78')
          R(g, x, y + 2, 66, 1.5, '#6e4a40')
          R(g, x, y + 3.5, 66, 1, '#96685a')
        }
        for (const x of [12, 52]) R(g, x, 18, 6, 4, '#8a5f38')
      }),
    ),
  },
  /** Drums of cable, standing on their rims */
  cable_drums: {
    solid: [3.4, 1.6],
    reach: [34, 34],
    draw: snowy((sn) =>
      edged(56, 24, (g) => {
        for (const [i, c] of ['#33343c', '#d2622c', '#2f63a0'].entries()) {
          const x = i * 18.5
          R(g, x + 3, 3, 13, 18, c)
          for (let v = 4; v < 20; v += 2) R(g, x + 3, v, 13, 0.5, '#ffffff33')
          for (const u of [0, 15]) {
            R(g, x + u, 0, 3.5, 24, '#c98f58')
            R(g, x + u + 2.5, 0, 1, 24, '#8a5f38')
            R(g, x + u, 0, 3.5, 1.5, sn ? SNOW : '#e8bc7c')
          }
        }
      }),
    ),
  },
  /** Gas in bottles behind bars */
  bins_steel: {
    solid: [2, 1],
    reach: [24, 32],
    draw: snowy((sn) =>
      edged(33, 24, (g) => {
        R(g, 0, 3, 33, 21, '#4a4e58')
        for (let i = 0; i < 6; i++) {
          const x = 2 + i * 5
          R(g, x, 8, 4, 15, ['#c8402f', '#8a919c', '#2f7fc0'][i % 3])
          R(g, x + 0.5, 8, 1, 15, '#ffffff66')
          R(g, x + 1, 6, 2, 2, '#e4e8ee')
        }
        for (let x = 0; x < 33; x += 3) R(g, x, 3, 0.5, 21, '#c9ced6')
        R(g, 0, 0, 33, 4, sn ? SNOW : '#8a919c')
      }),
    ),
  },
  /** A press for cardboard */
  press: {
    solid: [3.4, 2.4],
    reach: [34, 46],
    draw: snowy((sn) =>
      edged(56, 38, (g) => {
        box(g, 0, 3, 36, 15, 20, TINTS.green, sn)
        for (let x = 5; x < 34; x += 6) R(g, x, 19, 1.5, 18, TINTS.green[2])
        R(g, 36, 10, 20, 13, sn ? SNOW : '#70aa80')
        R(g, 38, 11, 16, 9, '#33343c')
        for (const [x, c] of [
          [40, '#d9b27c'],
          [46, '#c99a5c'],
        ] as [number, string][])
          R(g, x, 12, 6, 6, c)
        R(g, 36, 23, 20, 15, TINTS.green[0])
        R(g, 47, 26, 5, 6, '#f2d22e')
      }),
    ),
  },
  forklift: { solid: [1.8, 1.2], reach: [22, 34], draw: snowy(forklift) },
  van: { solid: [1.3, 4.5], reach: [16, 52], draw: snowy(van) },
  charger: {
    solid: [0.4, 0.5],
    reach: [12, 32],
    draw: snowy((sn) =>
      edged(10, 23, (g) => {
        R(g, 1, 0, 8, 22, '#f8f7f2')
        R(g, 7.5, 0, 1.5, 22, '#b9bab8')
        R(g, 1, 0, 8, 1.5, sn ? SNOW : '#3f9a6a')
        R(g, 2.5, 4, 5, 5, '#33343c')
        R(g, 4, 5, 1.5, 3, '#7fe0a0')
        line(g, 2, 12, 0, 18, 1, '#33343c')
        R(g, 0, 21, 10, 2, '#8f8c86')
      }),
    ),
  },
  estate_board: {
    solid: [6.4, 0.5],
    reach: [62, 90],
    draw: snowy(estateBoard),
  },
  pylon: { solid: [1.1, 0.6], reach: [14, 54], draw: snowy(pylon) },
  flags: { solid: [4.4, 0.4], reach: [42, 80], draw: snowy(flags) },
  yard_lamp: { solid: [0.3, 0.5], reach: [18, 72], draw: snowy(yardLamp) },
  bike_shed: { solid: [3.6, 1.4], reach: [36, 40], draw: snowy(shelter) },
  barrier_gate: {
    solid: [0.4, 0.6],
    reach: [32, 46],
    draw: snowy(barrierGate),
  },
}
