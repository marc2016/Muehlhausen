/** Up to this speed, in units per second, the view stays as it is. */
const SLOW = 40
/** At this speed, that of a car on a street, it shows `WIDER` more each way. */
const FAST = 200
const WIDER = 0.7
const MOST = 2
/** About so many seconds the view lags behind the speed. */
const OUT = 0.9
const IN = 1.6
/** So close to its goal the view stops moving. */
const NEAR = 0.002

/** Widens the view while the player drives fast. */
export class Glide {
  /** How many times as much as at rest is seen each way. */
  wide = 1

  /** `most` is the widest that the chosen step allows. */
  update(seconds: number, speed: number, most: number) {
    const fast = Math.max(0, Math.abs(speed) - SLOW) / (FAST - SLOW),
      goal = Math.min(most, MOST, 1 + WIDER * fast),
      lag = goal > this.wide ? OUT : IN
    this.wide += (goal - this.wide) * (1 - Math.exp(-seconds / lag))
    if (Math.abs(goal - this.wide) < NEAR) this.wide = goal
    this.wide = Math.min(most, this.wide)
  }
}
