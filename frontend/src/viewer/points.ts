/** A spot that was marked for Claude, in metres as in world.json. */
export interface Point {
  id: string
  n: number
  x: number
  y: number
  street: string
  text: string
  /** In ISO format. */
  at: string
}

/** What Claude shows: the map goes there. */
export interface Hint {
  x: number
  y: number
  text: string
  at: string
}

interface Snap {
  id: string
  exists: boolean
  data(): Record<string, unknown> | undefined
  metadata: { fromCache: boolean }
}
interface Ref {
  set(data: object): Promise<void>
  delete(): Promise<void>
  onSnapshot(next: (snap: Snap) => void, error: () => void): void
}
interface Database {
  doc(path: string): Ref
  collection(path: string): {
    onSnapshot(
      next: (snap: { docs: Snap[]; metadata: Snap['metadata'] }) => void,
      error: () => void,
    ): void
  }
}
interface Claude {
  use(name: 'db'): Promise<Database | null>
}

const number = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined
const words = (value: unknown) => (typeof value === 'string' ? value : '')

/** Reads a point from the database, where others may have written it. */
export function pointOf(
  id: string,
  data: Record<string, unknown> = {},
): Point | undefined {
  const x = number(data.x),
    y = number(data.y)
  if (x === undefined || y === undefined) return undefined
  return {
    id,
    n: number(data.n) ?? 0,
    x,
    y,
    street: words(data.street),
    text: words(data.text),
    at: words(data.at),
  }
}

/** So old a hint may be when the page is opened, in milliseconds. */
const FRESH = 10 * 60_000

/** Keeps the points in the database of the artifact, or for as long as the page is open. */
export class Points {
  private all = new Map<string, Point>()
  private db?: Database
  private readonly changed: () => void
  /** What is to be written next to a document, while the last is still under way. */
  private readonly waiting = new Map<string, object | null>()
  private readonly busy = new Set<string>()
  /** Can Claude read along? Not known at first. */
  shared?: boolean

  constructor(changed: () => void) {
    this.changed = changed
  }

  get list() {
    return [...this.all.values()].sort((a, b) => a.n - b.n)
  }

  async connect(hint: (hint: Hint) => void) {
    const { claude } = window as { claude?: Claude },
      db = await claude?.use('db').catch(() => null)
    if (!db) return this.share(false)
    this.db = db
    // Marked before the connection was there.
    for (const point of this.all.values()) this.write(point)
    db.collection('points').onSnapshot(
      ({ docs, metadata }) => {
        const unsaved = [...this.waiting, ...[...this.busy].map((p) => [p])]
          .map(([path]) => this.all.get(String(path).slice('points/'.length)))
          .filter((point) => !!point)
        this.all = new Map(
          docs.flatMap((doc) => {
            const point = pointOf(doc.id, doc.data())
            return point ? [[doc.id, point]] : []
          }),
        )
        for (const point of unsaved) this.all.set(point.id, point)
        if (metadata.fromCache) this.changed()
        else this.share(true)
      },
      () => this.share(false),
    )
    let seen = ''
    db.doc('show/now').onSnapshot(
      (snap) => {
        const point = pointOf('', snap.data())
        if (!point || point.at === seen) return
        seen = point.at
        if (Date.now() - Date.parse(point.at) < FRESH) hint(point)
      },
      () => {},
    )
  }

  add(x: number, y: number, street: string): Point {
    const point = {
      id: crypto.randomUUID(),
      n: 1 + Math.max(0, ...this.list.map(({ n }) => n)),
      x,
      y,
      street,
      text: '',
      at: new Date().toISOString(),
    }
    this.all.set(point.id, point)
    this.write(point)
    this.changed()
    return point
  }

  say(id: string, text: string) {
    const point = this.all.get(id)
    if (!point || point.text === text) return
    const said = { ...point, text }
    this.all.set(id, said)
    this.write(said)
    this.changed()
  }

  remove(id: string) {
    this.all.delete(id)
    void this.save(`points/${id}`, null)
    this.changed()
  }

  /** Tells Claude what is in view. */
  look(view: object) {
    void this.save('view/now', { ...view, at: new Date().toISOString() })
  }

  private write({ id, ...data }: Point) {
    void this.save(`points/${id}`, data)
  }

  /** One write at a time for each document; of several that wait only the last counts. */
  private async save(path: string, data: object | null) {
    if (!this.db) return
    this.waiting.set(path, data)
    if (this.busy.has(path)) return
    this.busy.add(path)
    for (let next; (next = this.waiting.get(path)) !== undefined;) {
      this.waiting.delete(path)
      const doc = this.db.doc(path)
      try {
        await (next ? doc.set(next) : doc.delete())
        if (this.shared === false) this.share(true)
      } catch {
        this.share(false)
      }
    }
    this.busy.delete(path)
  }

  private share(shared: boolean) {
    this.shared = shared
    this.changed()
  }
}
