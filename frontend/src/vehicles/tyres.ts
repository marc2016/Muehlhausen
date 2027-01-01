import type { Kind, KindName } from './kinds'
import type { Drive } from './drive'

/** Where the tyres of a vehicle press on the ground, in units. */
export interface Tyres {
  /** The middle of each tyre to the right of the middle; negative is left. */
  aside: readonly number[]
  /** How wide each tyre is. */
  wide: number
  /** Where the axles are, along the middle; negative is at the rear. */
  axles: readonly number[]
  /** Coarse lugs, as on tractors. */
  lugs?: true
  /** Runners, which leave an even line. */
  smooth?: true
}

const pair = (aside: number) => [-aside, aside]

const TWO_WHEELS = (length: number): Tyres => ({
  aside: [0],
  wide: 1,
  axles: [length * 0.32, -length * 0.32],
})
const HEAVY = { wide: 4, lugs: true as const }

const SEMI_TYRES: Tyres = {
  wide: 3.4,
  aside: pair(8.2),
  axles: [-13.5, -24, -34.5],
}

/** Those that are not like cars. */
const OWN: Partial<Record<KindName, Tyres | null>> = {
  tractor: { ...HEAVY, aside: pair(8), axles: [13, -8] },
  // Twin tyres on each side
  giant: { ...HEAVY, aside: [-15.7, -9.2, 9.2, 15.7], axles: [16, -16] },
  combine: { ...HEAVY, aside: pair(12), axles: [8, -20] },
  chopper: { ...HEAVY, aside: pair(11), axles: [6, -22] },
  beet: { ...HEAVY, aside: pair(12), axles: [14, -20] },
  telehandler: { ...HEAVY, aside: pair(8.7), axles: [14, -14] },
  // They hang on the tractor.
  plough: null,
  harrow: null,
  drill: { ...HEAVY, wide: 3, aside: pair(17.2), axles: [7] },
  mower: null,
  rake: { wide: 2, aside: pair(4.2), axles: [-16] },
  // Lorries, and trailers with three axles at the rear
  lorry: { wide: 3.4, aside: pair(8.2), axles: [32, -14, -24] },
  dumper: { wide: 3.4, aside: pair(8.2), axles: [28, 17, -14, -25] },
  unit: { wide: 3.4, aside: pair(8.2), axles: [16, -11] },
  curtain: SEMI_TYRES,
  container: SEMI_TYRES,
  tank: SEMI_TYRES,
  timber: SEMI_TYRES,
  kart: { wide: 2.4, aside: pair(6.8), axles: [8, -8] },
  bicycle: TWO_WHEELS(28),
  postBike: TWO_WHEELS(34),
  scooter: TWO_WHEELS(28),
  skateboard: { wide: 1, aside: pair(2.4), axles: [6, -6] },
  skates: { wide: 1, aside: pair(2.3), axles: [2, -2] },
  barrow: { wide: 1.4, aside: [0], axles: [16] },
  forklift: { wide: 3, aside: pair(7.1), axles: [5, -8.5] },
  heavyForklift: { wide: 4, aside: pair(11.2), axles: [14.5, -11.5] },
  palletJack: { wide: 1.4, aside: pair(3.7), axles: [7.5] },
  // The runners of a sled
  sled: { smooth: true, wide: 1, aside: pair(3.8), axles: [2, -6] },
  // In the snow it has runners.
  landau: { smooth: true, wide: 1.4, aside: pair(10.2), axles: [-42, -8] },
  prairie: { wide: 1.6, aside: pair(12.4), axles: [-46, -4] },
  gig: { wide: 1.6, aside: pair(12.4), axles: [-23] },
  // It stands on skids.
  policeHelicopter: null,
  rescueHelicopter: null,
  sleigh: null,
}

const known = new Map<KindName, Tyres | null>()

/** The tyres of a kind of vehicle, or null if none touch the ground. */
export function tyresOf(
  name: KindName,
  { size, boat }: Pick<Kind, 'size' | 'boat'>,
): Tyres | null {
  let tyres = known.get(name)
  if (tyres === undefined) {
    const own = OWN[name]
    known.set(
      name,
      (tyres = own ?? (boat || own === null ? null : usual(size))),
    )
  }
  return tyres
}

export function usual({
  length,
  width,
  eye,
}: Pick<Drive, 'length' | 'width' | 'eye'>): Tyres {
  const aside = pair(Math.min(9.5, width / 2 - 2.4))
  // A trailer turns around its axle, which is its middle.
  if (eye) return { aside, wide: 3, axles: [0] }
  return {
    aside,
    wide: length > 50 ? 3 : 2.4,
    axles: [length * 0.31, -length * 0.31],
  }
}
