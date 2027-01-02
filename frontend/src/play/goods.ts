import { type Beer, BEER_NAMES, isBeer } from '../brew/beer'
import { type BookName, BOOKS } from '../books/books'
import {
  addBunch,
  type Bunch,
  BUNCHES,
  inSeason,
  isBunch,
} from '../flowers/flowers'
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
  /** The counter of the farm shop, where players sell what they have grown. */
  stall: 'Verkaufen',
  /** The other shelves of the farm shop. */
  harvest: 'Frisch vom Feld',
  dairy: 'Milch und Käse',
  larder: 'Brot und Saft',
  /** In the pub. */
  pub: 'Theke',
  /** In the Greek restaurant of Uelzen. */
  taverna: 'Speisekarte',
  /** At the door of the pizzeria, or brought by its scooter. */
  pizza: 'Pizzeria',
  /** The stalls of the feasts. */
  grill: 'Grillstand',
  drinks: 'Getränkestand',
  treats: 'Süßes und Gebäck',
  /** On the sports ground. */
  kiosk: 'Kiosk am Sportplatz',
  tickets: 'Kartenverkauf',
  /** In the tunnel below the station of Unna. */
  tunnel: 'Kiosk im Bahnhof',
  /** In the shops at the market place of Unna. */
  ice: 'Eistheke',
  cafe: 'Kaffee und Kuchen',
  books: 'Bücher',
  flowers: 'Blumen',
  bistro: 'Speisekarte',
  /** In the supermarket at the Ostring. */
  produce: 'Obst und Gemüse',
  cooling: 'Kühlregal',
  deli: 'Fleisch, Wurst und Käse',
  staples: 'Vorräte und Frühstück',
  snacks: 'Süßes und Knabberzeug',
  freezer: 'Tiefkühltruhe',
  beverages: 'Getränkemarkt',
  hot: 'Heiße Theke',
  sushi: 'Sushi-Theke',
  juice: 'Saftpresse',
} as const
export type Shelf = keyof typeof SHELVES

/** What a player buys once and keeps. */
export const GEAR = {
  tent: 'Zelt',
  stove: 'Campingkocher',
  kettle: 'Braukessel',
  donkeyBook: BOOKS.donkeyBook.title,
  trainBook: BOOKS.trainBook.title,
  starBook: BOOKS.starBook.title,
} as const satisfies Record<BookName, string> & Record<string, string>
export type GearName = keyof typeof GEAR
const isGear = (name: string): name is GearName => Object.hasOwn(GEAR, name)

/** A rocket is a device of its own, see `rockets.ts`. */
export type GoodName =
  Exclude<Food, 'fish'> | GearName | Supply | Bunch | 'rocket' | 'ticket'

/** A bunch of flowers in paper: `f` and `F` are the colours of its flowers. */
const bunch = (light: string, dark: string) =>
  [
    '..fF.fF...',
    '.fyFfyFfF.',
    'fFfFfFfyFF',
    'fyFfyFfFfF',
    '.gfFfFfFg.',
    '.WwgwgwgW.',
    '..WwwwwW..',
    '...rrrr...',
    '...wwWW...',
    '...gGgG...',
  ].map((row) => row.replace(/[fF]/g, (c) => (c === 'f' ? light : dark)))
/** A book that stands with its face to the front. */
const book = (light: string, dark: string) =>
  [
    '.ccccccc..',
    'Cccccccc..',
    'Cccyyycc..',
    'Cccyyycc..',
    'Cccccccc..',
    'Ccyyyyyc..',
    'Cccccccc..',
    'Cccccccc..',
    'CWWWWWWW..',
    '.CCCCCCC..',
  ].map((row) => row.replace(/[cC]/g, (c) => (c === 'c' ? light : dark)))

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
  carrots: [
    '......g.g.',
    '.....gGgG.',
    '....oogGg.',
    '...oooog..',
    '..ooYooo..',
    '.oooooY...',
    '.oYooo....',
    'ooooo.....',
    'oo........',
  ],
  lettuce: [
    '...gggg...',
    '..gGggGg..',
    '.ggwggwgg.',
    'gGggwwggGg',
    'ggwgwwgwgg',
    'gGgwwwwgGg',
    '.gGgwwgGg.',
    '..GGggGG..',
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
  appleJuice: [
    '...rrr...',
    '...sss...',
    '...yyy...',
    '..ywyyY..',
    '..ywyyY..',
    '.ywyyyyY.',
    '.wwwwwwW.',
    '.wgrrwwW.',
    '.wwrrwwW.',
    '.yyyyyYY.',
  ],
  iceCream: [
    '...www...',
    '..wwwwW..',
    '.rrwwwWb.',
    '.rrrwwbb.',
    '.rrrbbbn.',
    '.TtTtTtT.',
    '..tTtTt..',
    '..TtTtT..',
    '...tTt...',
    '....T....',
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
  feed: [
    '..tt..tt..',
    '...tTTt...',
    '..rrrrrr..',
    '.tttttttT.',
    'tttttttttT',
    'ttGtttGttT',
    'ttGGtGGttT',
    'tttGGGtttT',
    'ttttGttttT',
    '.TTTTTTTT.',
  ],
  bratwurst: [
    '..........',
    '.rr....rr.',
    'rrBBBBBBrr',
    'rBrrBrrBrr',
    'ttttttttTT',
    'tttyyytttT',
    'tttttttttT',
    '.TTTTTTTT.',
  ],
  punch: [
    '...l..l...',
    '..l..l....',
    '...l..l...',
    '.wwwwwww..',
    'RRPPPPPRR.',
    'rRRRRRRrrr',
    'rrwrrwrR.r',
    'rrrrrrrR.r',
    'rrwrrwrRrr',
    'rrrrrrrR..',
    '.rrrrrR...',
  ],
  gyros: [
    '...gw.....',
    '..ggwrg...',
    '.gbBbwrg..',
    'tgBbBbgrt.',
    'ttbBbBbtt.',
    '.tttttttT.',
    '.wttttttT.',
    '..wwtttT..',
    '..wwwwT...',
    '...www....',
  ],
  souvlaki: [
    '.........B',
    '.......rB.',
    '......bbr.',
    '.....gBb..',
    '....ybg...',
    '...bby....',
    '..rBb.....',
    '.bbr......',
    '.Bb.......',
    'B.........',
  ],
  greekSalad: [
    '..........',
    '...wwww...',
    '.grwwwgrg.',
    'gGgrgkgGrg',
    'rgkgGrgrgG',
    'LLLLLLLLLL',
    'lLlLlLlLlL',
    '.LLLLLLLL.',
    '..LLLLLL..',
    '...llll...',
  ],
  tzatziki: [
    '..........',
    '..wwwww...',
    '.wwgwwww..',
    'wwwwwgwwtt',
    'lwgwwwwltT',
    'llwwwwlltT',
    '.llllllttT',
    '..llllttT.',
    '......TT..',
  ],
  baklava: [
    '....gg....',
    '...tYYt...',
    '..tYyyYt..',
    '.tYyyyyYt.',
    'bbbbbbbbbb',
    'tttttttttt',
    'bbbbbbbbbb',
    'TTTTTTTTTT',
  ],
  frappe: [
    '.....r....',
    '....r.....',
    '.wwwrww...',
    '.wWwrWw...',
    '.BBBBBB...',
    '.BbBBbB...',
    '.bbbbbb...',
    '.bBbbBb...',
    '..bbbb....',
    '..ssss....',
  ],
  tulips: bunch('r', 'R'),
  daffodils: bunch('y', 'Y'),
  marguerites: bunch('w', 'W'),
  lavenders: bunch('P', 'L'),
  sunflowers: bunch('y', 'o'),
  dahlias: bunch('p', 'r'),
  asters: bunch('p', 'P'),
  christmasRoses: bunch('w', 'p'),
  donkeyBook: book('r', 'R'),
  trainBook: book('l', 'L'),
  starBook: book('P', 'L'),
  cone: [
    '...ppp....',
    '..pwpppw..',
    '..ppppwww.',
    '.nnnpwwwww',
    '.nbnnnwwwW',
    '..TtTtTtT.',
    '...TtTtT..',
    '...tTtT...',
    '....Tt....',
    '....T.....',
  ],
  sundae: [
    '....r.....',
    '...www.B..',
    '..wwwwwB..',
    '.ppwwwnnB.',
    '.pppwnnnn.',
    '.lppynnnl.',
    '..lyyyyl..',
    '...lyyl...',
    '....ss....',
    '..ssssss..',
  ],
  spaghettiIce: [
    '...w.w....',
    '..rrrrw...',
    '.yrRrrry..',
    '.ytyrytyy.',
    'yytytytyty',
    'ytyytyytyy',
    'llllllllll',
    '.lllllllL.',
    '...ssss...',
    '..ssssss..',
  ],
  coffee: [
    '...l..l...',
    '..l..l....',
    '..........',
    '.wwwwwww..',
    'wnnbbnnwww',
    'wwwwwwww.w',
    'wwwwwwwWww',
    '.wwwwwwW..',
    'ssssssssss',
    '.SSSSSSSS.',
  ],
  cherryCake: [
    '.....rr...',
    '...wwrrw..',
    '..wwwwwww.',
    '.wwwwwwwww',
    'nnnnnnnnnn',
    'wrwrrwrwrw',
    'nnnnnnnnnn',
    'wwrwrwrrwW',
    'nnnnnnnnnn',
    'ssssssssss',
  ],
  waffle: [
    '....ww....',
    '...wwwW...',
    '.tTwwwWTt.',
    'tBtBwWtBtT',
    'tttttttttT',
    'tBtBtBtBtT',
    'tttttttttT',
    '.BtBtBtBT.',
    'ssssssssss',
    '.SSSSSSSS.',
  ],
  breakfast: [
    '...ww.....',
    '..wyyw....',
    '..wyyw.rr.',
    '...ww.rrrr',
    '.ttt...rr.',
    'tTTTt.yy..',
    '.ttt..yyy.',
    'wwwwwwwwww',
    '.ssssssss.',
  ],
  burger: [
    '..tttttt..',
    '.twttwttT.',
    'ttttwttttT',
    'gGggGggGgg',
    'rrrrrrrrrr',
    'yyBByyBByy',
    'BBBBBBBBBB',
    'tttttttttT',
    '.tTTTTTTT.',
  ],
  bowlPasta: [
    '....gg....',
    '...rRrr...',
    '..rrrRrr..',
    '.ytyrrytyy',
    'yytytyytyt',
    'wwwwwwwwww',
    'wwwwwwwwwW',
    '.wwwwwwwW.',
    '..wwwwWW..',
    '...ssss...',
  ],
  ticket: [
    '..........',
    'wwwwwwwlww',
    'wggggwwlww',
    '.wwwwwwlw.',
    '.wgggwwlw.',
    'wwwwwwwlww',
    'wYYYYYwlww',
    'WWWWWWWLWW',
  ],
  bananas: [
    '.....bb...',
    '....byyb..',
    '...yyyyY..',
    '..yyyyYyY.',
    '.yyyyYyyY.',
    '.yyyYyyyY.',
    'yyyYYyyY..',
    'yyY.yyyY..',
    'yY..yyY...',
    '.b..bb....',
  ],
  yoghurt: [
    'SssssssssS',
    '.wwwwwwwW.',
    '.wpppppwW.',
    '.wprrppwW.',
    '.wpprrpwW.',
    '.wpppppwW.',
    '..wwwwwW..',
    '..wwwwwW..',
    '..WWWWWW..',
  ],
  muesli: [
    'ooooooooY.',
    'owwwwwwoY.',
    'ooooooooY.',
    'ooogggooY.',
    'oowwwwwoY.',
    'owtbtbtwY.',
    'owbttbtwY.',
    'oowwwwwoY.',
    'ooooooooY.',
    'YYYYYYYYY.',
  ],
  crisps: [
    'SsSsSsSsS.',
    'rrrrrrrrR.',
    'rwwwwwwrR.',
    'rrwwwwrrR.',
    'rryyyyrrR.',
    'ryyYyyyrR.',
    'ryyyyYyrR.',
    'rryyyyrrR.',
    'rrrrrrrrR.',
    'SsSsSsSsS.',
  ],
  gummies: [
    'PpPpPpPpP.',
    'pppppppppP',
    'pwwwwwwwpP',
    'pprrpggppP',
    'pprrpggppP',
    'ppppppppPP',
    'ppyypllppP',
    'ppyypllppP',
    'pppppppppP',
    'PPPPPPPPPP',
  ],
  orangeJuice: [
    '...r......',
    '..r.......',
    '.wrwwww...',
    '.loooolw..',
    '.loooolwo.',
    '.loooolooo',
    '.loooolwo.',
    '.loooolw..',
    '.lllllL...',
    '..LLLLL...',
  ],
  sushi: [
    '..........',
    '.rr...oo..',
    'rrrrroooo.',
    'rwrrrowoo.',
    'wwwwwwwwww',
    '.wwwkkwww.',
    '.kkk..kkk.',
    'kwwwkkwwwk',
    'kwrwkkwowk',
    '.kkk..kkk.',
  ],
  icePop: [
    '..rrrr....',
    '.rprrrr...',
    '.rprrrr...',
    '.rprrrr...',
    '.yyyyyy...',
    '.yyyyyy...',
    '.gggggg...',
    '.gggggg...',
    '...tT.....',
    '...tT.....',
  ],
  frozenPizza: [
    'gggggggggG',
    'gwwwwwwwwG',
    'gwyyyyyywG',
    'gyyryyryyG',
    'gyryyryyyG',
    'gyyyryyryG',
    'gwyryyyywG',
    'gwwyyyywwG',
    'gggggggggG',
    'GGGGGGGGGG',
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
  carrots: [1, 'crates'],
  lettuce: [1, 'crates'],
  potatoes: [1, 'crates'],
  milk: [1, 'fridge'],
  eggs: [2, 'fridge'],
  sausages: [3, 'fridge'],
  cheese: [3, 'fridge'],
  lemonade: [1, 'fridge'],
  tent: [40, 'camping'],
  stove: [25, 'camping'],
  feed: [1, 'camping'],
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
  bratwurst: [3, 'grill'],
  punch: [2, 'drinks'],
  gyros: [4, 'taverna'],
  souvlaki: [4, 'taverna'],
  greekSalad: [3, 'taverna'],
  tzatziki: [2, 'taverna'],
  baklava: [2, 'taverna'],
  frappe: [2, 'taverna'],
  appleJuice: [1, 'larder'],
  iceCream: [2, 'dairy'],
  ticket: [3, 'tickets'],
  cone: [1, 'ice'],
  sundae: [3, 'ice'],
  spaghettiIce: [3, 'ice'],
  coffee: [2, 'cafe'],
  cherryCake: [2, 'cafe'],
  waffle: [2, 'cafe'],
  breakfast: [4, 'bistro'],
  burger: [4, 'bistro'],
  bowlPasta: [4, 'bistro'],
  bananas: [1, 'produce'],
  yoghurt: [1, 'cooling'],
  muesli: [3, 'staples'],
  crisps: [2, 'snacks'],
  gummies: [1, 'snacks'],
  frozenPizza: [3, 'freezer'],
  icePop: [1, 'freezer'],
  sushi: [4, 'sushi'],
  orangeJuice: [2, 'juice'],
  donkeyBook: [5, 'books'],
  trainBook: [5, 'books'],
  starBook: [6, 'books'],
  tulips: [3, 'flowers'],
  daffodils: [3, 'flowers'],
  marguerites: [3, 'flowers'],
  lavenders: [3, 'flowers'],
  sunflowers: [4, 'flowers'],
  dahlias: [4, 'flowers'],
  asters: [3, 'flowers'],
  christmasRoses: [4, 'flowers'],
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
  isBunch(name) ? inSeason(name, clock) : (SEASONS[name]?.(clock) ?? true)

const cold = (clock: Date) => between(clock, 1101, 331)
/** The stalls of the feasts also sell what there is elsewhere in the village. */
export const STALLS: Partial<Record<Shelf, (clock: Date) => GoodName[]>> = {
  grill: () => ['bratwurst', 'fries', 'pretzel'],
  drinks: (clock) =>
    cold(clock)
      ? ['punch', 'hotCocoa', 'lager', 'maltBeer']
      : ['lemonade', 'lager', 'wheatBeer', 'maltBeer'],
  treats: (clock) =>
    cold(clock)
      ? ['gingerbread', 'pretzel', 'chocolate', 'biscuits']
      : ['pretzel', 'strawberries', 'chocolate', 'biscuits'],
  kiosk: (clock) => [
    'bratwurst',
    'fries',
    'pretzel',
    'chocolate',
    'lemonade',
    cold(clock) ? 'hotCocoa' : 'wheatBeer',
  ],
  hot: () => ['schnitzel', 'bratwurst', 'fries'],
  tunnel: () => [
    'coffee',
    'hotCocoa',
    'pretzel',
    'cherryCake',
    'chocolate',
    'lemonade',
  ],
  // The large restaurant in Unna serves breakfast until noon, like the real ones of its kind.
  bistro: (clock) => [
    ...(clock.getUTCHours() >= 5 && clock.getUTCHours() < 12
      ? (['breakfast'] as const)
      : []),
    'burger',
    'bowlPasta',
    'schnitzel',
    'fries',
    'greekSalad',
    'waffle',
    'coffee',
    'lemonade',
    'lager',
  ],
}

/** The farm shop sells some of what the village shop has, at the same prices. */
const FARM: Partial<Record<Shelf, (clock: Date) => GoodName[]>> = {
  harvest: (clock) => [
    'apples',
    'potatoes',
    'carrots',
    'lettuce',
    'tomatoes',
    ...(['strawberries', 'plums', 'pumpkins'] as const).filter((name) =>
      onSale(name, clock),
    ),
  ],
  dairy: () => ['milk', 'eggs', 'cheese', 'sausages', 'iceCream'],
  larder: () => ['bread', 'buns', 'flour', 'appleJuice'],
}

/** The supermarket also has much of what there is elsewhere, at the same prices. */
const MARKET: Partial<Record<Shelf, (clock: Date) => GoodName[]>> = {
  produce: (clock) => [
    'apples',
    'bananas',
    'tomatoes',
    'carrots',
    'lettuce',
    'potatoes',
    ...(['strawberries', 'plums', 'pumpkins'] as const).filter((name) =>
      onSale(name, clock),
    ),
  ],
  cooling: () => ['milk', 'yoghurt', 'eggs', 'lemonade'],
  deli: () => ['sausages', 'cheese'],
  staples: () => ['muesli', 'pasta', 'flour', 'ravioli', 'cocoa'],
  snacks: () => ['crisps', 'gummies', 'chocolate', 'biscuits', 'marshmallows'],
  beverages: () => ['lemonade', 'appleJuice', 'maltBeer', 'lager', 'wheatBeer'],
}

export const goodsOn = (shelf: Shelf, clock: Date): GoodName[] =>
  (STALLS[shelf] ?? FARM[shelf] ?? MARKET[shelf])?.(clock) ??
  (Object.keys(GOODS) as GoodName[]).filter(
    (name) => GOODS[name][1] === shelf && onSale(name, clock),
  )

/** Here it is handed over the counter, to be eaten or drunk at once. */
export const isCounter = (shelf: Shelf) =>
  ['lake', 'pub', 'taverna', 'ice', 'cafe', 'sushi', 'juice'].includes(shelf) ||
  shelf in STALLS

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
  /** What the farm shop pays; never more than the shop asks for it. */
  stall: {
    carrots: 1,
    lettuce: 1,
    tomatoes: 1,
    pumpkins: 2,
    eggs: 1,
    milk: 1,
  } as Partial<Record<string, number>>,
  /**
   * For each other job done with a vehicle, with the bucket of grit or a wheelbarrow,
   * and for each tenth of a load of the harvest.
   */
  jobs: {
    fire: 10,
    police: 10,
    rescue: 10,
    tow: 10,
    bus: 10,
    winter: 10,
    parcel: 10,
    craft: 10,
    grit: 3,
    barrow: 3,
    field: 10,
    harvest: 1,
    // On foot, at the farm in Uelzen; and once for reading all poems
    farmhand: 3,
    poems: 10,
    // For each find on a dive
    dive: 5,
    // Potholes, litter, each handful of weeds and full bins
    pothole: 5,
    litter: 2,
    weeds: 1,
    bin: 2,
    graffiti: 4,
    stones: 4,
    // As a job of the city cleaning, on top of these
    clean: 6,
    // Whoever calls the fire brigade, the police or craftspeople
    report: 2,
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
  /** How many Taler the player ever got for vegetables, eggs and milk at the farm. */
  market?: number
  /** How many tickets for the sports ground the player has. */
  tickets?: number
  /** The day of the last bottle, counted from 1970, and which ones of that day are gone. */
  day?: number
  taken?: number[]
}

export const newShop = (): ShopSaved => ({ spent: 0, gear: [], bottles: 0 })

const isCount = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0

/** Reads what a saved game holds; what is not understood starts anew. */
export function readShop(value: Partial<ShopSaved>): ShopSaved {
  const { spent, gear, bottles, sold, market, tickets, day, taken } = value
  return {
    spent: isCount(spent) ? spent : 0,
    gear: Array.isArray(gear)
      ? [...new Set(gear.filter((name) => isGear(String(name))))]
      : [],
    bottles: isCount(bottles) ? bottles : 0,
    ...(isCount(sold) && { sold }),
    ...(isCount(market) && { market }),
    ...(isCount(tickets) && { tickets }),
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
      (shop.market ?? 0) +
      (gullies?.freed ?? 0) * PAY.gully +
      (reports?.freed ?? 0) * PAY.report -
      shop.spent,
  )
}

export function nameOf(name: GoodName): string {
  if (name === 'rocket') return 'Rakete'
  if (name === 'ticket') return 'Eintrittskarte'
  if (isSupply(name)) return SUPPLIES[name]
  if (isBunch(name)) return BUNCHES[name][1]
  return isGear(name) ? GEAR[name] : FOODS[name]
}

/** How many of it the player has, or undefined if it is bought only once. */
export function countOf(game: Game, name: GoodName): number | undefined {
  if (name === 'rocket') return rocketsOf(game)
  if (name === 'ticket') return game.shop?.tickets ?? 0
  if (isSupply(name)) return game.supplies?.[name] ?? 0
  if (isBunch(name)) return game.flowers?.[BUNCHES[name][0]] ?? 0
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
  else if (name === 'ticket') shop.tickets = (shop.tickets ?? 0) + 1
  else if (isFood(name)) addFood(game, name)
  else if (isSupply(name)) addSupply(game, name)
  else if (isBunch(name)) addBunch(game, name)
  else addRockets(game, 1)
  return true
}

/** What a shelf buys from players. */
export const boughtAt = (shelf: Shelf): readonly GoodName[] =>
  shelf === 'brewing'
    ? BEER_NAMES
    : shelf === 'stall'
      ? (Object.keys(PAY.stall) as GoodName[])
      : []

/** What the player gets for one piece of it. */
export const priceOf = (name: GoodName) => PAY.stall[name] ?? PAY.beer

/** Sells one piece of what a shelf wants. Returns whether there was one. */
export function sell(game: Game, name: GoodName): boolean {
  if (isSupply(name)) {
    const left = game.supplies?.[name] ?? 0
    if (!left) return false
    game.supplies![name] = left - 1
  } else if (!isFood(name) || eat(game, name) === null) return false
  const shop = (game.shop ??= newShop())
  if (isBeer(name)) shop.sold = (shop.sold ?? 0) + 1
  else shop.market = (shop.market ?? 0) + priceOf(name)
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
