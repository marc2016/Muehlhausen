import { type Canvas, hash, noise, raw } from '../map/art'
import type { GameMap } from '../map/map'
import type { Frame } from './lot'

const picture = (
  { x, y, w, h }: Frame,
  ink: (x: number, y: number) => readonly [number, number, number] | null,
): Canvas => {
  const [c, g] = raw(w * 2, h * 2),
    data = g.createImageData(w * 2, h * 2)
  for (let j = 0, i = 0; j < h * 2; j++)
    for (let k = 0; k < w * 2; k++, i += 4) {
      const colour = ink(x + k / 2, y + j / 2)
      if (!colour) continue
      data.data.set(colour, i)
      data.data[i + 3] = 255
    }
  g.putImageData(data, 0, 0)
  return Object.assign(c, { w, h })
}

/** The ice, with a low white border that one steps over. */
export const paintRink = (rink: Frame) =>
  picture(rink, (x, y) => {
    const edge = Math.min(
        x - rink.x,
        y - rink.y,
        rink.x + rink.w - x,
        rink.y + rink.h - y,
      ),
      scratch =
        noise(x + y * 0.4, y * 6, 22, 31) > 0.77 ||
        noise(x * 6, y + x * 0.5, 26, 37) > 0.8
    if (edge < 1) return [176, 62, 48]
    if (edge < 3) return [240, 244, 248]
    if (scratch) return [226, 242, 250]
    return noise(x, y, 30, 5) > 0.55 ? [186, 220, 236] : [174, 211, 231]
  })

/** Snow on the slope, with a frayed edge; its light comes from the shape of the ground. */
export const paintSnow = (slope: Frame, map: GameMap): Canvas =>
  picture(slope, (x, y) => {
    const edge = Math.min(
      x - slope.x,
      y - slope.y,
      slope.x + slope.w - x,
      slope.y + slope.h - y,
    )
    if (edge < 2 + noise(x, y, 12, 9) * 12) return null
    const light = Math.min(1.04, 0.66 + 0.36 * map.relief(x, y)),
      grain = hash(Math.floor(x * 2), Math.floor(y * 2), 3) < 0.07 ? 0.95 : 1
    return [232, 240, 249].map((v) => Math.min(255, v * light * grain)) as [
      number,
      number,
      number,
    ]
  })
