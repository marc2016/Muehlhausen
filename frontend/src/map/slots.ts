/** The side of a page in pixels, and that of the squares it is divided into. */
export const PAGE = 1024
const SQUARE = 256
/** Sides of a slot; a picture takes the next larger one. */
const SIDES = [16, 24, 32, 48, 64, 96, 128, SQUARE]
/** Pages are added up to this number before pictures that were just in use make room. */
const PAGES = 6
/** Milliseconds for which a picture that nobody shows is kept in any case. */
const RECENT = 10_000
/** After this time it leaves, even if its room is not needed. */
const OLD = 30_000

/** Where a picture lies on the pages. */
export interface Slot {
  page: number
  x: number
  y: number
  w: number
  h: number
}

interface Square {
  page: number
  x: number
  y: number
  w: number
  h: number
  /** Slots of this square that are free. */
  free: Slot[]
  size: number
}

interface Entry {
  slot: Slot
  square: Square
  count: number
  /** When it was last let go. */
  at: number
}

/** The side of the slot for so many pixels, or undefined if it is too large. */
const side = (pixels: number) => SIDES.find((s) => s >= pixels)

/**
 * Shares the room on a few large pages between many small pictures. Pictures
 * that are no longer shown stay until their room is needed, because most of
 * them come back, such as the steps of someone who walks.
 */
export class Slots<T> {
  private readonly entries = new Map<T, Entry>()
  /** Squares by the size of their slots; the empty ones of each page are in `spare`. */
  private readonly squares = new Map<string, Square[]>()
  private readonly spare = new Map<number, Square[]>()
  private nextPage = 0
  private readonly now: () => number
  /** Told when a page is needed, or no longer needed, and when a picture leaves. */
  private readonly on: {
    open(page: number): void
    close(page: number): void
    leave(what: T, slot: Slot): void
  }

  constructor(on: Slots<T>['on'], now = () => performance.now()) {
    this.on = on
    this.now = now
  }

  /** The slot of a picture, or undefined if it is too large; `fresh` ones have to be filled. */
  take(what: T, w: number, h: number): { slot: Slot; fresh: boolean } | null {
    let entry = this.entries.get(what)
    if (entry) {
      entry.count++
      return { slot: entry.slot, fresh: false }
    }
    const a = side(w),
      b = side(h)
    if (!a || !b) return null
    const square = this.room(a, b)
    entry = { slot: square.free.pop()!, square, count: 1, at: 0 }
    this.entries.set(what, entry)
    return { slot: entry.slot, fresh: true }
  }

  /** Someone no longer shows the picture. False if it is not here. */
  release(what: T): boolean {
    const entry = this.entries.get(what)
    if (!entry) return false
    if (--entry.count === 0) {
      entry.at = this.now()
      // The order tells who left first.
      this.entries.delete(what)
      this.entries.set(what, entry)
    }
    return true
  }

  /** Lets go of what nobody has shown for long, and of pages that are empty. */
  sweep() {
    const before = this.now() - OLD
    for (const [what, { count, at }] of this.entries)
      if (!count && at < before) this.drop(what)
    for (const [page, squares] of this.spare)
      if (squares.length === (PAGE / SQUARE) ** 2) {
        this.spare.delete(page)
        this.on.close(page)
      }
  }

  get pages() {
    return this.spare.size
  }

  /** Everything that has a slot. */
  *all(): Iterable<[T, Slot]> {
    for (const [what, { slot }] of this.entries) yield [what, slot]
  }

  /** How many pictures are shown now. */
  get used() {
    let n = 0
    for (const { count } of this.entries.values()) if (count) n++
    return n
  }

  private room(w: number, h: number): Square {
    const name = `${w},${h}`,
      squares = this.squares.get(name) ?? [],
      free = squares.find((s) => s.free.length)
    if (free) return free
    this.squares.set(name, squares)
    const old = this.oldest(w, h)
    let square: Square | undefined
    if (!old || old[1].at >= this.now() - RECENT)
      square =
        this.square() ?? (this.pages < PAGES || !old ? this.open() : undefined)
    if (!square) {
      this.drop(old![0])
      return this.room(w, h)
    }
    Object.assign(square, { w, h, size: 0 })
    for (let y = 0; y + h <= SQUARE; y += h)
      for (let x = 0; x + w <= SQUARE; x += w) {
        const { page } = square
        square.free.push({ page, x: square.x + x, y: square.y + y, w, h })
        square.size++
      }
    squares.push(square)
    return square
  }

  /** Who of this size has not been shown for the longest time. */
  private oldest(w: number, h: number) {
    for (const entry of this.entries)
      if (!entry[1].count && entry[1].square.w === w && entry[1].square.h === h)
        return entry
    return undefined
  }

  private drop(what: T) {
    const { slot, square } = this.entries.get(what)!
    this.entries.delete(what)
    this.on.leave(what, slot)
    square.free.push(slot)
    if (square.free.length < square.size) return
    // An empty square is free for slots of any size.
    const name = `${square.w},${square.h}`
    this.squares.set(
      name,
      this.squares.get(name)!.filter((s) => s !== square),
    )
    square.free = []
    this.spare.get(square.page)!.push(square)
  }

  /** An empty square, from the first page that has one, so that the last ones empty. */
  private square() {
    for (const squares of this.spare.values())
      if (squares.length) return squares.pop()
    return undefined
  }

  private open(): Square {
    const page = this.nextPage++,
      squares: Square[] = []
    for (let y = 0; y < PAGE; y += SQUARE)
      for (let x = 0; x < PAGE; x += SQUARE)
        squares.push({ page, x, y, w: 0, h: 0, free: [], size: 0 })
    this.spare.set(page, squares)
    this.on.open(page)
    return squares.pop()!
  }
}
