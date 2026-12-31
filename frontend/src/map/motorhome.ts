import type { MotorhomeKind } from '../vehicles/motorhomes'

/** Works out the inside of a motorhome. All sizes are in units, as on the map. */

/** Half the width of the door. */
const DOOR = 10

/** What the player can use. */
export type Spot = 'bed' | 'kitchen' | 'table' | 'wheel'

/** Something that stands in it: its left edge, its foot, its width and depth. */
export interface Fitting {
  kind: 'bed' | 'bath' | 'fridge' | 'kitchen' | 'dinette' | 'seat' | 'dash'
  x: number
  y: number
  w: number
  d: number
}

/** From this far away something can be used. */
const REACH = 12

/** Where something is used, as left, top, right and lower edge. */
type Reach = [Spot, number, number, number, number]

/** What stands where, from the bed at the back to the seats of the driver. */
interface Plan {
  w: number
  /** The middle of the door. */
  door: number
  fittings: Fitting[]
  spots: Reach[]
}

/** The seats of the driver and the dashboard, `x` from the left. */
const cab = (x: number): Fitting[] => [
  { kind: 'seat', x, y: 27, w: 17, d: 12 },
  { kind: 'seat', x, y: 60, w: 17, d: 12 },
  { kind: 'dash', x: x + 18, y: 62, w: 12, d: 62 },
]

const LARGE: Plan = {
  w: 230,
  door: 108,
  fittings: [
    { kind: 'bed', x: 0, y: 42, w: 50, d: 42 },
    { kind: 'bath', x: 52, y: 18, w: 30, d: 18 },
    { kind: 'fridge', x: 84, y: 12, w: 15, d: 12 },
    { kind: 'kitchen', x: 100, y: 13, w: 46, d: 13 },
    { kind: 'dinette', x: 150, y: 24, w: 48, d: 24 },
    ...cab(200),
  ],
  spots: [
    ['bed', 0, 0, 50, 42],
    ['kitchen', 84, 0, 144, 13],
    ['table', 152, 0, 192, 24],
    ['wheel', 200, 27, 216, 48],
  ],
}

/** A camper van has room for a bed and a kitchen. */
const SMALL: Plan = {
  w: 148,
  door: 84,
  fittings: [
    { kind: 'bed', x: 0, y: 42, w: 50, d: 42 },
    { kind: 'kitchen', x: 55, y: 13, w: 46, d: 13 },
    ...cab(118),
  ],
  spots: [
    ['bed', 0, 0, 50, 42],
    ['kitchen', 60, 0, 99, 13],
    ['wheel', 118, 27, 134, 48],
  ],
}

export class Motorhome {
  readonly w: number
  readonly h = 66
  readonly door: number
  readonly kind: MotorhomeKind
  readonly fittings: Fitting[]
  private readonly spots: Reach[]
  /** Where somebody sits at the table. */
  readonly seats = [
    { x: 158, y: 27 },
    { x: 190, y: 27 },
  ]

  constructor(kind: MotorhomeKind) {
    this.kind = kind
    const plan = kind === 'camper' ? SMALL : LARGE
    this.w = plan.w
    this.door = plan.door
    this.fittings = plan.fittings
    this.spots = plan.spots
  }

  blocked(x: number, y: number): boolean {
    if (y >= this.h) return Math.abs(x - this.door) > DOOR || y > this.h + 12
    if (x < 0 || x >= this.w || y < 0) return true
    return this.fittings.some(
      (f) => x >= f.x && x < f.x + f.w && y >= f.y - f.d && y < f.y,
    )
  }

  /** Behind the seats, where somebody stands who comes from the wheel. */
  get aisle() {
    return { x: this.w - 38, y: 40 }
  }

  /** The left edge of something, if it is there. */
  left(kind: Fitting['kind']) {
    return this.fittings.find((f) => f.kind === kind)?.x
  }

  /** What the player can use here; the nearest, if there is more. */
  near({ x, y }: { x: number; y: number }): Spot | undefined {
    let best: Spot | undefined,
      least = REACH
    for (const [spot, left, top, right, foot] of this.spots) {
      const far = Math.hypot(
        Math.max(left - x, 0, x - right),
        Math.max(top - y, 0, y - foot),
      )
      if (far >= least) continue
      least = far
      best = spot
    }
    return best
  }

  /** The seat at the table that is nearest. */
  seat(x: number) {
    const [left, right] = this.seats
    return x < (left.x + right.x) / 2 ? left : right
  }
}
