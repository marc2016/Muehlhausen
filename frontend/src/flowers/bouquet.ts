import { type Canvas, type Ctx, line, mk, outline, R } from '../map/art'
import { blossom, type FlowerName } from '../map/plants'

const STEM = '#3f8a35',
  LEAF = '#66ad40',
  RIBBON = '#d9483a'

/** Where the flowers of a bouquet are, seen from its middle; the front ones come last. */
const SPOTS = [
  [0, -4.5],
  [-3, -3.5],
  [3, -3.5],
  [-5, -1],
  [5, -1],
  [-1.5, -1.5],
  [1.5, -1.5],
  [-3.5, 1],
  [3.5, 1],
  [0, 0.5],
  [-1.5, 2.5],
  [1.5, 2.5],
] as const

/** Draws a bouquet; (x, y) is where a hand holds it. */
export function bouquet(
  g: Ctx,
  x: number,
  y: number,
  flowers: readonly FlowerName[],
) {
  const middle = y - 7,
    // Few flowers stand close together.
    spots = SPOTS.slice(SPOTS.length - flowers.length)
  for (const [u, v] of spots)
    line(g, x, y, x + u * 0.8, middle + v + 1, 0.5, STEM)
  for (const u of [-1.5, 0, 1.5]) line(g, x, y, x + u, y + 4, 0.5, STEM)
  for (const u of [-4, -2, 1, 3]) R(g, x + u, middle + 3, 1.5, 1, LEAF)
  spots.forEach(([u, v], i) => blossom(g, flowers[i], x + u, middle + v, i))
  R(g, x - 1, y - 0.5, 2.5, 1.5, RIBBON)
}

const kept = new Map<string, Canvas>()

/** The picture of a bouquet in the bag. */
export function bouquetIcon(flowers: readonly FlowerName[]): Canvas {
  const key = flowers.join()
  let c = kept.get(key)
  if (!c) {
    const [d, g] = mk(16, 18)
    bouquet(g, 7.5, 13, flowers)
    kept.set(key, (c = outline(d)))
  }
  return c
}

/** The picture of a single flower that was picked. */
export function flowerIcon(name: FlowerName): Canvas {
  let c = kept.get(name)
  if (!c) {
    const [d, g] = mk(9, 13)
    line(g, 4, 3, 4, 12, 0.5, STEM)
    R(g, 4.5, 8, 2, 1, LEAF)
    R(g, 2, 9.5, 2, 1, LEAF)
    blossom(g, name, 4, 3, 0)
    kept.set(name, (c = outline(d)))
  }
  return c
}
