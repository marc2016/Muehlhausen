import type { Kind, KindName } from './kinds'
import type { Model } from './model'

/** Tyres beside each other. */
export interface Axle {
  /** Where it is along the middle, in units; negative is at the rear. */
  at: number
  /** The middle of each tyre to the right of the middle; negative is left. */
  aside: readonly number[]
  /** How wide each tyre is. */
  wide: number
}

/** Where the tyres of a vehicle press on the ground. */
export interface Tyres {
  /** From the front to the rear. */
  axles: readonly Axle[]
  /** How long what is drawn is, see `lead`. */
  length: number
  /** Where along the middle the picture with the tyres is, if horses are before it. */
  body: number
  /** Coarse lugs, as on tractors. */
  lugs?: true
  /** Runners, which leave an even line. */
  smooth?: true
}

type Own = Pick<Tyres, 'axles' | 'smooth'>

const pair = (aside: number) => [-aside, aside]
const two = (aside: readonly number[], wide: number, ...at: number[]): Own => ({
  axles: at.map((one) => ({ at: one, aside, wide })),
})

const LUGS = new Set<KindName>([
  'tractor',
  'giant',
  'combine',
  'chopper',
  'beet',
  'telehandler',
  'drill',
])

/** Those whose tyres cannot be found in the model, or that leave other tracks. */
const OWN: Partial<Record<KindName, Own | null>> = {
  // They hang on the tractor.
  plough: null,
  harrow: null,
  mower: null,
  // Its press wheels at the rear are as wide as all of it.
  drill: two(pair(17.2), 3, 7),
  // Hoses hang down at its rear.
  slurry: two(pair(9.5), 3, 3, -11),
  rake: two(pair(4.2), 2, -16),
  bicycle: two([0], 1, 8.5, -8.5),
  postBike: two([0], 1, 8.5, -8.5),
  skates: two(pair(2.3), 1, 2, -2),
  // Only on the ice
  iceskates: null,
  barrow: two([0], 1.4, 13),
  // The runners of a sled
  sled: { smooth: true, ...two(pair(3.8), 1, 5, -8.5) },
  // In the snow it has runners.
  landau: { smooth: true, ...two(pair(10.2), 1.4, 3, -53) },
  prairie: two(pair(12.4), 1.6, -4, -46),
  gig: two(pair(12.4), 1.6, -23),
  // It stands on skids.
  policeHelicopter: null,
  rescueHelicopter: null,
  sleigh: null,
}

const known = new Map<KindName, Tyres | null>()

/** The tyres of a kind of vehicle, or null if none touch the ground. */
export function tyresOf(
  name: KindName,
  { size, boat, empty, team }: Pick<Kind, 'size' | 'boat' | 'empty' | 'team'>,
): Tyres | null {
  let tyres = known.get(name)
  if (tyres === undefined) {
    const own = boat ? null : OWN[name],
      found = own === undefined ? { axles: axlesOf(empty) } : own
    tyres = found?.axles.length
      ? {
          ...found,
          length: team ? size.length : empty.length,
          body: team?.body ?? 0,
          ...(LUGS.has(name) && { lugs: true }),
        }
      : null
    known.set(name, tyres)
  }
  return tyres
}

const RUBBER = new Set(['tyre', 'mud', 'wheel'])
/** The cells of a model are so large, in units. */
const CELL = 0.5

/** Finds the tyres in the lowest cells of a model. */
export function axlesOf({ length, width, at }: Model): Axle[] {
  const rows = new Map<number, Set<number>>()
  for (let u = Math.floor(-length); u <= length; u++)
    for (let v = Math.floor(-width); v <= width; v++) {
      const x = (u + 0.5) * CELL,
        y = (v + 0.5) * CELL
      if (!RUBBER.has(at(x, y, CELL / 2) ?? '')) continue
      const row = rows.get(u)
      if (row) row.add(v)
      else rows.set(u, new Set([v]))
    }
  const all = runs(rows.keys()).map(([from, to]) => {
      const beside = new Set<number>()
      for (let u = from; u < to; u++)
        for (const v of rows.get(u)!) beside.add(v)
      return {
        at: ((from + to) / 2) * CELL,
        tyres: runs(beside).map(([a, b]) => ({
          aside: ((a + b) / 2) * CELL,
          wide: (b - a) * CELL,
        })),
      }
    }),
    most = Math.max(
      0,
      ...all.flatMap(({ tyres }) => tyres.map(({ aside }) => Math.abs(aside))),
    )
  return all
    .map(({ at, tyres }) => {
      // The small wheel below a drawbar and hoses that hang down leave nothing.
      const outer = tyres.filter(({ aside }) => Math.abs(aside) >= most / 2)
      return {
        at,
        aside: outer.map(({ aside }) => aside),
        // The edges of a tyre are round.
        wide: Math.max(1, ...outer.map(({ wide }) => wide - 1)),
      }
    })
    .filter(({ aside }) => aside.length)
    .toReversed()
}

/** Whole numbers that follow each other, each as the first and the one after the last. */
function runs(numbers: Iterable<number>): [from: number, to: number][] {
  const out: [number, number][] = []
  for (const n of [...numbers].toSorted((a, b) => a - b)) {
    const last = out.at(-1)
    if (last?.[1] === n) last[1]++
    else out.push([n, n + 1])
  }
  return out
}
