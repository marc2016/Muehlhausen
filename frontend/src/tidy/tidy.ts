import { hash, type SeasonName, wintry } from '../map/art'
import type { View } from '../map/life'
import { type GameMap, type Item, M } from '../map/map'
import { TIDY, type Marks } from '../marks/marks'
import type { Walker } from '../map/player'
import type { Spot } from '../play/spots'
import type { Effect } from '../sound/effects'
import type { Task } from '../todo/todo'
import { graffiti, litter, looseStones, pothole, rubbish, weed } from './art'
import {
  atStreets,
  BEFORE,
  binsOf,
  type Finder,
  inJoints,
  inPaving,
  inStreets,
  jointed,
  onWalls,
  wallsOf,
} from './places'

/** What makes the village untidy. The order is that of the marks of what was tidied. */
export const KINDS = [
  'pothole',
  'litter',
  'weeds',
  'bin',
  'graffiti',
  'stones',
] as const
export type Kind = (typeof KINDS)[number]

const MINUTE = 60
const HOUR = 60 * MINUTE

/** Every `every` seconds there is another one, and it waits for `lasts` seconds. */
const TIMES: Record<Exclude<Kind, 'bin'>, { every: number; lasts: number }> = {
  pothole: { every: 10 * MINUTE, lasts: 4 * HOUR },
  litter: { every: 6 * MINUTE, lasts: 2 * HOUR },
  weeds: { every: 15 * MINUTE, lasts: 6 * HOUR },
  graffiti: { every: 15 * MINUTE, lasts: 6 * HOUR },
  stones: { every: 20 * MINUTE, lasts: 5 * HOUR },
}
const TIMED = ['pothole', 'litter', 'weeds', 'graffiti', 'stones'] as const
/** A bin is emptied by others once in so many seconds, and is full for the last part. */
const ROUND = 4 * HOUR
const FULL = 1.5 * HOUR

const TEXTS: Record<
  Kind,
  { title: string; one: string; many: string; how: string; done: string }
> = {
  pothole: {
    title: 'Schlaglöcher flicken',
    one: 'Schlagloch',
    many: 'Schlaglöcher',
    how: 'Füll es mit Asphalt und stampf ihn fest.',
    done: 'Das Schlagloch ist geflickt!',
  },
  litter: {
    title: 'Müll aufsammeln',
    one: 'Stelle mit Müll',
    many: 'Stellen mit Müll',
    how: 'Heb alles auf, was dort liegt.',
    done: 'Hier ist es wieder sauber!',
  },
  weeds: {
    title: 'Unkraut jäten',
    one: 'Stelle mit Unkraut',
    many: 'Stellen mit Unkraut',
    how: 'Je länger es wächst, desto weiter breitet es sich aus.',
    done: 'Das Unkraut ist weg!',
  },
  bin: {
    title: 'Mülleimer leeren',
    one: 'voller Mülleimer',
    many: 'volle Mülleimer',
    how: 'Leer ihn, bevor noch mehr daneben fällt.',
    done: 'Der Mülleimer ist leer!',
  },
  graffiti: {
    title: 'Graffiti überstreichen',
    one: 'besprühte Wand',
    many: 'besprühte Wände',
    how: 'Streich sie, bis nichts mehr zu sehen ist.',
    done: 'Die Wand ist wie neu!',
  },
  stones: {
    title: 'Pflastersteine einsetzen',
    one: 'Stelle mit losen Steinen',
    many: 'Stellen mit losen Steinen',
    how: 'Setz die Steine wieder ein und klopf sie fest.',
    done: 'Das Pflaster ist wieder fest!',
  },
}

/** From so far away the player reaches something, in units. */
const REACH = 22
/** Milliseconds between two strokes of the work. */
const STROKE = 450
/** Strokes with the asphalt, and with the tamper after it. */
const FILL = 2
const TAMP = 1
/** So many stones lie beside their gaps. */
const STONES = 3
/** Strokes with the paint roller for a large picture, and for a small one. */
const ROLLS = { large: 4, small: 2 }
/** So many tufts grow at most, this far from the first, and so many come out at once. */
const TUFTS = 15
const SPREAD = 3 * M
const HANDFUL = 3
/** Wheels feel a hole from so far away, in units, if they are faster than this. */
const WHEELS = 11
const SLOW = 35

/** So far in front of its middle a sweeper has its brushes, and so wide they reach. */
const BRUSHES = 19
const WIDE = 15
/** Faster than this they miss everything. */
const BRUSHING = 60

/** One untidy place. */
export interface Mess extends Spot {
  /** Never used again for another one, and the same in every game. */
  id: string
  kind: Kind
  /** When it came up, in seconds since 1970. */
  since: number
  until: number
  salt: number
  /** Is it a large picture on a wall? */
  large?: boolean
}

/** What is left of a place that the player has begun with. */
interface Work {
  strokes: number
  /** The pieces or tufts that are still there. */
  left?: Spot[]
  /** So many tufts there were. */
  all: number
}

export interface Around {
  map: GameMap
  marks: Marks
  parked: readonly Spot[]
  /** The time in seconds since 1970, the same for all players. */
  now(): number
  season(): SeasonName
  say(text: string): void
  sound(effect: Effect): void
  /** Counts what was done and returns what it pays. */
  worked(trade: string, times: number): number
}

/** Whoever works looks at it. */
type Worker = Spot & Partial<Pick<Walker, 'side'>>

const rolls = ({ large }: Mess) => (large ? ROLLS.large : ROLLS.small)
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * Potholes, litter, weeds and full bins. Where and when follows from the time alone;
 * what somebody has tidied is a mark, which the server tells all players.
 */
export class Tidy {
  private readonly around: Around
  private readonly finders: Record<Exclude<Kind, 'bin'>, [Finder, Finder]>
  private readonly bins: Spot[]
  private readonly spots = new Map<string, Spot | null>()
  private readonly works = new Map<string, Work>()
  /** What the player has tidied; the server tells of it a little later. */
  private readonly ended = new Set<string>()
  /** Where weeds can grow around a place, in the order in which they do. */
  private readonly joints = new Map<string, Spot[]>()
  private open: Mess[] = []
  private mended: Mess[] = []
  private next = 0
  private stroke = 0
  private bumped: string | null = null

  constructor(around: Around) {
    const { map, parked } = around,
      walls = wallsOf(map),
      paving = inPaving(map)
    this.around = around
    const both = (find: (town: boolean) => Finder): [Finder, Finder] => [
      find(false),
      find(true),
    ]
    this.finders = {
      pothole: both((town) => inStreets(map, parked, town)),
      litter: both((town) => atStreets(map, town)),
      weeds: both((town) => inJoints(map, town)),
      graffiti: both((town) => onWalls(walls, town)),
      // Only the town has squares and yards of stones.
      stones: both(() => paving),
    }
    this.bins = binsOf(map)
  }

  /** Call it for every frame. At the start it finds only one place each time. */
  update(finds = 1) {
    const now = this.around.now()
    this.look(now, finds)
    if (now < this.next) return
    this.next = now + 1
    this.sort(now)
  }

  /** What is untidy now. */
  get all(): readonly Mess[] {
    return this.open
  }

  /** Is it still untidy there, has the player tidied it, or did it end without them? */
  state(id: string): 'open' | 'done' | 'gone' {
    if (this.ended.has(id)) return 'done'
    return this.open.some((mess) => mess.id === id) ? 'open' : 'gone'
  }

  /** What is to be done about such a place. */
  about = (kind: Kind) => TEXTS[kind]

  /** One task for each kind, which leads to the nearest place. */
  tasks(from: Spot): Task[] {
    const day = Math.floor(this.around.now() / 86400)
    return KINDS.flatMap((kind) => {
      const list = this.open.filter((mess) => mess.kind === kind)
      if (!list.length) return []
      const at = list.reduce((a, b) => (far(b, from) < far(a, from) ? b : a)),
        { title, one, many, how } = TEXTS[kind],
        street = this.around.map.street(at.x, at.y)
      return [
        {
          id: `tidy-${kind}-${day}`,
          title,
          text: `${list.length === 1 ? `Noch 1 ${one}` : `${list.length} ${many}`}${street ? `, am nächsten: ${street}` : ''}. ${how}`,
          at: { x: at.x, y: at.y },
          always: true,
        },
      ]
    })
  }

  /** What the player can do here. */
  deed(man: Worker): { label: string; run(): void } | null {
    let best: Mess | undefined,
      least = REACH
    for (const mess of this.open) {
      // Quicker than looking at every tuft in the village.
      if (far(mess, man) > SPREAD + REACH) continue
      const way = Math.min(
        ...(this.pieces(mess) ?? [mess]).map((piece) => far(piece, man)),
      )
      if (way < least) [best, least] = [mess, way]
    }
    if (!best) return null
    const mess = best
    return { label: this.label(mess), run: () => this.work(mess, man) }
  }

  /** Does a wheel hit a hole? It tells only once of each. */
  bump(at: Spot, speed: number): boolean {
    const hole = this.open.find(
        (mess) => mess.kind === 'pothole' && far(mess, at) < WHEELS,
      ),
      before = this.bumped
    this.bumped = hole?.id ?? null
    return !!hole && hole.id !== before && Math.abs(speed) > SLOW
  }

  /** The brushes of a sweeper take along what lies or grows under them. */
  sweep({ x, y, angle, speed }: Spot & { angle: number; speed: number }) {
    if (Math.abs(speed) < 3 || Math.abs(speed) > BRUSHING) return
    const brush = {
      x: x + Math.cos(angle) * BRUSHES,
      y: y + Math.sin(angle) * BRUSHES,
    }
    for (const mess of this.open) {
      if (mess.kind !== 'litter' && mess.kind !== 'weeds') continue
      if (far(mess, brush) > SPREAD + WIDE) continue
      if (!this.pieces(mess)!.some((piece) => far(piece, brush) < WIDE))
        continue
      const work = this.begin(mess)
      work.left = work.left!.filter((piece) => far(piece, brush) >= WIDE)
      this.around.sound('swish')
      if (!work.left.length) this.finish(mess, work)
    }
  }

  /** What lies on the ground (`flat`), or stands on it, in this part of the map. */
  items(view: View, flat: boolean): Item[] {
    const season = this.around.season(),
      seen = ({ x, y }: Spot) =>
        x > view.x - 40 &&
        x < view.x + view.w + 40 &&
        y > view.y - 40 &&
        y < view.y + view.h + 40,
      list: Item[] = [],
      add = (
        id: object,
        c: Item['c'],
        x: number,
        bottom: number,
        base: number,
      ) =>
        list.push({
          id,
          c,
          x: Math.round(x - c.w / 2),
          y: Math.round(bottom - c.h),
          base,
        })
    if (flat) {
      for (const mess of [...this.mended, ...this.open]) {
        if (mess.kind !== 'pothole' || !seen(mess)) continue
        const strokes =
            this.ended.has(mess.id) || this.mended.includes(mess)
              ? FILL + TAMP
              : (this.works.get(mess.id)?.strokes ?? 0),
          c = pothole(mess.salt % 3, strokes, wintry(season))
        add(this.idOf(mess.id), c, mess.x, mess.y + c.h / 2, -0.57)
      }
      for (const mess of this.open) {
        if (mess.kind !== 'stones' || !seen(mess)) continue
        const c = looseStones(
          mess.salt % 3,
          this.works.get(mess.id)?.strokes ?? 0,
          this.around.map.cover(mess.x, mess.y) === 'cobbles',
        )
        add(this.idOf(mess.id), c, mess.x, mess.y + c.h / 2, -0.57)
      }
      return list
    }
    for (const mess of this.open) {
      if (!seen(mess) || mess.kind === 'stones') continue
      if (mess.kind === 'bin') {
        const full = (this.around.now() - mess.since) / FULL
        add(
          this.idOf(mess.id),
          rubbish(full < 0.35 ? 0 : 1, mess.salt),
          mess.x,
          mess.y + 2,
          mess.y + 0.3,
        )
      } else if (mess.kind === 'graffiti') {
        const gone = (this.works.get(mess.id)?.strokes ?? 0) / rolls(mess)
        add(
          this.idOf(mess.id),
          graffiti(mess.salt, !!mess.large, gone),
          mess.x,
          mess.y - BEFORE - 5,
          // On the wall, but behind whoever stands in front of it.
          mess.y - BEFORE + 0.1,
        )
      } else if (mess.kind !== 'pothole')
        for (const piece of this.pieces(mess)!)
          add(
            piece,
            mess.kind === 'litter'
              ? litter(piece.x + piece.y)
              : weed(piece.x * 3 + piece.y, season),
            piece.x,
            piece.y + 2,
            piece.y,
          )
    }
    return list
  }

  /** Pictures of the same thing need the same object in every frame. */
  private readonly ids = new Map<string, object>()
  private idOf(id: string): object {
    let one = this.ids.get(id)
    if (!one) this.ids.set(id, (one = {}))
    return one
  }

  /** Finds the places that come up. */
  private look(now: number, finds: number) {
    for (const kind of TIMED) {
      if (kind === 'weeds' && !this.grows) continue
      for (const n of slots(kind, now)) {
        const id = `${kind}-${n}`
        if (this.spots.has(id)) continue
        if (finds-- <= 0) return
        // Every other one is in the town.
        this.spots.set(
          id,
          this.finders[kind][n % 2](Math.floor(n / 2) % 1e6) ?? null,
        )
      }
    }
  }

  /** Nothing grows in winter. */
  private get grows() {
    const season = this.around.season()
    return !wintry(season) && season !== 'kahl'
  }

  private sort(now: number) {
    const { marks } = this.around,
      done = marks.all().filter(({ kind }) => kind === 'tidied'),
      time = Date.now() / 1000,
      known: Mess[] = []
    for (const kind of TIMED) {
      if (kind === 'weeds' && !this.grows) continue
      const { every, lasts } = TIMES[kind]
      for (const n of slots(kind, now)) {
        const id = `${kind}-${n}`,
          spot = this.spots.get(id)
        // Two sprayers may choose the same wall; the second finds it taken.
        if (
          spot &&
          !(
            kind === 'graffiti' &&
            known.some(({ x, y }) => x === spot.x && y === spot.y)
          )
        )
          known.push({
            ...spot,
            id,
            kind,
            since: n * every,
            until: n * every + lasts,
            salt: n % 997,
          })
      }
    }
    this.bins.forEach((bin, n) => {
      const after = Math.floor(hash(n, 0, 531) * ROUND),
        turn = Math.floor((now - after) / ROUND),
        until = after + (turn + 1) * ROUND
      if (now >= until - FULL)
        known.push({
          ...bin,
          id: `bin-${n}-${turn}`,
          kind: 'bin',
          since: until - FULL,
          until,
          salt: n,
        })
    })
    this.open = []
    this.mended = []
    for (const mess of known) {
      const over =
        this.ended.has(mess.id) ||
        done.some(
          (mark) =>
            mark.sort === KINDS.indexOf(mess.kind) &&
            far(mark, mess) < 4 &&
            // Both by the clock of this device
            time - mark.born / 1000 < now - mess.since,
        )
      if (!over) this.open.push(mess)
      else if (mess.kind === 'pothole') this.mended.push(mess)
    }
    const ids = new Set(known.map(({ id }) => id))
    for (const map of [this.works, this.joints, this.ids])
      for (const id of map.keys()) if (!ids.has(id)) map.delete(id)
    for (const id of this.ended) if (!ids.has(id)) this.ended.delete(id)
    for (const id of this.spots.keys()) {
      const [kind, n] = id.split('-') as [Exclude<Kind, 'bin'>, string]
      if (+n * TIMES[kind].every + TIMES[kind].lasts < now)
        this.spots.delete(id)
    }
  }

  /** The single things that lie or grow at a place, or none if it is one thing. */
  private pieces(mess: Mess): Spot[] | undefined {
    if (mess.kind !== 'litter' && mess.kind !== 'weeds') return undefined
    const left = this.works.get(mess.id)?.left
    if (left) return left
    const all = this.grown(mess)
    if (mess.kind === 'litter') return all
    const age = (this.around.now() - mess.since) / (mess.until - mess.since)
    // They spread quickly at first and then fill the gaps.
    return all.slice(0, Math.max(2, Math.ceil(Math.sqrt(age) * all.length)))
  }

  /** All that can come to lie or grow there. */
  private grown({ id, kind, x, y, salt }: Mess): Spot[] {
    let all = this.joints.get(id)
    if (all) return all
    const { map } = this.around
    all = [{ x, y }]
    const most = kind === 'litter' ? 3 + (salt % 3) : TUFTS
    for (let k = 0; k < 120 && all.length < most; k++) {
      const turn = hash(salt, k, 541) * 2 * Math.PI,
        // The later ones come up further out.
        way =
          kind === 'litter'
            ? 8 + hash(salt, k, 542) * 12
            : 4 + (SPREAD * (k + 8 * hash(salt, k, 542))) / 60,
        one = {
          x: Math.round(x + Math.cos(turn) * Math.min(way, SPREAD)),
          y: Math.round(y + Math.sin(turn) * Math.min(way, SPREAD) * 0.8),
        }
      if (
        (kind === 'litter'
          ? map.edge(1, one.x, one.y) > 0 && !map.blocked(one.x, one.y)
          : jointed(map, one.x, one.y)) &&
        all.every((other) => far(other, one) >= 5)
      )
        all.push(one)
    }
    this.joints.set(id, all)
    return all
  }

  private label({ id, kind }: Mess): string {
    if (kind === 'litter') return 'Müll aufheben'
    if (kind === 'weeds') return 'Jäten'
    if (kind === 'bin') return 'Leeren'
    if (kind === 'graffiti') return 'Überstreichen'
    const strokes = this.works.get(id)?.strokes ?? 0
    if (kind === 'stones')
      return strokes < STONES ? 'Stein einsetzen' : 'Festklopfen'
    return strokes < FILL ? 'Auffüllen' : 'Feststampfen'
  }

  private begin(mess: Mess): Work {
    let work = this.works.get(mess.id)
    if (!work) {
      // From now on no more tufts come up.
      const left = this.pieces(mess)?.slice()
      work = { strokes: 0, left, all: left?.length ?? 0 }
      this.works.set(mess.id, work)
    }
    return work
  }

  private work(mess: Mess, man: Worker) {
    const time = performance.now(),
      { around } = this
    if (time < this.stroke || this.ended.has(mess.id)) return
    this.stroke = time + STROKE
    const work = this.begin(mess)
    work.strokes++
    const { left } = work
    if (left) {
      left.sort((a, b) => far(a, man) - far(b, man))
      left.splice(0, mess.kind === 'weeds' ? HANDFUL : 1)
      around.sound(mess.kind === 'weeds' ? 'dig' : 'find')
      if (left.length) return
    } else if (mess.kind === 'pothole') {
      around.sound(work.strokes > FILL ? 'land' : 'strew')
      if (work.strokes < FILL + TAMP) return
    } else if (mess.kind === 'stones') {
      around.sound(work.strokes > STONES ? 'land' : 'clink')
      if (work.strokes <= STONES) return
    } else if (mess.kind === 'graffiti') {
      man.side = 3
      around.sound('swish')
      if (work.strokes < rolls(mess)) return
    } else around.sound('clatter')
    this.finish(mess, work)
  }

  /** It is tidy there, and the player gets something for it. */
  private finish(mess: Mess, work: Work) {
    const { around } = this
    this.ended.add(mess.id)
    this.open = this.open.filter((one) => one !== mess)
    if (mess.kind === 'pothole') this.mended.push(mess)
    around.marks.add(TIDY, mess.x, mess.y, KINDS.indexOf(mess.kind))
    // Whoever pulls more weeds gets more.
    const coins = around.worked(
      mess.kind,
      mess.kind === 'weeds' ? Math.ceil(work.all / HANDFUL) : 1,
    )
    around.say(`${TEXTS[mess.kind].done} +${coins} Taler`)
  }
}

/** The numbers of those that are there now, the oldest first. */
function slots(kind: Exclude<Kind, 'bin'>, now: number): number[] {
  const { every, lasts } = TIMES[kind],
    last = Math.floor(now / every),
    count = lasts / every
  return Array.from({ length: count }, (_, i) => last - count + 1 + i)
}
