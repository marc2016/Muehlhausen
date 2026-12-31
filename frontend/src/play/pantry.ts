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

export function addFood(game: Game, food: Food, count = 1) {
  const pantry = (game.pantry ??= {})
  pantry[food] = (pantry[food] ?? 0) + count
}

/** Which camping gear a player has bought in the village shop. */
export const campingGear = ({ shop }: Game) => ({
  tent: !!shop?.gear.includes('tent'),
  stove: !!shop?.gear.includes('stove'),
})
