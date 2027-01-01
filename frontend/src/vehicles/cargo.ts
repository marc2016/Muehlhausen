import type { SeasonName } from '../map/art'
import { type GameMap, type Item, M } from '../map/map'
import type { Marks } from '../marks/marks'
import type { FreightNews } from '../online/connection'
import type { Effect } from '../sound/effects'
import { covers, place, rim, wrap } from './drive'
import type { Fleet } from './fleet'
import { type Kind, KINDS } from './kinds'
import { HEADINGS, paint, type Picture, prepare } from './model'
import type { Vehicle } from './parked'
import {
  angleOf,
  cargoOf,
  cargoSort,
  isContainer,
  LEVELS,
  measure,
  type Piece,
  stock,
  turnOf,
  TURNS,
  wareModel,
  wareTones,
} from './wares'

type Point = { x: number; y: number }

/** What forklifts need from the village. */
export interface Depot {
  map: GameMap
  fleet: Fleet
  marks: Marks
  say(text: string): void
  sound(effect: Effect, volume?: number): void
  season(): SeasonName
  /** The streets and lanes, as their corners and where to go from each. */
  net: readonly (Point & { next: readonly Point[] })[]
}

/** A piece with its place among those that stand on each other now. */
export interface Stood extends Piece {
  /** So many are below it. */
  rank: number
  top: boolean
  /** Is it one of the first ones, at its first place? */
  first: boolean
}

/** What a forklift of the player holds: a ware counted from 1, and the steps of its fork. */
interface Held {
  load: number
  up: number
}

/** The fork takes what is so close to its middle, and goes up for what is so far ahead. */
const REACH = 13
const AHEAD = 36
const ASIDE = 9
/** Slower than this it stands. */
const STILL = 12
/** The fork goes up so many steps per second; three are one level. */
const PACE = 7
const PER_LEVEL = 3
/** With a load the fork is never quite down. */
const CARRY = 1
/** So long the server may take to tell of a change, in milliseconds. */
const WAIT = 4000
/** Squares in which the pieces are looked up, in units. */
const CELL = 64
/** How many loads the server takes at once. */
const LOADS = 2
/** So much of a paved place beside the middle of a street is for cars. */
const LANE = 4.5 * M
/** From this angle on a container would be taken at its end. */
const ASKEW = 0.9

const forkOf = (v: Vehicle) => (KINDS[v.kind] as Kind).fork
const nameOf = ({ x, y, level, ware }: Piece) => `${x},${y},${level},${ware}`

/** The rectangle of a piece; its length is along the fork. */
const spot = (piece: Piece) => ({ ...piece, angle: angleOf(piece), speed: 0 })
const inside = (piece: Piece, x: number, y: number) =>
  covers(spot(piece), sizeOf(piece), x, y)
const sizeOf = ({ ware }: Piece) => ({
  ...measure(ware),
  speed: 0,
  offroad: 0,
  power: 0,
  radius: 0,
})
const edges = (piece: Piece) => rim(spot(piece), sizeOf(piece))
const overlap = (a: Piece, b: Piece) =>
  Math.hypot(a.x - b.x, a.y - b.y) < 56 &&
  (edges(a).some(([x, y]) => inside(b, x, y)) ||
    edges(b).some(([x, y]) => inside(a, x, y)))

/**
 * Pallets, boxes and containers that forklifts carry around and put on each other.
 * Each has a first place, where it is back after a day.
 */
export class Cargo {
  private readonly depot: Depot
  private readonly first: readonly Piece[]
  private pieces: Stood[] = []
  private readonly cells = new Map<number, Stood[]>()
  private version = -1
  private next = 0
  private readonly held = new Map<Vehicle, Held>()
  /** Changes of the player that the server has not told yet, with the end of the wait. */
  private readonly gone = new Map<string, number>()
  private readonly set = new Map<string, { piece: Piece; until: number }>()
  /** They came where somebody stands, and let them out first. */
  private readonly soft = new Set<string>()
  private known: Set<string> | null = null
  private readonly pictures = new Map<string, Picture>()

  constructor(depot: Depot) {
    this.depot = depot
    this.first = stock(depot.map.world.things)
    this.arrange(Date.now())
    depot.map.cargo = (x, y) => this.blocked(x, y)
  }

  private blocked(x: number, y: number) {
    const there = this.cells.get(cellOf(x, y))
    return !!there?.some(
      (piece) =>
        !piece.rank && inside(piece, x, y) && !this.soft.has(nameOf(piece)),
    )
  }

  /** Everything that stands somewhere at the moment. */
  get all(): readonly Stood[] {
    return this.pieces
  }

  /** Finds out again where all pieces are. */
  private arrange(now: number) {
    const { marks } = this.depot,
      all = marks.all(),
      lifted = all.filter(({ kind }) => kind === 'lifted'),
      moved: Piece[] = all.flatMap(({ kind, sort, x, y }) => {
        const cargo = kind === 'cargo' ? cargoOf(sort) : null
        return cargo ? [{ ...cargo, x, y }] : []
      })
    for (const [name, { piece, until }] of this.set)
      if (until < now || moved.some((one) => nameOf(one) === name))
        this.set.delete(name)
      else moved.push(piece)
    for (const [name, until] of this.gone)
      if (until < now) this.gone.delete(name)
    const first = this.first.filter(
        (piece) =>
          !lifted.some(
            (m) =>
              m.sort === piece.level &&
              Math.hypot(m.x - piece.x, m.y - piece.y) < 4,
          ) &&
          // Its place may be taken by the time it comes back.
          !moved.some(
            (one) =>
              (one.x !== piece.x || one.y !== piece.y) && overlap(one, piece),
          ),
      ),
      columns = new Map<string, Omit<Stood, 'rank' | 'top'>[]>()
    for (const [list, isFirst] of [
      [first, true],
      [moved, false],
    ] as const)
      for (const piece of list) {
        if (this.gone.has(`${isFirst},${nameOf(piece)}`)) continue
        const key = `${piece.x},${piece.y}`,
          column = columns.get(key)
        if (column) column.push({ ...piece, first: isFirst })
        else columns.set(key, [{ ...piece, first: isFirst }])
      }
    this.pieces = [...columns.values()].flatMap((column) =>
      column
        .sort((a, b) => a.level - b.level)
        .map((piece, rank) => ({
          ...piece,
          rank,
          top: rank === column.length - 1,
        })),
    )
    this.cells.clear()
    for (const piece of this.pieces) {
      const { length, width } = measure(piece.ware),
        far = Math.hypot(length, width) / 2,
        keys = new Set<number>()
      for (const u of [-far, 0, far])
        for (const v of [-far, 0, far])
          keys.add(cellOf(piece.x + u, piece.y + v))
      for (const key of keys) {
        const there = this.cells.get(key)
        if (there) there.push(piece)
        else this.cells.set(key, [piece])
      }
    }
  }

  /** Nobody gets stuck in what another player sets down, or in what comes back. */
  private yield(man: Point) {
    const { ridden } = this.depot.fleet,
      touched = (piece: Stood) =>
        (ridden
          ? rim(ridden, ridden.size)
          : [-6, 0, 6].flatMap((u) =>
              [-6, -2, 2].map((v) => [man.x + u, man.y + v]),
            )
        ).some(([x, y]) => inside(piece, x, y)) ||
        (!!ridden && covers(ridden, ridden.size, piece.x, piece.y)),
      low = this.pieces.filter(({ rank }) => !rank),
      near = low.filter(
        ({ x, y }) => Math.abs(x - man.x) + Math.abs(y - man.y) < 120,
      )
    for (const piece of near) {
      const name = nameOf(piece)
      if (this.known?.has(name) && !this.soft.has(name)) continue
      if (touched(piece)) this.soft.add(name)
      else this.soft.delete(name)
    }
    this.known = new Set(low.map(nameOf))
  }

  update(
    seconds: number,
    man: Point,
    others: Map<number, { freight?: FreightNews }>,
    now = Date.now(),
  ) {
    const { marks, fleet } = this.depot
    let fresh = false
    // Now and then, because marks also end by themselves.
    if (marks.version !== this.version || now >= this.next) {
      this.version = marks.version
      this.next = now + 1000
      this.arrange(now)
      fresh = true
    }
    if (fresh || this.soft.size) this.yield(man)
    const { driven } = fleet,
      theirs = new Map<number, number[]>()
    for (const { freight } of others.values())
      for (const { trailer, piles } of freight?.loads ?? [])
        theirs.set(trailer, piles)
    if (
      driven &&
      forkOf(driven) &&
      !this.held.has(driven) &&
      !this.foreign(driven)
    )
      this.held.set(driven, { load: 0, up: 0 })
    for (const [v, held] of this.held) {
      const goal = this.goal(v, held),
        step = seconds * PACE
      held.up += Math.max(-step, Math.min(step, goal - held.up))
      if (v !== driven && !held.load && !held.up) this.held.delete(v)
    }
    fleet.vehicles.forEach((v, n) => {
      if (!forkOf(v)) return
      const held = this.held.get(v),
        told = theirs.get(n)
      v.piles = held
        ? [held.load, Math.round(held.up)]
        : told
          ? [told[0] ?? 0, Math.min(told[1] ?? 0, LEVELS * PER_LEVEL)]
          : []
    })
  }

  /** Does it carry something of another player? */
  private foreign(v: Vehicle) {
    return !this.held.has(v) && !!v.piles?.[0]
  }

  /** What stands in front of a fork, if it can be lifted or built upon. */
  private ahead(v: Vehicle, far: number): Stood | undefined {
    const fork = forkOf(v)!
    let best: Stood | undefined,
      least = Infinity
    for (const piece of this.pieces) {
      if (!piece.top || isContainer(piece.ware) !== !!fork.containers) continue
      const dx = piece.x - v.x,
        dy = piece.y - v.y
      if (Math.abs(dx) + Math.abs(dy) > 140) continue
      const c = Math.cos(v.angle),
        s = Math.sin(v.angle),
        along = dx * c + dy * s - fork.at,
        across = Math.abs(dy * c - dx * s),
        away = Math.hypot(along, across)
      if (along < -REACH || along > far || across > ASIDE || away >= least)
        continue
      best = piece
      least = away
    }
    return best
  }

  private stackable(v: Vehicle, { rank, level }: Stood) {
    return rank + 1 < forkOf(v)!.levels && level + 1 < LEVELS
  }

  /** How high the fork wants to be, in steps. */
  private goal(v: Vehicle, { load }: Held): number {
    const low = load ? CARRY : 0
    if (v !== this.depot.fleet.driven) return low
    const fork = forkOf(v)!
    if (fork.levels === 1) return low
    const piece = this.ahead(v, AHEAD)
    if (!piece) return low
    if (!load) return piece.rank * PER_LEVEL
    return this.stackable(v, piece) ? (piece.rank + 1) * PER_LEVEL + CARRY : low
  }

  /** What the driven forklift can do here. */
  deeds(): { label: string; run(): void }[] {
    const { fleet } = this.depot,
      v = fleet.driven,
      held = v && this.held.get(v)
    if (!held || Math.abs(v.speed) > STILL) return []
    // First the fork has to be there.
    const ready = Math.abs(held.up - this.goal(v, held)) < 0.6,
      piece = this.ahead(v, REACH)
    if (!held.load) {
      if (!piece || !ready || piece.rank >= forkOf(v)!.levels) return []
      return [{ label: 'Anheben', run: () => this.lift(v, held, piece) }]
    }
    if (piece) {
      if (!this.stackable(v, piece) || !ready) return []
      return [
        {
          label: 'Stapeln',
          run: () =>
            this.drop(held, {
              ware: held.load - 1,
              x: piece.x,
              y: piece.y,
              turn: piece.turn,
              level: piece.level + 1,
            }),
        },
      ]
    }
    return [{ label: 'Abstellen', run: () => this.put(v, held) }]
  }

  private lift(v: Vehicle, held: Held, piece: Stood) {
    const { marks, sound, say } = this.depot
    if (isContainer(piece.ware)) {
      const askew = Math.abs(wrap((v.angle - angleOf(piece)) * 2)) / 2
      if (askew > ASKEW)
        return say('Fahr von der langen Seite an den Container heran.')
    }
    const others = [...this.held].filter(([, { load }]) => load)
    if (others.length >= LOADS)
      return say('Deine anderen Stapler tragen noch etwas. Lade sie erst ab.')
    this.gone.set(`${piece.first},${nameOf(piece)}`, Date.now() + WAIT)
    this.set.delete(nameOf(piece))
    if (piece.first) marks.add('lifted', piece.x, piece.y, piece.level)
    else marks.add('taken', piece.x, piece.y, piece.level + 1)
    held.load = piece.ware + 1
    sound('couple')
    this.version = -1
  }

  /** Sets the load down on the ground in front. */
  private put(v: Vehicle, held: Held) {
    const { map, fleet, say } = this.depot,
      [x, y] = place(v, forkOf(v)!.at, 0),
      piece: Piece = {
        ware: held.load - 1,
        x: Math.round(x),
        y: Math.round(y),
        turn: turnOf(v.angle),
        level: 0,
      },
      { length, width } = measure(piece.ware),
      n = Math.ceil(width / M)
    // Also in its middle, where a post may stand.
    for (let i = 0; i <= n; i++)
      for (const along of [-0.5, 0, 0.5]) {
        const [a, b] = place(spot(piece), along * length, (i / n - 0.5) * width)
        if (this.street(a, b) || map.onRails(a, b) || map.water(a, b) < 4)
          return say('Auf Straßen, Gleisen und im Wasser geht das nicht.')
        // Also what does not block anybody yet, see `soft`.
        if (
          fleet.blocked(a, b) ||
          this.cells.get(cellOf(a, b))?.some((one) => inside(one, a, b))
        )
          return say('Hier ist kein Platz. Versuch es daneben.')
      }
    this.drop(held, piece)
  }

  /** Is it where cars drive, and not only a yard? */
  private street(x: number, y: number) {
    const { map, net } = this.depot
    return (
      map.edge(1, x, y) < 0 &&
      net.some((a) => a.next.some((b) => toLine(a, b, x, y) < LANE))
    )
  }

  private drop(held: Held, piece: Piece) {
    const { marks, sound } = this.depot,
      name = nameOf(piece)
    this.gone.delete(`false,${name}`)
    this.set.set(name, { piece, until: Date.now() + WAIT })
    marks.add('cargo', piece.x, piece.y, cargoSort(piece))
    held.load = 0
    sound('wood')
    this.version = -1
  }

  /** What the others have to know of the forks. */
  get news(): NonNullable<FreightNews['loads']> {
    return [...this.held].flatMap(([v, { load, up }]) =>
      load || Math.round(up)
        ? [
            {
              trailer: this.depot.fleet.vehicles.indexOf(v),
              piles: [load, Math.round(up)],
            },
          ]
        : [],
    )
  }

  /** What is seen of them, as long as there is time until `until` for new pictures. */
  items(seen: (x: number, y: number) => boolean, until: number): Item[] {
    const snow = this.depot.season() === 'winter' ? 2 : 0
    return this.pieces.flatMap((piece) => {
      const { ware, turn, rank, top, x, y } = piece
      if (!seen(x, y)) return []
      const key = `${ware},${turn},${!rank},${top ? snow : 0}`
      let picture = this.pictures.get(key)
      if (!picture) {
        const model = wareModel(ware)
        if (performance.now() > until || !prepare(model, until)) return []
        picture = paint(
          model,
          (turn * HEADINGS) / 2 / TURNS,
          wareTones(ware),
          rank ? 'body' : undefined,
          undefined,
          top ? snow : 0,
        )
        this.pictures.set(key, picture)
      }
      return [
        {
          id: this.idOf(piece),
          c: picture.canvas,
          x: x - picture.dx,
          y: y - picture.dy - rank * measure(ware).high,
          base: y + rank * 0.01,
        },
      ]
    })
  }

  private readonly ids = new Map<string, object>()
  /** The same object for the same piece, also after all were found again. */
  private idOf(piece: Stood) {
    const name = `${piece.first},${nameOf(piece)}`
    let id = this.ids.get(name)
    if (!id) this.ids.set(name, (id = {}))
    return id
  }
}

/** How far a place is from the line between two others. */
function toLine(a: Point, b: Point, x: number, y: number) {
  const u = b.x - a.x,
    v = b.y - a.y,
    part = ((x - a.x) * u + (y - a.y) * v) / (u * u + v * v || 1),
    t = Math.max(0, Math.min(1, part))
  return Math.hypot(a.x + u * t - x, a.y + v * t - y)
}

const cellOf = (x: number, y: number) =>
  Math.floor(y / CELL) * 4096 + Math.floor(x / CELL)
