import { momentOf } from './calendar'
import type { Area } from './fireworks'

const MINUTE = 60_000
/** Each of these stretches of time has one shower of snow at the most. */
const STRETCH = 20 * MINUTE
/** So long it takes until a shower is at its full strength, and to end. */
const RAMP = MINUTE

/** Always the same number from 0 to 1 for the same two numbers. */
export function chance(seed: number, which: number): number {
  let h = Math.imul(seed ^ (which * 0x9e3779b1), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  h = Math.imul(h ^ (h >>> 16), 0x27d4eb2f)
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32
}

/** Whether snow lies in winter: it does, it melts, or there is none. */
export const LYING = {
  liegt: 'liegt',
  taut: 'taut',
  keiner: 'liegt keiner',
} as const
export type Lying = keyof typeof LYING

const DAY = 24 * 60 * MINUTE
/** Snow comes and goes at this hour, when hardly anybody sees it. */
const TURN = 4 * 60 * MINUTE
/** In each of these stretches snow lies first, then it melts, then there is none. */
const SPELL = 10

/** Does snow lie on this day, counted since 1970? */
function liesOn(day: number): boolean {
  const date = new Date(day * DAY),
    month = date.getUTCMonth() + 1,
    of = date.getUTCDate()
  // Christmas and New Year are always white.
  if ((month === 12 && of >= 23) || (month === 1 && of <= 2)) return true
  const spell = Math.floor(day / SPELL)
  return day - spell * SPELL < 3 + Math.floor(4 * chance(spell, 5))
}

/**
 * Whether snow lies at this time if it is winter. This only depends on the time, as
 * `snowfall` does, so it can be told for the days to come, too.
 */
export function snowAt(clock: Date): Lying {
  const day = Math.floor((clock.getTime() - TURN) / DAY)
  if (liesOn(day)) return 'liegt'
  return liesOn(day - 1) ? 'taut' : 'keiner'
}

/**
 * How hard it snows, from 0 to 1. This only depends on the time, so that
 * everybody in the game sees the same weather without the server.
 * `clock` holds the local time in its UTC fields, see wallClock. An admin can have
 * chosen a `season` that does not fit the date.
 */
export function snowfall(clock: Date, season = momentOf(clock).season): number {
  if (season !== 'winter') return 0
  const stretch = Math.floor(clock.getTime() / STRETCH),
    now = clock.getTime() - stretch * STRETCH
  if (chance(stretch, 1) > 0.8) return 0
  const long = (6 + 6 * chance(stretch, 2)) * MINUTE,
    begin = (STRETCH - long) * chance(stretch, 3),
    strength = 0.35 + 0.65 * chance(stretch, 4),
    ramp = Math.min(now - begin, begin + long - now) / RAMP
  return strength * Math.max(0, Math.min(1, ramp))
}

/** Draws a filled rectangle from its top left corner, in units of the map. */
export type Brush = (
  x: number,
  y: number,
  w: number,
  h: number,
  colour: number,
  alpha: number,
) => void

interface Flake {
  /** The place in the view, from 0 to 1. */
  u: number
  v: number
  /** In pixels of the art, for the nearest view. */
  size: number
  /** Units per second. */
  fall: number
  /** Where in its swing to the left and right it is. */
  sway: number
}

const WHITE = 0xffffff
/** Snow lies on the ground, so white flakes need a shade to be seen. */
const SHADE = 0x6f87ab
const MOST = 800
/** So many square units have one flake in the hardest snow. */
const ROOM = 130
const WIND = 7

const wrap = (n: number) => n - Math.floor(n)

/** The flakes in view. They stay in the village when the view moves. */
export class Snow {
  private readonly flakes: Flake[] = []
  private last = { x: 0, y: 0 }
  private time = 0

  constructor(random: () => number = Math.random) {
    for (let i = 0; i < MOST; i++) {
      // Most are small and slow, as if they were further away.
      const near = random() ** 2
      this.flakes.push({
        u: random(),
        v: random(),
        size: near > 0.6 ? 5 : near > 0.15 ? 3 : 2,
        fall: 16 + 26 * near + 6 * random(),
        sway: random() * 6.28,
      })
    }
  }

  /**
   * Lets `seconds` pass. A view from further away has a larger `grain`, so
   * that the flakes look the same on the screen at every zoom.
   */
  update(seconds: number, view: Area, grain: number) {
    this.time += seconds
    const { last } = this,
      dx = view.x - last.x,
      dy = view.y - last.y
    this.last = { x: view.x, y: view.y }
    for (const f of this.flakes) {
      const drift = WIND + 9 * Math.sin(this.time * 1.3 + f.sway)
      f.u = wrap(f.u + (drift * seconds * grain - dx) / view.w)
      f.v = wrap(f.v + (f.fall * seconds * grain - dy) / view.h)
    }
  }

  /** `pixel` is the size of a pixel of the art, in units. */
  draw(
    view: Area,
    grain: number,
    strength: number,
    pixel: number,
    brush: Brush,
  ) {
    const room = ROOM * grain * grain,
      count = Math.min(MOST, (view.w * view.h) / room) * strength
    this.flakes.forEach((f, i) => {
      // The last one fades in and out.
      const alpha = Math.min(1, count - i)
      if (alpha <= 0) return
      const x = view.x + f.u * view.w,
        y = view.y + f.v * view.h,
        one = pixel * grain,
        size = f.size * one
      brush(x + one, y + one, size, size, SHADE, alpha * 0.4)
      if (f.size < 5) return brush(x, y, size, size, WHITE, alpha)
      // The corners of the large ones are left out, so that they look round.
      brush(x, y + one, size, size - 2 * one, WHITE, alpha)
      brush(x + one, y, size - 2 * one, one, WHITE, alpha)
      brush(x + one, y + size - one, size - 2 * one, one, WHITE, alpha)
    })
  }
}
