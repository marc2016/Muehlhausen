import type { Dish } from '../camp/dishes'
import type { Game } from './game'
import { DRINKS, type Food } from './pantry'

/** So many pretzels are shown; the last one is the hunger. */
export const PRETZELS = 5
/** Seconds of play until one of them is gone, so that one is hungry after 45 minutes. */
export const ONE = 675
/** From here on one is hungry, in seconds of play since being full. */
export const HUNGRY = (PRETZELS - 1) * ONE
/** With this much the stomach is empty, and it gets no worse. */
export const EMPTY = PRETZELS * ONE

/** How many pretzels a meal fills; all other food fills one, and a drink half of one. */
const MEALS: Partial<Record<Food, number>> = {
  schnitzel: 4,
  margherita: 4,
  salamiPizza: 4,
  mushroomPizza: 4,
  gyros: 4,
  burger: 4,
  bowlPasta: 4,
  breakfast: 4,
  souvlaki: 3,
  greekSalad: 3,
  bratwurst: 3,
  fries: 2,
  tzatziki: 2,
  buns: 2,
  bread: 2,
  cheese: 2,
  pretzel: 2,
  sundae: 2,
  spaghettiIce: 2,
  cherryCake: 2,
  waffle: 2,
  muesli: 2,
  sushi: 3,
}
/** The same for what is made at a camp. */
const DISHES: Record<Dish, number> = {
  marshmallow: 1,
  stickBread: 2,
  hotDog: 3,
  bakedPotato: 3,
  smore: 1,
  bakedApple: 2,
  hotRavioli: 4,
  tomatoPasta: 4,
  friedEgg: 2,
  hotCocoa: 0.5,
  vegetableSoup: 4,
  friedFish: 4,
  panPizza: 4,
}

export const fills = (food: Food) =>
  DRINKS.includes(food) ? 0.5 : (MEALS[food] ?? 1)
export const dishFills = (dish: Dish) => DISHES[dish]

export const isHungry = ({ hunger = 0 }: Game) => hunger >= HUNGRY

/** Seconds pass. Returns whether the player has just become hungry. */
export function starve(game: Game, seconds: number): boolean {
  const before = isHungry(game)
  game.hunger = Math.min(EMPTY, (game.hunger ?? 0) + seconds)
  return !before && isHungry(game)
}

/** Eats so many pretzels' worth. Anything but a drink is enough not to be hungry. */
export function fill(game: Game, pretzels: number) {
  const { hunger = 0 } = game,
    from = pretzels < 1 ? hunger : Math.min(hunger, HUNGRY)
  game.hunger = Math.max(0, Math.round(from - pretzels * ONE))
}

/** How many pretzels are left, in halves. Only an empty stomach has none. */
export const pretzels = ({ hunger = 0 }: Game) =>
  Math.ceil((PRETZELS - hunger / ONE) * 2) / 2
