import { type Canvas, raw } from './art'

/** Less light than this lets the ground through, as shadows do. */
const SOLID = 200

/**
 * The colours of a picture in which every pixel stands for `by` pixels each
 * way. Edges stay hard: a pixel is solid or not, only shadows shine through.
 */
export function blend(
  from: Uint8ClampedArray,
  width: number,
  height: number,
  by: number,
) {
  const w = Math.ceil(width / by),
    h = Math.ceil(height / by),
    data = new Uint8ClampedArray(w * h * 4)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const solid = [0, 0, 0, 0],
        faint = [0, 0, 0, 0]
      for (let y = j * by; y < Math.min(height, (j + 1) * by); y++)
        for (let x = i * by; x < Math.min(width, (i + 1) * by); x++) {
          const o = (y * width + x) * 4,
            a = from[o + 3],
            sum = a > SOLID ? solid : faint,
            weight = a > SOLID ? 1 : a
          for (let k = 0; k < 3; k++) sum[k] += from[o + k] * weight
          sum[3] += weight
        }
      const hard = solid[3] >= by * by * 0.4,
        sum = hard ? solid : faint
      if (!sum[3]) continue
      const o = (j * w + i) * 4
      for (let k = 0; k < 3; k++) data[o + k] = sum[k] / sum[3]
      data[o + 3] = hard ? 255 : faint[3] / (by * by)
    }
  return { data, w, h }
}

const done = new WeakMap<Canvas, Map<number, Canvas>>()

/** The picture for a view from further away. Its size in units stays. */
export function reduce(canvas: Canvas, by: number): Canvas {
  if (by === 1) return canvas
  let sizes = done.get(canvas)
  if (!sizes) done.set(canvas, (sizes = new Map()))
  let small = sizes.get(by)
  if (small) return small
  const { width, height } = canvas,
    { data, w, h } = blend(
      canvas.getContext('2d')!.getImageData(0, 0, width, height).data,
      width,
      height,
      by,
    )
  const [c, g] = raw(w, h)
  g.putImageData(new ImageData(data, w, h), 0, 0)
  c.w = canvas.w
  c.h = canvas.h
  sizes.set(by, (small = c))
  return small
}
