import { MOST_WOOD, newCamp } from '../camp/camp'
import { PILES, type Pile } from '../vehicles/opentrailer'
import type { Game } from './game'
import {
  type Food,
  FOODS,
  isFood,
  isSupply,
  SUPPLIES,
  type Supply,
} from './pantry'

/** What fits into an open trailer: everything in the bag that there can be a lot of. */
export type Freight = 'wood' | Supply | Food
export type Load = Partial<Record<Freight, number>>

/** The trailers for it and the wheelbarrow, and how many pieces each takes. */
export const ROOM = { boxTrailer: 30, flatTrailer: 60, barrow: 12 } as const
export type Carrier = keyof typeof ROOM

export const isFreight = (name: string): name is Freight =>
  name === 'wood' || isFood(name) || isSupply(name)
export const isCarrier = (name: string): name is Carrier =>
  Object.hasOwn(ROOM, name)

/** The heaps of wheelbarrows name these by their place. */
export const ALL: Freight[] = [
  'wood',
  ...(Object.keys(SUPPLIES) as Supply[]),
  ...(Object.keys(FOODS) as Food[]),
]
export const freightName = (what: Freight) =>
  what === 'wood' ? 'Feuerholz' : isSupply(what) ? SUPPLIES[what] : FOODS[what]

const campOf = (game: Game) => (game.camp ??= newCamp())
const inBag = (game: Game, what: Freight): number =>
  what === 'wood'
    ? (game.camp ?? newCamp()).wood
    : ((isFood(what) ? game.pantry?.[what] : game.supplies?.[what]) ?? 0)

function put(game: Game, what: Freight, count: number) {
  if (what === 'wood') campOf(game).wood = count
  else if (isFood(what)) (game.pantry ??= {})[what] = count
  else (game.supplies ??= {})[what] = count
}

/** What the player has in the bag, or in a trailer. */
export const listed = (
  game: Game,
  from: Carrier | 'bag',
): [Freight, number][] =>
  ALL.map((what): [Freight, number] => [
    what,
    from === 'bag' ? inBag(game, what) : (game.freight?.[from]?.[what] ?? 0),
  ]).filter(([, count]) => count > 0)

export const loadedIn = (game: Game, carrier: Carrier) =>
  listed(game, carrier).reduce((sum, [, count]) => sum + count, 0)

/**
 * Moves up to `count` pieces between the bag and a trailer. Returns how many it were;
 * the bag has no room for more than so much wood.
 */
export function move(
  game: Game,
  carrier: Carrier,
  what: Freight,
  count: number,
  into: boolean,
): number {
  const load = (game.freight?.[carrier] ?? {}) as Load,
    there = load[what] ?? 0,
    here = inBag(game, what),
    n = Math.max(
      0,
      into
        ? Math.min(count, here, ROOM[carrier] - loadedIn(game, carrier))
        : Math.min(count, there, what === 'wood' ? MOST_WOOD - here : Infinity),
    )
  if (!n) return 0
  const left = here + (into ? -n : n)
  put(game, what, left)
  game.freight = {
    ...game.freight,
    [carrier]: { ...load, [what]: there + (into ? n : -n) },
  }
  return n
}

/** What a pile of it looks like, and how many pieces it stands for. */
const LOOKS: Partial<Record<Freight, [Pile, number]>> = {
  wood: ['wood', 6],
  pumpkins: ['pumpkin', 1],
  presents: ['gift', 1],
  apples: ['red', 5],
  tomatoes: ['red', 5],
  strawberries: ['red', 5],
  plums: ['plum', 5],
  potatoes: ['potato', 5],
}

/** The pile that it looks like. */
export const pileOf = (what: Freight): Pile => LOOKS[what]?.[0] ?? 'box'

/** Puts something into the bag; returns how much there was room for. */
export function pocket(game: Game, what: Freight, count: number): number {
  const here = inBag(game, what),
    n = what === 'wood' ? Math.max(0, Math.min(count, MOST_WOOD - here)) : count
  put(game, what, here + n)
  return n
}

/** What is seen of a load: something of everything as long as there is a place. */
export function pilesOf(
  game: Pick<Game, 'freight'>,
  carrier: Carrier,
  most: number,
): number[] {
  const heaps = new Map<Pile, number>()
  for (const [what, count] of listed(game as Game, carrier)) {
    const [pile, each] = LOOKS[what] ?? ['box', 5]
    heaps.set(pile, (heaps.get(pile) ?? 0) + count / each)
  }
  const shown: number[] = []
  for (let round = 0; shown.length < most; round++) {
    const next = [...heaps].filter(([, count]) => count > round)
    if (!next.length) break
    shown.push(...next.map(([pile]) => PILES.indexOf(pile)))
  }
  return shown.slice(0, most).sort((a, b) => a - b)
}
