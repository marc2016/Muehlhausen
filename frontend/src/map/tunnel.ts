import type { GameMap, World } from './map'

// The street below the town hall. There is no second map for it: in the strip above the
// tunnel whoever walks or rides something light is always up on the square, and whatever
// is heavy is always down in the tunnel. So everybody's place says on which level they are.

/** Units per metre, as in map.ts, which needs this file first. */
const M = 8
/** The walls on both sides, in units. */
const WALL = 7
/** In front of its ends the way in is free, although a wall stands above it, in units. */
const MOUTH = 14

export interface Spot {
  x: number
  y: number
}

interface Piece {
  ax: number
  ay: number
  u: number
  v: number
  long: number
  /** How far its beginning is from the entrance. */
  from: number
}

/** One tunnel with its line in units. */
export class Tunnel {
  readonly name: string
  readonly line: Spot[]
  /** Half of its width, and how far the beds above its ends reach. */
  readonly half: number
  readonly lid: number
  readonly long: number
  readonly box: { left: number; top: number; right: number; bottom: number }
  private readonly pieces: Piece[] = []

  constructor({ name, line, half, lid }: NonNullable<World['tunnels']>[0]) {
    this.name = name
    this.half = half * M
    this.lid = lid * M
    this.line = line.map(([x, y]) => ({ x: x * M, y: y * M }))
    let from = 0
    for (let i = 1; i < this.line.length; i++) {
      const [a, b] = [this.line[i - 1], this.line[i]],
        long = Math.hypot(b.x - a.x, b.y - a.y)
      if (!long) continue
      this.pieces.push({
        ax: a.x,
        ay: a.y,
        u: (b.x - a.x) / long,
        v: (b.y - a.y) / long,
        long,
        from,
      })
      from += long
    }
    this.long = from
    const xs = this.line.map(({ x }) => x),
      ys = this.line.map(({ y }) => y),
      rim = this.half + WALL + MOUTH
    this.box = {
      left: Math.min(...xs) - rim,
      top: Math.min(...ys) - rim,
      right: Math.max(...xs) + rim,
      bottom: Math.max(...ys) + rim,
    }
  }

  /** Does one drive through it from east to west? */
  get westward() {
    return this.line[0].x > this.line.at(-1)!.x
  }

  /**
   * What of something so long is not yet in the tunnel: from which x to which x it shows,
   * or null if all of it does or it is not near.
   */
  outside(x: number, y: number, long: number): [number, number] | null {
    const at = this.at(x, y)
    if (!at || Math.abs(at.off) > this.half) return null
    const first = at.along < this.long / 2,
      deep = first ? at.along : this.long - at.along
    if (deep < -long / 2 - MOUTH) return null
    // East of the entrance if it leads to the west, and so on.
    const end = first ? this.line[0].x : this.line.at(-1)!.x
    return first === this.westward ? [end, Infinity] : [-Infinity, end]
  }

  /**
   * How far along the tunnel a place is, and how far to the right of its middle. Before the
   * entrance the first is negative, behind the exit it is more than the length.
   */
  at(x: number, y: number): { along: number; off: number } | null {
    const { box, pieces } = this
    if (x < box.left || x > box.right || y < box.top || y > box.bottom)
      return null
    let least = Infinity,
      best = null
    for (const [i, p] of pieces.entries()) {
      const m = (x - p.ax) * p.u + (y - p.ay) * p.v,
        n = (y - p.ay) * p.u - (x - p.ax) * p.v,
        over =
          m < 0
            ? i
              ? -m
              : 0
            : m > p.long && i < pieces.length - 1
              ? m - p.long
              : 0,
        far = Math.hypot(n, over)
      if (far >= least) continue
      least = far
      const along = over ? Math.max(0, Math.min(p.long, m)) : m
      best = { along: p.from + along, off: over ? Math.sign(n) * far : n }
    }
    return best
  }

  /** Is a part of this vehicle in the tunnel still to be seen from outside? */
  shows({ x, y, size }: Spot & { size: { length: number } }) {
    const at = this.at(x, y)
    return (
      !!at && Math.min(at.along, this.long - at.along) < size.length / 2 + 4
    )
  }

  /** Is the place above the tunnel, or in it? */
  covers(x: number, y: number) {
    const at = this.at(x, y)
    return (
      !!at &&
      at.along > 0 &&
      at.along < this.long &&
      Math.abs(at.off) <= this.half + WALL
    )
  }

  /** What is there for a car: the street in the tunnel, a wall, or neither of them. */
  inside(x: number, y: number): 'street' | 'wall' | null {
    const at = this.at(x, y)
    if (!at || at.along < -MOUTH || at.along > this.long + MOUTH) return null
    const off = Math.abs(at.off)
    if (off < this.half) return 'street'
    return at.along > 0 && at.along < this.long && off <= this.half + WALL
      ? 'wall'
      : null
  }
}

const known = new WeakMap<World, Tunnel[]>()
export function tunnelsOf(world: World): Tunnel[] {
  let list = known.get(world)
  if (!list)
    known.set(world, (list = (world.tunnels ?? []).map((t) => new Tunnel(t))))
  return list
}

/** Is there one of these tunnels below a place? */
export const tunnelled = (tunnels: readonly Tunnel[], x: number, y: number) =>
  tunnels.some((t) => t.covers(x, y))

const drivers = new WeakMap<GameMap, GameMap>()
/** The same map for cars and all that is heavy: above a tunnel they are down in it. */
export function forDrivers(map: GameMap, { tunnels }: World = map.world) {
  if (!tunnels?.length) return map
  let same = drivers.get(map)
  if (same) return same
  const all = tunnelsOf(map.world)
  same = Object.create(map, {
    blocked: {
      value: (x: number, y: number) => {
        for (const t of all) {
          const there = t.inside(x, y)
          if (there) return there === 'wall'
        }
        return map.blocked(x, y)
      },
    },
    edge: {
      value: (ch: 0 | 1 | 2, x: number, y: number) => {
        for (const t of all) {
          const at = ch && t.inside(x, y) && t.at(x, y)
          // Like the edge of a street, whose middle is furthest inside.
          if (at) return ch === 1 ? Math.abs(at.off) - t.half : 99
        }
        return map.edge(ch, x, y)
      },
    },
  }) as GameMap
  drivers.set(map, same)
  return same
}
