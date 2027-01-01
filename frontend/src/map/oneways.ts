import { type GameMap, M, type World } from './map'

interface Spot {
  x: number
  y: number
}

const known = new WeakMap<World, Set<string>>()
const key = (a: Spot, b: Spot) =>
  [a.x / M, a.y / M, b.x / M, b.y / M].map((v) => v.toFixed(1)).join()

/** Would one drive from corner a to corner b against a one-way street? */
export function wrongWay({ world }: GameMap, a: Spot, b: Spot): boolean {
  let wrong = known.get(world)
  if (!wrong) {
    wrong = new Set()
    for (const line of world.oneWays ?? [])
      for (let i = 1; i < line.length; i++) {
        const [from, to] = [line[i], line[i - 1]].map(([x, y]) => ({
          x: x * M,
          y: y * M,
        }))
        wrong.add(key(from, to))
      }
    known.set(world, wrong)
  }
  return wrong.size > 0 && wrong.has(key(a, b))
}

const far = (a: Spot, b: Spot) => Math.hypot(b.x - a.x, b.y - a.y)

/** The shortest way between two corners that is allowed, or null. */
function detour<T extends Spot>(
  map: GameMap,
  from: T,
  to: T,
  next: (at: T) => readonly T[],
): T[] | null {
  const open: { at: T; long: number; way: T[] }[] = [
      { at: from, long: 0, way: [from] },
    ],
    done = new Set<T>()
  while (open.length) {
    let best = 0
    for (let i = 1; i < open.length; i++)
      if (open[i].long < open[best].long) best = i
    const [{ at, long, way }] = open.splice(best, 1)
    if (at === to) return way
    if (done.has(at)) continue
    done.add(at)
    for (const on of next(at))
      if (!done.has(on) && !wrongWay(map, at, on))
        open.push({ at: on, long: long + far(at, on), way: [...way, on] })
  }
  return null
}

/** The same way along these corners, with a detour where it leads against a one-way street. */
export function allowed<T extends Spot>(
  map: GameMap,
  way: readonly T[],
  next: (at: T) => readonly T[],
): T[] {
  const out = way.slice(0, 1)
  for (let i = 1; i < way.length;) {
    let end = i
    while (end < way.length && wrongWay(map, way[end - 1], way[end])) end++
    if (end === i) out.push(way[i++])
    else {
      const other = detour(map, way[i - 1], way[end - 1], next)
      out.push(...(other ?? way.slice(i - 1, end)).slice(1))
      i = end
    }
  }
  return out
}
