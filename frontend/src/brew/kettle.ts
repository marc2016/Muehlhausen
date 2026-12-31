/** The heat between these is right; 0 is cold and 1 boils over. */
export const RIGHT = [0.5, 0.74] as const
/** The hops go in while the mark is here. */
export const MOMENT = [0.62, 0.86] as const
/** Seconds that the mash is stirred, and at most until the hops are in. */
export const MASH = 12
const WAIT = 12
/** Seconds that the mark needs from one end to the other. */
const SWEEP = 1.7
/** How fast the kettle becomes hot and cools down, in parts a second. */
const HEATS = 0.34
const COOLS = 0.24
/** The heat is right for so many of the seconds, or it goes badly. */
const WELL = 0.7
const BADLY = 0.35

export type Phase = 'mash' | 'hops' | 'done'

/** Brewing by hand: first the heat, then the moment for the hops. */
export class Kettle {
  phase: Phase = 'mash'
  /** Where the mark is, from 0 to 1. */
  mark = 0
  private readonly hops: boolean
  private seconds = 0
  private right = 0
  private inTime = true
  /** The button has to be let go before it is pressed for the hops. */
  private held = true

  constructor(hops: boolean) {
    this.hops = hops
  }

  /** How much of the mash is done, from 0 to 1. */
  get part() {
    return this.phase === 'mash' ? Math.min(1, this.seconds / MASH) : 1
  }

  /** How well it went: 0 badly, 1 well, 2 very well. */
  get grade(): 0 | 1 | 2 {
    const part = this.right / MASH
    if (part < BADLY) return 0
    return part >= WELL && this.inTime ? 2 : 1
  }

  update(seconds: number, held: boolean) {
    if (this.phase === 'done') return
    this.seconds += seconds
    if (this.phase === 'mash') {
      this.mark = Math.max(
        0,
        Math.min(1, this.mark + seconds * (held ? HEATS : -COOLS)),
      )
      if (this.mark >= RIGHT[0] && this.mark <= RIGHT[1]) this.right += seconds
      if (this.seconds < MASH) return
      this.phase = this.hops ? 'hops' : 'done'
      this.seconds = this.mark = 0
      this.held = true
      return
    }
    const way = (this.seconds / SWEEP) % 2
    this.mark = way < 1 ? way : 2 - way
    const pressed = held && !this.held
    this.held = held
    if (!pressed && this.seconds < WAIT) return
    this.inTime = pressed && this.mark >= MOMENT[0] && this.mark <= MOMENT[1]
    this.phase = 'done'
  }
}
