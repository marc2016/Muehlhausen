import { type Canvas, type Look, person } from './art'

/** The colour of the boots that all skaters wear. */
export const BOOTS = '#e8eef4'

const drawn = new WeakMap<Look, Map<string, Canvas>>()

/** Side `d` and step `f` of a figure, drawn once as long as its look is in use. */
export function pose(
  look: Look,
  d: number,
  f: number,
  sitting = false,
  left = false,
) {
  let poses = drawn.get(look)
  if (!poses) drawn.set(look, (poses = new Map()))
  const key = sitting ? `sitting${left}` : `${d}${f}`
  let c = poses.get(key)
  if (!c)
    poses.set(
      key,
      (c = sitting ? person(look, left ? 1 : 0, 0, true) : person(look, d, f)),
    )
  return c
}
