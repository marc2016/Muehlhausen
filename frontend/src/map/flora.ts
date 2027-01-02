import { BED } from '../farm/rows'
import { ofYear, hash, noise, type YearSeason } from './art'
import type { TreeKind } from './foliage'
import { islandPlants } from './islands'
import { CHUNK, CROPS, type GameMap, M } from './map'
import { type PlantName, VARIANTS, WOODY } from './plants'

// Decides what grows where. Everything follows from the place alone, so that all players
// see the same plants without any of them being stored.

export interface Plant {
  name: PlantName
  /** Which of its pictures. */
  v: number
  /** Its foot in units. */
  x: number
  y: number
}

export type Habitat =
  'bed' | 'lawn' | 'meadow' | 'verge' | 'margin' | 'bank' | 'wood'

type Mix = [PlantName, number][]

/** How much of the ground is covered, and with what in which season. */
const GROWS: Record<Habitat, { cover: number } & Record<YearSeason, Mix>> = {
  // Beds of the gardens
  bed: {
    cover: 1,
    fruehling: [
      ['tulip', 5],
      ['daffodil', 3],
      ['hyacinth', 3],
      ['forgetmenot', 2.5],
      ['hosta', 2],
    ],
    sommer: [
      ['lavender', 3],
      ['phlox', 3],
      ['delphinium', 2],
      ['marguerite', 3],
      ['coneflower', 2.5],
      ['hosta', 2],
      ['sunflower', 0.7],
    ],
    herbst: [
      ['aster', 3],
      ['dahlia', 3],
      ['stonecrop', 3],
      ['plume', 2],
      ['coneflower', 1],
      ['hosta', 1],
    ],
    winter: [
      ['stalks', 4],
      ['plume', 3],
      ['grass', 1],
      ['christmasrose', 1.5],
      ['snowdrop', 1.5],
    ],
  },
  // Lawns of the gardens are mown.
  lawn: {
    cover: 0.2,
    fruehling: [
      ['daisy', 5],
      ['dandelion', 3],
      ['daffodil', 2],
      ['grass', 1],
    ],
    sommer: [
      ['daisy', 5],
      ['clover', 4],
      ['grass', 1],
    ],
    herbst: [
      ['grass', 2],
      ['mushrooms', 0.4],
      ['daisy', 1],
    ],
    winter: [
      ['grass', 5],
      ['snowdrop', 1],
    ],
  },
  meadow: {
    cover: 0.55,
    fruehling: [
      ['grass', 6],
      ['dandelion', 3],
      ['buttercup', 3],
      ['tallgrass', 2],
      ['cowparsley', 1.5],
      ['clover', 1],
    ],
    sommer: [
      ['tallgrass', 5],
      ['grass', 4],
      ['knapweed', 2],
      ['buttercup', 1.5],
      ['clover', 1.5],
      ['yarrow', 1.5],
      ['camomile', 1],
    ],
    herbst: [
      ['tallgrass', 5],
      ['grass', 5],
      ['aster', 1],
      ['yarrow', 1],
      ['stalks', 1],
    ],
    winter: [
      ['grass', 4],
      ['tallgrass', 4],
      ['stalks', 2],
    ],
  },
  // Along streets and ways
  verge: {
    cover: 0.42,
    fruehling: [
      ['grass', 5],
      ['dandelion', 3],
      ['cowparsley', 3],
      ['nettle', 1],
    ],
    sommer: [
      ['tallgrass', 4],
      ['grass', 4],
      ['chicory', 2],
      ['yarrow', 2],
      ['poppy', 1],
      ['nettle', 1],
    ],
    herbst: [
      ['tallgrass', 4],
      ['grass', 4],
      ['goldenrod', 1.5],
      ['nettle', 1],
      ['stalks', 1],
    ],
    winter: [
      ['grass', 4],
      ['tallgrass', 3],
      ['stalks', 2],
    ],
  },
  // Between a field and what lies beside it
  margin: {
    cover: 0.62,
    fruehling: [
      ['tallgrass', 4],
      ['grass', 3],
      ['cowparsley', 3],
      ['camomile', 1],
      ['hawthorn', 0.12],
      ['dogrose', 0.12],
    ],
    sommer: [
      ['poppy', 4],
      ['cornflower', 3],
      ['camomile', 3],
      ['tallgrass', 5],
      ['hawthorn', 0.12],
      ['dogrose', 0.12],
    ],
    herbst: [
      ['tallgrass', 6],
      ['goldenrod', 1],
      ['stalks', 2],
      ['hawthorn', 0.12],
      ['dogrose', 0.12],
    ],
    winter: [
      ['tallgrass', 5],
      ['stalks', 3],
      ['hawthorn', 0.12],
      ['dogrose', 0.12],
    ],
  },
  bank: {
    cover: 0.5,
    fruehling: [
      ['sedge', 5],
      ['marigold', 4],
      ['nettle', 1],
      ['grass', 2],
    ],
    sommer: [
      ['sedge', 5],
      ['loosestrife', 4],
      ['nettle', 1.5],
      ['tallgrass', 2],
    ],
    herbst: [
      ['sedge', 6],
      ['nettle', 1],
      ['stalks', 2],
    ],
    winter: [
      ['sedge', 6],
      ['stalks', 2],
    ],
  },
  wood: {
    cover: 0.5,
    fruehling: [
      ['anemone', 6],
      ['fern', 3],
      ['grass', 2],
      ['bramble', 0.7],
      ['log', 0.12],
      ['stump', 0.18],
    ],
    sommer: [
      ['fern', 6],
      ['grass', 3],
      ['nettle', 1],
      ['bramble', 0.9],
      ['log', 0.12],
      ['stump', 0.18],
    ],
    herbst: [
      ['fern', 5],
      ['mushrooms', 2],
      ['grass', 3],
      ['bramble', 0.9],
      ['log', 0.12],
      ['stump', 0.18],
    ],
    winter: [
      ['fern', 3],
      ['grass', 3],
      ['stalks', 1],
      ['snowdrop', 1],
      ['bramble', 0.9],
      ['log', 0.12],
      ['stump', 0.18],
    ],
  },
}

/** What grows below the windows, where the taller plants would hide them. */
const LOW: Record<YearSeason, Mix> = {
  fruehling: [
    ['tulip', 4],
    ['hyacinth', 3],
    ['forgetmenot', 3],
    ['hosta', 2],
  ],
  sommer: [
    ['lavender', 4],
    ['marguerite', 3],
    ['hosta', 3],
  ],
  herbst: [
    ['stonecrop', 4],
    ['aster', 3],
    ['hosta', 2],
  ],
  winter: [
    ['grass', 2],
    ['stalks', 1],
    ['christmasrose', 1],
    ['snowdrop', 1],
  ],
}
const LOW_SHRUBS: Mix = [
  ['boxball', 3],
  ['rose', 3],
]

/** Shrubs keep their place in every season, so they are chosen before all else. */
const SHRUBS: Partial<Record<Habitat, Mix>> = {
  bed: [
    ['rhododendron', 3],
    ['rose', 3],
    ['boxball', 2.5],
    ['forsythia', 2],
    ['lilac', 1.5],
    ['currant', 2],
  ],
  meadow: [
    ['hawthorn', 3],
    ['dogrose', 3],
    ['elder', 1],
    ['bush', 1],
  ],
  margin: [
    ['hawthorn', 3],
    ['dogrose', 2],
    ['hazel', 2],
    ['elder', 1],
  ],
  wood: [
    ['hazel', 3],
    ['elder', 2],
    ['hawthorn', 1],
  ],
  bank: [
    ['elder', 1],
    ['hazel', 1],
  ],
}
const SHRUBBY: Partial<Record<Habitat, number>> = {
  bed: 0.17,
  meadow: 0.007,
  margin: 0.035,
  wood: 0.03,
  bank: 0.012,
}

/** Outside of the beds */
const SHRUBBIEST = Math.max(
  ...Object.entries(SHRUBBY).map(([place, share]) =>
    place === 'bed' ? 0 : share,
  ),
)

/** Units between two places where something may grow. */
const STEP = 11

/** One of a mix by the shares of its parts; `r` is from 0 to 1. */
export function choose<T>(
  mix: readonly (readonly [T, number])[],
  r: number,
): T {
  let left = r * mix.reduce((sum, [, share]) => sum + share, 0)
  for (const [one, share] of mix) if ((left -= share) < 0) return one
  return mix[0][0]
}

/** From 0 to 1; neighbours have similar values, so that a kind grows in groups. */
const drift = (x: number, y: number, size: number, s: number, loose: number) =>
  (noise(x, y, size, s) * 4 + hash(x, y, s + 1) * loose) % 1

/** Where players grow their vegetables nothing grows by itself, and no shrub beside it. */
const inPatch = (at: { x: number; y: number }, x: number, y: number) =>
  Math.abs(x - at.x) < BED.w / 2 + 8 && y > at.y - 4 && y < at.y + BED.h + 10

export function habitat(map: GameMap, x: number, y: number): Habitat | null {
  const cover = map.cover(x, y)
  if (!['grass', 'meadow', 'forest'].includes(cover)) return null
  if (map.patch && inPatch(map.patch, x, y)) return null
  const water = map.water(x, y),
    street = map.paved(x, y),
    way = Math.min(map.walk(x, y), map.dirt(x, y))
  if (water < 3 || street < 4 || way < 4) return null
  if (water < 22) return 'bank'
  if (cover === 'forest') return 'wood'
  if (map.homely(x / M, y / M)) {
    if (map.beds.hides(x, y)) return null
    return map.beds.bed(x, y) ? 'bed' : 'lawn'
  }
  if (map.beds.near(x, y) && map.beds.bed(x, y)) return 'bed'
  for (const [dx, dy] of [
    [14, 0],
    [-14, 0],
    [0, 14],
    [0, -14],
  ])
    if (map.cover(x + dx, y + dy) in CROPS) return 'margin'
  return street < 26 || way < 16
    ? 'verge'
    : cover === 'meadow'
      ? 'meadow'
      : 'verge'
}

/** The plant for a place in a bed; several of one kind stand together. */
function inBed(map: GameMap, x: number, y: number) {
  const mixes = map.beds.bed(x, y) === 'wall' ? LOW : GROWS.bed
  return choose(mixes[ofYear(map.season)], drift(x, y, 26, 114, 0.12))
}

/** What grows on one piece of ground, from north to south, or only the `shrubs`. */
export function plantsOn(
  map: GameMap,
  cx: number,
  cy: number,
  shrubs = false,
): Plant[] {
  const out: Plant[] = [],
    ox = cx * CHUNK,
    oy = cy * CHUNK,
    onRails = map.railsNear(ox, oy, CHUNK, CHUNK)
  for (let v = Math.ceil(oy / STEP); v * STEP < oy + CHUNK; v++)
    for (let u = Math.ceil(ox / STEP); u * STEP < ox + CHUNK; u++) {
      const x = u * STEP + Math.floor(hash(u, v, 101) * STEP),
        y = v * STEP + Math.floor(hash(u, v, 102) * STEP),
        luck = hash(u, v, 103)
      if (!shrubs && map.beds.near(x, y)) {
        // Beds are planted more densely than anything grows by itself.
        const a = u * STEP + Math.floor(hash(u, v, 115) * STEP),
          b = v * STEP + Math.floor(hash(u, v, 116) * STEP)
        if (
          Math.abs(a - x) + Math.abs(b - y) > 4 &&
          habitat(map, a, b) === 'bed' &&
          !map.blocked(a, b)
        )
          out.push({
            name: inBed(map, a, b),
            v: Math.floor(hash(u, v, 117) * VARIANTS),
            x: a,
            y: b,
          })
      }
      if (shrubs && luck >= (map.beds.near(x, y) ? SHRUBBY.bed! : SHRUBBIEST))
        continue
      const place = habitat(map, x, y)
      if (
        !place ||
        onRails(x, y) ||
        map.blocked(x, y) ||
        (place !== 'bed' && map.blocked(x, y - 5))
      )
        continue
      const grows = GROWS[place],
        shrub = SHRUBBY[place]
      let name: PlantName
      if (shrub && luck < shrub) {
        // A shrub needs room and must not hide what lies beside a way.
        if (
          place !== 'bed' &&
          ([-14, 0, 14].some(
            (d) => map.blocked(x + d, y) || map.blocked(x + d, y - 12),
          ) ||
            map.paved(x, y) < 24 ||
            map.dirt(x, y) < 18)
        )
          continue
        name = choose(
          map.beds.bed(x, y) === 'wall' ? LOW_SHRUBS : SHRUBS[place]!,
          hash(u, v, 104),
        )
      } else if (shrubs) continue
      else {
        // Dense in some places and open in others
        const open = noise(x, y, 70, 105) + (noise(x, y, 22, 106) - 0.5) * 0.7
        if (
          place !== 'bed' &&
          hash(u, v, 107) >
            grows.cover *
              Math.max(
                place === 'lawn' ? 0.6 : 0.1,
                Math.min(2, open * 3 - 0.5),
              )
        )
          continue
        name =
          place === 'bed'
            ? inBed(map, x, y)
            : choose(grows[ofYear(map.season)], drift(x, y, 60, 108, 0.45))
      }
      if (WOODY.has(name) && luck >= (shrub ?? 0) && map.dirt(x, y) < 14)
        continue
      out.push({ name, v: Math.floor(hash(u, v, 109) * VARIANTS), x, y })
    }
  const planted = islandPlants(map, cx, cy, shrubs)
  return planted.length ? [...out, ...planted].sort((a, b) => a.y - b.y) : out
}

const TREES: Record<
  'water' | 'wood' | 'garden' | 'street' | 'open',
  [TreeKind, number][]
> = {
  water: [
    ['alder', 6],
    ['ash', 3],
    ['birch', 1],
  ],
  wood: [
    ['beech', 4],
    ['oak', 3],
    ['maple', 1],
    ['ash', 1],
    ['birch', 1],
  ],
  garden: [
    ['fruit', 5],
    ['birch', 1.5],
    ['maple', 2],
    ['lime', 0.7],
  ],
  street: [
    ['lime', 4],
    ['maple', 2],
    ['chestnut', 2],
  ],
  open: [
    ['oak', 4],
    ['ash', 2],
    ['maple', 1],
    ['poplar', 1.5],
    ['birch', 1],
    ['lime', 1],
  ],
}

/** Which kind of tree stands at a place, in metres. */
export function treeAt(map: GameMap, x: number, y: number): TreeKind {
  const X = x * M,
    Y = y * M,
    where =
      map.edge(0, X, Y) < 38
        ? 'water'
        : map.cover(X, Y) === 'forest'
          ? 'wood'
          : map.homely(x, y)
            ? 'garden'
            : map.edge(1, X, Y) < 40
              ? 'street'
              : 'open'
  // Trees of a row or a group are mostly of one kind; woods and gardens are mixed.
  const mixed = where === 'wood' || where === 'garden'
  return choose(TREES[where], drift(x, y, 45, 111, mixed ? 1 : 0.2))
}

/** Pines stand between the spruces of the woods, but not in gardens. */
export const isPine = (map: GameMap, x: number, y: number) =>
  !map.homely(x, y) && drift(x, y, 30, 113, 0.6) < 0.35
