import type { GameMap } from '../map/map'
import { M } from '../map/map'
import { PRESENTS } from '../play/game'
import { besideStreets, type Spot } from '../play/spots'
import type { Ground } from '../vehicles/drive'
import { canLand } from '../vehicles/helicopter'
import { SLEIGH_CRAFT } from '../vehicles/sleigh'

/** The presents lie so far around the place where every game begins ... */
const AROUND = 550 * M
/** ... and so far from each other. */
const APART = 70 * M

/** Where the presents lie in a year, the same for everybody. */
export function presentSpots(map: GameMap, year: number): Spot[] {
  const { start } = map.world,
    spots: Spot[] = [],
    // Away from the street, in gardens and behind houses.
    place = besideStreets(map, 733, 12, 24, (at) => {
      const far = Math.hypot(at.x - start.x * M, at.y - start.y * M)
      return (
        far < AROUND &&
        spots.every((s) => Math.hypot(s.x - at.x, s.y - at.y) > APART)
      )
    })
  for (let n = 0; n < PRESENTS; n++) {
    const spot = place(year * PRESENTS + n)
    if (spot) spots.push(spot)
  }
  return spots
}

/** It waits no nearer to the player than this, and no further away. */
const NEAR = 11 * M
const FAR = 90 * M
const TURNS = 16

/**
 * Free ground for the sleigh around a place, if possible on a meadow; `soft` tells
 * where one is.
 */
export function sleighPlace(
  ground: Ground,
  soft: (x: number, y: number) => boolean,
  { x, y }: Spot,
  near = NEAR,
): Spot | null {
  let other: Spot | null = null
  for (let far = near; far <= FAR; far += 2 * M)
    for (let i = 0; i < TURNS; i++) {
      const turn = (i / TURNS) * 2 * Math.PI,
        at = { x: x + Math.cos(turn) * far, y: y + Math.sin(turn) * far },
        // No car drives through the reindeer.
        street = [-60, -30, 0, 30, 60].some((a) => ground.road(at.x + a, at.y)),
        meadow = soft(at.x, at.y)
      if (street || (!meadow && other)) continue
      if (!canLand(ground, { ...at, angle: 0, speed: 0 }, SLEIGH_CRAFT))
        continue
      if (meadow) return at
      other = at
    }
  return other
}
