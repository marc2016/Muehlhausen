/** Whoever was away for less, in seconds, has only lost the connection for a moment. */
const AWAY = 120

/** Notices which friends come into the village. */
export class Arrivals {
  private readonly last = new Map<number, number>()
  private known = false

  /** After a new connection nobody has just come. */
  reset() {
    this.known = false
  }

  /** Takes the accounts of the friends who are there now, and returns those who have just come. */
  update(now: number, here: readonly number[]): number[] {
    const came = this.known
      ? here.filter((id) => now - (this.last.get(id) ?? -Infinity) > AWAY)
      : []
    this.known = true
    for (const id of here) this.last.set(id, now)
    return came
  }
}
