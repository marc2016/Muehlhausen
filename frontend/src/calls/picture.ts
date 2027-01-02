import { mk } from '../map/art'
import { PX } from '../map/zoom'
import { ROTOR, rotor } from '../vehicles/helicopter'
import { type Kind, KINDS } from '../vehicles/kinds'
import { HEADINGS, paint, paintBlades } from '../vehicles/model'
import type { Vehicle } from '../vehicles/parked'
import { NEAR } from '../vehicles/squash'

/** Seen from the front, down to the left. */
const HEADING = Math.round(HEADINGS * 0.4)

const drawn = new Map<string, HTMLCanvasElement>()

/** What a vehicle looks like while it stands there, for a list. */
export function portrait({
  kind,
  colour,
}: Pick<Vehicle, 'kind' | 'colour'>): HTMLCanvasElement {
  const key = `${kind},${colour}`
  let canvas = drawn.get(key)
  if (canvas) return canvas
  const { empty, colours, blue, flies }: Kind = KINDS[kind],
    body = paint(empty, HEADING, { ...colours[colour], ...blue?.at(-1) })
  canvas = body.canvas as HTMLCanvasElement
  if (flies) {
    const blades = paintBlades(rotor, 3, 'body'),
      turn = (HEADING / HEADINGS) * 2 * Math.PI,
      x = Math.cos(turn) * ROTOR.along - blades.dx,
      y =
        body.lead! +
        Math.sin(turn) * ROTOR.along * NEAR -
        ROTOR.height -
        blades.dy,
      left = Math.min(-body.dx, x),
      top = Math.min(-body.dy, y),
      right = Math.max(
        body.canvas.width / PX - body.dx,
        x + blades.canvas.width / PX,
      ),
      bottom = Math.max(
        body.canvas.height / PX - body.dy,
        y + blades.canvas.height / PX,
      ),
      [both, g] = mk(right - left, bottom - top)
    g.imageSmoothingEnabled = false
    for (const [part, px, py] of [
      [body, -body.dx, -body.dy],
      [blades, x, y],
    ] as const)
      g.drawImage(
        part.canvas,
        px - left,
        py - top,
        part.canvas.width / PX,
        part.canvas.height / PX,
      )
    canvas = both as HTMLCanvasElement
  }
  drawn.set(key, canvas)
  return canvas
}
