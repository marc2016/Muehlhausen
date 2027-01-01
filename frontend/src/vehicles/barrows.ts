import type { FreightNews } from '../online/connection'
import { hash, type SeasonName } from '../map/art'
import { type GameMap, M } from '../map/map'
import {
  ALL,
  type Carrier,
  type Freight,
  freightName,
  listed,
  loadedIn,
  move,
  pileOf,
  pilesOf,
  pocket,
  ROOM,
} from '../play/freight'
import type { Game } from '../play/game'
import type { Door } from '../play/spots'
import type { Effect } from '../sound/effects'
import type { Mark, Marks } from '../marks/marks'
import { BARROW_PLACES } from './barrow'
import { distance, place } from './drive'
import type { Fleet } from './fleet'
import { type Kind, KINDS } from './kinds'
import { type Pile, PILES } from './opentrailer'
import type { Vehicle } from './parked'

/** What lies around in the village and is not kept in the bag. */
export const LOOSE = ['leaves', 'snow', 'dung', 'straw'] as const
export type Loose = (typeof LOOSE)[number]
const NAMES: Record<Loose, string> = {
  leaves: 'Laub',
  snow: 'Schnee',
  dung: 'Mist',
  straw: 'Stroh',
}
/** So many pieces of it fill a wheelbarrow, and so many are in a heap of leaves. */
const FULL = 4
export const RAKED = 2

/** A heap says with one number what it is and how many pieces there are. */
const BASE = 20
export const heapSort = (what: Loose | Freight, count: number) =>
  ((LOOSE as readonly string[]).includes(what)
    ? LOOSE.indexOf(what as Loose)
    : LOOSE.length + ALL.indexOf(what as Freight)) *
    BASE +
  count
/** What lies in a heap, or null if this game does not know it. */
export function heapOf(
  sort: number,
): { what: Loose | Freight; count: number } | null {
  const n = Math.floor(sort / BASE),
    what = LOOSE[n] ?? ALL[n - LOOSE.length],
    count = sort % BASE
  return what && count ? { what, count } : null
}
const isLoose = (what: Loose | Freight): what is Loose =>
  (LOOSE as readonly string[]).includes(what)
/** The pile that it looks like. */
export const heapPile = (what: Loose | Freight): Pile =>
  isLoose(what) ? what : pileOf(what)

type Point = { x: number; y: number }

/** What wheelbarrows need from the village. */
export interface Yard {
  map: GameMap
  fleet: Fleet
  marks: Marks
  doors: readonly Door[]
  game(): Game
  keep(): void
  say(text: string): void
  sound(effect: Effect, volume?: number): void
  season(): SeasonName
  /** Is there open ground? */
  soft(x: number, y: number): boolean
  /** Clears the snow at a place; false if there is none to clear. */
  shovel(x: number, y: number): boolean
  worked(trade: string): number
  /** The neighbour behind this door says thank you. */
  thank(door: Door, words: string): void
  /** Shows the bag and the wheelbarrow side by side. */
  open(carrier: Carrier): void
}

export interface BarrowDeed {
  label: string
  key?: string
  run(): void
}

/** From this far beside it the player reaches into a wheelbarrow. */
const BESIDE = 16
/** From this far away of its front something is loaded, in units. */
const REACH = 26
const BALES = 38
const SHED = 44
const DUNGHILL = 60
/** Leaves are far enough from the houses there. */
const AWAY = 22 * M
/** Slower than this it stands. */
const STILL = 12
/** The server takes two changes only with a pause between them, in seconds. */
const PAUSE = 0.35
/** Heaps lie this far apart. */
const APART = 13

const isBarrow = (v: Vehicle) => !!(KINDS[v.kind] as Kind).pushed

/** A heap of leaves in a garden, which is there in every autumn. */
export interface Leaves extends Point {
  door: Door
}

/**
 * Loads wheelbarrows and tips them out. What a player has loaded stays theirs, whoever
 * pushes it; once it lies on the ground anybody can take it.
 */
export class Barrows {
  private readonly yard: Yard
  /** The one in which the load of the player lies. */
  private mine: Vehicle | null = null
  private loose: { what: Loose; count: number } | null = null
  /** Whoever thanks for the leaves that are in it. */
  private neighbours: Door[] = []
  private inside: Vehicle | null = null
  /** Things on their way to the ground. */
  private tipping: { at: Point[]; wait: number } | null = null
  /** Taken a moment ago, which the server has not told yet. */
  private readonly took = new Set<number>()
  private heaps?: Leaves[]
  private readonly bales: Point[]
  private readonly sheds: Point[]
  private readonly dunghills: Point[]

  constructor(yard: Yard) {
    this.yard = yard
    const { things, buildings } = yard.map.world,
      front = (look: string) =>
        buildings
          .filter((b) => b.look === look)
          .map((b) => ({
            x: (b.x + (b.door?.[0] ?? b.w / 2)) * M,
            y: (b.y + b.h) * M,
          }))
    this.bales = [
      ...things
        .filter(([kind]) => kind === 'straw_bales')
        .map(([, x, y]) => ({ x: x * M, y: y * M })),
      ...front('straw'),
    ]
    this.sheds = front('cows')
    this.dunghills = front('dung')
  }

  private get pushed(): Vehicle | null {
    const { driven } = this.yard.fleet
    return driven && isBarrow(driven) ? driven : null
  }

  private get goods() {
    return loadedIn(this.yard.game(), 'barrow')
  }

  /** Has the player anything in a wheelbarrow? */
  private get laden() {
    return !!this.loose || this.goods > 0
  }

  /** Is there nothing in it, or only what is the player's? */
  private own(v: Vehicle) {
    return v === this.mine || !v.piles?.length
  }

  /** Where the tub is emptied, and where somebody stands who fills it. */
  private front(v: Vehicle, along = 26): Point {
    const [x, y] = place(v, along, 0)
    return { x, y }
  }

  /** What can be done here; the first is the most likely. */
  deeds(man: Point): BarrowDeed[] {
    const { yard, pushed } = this,
      { fleet } = yard
    if (pushed) {
      if (Math.abs(pushed.speed) > STILL || fleet.accompanied) return []
      if (!this.own(pushed)) return []
      const out: BarrowDeed[] = [],
        found = this.around(pushed)
      if (found) out.push({ ...found, key: 'F' })
      // With something loose in it there is no room for things.
      else if (!this.loose && !this.tipping)
        out.push({
          label: 'Beladen',
          key: 'F',
          run: () => this.look(pushed),
        })
      if (this.mine === pushed && this.laden && !this.tipping)
        out.push({
          label: 'Auskippen',
          key: 'T',
          run: () => this.tip(pushed),
        })
      return out
    }
    if (fleet.ridden) return []
    const heap = this.heap(man, REACH),
      what = heap && heapOf(heap.sort)!.what,
      out: BarrowDeed[] = []
    if (heap && what && !isLoose(what))
      out.push({ label: 'Einsammeln', run: () => this.pick(heap) })
    const v = this.beside(man)
    if (v && this.own(v) && !(v === this.mine && this.loose) && !this.tipping)
      out.push({ label: 'Beladen', run: () => this.look(v) })
    return out
  }

  private beside({ x, y }: Point) {
    return this.yard.fleet.vehicles.find(
      (v) =>
        isBarrow(v) &&
        !this.yard.fleet.moved(v) &&
        distance(v, v.size, x, y) < BESIDE,
    )
  }

  /** Can the player still reach what they look into? */
  reaches(man: Point) {
    const { inside } = this
    return !!inside && (inside === this.pushed || this.beside(man) === inside)
  }

  private look(v: Vehicle) {
    if (this.loose) {
      // It stays behind in the other one.
      this.loose = null
      this.neighbours = []
    }
    this.mine = this.inside = v
    this.yard.open('barrow')
  }

  /** What can be loaded in front of this wheelbarrow. */
  private around(v: Vehicle): BarrowDeed | null {
    if (this.tipping) return null
    const { yard } = this,
      at = this.front(v, 12),
      heap = this.heap(at, REACH + 6),
      lies = heap && heapOf(heap.sort)!
    if (heap && lies) {
      if (!isLoose(lies.what)) {
        const what = lies.what
        if (!this.loose && this.goods + lies.count <= ROOM.barrow)
          return {
            label: 'Aufladen',
            run: () => {
              this.take(heap)
              this.mine = v
              pocket(yard.game(), what, lies.count)
              const left =
                lies.count - move(yard.game(), 'barrow', what, lies.count, true)
              if (left) yard.say('Nicht alles hat hineingepasst.')
              yard.keep()
              yard.sound('wood')
            },
          }
      } else if (this.fits(lies.what))
        return this.fill(v, lies.what, lies.count, () => this.take(heap))
    }
    const leaves = this.fits('leaves') && this.leaves(at, REACH + 6)
    if (leaves)
      return this.fill(v, 'leaves', RAKED, () => {
        yard.marks.add('raked', leaves.x, leaves.y)
        this.neighbours.push(leaves.door)
        yard.say(
          'Laub aufgeladen. Kipp es auf einer Wiese weit weg von den Häusern aus.',
        )
      })
    if (this.fits('dung') && !this.loose && near(this.sheds, at, SHED))
      return this.fill(v, 'dung', FULL, () =>
        yard.say('Mist aufgeladen. Bring ihn zum Misthaufen auf dem Hof.'),
      )
    if (this.fits('straw') && near(this.bales, at, BALES))
      return this.fill(v, 'straw', FULL, () =>
        yard.say('Stroh aufgeladen. Bring es den Kühen an die Stalltür.'),
      )
    const { x, y } = this.front(v)
    if (
      yard.season() === 'winter' &&
      this.fits('snow') &&
      (yard.map.edge(1, x, y) < 0 || yard.map.walk(x, y) < 0)
    )
      return {
        label: 'Schnee aufladen',
        run: () => {
          if (!yard.shovel(Math.round(x), Math.round(y))) return
          this.fill(v, 'snow', 1).run()
        },
      }
    return null
  }

  /** Is there room for more of it? */
  private fits(what: Loose) {
    const { loose } = this
    return loose
      ? loose.what === what && loose.count < FULL
      : !this.goods || this.mine === null
  }

  private fill(
    v: Vehicle,
    what: Loose,
    count: number,
    then?: () => void,
  ): BarrowDeed {
    return {
      label: `${NAMES[what]} aufladen`,
      run: () => {
        if (this.mine !== v) this.neighbours = []
        const before =
          this.mine === v && this.loose?.what === what ? this.loose.count : 0
        this.mine = v
        this.loose = { what, count: Math.min(FULL, before + count) }
        this.yard.sound('dig', 0.7)
        then?.()
      },
    }
  }

  /** The nearest heap that somebody has tipped out. */
  private heap({ x, y }: Point, far: number): Mark | undefined {
    const { marks, season } = this.yard
    let best: Mark | undefined
    for (const mark of marks.all()) {
      if (mark.kind !== 'heap' || this.took.has(mark.id)) continue
      const lies = heapOf(mark.sort),
        away = Math.hypot(mark.x - x, mark.y - y)
      if (!lies || away >= far) continue
      if (lies.what === 'snow' && season.call(this.yard) !== 'winter') continue
      best = mark
      far = away
    }
    return best
  }

  private take({ id, x, y }: Mark) {
    this.took.add(id)
    this.yard.marks.add('taken', x, y)
  }

  /** Puts a heap of things into the bag. */
  private pick(heap: Mark) {
    const { yard } = this,
      { what, count } = heapOf(heap.sort)! as { what: Freight; count: number },
      n = pocket(yard.game(), what, count)
    if (!n) return yard.say('Deine Tasche ist schon voll mit Holz.')
    this.take(heap)
    yard.keep()
    yard.sound('wood')
    yard.say(`${n} Mal ${freightName(what)} eingesammelt.`)
  }

  /** The snow in tipped out heaps, one for each piece, for a snowman. */
  get snow(): Point[] {
    return this.yard.marks.all().flatMap(({ kind, sort, x, y }) => {
      const lies = kind === 'heap' ? heapOf(sort) : null
      return lies?.what === 'snow' ? Array(lies.count).fill({ x, y }) : []
    })
  }

  /** All heaps of leaves in gardens that are still there. */
  get garden(): Leaves[] {
    const { season, marks } = this.yard
    if (season.call(this.yard) !== 'herbst') return []
    const gone = marks.all().filter(({ kind }) => kind === 'raked')
    return this.fallen.filter(
      ({ x, y }) => !gone.some((m) => Math.hypot(m.x - x, m.y - y) < 4),
    )
  }

  private leaves(at: Point, far: number) {
    return this.garden.find(({ x, y }) => Math.hypot(x - at.x, y - at.y) < far)
  }

  /** Under one tree in some of the gardens, the same in every game. */
  private get fallen(): Leaves[] {
    if (this.heaps) return this.heaps
    const { map, doors, soft } = this.yard,
      trees = map.world.things.filter(
        ([kind]) => kind === 'tree' || kind === 'blossom',
      ),
      heaps: Leaves[] = []
    for (const door of doors) {
      if (hash(door.x, door.y, 61) > 0.35) continue
      const tree = trees.find(
        ([, x, y]) => Math.hypot(x * M - door.x, y * M - door.y) < 13 * M,
      )
      if (!tree) continue
      for (const [u, v] of [
        [18, 12],
        [-18, 12],
        [0, 20],
      ]) {
        const x = Math.round(tree[1] * M + u),
          y = Math.round(tree[2] * M + v)
        if (!soft.call(this.yard, x, y)) continue
        if (heaps.every((h) => Math.hypot(h.x - x, h.y - y) > 60))
          heaps.push({ x, y, door })
        break
      }
    }
    return (this.heaps = heaps)
  }

  private tip(v: Vehicle) {
    const { yard, loose } = this,
      { map } = yard,
      at = this.front(v)
    const deliver = (what: string, thanks: string) => {
      yard.sound('dig')
      this.empty()
      yard.say(`${thanks} +${yard.worked(what)} Taler`)
    }
    if (loose?.what === 'dung' && near(this.dunghills, at, DUNGHILL))
      return this.paid(loose.count, () =>
        deliver('barrow', 'Der Mist ist weg. Danke!'),
      )
    if (loose?.what === 'straw' && near(this.sheds, at, SHED))
      return this.paid(loose.count, () =>
        deliver('barrow', 'Die Kühe freuen sich über das Stroh!'),
      )
    if (
      map.edge(1, at.x, at.y) < 0 ||
      map.onRails(at.x, at.y) ||
      map.water(at.x, at.y) < 4 ||
      map.blocked(at.x, at.y)
    )
      return yard.say('Hier kannst du nicht auskippen. Versuch es daneben.')
    yard.sound('dig')
    const x = Math.round(at.x),
      y = Math.round(at.y)
    if (loose) {
      this.clearAt(x, y)
      yard.marks.add('heap', x, y, heapSort(loose.what, loose.count))
      if (loose.what === 'leaves') this.raked(x, y)
      return this.empty()
    }
    // Side by side, each in front of the wheel.
    const [u, w] = [-Math.sin(v.angle), Math.cos(v.angle)],
      spots = listed(yard.game(), 'barrow').map((_, i) => {
        const across = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * APART
        return {
          x: Math.round(at.x + u * across),
          y: Math.round(at.y + w * across),
        }
      })
    this.tipping = { at: spots, wait: 0 }
  }

  /** Only a full load is paid for, so that nobody splits one. */
  private paid(count: number, run: () => void) {
    if (count >= FULL) run()
    else {
      this.empty()
      this.yard.say('Abgeladen. Für eine volle Schubkarre gibt es Taler.')
    }
  }

  /** Two heaps in one place would be the same one. */
  private clearAt(x: number, y: number) {
    const old = this.yard.marks.near('heap', x, y, 4)
    if (old) this.take(old)
  }

  /** Away from the houses the leaves bother nobody. */
  private raked(x: number, y: number) {
    const { yard, neighbours } = this,
      { doors } = yard
    if (!neighbours.length) return
    if (doors.some((d) => Math.hypot(d.x - x, d.y - y) < AWAY)) {
      yard.say('Hier liegt das Laub noch zu nah an den Häusern.')
      return
    }
    const coins = neighbours.reduce((sum) => sum + yard.worked('barrow'), 0)
    yard.say(`Danke fürs Laubfahren! +${coins} Taler`)
    yard.sound('thanks')
    for (const door of neighbours) yard.thank(door, 'Danke fürs Laubfahren!')
  }

  private empty() {
    this.loose = null
    this.neighbours = []
  }

  update(seconds: number, others: Map<number, { freight?: FreightNews }>) {
    const { yard, pushed } = this
    // After the game was loaded, the things lie in the next one that the player takes.
    if (pushed && !this.mine && this.goods && !pushed.piles?.length) {
      this.mine = pushed
      yard.say('Deine Ladung liegt noch in der Schubkarre.')
    }
    this.land(seconds)
    const all = yard.marks.all()
    for (const id of this.took)
      if (!all.some((mark) => mark.id === id)) this.took.delete(id)
    const theirs = new Map<number, number[]>()
    for (const { freight } of others.values())
      for (const { trailer, piles } of freight?.loads ?? [])
        theirs.set(trailer, piles)
    yard.fleet.vehicles.forEach((v, n) => {
      if (isBarrow(v))
        v.piles =
          v === this.mine && this.laden
            ? this.piles
            : (theirs.get(n)?.slice(0, BARROW_PLACES) ?? [])
    })
  }

  /** One thing after the other lands on the ground, and only then leaves the load. */
  private land(seconds: number) {
    const { tipping, yard } = this
    if (!tipping) return
    tipping.wait -= seconds
    if (tipping.wait > 0) return
    tipping.wait = PAUSE
    const game = yard.game(),
      [first] = listed(game, 'barrow'),
      at = tipping.at.shift()
    if (!first || !at) {
      this.tipping = null
      return
    }
    const [what, count] = first,
      load = game.freight!.barrow!
    this.clearAt(at.x, at.y)
    yard.marks.add('heap', at.x, at.y, heapSort(what, count))
    delete load[what]
    yard.keep()
    yard.sound('wood')
  }

  private get piles(): number[] {
    const { loose } = this
    return loose
      ? Array<number>(loose.count).fill(PILES.indexOf(loose.what))
      : pilesOf(this.yard.game(), 'barrow', BARROW_PLACES)
  }

  /** What the others have to know of the load. */
  get news(): NonNullable<FreightNews['loads']> {
    const { mine } = this
    return mine && this.laden
      ? [{ trailer: this.yard.fleet.vehicles.indexOf(mine), piles: this.piles }]
      : []
  }
}

const near = (places: readonly Point[], { x, y }: Point, far: number) =>
  places.some((p) => Math.hypot(p.x - x, p.y - y) < far)
