/** Work that is done bit by bit. It says how much each bit has cost, and ends with what came out. */
export type Steps<T> = Generator<number, T, void>

/** Does all of it at once. */
export function whole<T>(steps: Steps<T>): T {
  for (;;) {
    const { done, value } = steps.next()
    if (done) return value
  }
}

/**
 * Looks for ways, one after the other, and for no more than a little in each picture, so
 * that no picture waits for it.
 */
export class Scout {
  /** What may still be spent in this picture. */
  private left: number
  private readonly jobs: (() => number | null)[] = []
  private most: number

  constructor(most = Infinity) {
    this.left = this.most = most
  }

  /** From now on a picture may cost at most so much. */
  limit(most: number) {
    this.left = this.most = most
  }

  /** Would it begin with a new search at once? */
  get free() {
    return this.left > 0 && !this.jobs.length
  }

  /** `done` hears what came out of it, perhaps at once, perhaps some pictures later. */
  look<T>(steps: Steps<T>, done: (result: T) => void) {
    this.jobs.push(() => {
      const step = steps.next()
      if (!step.done) return step.value
      // First, because `done` may already ask for the next one.
      this.jobs.shift()
      done(step.value)
      return null
    })
    this.go()
  }

  /** Somebody had to know it at once, which is enough for a picture. */
  rest() {
    this.left -= this.most
  }

  /** The next picture begins. */
  next() {
    this.left =
      this.most === Infinity
        ? Infinity
        : Math.min(this.most, this.left + this.most)
    this.go()
  }

  private go() {
    while (this.left > 0 && this.jobs.length) this.left -= this.jobs[0]() ?? 0
  }
}
