import type { Drive, Motion } from './drive'
import { place } from './drive'
import type { Brush } from '../map/snow'

/** A fleck of foam that drifts away from the way of a boat. */
interface Fleck {
  x: number
  y: number
  dx: number
  dy: number
  age: number
  life: number
  wide: number
}

/** A boat makes one line of foam for each so many units of its way. */
const EVERY = 1.1
/** Never more than this, whatever is going on. */
const MOST = 900
/** Slower boats leave none. */
const CALM = 8
const FOAM = 0xffffff
const STIRRED = 0xbfe4f0

/** The foam behind boats: two arms that open, and stirred water between them. */
export class Wakes {
  private flecks: Fleck[] = []
  /** The way of each boat since its last line of foam. */
  private readonly ways = new WeakMap<Motion, number>()
  private readonly random: () => number

  constructor(random: () => number = Math.random) {
    this.random = random
  }

  update(seconds: number, boats: { at: Motion; size: Drive; pace: number }[]) {
    for (const f of this.flecks) {
      f.age += seconds
      f.x += f.dx * seconds
      f.y += f.dy * seconds
    }
    this.flecks = this.flecks.filter(({ age, life }) => age < life)
    for (const { at, size, pace } of boats) {
      if (pace < CALM) continue
      let way = (this.ways.get(at) ?? 0) + Math.min(pace * seconds, 20)
      for (; way > EVERY; way -= EVERY) this.churn(at, size, pace)
      this.ways.set(at, way)
    }
  }

  private churn(at: Motion, { length, width }: Drive, pace: number) {
    const { random } = this,
      strong = Math.min(1, pace / 150)
    for (const side of [-1, 1, 0]) {
      if (this.flecks.length >= MOST || random() > 0.35 + 0.6 * strong) continue
      const [x, y] = place(
          at,
          -length / 2 + 6 + random() * 5,
          side ? side * width * 0.4 : (random() - 0.5) * width * 0.6,
        ),
        // The arms move outwards, faster behind a fast boat.
        out = side * (5 + pace * 0.13)
      this.flecks.push({
        x,
        y,
        dx: -Math.sin(at.angle) * out + (random() - 0.5) * 3,
        dy: Math.cos(at.angle) * out + (random() - 0.5) * 3,
        age: 0,
        life: (0.7 + 1.5 * strong) * (0.6 + 0.6 * random()),
        wide: 2 + random() * 3.5,
      })
    }
  }

  draw(pixel: number, brush: Brush) {
    for (const { x, y, age, life, wide } of this.flecks) {
      const part = age / life
      brush(
        x - wide / 2,
        y,
        Math.max(pixel, wide),
        Math.max(pixel, wide * 0.3),
        part < 0.45 ? FOAM : STIRRED,
        0.9 * (1 - part),
      )
    }
  }
}
