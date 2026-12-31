import { hash } from './art'

/** Works out the cow barn from the inside. All sizes are in units. */

/** The alley in the middle, from which the cows are fed. */
const ALLEY = { left: 144, right: 200 }
/** Half the width of the door. */
export const GATE = 14
/** The rails through which the cows put their heads, left and right. */
export const RAILS = [128, 216] as const
/** This far from the outer walls the stalls reach in which cows lie. */
export const BED = 56
/** The distance between two stalls. */
export const PITCH = 38
/** From this far away a cow can be petted. */
const REACH = 46

export type Doing = 'eating' | 'lying' | 'standing'

/** A cow that lives in the barn. */
export interface StableCow {
  doing: Doing
  /** The middle of its feet and, for petting, where its head is. */
  x: number
  y: number
  head: number
  side: 1 | 2
  coat: number
  /** Moves it out of step with the others. */
  luck: number
  /** Until when it enjoys being petted. */
  happy: number
}

export class Stable {
  readonly w = 344
  readonly h = 256
  readonly door = 172
  readonly cows: StableCow[] = []
  /** The tank for the milk at the end of the alley. */
  readonly tank = { x: 152, y: 26, w: 40 }

  constructor() {
    const add = (
      doing: Doing,
      x: number,
      y: number,
      side: 1 | 2,
      reach: number,
    ) => {
      const n = this.cows.length
      this.cows.push({
        doing,
        x,
        y,
        head: x + (side === 2 ? reach : -reach),
        side,
        coat: hash(n, 5, 151) < 0.7 ? 0 : 1,
        luck: hash(n, 6, 151),
        happy: 0,
      })
    }
    for (const [i, side] of ([2, 1] as const).entries()) {
      const out = i ? 1 : -1
      // Every row has gaps: some are at the rails, some lie and some just stand.
      for (let k = 0; k < 5; k++)
        if (k !== (i ? 1 : 4))
          add('eating', RAILS[i] + out * 9, 66 + k * PITCH, side, 24)
      for (let k = 0; k < 5; k++)
        if (k !== (i ? 3 : 1) && k !== (i ? 0 : 4))
          add('lying', i ? this.w - 29 : 29, 72 + k * PITCH, side, 20)
    }
    add('standing', 84, 72 + 4 * PITCH, 1, 22)
  }

  blocked(x: number, y: number): boolean {
    if (y >= this.h) return Math.abs(x - this.door) > GATE || y > this.h + 12
    if (y < 0 || x < ALLEY.left || x >= ALLEY.right) return true
    const { tank } = this
    return x >= tank.x && x < tank.x + tank.w && y < tank.y
  }

  /** The cow at the rails whose head the player can reach. */
  near(man: { x: number; y: number }): StableCow | undefined {
    const far = (c: StableCow) => Math.hypot(c.head - man.x, c.y - 8 - man.y)
    return this.cows
      .filter((c) => c.doing === 'eating' && far(c) < REACH)
      .sort((a, b) => far(a) - far(b))[0]
  }
}
