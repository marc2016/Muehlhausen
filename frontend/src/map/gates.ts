import { type Canvas, type Ctx, disc, mk, outline, R } from './art'
import type { Lamp } from './darkness'
import type { View } from './life'
import { type GameMap, type Item, M } from './map'

/** So many seconds a gate takes to close. */
const SWING = 1.4
/** The pictures between an open and a closed gate. */
const STEPS = 12
const HIGH = 44
/** Where the gate turns, above the ground. */
const PIVOT = 15

interface Gate {
  id: object
  /** Its post, in units. */
  x: number
  y: number
  /** 1 if it reaches to the east, -1 to the west, 2 to the south. */
  way: number
  long: number
  /** The crossing between the gates. */
  middle: [number, number]
  /** From 0, open, to 1, closed. */
  down: number
}

/** The gates of the level crossing, which close before a train comes. */
export class Gates {
  readonly list: Gate[]
  private readonly map: Pick<GameMap, 'season'>
  private readonly pictures = new Map<string, Canvas>()
  private blink = false
  private time = 0

  constructor(map: Pick<GameMap, 'world' | 'season'>) {
    this.map = map
    this.list = (map.world.gates ?? []).map(([x, y, way, long, cx, cy]) => ({
      id: {},
      x: x * M,
      y: y * M,
      way,
      long: long * M,
      middle: [cx * M, cy * M],
      down: 0,
    }))
  }

  /** `closed` tells whether a train is about to pass a place. */
  update(time: number, closed: (x: number, y: number) => boolean) {
    // By the clock, so that they are down in time also where the game stutters.
    const step = Math.max(0, time - this.time) / SWING
    this.time = time
    this.blink = time % 1 < 0.5
    for (const gate of this.list)
      gate.down = Math.max(
        0,
        Math.min(1, gate.down + (closed(...gate.middle) ? step : -step)),
      )
  }

  view(view: View): Item[] {
    return this.list
      .filter(
        ({ x, y, long }) =>
          x + long + 12 > view.x &&
          x - long - 12 < view.x + view.w &&
          y > view.y &&
          y - long - PIVOT - 12 < view.y + view.h,
      )
      .map((gate) => {
        const c = this.picture(gate),
          middle = (c.w - 2) / 2 + 1
        return {
          id: gate.id,
          c,
          x: gate.x - middle,
          y: gate.y - c.h + 1 + below(gate),
          base: gate.y,
        }
      })
  }

  lamps(): Lamp[] {
    return this.blink
      ? this.list
          .filter(({ down }) => down > 0)
          .map(({ x, y }) => ({ x, y: y - 24, size: 26, white: true }))
      : []
  }

  private picture({ way, long, down }: Gate) {
    const step = Math.round(down * STEPS),
      red = down > 0 && this.blink,
      snow = this.map.season === 'winter',
      name = `${way},${long},${step},${red},${snow}`
    let c = this.pictures.get(name)
    if (!c) {
      c = draw(way, long, step / STEPS, red, snow)
      this.pictures.set(name, c)
    }
    return c
  }
}

/** So far an arm to the south reaches below the foot of its post. */
const below = ({ way, long }: Pick<Gate, 'way' | 'long'>) =>
  way === 2 ? Math.max(0, long - PIVOT) + 4 : 0

function draw(
  way: number,
  long: number,
  down: number,
  red: boolean,
  snow: boolean,
) {
  const reach = long + 8,
    [c, g] = mk(
      reach * 2,
      Math.max(HIGH, long + PIVOT + 6) + below({ way, long }),
    ),
    foot = c.h - below({ way, long }),
    x = reach,
    angle = (1 - down) * Math.PI * 0.47
  if (way !== 2) arm(g, x, foot - PIVOT, way, long, angle)
  // The drive, the light and the white cross with red ends.
  R(g, x - 4, foot - 18, 8, 18, '#8a8f98')
  R(g, x - 4, foot - 18, 1, 18, '#b4bac4')
  R(g, x - 4, foot - 18, 8, 1, snow ? '#fff' : '#c4cbd6')
  R(g, x - 1, foot - 30, 2, 12, '#9aa0a8')
  disc(g, x - 0.5, foot - 24, 2.5, 2.5, '#22242c')
  disc(g, x - 0.5, foot - 24, 1.5, 1.5, red ? '#ff4a34' : '#5a2a28')
  for (let i = -5; i <= 5; i += 0.5)
    for (const s of [-1, 1])
      R(
        g,
        x + i - 1,
        foot - 34 + i * s * 0.8,
        2,
        1.5,
        Math.abs(i) > 3 ? '#d9342c' : '#fffbea',
      )
  // It hangs in front of its post.
  if (way === 2) arm(g, x, foot - PIVOT, way, long, angle)
  return outline(c, '#2f2220')
}

function arm(
  g: Ctx,
  x: number,
  y: number,
  way: number,
  long: number,
  angle: number,
) {
  const south = way === 2,
    u = south ? 0 : Math.cos(angle) * way,
    v = (south ? Math.cos(angle) : 0) - Math.sin(angle)
  for (let t = 0; t < long; t += 0.25)
    R(
      g,
      Math.round((x + u * t - 1) * 2) / 2,
      Math.round((y + v * t - 1) * 2) / 2,
      2.5,
      2.5,
      Math.floor(t / 7) % 2 ? '#fffbea' : '#d9342c',
    )
}
