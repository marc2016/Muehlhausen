import { FOODS, type Food, type Pantry } from '../play/pantry'

interface Recipe {
  name: string
  /** What it takes, one of each. */
  needs: Food[]
  /** Over the fire: how many seconds until it is burnt. */
  roast?: number
}

/** Everything that can be made at a camp, by the name the code uses for it. */
export const DISHES = {
  marshmallow: { name: 'Marshmallow', needs: ['marshmallows'], roast: 5 },
  stickBread: { name: 'Stockbrot', needs: ['flour', 'milk'], roast: 8 },
  hotDog: {
    name: 'Würstchen im Brötchen',
    needs: ['sausages', 'buns'],
    roast: 7,
  },
  bakedPotato: { name: 'Folienkartoffel', needs: ['potatoes'], roast: 10 },
  smore: {
    name: 'Keks mit Marshmallow',
    needs: ['biscuits', 'chocolate', 'marshmallows'],
    roast: 4,
  },
  bakedApple: { name: 'Bratapfel', needs: ['apples', 'chocolate'], roast: 9 },
  hotRavioli: { name: 'Heiße Ravioli', needs: ['ravioli'] },
  tomatoPasta: { name: 'Nudeln mit Tomatensoße', needs: ['pasta', 'tomatoes'] },
  friedEgg: { name: 'Spiegelei', needs: ['eggs'] },
  hotCocoa: { name: 'Heißer Kakao', needs: ['milk', 'cocoa'] },
  vegetableSoup: { name: 'Gemüsesuppe', needs: ['carrots', 'potatoes'] },
  panPizza: { name: 'Pizza aus der Pfanne', needs: ['frozenPizza'] },
  friedFish: { name: 'Gebratener Fisch', needs: ['fish'] },
} satisfies Record<string, Recipe>
export type Dish = keyof typeof DISHES

export const recipe = (dish: Dish): Recipe => DISHES[dish]

/** What can be made over the fire, or else on the stove. */
export const dishesOf = (fire: boolean) =>
  (Object.keys(DISHES) as Dish[]).filter(
    (dish) => !!recipe(dish).roast === fire,
  )

export const missing = (dish: Dish, pantry: Pantry = {}) =>
  recipe(dish)
    .needs.filter((food) => !pantry[food])
    .map((food) => FOODS[food])

/** Takes what a dish needs out of the pantry. */
export function useUp(dish: Dish, pantry: Pantry) {
  for (const food of recipe(dish).needs)
    pantry[food] = Math.max(0, (pantry[food] ?? 0) - 1)
}

/** From here to there food over the fire is just right; 1 is burnt. */
export const GOLDEN = [0.5, 0.75] as const
export type Roasted = 'raw' | 'golden' | 'burnt'
export const roasted = (heat: number): Roasted =>
  heat < GOLDEN[0] ? 'raw' : heat <= GOLDEN[1] ? 'golden' : 'burnt'
