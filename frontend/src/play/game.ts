import { type Catch, isCatch } from '../gear/catches'
import { type Device, DEVICES } from '../gear/gear'

/** What is kept of a player's game between visits. */
export interface Game {
  /** Rises with every save, so that the newer of two copies is known. */
  revision: number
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
  /** The device in hand; missing before the player has chosen one. */
  device?: Device | null
  /** How many of each kind were caught. */
  catches?: Partial<Record<Catch, number>>
}

/** How many errands are offered at the same time. */
export const OFFERS = 3

export const newGame = (): Game => ({
  revision: 0,
  finds: [],
  errands: { done: Array<number>(OFFERS).fill(0), active: null },
})

const isCount = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 0

/** Reads a saved game. Returns null if it is none. */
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
    revision: game.revision,
    ...(place && { place: { x: place.x, y: place.y } }),
    finds: [...new Set(game.finds)],
    errands: { done: [...errands.done], active: errands.active },
    // Neither is worth losing a game for, so what is not understood is left out.
    ...((game.device === null || DEVICES.includes(game.device!)) && {
      device: game.device,
    }),
    ...(game.catches && {
      catches: Object.fromEntries(
        Object.entries(game.catches).filter(
          ([name, count]) => isCatch(name) && isCount(count),
        ),
      ),
    }),
  }
}
