import { type GameMap, M } from './map'
import { UNNA } from './villages'
import { type Corner, corners } from './passers'

/** A street between two corners; one that is driven twice is in the list twice. */
interface Street {
  ends: [Corner, Corner]
  done: boolean
}

const far = (a: Corner, b: Corner) => Math.hypot(a.x - b.x, a.y - b.y)

/** The largest connected part of the streets with houses. */
function lively(map: GameMap): Corner[] {
  const left = new Set(corners(map).filter((c) => c.lively && c.x >= UNNA * M)),
    parts: Corner[][] = []
  for (const start of left) {
    const part = [start]
    left.delete(start)
    // The list grows while it is walked through.
    for (const c of part)
      for (const n of c.next) if (left.delete(n)) part.push(n)
    parts.push(part)
  }
  return parts.sort((a, b) => b.length - a.length)[0] ?? []
}

/** The shortest way from a corner to the nearest of the `goals`. */
function way(from: Corner, goals: Set<Corner>, net: Set<Corner>): Corner[] {
  const least = new Map([[from, 0]]),
    before = new Map<Corner, Corner>(),
    open = new Set([from])
  while (open.size) {
    let c: Corner | undefined
    for (const o of open) if (!c || least.get(o)! < least.get(c)!) c = o
    open.delete(c!)
    if (c !== from && goals.has(c!)) {
      const back = [c!]
      while (back[0] !== from) back.unshift(before.get(back[0])!)
      return back
    }
    for (const n of c!.next) {
      const d = least.get(c!)! + far(c!, n)
      if (!net.has(n) || d >= (least.get(n) ?? Infinity)) continue
      least.set(n, d)
      before.set(n, c!)
      open.add(n)
    }
  }
  return []
}

/**
 * A closed round through all streets with houses, as its corners in order.
 * Dead ends and a few connections are driven twice, everything else once.
 */
export function round(map: GameMap): Corner[] {
  const net = lively(map)
  if (net.length < 2) return []
  const inside = new Set(net),
    at = new Map<Corner, Street[]>(net.map((c) => [c, []])),
    add = (a: Corner, b: Corner) => {
      const s: Street = { ends: [a, b], done: false }
      at.get(a)!.push(s)
      at.get(b)!.push(s)
    }
  const index = new Map(net.map((c, i) => [c, i]))
  for (const c of net)
    for (const n of c.next)
      if (inside.has(n) && index.get(c)! < index.get(n)!) add(c, n)
  // Where an odd number of streets meets, one of them has to be driven twice.
  const odd = new Set(net.filter((c) => at.get(c)!.length % 2))
  for (const c of odd) {
    odd.delete(c)
    const path = way(c, odd, inside)
    odd.delete(path.at(-1)!)
    for (let i = 1; i < path.length; i++) add(path[i - 1], path[i])
  }
  // Goes on until no street is left, and fills in what was missed on the way back.
  const stack: { c: Corner; by?: Street }[] = [{ c: net[0] }],
    out: Corner[] = []
  while (stack.length) {
    const { c, by } = stack.at(-1)!,
      left = at.get(c)!.filter((s) => !s.done),
      from = by && by.ends[by.ends[0] === c ? 1 : 0],
      next =
        // Nobody turns round in the middle of a street.
        left.find((s) => !s.ends.includes(from as Corner)) ?? left[0]
    if (!next) {
      out.push(c)
      stack.pop()
      continue
    }
    next.done = true
    stack.push({ c: next.ends[next.ends[0] === c ? 1 : 0], by: next })
  }
  return untangle(out)
}

/** Driving a part of the round the other way saves turning round in a junction. */
function untangle(way: Corner[]): Corner[] {
  // The first and the last corner are the same.
  const turns = (i: number) => i > 0 && way[i - 1] === way[i + 1]
  for (let i = 1; i < way.length - 1; i++) {
    if (!turns(i)) continue
    for (let j = 1; j < way.length - 1; j++) {
      if (i === j || way[i] !== way[j]) continue
      const [a, b] = i < j ? [i, j] : [j, i],
        before = +turns(a) + +turns(b),
        after = +(way[a - 1] === way[b - 1]) + +(way[a + 1] === way[b + 1])
      if (after >= before) continue
      way.splice(a, b - a + 1, ...way.slice(a, b + 1).reverse())
      break
    }
  }
  return way
}
