import type { Beer } from '../brew/beer'
import type { Game } from './game'
import { sinceEaster } from '../map/calendar'
import {
  addFood,
  addSupply,
  eat,
  FOODS,
  type Food,
  isFood,
  isSupply,
  SUPPLIES,
  type Supply,
} from './pantry'
import { addRockets, rocketsOf } from './rockets'
import type { Thing } from './things'

/** Where something stands in the shop, and what the shop calls that place. */
export const SHELVES = {
  bakery: 'Backtheke',
  dry: 'Vorräte',
  sweets: 'Süßes',
  crates: 'Obst und Gemüse',
  fridge: 'Kühlregal',
  camping: 'Campingregal',
  season: 'Saisonware',
  brewing: 'Braubedarf',
  /** Not in the shop, but in the hut at the lake while it is frozen. */
  lake: 'Kakaohütte',
  /** In the pub. */
  pub: 'Theke',
  /** At the door of the pizzeria, or brought by its scooter. */
  pizza: 'Pizzeria',
} as const
export type Shelf = keyof typeof SHELVES

/** What a player buys once and keeps. */
export const GEAR = {
  tent: 'Zelt',
  stove: 'Campingkocher',
  kettle: 'Braukessel',
} as const
export type GearName = keyof typeof GEAR
const isGear = (name: string): name is GearName => Object.hasOwn(GEAR, name)

/** A rocket is a device of its own, see `rockets.ts`. */
export type GoodName = Exclude<Food, 'fish'> | GearName | Supply | 'rocket'

/** The small pictures on the shelves, one letter per colour as in `things.ts`. */
export const PIXELS: Record<GoodName | Beer | 'coin', string[]> = {
  pretzel: [
    '.bBB..BBb.',
    'bB.bBBb.Bb',
    'B...BB...B',
    'B..BwwB..B',
    'bB.B..B.Bb',
    '.bBw..wBb.',
    '..bBBBBb..',
  ],
  fries: [
    '.y.Y.y.Y..',
    '.yYyyYyYy.',
    '.yYyyYyYy.',
    '.rYyyYyYr.',
    '.rrrrrrrR.',
    '.rrwwwrrR.',
    '..rrrrrR..',
    '..rrrrrR..',
  ],
  schnitzel: [
    '...BBBB...',
    '.wBBtBBBw.',
    'wBBBBBtBBw',
    'wBtBBBBbYw',
    'wWbBBBbYYw',
    '.wWWWWWWw.',
    '...wwww...',
  ],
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
  gingerbread: [
    '..nn..nn..',
    '.nbbnnbbn.',
    'nbwbbbbwbn',
    'nbbwwwwbbn',
    'nbbbrrbbbn',
    '.nbbrrbbn.',
    '..nbbbbn..',
    '...nbbn...',
    '....nn....',
  ],
  doughnuts: [
    '..wwwwww..',
    '.wwWwwWww.',
    'wwwwwwwwww',
    'BwwBwwwBwB',
    'BBBBBBBBBB',
    'tttttttttt',
    'BBBBrRBBBB',
    '.bBBBBBBb.',
    '..bbbbbb..',
  ],
  easterEggs: [
    '...l......',
    '..lll.....',
    '.lwlwl.r..',
    '.lllllrrr.',
    'yyyyyryryr',
    'lllllrrrrr',
    'lwlwlyryry',
    '.lllrrrrrr',
    '..ll.rrrr.',
  ],
  strawberries: [
    '..gGg.....',
    '.grrrg....',
    'rryrrr.gGg',
    'rrrryrgrrr',
    'ryrrrRrryr',
    '.rrryRrrrr',
    '.RrrR.ryrR',
    '..RR..RrR.',
    '.......R..',
  ],
  plums: [
    '....b.....',
    '...b..g...',
    '.PPb.gG...',
    'PLLPPLLP..',
    'LlLLLLlLL.',
    'LLLLLLLLL.',
    'LLLLPLLLL.',
    '.LLP.PLL..',
  ],
  presents: [
    '..yy.yy...',
    '.y..y..y..',
    '..yyyyy...',
    'rrrryyrrrr',
    'RRRRyyRRRR',
    'rrrryyrrrr',
    'yyyyyyyyyy',
    'rrrryyrrrr',
    'rrrryyrrrr',
    'RRRRYYRRRR',
  ],
  pumpkins: [
    '....GG....',
    '....gG....',
    '..oooooo..',
    '.oYooooYo.',
    'ooYooooYoo',
    'ooYooooYoo',
    'ooYooooYoo',
    '.oYooooYo.',
    '..YYooYY..',
  ],
  rocket: [
    '....rr....',
    '...rrrr...',
    '...llll...',
    '...lyyl...',
    '...llll...',
    '...lyyl...',
    '...llll...',
    '...LLLL...',
    '....bB....',
    '....bB....',
    '....bB....',
  ],
  lager: [
    '.wwwwww...',
    'wwwwwwww..',
    'wwwwwwwWss',
    'wywyywYS.s',
    'ywyyyyYS.s',
    'ywyyyyYS.s',
    'ywyyyyYSss',
    'yyyyyyYS..',
    'YYYYYYYS..',
  ],
  darkBeer: [
    '.wwwwww...',
    'wwwwwwww..',
    'wwwwwwwWss',
    'wbwbbwnS.s',
    'bwbbbbnS.s',
    'bwbbbbnS.s',
    'bwbbbbnSss',
    'bbbbbbnS..',
    'nnnnnnnS..',
  ],
  maltBeer: [
    '.wwwwww...',
    'wwwwwwww..',
    'wwwwwwwWss',
    'wnwnnwkS.s',
    'nwnnnnkS.s',
    'nwnnnnkS.s',
    'nwnnnnkSss',
    'nnnnnnkS..',
    'kkkkkkkS..',
  ],
  wheatBeer: [
    '.wwwwwww..',
    '.wwwwwww..',
    '.owooooY..',
    '.owooooY..',
    '.owooooY..',
    '..ooooY...',
    '..wooY....',
    '..wooY....',
    '..ooYY....',
  ],
  hotCocoa: [
    '...l..l...',
    '..l..l....',
    '...l..l...',
    '.wwwwwww..',
    'wbwwbbwbw.',
    'rwbbbbbwrr',
    'rrwwwwwRrr',
    'rrwrwrrR.r',
    'rrrwrrrRrr',
    'rrwrwrrR..',
    '.rrrrrR...',
  ],
  barley: [
    '....y.....',
    '.y..Y..y..',
    '..y.y.y...',
    '.y.yYy.y..',
    '..yyYyy...',
    '.y.yYy.y..',
    '..yyYyy...',
    '....Y.....',
    '....Y.....',
    '....Y.....',
  ],
  wheat: [
    '....t.....',
    '...tTt....',
    '..ttTtt...',
    '...tTt....',
    '..ttTtt...',
    '...tTt....',
    '..ttTtt...',
    '....T.....',
    '....T.....',
    '....T.....',
  ],
  darkMalt: [
    '..tttttt..',
    '.tTttttTt.',
    '.tnbnbnbt.',
    'TtbnbnbntT',
    'TttttttttT',
    'TtttnntttT',
    'TttnbbnttT',
    'TtttnntttT',
    '.TTTTTTTT.',
  ],
  hops: [
    '....GG....',
    '...gGg.G..',
    '..gGggGg..',
    '.ggggGggg.',
    '.GggGgggG.',
    '.gGgggGgg.',
    '..ggGggG..',
    '...Gggg...',
    '....gG....',
  ],
  water: [
    '...LLL....',
    '...sss....',
    '..lwlll...',
    '.lwlllll..',
    '.lwlllll..',
    '.lllllLl..',
    '.wwwwwww..',
    '.wllllww..',
    '.wwwwwww..',
    '.LLLLLLL..',
  ],
  kettle: [
    '...SSSS...',
    '..S....S..',
    '.kssssssk.',
    'kttttttttk',
    'kSsSSSSSkk',
    'kSsSSSSSkk',
    '.kSSSSSkk.',
    '.kkkkkkkk.',
    '..k....k..',
  ],
  margherita: [
    '...tttt...',
    '.ttyyyytt.',
    '.tywyywyt.',
    'tyyyygyyyt',
    'tygywyywyt',
    'tyyyyyyyyt',
    'tywyygywyt',
    '.tyywyyyt.',
    '.TTyyyyTT.',
    '...TTTT...',
  ],
  salamiPizza: [
    '...tttt...',
    '.ttyyyytt.',
    '.tyryyryt.',
    'tyyyyRyyyt',
    'tyRyryyryt',
    'tyyyyyyyyt',
    'tyryyRyryt',
    '.tyyryyyt.',
    '.TTyyyyTT.',
    '...TTTT...',
  ],
  mushroomPizza: [
    '...tttt...',
    '.ttyyyytt.',
    '.tylyylyt.',
    'tyyyybyyyt',
    'tybylyylyt',
    'tyyyyyyyyt',
    'tylyybylyt',
    '.tyylyyyt.',
    '.TTyyyyTT.',
    '...TTTT...',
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
  rocket: [2, 'season'],
  presents: [5, 'season'],
  gingerbread: [2, 'season'],
  doughnuts: [1, 'season'],
  easterEggs: [1, 'season'],
  strawberries: [2, 'season'],
  plums: [1, 'season'],
  pumpkins: [3, 'season'],
  barley: [1, 'brewing'],
  wheat: [1, 'brewing'],
  darkMalt: [2, 'brewing'],
  hops: [1, 'brewing'],
  water: [1, 'brewing'],
  kettle: [20, 'brewing'],
  hotCocoa: [2, 'lake'],
  // Dearer than what the shop pays for a beer, so that nobody earns by carrying them over.
  lager: [3, 'pub'],
  wheatBeer: [3, 'pub'],
  darkBeer: [3, 'pub'],
  maltBeer: [3, 'pub'],
  pretzel: [1, 'pub'],
  fries: [2, 'pub'],
  schnitzel: [4, 'pub'],
  margherita: [5, 'pizza'],
  salamiPizza: [6, 'pizza'],
  mushroomPizza: [6, 'pizza'],
}
/** Is this day, a month and a day of it, between two others? The turn of the year may be too. */
const between = (clock: Date, from: number, to: number) => {
  const day = (clock.getUTCMonth() + 1) * 100 + clock.getUTCDate()
  return from <= to ? day >= from && day <= to : day >= from || day <= to
}
/** Shrovetide ends on Ash Wednesday, so many days before Easter. */
const LENT = -46
/** When the shop sells what it does not always have. Every day there is something. */
const SEASONS: Partial<Record<GoodName, (clock: Date) => boolean>> = {
  rocket: (clock) => between(clock, 1227, 101),
  presents: (clock) => between(clock, 1201, 1226),
  gingerbread: (clock) => between(clock, 1101, 106),
  doughnuts: (clock) =>
    between(clock, 1227, 1231) ||
    (between(clock, 101, 331) && sinceEaster(clock) < LENT),
  easterEggs: (clock) => sinceEaster(clock) >= LENT && sinceEaster(clock) <= 1,
  strawberries: (clock) => sinceEaster(clock) > 1 && between(clock, 301, 731),
  plums: (clock) => between(clock, 801, 1015),
  pumpkins: (clock) => between(clock, 1001, 1031),
}
export const onSale = (name: GoodName, clock: Date) =>
  SEASONS[name]?.(clock) ?? true

export const goodsOn = (shelf: Shelf, clock: Date) =>
  (Object.keys(GOODS) as GoodName[]).filter(
    (name) => GOODS[name][1] === shelf && onSale(name, clock),
  )

/** What the village pays, in Taler. */
export const PAY = {
  errand: 10,
  find: 2,
  bottle: 1,
  /** For each blocked gully, with a job or without. */
  gully: 5,
  /** For each blocked gully that the player has reported. */
  report: 2,
  /** What the shop pays for a beer. */
  beer: 2,
  /**
   * For each other job done with a vehicle, with the bucket of grit or a wheelbarrow,
   * and for each tenth of a load of the harvest.
   */
  jobs: {
    fire: 10,
    police: 10,
    parcel: 10,
    craft: 10,
    grit: 3,
    barrow: 3,
    field: 10,
    harvest: 1,
  } as Partial<Record<string, number>>,
}

/** What the player keeps of shopping. */
export interface ShopSaved {
  spent: number
  gear: GearName[]
  /** How many deposit bottles were ever picked up. */
  bottles: number
  /** How many beers the player ever sold. */
  sold?: number
  /** The day of the last bottle, counted from 1970, and which ones of that day are gone. */
  day?: number
  taken?: number[]
}

export const newShop = (): ShopSaved => ({ spent: 0, gear: [], bottles: 0 })

const isCount = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0

/** Reads what a saved game holds; what is not understood starts anew. */
export function readShop(value: Partial<ShopSaved>): ShopSaved {
  const { spent, gear, bottles, sold, day, taken } = value
  return {
    spent: isCount(spent) ? spent : 0,
    gear: Array.isArray(gear)
      ? [...new Set(gear.filter((name) => isGear(String(name))))]
      : [],
    bottles: isCount(bottles) ? bottles : 0,
    ...(isCount(sold) && { sold }),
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
  gullies,
  reports,
  gifts = 0,
}: Game): number {
  const done = errands.done.reduce((a, b) => a + b, 0),
    earned = Object.entries(jobs).reduce(
      (sum, [trade, count = 0]) => sum + count * (PAY.jobs[trade] ?? 0),
      0,
    )
  return Math.max(
    0,
    gifts +
      done * PAY.errand +
      earned +
      finds.length * PAY.find +
      shop.bottles * PAY.bottle +
      (shop.sold ?? 0) * PAY.beer +
      (gullies?.freed ?? 0) * PAY.gully +
      (reports?.freed ?? 0) * PAY.report -
      shop.spent,
  )
}

export function nameOf(name: GoodName): string {
  if (name === 'rocket') return 'Rakete'
  if (isSupply(name)) return SUPPLIES[name]
  return isGear(name) ? GEAR[name] : FOODS[name]
}

/** How many of it the player has, or undefined if it is bought only once. */
export function countOf(game: Game, name: GoodName): number | undefined {
  if (name === 'rocket') return rocketsOf(game)
  if (isSupply(name)) return game.supplies?.[name] ?? 0
  return isFood(name) ? (game.pantry?.[name] ?? 0) : undefined
}

export const owns = ({ shop }: Game, name: GoodName) =>
  isGear(name) && !!shop?.gear.includes(name)

/** Buys one piece; the panel shows only what is on sale. Returns whether that was possible. */
export function buy(game: Game, name: GoodName): boolean {
  const [price] = GOODS[name]
  if (owns(game, name) || balance(game) < price) return false
  const shop = (game.shop ??= newShop())
  shop.spent += price
  if (isGear(name)) shop.gear.push(name)
  else if (isFood(name)) addFood(game, name)
  else if (isSupply(name)) addSupply(game, name)
  else addRockets(game, 1)
  return true
}

/** Sells one beer to the shop. Returns whether there was one. */
export function sell(game: Game, beer: Beer): boolean {
  if (eat(game, beer) === null) return false
  const shop = (game.shop ??= newShop())
  shop.sold = (shop.sold ?? 0) + 1
  return true
}

/**
 * Hears how many Taler the player was ever given. Returns how many of them are new; the
 * same number may come again, also from before.
 */
export function receive(game: Game, gifts: number): number {
  const fresh = Math.max(0, gifts - (game.gifts ?? 0))
  if (fresh) game.gifts = gifts
  return fresh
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
