import type { Lamp } from '../map/darkness'
import type { GameMap, Item } from '../map/map'
import { half } from '../map/art'
import { beneath } from '../map/beneath'
import { FLAME, floating, LINE, raceLine, type Turn } from './look'
import { linesOf, type Swimming, type Toys, type Trip } from './toys'

interface View {
  x: number
  y: number
  w: number
  h: number
}
type Paint = (
  x: number,
  y: number,
  w: number,
  h: number,
  colour: number,
  alpha: number,
) => void

/** So far out of the view something may still reach into it. */
const MARGIN = 40

/** Which picture shows a toy that points there. */
export const turnOf = (angle: number): Turn => {
  const u = Math.cos(angle),
    v = Math.sin(angle)
  // It is seen from the side more often than from an end.
  return Math.abs(v) > Math.abs(u) * 1.6 ? (v > 0 ? 0 : 3) : u < 0 ? 1 : 2
}

/** Shows the toys, their light, and the lines of the race. */
export class ToysView {
  /** How well each toy that is shown can be seen. */
  readonly faint = new Map<object, number>()
  private readonly toys: Toys
  private readonly map: GameMap
  private readonly lines: Item[]
  private shown: { trip: Trip; at: Swimming; turn: Turn }[] = []

  constructor(toys: Toys) {
    this.toys = toys
    this.map = toys.streams.map
    this.lines = linesOf(toys.streams).map(({ text, x, y, flow }) => {
      const line = raceLine(text, flow)
      return {
        id: line,
        c: line.c,
        x: Math.round(x - line.x),
        y: Math.round(y - line.y),
        base: y + line.foot,
      }
    })
  }

  items(view: View, time: number, dark: boolean): Item[] {
    const near = (x: number, y: number) =>
      x > view.x - MARGIN &&
      x < view.x + view.w + MARGIN &&
      y > view.y - MARGIN &&
      y < view.y + view.h + MARGIN
    this.faint.clear()
    this.shown = []
    const items = this.lines.filter(({ x, y, c }) =>
      near(x + c.w / 2, y + c.h / 2),
    )
    for (const [trip, at] of this.toys.swimming()) {
      if (!near(at.x, at.y)) continue
      const turn = turnOf(at.angle),
        beat = time * 1.7 + trip.mark.x,
        x = half(at.x - LINE.x),
        y = half(at.y - LINE.y + (Math.sin(beat) > 0.3 ? 0.5 : 0)),
        c = beneath(
          this.map,
          floating(
            trip.mark.sort,
            turn,
            dark && trip.look.kind === 'boat',
            Math.sin(beat * 0.8) > 0 ? 1 : 0,
          ),
          x,
          y,
        )
      if (!c) continue
      this.shown.push({ trip, at, turn })
      this.faint.set(trip, at.seen)
      items.push({ id: trip, c, x, y, base: at.y })
    }
    return items
  }

  private *candles() {
    for (const { trip, at, turn } of this.shown) {
      if (trip.look.kind !== 'boat') continue
      const [dx, dy] = FLAME[turn],
        x = at.x + dx,
        y = at.y + dy
      if (this.map.toDeck(x, y) > 0) yield { x, y, seen: at.seen }
    }
  }

  /** The light of the candles on the paper boats. */
  *lamps(): Generator<Lamp> {
    for (const { x, y, seen } of this.candles())
      yield { x, y, size: 30, strength: 0.95 * seen }
  }

  /** The flames themselves, above the night. */
  flames(paint: Paint, time: number) {
    for (const { x, y, seen } of this.candles()) {
      const high = 3 + (Math.sin(time * 9 + x * 0.2) > 0 ? 0.5 : 0)
      paint(x - 1, y - high, 2, high, 0xff9a2e, seen)
      paint(x - 0.5, y - high + 1, 1, high - 1, 0xfff6c8, seen)
    }
  }

  /** Two lines on the water behind each toy, as far as there is water. */
  wakes(paint: Paint) {
    for (const { at } of this.shown)
      for (let i = 0; i < 7; i++)
        for (const hand of [-1, 1]) {
          const back = 5 + i * 1.3,
            aside = hand * (1.5 + i * 0.4),
            { x, y } = at.flow,
            px = at.x - x * back - y * aside,
            py = at.y - y * back + x * aside * 0.7
          if (this.map.water(px, py) > -2 || this.map.toDeck(px, py) < 1)
            continue
          paint(px, py, 1.5, 0.5, 0xe6f8fc, 0.7 * (1 - i / 7) * at.seen)
        }
  }
}
