import { rimSeats } from './donkeyFountain'
import type { Thing, World } from './map'
import { fits, type Obstacles } from './player'

/** Where someone sits: the point between the feet, in units. */
export interface Seat {
  x: number
  y: number
  /** To which side whoever sits here looks; without it, towards the viewer. */
  looks?: 'left' | 'right'
}

/** A bench that stands from north to south is so many metres long. */
export const LENGTH = 3.6

/** Does this bench stand from north to south? It faces the `west` or the `east`. */
export const isTurned = ([kind, , , way]: Thing) =>
  kind === 'bench' && (way === 'west' || way === 'east')

/** From this many units away the player can sit down. */
const REACH = 20

/**
 * The seats of all benches, two on each, and those on the rim of the fountain. They lie where nobody can walk, so a
 * figure at this point sits; neither the server nor a saved game says more.
 */
export function seatsOf(world: World, metre: number): Seat[] {
  return world.things.flatMap((thing) => {
    const [kind, x, y, way] = thing
    if (kind === 'donkey_fountain')
      return rimSeats(Math.round(x * metre), Math.ceil(y * metre))
    if (kind !== 'bench') return []
    if (isTurned(thing))
      return [-20, -4].map((up) => ({
        x: Math.round(x * metre) + (way === 'east' ? 1 : -1),
        y: Math.ceil(y * metre) + up,
        looks: way === 'east' ? 'right' : 'left',
      }))
    return [-7, 7].map((aside) => ({
      x: Math.round(x * metre) + aside,
      // In front of the bench, so that it does not cover the legs.
      y: Math.ceil(y * metre) + 1,
    }))
  })
}

/** The seat on which someone at this point sits. */
export const seatAt = (seats: readonly Seat[], x: number, y: number) =>
  seats.find((s) => Math.abs(s.x - x) < 0.5 && Math.abs(s.y - y) < 0.5)

/** The nearest seat in reach that none of the others has taken. */
export function freeSeat(
  seats: readonly Seat[],
  man: Seat,
  others: readonly Seat[],
): Seat | undefined {
  const far = (s: Seat) => Math.hypot(s.x - man.x, s.y - man.y)
  return seats
    .filter((s) => far(s) < REACH && !seatAt(others, s.x, s.y))
    .sort((a, b) => far(a) - far(b))[0]
}

/** Where someone stands who gets up: in front of the bench if there is room. */
export function standUp(map: Obstacles, { x, y, looks }: Seat): Seat {
  const ahead = { left: 2, right: -2 }[looks!] ?? 0,
    spot = (far: number, turn: number) => {
      const way = ((turn + ahead) * Math.PI) / 4,
        at = {
          x: Math.round(x + far * Math.cos(way)),
          y: Math.round(y + far * Math.sin(way)),
        }
      return fits(map, at.x, at.y) ? at : undefined
    }
  // Past the end of a turned bench it is often nearer, but nobody gets up that way.
  for (let far = 4; looks && far <= REACH; far += 2) {
    const at = spot(far, 2)
    if (at) return at
  }
  // Every direction in turn, first forwards, ever further away.
  for (let far = 4; far < 200; far += 2)
    for (const turn of [2, 1, 3, 0, 4, 5, 7, 6]) {
      const at = spot(far, turn)
      if (at) return at
    }
  return { x, y }
}
