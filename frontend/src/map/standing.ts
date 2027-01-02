import { type Canvas, raw } from './art'
import { plantsOn } from './flora'
import { CHUNK, type GameMap } from './map'
import { plant } from './plants'
import { reduce } from './reduce'
import { PX } from './zoom'

/** Things may reach this many units beyond the square on whose edge they stand. */
const REACH = 64

/** Shrubs of the pieces that were drawn last; neighbours ask for the same ones. */
const shrubs = new WeakMap<GameMap, Map<string, ReturnType<typeof plantsOn>>>()

function shrubsOn(map: GameMap, u: number, v: number) {
  let kept = shrubs.get(map)
  if (!kept) shrubs.set(map, (kept = new Map()))
  const key = `${u},${v}`
  let list = kept.get(key)
  if (!list) {
    kept.set(key, (list = plantsOn(map, u, v, true)))
    if (kept.size > 2000) kept.delete(kept.keys().next().value!)
  }
  return list
}

/**
 * Draws all houses, trees, fences and shrubs of a square into one picture, for
 * views from so far away that thousands of them are seen at once. What changes
 * by itself is left out, see `GameMap.lively`, unless the picture shall stand `still`.
 */
export function standing(
  map: GameMap,
  ox: number,
  oy: number,
  span: number,
  coarse: number,
  still = false,
): Canvas {
  map.still = still
  const n = (span * PX) / coarse,
    [c, g] = raw(n, n),
    list = map
      .view(ox - REACH, oy - REACH, span + REACH * 2, span + REACH * 2, coarse)
      .filter((item) => still || !item.changes)
  for (let v = Math.floor(oy / CHUNK); v * CHUNK < oy + span + REACH; v++)
    for (
      let u = Math.floor((ox - REACH) / CHUNK);
      u * CHUNK < ox + span + REACH;
      u++
    )
      for (const p of shrubsOn(map, u, v)) {
        const whole = plantOf(map, p.name, p.v)
        list.push({
          id: p,
          c: reduce(whole, coarse),
          x: p.x - whole.w / 2,
          y: p.y + 1 - whole.h,
          base: p.y,
        })
      }
  // Railway bridges are pictures of their own in the game; one that stands still holds them.
  if (still)
    for (const d of map.decksIn(
      ox - REACH,
      oy - REACH,
      span + REACH * 2,
      span + REACH * 2,
    ))
      list.push({ ...d, c: reduce(d.c, coarse) })
  list.sort((a, b) => a.base - b.base)
  for (const { c: picture, x, y } of list)
    // On the same pixels as a picture that stands there by itself.
    g.drawImage(
      picture,
      Math.floor((x * PX) / coarse) - (ox * PX) / coarse,
      Math.floor((y * PX) / coarse) - (oy * PX) / coarse,
    )
  c.w = c.h = span
  return c
}

const plants = new Map<string, Canvas>()

function plantOf(
  map: GameMap,
  ...[name, v]: [Parameters<typeof plant>[1], number]
) {
  const key = `${map.season},${name},${v}`
  let c = plants.get(key)
  if (!c) plants.set(key, (c = plant(map.season, name, v)))
  return c
}
