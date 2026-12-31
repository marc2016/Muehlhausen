import type { Game } from './game'
import { addFood, FOODS, type Food, isFood } from './pantry'
import type { Thing } from './things'

/** Where something stands in the shop, and what the shop calls that place. */
export const SHELVES = {
  bakery: 'Backtheke',
  dry: 'Vorräte',
  sweets: 'Süßes',
  crates: 'Obst und Gemüse',
  fridge: 'Kühlregal',
  camping: 'Campingregal',
} as const
export type Shelf = keyof typeof SHELVES

/** What a player buys once and keeps. */
export const GEAR = { tent: 'Zelt', stove: 'Campingkocher' } as const
export type GearName = keyof typeof GEAR
const isGear = (name: string): name is GearName => Object.hasOwn(GEAR, name)

export type GoodName = Exclude<Food, 'fish'> | GearName

/** The small pictures on the shelves, one letter per colour as in `things.ts`. */
export const PIXELS: Record<GoodName | 'coin', string[]> = {
  bread: [
    '..tBBBBt..',
    '.tBBtBBtB.',
    'tBBtBBtBBB',
    'BBtBBtBBtB',
    'bBBBBBBBBb',
    'bbbbbbbbbb',
    '.bbbbbbbb.',
  ],
  buns: [
    '...tttt...',
    '.ttwttttT.',
    'ttwtttbttT',
    'ttttbbttTT',
    'tttbttttTT',
    'TttttttTTT',
    '.TTTTTTTT.',
  ],
  flour: [
    '.WwwwwwW.',
    '..WWWWWW.',
    '.wwwwwwwW',
    '.wllllllW',
    '.wlwwwwlW',
    '.wllllllW',
    '.wwwYYwwW',
    '.wwYyyYwW',
    '.wwwYYwwW',
    '.WWWWWWWW',
  ],
  pasta: [
    '.llllllL.',
    '.lwwwwlL.',
    '.lllllLL.',
    '.yYyYyYL.',
    '.yYyYyYL.',
    '.yYyYyYL.',
    '.yYyYyYL.',
    '.yYyYyYL.',
    '.lllllLL.',
    '.LLLLLLL.',
  ],
  ravioli: [
    '.ssssssS.',
    '.SSSSSSS.',
    '.rrrrrrR.',
    '.rwwwwrR.',
    '.rrrrrrR.',
    '.ryyoyrR.',
    '.royyyrR.',
    '.rrrrrrR.',
    '.ssssssS.',
    '.SSSSSSS.',
  ],
  cocoa: [
    '..yyyyyY.',
    '..YYYYYY.',
    '.bbbbbbn.',
    '.byyyybn.',
    '.bywwybn.',
    '.bywwybn.',
    '.byyyybn.',
    '.bbbbbbn.',
    '.nnnnnnn.',
  ],
  biscuits: [
    't.t.t.t.t.',
    'tTTTTTTTTt',
    '.TtttttttT',
    'tTtTtTtTtt',
    '.TtttttttT',
    'tTtTtTtTtt',
    '.TtttttttT',
    'tTTTTTTTTt',
    '.t.t.t.t.t',
  ],
  chocolate: [
    'nnnnnnnn..',
    'nbbnbbnb..',
    'nbbnbbnbs.',
    'nnnnnnnsss',
    'rrrrrrrrrs',
    'rwwwwwwrrR',
    'rwwwwwwrrR',
    'rrrrrrrrrR',
    'RRRRRRRRRR',
  ],
  marshmallows: [
    '.l.l.l.l..',
    '.llllllll.',
    '.lwwpwwwl.',
    '.lpwwwppl.',
    '.lwwllwwl.',
    '.lwllllpl.',
    '.lppllwwl.',
    '.lwwwpwwl.',
    '.llllllll.',
    '.l.l.l.l..',
  ],
  apples: [
    '.....b.gg.',
    '....b.ggG.',
    '..rrrbrr..',
    '.rwrrrrrr.',
    'rwrrrrrrrR',
    'rrrrrrrrrR',
    'rrrrrrrrRR',
    '.rrrrrrRR.',
    '..RRR.RR..',
  ],
  tomatoes: [
    '...G.gG...',
    '....GG....',
    '..rGGGGr..',
    '.rrrGGrrr.',
    'rwrrrrrrrR',
    'rwrrrrrrrR',
    'rrrrrrrrRR',
    '.rrrrrrRR.',
    '..RRRRRR..',
  ],
  potatoes: [
    '....TTTT..',
    '...TttTTT.',
    '..TttTTbT.',
    '.TttTTTTTB',
    'TttTbTTTTB',
    'TtTTTTTTB.',
    'TTTTTbTBB.',
    '.TTTTTBB..',
    '..BBBBB...',
  ],
  milk: [
    '...www...',
    '..wwwsW..',
    '.wwwwwsW.',
    '.wwwwwwW.',
    '.lllllLL.',
    '.lwwwwlL.',
    '.lwkkwlL.',
    '.lwwwwlL.',
    '.lllllLL.',
    '.wwwwwwW.',
  ],
  eggs: [
    '..tt..tt..',
    '.twtttwtt.',
    '.ttttttttT',
    'stttssttts',
    'sSSSSSSSSs',
    'sSsSSsSSsS',
    'sSSSSSSSSS',
    '.SSSSSSSS.',
  ],
  sausages: [
    '......oBB.',
    '....ooBBBb',
    '..ooBBBbb.',
    'ooBBBbb.B.',
    'BBBbb.oBBB',
    'bbb.ooBBBb',
    '..ooBBBbb.',
    'ooBBBbb...',
    'BBBbb.....',
    '.bb.......',
  ],
  cheese: [
    '......yy..',
    '....yyyyy.',
    '..yyyyyyyy',
    'yyyyyyyyyy',
    'YYYYYYYYYY',
    'yyyYYyyyyY',
    'yyyYYyyYyY',
    'yyyyyyyyyY',
    'YYYYYYYYYY',
  ],
  lemonade: [
    '...rrr...',
    '...sss...',
    '...ooo...',
    '..owooo..',
    '..owooY..',
    '.owooooY.',
    '.wwwwwwW.',
    '.wogoowW.',
    '.wwwwwwW.',
    '.oooooYY.',
  ],
  tent: [
    '.....y.....',
    '....ygy....',
    '....ggG....',
    '...gggGG...',
    '..ggGkGGG..',
    '..ggkkkGG..',
    '.ggGkkkGGG.',
    '.ggkkkkkGG.',
    'gggkkkkkGGG',
    'GGGGGGGGGGG',
  ],
  stove: [
    '.ssssssss.',
    'sssssssssS',
    '.SSSSSSSS.',
    '..l.ll.l..',
    '.kkkkkkkk.',
    '....SS....',
    '...llll...',
    '..lllllL..',
    '..lwwllL..',
    '..LLLLLL..',
  ],
  coin: [
    '..yyyyy..',
    '.yYYYYYy.',
    'yYyyyyyYy',
    'yYywYyyYy',
    'yYyYYYyYy',
    'yYyyYyyYy',
    'yYyyyyyYy',
    '.yYYYYYy.',
    '..YYYYY..',
  ],
}

/** The price in Taler and the shelf of everything that is for sale. */
export const GOODS: Record<GoodName, readonly [price: number, shelf: Shelf]> = {
  bread: [3, 'bakery'],
  buns: [1, 'bakery'],
  flour: [2, 'dry'],
  pasta: [2, 'dry'],
  ravioli: [3, 'dry'],
  cocoa: [3, 'dry'],
  biscuits: [2, 'sweets'],
  chocolate: [2, 'sweets'],
  marshmallows: [3, 'sweets'],
  apples: [1, 'crates'],
  tomatoes: [1, 'crates'],
  potatoes: [1, 'crates'],
  milk: [1, 'fridge'],
  eggs: [2, 'fridge'],
  sausages: [3, 'fridge'],
  cheese: [3, 'fridge'],
  lemonade: [1, 'fridge'],
  tent: [40, 'camping'],
  stove: [25, 'camping'],
}
export const goodsOn = (shelf: Shelf) =>
  (Object.keys(GOODS) as GoodName[]).filter((name) => GOODS[name][1] === shelf)

/** What the village pays, in Taler. */
export const PAY = {
  errand: 10,
  find: 2,
  bottle: 1,
  /** For each job done with a vehicle. */
  jobs: { fire: 10, police: 10 } as Partial<Record<string, number>>,
}

/** What the player keeps of shopping. */
export interface ShopSaved {
  spent: number
  gear: GearName[]
  /** How many deposit bottles were ever picked up. */
  bottles: number
  /** The day of the last bottle, counted from 1970, and which ones of that day are gone. */
  day?: number
  taken?: number[]
}

export const newShop = (): ShopSaved => ({ spent: 0, gear: [], bottles: 0 })

const isCount = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0

/** Reads what a saved game holds; what is not understood starts anew. */
export function readShop(value: Partial<ShopSaved>): ShopSaved {
  const { spent, gear, bottles, day, taken } = value
  return {
    spent: isCount(spent) ? spent : 0,
    gear: Array.isArray(gear)
      ? [...new Set(gear.filter((name) => isGear(String(name))))]
      : [],
    bottles: isCount(bottles) ? bottles : 0,
    ...(isCount(day) &&
      Array.isArray(taken) && { day, taken: taken.filter(isCount) }),
  }
}

/**
 * How many Taler the player has. They follow from what was done, so whoever
 * played before there was a shop has earned them too.
 */
export function balance({
  finds,
  errands,
  jobs = {},
  shop = newShop(),
}: Game): number {
  const done = errands.done.reduce((a, b) => a + b, 0),
    earned = Object.entries(jobs).reduce(
      (sum, [trade, count = 0]) => sum + count * (PAY.jobs[trade] ?? 0),
      0,
    )
  return Math.max(
    0,
    done * PAY.errand +
      earned +
      finds.length * PAY.find +
      shop.bottles * PAY.bottle -
      shop.spent,
  )
}

export const nameOf = (name: GoodName) =>
  isGear(name) ? GEAR[name] : FOODS[name]

export const owns = ({ shop }: Game, name: GoodName) =>
  isGear(name) && !!shop?.gear.includes(name)

/** Buys one piece. Returns whether that was possible. */
export function buy(game: Game, name: GoodName): boolean {
  const [price] = GOODS[name]
  if (owns(game, name) || balance(game) < price) return false
  const shop = (game.shop ??= newShop())
  shop.spent += price
  if (isGear(name)) shop.gear.push(name)
  else if (isFood(name)) addFood(game, name)
  return true
}

/** The bottles of this day that are already gone. */
export const bottlesTaken = ({ shop }: Game, day: number): readonly number[] =>
  (shop?.day === day && shop.taken) || []

export function takeBottle(game: Game, day: number, n: number) {
  const taken = bottlesTaken(game, day)
  if (taken.includes(n)) return
  Object.assign((game.shop ??= newShop()), {
    bottles: (game.shop?.bottles ?? 0) + 1,
    day,
    taken: [...taken, n],
  })
}

/** A deposit bottle as it lies in the grass. */
export const BOTTLE: Thing = {
  name: 'Pfandflasche',
  pixels: PIXELS.lemonade.map((row) =>
    row.replace(/[oYgr]/g, (c) => (c === 'Y' ? 'G' : 'g')),
  ),
}
export const COIN: Thing = { name: 'Taler', pixels: PIXELS.coin }
