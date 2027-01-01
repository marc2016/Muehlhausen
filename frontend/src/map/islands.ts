import { hash, noise, ofYear, type YearSeason } from './art'
import type { Plant } from './flora'
import { CHUNK, type GameMap, M } from './map'
import { type PlantName, VARIANTS } from './plants'

// Traffic islands with beds, and a paved passage between them for those who cross the street.

export interface Island {
  /** x0, y0, x1 and y1 in metres; the kerb of the island lies within. */
  box: [number, number, number, number]
  /** From where to where the passage leads across it. */
  passage: [number, number]
}

/** Units from the street to the earth, past the kerb stones. */
const KERB = 2.4
/** Units between two plants. */
const STEP = 7

const MIX: Record<YearSeason, PlantName[]> = {
  fruehling: ['tulip', 'forgetmenot', 'daffodil', 'hyacinth'],
  sommer: ['lavender', 'marguerite', 'lavender', 'phlox'],
  herbst: ['stonecrop', 'aster', 'grass', 'stonecrop'],
  winter: ['grass', 'christmasrose', 'stalks', 'christmasrose'],
}

/** Clinker of the passage: mortar, two reds and the pale stones of its edge. */
export const CLINKER = ['#7c5a4e', '#a5604a', '#b87058', '#8f5040', '#d0c8b8']
export const SNOWY_CLINKER = [
  '#b9a9ac',
  '#cfb9b5',
  '#dccbc8',
  '#c2aba8',
  '#f2f6fb',
]

/** What covers an island here; `street` is how far the street is. All in units. */
export function onIsland(
  { box: [x0, y0, x1, y1], passage: [from, to] }: Island,
  x: number,
  y: number,
  street: number,
): 'bed' | 'passage' | 'edging' | null {
  if (x < x0 * M || x >= x1 * M || y < y0 * M || y >= y1 * M || street < KERB)
    return null
  const inside = Math.min(y - from * M, to * M - y)
  return inside < 0 ? 'bed' : inside < 1.5 ? 'edging' : 'passage'
}

/** Which tone of the clinker a pixel has: bricks in a herringbone pattern. */
export function clinkerAt(X: number, Y: number) {
  const a = Math.floor(X / 4),
    b = Math.floor(Y / 4),
    // Each brick covers two cells, either side by side or one below the other.
    n = (((a - b) % 4) + 4) % 4,
    flat = n < 2,
    u = (X % 4) + (n === 1 ? 4 : 0),
    v = (Y % 4) + (n === 2 ? 4 : 0),
    own = hash(n === 1 ? a - 1 : a, n === 2 ? b - 1 : b, 151)
  if (flat ? u === 0 || v === 0 : X % 4 === 0 || v === 0) return 0
  return own < 0.25 ? 3 : own > 0.65 ? 2 : 1
}

/** What grows on the islands within a piece of ground, from north to south. */
export function islandPlants(
  map: GameMap,
  cx: number,
  cy: number,
  shrubs: boolean,
): Plant[] {
  const out: Plant[] = [],
    ox = cx * CHUNK,
    oy = cy * CHUNK
  for (const island of map.world.islands ?? []) {
    const [x0, y0, x1, y1] = island.box.map((v) => v * M)
    for (
      let v = Math.ceil(Math.max(oy, y0) / STEP);
      v * STEP < Math.min(oy + CHUNK, y1);
      v++
    )
      for (
        let u = Math.ceil(Math.max(ox, x0) / STEP);
        u * STEP < Math.min(ox + CHUNK, x1);
        u++
      ) {
        const x = u * STEP + Math.floor(hash(u, v, 152) * 4),
          y = v * STEP + Math.floor(hash(u, v, 153) * 4),
          street = map.paved(x, y)
        // Nothing hangs over the street or the passage.
        if (
          street < 5 ||
          onIsland(island, x, y, street) !== 'bed' ||
          onIsland(island, x, y - 6, street) !== 'bed' ||
          map.blocked(x, y)
        )
          continue
        // Low box balls keep their place in every season.
        const ball = street > 7 && hash(u, v, 154) < 0.13
        if (shrubs && !ball) continue
        const mix = MIX[ofYear(map.season)]
        out.push({
          name: ball ? 'boxball' : mix[Math.floor(noise(x, y, 22, 155) * 3.99)],
          v: Math.floor(hash(u, v, 156) * VARIANTS),
          x,
          y,
        })
      }
  }
  return out
}
