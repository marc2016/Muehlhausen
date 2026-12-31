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
      // Sums of the solid and the faint pixels, written out because this runs so often.
      let r = 0,
        g = 0,
        b = 0,
        n = 0,
        fr = 0,
        fg = 0,
        fb = 0,
        shade = 0
      const bottom = Math.min(height, (j + 1) * by),
        right = Math.min(width, (i + 1) * by)
      for (let y = j * by; y < bottom; y++)
        for (
          let o = (y * width + i * by) * 4;
          o < (y * width + right) * 4;
          o += 4
        ) {
          const a = from[o + 3]
          if (a > SOLID) {
            r += from[o]
            g += from[o + 1]
            b += from[o + 2]
            n++
          } else if (a) {
            fr += from[o] * a
            fg += from[o + 1] * a
            fb += from[o + 2] * a
            shade += a
          }
        }
      const o = (j * w + i) * 4
      if (n >= by * by * 0.4) {
        data[o] = r / n
        data[o + 1] = g / n
        data[o + 2] = b / n
        data[o + 3] = 255
      } else if (shade) {
        data[o] = fr / shade
        data[o + 1] = fg / shade
        data[o + 2] = fb / shade
        data[o + 3] = shade / (by * by)
      }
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
  const image = g.createImageData(w, h)
  image.data.set(data)
  g.putImageData(image, 0, 0)
  c.w = canvas.w
  c.h = canvas.h
  sizes.set(by, (small = c))
  return small
}
