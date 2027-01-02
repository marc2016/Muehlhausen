import type { Spot } from '../play/spots'

/** Something that can be done in the village now. */
export interface Task {
  /** Stays the same as long as it is the same task, and is never used for another one. */
  id: string
  /** A few words, such as "Gully frei machen". */
  title: string
  /** Where it is or how it is done, in a short sentence. */
  text: string
  /** Where the player is led, in units; missing if it can be done anywhere. */
  at?: Spot
  /** There is always some of it, so nobody is told that it has come up. */
  always?: boolean
  /**
   * Gives up a job that the player has taken on. If it is there, the list has a
   * button for it.
   */
  cancel?: () => void
}

/**
 * A part of the game that has tasks. It is asked about once a second and returns
 * those that are open now. One that it no longer returns is over, whether a player
 * did it or it solved itself; nothing has to be reported.
 */
export type TaskSource = () => readonly Task[]

/** For so many seconds a task that is over can still be read. */
export const LINGER = 120

/** What there is to do now. */
export class Todo {
  /** The open tasks, in the order of their sources. */
  open: readonly Task[] = []
  private readonly sources: TaskSource[] = []
  private readonly gone = new Map<string, { task: Task; until: number }>()
  private next = 0

  add(source: TaskSource) {
    this.sources.push(source)
  }

  /** Call it for every frame, with the time in seconds. Returns whether it asked again. */
  update(now: number): boolean {
    if (now < this.next) return false
    this.next = now + 1
    const open = this.sources.flatMap((source) => source()),
      ids = new Set(open.map(({ id }) => id))
    for (const task of this.open)
      if (!ids.has(task.id))
        this.gone.set(task.id, { task, until: now + LINGER })
    for (const [id, { until }] of this.gone)
      if (ids.has(id) || until <= now) this.gone.delete(id)
    this.open = open
    return true
  }

  /** Gives up a job; it does not count as solved. */
  cancel(task: Task) {
    this.forget(task.id)
    task.cancel?.()
    this.next = 0
  }

  /** Takes a task out of the list as if it had never been there. */
  forget(id: string) {
    this.open = this.open.filter((task) => task.id !== id)
    this.gone.delete(id)
  }

  /** The tasks that have just been solved, the newest first. */
  get over(): Task[] {
    return [...this.gone.values()].map(({ task }) => task).reverse()
  }
}
