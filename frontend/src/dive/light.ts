import { type Canvas, raw } from '../map/art'
import { dither, parts } from './pixels'

/** How strong each step of a light is, from the middle to the edge. */
const STEPS = 7

const glows = new Map<string, Canvas>()
/** Round light in steps with dithered edges. */
export function glow(r: number, colour: string): Canvas {
  const key = `${r}${colour}`
  let c = glows.get(key)
  if (c) return c
  const size = r * 2,
    image = new ImageData(size, size),
    [red, green, blue] = parts(colour)
  let k = 0
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++, k += 4) {
      const v = 1 - Math.hypot(x - r + 0.5, y - r + 0.5) / r
      if (v <= 0) continue
      const a = Math.floor(v ** 1.15 * STEPS + dither(x, y)) / STEPS
      image.data[k] = red
      image.data[k + 1] = green
      image.data[k + 2] = blue
      image.data[k + 3] = Math.min(255, a * 255)
    }
  const [made, g] = raw(size, size)
  g.putImageData(image, 0, 0)
  glows.set(key, (c = made))
  return c
}

/** The lamp reaches so far. */
export const REACH = 250
/** So steep it can shine, in steps; 0 is level and more points down. */
export const TILTS = [-0.5, -0.22, 0.06, 0.34, 0.62] as const
const SPREAD = 0.34
const cones: Canvas[] = []
/** The light of the lamp to the right; it begins in the middle of the left edge. */
export function cone(tilt: number): Canvas {
  let c = cones[tilt]
  if (c) return c
  const image = new ImageData(REACH, REACH * 2)
  let k = 0
  for (let y = 0; y < REACH * 2; y++)
    for (let x = 0; x < REACH; x++, k += 4) {
      const d = Math.hypot(x, y - REACH),
        off = Math.abs(Math.atan2(y - REACH, x) - TILTS[tilt]) / SPREAD
      if (off >= 1 || d >= REACH) continue
      const v = Math.min(1, (1 - off) * 2.4) * (1 - (d / REACH) ** 2.2)
      image.data[k] = 255
      image.data[k + 1] = 240
      image.data[k + 2] = 190
      image.data[k + 3] = Math.min(
        255,
        (Math.floor(v * STEPS + dither(x, y)) / STEPS) * 255,
      )
    }
  const [made, g] = raw(REACH, REACH * 2)
  g.putImageData(image, 0, 0)
  cones[tilt] = c = made
  return c
}
