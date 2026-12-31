import type { Lamp } from '../map/darkness'
import type { View } from '../map/life'
import type { Item } from '../map/map'
import type { Marks } from '../marks/marks'
import { type Flying, flightOf } from './lanterns'
import { lanternAt } from './look'

/** So far out of the view its light still reaches into it. */
const MARGIN = 40

/** Shows the lanterns of all players in the sky, and their light. */
export class LanternsView {
  /** How well each lantern that is shown can be seen. */
  readonly faint = new Map<object, number>()
  private readonly marks: Marks
  private shown: Flying[] = []

  constructor(marks: Marks) {
    this.marks = marks
  }

  items(view: View, time: number): Item[] {
    const items: Item[] = []
    this.faint.clear()
    this.shown = []
    for (const mark of this.marks.all()) {
      if (mark.kind !== 'lantern') continue
      const at = flightOf(mark, this.marks.age(mark) / 1000)
      if (
        !at ||
        at.x < view.x - MARGIN ||
        at.x > view.x + view.w + MARGIN ||
        at.y < view.y - MARGIN ||
        at.y > view.y + view.h + MARGIN
      )
        continue
      this.shown.push(at)
      this.faint.set(mark, at.seen)
      items.push({ id: mark, ...lanternAt(mark.sort, at, time) })
    }
    return items
  }

  lamps(): Lamp[] {
    return this.shown.map(({ x, y, size, seen }) => ({
      x,
      y: y - 6 * size,
      size: 62 * size,
      strength: 0.85 * seen,
    }))
  }
}
