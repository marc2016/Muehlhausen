import type { Task } from './todo'

/** So long after the start, in seconds, all tasks count as known. */
const START = 10

/** Notices which tasks are new, so that the player is told of each once. */
export class Fresh {
  private readonly known = new Set<string>()
  private begun?: number

  /**
   * Takes the open tasks, and returns the new ones. What the player took on is none of
   * them, nor is what there is always some of.
   */
  update(now: number, open: readonly Task[]): Task[] {
    this.begun ??= now
    const fresh = open.filter(({ id }) => !this.known.has(id))
    for (const { id } of fresh) this.known.add(id)
    return now - this.begun < START
      ? []
      : fresh.filter((task) => !task.cancel && !task.always)
  }
}
