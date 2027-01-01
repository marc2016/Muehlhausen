/** How much faster than walking a sprint is. */
export const SPRINT = 1.7
/** Seconds of sprinting until the stamina is used up, and until it is back. */
const LASTS = 6
const RESTS = 8
/** Whoever has used up all of it has to wait until this much is back. */
const ENOUGH = 0.3
/** The button held for less than this many seconds is a tap. */
const TAP = 0.3

/** How long the player can still sprint. */
export class Stamina {
  /** From 0 to 1. */
  level = 1
  /** Used up, and not enough back yet. */
  tired = false
  /** Whoever is hungry can sprint only half as long. */
  hungry = false
  /** For so many seconds sprinting uses up only half. */
  private fresh = 0
  private pressed = 0
  /** A tap on the button goes on sprinting, so that the thumb is free to jump. */
  private kept = false
  private before = false

  /** Goes on by some seconds and says how many times faster than walking it goes. */
  update(seconds: number, moving: boolean, key: boolean, button: boolean) {
    if (button) {
      if (!this.pressed) this.before = this.kept
      this.pressed += seconds
      this.kept = false
    } else if (this.pressed) {
      this.kept = this.pressed < TAP && !this.before
      this.pressed = 0
    }
    if (!moving || this.tired) this.kept = false
    this.fresh = Math.max(0, this.fresh - seconds)
    const sprints = moving && !this.tired && (key || button || this.kept)
    this.level = Math.max(
      0,
      Math.min(
        1,
        this.level +
          (sprints
            ? (-seconds / LASTS / (this.fresh ? 2 : 1)) * (this.hungry ? 2 : 1)
            : seconds / RESTS),
      ),
    )
    if (!this.level) this.tired = true
    else if (this.level >= ENOUGH) this.tired = false
    return sprints ? SPRINT : 1
  }

  /** After sleeping or eating: all is back, and lasts twice as long for a while. */
  rest(seconds: number) {
    this.level = 1
    this.tired = false
    this.fresh = Math.max(this.fresh, seconds)
  }

  /**
   * A small bar with its middle at (x, y), as rectangles; none while nothing is
   * used up.
   */
  bar(
    x: number,
    y: number,
    scale: number,
    fill: (x: number, y: number, w: number, h: number, colour: number) => void,
  ) {
    if (this.level >= 1) return
    const part = (w: number, h: number, colour: number, long = w) =>
      fill(
        x - (w / 2) * scale,
        y - (h / 2) * scale,
        long * scale,
        h * scale,
        colour,
      )
    part(24, 5, 0x3a1c14)
    part(22, 3, 0x7a5a48)
    const colour = this.tired
      ? 0xd9483b
      : this.level < ENOUGH
        ? 0xf0a030
        : 0x7ed348
    part(22, 3, colour, Math.round(this.level * 44) / 2)
  }
}
