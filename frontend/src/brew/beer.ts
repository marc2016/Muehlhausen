import type { Game } from '../play/game'
import { addFood, type Food, FOODS, type Pantry } from '../play/pantry'

interface Recipe {
  needs: Partial<Record<Food, number>>
  /** Without alcohol one can drive on at once. */
  mild?: true
}

/** The beers and what goes into a small cask. Their names are in `FOODS`. */
export const BEERS = {
  lager: { needs: { barley: 1, hops: 1, water: 1 } },
  wheatBeer: { needs: { wheat: 1, barley: 1, hops: 1, water: 1 } },
  darkBeer: { needs: { darkMalt: 1, hops: 2, water: 1 } },
  maltBeer: { needs: { darkMalt: 2, water: 1 }, mild: true },
} as const satisfies Record<string, Recipe>
export type Beer = keyof typeof BEERS
export const BEER_NAMES = Object.keys(BEERS) as Beer[]
export const isBeer = (name: unknown): name is Beer =>
  typeof name === 'string' && Object.hasOwn(BEERS, name)
const recipe = (beer: Beer): Recipe => BEERS[beer]

/** Where beer is brewed. */
export type Site = 'camp' | 'barn'
export const SITES: Record<
  Site,
  {
    /** So many times the recipe is needed. */
    times: number
    /** How much beer there is after brewing badly, well and very well. */
    yields: readonly [number, number, number]
    /** So many casks of a player have room. */
    casks: number
  }
> = {
  camp: { times: 1, yields: [2, 3, 4], casks: 1 },
  barn: { times: 2, yields: [6, 8, 10], casks: 3 },
}

/** Milliseconds that beer ferments. */
export const FERMENTS = 3 * 60 * 60_000
/** Milliseconds after a beer until one drives again. */
export const SOBER = 5 * 60_000

/** A cask of beer. */
export interface Brew {
  /** When it was filled, in milliseconds since 1970. */
  id: number
  beer: Beer
  count: number
  ready: number
  at: Site
}

export function isBrew(value: unknown): value is Brew {
  const brew = value as Brew | null
  return (
    !!brew &&
    isBeer(brew.beer) &&
    Object.hasOwn(SITES, brew.at) &&
    [brew.id, brew.count, brew.ready].every(
      (n) => Number.isInteger(n) && n >= 0,
    )
  )
}

export const casksAt = ({ brews = [] }: Game, at: Site) =>
  brews.filter((brew) => brew.at === at)

export const hasRoom = (game: Game, at: Site) =>
  casksAt(game, at).length < SITES[at].casks

const needsOf = (beer: Beer, at: Site) =>
  (Object.entries(recipe(beer).needs) as [Food, number][]).map(
    ([food, n]) => [food, n * SITES[at].times] as const,
  )

/** What goes into a cask, in words. */
export const needs = (beer: Beer, at: Site) =>
  needsOf(beer, at).map(([food, n]) => `${n} ${FOODS[food]}`)

/** What the player still needs, in words. */
export const lacks = (beer: Beer, at: Site, pantry: Pantry = {}) =>
  needsOf(beer, at)
    .map(([food, n]) => [food, n - (pantry[food] ?? 0)] as const)
    .filter(([, n]) => n > 0)
    .map(([food, n]) => `${n} ${FOODS[food]}`)

export const hopped = (beer: Beer) => !!recipe(beer).needs.hops

/** Uses up the ingredients and fills a cask; `grade` is from 0 to 2. */
export function fill(
  game: Game,
  beer: Beer,
  at: Site,
  grade: 0 | 1 | 2,
  now: number,
): Brew | null {
  if (lacks(beer, at, game.pantry).length || !hasRoom(game, at)) return null
  for (const [food, n] of needsOf(beer, at)) game.pantry![food]! -= n
  const brew: Brew = {
    id: now,
    beer,
    count: SITES[at].yields[grade],
    ready: now + FERMENTS,
    at,
  }
  game.brews = [...(game.brews ?? []), brew]
  return brew
}

/** Empties a cask into the bag. Returns whether it was ready. */
export function tap(game: Game, id: number, now: number): Brew | null {
  const brew = game.brews?.find((one) => one.id === id)
  if (!brew || brew.ready > now) return null
  game.brews = game.brews!.filter((one) => one !== brew)
  addFood(game, brew.beer, brew.count)
  return brew
}

/** How long something still takes, in words. */
export function span(milliseconds: number): string {
  const minutes = Math.max(1, Math.ceil(milliseconds / 60_000)),
    hours = Math.floor(minutes / 60),
    rest = minutes % 60
  if (!hours) return minutes === 1 ? '1 Minute' : `${minutes} Minuten`
  return `${hours} Std.${rest ? ` ${rest} Min.` : ''}`
}

/** The player has drunk a beer. */
export function drink(game: Game, beer: Beer, now: number) {
  if (!recipe(beer).mild) game.sober = now + SOBER
}

/** Milliseconds until the player may drive. */
export const unfit = ({ sober = 0 }: Game, now: number) =>
  // A clock that was put back shall not keep anyone from driving for long.
  sober - now > SOBER ? 0 : Math.max(0, sober - now)
