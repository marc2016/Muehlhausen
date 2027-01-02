import { rgb, SEASONS } from './art'
import type { Ride } from '../navigation/filter'
import { badge, BADGE, type Place } from '../navigation/places'
import { stack } from '../online/names'
import { CROPS, fallow, type Flat, type GameMap, M, slope } from './map'

/** Metres for one pixel of the overview. */
export const SCALE = 2
const WATER = '#4fa3d2',
  ICE = '#b8d8ea',
  STREET = '#f3ead2',
  /** Light streets would vanish in the snow. */
  STREET_IN_SNOW = '#7f8a9e',
  RAIL = '#565260',
  ROOF = '#a8442f',
  MARK = '#e0261b',
  GUEST = '#28a0a0',
  FRIEND = '#a45ae0',
  GOAL = '#ffd23e',
  /** Where the player is led, and the way there. */
  AIM = '#4aa3ff',
  WAY = '#2456c8',
  CAR = '#ff9ad5',
  BIKE = '#7af0d0'
/** The height of the box of a name. */
const TALL = 15
const FONT = '"Press Start 2P", monospace'
/** The button on the mini map, as in the style sheet. */
const CORNER = 28

/**
 * Who or what else is on the map, in units: another player, a friend, the player's camp,
 * the goal of an errand or the place to which the player is led.
 */
export interface Sign {
  kind: 'guest' | 'friend' | 'camp' | 'goal' | 'aim'
  x: number
  y: number
  /** Who a friend is; the number stays the same while they move. */
  name?: string
  id?: unknown
}

/** What the maps show besides the village itself. */
export interface Shows {
  signs: readonly Sign[]
  places: readonly Place[]
  rides: readonly Ride[]
  /** The rest of the way on which the player is led. */
  way: readonly { x: number; y: number }[]
}

/** The whole village from above, four bytes for each pixel. */
export function overview(map: GameMap): Flat {
  const { world, season } = map,
    { g, path } = SEASONS[season],
    snow = season === 'winter',
    w = Math.floor(map.W / SCALE),
    h = Math.floor(map.H / SCALE),
    data = new Uint8ClampedArray(w * h * 4),
    cover: Record<string, string> = {
      forest:
        { sommer: '#357a34', winter: g[3], kahl: '#7a6a48', herbst: '#8a6a2c' }[
          season as string
        ] ?? '#418a38',
      yard: snow ? g[3] : '#b9b39c',
      gravel: snow ? g[3] : '#b9b39c',
      concrete: snow ? g[3] : '#b9b39c',
      paving: snow ? g[3] : '#b9b39c',
      cobbles: snow ? g[3] : '#8d8983',
      forecourt: '#c6beb0',
      barn: '#8b857c',
      sand: path[2],
      pitch: g[2],
    }
  if (!snow)
    for (const crop in CROPS)
      cover[crop] = (season === 'kahl' ? fallow(crop) : CROPS[crop])[0]
  const ground = world.land.map((name) => rgb(cover[name] ?? g[0])),
    [water, ice, street, dirt, rail, roof] = [
      WATER,
      ICE,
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
  // The slopes as in `GameMap.relief`, with each height asked for only once: the places it
  // compares are a whole number of pixels away.
  const far = 8 / SCALE,
    row = w + 2 * far,
    heights = new Float32Array(map.images.heights.length && row * (h + 2 * far))
  if (heights.length)
    for (let y = 0, o = 0; y < h + 2 * far; y++)
      for (let x = 0; x < row; x++, o++)
        heights[o] = map.height(
          ((x - far + 0.5) * SCALE + map.left) * M,
          (y - far + 0.5) * SCALE * M,
        )
  const lit = (c: readonly number[], x: number, y: number) => {
    const o = (y + far) * row + x + far,
      relief = heights.length
        ? slope(
            heights[o + far] - heights[o - far],
            heights[o + far * row] - heights[o - far * row],
          )
        : 1,
      // Snow is nearly white already, so only the shade shows on it.
      light = snow ? Math.min(1, relief) : relief
    return light === 1 ? c : [c[0] * light, c[1] * light, c[2] * light]
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = ((x + 0.5) * SCALE + map.left) * M,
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
              ? map.ice(u, v)
                ? ice
                : water
              : lit(ground[map.land(u, v)], x, y),
      )
    }
  for (const [line, colour, wide] of [
    ...(world.viaducts ?? []).flat().map((l) => [l, street, 5] as const),
    ...world.rails.map((l) => [l, rail, 1] as const),
  ])
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1],
        [bx, by] = line[i],
        n = Math.ceil(Math.hypot(bx - ax, by - ay) / SCALE) * 2 || 1
      for (let k = 0; k <= n; k++)
        for (let d = 0; d < wide; d++)
          paint(
            Math.floor((ax - map.left + ((bx - ax) * k) / n) / SCALE),
            Math.floor((ay + ((by - ay) * k) / n) / SCALE) + d - (wide >> 1),
            colour,
          )
    }
  for (const b of world.buildings) {
    const x0 = Math.round((b.x - map.left) / SCALE),
      y0 = Math.round(b.y / SCALE),
      x1 = Math.max(x0 + 1, Math.round((b.x - map.left + b.w) / SCALE)),
      y1 = Math.max(y0 + 1, Math.round((b.y + b.h) / SCALE))
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) paint(x, y, roof)
  }
  return { w, h, data }
}

/** Such an overview as a picture. */
export function sheetOf({ w, h, data }: Flat): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.putImageData(new ImageData(data, w, h), 0, 0)
  return canvas
}

/** The whole village as a picture of one's own; drawn here only if no helper has done it. */
export function picture(map: GameMap): HTMLCanvasElement {
  const { sheet, season } = map
  if (sheet?.season !== season) return sheetOf(overview(map))
  const canvas = document.createElement('canvas')
  canvas.width = sheet.canvas.width
  canvas.height = sheet.canvas.height
  canvas.getContext('2d')!.drawImage(sheet.canvas, 0, 0)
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

/** An arrow whose tip is at a place. */
function arrow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  colour: string,
) {
  for (const [fill, r] of [
    ['#4a2410', 5],
    [colour, 3],
  ] as const) {
    c.fillStyle = fill
    const tip = y - (5 - r)
    for (let i = 0; i <= r; i++) c.fillRect(x - i, tip - i, i * 2 + 1, 1)
    c.fillRect(x - r + 2, y - 10 + (5 - r), r * 2 - 3, 6)
  }
}

/** The camp: a small tent. */
function tent(c: CanvasRenderingContext2D, x: number, y: number) {
  for (const [fill, r] of [
    ['#4a2410', 5],
    ['#fff', 3],
  ] as const) {
    c.fillStyle = fill
    for (let i = 0; i <= r; i++) c.fillRect(x - i, y - r + i, i * 2 + 1, 1)
  }
  c.fillStyle = '#4a2410'
  c.fillRect(x, y - 1, 1, 2)
}

/** A part of the overview, in its pixels; these count from the origin of the map. */
interface View {
  left: number
  top: number
  w: number
  h: number
  /** The size of the button in the upper right corner that hides a part of it. */
  corner?: number
  /** How many pixels of the view a pixel of the overview takes; 1 if left out. */
  scale?: number
}

/** Where a place, given in units, is in a view. */
const inView = (
  { x, y }: { x: number; y: number },
  { left, top, scale = 1 }: View,
) => ({
  u: Math.floor((x / M / SCALE) * scale) - left,
  v: Math.floor((y / M / SCALE) * scale) - top,
})

/**
 * Where a sign appears in a view that begins at `left` and `top`, or null if it is outside.
 * A goal outside is shown at the edge, in the direction in which it lies.
 */
export function place(sign: Sign, view: View) {
  const { u, v } = inView(sign, view)
  if (sign.kind !== 'goal' && sign.kind !== 'aim')
    return u < 0 || v < 0 || u >= view.w || v >= view.h ? null : { x: u, y: v }
  // The whole arrow is to be seen.
  const at = {
      x: Math.max(6, Math.min(view.w - 7, u)),
      y: Math.max(11, Math.min(view.h - 2, v)),
    },
    { corner = 0 } = view
  if (at.x + 6 > view.w - corner && at.y - 10 < corner) at.y = corner + 10
  return at
}

/** Draws the way, the places and the signs, the goals above all. */
export function drawSigns(
  c: CanvasRenderingContext2D,
  { signs, places, rides, way }: Shows,
  view: View,
) {
  if (way.length > 1) {
    c.beginPath()
    for (const p of way) {
      const { u, v } = inView(p, view)
      c.lineTo(u + 0.5, v + 0.5)
    }
    c.lineJoin = 'round'
    for (const [colour, wide] of [
      ['#fff', 5],
      [WAY, 3],
    ] as const) {
      c.strokeStyle = colour
      c.lineWidth = wide
      c.stroke()
    }
  }
  for (const p of places) {
    const { u, v } = inView(p, view)
    if (u > -BADGE && v > -BADGE && u < view.w + BADGE && v < view.h + BADGE)
      c.drawImage(badge(p.kind), u - BADGE / 2, v - BADGE / 2)
  }
  const dots = rides.filter((r) => r.kind === 'car' || r.kind === 'bike')
  for (const p of [...dots, ...rides.filter((r) => !dots.includes(r))]) {
    const { u, v } = inView(p, view)
    if (u < -BADGE || v < -BADGE || u > view.w + BADGE || v > view.h + BADGE)
      continue
    if (p.kind !== 'car' && p.kind !== 'bike') {
      c.drawImage(badge(p.kind, '#fff'), u - BADGE / 2, v - BADGE / 2)
      continue
    }
    // There are so many of these that a dot has to do.
    c.fillStyle = '#4a2410'
    c.fillRect(u - 2, v - 2, 5, 5)
    c.fillStyle = p.kind === 'car' ? CAR : BIKE
    c.fillRect(u - 1, v - 1, 3, 3)
  }
  for (const kind of ['camp', 'guest', 'friend', 'goal', 'aim'] as const)
    for (const sign of signs) {
      const at = sign.kind === kind && place(sign, view)
      if (!at) continue
      if (kind === 'goal') arrow(c, at.x, at.y, GOAL)
      else if (kind === 'aim') arrow(c, at.x, at.y, AIM)
      else if (kind === 'camp') tent(c, at.x, at.y)
      else mark(c, at.x, at.y, kind === 'friend' ? FRIEND : GUEST)
    }
}

/** Writes the names of friends above their marks, each in a box within the view. */
export function drawFriends(
  c: CanvasRenderingContext2D,
  signs: readonly Sign[],
  view: View,
) {
  c.font = `8px ${FONT}`
  c.textBaseline = 'top'
  const all = signs.flatMap((sign) => {
      const at = sign.name && sign.kind === 'friend' && place(sign, view)
      if (!at) return []
      const wide = Math.ceil(c.measureText(sign.name!).width) + 8,
        half = wide / 2
      return {
        name: sign.name!,
        wide,
        x: Math.max(half, Math.min(view.w - half, at.x)),
        // At the upper edge the box is below the mark.
        y: at.y < TALL + 6 ? at.y + TALL + 6 : at.y - 6,
      }
    }),
    rows = stack(all, TALL)
  all.forEach(({ name, wide, x }, i) => {
    const left = Math.round(x - wide / 2),
      top = Math.round(rows[i]) - TALL
    c.fillStyle = '#4a2410'
    c.fillRect(left, top, wide, TALL)
    c.fillStyle = '#fffaf0'
    c.fillRect(left + 1, top + 1, wide - 2, TALL - 2)
    c.fillStyle = '#4a2410'
    c.fillText(name, left + 4, top + 4)
  })
}

/** Tells whether signs or the way have changed on the map. */
export const trace = ({ signs, places, rides, way }: Shows) =>
  [
    ...signs,
    ...rides,
    ...way.slice(0, 1).map((p) => ({ kind: way.length, ...p })),
  ]
    .map(
      ({ kind, x, y }) =>
        `${kind}${Math.floor(x / M / SCALE)},${Math.floor(y / M / SCALE)}`,
    )
    .join() + places.length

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
  /** Its size on the page. Asking for it each time would make the browser lay out the page. */
  private size = { w: 0, h: 0 }
  private readonly sizes = new ResizeObserver(() => this.measure())

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.sizes.observe(canvas)
  }

  private measure() {
    this.size = { w: this.canvas.clientWidth, h: this.canvas.clientHeight }
  }

  /** Shows the surroundings of a place, given in units, and what else is there. */
  show(map: GameMap, x: number, y: number, shows: Shows) {
    const { canvas } = this
    if (this.drawn !== map.season) {
      const { sheet, season } = map,
        ready = sheet?.season === season
      if (ready || !map.surveying) {
        this.whole = ready ? sheet.canvas : picture(map)
        this.drawn = season
        this.seen = ''
      } else if (!this.drawn) return
    }
    // One pixel of the overview for each pixel of the page.
    const { whole } = this,
      { w, h } = this.size,
      u = Math.floor(x / M / SCALE),
      v = Math.floor(y / M / SCALE),
      seen = `${u},${v},${w},${h},${trace(shows)}`
    if (!w || !h || seen === this.seen) return
    this.seen = seen
    // Setting the size makes a new picture, even if it stays the same.
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
    // The picture begins left of the origin of the map.
    const before = map.left / SCALE,
      left = before + begin(u - before, w, whole.width),
      top = begin(v, h, whole.height),
      c = canvas.getContext('2d')!
    c.drawImage(whole, before - left, -top)
    drawSigns(c, shows, { left, top, w, h, corner: CORNER })
    mark(c, u - left, v - top)
  }
}
