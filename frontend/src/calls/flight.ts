import type { View } from '../map/life'
import { M } from '../map/map'
import type { Ground, Motion } from '../vehicles/drive'
import { canLand } from '../vehicles/helicopter'
import type { Spot } from '../vehicles/roads'
import { outside } from './route'

/** It lands no nearer to the player than this, and no further away. */
const NEAR = 11 * M
const FAR = 60 * M
/** So far outside the view it starts. */
const HIDDEN = 14 * M
const TURNS = 16

/** Where a helicopter comes from, and where it lands with its front that way. */
export interface Flight {
  from: Motion
  to: Motion
}

/** Free ground around the player; `soft` prefers meadows. Null if there is none. */
export function flight(
  ground: Ground,
  soft: (x: number, y: number) => boolean,
  man: Spot,
  view: View,
  inside: (at: Spot) => boolean,
): Flight | null {
  // From wherever the map goes on for the longest; it lands with its front that way.
  const from = Array.from({ length: 8 }, (_, i) => {
      const turn = (i / 8) * 2 * Math.PI,
        at = { ...man }
      while (outside(view, at) < HIDDEN) {
        at.x += Math.cos(turn) * M
        at.y += Math.sin(turn) * M
      }
      return at
    }),
    start = from.find(inside) ?? from[0]
  let other: Motion | null = null
  for (let far = NEAR; far <= FAR; far += 2 * M)
    for (let i = 0; i < TURNS; i++) {
      const turn = (i / TURNS) * 2 * Math.PI,
        x = man.x + Math.cos(turn) * far,
        y = man.y + Math.sin(turn) * far,
        at = { x, y, angle: Math.atan2(y - start.y, x - start.x), speed: 0 }
      if (!inside(at) || ground.road(x, y)) continue
      const meadow = soft(x, y)
      if ((!meadow && other) || !canLand(ground, at)) continue
      if (meadow) return { from: { ...at, ...start }, to: at }
      other = at
    }
  return other && { from: { ...other, ...start }, to: other }
}
