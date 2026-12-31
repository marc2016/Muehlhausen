import type { Game } from './game'

/** So many rockets everybody has before they fire or buy the first one. */
export const GIFT = 10

/** How many rockets the player has. */
export const rocketsOf = ({ rockets = GIFT }: Pick<Game, 'rockets'>) => rockets

export function addRockets(game: Game, count: number) {
  game.rockets = rocketsOf(game) + count
}

/** Takes one rocket out of the bag. Returns whether there was one. */
export function useRocket(game: Game): boolean {
  if (rocketsOf(game) < 1) return false
  addRockets(game, -1)
  return true
}
