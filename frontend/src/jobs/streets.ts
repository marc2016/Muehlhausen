import { M } from '../map/map'
import type { Corner } from '../map/passers'
import type { Spot } from '../play/spots'
import type { Motion } from '../vehicles/drive'
import { Roads, Way } from '../vehicles/roads'
import { distance, FAR, NEAR } from './places'

/** So many streets are tried before there is no job. */
const TRIES = 60

/** A straight piece of a street, seen in the direction in which cars drive there. */
export interface Stretch {
  a: Corner
  b: Corner
  /** Its length in units. */
  long: number
  angle: number
  /** How far to the right of its middle cars drive. */
  lane: number
  /** A place so far along it and so far to the right of its middle. */
  at(along: number, right: number): Motion
}

const stretch = (roads: Roads, a: Corner, b: Corner): Stretch => {
  const long = distance(a, b) || 1,
    u = (b.x - a.x) / long,
    v = (b.y - a.y) / long,
    angle = Math.atan2(v, u)
  return {
    a,
    b,
    long,
    angle,
    lane: roads.lane(a, b),
    at: (along, right) => ({
      x: a.x + u * along - v * right,
      y: a.y + v * along + u * right,
      angle,
      speed: 0,
    }),
  }
}

/**
 * Straight pieces of streets around a place by chance, each at least `least` units long.
 * With `dead` only those that lead off into where no traffic drives.
 */
export function* stretches(
  roads: Roads,
  from: Spot,
  random: () => number,
  least: number,
  dead = false,
): Generator<Stretch> {
  const all: [Corner, Corner][] = []
  for (const [a, through] of roads.next) {
    const far = distance(a, from)
    if (far < NEAR || far > FAR || !through.length) continue
    for (const b of dead ? roads.open.get(a)! : through)
      if (distance(a, b) >= least && !(dead && through.includes(b)))
        all.push([a, b])
  }
  for (let i = 0; i < TRIES && all.length; i++) {
    const [[a, b]] = all.splice(Math.floor(random() * all.length), 1)
    yield stretch(roads, a, b)
  }
}

/** Places on the lane, every `step` units, for `long` units from a stretch on. */
export function lane(
  roads: Roads,
  { a, b }: Stretch,
  random: () => number,
  step: number,
  long: number,
): Motion[] {
  const way = new Way(roads, a, b, 0, random, () => undefined),
    list: Motion[] = []
  for (let far = step; far <= long; far += step) {
    const at = way.ahead(far)
    if (!at) break
    list.push({ x: at.x, y: at.y, angle: Math.atan2(at.v, at.u), speed: 0 })
  }
  return list
}

/** From so near somebody is seen at a place. */
export const SEEN = 60 * M
