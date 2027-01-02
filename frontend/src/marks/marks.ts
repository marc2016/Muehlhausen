import { recall, remember } from '../storage'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** How long a change of each kind lasts, and how many a player can have. As in Marks.java. */
const RULES = {
  felled: { life: 24 * HOUR, most: 120 },
  trunk: { life: 10 * MINUTE, most: 10 },
  sawdust: { life: 10 * MINUTE, most: 10 },
  hole: { life: 10 * MINUTE, most: 5 },
  cleared: { life: 2 * HOUR, most: 600 },
  grit: { life: 2 * HOUR, most: 400 },
  snowman: { life: 24 * HOUR, most: 3 },
  flower: { life: 7 * 24 * HOUR, most: 20 },
  tree: { life: 365 * 24 * HOUR, most: 20 },
  /** A beer that is there for everybody, and that somebody took it or a heap. */
  beer: { life: 24 * HOUR, most: 12 },
  taken: { life: 1000, most: 10 },
  /** A toy in a stream; it drifts, so many may start in one place. */
  toy: { life: 15 * MINUTE, most: 8 },
  /** A lantern in the sky; it drifts as well. */
  lantern: { life: 4 * MINUTE, most: 20 },
  /** What was tipped out of a wheelbarrow, and a heap of leaves that is gone. */
  heap: { life: 24 * HOUR, most: 20 },
  raked: { life: 24 * HOUR, most: 60 },
  /** What a forklift has set down, and what it has taken from its first place. */
  cargo: { life: 24 * HOUR, most: 40 },
  lifted: { life: 24 * HOUR, most: 60 },
  /** A mended pothole, a place without litter or weeds, or an emptied bin. */
  tidied: { life: 6 * HOUR, most: 120 },
} as const
export type MarkKind = keyof typeof RULES
/** They leave the place where they start. */
const DRIFTING: MarkKind[] = ['toy', 'lantern']

/** Cargo stands on other cargo, so two of them in one place differ by their level. */
const PER_LEVEL = 80
const BLOCK = 3 * PER_LEVEL
const levelOf = (kind: MarkKind, sort: number) =>
  kind === 'cargo'
    ? Math.floor((sort % BLOCK) / PER_LEVEL)
    : kind === 'lifted' || kind === 'taken'
      ? sort
      : 0

export const SAME = 4
export const TIDY = 'tidied' satisfies MarkKind
export const HOLE = 16

/** Something a player has changed in the village. */
export interface Mark {
  id: number
  kind: MarkKind
  /** Which flower or tree was planted, which beer, toy or lantern it is, what lies in a heap, or what cargo it is. */
  sort: number
  x: number
  y: number
  /** When it was made, by the clock of this device. */
  born: number
  /** A planted tree that was just felled and begins anew. */
  again?: true
}

/** What the server tells: ages, so that the clocks may differ. */
export interface MarkNews {
  marks: (Omit<Mark, 'born' | 'again'> & { age: number })[]
  gone: number[]
}

export type Stage = 'stump' | 'sprout' | 'young' | 'grown'

/** What has become of a tree so long after it was felled, or of a plant. */
export const stageAt = (age: number): Stage =>
  age < HOUR
    ? 'stump'
    : age < 8 * HOUR
      ? 'sprout'
      : age < 24 * HOUR
        ? 'young'
        : 'grown'

const near = (a: { x: number; y: number }, x: number, y: number, far: number) =>
  Math.hypot(a.x - x, a.y - y) < far

const isMark = (value: unknown): value is Mark => {
  const mark = value as Mark | null
  return (
    !!mark &&
    Object.hasOwn(RULES, mark.kind) &&
    [mark.id, mark.sort, mark.x, mark.y, mark.born].every(Number.isFinite)
  )
}

/**
 * What the players have changed in the village. The server keeps it for all; without
 * one the same rules apply here, and this browser keeps it.
 */
export class Marks {
  private readonly tell?: (
    kind: MarkKind,
    sort: number,
    x: number,
    y: number,
  ) => void
  private readonly now: () => number
  private marks = new Map<number, Mark>()
  /** Gone before they were heard of; messages may overtake each other. */
  private gone = new Set<number>()
  /** Has the server sent marks since the connection was made? */
  private shared = false
  private next = -1
  /** Rises with every change. */
  version = 0

  /** `tell` sends a change to the server; without it there is none. */
  constructor(tell?: Marks['tell'], now: () => number = Date.now) {
    this.tell = tell
    this.now = now
    if (tell) return
    try {
      const kept = JSON.parse(recall('marks') ?? '[]') as unknown
      if (Array.isArray(kept))
        for (const mark of kept.filter(isMark))
          this.marks.set(this.next, { ...mark, id: this.next-- })
    } catch {
      // Not written by this game.
    }
  }

  /** The connection is lost; what happens now is only seen here. */
  disconnect() {
    this.shared = false
  }

  hear({ marks, gone }: MarkNews) {
    this.version++
    if (!this.shared) {
      this.shared = true
      this.marks.clear()
      this.gone.clear()
    }
    for (const { age, ...mark } of marks) {
      if (this.gone.has(mark.id) || !Object.hasOwn(RULES, mark.kind)) continue
      const again =
        mark.kind === 'tree' &&
        gone.some((id) => this.marks.get(id)?.kind === 'tree')
      this.marks.set(mark.id, {
        ...mark,
        born: this.now() - age,
        ...(again && { again }),
      })
    }
    for (const id of gone) {
      this.gone.add(id)
      this.marks.delete(id)
    }
  }

  /** The player fells, digs, clears or plants something. */
  add(kind: MarkKind, x: number, y: number, sort = 0) {
    if (this.shared) return this.tell?.(kind, sort, x, y)
    const { marks } = this,
      here = this.all(),
      planted =
        kind === 'felled' &&
        here.find((m) => m.kind === 'tree' && near(m, x, y, SAME)),
      mark: Mark = planted
        ? { ...planted, again: true, id: this.next--, born: this.now() }
        : { id: this.next--, kind, sort, x, y, born: this.now() }
    if (planted) marks.delete(planted.id)
    // A bin gets full again, so the newest time counts.
    else if (kind === TIDY) {
      for (const m of here)
        if (m.kind === kind && near(m, x, y, SAME)) marks.delete(m.id)
    } else if (
      !DRIFTING.includes(kind) &&
      here.some(
        (m) =>
          m.kind === kind &&
          near(m, x, y, SAME) &&
          levelOf(kind, m.sort) === levelOf(kind, sort),
      )
    )
      return
    if (kind === 'flower' || kind === 'tree')
      for (const m of here)
        if (m.kind === 'hole' && near(m, x, y, HOLE)) marks.delete(m.id)
    if (kind === 'sawdust')
      for (const m of here)
        if (m.kind === 'trunk' && near(m, x, y, SAME)) marks.delete(m.id)
    if (kind === 'taken')
      for (const m of here)
        if (
          // From 1 on it tells the level of the cargo that was taken.
          (sort
            ? m.kind === 'cargo' && levelOf('cargo', m.sort) === sort - 1
            : ['beer', 'heap'].includes(m.kind)) &&
          near(m, x, y, SAME)
        )
          marks.delete(m.id)
    const own = here.filter((m) => m.kind === kind)
    if (own.length >= RULES[kind].most) marks.delete(own[0].id)
    marks.set(mark.id, mark)
    this.version++
    if (!this.tell) remember('marks', JSON.stringify(this.all()))
  }

  /** Everything that can still be seen, the oldest first. */
  all(): Mark[] {
    const now = this.now()
    for (const [id, { kind, born }] of this.marks)
      if (now - born > RULES[kind].life) this.marks.delete(id)
    return [...this.marks.values()]
  }

  age(mark: Mark) {
    return this.now() - mark.born
  }

  /** The nearest mark of a kind around a place. */
  near(kind: MarkKind, x: number, y: number, far: number): Mark | undefined {
    let best: Mark | undefined
    for (const mark of this.all())
      if (mark.kind === kind && near(mark, x, y, far)) {
        best = mark
        far = Math.hypot(mark.x - x, mark.y - y)
      }
    return best
  }
}
