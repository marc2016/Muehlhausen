import { type Pose, POSES } from '../camp/camp'

/** After so many seconds on a bench somebody takes out a book of their own accord. */
export const READS = 10
/** So many seconds later they nod off over it. */
export const TIRED = 45
/** Whoever has put the book away nods off a little sooner. */
export const BORED = 30
/** How long they sleep, in seconds. */
export const ASLEEP = 12

const SLEEPS: readonly (Pose | undefined)[] = [POSES.doze, POSES.nod]

/** What the player does while sitting on a bench. Others are told by its `pose`. */
export class Pastime {
  /** Nothing but sitting there, at first. */
  pose: Pose | undefined
  private since = 0
  /** Was the book put away? Then it stays in the bag until the player sits down again. */
  private away = false

  /** Is the book out, also when it lies on the lap? */
  get reading() {
    return this.pose === POSES.read || this.pose === POSES.nod
  }

  update(seconds: number, sitting: boolean) {
    if (!sitting) {
      this.start(undefined)
      this.away = false
      return
    }
    this.since += seconds
    const { pose, since, away } = this
    if (SLEEPS.includes(pose)) {
      if (since >= ASLEEP)
        this.start(pose === POSES.nod ? POSES.read : undefined)
    } else if (pose === POSES.read) {
      if (since >= TIRED) this.start(POSES.nod)
    } else if (since >= (away ? BORED : READS))
      this.start(away ? POSES.doze : POSES.read)
  }

  /** Takes the book out or puts it away; that also wakes whoever sleeps. */
  toggle() {
    this.away = this.reading
    this.start(this.away ? undefined : POSES.read)
  }

  private start(pose: Pose | undefined) {
    this.pose = pose
    this.since = 0
  }
}
