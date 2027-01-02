import { hash } from './art'
import type { Side } from './player'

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
  /** How far down its head is, to reach it from the alley. */
  face: number
  side: Side
  coat: number
  /** Moves it out of step with the others. */
  luck: number
  /** Until when it enjoys being petted. */
  happy: number
}

/** The inside of a cowshed. */
export abstract class Cowshed {
  abstract readonly w: number
  abstract readonly h: number
  /** Where whoever comes in from the front stands. */
  abstract readonly door: number
  readonly cows: StableCow[] = []
  /** The number of its first cow in the saved game, where every cow has one of its own. */
  readonly first: number = 0

  abstract blocked(x: number, y: number): boolean

  /** The number of a cow in the saved game. */
  number(cow: StableCow) {
    return this.first + this.cows.indexOf(cow)
  }

  /** The cow at the rails whose head the player can reach. */
  near(man: { x: number; y: number }): StableCow | undefined {
    const far = (c: StableCow) => Math.hypot(c.head - man.x, c.face - man.y)
    return this.cows
      .filter((c) => c.doing === 'eating' && far(c) < REACH)
      .sort((a, b) => far(a) - far(b))[0]
  }
}

/** The cow barn of the dairy farm in the Heerener Straße. */
export class Stable extends Cowshed {
  readonly w = 344
  readonly h = 256
  readonly door = 172
  /** The tank for the milk at the end of the alley. */
  readonly tank = { x: 152, y: 26, w: 40 }

  constructor() {
    super()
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
        face: y - 8,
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
}

/** The large cowshed in the north: an alley from one gate to the other, cows on both sides. */
export const HALL = {
  /** The low walls along the alley, over which the cows eat. */
  walls: [116, 190],
  /** Down to here and from here on lies deep straw. */
  straw: [52, 250],
  /** The pen of the calves, in the front corner on the left: how wide, and where it begins. */
  pen: 132,
  fence: 212,
  /** The distance between two places at the wall, and the first one. */
  pitch: 42,
  from: 34,
  /** Posts that carry the roof. */
  posts: [139, 307, 475],
  /** Brushes that turn, by the posts in the back. */
  brushes: [139, 475],
} as const

export interface Calf {
  x: number
  y: number
  side: 1 | 2
  lying: boolean
  luck: number
}

export class CowHall extends Cowshed {
  readonly w = 636
  readonly h = 306
  /** In the middle of the alley. */
  readonly door = 318
  readonly alley = (HALL.walls[0] + HALL.walls[1]) / 2 + 4
  override readonly first = 100
  readonly calves: Calf[] = []

  constructor() {
    super()
    const add = (doing: Doing, x: number, y: number, side: Side) => {
      const n = this.cows.length,
        [back, front] = HALL.walls
      this.cows.push({
        doing,
        x,
        y,
        head: x + (side === 1 ? -22 : side === 2 ? 22 : 0),
        // Those in the back eat over the low wall.
        face: side === 0 ? back + 8 : side === 3 ? front - 6 : y - 8,
        side,
        coat: Math.floor(hash(n, 5, 157) * 2.5),
        luck: hash(n, 6, 157),
        happy: 0,
      })
    }
    const { walls, pitch, from, pen } = HALL
    for (let n = 0; from + n * pitch < this.w - 20; n++) {
      const x = from + n * pitch
      // Some places are free, as those cows lie in the straw.
      if (n % 5 !== 2) add('eating', x, walls[0] + 5, 0)
      if (x > pen + 20 && n % 5 !== 4) add('eating', x, walls[1] + 36, 3)
    }
    for (const [x, y, side] of [
      [52, 36, 2],
      [128, 44, 1],
      [226, 34, 2],
      [300, 46, 2],
      [398, 36, 1],
      [470, 46, 2],
      [576, 38, 1],
      [196, 288, 2],
      [286, 296, 1],
      [366, 284, 2],
      [452, 296, 2],
      [560, 288, 1],
    ] as const)
      add('lying', x, y, side)
    add('standing', 176, 82, 1)
    add('standing', 512, 82, 1)
    for (const [x, y, side, lying] of [
      [30, 246, 2, false],
      [84, 238, 1, false],
      [62, 268, 2, true],
      [106, 284, 1, true],
      [34, 294, 2, false],
    ] as const)
      this.calves.push({ x, y, side, lying, luck: hash(x, y, 158) })
  }

  blocked(x: number, y: number): boolean {
    return (
      y < HALL.walls[0] + 4 ||
      y >= HALL.walls[1] - 1 ||
      x < -12 ||
      x >= this.w + 12
    )
  }

  /** The gate through which somebody at `x` has gone out: 0 to the west, 1 to the east. */
  out(x: number): 0 | 1 | null {
    return x < -5 ? 0 : x > this.w + 5 ? 1 : null
  }
}
