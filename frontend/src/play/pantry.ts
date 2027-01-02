import type { Game } from './game'

/** All food by the name it has in saved games. Its pictures are in `camp/food.ts`. */
export const FOODS = {
  marshmallows: 'Marshmallows',
  flour: 'Mehl',
  milk: 'Milch',
  sausages: 'Bratwürstchen',
  buns: 'Brötchen',
  potatoes: 'Kartoffeln',
  biscuits: 'Butterkekse',
  chocolate: 'Schokolade',
  ravioli: 'Dose Ravioli',
  pasta: 'Nudeln',
  tomatoes: 'Tomaten',
  eggs: 'Eier',
  cocoa: 'Kakao',
  apples: 'Äpfel',
  fish: 'Fisch',
  bread: 'Brot',
  cheese: 'Käse',
  lemonade: 'Limo',
  gingerbread: 'Lebkuchen',
  doughnuts: 'Berliner',
  easterEggs: 'Ostereier',
  strawberries: 'Erdbeeren',
  plums: 'Pflaumen',
  barley: 'Gerste',
  wheat: 'Weizen',
  darkMalt: 'Röstmalz',
  hops: 'Hopfen',
  water: 'Quellwasser',
  lager: 'Helles',
  wheatBeer: 'Weizenbier',
  darkBeer: 'Dunkles',
  maltBeer: 'Malzbier',
  hotCocoa: 'Heißer Kakao',
  fries: 'Pommes',
  schnitzel: 'Schnitzel',
  pretzel: 'Laugenbrezel',
  margherita: 'Pizza Margherita',
  salamiPizza: 'Pizza Salami',
  mushroomPizza: 'Pizza Funghi',
  carrots: 'Möhren',
  lettuce: 'Salat',
  feed: 'Wildfutter',
  bratwurst: 'Bratwurst im Brötchen',
  punch: 'Kinderpunsch',
  gyros: 'Gyros im Fladenbrot',
  souvlaki: 'Souvlaki',
  greekSalad: 'Bauernsalat',
  tzatziki: 'Zaziki mit Brot',
  baklava: 'Baklava',
  frappe: 'Frappé',
  appleJuice: 'Apfelsaft',
  iceCream: 'Eis vom Hof',
  cone: 'Eistüte',
  sundae: 'Eisbecher',
  spaghettiIce: 'Spaghettieis',
  coffee: 'Kaffee',
  cherryCake: 'Kirschkuchen',
  waffle: 'Waffel mit Sahne',
  breakfast: 'Großes Frühstück',
  burger: 'Burger',
  bowlPasta: 'Nudeln mit Tomatensoße',
  bananas: 'Bananen',
  yoghurt: 'Joghurt',
  muesli: 'Müsli',
  crisps: 'Chips',
  gummies: 'Fruchtgummi',
  frozenPizza: 'Tiefkühlpizza',
  icePop: 'Eis am Stiel',
  sushi: 'Sushi',
  orangeJuice: 'Frischer Orangensaft',
} as const
export type Food = keyof typeof FOODS
export type Pantry = Partial<Record<Food, number>>

export const isFood = (name: string): name is Food => Object.hasOwn(FOODS, name)

/** What needs no cooking and is eaten out of the hand, and what it is called then. */
export const SNACKS: Partial<Record<Food, string>> = {
  marshmallows: 'Marshmallow',
  milk: 'Milch',
  buns: 'Brötchen',
  biscuits: 'Butterkeks',
  chocolate: 'Schokolade',
  tomatoes: 'Tomate',
  carrots: 'Möhre',
  apples: 'Apfel',
  bread: 'Brot',
  cheese: 'Käse',
  lemonade: 'Limo',
  gingerbread: 'Lebkuchen',
  doughnuts: 'Berliner',
  easterEggs: 'Osterei',
  strawberries: 'Erdbeeren',
  plums: 'Pflaume',
  lager: 'Helles',
  wheatBeer: 'Weizenbier',
  darkBeer: 'Dunkles',
  maltBeer: 'Malzbier',
  hotCocoa: 'Heißer Kakao',
  fries: 'Pommes',
  schnitzel: 'Schnitzel',
  pretzel: 'Laugenbrezel',
  margherita: 'Pizza Margherita',
  salamiPizza: 'Pizza Salami',
  mushroomPizza: 'Pizza Funghi',
  bratwurst: 'Bratwurst',
  punch: 'Kinderpunsch',
  gyros: 'Gyros',
  souvlaki: 'Souvlaki',
  greekSalad: 'Bauernsalat',
  tzatziki: 'Zaziki',
  baklava: 'Baklava',
  frappe: 'Frappé',
  appleJuice: 'Apfelsaft',
  iceCream: 'Eis',
  cone: 'Eistüte',
  sundae: 'Eisbecher',
  spaghettiIce: 'Spaghettieis',
  coffee: 'Kaffee',
  cherryCake: 'Kirschkuchen',
  waffle: 'Waffel',
  breakfast: 'Frühstück',
  burger: 'Burger',
  bowlPasta: 'Nudeln',
  bananas: 'Banane',
  yoghurt: 'Joghurt',
  muesli: 'Müsli',
  crisps: 'Chips',
  gummies: 'Fruchtgummi',
  icePop: 'Eis am Stiel',
  sushi: 'Sushi',
  orangeJuice: 'Orangensaft',
}
/** What is taken in hand, though not to eat it: deer come to it. */
export const FEED = 'feed' satisfies Food

export const DRINKS: readonly Food[] = [
  'milk',
  'lemonade',
  'lager',
  'wheatBeer',
  'darkBeer',
  'maltBeer',
  'hotCocoa',
  'punch',
  'frappe',
  'appleJuice',
  'coffee',
  'orangeJuice',
]

export function addFood(game: Game, food: Food, count = 1) {
  const pantry = (game.pantry ??= {})
  pantry[food] = (pantry[food] ?? 0) + count
}

/** Which camping gear a player has bought in the village shop. */
export const campingGear = ({ shop }: Game) => ({
  tent: !!shop?.gear.includes('tent'),
  stove: !!shop?.gear.includes('stove'),
  kettle: !!shop?.gear.includes('kettle'),
})

/** What the shop sells at some times of the year, besides food and rockets. */
export const SUPPLIES = { presents: 'Geschenk', pumpkins: 'Kürbis' } as const
export type Supply = keyof typeof SUPPLIES
export type Supplies = Partial<Record<Supply, number>>

export const isSupply = (name: string): name is Supply =>
  Object.hasOwn(SUPPLIES, name)

export function addSupply(game: Game, supply: Supply, count = 1) {
  const supplies = (game.supplies ??= {})
  supplies[supply] = (supplies[supply] ?? 0) + count
}

/** What can be in a present, and how many of it. */
export const SURPRISES: readonly (readonly [Food, number])[] = [
  ['chocolate', 3],
  ['marshmallows', 3],
  ['gingerbread', 4],
  ['biscuits', 4],
  ['cocoa', 2],
]

/** Opens a present. Returns what was in it, or null if there is none. */
export function unwrap(
  game: Game,
  random: () => number = Math.random,
): readonly [Food, number] | null {
  const left = game.supplies?.presents ?? 0
  if (!left) return null
  const inside = SURPRISES[Math.floor(random() * SURPRISES.length)]
  game.supplies!.presents = left - 1
  addFood(game, ...inside)
  return inside
}

/** Eats one piece out of the pantry. Returns how many are left, or null if there was none. */
export function eat(game: Game, food: Food): number | null {
  const left = game.pantry?.[food] ?? 0
  if (!left) return null
  game.pantry![food] = left - 1
  return left - 1
}
