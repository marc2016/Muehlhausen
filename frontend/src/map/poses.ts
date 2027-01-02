import { type Canvas, type Look, person } from './art'

/** The colour of the boots that all skaters wear. */
export const BOOTS = '#e8eef4'

/** The side of a figure that looks there. */
export const SIDES = { left: 1, right: 2 }

const drawn = new WeakMap<Look, Map<string, Canvas>>()

/** Side `d` and step `f` of a figure, drawn once as long as its look is in use. */
export function pose(
  look: Look,
  d: number,
  f: number,
  sitting = false,
  /** To which side somebody who sits looks; without it, towards the viewer. */
  looks?: 'left' | 'right',
) {
  let poses = drawn.get(look)
  if (!poses) drawn.set(look, (poses = new Map()))
  const key = sitting ? `sitting${looks}` : `${d}${f}`
  let c = poses.get(key)
  if (!c)
    poses.set(
      key,
      (c = sitting
        ? person(look, SIDES[looks!] ?? 0, 0, true)
        : person(look, d, f)),
    )
  return c
}
