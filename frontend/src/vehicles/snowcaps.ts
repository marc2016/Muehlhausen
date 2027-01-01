import type { VillageClock } from '../map/calendar'
import type { Lying } from '../map/snow'

/** So many pictures show how much snow lies on a vehicle, besides none. */
export const LEVELS = [0.08, 0.3, 0.6, 0.9]
/** After so many seconds of the hardest snow a vehicle is snowed in. */
const FULL = 600
/** So many seconds the snow needs to melt when it thaws. */
const MELTED = 1200
/** Rain washes the snow away so many times faster than it falls. */
const WASH = 2
/** On its first so many units of a drive a vehicle loses all its snow. */
const SHED = 160
/** The snowfall is looked at every so many seconds, for so long back. */
const STEP = 10
const BACK = 3600 / STEP

/** What the snow on the vehicles needs of the clock. */
type Sky = Pick<VillageClock, 'weatherOf' | 'snowOf' | 'real'>

interface Spot {
  x: number
  y: number
}

const clamp = (n: number) => Math.max(0, Math.min(1, n))

/**
 * How much snow lies on each vehicle. On those that nobody has moved it follows
 * from the clock alone, so that all players see the same.
 */
export class SnowCaps<V extends Spot> {
  private readonly clock: Sky
  private step = NaN
  private lying: Lying | null = null
  /** The snow on what has always stood still, from 0 to 1. */
  private base = 0
  /** Where each vehicle was, and its snow once it has moved. */
  private spots = new WeakMap<V, Spot & { depth?: number }>()

  constructor(clock: Sky) {
    this.clock = clock
  }

  /** Call it in each frame, with all vehicles. */
  update(vehicles: Iterable<V>) {
    const { clock } = this,
      now = clock.real(),
      step = Math.floor(now / 1000 / STEP)
    let gains: number[] = []
    if (step !== this.step) {
      const before = this.lying
      this.lying = clock.snowOf(now)
      if (this.lying === 'liegt' && before !== 'liegt') {
        // It has become white, or the game has just begun: what lies there by now?
        this.spots = new WeakMap()
        this.base =
          clock.snowOf((step - BACK) * STEP * 1000) === 'liegt' ? 1 : 0
        this.step = step - BACK
      }
      if (this.covered)
        for (let at = Math.max(this.step, step - BACK) + 1; at <= step; at++)
          gains.push(this.gain(at))
      else {
        this.base = 0
        this.spots = new WeakMap()
      }
      for (const gain of gains) this.base = clamp(this.base + gain)
      this.step = step
    }
    if (!this.covered) return
    for (const v of vehicles) {
      const spot = this.spots.get(v)
      if (!spot) {
        this.spots.set(v, { x: v.x, y: v.y })
        continue
      }
      if (spot.depth !== undefined)
        for (const gain of gains) spot.depth = clamp(spot.depth + gain)
      if (v.x === spot.x && v.y === spot.y) continue
      const way = Math.hypot(v.x - spot.x, v.y - spot.y)
      spot.depth = clamp((spot.depth ?? this.base) - way / SHED)
      spot.x = v.x
      spot.y = v.y
    }
  }

  /** How much snow lies on a vehicle: 0 for none, up to the number of `LEVELS`. */
  level(v: V): number {
    if (!this.covered) return 0
    const depth = this.spots.get(v)?.depth ?? this.base
    return LEVELS.filter((least) => depth >= least).length
  }

  private get covered() {
    return this.lying === 'liegt' || this.lying === 'taut'
  }

  /** What one step of time adds to the snow, or takes from it. */
  private gain(step: number) {
    const at = step * STEP * 1000
    if (this.clock.snowOf(at) !== 'liegt') return -STEP / MELTED
    const { snow, rain } = this.clock.weatherOf(at)
    return ((snow - rain * WASH) * STEP) / FULL
  }
}
