import { KINDS } from './kinds'
import type { Vehicle } from './parked'

/** What fits into a bag. */
export const POCKETS = ['skateboard', 'skates', 'iceskates', 'sled'] as const
export type Pocket = (typeof POCKETS)[number]

/** What each player can have for themselves; only the sleigh is in no bag. New ones come last. */
const OWN = ['skateboard', 'skates', 'iceskates', 'sleigh', 'sled'] as const
type Own = (typeof OWN)[number]

/** Messages name these by their place in `OWN`. Numbers from here on are not places in the list of vehicles on the map. */
const FIRST = 90_000

/** The number of such a vehicle in messages. */
export const nameOf = ({ kind }: Vehicle) => FIRST + OWN.indexOf(kind as Own)

/** What a message with this number means; it is not on the map yet. */
export function unpacked(name: number, angle: number): Vehicle | undefined {
  const kind = OWN[name - FIRST]
  return kind && { ...made(kind), angle }
}

export const made = (kind: Own): Vehicle => ({
  kind,
  size: KINDS[kind].size,
  colour: 0,
  x: 0,
  y: 0,
  angle: 0,
  speed: 0,
})
