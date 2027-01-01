import type { Brew } from '../brew/beer'
import { type CampSaved, MOST_WOOD, newCamp } from '../camp/camp'
import { type Game, LATEST_GULLIES, MOST_WORMS } from './game'
import type { Carrier } from './freight'
import { GOODS, newShop, type ShopSaved } from './goods'
import { EMPTY } from './hunger'
import { rocketsOf } from './rockets'

/**
 * Puts two copies of a game together that went on apart, so that neither loses anything.
 * `base` is the copy both began with, or null if nobody knows it any more.
 */
interface Copies<T> {
  mine: T
  theirs: T
  base: T | null
}
type Counts = Partial<Record<string, number>>

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Without a base: is mine the newer copy? With one, that does not matter. */
type Newer = boolean | null

/** What only one can win: the one who changed it, or else the newer copy. */
const pick = <T>({ mine, theirs, base }: Copies<T>, newer: Newer): T =>
  (newer ?? !same(mine, base)) ? mine : theirs

/** A number that goes up and down: both changes count. */
const count = ({ mine, theirs, base }: Copies<number>) =>
  base === null ? Math.max(mine, theirs) : Math.max(0, theirs + mine - base)

function counts<T extends Counts>({
  mine,
  theirs,
  base,
}: Copies<T | undefined>): T | undefined {
  if (!mine || !theirs) return mine ?? theirs
  return Object.fromEntries(
    Object.keys({ ...theirs, ...mine }).map((name) => [
      name,
      count({
        mine: mine[name] ?? 0,
        theirs: theirs[name] ?? 0,
        base: base === null ? null : (base?.[name] ?? 0),
      }),
    ]),
  ) as T
}

/** What was found stays found, unless the player went back to an old game elsewhere. */
export const mergeFinds = ({ mine, theirs, base }: Copies<number[]>) => [
  ...new Set([...theirs, ...mine.filter((n) => !base?.includes(n))]),
]

/** The number of an errand says which one comes next, so the same one counts once. */
export const mergeDone = ({ mine, theirs, base }: Copies<number[]>) =>
  mine.map((n, i) =>
    base && n <= base[i] ? theirs[i] : Math.max(n, theirs[i]),
  )

/** Like an errand, a treasure in the same place is dug up only once. */
function mergeTreasures({
  mine,
  theirs,
  base,
}: Copies<number[] | undefined>): number[] | undefined {
  if (!mine || !theirs) return mine ?? theirs
  return mergeDone({ mine, theirs, base: base ?? null })
}

function mergeWorms({
  mine,
  theirs,
  base,
}: Copies<number | undefined>): number | undefined {
  if (mine === undefined || theirs === undefined) return mine ?? theirs
  return Math.min(
    MOST_WORMS,
    count({ mine, theirs, base: base === null ? null : (base ?? 0) }),
  )
}

function mergeRockets({
  mine,
  theirs,
  base,
}: Copies<number | undefined>): number | undefined {
  if (mine === undefined && theirs === undefined) return undefined
  const all = (rockets?: number) => rocketsOf({ rockets })
  // Both began with the same present, so it is there only once.
  return count({
    mine: all(mine),
    theirs: all(theirs),
    base: base === null ? null : all(base),
  })
}

/** Time passed and food eaten on either device both count. */
function mergeHunger({
  mine,
  theirs,
  base,
}: Copies<number | undefined>): number | undefined {
  if (mine === undefined || theirs === undefined) return mine ?? theirs
  return Math.min(
    EMPTY,
    count({ mine, theirs, base: base === null ? null : (base ?? 0) }),
  )
}

function mergeErrands(
  { mine, theirs, base }: Copies<Game['errands']>,
  newer: Newer,
): Game['errands'] {
  const done = mergeDone({
      mine: mine.done,
      theirs: theirs.done,
      base: base && base.done,
    }),
    active = pick(
      {
        mine: mine.active,
        theirs: theirs.active,
        base: base && base.active,
      },
      newer,
    ),
    from = active === mine.active ? mine : theirs
  return {
    done,
    // Nobody carries on with what was delivered on the other device.
    active:
      active !== null && done[active] === from.done[active] ? active : null,
  }
}

function mergeCamp(
  { mine, theirs, base }: Copies<CampSaved | undefined>,
  newer: Newer,
): CampSaved | undefined {
  if (!mine || !theirs) return mine ?? theirs
  const start = base === null ? null : (base ?? newCamp()),
    tent = (camp: CampSaved) => ({ ...camp, wood: 0 })
  return {
    ...pick(
      {
        mine: tent(mine),
        theirs: tent(theirs),
        base: start && tent(start),
      },
      newer,
    ),
    wood: Math.min(
      MOST_WOOD,
      count({
        mine: mine.wood,
        theirs: theirs.wood,
        base: start && start.wood,
      }),
    ),
  }
}

function mergeShop({
  mine,
  theirs,
  base,
}: Copies<ShopSaved | undefined>): ShopSaved | undefined {
  if (!mine || !theirs) return mine ?? theirs
  const start = base === null ? null : (base ?? newShop()),
    /** What both did since is there only once, so it is also paid only once. */
    twice = <T>(a: readonly T[], b: readonly T[], before: readonly T[] = []) =>
      start ? a.filter((one) => b.includes(one) && !before.includes(one)) : [],
    taken = ({ day, taken = [] }: ShopSaved, on?: number) =>
      day === on ? taken : [],
    day = Math.max(mine.day ?? -1, theirs.day ?? -1),
    spent = count({
      mine: mine.spent,
      theirs: theirs.spent,
      base: start && start.spent,
    }),
    bottles = count({
      mine: mine.bottles,
      theirs: theirs.bottles,
      base: start && start.bottles,
    })
  const sum = (name: 'sold' | 'market' | 'tickets') =>
    (mine[name] === undefined && theirs[name] === undefined
      ? {}
      : {
          [name]: count({
            mine: mine[name] ?? 0,
            theirs: theirs[name] ?? 0,
            base: start && (start[name] ?? 0),
          }),
        }) as Partial<ShopSaved>
  return {
    ...sum('sold'),
    ...sum('market'),
    ...sum('tickets'),
    spent: twice(mine.gear, theirs.gear, start?.gear).reduce(
      (sum, name) => sum - GOODS[name][0],
      spent,
    ),
    gear: [
      ...new Set([
        ...theirs.gear,
        ...mine.gear.filter((name) => !start?.gear.includes(name)),
      ]),
    ],
    bottles:
      bottles -
      twice(
        taken(mine, day),
        taken(theirs, day),
        start ? taken(start, day) : [],
      ).length,
    ...(day >= 0 && {
      day,
      taken: [...new Set([...taken(theirs, day), ...taken(mine, day)])],
    }),
  }
}

/** Each horse is where it was taken last. */
function mergeHorses(
  { mine, theirs, base }: Copies<Game['horses']>,
  newer: Newer,
): Game['horses'] {
  if (!mine && !theirs) return undefined
  const all = Object.keys({ ...theirs, ...mine }).map(
    (id) =>
      [
        id,
        pick(
          { mine: mine?.[id], theirs: theirs?.[id], base: base?.[id] },
          newer,
        ),
      ] as const,
  )
  return Object.fromEntries(all.filter(([, place]) => place))
}

/** What went into a trailer left the bag, so both are counted in the same way. */
function mergeFreight({
  mine,
  theirs,
  base,
}: Copies<Game['freight']>): Game['freight'] {
  if (!mine || !theirs) return mine ?? theirs
  return Object.fromEntries(
    (Object.keys({ ...theirs, ...mine }) as Carrier[]).map((name) => [
      name,
      counts({
        mine: mine[name] ?? {},
        theirs: theirs[name] ?? {},
        base: base === null ? null : (base?.[name] ?? {}),
      }),
    ]),
  )
}

/** The same gully freed on both devices counts once. */
function mergeGullies({
  mine,
  theirs,
  base,
}: Copies<Game['gullies']>): Game['gullies'] {
  if (!mine || !theirs) return mine ?? theirs
  const start = base === null ? null : (base ?? { freed: 0, last: [] }),
    twice = start
      ? mine.last.filter(
          (id) => theirs.last.includes(id) && !start.last.includes(id),
        ).length
      : 0
  return {
    freed:
      count({
        mine: mine.freed,
        theirs: theirs.freed,
        base: start && start.freed,
      }) - twice,
    last: [...new Set([...theirs.last, ...mine.last])]
      .sort((a, b) => a - b)
      .slice(-LATEST_GULLIES),
  }
}

/** What was found on either device is found, and nobody flies longer with two. */
function mergePresents({
  mine,
  theirs,
}: Copies<Game['presents']>): Game['presents'] {
  if (!mine || !theirs) return mine ?? theirs
  if (mine.year !== theirs.year) return mine.year > theirs.year ? mine : theirs
  return {
    year: mine.year,
    found: [...new Set([...theirs.found, ...mine.found])],
    flown: Math.max(mine.flown, theirs.flown),
  }
}

/** A cask that was emptied on either device stays gone. */
function mergeBrews({
  mine = [],
  theirs = [],
  base,
}: Copies<Game['brews']>): Game['brews'] {
  const has = (list: readonly Brew[], id: number) =>
      list.some((brew) => brew.id === id),
    all = [...theirs, ...mine.filter(({ id }) => !has(theirs, id))].filter(
      ({ id }) => !has(base ?? [], id) || (has(mine, id) && has(theirs, id)),
    )
  return all.length ? all.sort((a, b) => a.id - b.id) : undefined
}

/** The later day counts; on the same day what was done on either device is done. */
function mergeYard({ mine, theirs }: Copies<Game['yard']>): Game['yard'] {
  if (!mine || !theirs) return mine ?? theirs
  if (mine.day !== theirs.day) return mine.day > theirs.day ? mine : theirs
  const both = (name: 'fed' | 'milked' | 'eggs') => [
    ...new Set([...theirs[name], ...mine[name]]),
  ]
  return {
    day: mine.day,
    fed: both('fed'),
    milked: both('milked'),
    eggs: both('eggs'),
    ...((mine.hens || theirs.hens) && { hens: true as const }),
    ...((mine.work || theirs.work) && {
      work: [...new Set([...(theirs.work ?? []), ...(mine.work ?? [])])],
    }),
  }
}

/** In each row what was sown last counts; what either device did for it is done. */
function mergePatch({ mine, theirs }: Copies<Game['patch']>): Game['patch'] {
  if (!mine || !theirs) return mine ?? theirs
  return theirs.map((other, n) => {
    const own = mine[n]
    if (!own || !other) return own ?? other
    if (own.sown !== other.sown) return own.sown > other.sown ? own : other
    return {
      sown: own.sown,
      watered: [...new Set([...other.watered, ...own.watered])],
      ...((own.reaped || other.reaped) && { reaped: true as const }),
    }
  })
}

type Rules = {
  [K in keyof Required<Game>]: (
    copies: Copies<Game[K]>,
    newer: Newer,
  ) => Game[K]
}

/** Each part of a saved game needs a rule here. */
const RULES: Rules = {
  revision: ({ mine, theirs }) => Math.max(mine, theirs) + 1,
  devices: ({ theirs }) => theirs,
  place: pick,
  device: pick,
  finds: mergeFinds,
  errands: mergeErrands,
  catches: counts,
  pantry: counts,
  supplies: counts,
  camp: mergeCamp,
  shop: mergeShop,
  // The server only counts up, so the higher number is the later one.
  gifts: ({ mine, theirs }) =>
    mine === undefined ? theirs : Math.max(mine, theirs ?? 0),
  treasures: mergeTreasures,
  worms: mergeWorms,
  rockets: mergeRockets,
  presents: mergePresents,
  gullies: mergeGullies,
  reports: mergeGullies,
  jobs: counts,
  horses: mergeHorses,
  freight: mergeFreight,
  flowers: counts,
  bouquet: pick,
  brews: mergeBrews,
  yard: mergeYard,
  dive: ({ mine, theirs }) =>
    mine || theirs
      ? [...new Set([...(theirs ?? []), ...(mine ?? [])])]
      : undefined,
  poems: ({ mine, theirs }) =>
    mine || theirs
      ? [...new Set([...(theirs ?? []), ...(mine ?? [])])]
      : undefined,
  patch: mergePatch,
  hunger: mergeHunger,
  sober: ({ mine, theirs }) =>
    mine === undefined ? theirs : Math.max(mine, theirs ?? 0),
}

/** Does this version of the game know what this part of a saved game means? */
export const isKnown = (part: string) => Object.hasOwn(RULES, part)

export function mergeGames({ mine, theirs, base }: Copies<Game>): Game {
  const newer = base ? null : mine.revision >= theirs.revision,
    merge = <K extends keyof Game>(part: K) => {
      const rule: Rules[K] = RULES[part]
      return rule(
        {
          mine: mine[part],
          theirs: theirs[part],
          base: base && base[part],
        },
        newer,
      )
    },
    parts = (Object.keys(RULES) as (keyof Game)[])
      .map((part) => [part, merge(part)] as const)
      .filter(([, value]) => value !== undefined)
  // What only a newer version of the game knows stays as it is on the server.
  return { ...theirs, ...Object.fromEntries(parts) }
}
