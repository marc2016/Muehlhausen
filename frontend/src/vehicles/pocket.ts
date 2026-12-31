import { KINDS } from './kinds'
import type { Vehicle } from './parked'

/** What fits into a bag. Messages name it by its place here. */
export const POCKETS = ['skateboard', 'skates', 'iceskates'] as const
export type Pocket = (typeof POCKETS)[number]

/** Numbers from here on are not places in the list of vehicles on the map. */
const FIRST = 90_000

/** The number of such a vehicle in messages. */
export const nameOf = ({ kind }: Vehicle) =>
  FIRST + POCKETS.indexOf(kind as Pocket)

/** What a message with this number means; it is not on the map yet. */
export function unpacked(name: number, angle: number): Vehicle | undefined {
  const kind = POCKETS[name - FIRST]
  return kind && { ...made(kind), angle }
}

export const made = (kind: Pocket): Vehicle => ({
  kind,
  size: KINDS[kind].size,
  colour: 0,
  x: 0,
  y: 0,
  angle: 0,
  speed: 0,
})
