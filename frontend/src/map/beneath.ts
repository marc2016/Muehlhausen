import { type Canvas, raw } from './art'
import type { GameMap } from './map'

// What swims passes below the bridges: only the part of it that is not below shows.

/** The shadow that a bridge throws on the water, and what is left of the light there. */
const SHADOW = 6
const LIGHT = 0.68
/** So many cut pictures are kept, since what swims there takes the same places again. */
const KEPT = 200

const cut = new Map<string, Canvas | null>()
const names = new WeakMap<Canvas, number>()
let named = 0

/**
 * The part of a picture that is not below a bridge, with the shadow of the bridge on it,
 * or null if all of it is below. (x, y) is its top left corner on the map.
 */
export function beneath(
  map: GameMap,
  c: Canvas,
  x: number,
  y: number,
): Canvas | null {
  const reach = Math.hypot(c.w, c.h) / 2 + SHADOW + 2
  if (map.toDeck(x + c.w / 2, y + c.h / 2) > reach) return c
  let name = names.get(c)
  if (!name) names.set(c, (name = ++named))
  x = Math.round(x * 2) / 2
  y = Math.round(y * 2) / 2
  const key = `${name},${x},${y}`
  let part = cut.get(key)
  if (part === undefined) {
    part = slice(map, c, x, y)
    if (cut.size >= KEPT) cut.delete(cut.keys().next().value!)
    cut.set(key, part)
  }
  return part
}

function slice(map: GameMap, c: Canvas, x: number, y: number): Canvas | null {
  const { width, height } = c,
    image = c.getContext('2d')!.getImageData(0, 0, width, height),
    { data } = image
  let left = false,
    changed = false
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const o = (j * width + i) * 4
      if (!data[o + 3]) continue
      const px = x + i / 2,
        py = y + j / 2,
        // A way on the bank is no bridge.
        far = map.water(px, py) < 0 ? map.toDeckLine(px, py) : Infinity
      if (far < 0) data[o + 3] = 0
      else left = true
      if (far < SHADOW) {
        changed = true
        for (let k = 0; k < 3; k++) data[o + k] *= LIGHT
      }
    }
  if (!left) return null
  if (!changed) return c
  const [part, g] = raw(width, height)
  g.putImageData(image, 0, 0)
  part.w = c.w
  part.h = c.h
  return part
}
