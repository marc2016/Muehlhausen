import { type Catch, isCatch } from '../gear/catches'
import { type Brew, isBrew } from '../brew/beer'
import { type CampSaved, readCamp } from '../camp/camp'
import { isFlower, MOST, type Picked } from '../flowers/flowers'
import { ROWS, type RowSaved } from '../farm/rows'
import type { YardSaved } from '../farm/yard'
import type { FlowerName } from '../map/plants'
import { type Held, isHeld } from '../gear/held'
import { type Carrier, isCarrier, isFreight, type Load } from './freight'
import { readShop, type ShopSaved } from './goods'
import { EMPTY } from './hunger'
import { isKnown } from './merge'
import { isFood, isSupply, type Pantry, type Supplies } from './pantry'

/** What is kept of a player's game between visits. */
export interface Game {
  /** Rises with every save, so that the newer of two copies is known. */
  revision: number
  /**
   * Which visits are part of this copy, each with the revision it sent last. A visit whose
   * message arrived, but not the answer, finds out here.
   */
  devices?: Record<string, number>
  /** Where the player stands; missing before the first step. */
  place?: { x: number; y: number }
  /** The numbers of the things found. */
  finds: number[]
  errands: {
    /** How often each of the three offers was completed. */
    done: number[]
    /** Which of the offers the player is on. */
    active: number | null
  }
  /** What is in hand; missing before the player has chosen something. */
  device?: Held | null
  /** How many of each kind were caught. */
  catches?: Partial<Record<Catch, number>>
  /** How much food of each kind there is. */
  pantry?: Pantry
  supplies?: Supplies
  camp?: CampSaved
  /** How often each of the buried treasures was dug up. */
  treasures?: number[]
  /** Bait for the fishing rod. */
  worms?: number
  /** Rockets to fire; missing before the first one is fired or bought. */
  rockets?: number
  presents?: PresentsSaved
  shop?: ShopSaved
  /** How many Taler admins ever gave the player, as the server told last. */
  gifts?: number
  /** Where horses graze that the player took to another meadow, by their numbers. */
  horses?: Partial<Record<string, readonly [x: number, y: number]>>
  /** What the player has in open trailers. */
  freight?: Partial<Record<Carrier, Load>>
  gullies?: GulliesSaved
  /** The blocked gullies that the player has reported and others have freed. */
  reports?: GulliesSaved
  /** How many jobs were done with each kind of vehicle. */
  jobs?: Partial<Record<string, number>>
  /** The flowers that were picked and are not in the bouquet. */
  flowers?: Picked
  bouquet?: FlowerName[]
  /** The casks in which beer ferments. */
  brews?: Brew[]
  /** Which poems along the railway were read. */
  poems?: number[]
  /** Which finds of the dives are in the log. */
  dive?: number[]
  /** What was done today for the cows and the hens. */
  yard?: YardSaved
  /** The rows of the own patch; null where nothing was sown yet. */
  patch?: (RowSaved | null)[]
  /** Until when the player does not drive after a beer, in milliseconds since 1970. */
  sober?: number
  /** Seconds of play since the player was full; missing before the first. */
  hunger?: number
}

/** How many blocked gullies the player has freed, and the numbers of the latest. */
export interface GulliesSaved {
  freed: number
  last: number[]
}

/** The presents that Father Christmas lost, and the flight with his sleigh. */
export interface PresentsSaved {
  /** Every Christmas Eve it begins anew. */
  year: number
  /** The numbers of those that the player has found. */
  found: number[]
  /** For how many seconds the player has flown. */
  flown: number
}

/** So many presents are lost each year. */
export const PRESENTS = 10

/** So many numbers are kept; older ones have been cleared by the sweeper anyway. */
export const LATEST_GULLIES = 40

/** So many treasures are buried at the same time. */
export const SLOTS = 12
export const MOST_WORMS = 20

/** How many errands are offered at the same time. */
export const OFFERS = 3

export const newGame = (): Game => ({
  revision: 0,
  finds: [],
  errands: { done: Array<number>(OFFERS).fill(0), active: null },
})

const isCount = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0

const readGullies = (
  name: 'gullies' | 'reports',
  saved?: Partial<GulliesSaved>,
): Partial<Game> =>
  saved && isCount(saved.freed) && Array.isArray(saved.last)
    ? {
        [name]: {
          freed: saved.freed,
          last: saved.last.filter(isCount).slice(-LATEST_GULLIES),
        },
      }
    : {}

const numbers = (value: unknown): number[] =>
  Array.isArray(value) ? value.filter(isCount) : []

const readYard = (saved?: Partial<YardSaved>): Partial<Game> =>
  saved && isCount(saved.day)
    ? {
        yard: {
          day: saved.day,
          fed: numbers(saved.fed),
          milked: numbers(saved.milked),
          eggs: numbers(saved.eggs),
          ...(saved.hens === true && { hens: true as const }),
          ...(saved.work && { work: numbers(saved.work) }),
        },
      }
    : {}

const readRow = (saved?: Partial<RowSaved> | null): RowSaved | null =>
  saved && isCount(saved.sown)
    ? {
        sown: saved.sown,
        watered: [...new Set(numbers(saved.watered))],
        ...(saved.reaped === true && { reaped: true as const }),
      }
    : null

/**
 * Reads a saved game. Returns null if it is none. Parts from a newer version of the game
 * stay in it, so that an old page that is still open does not remove them.
 */
export function readGame(value: unknown): Game | null {
  const game = value as Game | null,
    errands = game?.errands,
    place = game?.place
  if (
    !game ||
    !isCount(game.revision) ||
    !Array.isArray(game.finds) ||
    !game.finds.every(isCount) ||
    !Array.isArray(errands?.done) ||
    errands.done.length !== OFFERS ||
    !errands.done.every(isCount) ||
    !(
      errands.active === null ||
      (isCount(errands.active) && errands.active < OFFERS)
    ) ||
    (place && !(Number.isFinite(place.x) && Number.isFinite(place.y)))
  )
    return null
  return {
    ...Object.fromEntries(
      Object.entries(game).filter(([part]) => !isKnown(part)),
    ),
    revision: game.revision,
    ...(game.devices && {
      devices: Object.fromEntries(
        Object.entries(game.devices).filter(([, sent]) => isCount(sent)),
      ),
    }),
    ...(place && { place: { x: place.x, y: place.y } }),
    finds: [...new Set(game.finds)],
    errands: { done: [...errands.done], active: errands.active },
    // None of these is worth losing a game for, so what is not understood is left out.
    ...((game.device === null || isHeld(game.device)) && {
      device: game.device,
    }),
    ...(game.catches && {
      catches: Object.fromEntries(
        Object.entries(game.catches).filter(
          ([name, count]) => isCatch(name) && isCount(count),
        ),
      ),
    }),
    ...(game.pantry && {
      pantry: Object.fromEntries(
        Object.entries(game.pantry).filter(
          ([name, count]) => isFood(name) && isCount(count),
        ),
      ),
    }),
    ...(game.supplies && {
      supplies: Object.fromEntries(
        Object.entries(game.supplies).filter(
          ([name, count]) => isSupply(name) && isCount(count),
        ),
      ),
    }),
    ...(game.horses && {
      horses: Object.fromEntries(
        Object.entries(game.horses).filter(
          ([id, at]) =>
            isCount(Number(id)) &&
            Array.isArray(at) &&
            at.length === 2 &&
            at.every(Number.isFinite),
        ),
      ),
    }),
    ...(game.freight && {
      freight: Object.fromEntries(
        Object.entries(game.freight)
          .filter(([name, load]) => isCarrier(name) && load)
          .map(([name, load]) => [
            name,
            Object.fromEntries(
              Object.entries(load).filter(
                ([what, count]) => isFreight(what) && isCount(count),
              ),
            ),
          ]),
      ),
    }),
    ...(game.camp && { camp: readCamp(game.camp) }),
    ...(Array.isArray(game.treasures) &&
      game.treasures.length === SLOTS &&
      game.treasures.every(isCount) && { treasures: [...game.treasures] }),
    ...(isCount(game.worms) && { worms: Math.min(MOST_WORMS, game.worms) }),
    ...(isCount(game.rockets) && { rockets: game.rockets }),
    ...(game.flowers && {
      flowers: Object.fromEntries(
        Object.entries(game.flowers).filter(
          ([name, count]) => isFlower(name) && isCount(count),
        ),
      ),
    }),
    ...(Array.isArray(game.bouquet) && {
      bouquet: game.bouquet.filter(isFlower).slice(0, MOST),
    }),
    ...(game.presents &&
      isCount(game.presents.year) &&
      Array.isArray(game.presents.found) &&
      Number.isFinite(game.presents.flown) && {
        presents: {
          year: game.presents.year,
          found: [...new Set(game.presents.found)].filter(
            (n) => isCount(n) && n < PRESENTS,
          ),
          flown: Math.max(0, game.presents.flown),
        },
      }),
    ...(game.shop && { shop: readShop(game.shop) }),
    ...(isCount(game.gifts) && { gifts: game.gifts }),
    ...(Array.isArray(game.brews) && { brews: game.brews.filter(isBrew) }),
    ...(isCount(game.sober) && { sober: game.sober }),
    ...(isCount(game.hunger) && { hunger: Math.min(EMPTY, game.hunger) }),
    ...readGullies('gullies', game.gullies),
    ...readGullies('reports', game.reports),
    ...readYard(game.yard),
    ...(game.dive && { dive: [...new Set(numbers(game.dive))] }),
    ...(game.poems && { poems: [...new Set(numbers(game.poems))] }),
    ...(Array.isArray(game.patch) && {
      patch: ROWS.map((_, n) => readRow(game.patch![n])),
    }),
    ...(game.jobs && {
      jobs: Object.fromEntries(
        Object.entries(game.jobs).filter(([, count]) => isCount(count)),
      ),
    }),
  }
}
