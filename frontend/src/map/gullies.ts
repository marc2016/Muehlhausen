import type { Vehicle } from '../vehicles/parked'
import { BRUSH } from '../vehicles/sweeper'
import { type Canvas, hash, mk, noise, pixels, type SeasonName } from './art'

import type { View } from './life'
import { type GameMap, type Item, M } from './map'
import { GAP } from './rounds'
import { KERB, type Service } from './service'
import { PAY } from '../play/goods'
import type { Task } from '../todo/todo'

/** Every so many seconds another gully gets blocked. */
export const SLOT = 180
/** One in so many of the blocked ones is a round cover in the street. */
const COVERS = 6
/** A sweeper reaches as far to each side as this, in units. */
const REACH = BRUSH.side + BRUSH.size
/** On wide streets it drives closer to the kerb than its round. */
const FAR = REACH + KERB - 1
const squareOf = (x: number, y: number) =>
  Math.floor(y / FAR) * 1e5 + Math.floor(x / FAR)
/** No blocked gully is so near to a parked vehicle, which would be in the way. */
const ROOM = 5 * M
/** Seconds until a puddle is as large as it gets, and until it has run off. */
const GROW = 240
const DRAIN = 5
/** The brushes have to be on a gully for so many seconds. */
export const WORK = 0.9
/** Half of the largest puddle, along the street and across, in units. */
const LONG = 27
const WIDE = 15
/** The puddles are drawn in so many sizes, and the leaves in so many steps. */
const SIZES = 8
const HEAPS = 3
const TITLE = 'Gully frei machen'
export const FREED = `Der Gully ist wieder frei! +${PAY.gully} Taler`

interface Place {
  x: number
  y: number
}

/** A gully that is blocked. */
export interface Gully extends Place {
  /** Never used again for another one, and the same in every game. */
  id: number
  /** When it got blocked, in seconds since 1970. */
  since: number
}

/** A blocked gully as something to do for whoever drives a sweeper. */
export interface GullyJob {
  id: string
  title: string
  text: string
  at: Place
  thanks: string
  /** Done by the player, or gone because somebody else was there first. */
  state(): 'open' | 'done' | 'gone'
}

interface Blockage extends Gully {
  /** The direction of the street. */
  u: number
  v: number
  /** The time of the round at which the sweeper has cleared it. */
  at: number
}

/** What the player has freed, for the saved game. */
interface Memory {
  /** The latest ones that the player has freed. */
  freed(): readonly number[]
  /** The latest ones that a sweeper has freed because the player called. */
  reported?(): readonly number[]
  free(gully: Gully): void
  /** The player drives over one too fast. */
  hurry(): void
}

/**
 * Gullies get blocked now and then, and a puddle forms. Which ones follows from the
 * time alone, as with the trains. The sweeper on its round frees them, or a player.
 */
export class Gullies {
  private readonly map: GameMap
  private readonly sweepers: Service
  private readonly parked: Place[]
  private readonly memory: Memory
  private readonly spots = new Map<number, Blockage | null>()
  private points?: Map<number, number[]>
  /** When somebody has freed one here, in seconds. */
  private readonly ended = new Map<number, number>()
  /** For how many seconds brushes have been on it. */
  private readonly work = new Map<number, number>()
  private readonly pictures = new Map<string, Canvas>()
  private now = 0
  private open: Blockage[] = []
  /** Those that are still seen, also while the water runs off. */
  private wet: Blockage[] = []
  private touched: number | null = null

  constructor(
    map: GameMap,
    sweepers: Service,
    parked: Iterable<Place>,
    memory: Memory,
  ) {
    this.map = map
    this.sweepers = sweepers
    this.parked = Array.from(parked, ({ x, y }) => ({ x, y }))
    this.memory = memory
  }

  /** All that are blocked now. */
  blocked(): Gully[] {
    return this.open.map(({ id, x, y, since }) => ({ id, x, y, since }))
  }

  /** All that are blocked now, for the to-do list; each has the id of its job. */
  tasks(): Task[] {
    return this.open.map(({ id, x, y }) => ({
      id: `gully-${id}`,
      title: TITLE,
      text: `${this.text(x, y)} Oder melde ihn mit dem Handy bei „Rufen“.`,
      at: { x, y },
    }))
  }

  private text(x: number, y: number): string {
    const street = this.map.street(x, y)
    return `${street ? `${street}. ` : ''}Fahr mit der Kehrmaschine langsam darüber.`
  }

  /** The nearest one that is blocked. */
  nearest({ x, y }: Place): Gully | null {
    let best: Blockage | null = null,
      least = Infinity
    for (const gully of this.open) {
      const far = Math.hypot(gully.x - x, gully.y - y)
      if (far < least) [best, least] = [gully, far]
    }
    return best
  }

  isBlocked(id: number): boolean {
    return this.open.some((gully) => gully.id === id)
  }

  /** Somebody who was called has freed it. */
  clear(id: number) {
    this.ended.set(id, this.now)
    this.open = this.open.filter((gully) => gully.id !== id)
  }

  /** The nearest one as something to do. */
  next(from: Place): GullyJob | null {
    const best = this.nearest(from)
    if (!best) return null
    const { id } = best
    return {
      id: `gully-${id}`,
      title: TITLE,
      text: this.text(best.x, best.y),
      at: { x: best.x, y: best.y },
      thanks: FREED,
      state: () =>
        this.memory.freed().includes(id)
          ? 'done'
          : this.isBlocked(id)
            ? 'open'
            : 'gone',
    }
  }

  /**
   * `now` is in seconds and the same for all players; `own` is the sweeper that the
   * player drives, `others` those of other players.
   */
  update(now: number, own: Vehicle | null, others: Iterable<Vehicle> = []) {
    const passed = Math.min(0.1, Math.max(0, now - this.now))
    this.now = now
    this.wet = []
    this.open = []
    const last = Math.floor(now / SLOT),
      // Nothing stays blocked for longer than the sweepers need for a round.
      kept = Math.ceil((2 * this.sweepers.spacing) / SLOT)
    for (let n = last - kept + 1; n <= last; n++) {
      const spot = this.spot(n)
      if (!spot || this.wet.some(({ x, y }) => x === spot.x && y === spot.y))
        continue
      const over = this.over(spot)
      if (over < DRAIN) this.wet.push(spot)
      if (over < 0) this.open.push(spot)
    }
    for (const n of this.spots.keys())
      if (n <= last - kept) {
        this.spots.delete(n)
        this.ended.delete(n)
        this.work.delete(n)
      }
    if (own) this.sweep(own, passed, true)
    else this.touched = null
    for (const v of others) this.sweep(v, passed, false)
  }

  /** Is there water at this place? */
  at(x: number, y: number): boolean {
    return this.wet.some((gully) => {
      const [a, b] = across(gully, x, y),
        size = Math.sqrt(this.level(gully))
      return (
        (a / LONG) ** 2 + (b / WIDE) ** 2 < size ** 2 * 0.8 &&
        this.map.edge(1, x, y) < 0
      )
    })
  }

  /** The puddles in this part of the map; `base` is their depth. */
  view(view: View, season: SeasonName, base: number): Item[] {
    return this.wet.flatMap((gully) => {
      const { x, y } = gully,
        size = Math.ceil(this.level(gully) * SIZES)
      if (
        !size ||
        x < view.x - 40 ||
        y < view.y - 40 ||
        x > view.x + view.w + 40 ||
        y > view.y + view.h + 40
      )
        return []
      const left =
          this.over(gully) >= 0
            ? 0
            : Math.ceil((1 - (this.work.get(gully.id) ?? 0) / WORK) * HEAPS),
        key = `${gully.id},${size},${left},${season}`
      let c = this.pictures.get(key)
      if (!c) {
        // Only what is seen now is worth keeping.
        if (this.pictures.size > 40) this.pictures.clear()
        c = this.draw(gully, size / SIZES, left / HEAPS, season)
        this.pictures.set(key, c)
      }
      return [
        {
          id: gully,
          c,
          x: Math.round(x) - c.w / 2,
          y: Math.round(y) - c.h / 2,
          base,
        },
      ]
    })
  }

  /** What is blocked in a slot of the time. */
  private spot(n: number): Blockage | null {
    let spot = this.spots.get(n)
    if (spot === undefined) this.spots.set(n, (spot = this.find(n)))
    return spot
  }

  /** The points of the round by squares of the map, as there are thousands of them. */
  private get near() {
    if (!this.points) {
      const { round } = this.sweepers
      this.points = new Map()
      for (let i = 0; i < round.length; i++) {
        const key = squareOf(round.x[i], round.y[i]),
          there = this.points.get(key)
        if (there) there.push(i)
        else this.points.set(key, [i])
      }
    }
    return this.points
  }

  private find(n: number): Blockage | null {
    const { drains, manholes = [] } = this.map.world,
      round = hash(n, 1, 71) * COVERS < 1 && manholes.length > 0,
      list = round ? manholes : drains
    if (!list.length) return null
    // Some cannot be reached, so others are tried.
    for (let k = 0; k < 12; k++) {
      const [a, b, u = 1, v = 0] =
          list[Math.floor(hash(n, k, 72) * list.length)],
        [x, y] = [a * M, b * M]
      if (this.parked.some((p) => Math.hypot(p.x - x, p.y - y) < ROOM)) continue
      const at = this.passed(x, y)
      if (at !== null) return { id: n, since: n * SLOT, x, y, u, v, at }
    }
    return null
  }

  /** When the brushes of the sweeper get to a place, if they do. */
  private passed(x: number, y: number): number | null {
    const { round } = this.sweepers
    let best = -1,
      least = FAR
    for (const u of [-1, 0, 1])
      for (const v of [-1, 0, 1])
        for (const i of this.near.get(squareOf(x + u * FAR, y + v * FAR)) ??
          []) {
          const far = Math.hypot(x - round.x[i], y - round.y[i])
          // Where it passes twice, the first time counts.
          if (far < least || (far === least && i < best))
            [best, least] = [i, far]
        }
    if (best < 0) return null
    // They are ahead of the point on the round.
    return round.time[Math.max(0, best - Math.round(BRUSH.at / GAP))]
  }

  /** How many seconds ago it was freed; below 0 if it is still blocked. */
  private over(gully: Blockage): number {
    const { id, since, at } = gully,
      ended = this.ended.get(id)
    if (ended !== undefined) return this.now - ended
    if (this.memory.freed().includes(id)) return Infinity
    if (this.memory.reported?.().includes(id)) return Infinity
    const age = this.sweepers.age(at)
    return age <= this.now - since ? age : -1
  }

  /** How large the puddle is, from 0 to 1. */
  private level(gully: Blockage) {
    const over = Math.max(0, this.over(gully)),
      grown = Math.min(1, 0.3 + (this.now - over - gully.since) / GROW)
    return Math.max(0, grown * (1 - over / DRAIN))
  }

  /** The brushes of a sweeper work on what is below them. */
  private sweep(v: Vehicle, seconds: number, own: boolean) {
    const c = Math.cos(v.angle),
      s = Math.sin(v.angle)
    let below: Blockage | undefined
    for (const gully of this.open) {
      const dx = gully.x - v.x,
        dy = gully.y - v.y,
        along = dx * c + dy * s,
        aside = Math.abs(dy * c - dx * s)
      // From the mouth between the wheels to the front of the brushes
      if (along > -6 && along < BRUSH.at + BRUSH.size + 3 && aside < REACH + 2)
        below = gully
    }
    if (below) {
      const done = (this.work.get(below.id) ?? 0) + seconds
      this.work.set(below.id, done)
      if (done >= WORK) {
        this.clear(below.id)
        if (own) {
          const { id, x, y, since } = below
          this.memory.free({ id, x, y, since })
        }
      }
    }
    if (!own) return
    const before = this.touched
    this.touched = below?.id ?? null
    if (before === null || before === this.touched) return
    if (this.open.some(({ id }) => id === before)) this.memory.hurry()
  }

  private draw(
    gully: Blockage,
    size: number,
    leaves: number,
    season: SeasonName,
  ): Canvas {
    const { map } = this,
      { x, y, id } = gully,
      left = Math.round(x) - LONG - 7,
      top = Math.round(y) - LONG - 7,
      wide = 2 * (LONG + 7),
      [c, g] = mk(wide, wide),
      winter = season === 'winter',
      foliage = LEAVES[season],
      rim = winter ? '#dbe8f4' : '#5a6b84',
      r = 1.05 * Math.sqrt(size)
    pixels(g, 0, 0, wide, wide, (i, j) => {
      const px = left + i / 2 + 0.25,
        py = top + j / 2 + 0.25,
        [a, b] = across(gully, px, py)
      // It does not flow over the kerb.
      if (Math.abs(a) > LONG + 6 || Math.abs(b) > WIDE + 6) return null
      if (map.edge(1, px, py) > -0.4) return null
      const heap = Math.hypot(a / 7, b / 4.2)
      if (
        leaves &&
        heap < 1.15 &&
        hash(i >> 1, j >> 1, id & 255) > 1.2 - leaves + heap * 0.3
      )
        return foliage[
          Math.floor(hash(i >> 1, j >> 1, 9 + (id & 255)) * foliage.length)
        ]
      const e =
        Math.hypot(a / LONG, b / WIDE) +
        (noise(px, py, 7, id & 255) - 0.5) * 0.45
      if (e > r) return null
      if (e > r - 0.07) return rim
      if (noise(px * 0.5, py * 2, 5, 7) > 0.68) return '#a9c4e6'
      return noise(px, py, 6, 4) > 0.5 ? '#6a8db8' : '#5f80b0'
    })
    return c
  }
}

const LEAVES: Record<SeasonName, string[]> = {
  fruehling: ['#7a9a3c', '#5f7f2f', '#f4b8cc', '#8a6238'],
  sommer: ['#6f8f38', '#8a7a34', '#5a7430', '#7a5a34'],
  herbst: ['#c86a28', '#e09a34', '#8a4a24', '#b8842c'],
  winter: ['#7a5232', '#5e4028', '#8f6a40', '#e8eef6'],
  kahl: ['#7a5232', '#5e4028', '#8f6a40', '#6b5236'],
}

/** Where a place is from a gully, along the street and across it. */
const across = ({ x, y, u, v }: Blockage, px: number, py: number) =>
  [(px - x) * u + (py - y) * v, (py - y) * u - (px - x) * v] as const
