import { M } from '../map/map'
import { type Ground, hasRoom, type Motion, place } from './drive'
import { type Kind, type KindName, KINDS } from './kinds'
import type { Stowed } from './opentrailer'
import type { Vehicle } from './parked'

type Place = Pick<Motion, 'x' | 'y' | 'angle'>
/** Where a boat belongs: on the water, and on land in winter. */
export interface Berthed {
  afloat?: Place
  ashore?: Place
}

const DOWN = Math.PI / 2
/** A place in metres, and a direction. */
type At = readonly [x: number, y: number, angle: number]
const units = ([x, y, angle]: At): Place => ({ x: x * M, y: y * M, angle })

/** A jetty or a ramp in metres: its corner and its size. */
type Box = readonly [x: number, y: number, w: number, h: number]

/** The boats of the lake. */
const MOORED: [KindName, number][] = [
  ['pedalo', 0],
  ['motorboat', 0],
  ['pedalo', 1],
  ['rowboat', 0],
  // Nearest to the shore, because its neck would hide a boat behind it.
  ['swan', 0],
  ['sailboat', 0],
  ['dinghy', 0],
  ['motorboat', 1],
]
/** So many of them lie beside the jetty, the others at its end. */
const BESIDE = 6

/** Cars with a trailer, and what is on that. */
type Pulled = [
  car: KindName,
  paint: number,
  trailer: KindName,
  boat: KindName | null,
  colour: number,
  at: At,
]
/** Near the start, so that one can bring a boat to the lake. */
const START: Pulled[] = [
  ['pickup', 0, 'largeBoatTrailer', 'motorboat', 2, [850, 824.5, 6.09]],
  ['estate', 1, 'smallBoatTrailer', 'dinghy', 1, [874, 806.5, 4.32]],
]
/** Beside the ramp, seen from the middle of its upper end. */
const YARD: Pulled[] = [
  ['offroader', 2, 'largeBoatTrailer', null, 0, [-17, -9, 0]],
  ['van', 0, 'smallBoatTrailer', null, 0, [-36, -9, 0]],
]
/** The first boat on land in winter, seen from there too, and the next ones. */
const STORE = { x: -47, y: -0.5, step: 4.8 }

/** From the edge of the jetty to a boat, in metres. */
const GAP = 1
/** A boat may lie so much further out, in units. */
const SLACK = 12
/** Beside a jetty the boats point away from it, so that they can go straight out. */
function berths([x, y, w, h]: Box, end: Box): At[] {
  const at = (n: number): At => {
    const long = KINDS[MOORED[n][0]].size.length / 2 / M + GAP
    if (n >= BESIDE)
      return [
        end[0] + (n > BESIDE ? end[2] - 1.5 : 1.5),
        end[1] + end[3] + long,
        DOWN,
      ]
    // The first ones are the furthest from the shore.
    const along = y + h - 5.4 - (n >> 1) * 4.2
    return n % 2 ? [x + w + long, along, 0] : [x - long, along, 2 * DOWN]
  }
  return MOORED.map((_, n) => at(n))
}

/** The jetties of the lake and the ramps for boats, if there are any. */
export interface Shore {
  jetties?: Box[]
  slipways?: Box[]
}

/** What of the fleet is needed to put boats somewhere. */
interface Lake extends Ground {
  readonly water: Ground
  readonly vehicles: Vehicle[]
  readonly stowed: Map<Vehicle, Stowed>
}

const make = (kind: KindName, colour: number, at: Place): Vehicle => ({
  kind,
  size: KINDS[kind].size,
  ...at,
  speed: 0,
  colour: colour % (KINDS[kind] as Kind).colours.length,
})
/**
 * The boats, their trailers and the cars in front of them, the same in every game.
 * What finds no room is left out.
 */
export function harbour(lake: Lake, world: Shore): Map<Vehicle, Berthed> {
  const all = new Map<Vehicle, Berthed>(),
    { jetties: [jetty, end = jetty] = [], slipways: [ramp] = [] } = world,
    pulled = [...START]
  if (jetty && ramp) {
    const x = ramp[0] + ramp[2] / 2,
      [, y] = ramp
    berths(jetty, end).forEach((afloat, n) => {
      const [kind, colour] = MOORED[n],
        v = make(kind, colour, units(afloat))
      // The edge of a jetty is not quite straight.
      let away = 0
      while (!hasRoom(lake.water, v, v.size)) {
        if ((away += 2) > SLACK) return
        ;[v.x, v.y] = place(v, 2, 0)
      }
      all.set(v, {
        afloat: { x: v.x, y: v.y, angle: v.angle },
        ashore: units([x + STORE.x + n * STORE.step, y + STORE.y, -DOWN]),
      })
    })
    for (const [car, paint, trailer, boat, colour, [a, b, angle]] of YARD)
      pulled.push([car, paint, trailer, boat, colour, [x + a, y + b, angle]])
  }
  for (const [car, paint, kind, boat, colour, at] of pulled) {
    const puller = make(car, paint, units(at)),
      { hitch } = puller.size,
      { eye } = KINDS[kind].size as { eye: number },
      [x, y] = place(puller, hitch! - eye, 0),
      trailer = make(kind, 0, { x, y, angle: puller.angle })
    if (![puller, trailer].every((v) => hasRoom(lake, v, v.size))) continue
    puller.tows = trailer
    all.set(puller, {}).set(trailer, {})
    if (!boat) continue
    const load = make(boat, colour, { x, y, angle: puller.angle })
    all.set(load, {})
    lake.stowed.set(load, {
      trailer,
      slot: 0,
      part: 1,
      up: true,
      ground: { along: 0, across: 0, turn: 0 },
    })
  }
  return all
}
