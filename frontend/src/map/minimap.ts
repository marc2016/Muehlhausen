import { rgb, SEASONS } from './art'
import { CROPS, type GameMap, M } from './map'

/** Metres for one pixel of the overview. */
export const SCALE = 2
const WATER = '#4fa3d2',
  STREET = '#f3ead2',
  /** Light streets would vanish in the snow. */
  STREET_IN_SNOW = '#7f8a9e',
  RAIL = '#565260',
  ROOF = '#a8442f',
  MARK = '#e0261b'

/** The whole village from above, four bytes for each pixel. */
export function overview(map: GameMap) {
  const { world, season } = map,
    { g, path } = SEASONS[season],
    snow = season === 'winter',
    w = Math.floor(map.W / SCALE),
    h = Math.floor(map.H / SCALE),
    data = new Uint8ClampedArray(w * h * 4),
    cover: Record<string, string> = {
      forest:
        { sommer: '#357a34', winter: g[3], herbst: '#8a6a2c' }[
          season as string
        ] ?? '#418a38',
      yard: snow ? g[3] : '#b9b39c',
      gravel: snow ? g[3] : '#b9b39c',
      sand: path[2],
      pitch: g[2],
    }
  if (!snow) for (const crop in CROPS) cover[crop] = CROPS[crop][0]
  const ground = world.land.map((name) => rgb(cover[name] ?? g[0])),
    [water, street, dirt, rail, roof] = [
      WATER,
      snow ? STREET_IN_SNOW : STREET,
      path[0],
      RAIL,
      ROOF,
    ].map(rgb)
  const paint = (x: number, y: number, colour: readonly number[]) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return
    data.set(colour, (y * w + x) * 4)
    data[(y * w + x) * 4 + 3] = 255
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) * SCALE * M,
        v = (y + 0.5) * SCALE * M
      // Half a metre more on each side, so that narrow roads have no gaps.
      paint(
        x,
        y,
        map.edge(1, u, v) < M / 2
          ? street
          : map.edge(2, u, v) < M / 2
            ? dirt
            : map.edge(0, u, v) < M / 2
              ? water
              : ground[map.land(u, v)],
      )
    }
  for (const line of world.rails)
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1],
        [bx, by] = line[i],
        n = Math.ceil(Math.hypot(bx - ax, by - ay) / SCALE) * 2 || 1
      for (let k = 0; k <= n; k++)
        paint(
          Math.floor((ax + ((bx - ax) * k) / n) / SCALE),
          Math.floor((ay + ((by - ay) * k) / n) / SCALE),
          rail,
        )
    }
  for (const b of world.buildings) {
    const x0 = Math.round(b.x / SCALE),
      y0 = Math.round(b.y / SCALE),
      x1 = Math.max(x0 + 1, Math.round((b.x + b.w) / SCALE)),
      y1 = Math.max(y0 + 1, Math.round((b.y + b.h) / SCALE))
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) paint(x, y, roof)
  }
  return { w, h, data }
}

/** The whole village as a picture. */
export function picture(map: GameMap): HTMLCanvasElement {
  const { w, h, data } = overview(map),
    canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.putImageData(new ImageData(data, w, h), 0, 0)
  return canvas
}

/** Marks a place on such a picture. */
export function mark(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  colour = MARK,
) {
  for (const [fill, r] of [
    ['#4a2410', 4],
    ['#fff', 3],
    [colour, 2],
  ] as const) {
    c.fillStyle = fill
    // A square without its corners.
    c.fillRect(x - r, y - r + 1, r * 2 + 1, r * 2 - 1)
    c.fillRect(x - r + 1, y - r, r * 2 - 1, r * 2 + 1)
  }
}

/** Where a view of `size` pixels begins, so that `at` is in its middle but nothing beyond `all` shows. */
export function begin(at: number, size: number, all: number) {
  return Math.max(0, Math.min(all - size, Math.round(at - size / 2)))
}

/** The small map in the corner. */
export class MiniMap {
  private readonly canvas: HTMLCanvasElement
  private whole = document.createElement('canvas')
  /** What the picture of the village and the last view were made from. */
  private drawn = ''
  private seen = ''

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
  }

  /** Shows the surroundings of a place, given in units. */
  show(map: GameMap, x: number, y: number) {
    const { canvas } = this
    if (this.drawn !== map.season) {
      this.whole = picture(map)
      this.drawn = map.season
      this.seen = ''
    }
    // One pixel of the overview for each pixel of the page.
    const { whole } = this,
      w = canvas.clientWidth,
      h = canvas.clientHeight,
      u = Math.floor(x / M / SCALE),
      v = Math.floor(y / M / SCALE),
      seen = `${u},${v},${w},${h}`
    if (!w || !h || seen === this.seen) return
    this.seen = seen
    canvas.width = w
    canvas.height = h
    const left = begin(u, w, whole.width),
      top = begin(v, h, whole.height),
      c = canvas.getContext('2d')!
    c.drawImage(whole, -left, -top)
    mark(c, u - left, v - top)
  }
}
