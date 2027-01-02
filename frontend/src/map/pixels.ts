// A canvas in plain JavaScript, as far as the art of the village needs one. The worker draws
// with it: not every browser has a canvas there, and in some it waits for the game all the time.

type Colour = readonly [r: number, g: number, b: number, a: number]
type Matrix = [sx: number, sy: number, x: number, y: number]

const colours = new Map<string, Colour>()

function colourOf(text: string): Colour {
  let colour = colours.get(text)
  if (colour) return colour
  if (text[0] === '#') {
    const long = text.length > 5,
      part = (i: number) =>
        long
          ? parseInt(text.slice(1 + i * 2, 3 + i * 2), 16)
          : parseInt(text[1 + i] + text[1 + i], 16)
    colour = [part(0), part(1), part(2), 1]
  } else {
    const [r, g, b, a = 1] = (text.match(/[\d.]+/g) ?? [0, 0, 0]).map(Number)
    colour = [r, g, b, a]
  }
  colours.set(text, colour)
  return colour
}

/** So many points each way tell how much of a pixel a shape covers. */
const FINE = 4

export class PixelCanvas {
  /** The size in units, as every picture of the game has it. */
  w = 0
  h = 0
  data = new Uint8ClampedArray(0)
  private wide = 0
  private high = 0
  private readonly context = new PixelContext(this)

  get width() {
    return this.wide
  }
  set width(width: number) {
    this.wide = Math.max(0, Math.floor(width))
    this.reset()
  }
  get height() {
    return this.high
  }
  set height(height: number) {
    this.high = Math.max(0, Math.floor(height))
    this.reset()
  }

  getContext() {
    return this.context
  }

  private reset() {
    this.data = new Uint8ClampedArray(this.wide * this.high * 4)
  }
}

interface Pixels {
  width: number
  height: number
  data: Uint8ClampedArray
}

export class PixelContext {
  readonly canvas: PixelCanvas
  fillStyle = '#000'
  globalAlpha = 1
  globalCompositeOperation = 'source-over'
  imageSmoothingEnabled = false
  font = ''
  textBaseline = ''
  private matrix: Matrix = [1, 1, 0, 0]
  private readonly stack: { matrix: Matrix; alpha: number; mode: string }[] = []
  private path: [number, number][][] = []

  constructor(canvas: PixelCanvas) {
    this.canvas = canvas
  }

  save() {
    this.stack.push({
      matrix: [...this.matrix],
      alpha: this.globalAlpha,
      mode: this.globalCompositeOperation,
    })
  }
  restore() {
    const last = this.stack.pop()
    if (!last) return
    this.matrix = last.matrix
    this.globalAlpha = last.alpha
    this.globalCompositeOperation = last.mode
  }
  scale(x: number, y: number) {
    this.matrix[0] *= x
    this.matrix[1] *= y
  }
  translate(x: number, y: number) {
    this.matrix[2] += x * this.matrix[0]
    this.matrix[3] += y * this.matrix[1]
  }

  fillRect(x: number, y: number, w: number, h: number) {
    const [x0, y0, x1, y1] = this.box(x, y, w, h),
      { width, height } = this.canvas,
      [r, g, b, a] = colourOf(this.fillStyle),
      alpha = a * this.globalAlpha,
      left = Math.max(0, Math.floor(x0)),
      right = Math.min(width, Math.ceil(x1)),
      bottom = Math.min(height, Math.ceil(y1))
    // Most boxes are opaque and lie on whole pixels.
    if (
      alpha === 1 &&
      this.globalCompositeOperation === 'source-over' &&
      Number.isInteger(x0) &&
      Number.isInteger(y0) &&
      Number.isInteger(x1) &&
      Number.isInteger(y1)
    ) {
      const { data } = this.canvas
      for (let j = Math.max(0, y0); j < bottom; j++)
        for (let o = (j * width + left) * 4; o < (j * width + right) * 4;) {
          data[o++] = r
          data[o++] = g
          data[o++] = b
          data[o++] = 255
        }
      return
    }
    for (let j = Math.max(0, Math.floor(y0)); j < bottom; j++) {
      const down = Math.min(j + 1, y1) - Math.max(j, y0)
      for (let i = left; i < right; i++)
        this.blend(
          (j * width + i) * 4,
          r,
          g,
          b,
          alpha * down * (Math.min(i + 1, x1) - Math.max(i, x0)),
        )
    }
  }

  clearRect(x: number, y: number, w: number, h: number) {
    const [x0, y0, x1, y1] = this.box(x, y, w, h).map(Math.round),
      { width, height, data } = this.canvas
    for (let j = Math.max(0, y0); j < Math.min(height, y1); j++)
      data.fill(
        0,
        (j * width + Math.max(0, x0)) * 4,
        (j * width + Math.max(0, Math.min(width, x1))) * 4,
      )
  }

  drawImage(from: PixelCanvas, x: number, y: number, w?: number, h?: number) {
    const [sx, sy] = this.matrix,
      wide = w ?? from.width,
      high = h ?? from.height,
      [x0, y0, x1, y1] = this.box(x, y, wide, high),
      { width, height } = this.canvas,
      { data } = from
    if (x1 <= x0 || y1 <= y0) return
    const across = from.width / (x1 - x0),
      along = from.height / (y1 - y0),
      left = Math.max(0, Math.ceil(x0 - 0.5)),
      right = Math.min(width, Math.ceil(x1 - 0.5)),
      bottom = Math.min(height, Math.ceil(y1 - 0.5))
    for (let j = Math.max(0, Math.ceil(y0 - 0.5)); j < bottom; j++) {
      let v = Math.floor((j + 0.5 - y0) * along + 1e-6)
      if (sy < 0) v = from.height - 1 - v
      for (let i = left; i < right; i++) {
        let u = Math.floor((i + 0.5 - x0) * across + 1e-6)
        if (sx < 0) u = from.width - 1 - u
        const o = (v * from.width + u) * 4,
          a = data[o + 3]
        if (a)
          this.blend(
            (j * width + i) * 4,
            data[o],
            data[o + 1],
            data[o + 2],
            (a / 255) * this.globalAlpha,
          )
      }
    }
  }

  beginPath() {
    this.path = []
  }
  moveTo(x: number, y: number) {
    this.path.push([this.at(x, y)])
  }
  lineTo(x: number, y: number) {
    this.path.at(-1)!.push(this.at(x, y))
  }
  rect(x: number, y: number, w: number, h: number) {
    this.moveTo(x, y)
    this.lineTo(x + w, y)
    this.lineTo(x + w, y + h)
    this.lineTo(x, y + h)
  }
  /** Fills all shapes of the path as one, so that nothing gets darker where they overlap. */
  fill() {
    const { width, height } = this.canvas,
      covered = new Uint16Array(width * height),
      [r, g, b, a] = colourOf(this.fillStyle)
    // Most shapes cover a small part of the picture.
    let first = height,
      last = 0,
      left = width,
      right = 0
    for (const shape of this.path) {
      const xs = shape.map((p) => p[0]),
        ys = shape.map((p) => p[1]),
        top = Math.max(0, Math.floor(Math.min(...ys))),
        bottom = Math.min(height, Math.ceil(Math.max(...ys)))
      first = Math.min(first, top)
      last = Math.max(last, bottom)
      left = Math.min(left, Math.max(0, Math.floor(Math.min(...xs))))
      right = Math.max(right, Math.min(width, Math.ceil(Math.max(...xs))))
      for (let n = top * FINE; n < bottom * FINE; n++) {
        const y = (n + 0.5) / FINE,
          row = Math.floor(n / FINE) * width,
          cuts: number[] = []
        shape.forEach(([ax, ay], i) => {
          const [bx, by] = shape[(i + 1) % shape.length]
          if (ay <= y !== by <= y)
            cuts.push(ax + ((y - ay) / (by - ay)) * (bx - ax))
        })
        cuts.sort((p, q) => p - q)
        for (let c = 0; c + 1 < cuts.length; c += 2)
          for (
            let m = Math.max(0, Math.ceil(cuts[c] * FINE - 0.5));
            m < Math.min(width * FINE, Math.ceil(cuts[c + 1] * FINE - 0.5));
            m++
          )
            covered[row + Math.floor(m / FINE)] |=
              1 << ((n % FINE) * FINE + (m % FINE))
      }
    }
    for (let y = first; y < last; y++)
      for (let i = y * width + left; i < y * width + right; i++) {
        let n = 0
        for (let bits = covered[i]; bits; bits &= bits - 1) n++
        if (n)
          this.blend(i * 4, r, g, b, (a * this.globalAlpha * n) / FINE ** 2)
      }
  }

  createImageData(width: number, height: number): Pixels {
    return { width, height, data: new Uint8ClampedArray(width * height * 4) }
  }
  getImageData(x: number, y: number, w: number, h: number): Pixels {
    const { width, height, data } = this.canvas
    if (!x && !y && w === width && h === height)
      return { width, height, data: data.slice() }
    const part = this.createImageData(w, h)
    const left = Math.max(0, -x),
      right = Math.min(w, width - x)
    if (right <= left) return part
    for (let j = Math.max(0, -y); j < h && y + j < height; j++) {
      const o = ((y + j) * width + x) * 4
      part.data.set(
        data.subarray(o + left * 4, o + right * 4),
        (j * w + left) * 4,
      )
    }
    return part
  }
  putImageData(from: Pixels, x: number, y: number) {
    const { width, height, data } = this.canvas,
      left = Math.max(0, -x),
      right = Math.min(from.width, width - x)
    if (right <= left) return
    for (let j = Math.max(0, -y); j < from.height && y + j < height; j++)
      data.set(
        from.data.subarray(
          (j * from.width + left) * 4,
          (j * from.width + right) * 4,
        ),
        ((y + j) * width + x + left) * 4,
      )
  }

  /** There are no letters here, and in the views drawn with this nobody could read them. */
  fillText(text: string, x: number, y: number) {
    const size = this.size(),
      step = size * WIDTH
    for (let i = 0; i < text.length; i++) {
      if (text[i] === ' ') continue
      const left = x + i * step,
        top = y - size * 0.36
      this.fillRect(left, top, step * 0.35, size * 0.72)
      this.fillRect(left, top, step * 0.75, size * 0.2)
    }
  }
  measureText(text: string) {
    return { width: text.length * this.size() * WIDTH }
  }

  private size() {
    return parseFloat(this.font.match(/[\d.]+(?=px)/)?.[0] ?? '10')
  }
  private at(x: number, y: number): [number, number] {
    const [sx, sy, dx, dy] = this.matrix
    return [x * sx + dx, y * sy + dy]
  }
  /** The corners of a box in pixels, from the upper left to the lower right. */
  private box(x: number, y: number, w: number, h: number) {
    const [ax, ay] = this.at(x, y),
      [bx, by] = this.at(x + w, y + h)
    return [
      Math.min(ax, bx),
      Math.min(ay, by),
      Math.max(ax, bx),
      Math.max(ay, by),
    ]
  }

  private blend(o: number, r: number, g: number, b: number, a: number) {
    const { data } = this.canvas,
      mode = this.globalCompositeOperation
    if (mode === 'source-over') {
      if (a >= 0.999) {
        data[o] = r
        data[o + 1] = g
        data[o + 2] = b
        data[o + 3] = 255
        return
      }
      const under = (data[o + 3] / 255) * (1 - a),
        all = a + under
      if (all <= 0) return
      data[o] = (r * a + data[o] * under) / all
      data[o + 1] = (g * a + data[o + 1] * under) / all
      data[o + 2] = (b * a + data[o + 2] * under) / all
      data[o + 3] = all * 255
      return
    }
    const below = data[o + 3] / 255,
      lighter = mode === 'lighter',
      all = lighter ? Math.min(1, a + below) : a + below - a * below
    if (all <= 0) return
    const mixed = (s: number, d: number) =>
      lighter
        ? Math.min(255, s * a + d * below) / all
        : (s * a * (1 - below) +
            d * below * (1 - a) +
            (a * below * s * d) / 255) /
          all
    data[o] = mixed(r, data[o])
    data[o + 1] = mixed(g, data[o + 1])
    data[o + 2] = mixed(b, data[o + 2])
    data[o + 3] = all * 255
  }
}

/** The width of a letter, as a part of its height. */
const WIDTH = 0.6
