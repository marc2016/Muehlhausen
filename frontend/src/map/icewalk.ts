import { type Obstacles, shift, SPEED, stride, type Walker } from './player'

/**
 * How long shoes take to get a grip on ice, in seconds. Whoever stops glides on for
 * as far as they would have walked in this time: about three metres, sprinting five.
 */
export const GRIP = 0.3
/** Slower than this, in units per second, somebody who does not walk stands still. */
const CREEP = 3

/** Walks as `walk` does, but on ice the character keeps some of its way. */
export class IceWalk {
  /** How fast the character moves, in units per second. */
  private u = 0
  private v = 0
  /** Where the last step ended. */
  private x = NaN
  private y = NaN

  /** Nothing is left of the way, for example after sitting down. */
  stop() {
    this.u = this.v = 0
  }

  walk(
    ground: Obstacles,
    icy: boolean,
    man: Walker,
    dx: number,
    dy: number,
    seconds: number,
    pace = 1,
  ) {
    // Somebody was put elsewhere meanwhile, or got out of a vehicle.
    if (man.x !== this.x || man.y !== this.y) this.stop()
    const walks = stride(man, dx, dy, seconds, pace),
      fast = walks ? (SPEED * pace) / Math.max(1, Math.hypot(dx, dy)) : 0,
      // What the legs want, and how much the ice leaves of everything else.
      // Whoever runs onto the ice takes the way along.
      u = dx * fast,
      v = dy * fast,
      left = icy ? Math.exp(-seconds / GRIP) : 0,
      lag = icy ? GRIP * (1 - left) : 0,
      // Exactly the way for this time, so that it is the same with any frame rate.
      a = u * seconds + (this.u - u) * lag,
      b = v * seconds + (this.v - v) * lag
    this.u = u + (this.u - u) * left
    this.v = v + (this.v - v) * left
    if (!walks && Math.hypot(this.u, this.v) < CREEP) this.stop()
    else {
      // Not from the way made: a step can be too short to change the place.
      const [across, along] = shift(ground, man, a, b)
      if (!across) this.u = 0
      if (!along) this.v = 0
    }
    this.x = man.x
    this.y = man.y
  }
}
