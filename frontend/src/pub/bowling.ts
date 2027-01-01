import type { Alley } from '../map/pub'
import { FOUL } from '../map/pub'

/** One game of ninepins: five throws, each at all nine pins. */

export const THROWS = 5
/** Radii, in units. */
const BALL = 3.5
const PIN = 2
/** How much heavier the ball is than a pin. */
const HEAVY = 5
/** How far the aim swings to each side, in radians, and how long that takes, in seconds. */
const SWING = 0.3
const TURN = 2.2
/** Units per second of the weakest throw, and how much more the strongest has. */
const SLOW = 75
const MORE = 95
/** Pins slow down like this, per second. */
const DRAG = 2.2
/** So long everything lies still before the pins stand again. */
const LOOK = 1.3

/** Where the pins stand, from the middle of the lane: a diamond with the king inside. */
const PINS: readonly [x: number, y: number][] = [
  [0, 38],
  [-6.5, 31],
  [6.5, 31],
  [-13, 24],
  [0, 24],
  [13, 24],
  [-6.5, 17],
  [6.5, 17],
  [0, 10],
]

interface Body {
  /** From the middle of the lane, and from the wall. */
  x: number
  y: number
  vx: number
  vy: number
}
export interface Pin extends Body {
  down: boolean
}

/** What is going on: the aim swings, the strength changes, the ball rolls or all lies still. */
export type Stage = 'aim' | 'strength' | 'roll' | 'look' | 'over'

const standing = (): Pin[] =>
  PINS.map(([x, y]) => ({ x, y, vx: 0, vy: 0, down: false }))

/** Two round bodies bounce off each other. Returns whether they touched. */
function bounce(a: Body, b: Body, reach: number, weight: number) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    far = Math.hypot(dx, dy) || 0.01
  if (far >= reach) return false
  const u = dx / far,
    v = dy / far,
    speed = (a.vx - b.vx) * u + (a.vy - b.vy) * v
  b.x = a.x + u * reach
  b.y = a.y + v * reach
  if (speed <= 0) return false
  // `weight` is how many times as heavy as b the first one is.
  const push = (1.7 * speed) / (1 + 1 / weight)
  a.vx -= (push * u) / weight
  a.vy -= (push * v) / weight
  b.vx += push * u
  b.vy += push * v
  return true
}

export class Bowling {
  readonly alley: Alley
  stage: Stage = 'aim'
  pins = standing()
  ball: Body = { x: 0, y: FOUL - 4, vx: 0, vy: 0 }
  /** Did the ball leave the lane before it reached the pins? */
  gutter = false
  /** The pins of every throw so far. */
  readonly scores: number[] = []
  private angle = 0
  private time = 0

  constructor(alley: Alley) {
    this.alley = alley
  }

  /** Where the ball would go, in radians; 0 is straight ahead. */
  get aim() {
    return this.stage === 'aim'
      ? Math.sin((this.time / TURN) * Math.PI * 2) * SWING
      : this.angle
  }

  /** How strong the throw would be, from 0 to 1. */
  get strength() {
    return this.stage === 'strength'
      ? 0.5 - 0.5 * Math.cos((this.time / TURN) * Math.PI * 2)
      : 0
  }

  get total() {
    return this.scores.reduce((a, b) => a + b, 0)
  }

  /** The player presses the button: first for the direction, then for the strength. */
  press() {
    if (this.stage === 'aim') {
      this.angle = this.aim
      this.go('strength')
    } else if (this.stage === 'strength') {
      const speed = SLOW + MORE * this.strength
      this.ball.vx = Math.sin(this.angle) * speed
      this.ball.vy = -Math.cos(this.angle) * speed
      this.go('roll')
    }
  }

  private go(stage: Stage) {
    this.stage = stage
    this.time = 0
  }

  /** Goes on. Returns how many pins have just fallen, and the score when a throw is over. */
  update(seconds: number): { hits: number; scored?: number } {
    let hits = 0
    this.time += seconds
    if (this.stage === 'roll') {
      for (let left = seconds; left > 1e-6; left -= 1 / 240)
        hits += this.step(Math.min(left, 1 / 240))
      const { ball, pins } = this,
        still = pins.every((p) => Math.hypot(p.vx, p.vy) < 3)
      if ((ball.y < -BALL && still) || this.time > 6) {
        const scored = pins.filter(({ down }) => down).length
        this.scores.push(scored)
        this.go('look')
        return { hits, scored }
      }
    } else if (this.stage === 'look' && this.time > LOOK) {
      if (this.scores.length === THROWS) this.go('over')
      else {
        this.pins = standing()
        this.ball = { x: 0, y: FOUL - 4, vx: 0, vy: 0 }
        this.gutter = false
        this.go('aim')
      }
    }
    return { hits }
  }

  private step(seconds: number): number {
    const { ball, pins, alley } = this
    let hits = 0
    for (const body of [ball, ...pins]) {
      body.x += body.vx * seconds
      body.y += body.vy * seconds
    }
    if (!this.gutter && Math.abs(ball.x) > alley.half - 1) {
      this.gutter = true
      ball.x = Math.sign(ball.x) * (alley.half + 2)
      ball.vy = -Math.hypot(ball.vx, ball.vy)
      ball.vx = 0
    }
    for (const pin of pins) {
      pin.vx *= 1 - DRAG * seconds
      pin.vy *= 1 - DRAG * seconds
      // The walls of the niche stop them.
      if (Math.abs(pin.x) > alley.half) {
        pin.x = Math.sign(pin.x) * alley.half
        pin.vx *= -0.4
      }
      if (pin.y < 1) {
        pin.y = 1
        pin.vy *= -0.3
      }
      if (this.gutter || ball.y < -BALL) continue
      if (bounce(ball, pin, BALL + PIN, HEAVY) && !pin.down) {
        pin.down = true
        hits++
      }
    }
    for (const a of pins)
      for (const b of pins)
        if (a !== b && a.down && bounce(a, b, PIN * 2, 1) && !b.down) {
          b.down = true
          hits++
        }
    return hits
  }
}

/** What the game says after a throw. */
export function comment(game: Bowling): string {
  const { scores, gutter, total } = game,
    last = scores.at(-1)!,
    said =
      last === 9
        ? 'Alle Neune!'
        : gutter
          ? 'Pudel!'
          : last === 0
            ? 'Vorbei!'
            : `${last} Holz.`
  return scores.length === THROWS
    ? `${said} Zusammen ${total} Holz in ${THROWS} Würfen.`
    : `${said} Wurf ${scores.length} von ${THROWS}, zusammen ${total}.`
}
