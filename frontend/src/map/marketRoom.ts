import { type GoodName, goodsOn } from '../play/goods'
import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  type Look,
  noise,
  person,
  put,
  R,
} from './art'
import { drawn, keeper, plant, room, STEEL } from './marketShops'
import {
  baskets,
  clock,
  LINE,
  row,
  Shop,
  sign,
  type Stand,
  text,
  wide,
} from './shop'

/**
 * The supermarket at the Ostring from inside. That it has counters for meat, cheese, hot food and
 * sushi, a bakery, a press for oranges and tills for oneself is as in the real one, and so are the
 * tiles at the counters, the cobbles below the fruit, its black crates and the dark green shelves.
 * Where things stand, who works there and the name are invented.
 */

const RED = ['#7a211d', '#a82f28', '#c9493c'],
  CREAM = '#fff8ea',
  GOLD = '#f2c14a',
  DARK = '#4a4d55',
  WOOD = ['#6a4428', '#8a5a34', '#b98a54', '#d8ac74']

const tags = (g: Ctx, x: number, y: number, w: number) => {
  for (let a = 3; a < w - 5; a += 10) {
    R(g, x + a, y, 5, 1.5, CREAM)
    R(g, x + a + 1, y + 0.5, 3, 0.5, RED[2])
  }
}

/** A shelf in the middle of the hall, with its goods in front and on top. */
const gondola = (w: number, top: string, boards: GoodName[][]) =>
  drawn(w, 36, (g) => {
    R(g, 0, 0, w, 36, STEEL[1])
    R(g, 0, 0, w, 7, RED[1])
    R(g, 0, 0, w, 1, RED[2])
    text(g, top, Math.round((w - wide(top)) / 2), 1.5, CREAM)
    R(g, 2, 8, w - 4, 26, '#2f4a3a')
    R(g, 2, 8, w - 4, 2, '#243a2e')
    boards.forEach((goods, i) => {
      const y = 19 + i * 13
      row(g, goods, 3, y, w - 6)
      R(g, 2, y, w - 4, 2, STEEL[2])
      tags(g, 0, y + 0.5, w)
    })
    R(g, 0, 34, w, 2, STEEL[0])
  })

/** A chest freezer with panes that slide. */
const freezer = (w: number) =>
  drawn(w, 30, (g) => {
    R(g, 0, 0, w, 30, STEEL[2])
    R(g, 2, 2, w - 4, 15, '#5a6270')
    R(g, 3, 3, w - 6, 13, '#d3edf5')
    for (const [x, y] of [
      [4, 9],
      [6, 15.5],
    ])
      row(g, ['frozenPizza', 'iceCream', 'icePop'], x, y, w - 9, 7)
    for (let x = w / 3; x < w - 4; x += w / 3) R(g, x, 2, 1.5, 15, STEEL[0])
    for (let x = 8; x < w - 12; x += 22)
      line(g, x, 15, x + 8, 4, 0.5, 'rgba(255,255,255,.9)')
    R(g, 0, 19, w, 6, '#2f62a8')
    R(g, 0, 19, w, 0.5, '#5a9be0')
    for (let x = 5; x < w - 4; x += 10) {
      R(g, x, 21.5, 3, 0.5, '#fff')
      R(g, x + 1, 20.5, 0.5, 2.5, '#fff')
    }
    R(g, 0, 28, w, 2, STEEL[0])
  })

/** The long cooling shelf at the wall, without doors. */
const cooling = (w: number) =>
  drawn(w, 46, (g) => {
    R(g, 0, 0, w, 46, STEEL[2])
    R(g, 0, 0, w, 6, '#2f62a8')
    R(g, 0, 0, w, 1, '#5a9be0')
    R(g, 2, 7, w - 4, 34, '#dff0f6')
    ;(
      [
        ['milk', 'yoghurt', 'cheese', 'milk'],
        ['yoghurt', 'eggs', 'milk', 'yoghurt'],
        ['cheese', 'lemonade', 'eggs', 'sausages'],
      ] as GoodName[][]
    ).forEach((goods, i) => {
      const y = 18 + i * 11
      row(g, goods, 3, y, w - 6, 6)
      R(g, 2, y, w - 4, 1.5, '#fff')
      for (let x = 5; x < w - 6; x += 9) R(g, x, y, 4, 1, GOLD)
    })
    for (let x = 0; x < w - 1; x += w / 4) R(g, x, 6, 1.5, 36, STEEL[1])
    R(g, 0, 41, w, 5, STEEL[1])
    for (let x = 2; x < w - 2; x += 2) R(g, x, 42.5, 1, 2, '#6b6e78')
  })

/** The bakery: an oven, and loaves and buns to take out oneself. */
const bakery = (w: number) =>
  drawn(w, 46, (g) => {
    R(g, 0, 0, w, 46, WOOD[1])
    R(g, 0, 0, w, 3, WOOD[3])
    R(g, 3, 5, 20, 19, STEEL[1])
    R(g, 4.5, 8, 17, 10, '#3a2420')
    R(g, 5.5, 9, 15, 8, '#f0a040')
    row(g, ['buns'], 6, 16.5, 14, 6.5)
    R(g, 5, 20, 16, 1.5, STEEL[0])
    for (const x of [6, 9, 12]) R(g, x, 5.8, 1.5, 1.5, RED[2])
    for (const [i, goods] of (
      [
        ['bread', 'buns'],
        ['buns', 'pretzel', 'bread'],
      ] as GoodName[][]
    ).entries()) {
      const y = 16 + i * 13
      R(g, 26, y - 10, w - 29, 11, '#f4e3bd')
      row(g, goods, 27, y, w - 31, 6.5)
      R(g, 26, y, w - 29, 1.5, WOOD[3])
      line(g, 32, y - 1, 38, y - 9, 0.5, '#fff')
    }
    R(g, 3, 32, w - 6, 8, '#f4e3bd')
    row(g, ['buns', 'bread', 'pretzel', 'buns'], 4, 40, w - 8, 6.5)
    R(g, 3, 40, w - 6, 1.5, WOOD[3])
    tags(g, 2, 41.5, w - 4)
    R(g, 0, 44, w, 2, WOOD[0])
  })

/** A counter with glass in front of what it offers. */
const counter = (w: number, tone: string, draw: (g: Ctx) => void) =>
  drawn(w, 34, (g) => {
    R(g, 0, 6, w, 28, STEEL[1])
    R(g, 0, 6, w, 2, STEEL[2])
    R(g, 1, 9, w - 2, 10, CREAM)
    draw(g)
    for (let x = 5; x < w - 8; x += 24)
      line(g, x, 18, x + 7, 7, 0.5, 'rgba(255,255,255,.9)')
    R(g, 0, 19, w, 1, STEEL[0])
    R(g, 0, 20, w, 12, tone)
    // Tiles below a green edge
    R(g, 0, 20, w, 2, '#4f7a52')
    for (let x = 0; x < w; x += 8) R(g, x, 22, 0.5, 10, 'rgba(0,0,0,.2)')
    R(g, 0, 22, w, 0.5, 'rgba(255,255,255,.35)')
    R(g, 0, 32, w, 2, DARK)
  })
const deli = counter(98, '#e0a08c', (g) => {
  row(g, ['sausages'], 2, 18, 44, 6.5)
  // Hams, and cheeses whole and cut
  for (const x of [8, 20, 32]) {
    disc(g, x, 11.5, 3.5, 2, '#d97a7a')
    disc(g, x - 0.5, 11, 1.5, 0.8, '#f6c0b4')
  }
  row(g, ['cheese'], 52, 18, 42, 6.5)
  for (const x of [58, 70, 82]) {
    disc(g, x, 12, 4, 2, '#c9942a')
    disc(g, x, 11.3, 4, 1.8, '#ffd24a')
  }
  // The scales
  R(g, 46, 1, 8, 6, DARK)
  R(g, 47, 2, 6, 2, '#8fe0a0')
  R(g, 44, 6, 12, 1, STEEL[0])
})
const hotCounter = counter(66, '#c9642a', (g) => {
  R(g, 1, 9, 64, 10, '#8a4a24')
  for (let i = 0; i < 4; i++) {
    R(g, 3 + i * 15.5, 11, 14, 7.5, STEEL[0])
    row(
      g,
      [(['schnitzel', 'bratwurst', 'fries', 'schnitzel'] as const)[i]],
      4 + i * 15.5,
      18,
      13,
      6,
    )
  }
  R(g, 0, 2, 66, 2, STEEL[1])
  for (const x of [10, 32, 54]) {
    R(g, x - 3, 4, 7, 1.5, '#ffb04a')
    R(g, x - 4, 5.5, 9, 1, 'rgba(255,190,90,.45)')
  }
})
const sushiCounter = counter(52, '#2f4f46', (g) => {
  R(g, 1, 9, 50, 10, '#26302c')
  for (const y of [13.5, 18.5]) row(g, ['sushi'], 3, y, 46, 7)
})

/** The press that makes juice of whole oranges. */
const press = drawn(22, 42, (g) => {
  R(g, 0, 12, 22, 28, STEEL[1])
  R(g, 0, 12, 22, 2, STEEL[2])
  R(g, 2, 0, 18, 13, 'rgba(210,232,238,.9)')
  for (let i = 0; i < 11; i++)
    disc(
      g,
      5 + ((i * 4) % 14),
      10.5 - Math.floor(i / 4) * 3.5,
      2,
      2,
      i % 3 ? '#f08a3c' : '#f6a850',
    )
  R(g, 4, 17, 14, 9, '#f6a030')
  disc(g, 8, 21, 2.5, 2.5, '#ffd08a')
  disc(g, 14, 21, 2.5, 2.5, '#ffd08a')
  R(g, 10, 27, 2, 3, DARK)
  row(g, ['orangeJuice'], 8.5, 36, 7, 7)
  R(g, 3, 36, 16, 1.5, DARK)
  R(g, 0, 40, 22, 2, DARK)
})

/** Fruit and vegetables in black crates, on two steps of a stand of grey slats. */
const fruit = (goods: GoodName[]) =>
  drawn(68, 44, (g) => {
    R(g, 0, 8, 68, 36, '#5b5751')
    for (let y = 30; y < 43; y += 3) {
      R(g, 0, y, 68, 2, '#8a857c')
      R(g, 0, y, 68, 0.5, '#a8a298')
    }
    for (const [v, list] of [goods, [...goods.slice(2), ...goods]].entries())
      for (let i = 0; i < 4; i++) {
        const x = 1 + i * 16.5,
          y = 16 + v * 13,
          name = list[i]
        R(g, x, y - 7, 16, 8, '#1f2024')
        row(g, [name], x + 1, y - 3, 14, 6)
        row(g, [name], x + 1, y, 14, 6.5)
        R(g, x, y - 1, 16, 3.5, '#2b2d33')
        R(g, x, y - 1, 16, 0.5, '#565a64')
        R(g, x + 4, y - 0.5, 8, 2.5, CREAM)
        R(g, x + 5, y + 0.5, 5, 0.5, RED[1])
      }
    R(g, 0, 42, 68, 2, DARK)
  })

/** Crates with bottles on top of each other. */
const bottles = (w: number, tones: readonly string[]) =>
  drawn(w, 38, (g) => {
    const n = Math.floor(w / 15)
    for (let v = 2; v >= 0; v--)
      for (let i = 0; i < n; i++) {
        const x = i * 15,
          y = 38 - v * 11,
          tone = tones[(i + v) % tones.length]
        for (let k = 0; k < 4; k++) {
          R(g, x + 2 + k * 3, y - 14, 1.5, 4, '#6a8a4a')
          R(g, x + 2 + k * 3, y - 14.5, 1.5, 1, CREAM)
        }
        R(g, x + 0.5, y - 11, 14, 11, tone)
        R(g, x + 0.5, y - 11, 14, 1, 'rgba(255,255,255,.4)')
        R(g, x + 4, y - 8, 7, 2, LINE)
        R(g, x + 3, y - 4, 9, 2, CREAM)
        R(g, x + 14, y - 11, 0.5, 11, LINE)
      }
  })

/** The machine that takes bottles back. */
const deposit = drawn(26, 46, (g) => {
  R(g, 0, 0, 26, 46, '#2f7a5a')
  R(g, 0, 0, 26, 1, '#7fd0a8')
  text(g, 'PFAND', 3, 3, CREAM)
  R(g, 2, 11, 22, 31, STEEL[2])
  disc(g, 9, 20, 6, 6, STEEL[0])
  disc(g, 9, 20, 4.5, 4.5, '#23252c')
  R(g, 17, 14, 6, 5, '#23252c')
  R(g, 18, 15, 4, 1, '#8fe0a0')
  disc(g, 20, 23, 1.5, 1.5, '#5fae45')
  R(g, 5, 31, 9, 2, '#23252c')
  R(g, 7, 32, 5, 5, '#fff')
  R(g, 0, 43, 26, 3, DARK)
})

/** A till with its belt. */
const till = (number: string) =>
  drawn(58, 42, (g) => {
    R(g, 0, 16, 58, 9, STEEL[0])
    R(g, 2, 17, 36, 7, '#23252c')
    for (let x = 3; x < 38; x += 4) R(g, x, 17, 0.5, 7, '#3c4250')
    row(g, ['milk', 'bananas', 'crisps'], 5, 22, 24, 8)
    R(g, 30, 17, 1, 7, GOLD)
    R(g, 0, 25, 58, 17, RED[1])
    R(g, 0, 25, 58, 1, RED[2])
    R(g, 0, 32, 58, 2, GOLD)
    R(g, 0, 40, 58, 2, DARK)
    R(g, 42, 10, 11, 9, DARK)
    R(g, 43, 6, 9, 6, '#23252c')
    R(g, 44, 7, 7, 3, '#8fe0a0')
    R(g, 38, 6, 1.5, 11, STEEL[0])
    R(g, 34, 0, 9, 8, '#3c7a34')
    text(g, number, 37, 1.5, '#fff')
  })
/** A till at which one pays oneself. */
const selfTill = drawn(20, 40, (g) => {
  R(g, 9, 0, 2, 8, STEEL[0])
  disc(g, 10, 1.5, 2, 1.5, '#5fae45')
  R(g, 3, 6, 14, 12, '#23252c')
  R(g, 4, 7, 12, 9, '#a5d3df')
  R(g, 5, 8, 7, 1, CREAM)
  R(g, 5, 10, 9, 1, CREAM)
  R(g, 5, 13, 5, 2, '#5fae45')
  R(g, 0, 18, 20, 7, STEEL[2])
  R(g, 2, 19, 9, 4, '#3c4250')
  R(g, 13, 19, 4, 3, RED[1])
  R(g, 0, 25, 20, 15, STEEL[1])
  R(g, 0, 25, 20, 1, STEEL[0])
  R(g, 3, 28, 14, 5, RED[1])
  R(g, 0, 38, 20, 2, DARK)
})

const trolleys = drawn(52, 24, (g) => {
  for (let i = 4; i >= 0; i--) {
    const x = i * 8
    R(g, x, 3, 3, 1.5, RED[1])
    line(g, x + 2, 4, x + 4, 17, 1, STEEL[0])
    R(g, x + 3, 5, 16, 9, 'rgba(195,201,210,.9)')
    for (let u = 4; u < 19; u += 2) R(g, x + u, 5.5, 0.5, 8, '#7b8494')
    R(g, x + 3, 9, 16, 0.5, '#7b8494')
    R(g, x + 4, 17, 14, 1, STEEL[0])
    for (const u of [6, 16]) disc(g, x + u, 21, 2, 2, '#23252c')
  }
})

/** The table with what there is only now. */
const special = (goods: GoodName[]) =>
  drawn(50, 32, (g) => {
    R(g, 0, 12, 50, 20, RED[1])
    R(g, 0, 12, 50, 8, RED[2])
    R(g, 0, 20, 50, 1, RED[0])
    for (let x = 0; x < 50; x += 4) disc(g, x + 2, 21, 1.5, 1, CREAM)
    R(g, 3, 6, 44, 7, WOOD[1])
    R(g, 3, 6, 44, 1, WOOD[3])
    row(g, goods, 4, 7, 42, 7)
    row(g, [...goods].reverse(), 3, 18, 45, 7.5)
  })

const LOOKS = {
  skin: '#e8b08a',
  hair: '#5a3a28',
  hl: '#7a5238',
  shirt: RED[1],
  pants: '#35405a',
  shoe: '#2a2420',
} satisfies Look
const STAFF: Look[] = [
  {
    ...LOOKS,
    shirt: CREAM,
    apron: true,
    moustache: true,
    hair: '#8a8078',
    hl: '#b9b2aa',
  },
  {
    ...LOOKS,
    shirt: CREAM,
    apron: true,
    cut: 'bun',
    hair: '#c98a3a',
    hl: '#e8b45e',
  },
  {
    ...LOOKS,
    shirt: '#26302c',
    apron: true,
    hair: '#2a2024',
    hl: '#4a3a40',
    skin: '#e0b088',
  },
  {
    ...LOOKS,
    skin: '#a8704a',
    hair: '#2a2024',
    hl: '#4a3a40',
    cut: 'bun',
  },
]
/** Who does the shopping. */
const CUSTOMERS: [x: number, y: number, side: 0 | 1 | 2 | 3, look: Look][] = [
  [
    208,
    116,
    3,
    {
      ...LOOKS,
      shirt: '#3f6fa8',
      hair: '#b9b2aa',
      hl: '#dcd7d0',
      cut: 'bun',
    },
  ],
  [
    384,
    42,
    3,
    {
      ...LOOKS,
      shirt: '#5f8a4a',
      hair: '#c98a3a',
      hl: '#e8b45e',
      skin: '#f0c09a',
    },
  ],
  [
    150,
    204,
    2,
    { ...LOOKS, shirt: '#d8a53a', skin: '#8a5a3a', hair: '#2a2024' },
  ],
]

export class Market extends Shop {
  override readonly w = 420
  override readonly h = 252
  override readonly door = 85
  protected override readonly behind = [96, 320, 46] as const

  override readonly stands: Stand[] = [
    { x: 3, y: 14, w: 62, d: 11, shelf: 'bakery', draw: bakery(60) },
    { x: 68, y: 14, w: 24, d: 10, shelf: 'juice', draw: press },
    { x: 96, y: 46, w: 100, d: 14, shelf: 'deli', draw: deli },
    { x: 196, y: 46, w: 68, d: 14, shelf: 'hot', draw: hotCounter },
    { x: 264, y: 46, w: 56, d: 14, shelf: 'sushi', draw: sushiCounter },
    ...[108, 168, 220, 282].map((x, i) => ({
      x,
      y: 27,
      w: 20,
      d: 5,
      draw: keeper(STAFF[[0, 1, 1, 2][i]]),
    })),
    { x: 322, y: 14, w: 96, d: 11, shelf: 'cooling', draw: cooling(94) },
    {
      x: 4,
      y: 70,
      w: 70,
      d: 13,
      shelf: 'produce',
      draw: fruit(['apples', 'bananas', 'tomatoes', 'lettuce']),
    },
    {
      x: 4,
      y: 112,
      w: 70,
      d: 13,
      shelf: 'produce',
      draw: fruit(['carrots', 'potatoes', 'bananas', 'apples']),
    },
    { x: 14, y: 156, w: 54, d: 13, shelf: 'season', draw: this.offers() },
    {
      x: 104,
      y: 100,
      w: 92,
      d: 13,
      shelf: 'staples',
      draw: gondola(90, 'NUDELN MEHL', [
        ['pasta', 'flour', 'ravioli'],
        ['ravioli', 'pasta', 'flour'],
      ]),
    },
    {
      x: 104,
      y: 150,
      w: 92,
      d: 13,
      shelf: 'staples',
      draw: gondola(90, 'MÜSLI KAKAO', [
        ['muesli', 'cocoa'],
        ['cocoa', 'muesli', 'biscuits'],
      ]),
    },
    {
      x: 228,
      y: 100,
      w: 92,
      d: 13,
      shelf: 'snacks',
      draw: gondola(90, 'CHIPS SÜSSES', [
        ['crisps', 'gummies', 'chocolate'],
        ['biscuits', 'crisps', 'marshmallows'],
      ]),
    },
    { x: 228, y: 150, w: 92, d: 13, shelf: 'freezer', draw: freezer(90) },
    {
      x: 350,
      y: 76,
      w: 64,
      d: 13,
      shelf: 'beverages',
      draw: bottles(60, ['#2f62a8', '#3c7a34']),
    },
    {
      x: 350,
      y: 128,
      w: 64,
      d: 13,
      shelf: 'beverages',
      draw: bottles(60, ['#c8432f', '#d8a53a']),
    },
    { x: 390, y: 184, w: 28, d: 9, draw: deposit },
    { x: 176, y: 212, w: 60, d: 14, draw: till('1') },
    { x: 262, y: 212, w: 60, d: 14, draw: till('2') },
    { x: 196, y: 188, w: 20, d: 5, draw: keeper(STAFF[3]) },
    { x: 334, y: 216, w: 22, d: 11, draw: selfTill },
    { x: 361, y: 216, w: 22, d: 11, draw: selfTill },
    { x: 5, y: 246, w: 54, d: 10, draw: trolleys },
    { x: 122, y: 246, w: 15, d: 8, draw: baskets },
    { x: 142, y: 247, w: 16, d: 7, draw: plant },
    ...CUSTOMERS.map(([x, y, side, look]) => ({
      x,
      y,
      w: 20,
      d: 5,
      draw: () => person(look, side, 0),
    })),
  ]

  /** What lies on the table at this time of the year. */
  private offers() {
    return () => special(goodsOn('season', this.clock))()
  }

  override shell(): Canvas {
    return room(this, {
      wall: (x, y) =>
        y > 62 ? RED[1] : hash(x, y, 5) < 0.05 ? '#efe6d2' : '#f8f2e4',
      floor: (x, y) => {
        // Grey cobbles below the fruit, large tiles elsewhere
        if (x < 160 && y > 80 && y < 340) {
          const v = Math.floor(y / 9),
            u = x + (v % 2) * 5,
            k = hash(Math.floor(u / 10), v, 31)
          if (y % 9 === 0 || u % 10 === 0) return '#77736b'
          return k < 0.3 ? '#98938a' : k < 0.7 ? '#a39e94' : '#aea99f'
        }
        if (x % 32 === 0 || y % 32 === 0) return '#bcbfc2'
        return noise(x, y, 11, 3) > 0.78 ? '#dcdedd' : '#eae9e4'
      },
      mat: [RED[0], RED[1]],
      hang: (g) => {
        for (const [name, tone, x] of [
          ['FLEISCH KÄSE', RED[1], 146],
          ['HEISSE THEKE', '#c9642a', 229],
          ['SUSHI', '#2f4f46', 290],
        ] as const) {
          const c = sign(name, tone)
          put(g, c, Math.round(x - c.w / 2), -38)
        }
        // Pale tiles behind the counters with a blue border, and hams on hooks
        for (let x = 98; x < 318; x += 6) {
          for (const y of [-22, -16, -10])
            R(g, x, y, 5.5, 5.5, hash(x, y, 7) < 0.3 ? '#f4d6b4' : '#fae4c6')
          R(g, x, -26, 6, 3.5, '#eef3fa')
          disc(g, x + 3, -24.5, 1.5, 1, '#5f86c9')
          R(g, x, -26, 6, 0.5, '#5f86c9')
        }
        for (const x of [120, 150, 180]) {
          R(g, x, -22, 1, 3, STEEL[0])
          disc(g, x + 0.5, -15, 2.5, 4, '#c9605a')
          R(g, x - 0.5, -17, 1, 3, '#f0a8a0')
        }
        clock(g, 80, -38)
      },
    })
  }
}
