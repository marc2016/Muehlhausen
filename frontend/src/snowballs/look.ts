import { falling } from '../map/cast'
import { type Canvas, type Ctx, disc, hash, mk, outline, R } from '../map/art'
import type { Paint } from '../gear/effects'
import type { Item } from '../map/map'
import type { View } from '../map/life'
import { heightOf, PUFF, type Snowballs } from './snowballs'

const SNOW = '#f8fbff',
  SHADE = '#c4d4e8',
  /** On snow white alone would not be seen. */
  RIM = 'rgba(70,90,130,.75)'

/** A snowball with its middle at (x, y). */
export function snowball(g: Ctx, x: number, y: number, r = 2.5) {
  disc(g, x, y, r, r, SHADE)
  disc(g, x - 0.5, y - 0.5, r - 0.5, r - 0.5, SNOW)
}

let round: Canvas | undefined, dark: Canvas | undefined
const flecks: Canvas[] = []

function ball(): Canvas {
  if (!round) {
    const [c, g] = mk(6, 6)
    snowball(g, 2.5, 2.5)
    round = outline(c, RIM)
  }
  return round
}

function shadow(): Canvas {
  if (!dark) {
    const [c, g] = mk(5, 2)
    R(g, 0, 0.5, 5, 1, 'rgba(40,30,60,.28)')
    R(g, 1, 0, 3, 2, 'rgba(40,30,60,.28)')
    dark = c
  }
  return dark
}

/** What sticks; the less, the longer it is there. */
function fleck(full: boolean): Canvas {
  const i = full ? 1 : 0
  if (!flecks[i]) {
    const [c, g] = mk(8, 8),
      r = full ? 2.5 : 1.5
    snowball(g, 3.5, 3.5, r)
    for (let n = 0; n < (full ? 7 : 4); n++)
      R(g, hash(n, 5) * 7, hash(5, n) * 7, 1, 1, n % 2 ? SNOW : SHADE)
    flecks[i] = outline(c, 'rgba(70,90,130,.35)')
  }
  return flecks[i]
}

const shadows = new WeakMap<object, object>()

/** The snowballs in view, their shadows, and the snow that sticks. */
export function snowItems({ balls, splats }: Snowballs, view: View): Item[] {
  const items: Item[] = [],
    near = (x: number, y: number) =>
      x > view.x - 20 &&
      y > view.y - 20 &&
      x < view.x + view.w + 20 &&
      y < view.y + view.h + 50
  for (const one of balls) {
    const { x, y } = one
    if (!near(x, y)) continue
    let below = shadows.get(one)
    if (!below) shadows.set(one, (below = {}))
    const c = ball(),
      s = shadow()
    items.push(
      {
        id: below,
        c: s,
        x: x - s.w / 2 + falling().x * heightOf(one),
        y: y - 1 + falling().y * heightOf(one),
        base: y - 0.2,
      },
      {
        id: one,
        c,
        x: x - c.w / 2,
        y: y - c.h / 2 - heightOf(one),
        // In front of whoever throws it, unless it flies up the picture.
        base: y + (one.v < 0 ? 0 : 2),
      },
    )
  }
  for (const splat of splats) {
    const x = splat.x + (splat.on?.x ?? 0),
      y = splat.y + (splat.on?.y ?? 0)
    if (!near(x, y)) continue
    const c = fleck(splat.left > 1.5)
    items.push({
      id: splat,
      c,
      x: x - c.w / 2,
      y: y - splat.up - c.h / 2,
      base: y + 0.5,
    })
  }
  return items
}

/** Snow flies apart. */
export function paintPuffs({ puffs }: Snowballs, paint: Paint) {
  for (const { x, y, up, age } of puffs) {
    const part = age / PUFF
    for (let i = 0; i < 18; i++) {
      const a = hash(i, 1) * Math.PI * 2,
        far = (3 + hash(i, 2) * 10) * Math.sqrt(part),
        size = hash(i, 3) < 0.4 ? 2 : 1
      paint(
        x + Math.cos(a) * far,
        // It falls to the ground, but not below it.
        Math.min(
          y + Math.sin(a) * 3,
          y - up + Math.sin(a) * far * 0.8 + part * part * 14,
        ),
        size,
        size,
        i % 3 ? 0xf8fbff : 0x9fb6d4,
        1 - part * 0.7,
      )
    }
  }
}
