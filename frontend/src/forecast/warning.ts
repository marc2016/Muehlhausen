import type { WeatherName } from '../map/weather'
import type { Change } from './forecast'

/** So many real minutes ahead the player is told. */
const AHEAD = 10
/** The next change is worked out to the minute, so it may seem a little further away again. */
const SLACK = 2

/** Nobody has to hide from a drizzle. */
const COMES: Partial<Record<WeatherName, string>> = {
  regen: 'kommt Regen',
  schnee: 'fängt es an zu schneien',
  gewitter: 'zieht ein Gewitter auf',
}

/** Notices when rain, snow or a thunderstorm is near, so that the player is told once. */
export class Warning {
  private told = ''

  /** Returns what to tell, null to take it back, and undefined if nothing is new. */
  update(change: Change | null): string | null | undefined {
    const what = change?.begins ? COMES[change.kind] : undefined,
      near = change && change.minutes <= AHEAD + (this.told ? SLACK : 0)
    if (!change || !what || !near) {
      const had = this.told
      this.told = ''
      return had ? null : undefined
    }
    if (this.told === what) return undefined
    this.told = what
    const minutes = Math.max(1, Math.round(change.minutes))
    return `In ${minutes === 1 ? 'einer Minute' : `${minutes} Minuten`} ${what}.`
  }
}
