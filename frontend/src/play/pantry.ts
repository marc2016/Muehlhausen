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
} as const
export type Food = keyof typeof FOODS
export type Pantry = Partial<Record<Food, number>>

export const isFood = (name: string): name is Food => Object.hasOwn(FOODS, name)

/** What pitching a tent fills up. */
const BASKET: Food[] = [
  'marshmallows',
  'flour',
  'milk',
  'sausages',
  'buns',
  'potatoes',
  'biscuits',
  'chocolate',
  'ravioli',
  'pasta',
  'tomatoes',
  'eggs',
  'cocoa',
  'apples',
]

export function addFood(game: Game, food: Food, count = 1) {
  const pantry = (game.pantry ??= {})
  pantry[food] = (pantry[food] ?? 0) + count
}

/** Until the village shop sells food (#132), pitching a tent brings two of each kind. */
export function fillBasket(game: Game) {
  for (const food of BASKET) {
    const missing = 2 - (game.pantry?.[food] ?? 0)
    if (missing > 0) addFood(game, food, missing)
  }
}

/** Which camping gear a player has. Until the shop sells it (#132), everybody has all. */
export const campingGear = (_game: Game) => ({ tent: true, stove: true })
