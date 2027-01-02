import { type Canvas, hash, raw } from '../map/art'
import { type GameMap, type Item, M } from '../map/map'
import { paintFromAbove } from '../vehicles/model'
import type { Tones } from '../vehicles/model'
import { model } from '../vehicles/parts'
import { Pixels } from './pixels'
import { type Drawn, reed } from './things'

const { abs, hypot, max, sqrt } = Math

/** Where the submarine lies, in metres: in the reeds on the west side of the island. */
export const HIDEOUT = { x: 1660.5, y: 1903 }

const TONES: Record<string, Tones> = {
  brass: ['#eebd5c', '#dca245', '#9a6030'],
  rim: ['#fff0b8', '#e0a848', '#8a5228'],
  patina: ['#8cc8a8', '#5fae94', '#3f7a68'],
  red: ['#d8604a', '#a33b2b', '#742820'],
  dark: ['#4a3430', '#3a2622', '#2a1a18'],
  glow: ['#fff3b8', '#ffe07a', '#f2b84a'],
  steel: ['#e4e7ec', '#b9bec8', '#747a88'],
  snow: ['#ffffff', '#eef5fb', '#c4d6e6'],
  dome: ['#d8f6fa', '#9adcea', '#66b4cc'],
}

/** Its shape from above, in units; `sink` is how much of it is below the water. */
const shape =
  (sink: number, open: boolean, snow = false) =>
  (x: number, y: number, up: number) => {
    const z = up + sink,
      b = abs(y),
      wide = 10.5,
      middle = 1,
      r =
        x < -4
          ? 2 + (wide - 2) * sqrt(max(0, 1 - ((-4 - x) / 23) ** 2))
          : x < 15
            ? wide
            : wide * sqrt(max(0, 1 - ((x - 15) / 10) ** 2))
    // The periscope
    if (x > 4 && x < 5.4 && abs(y - 4) < 0.8 && z > 10 && z < 27) return 'steel'
    if (x > 4 && x < 8.5 && abs(y - 4) < 1 && z >= 25.5 && z < 27.4)
      return x > 7.8 ? 'dome' : 'steel'
    // The tower with its hatch
    const t = hypot(x + 2, y)
    if (t < 7.2 && z > 8 && z < 19) {
      if (open && t < 5 && z > 11) return undefined
      if (snow && !open && t < 6.2 && z > 17) return 'snow'
      if (z > 17.8) return 'rim'
      if (open && t < 5.6) return 'dark'
      return abs(z - 14.5) < 2 && (b < 2 || abs(x + 2) < 2) ? 'glow' : 'brass'
    }
    if (
      open &&
      x > -10.4 &&
      x < -9 &&
      z > 18 &&
      z < 27 &&
      hypot(y, z - 22.5) < 5
    )
      return 'rim'
    // Rudder and fins
    if (
      x < -18 &&
      x > -29 &&
      ((b < 1 && abs(z - middle) < 9 + (x + 18) * 0.1) ||
        (abs(z - middle) < 1 && b < 9))
    )
      return 'red'
    if (x < -27 || x > 25 || hypot(y, z - middle) > r) return undefined
    if (x > 11 && z > 3)
      return [11.5, 17, 22].some((q) => abs(x - q) < 0.8) || b < 0.7
        ? 'rim'
        : 'dome'
    if ([-18, -10, 8].some((q) => abs(x - q) < 0.6)) return 'rim'
    if (abs(z - middle) < 1.4) return 'red'
    return hypot((x + 14) / 1.5, y - 5) < 2.6 ||
      hypot((x - 5) / 1.6, y + 6) < 2.2 ||
      hypot((x + 22) / 1.3, y + 1) < 1.8
      ? 'patina'
      : 'brass'
  }

const HEADING = 31
/** So deep it lies when only the periscope looks out. */
const DOWN = 19
/** In winter it does not hide so deep: its tower looks out of the ice. */
const FROZEN = 10
/** It comes up in so many pictures. */
const STEPS = 7

const sized = (c: Canvas): Canvas =>
  Object.assign(c, { w: c.width / 2, h: c.height / 2 })

/** Its shadow in the water, as long as it is down. */
function shadow() {
  const p = new Pixels(124, 62)
  p.disc(
    62,
    31,
    58,
    (x, y) => (hash(x, y, 3) < 0.9 ? '#123a50' : undefined),
    22,
  )
  const [c, g] = raw(124, 62)
  g.globalAlpha = 0.4
  g.drawImage(p.canvas(), 0, 0)
  return sized(c)
}

/** Rings around what looks out of the water. */
function ripple(r: number, turn: number) {
  const size = Math.ceil(r * 2.2) + 8,
    p = new Pixels(size, size >> 1)
  for (const k of [0.72 + turn * 0.05, 0.9 + turn * 0.05])
    for (let a = 0; a < 360; a += 1) {
      if ((a + turn * 9) % 24 > 15) continue
      const t = (a / 180) * Math.PI
      p.set(
        size / 2 + Math.cos(t) * r * k,
        size / 4 + Math.sin(t) * r * k * 0.45,
        k < 0.9 ? '#e8f8fc' : '#a8d4e4',
      )
    }
  return sized(p.canvas())
}

/** Half the width and height of the hole in the ice, in units. */
const HOLE = { a: 31, b: 19 }

/** The small hole that stays open in the ice, with broken floes around it. */
function hole() {
  const a = HOLE.a * 2,
    b = HOLE.b * 2,
    w = a * 2 + 36,
    h = b * 2 + 28,
    p = new Pixels(w, h)
  const edge = (x: number, y: number) =>
    hypot(x / a, y / b) + (hash((x + 200) >> 3, (y + 200) >> 3, 5) - 0.5) * 0.14
  p.disc(
    w / 2,
    h / 2,
    w / 2 - 1,
    (x, y) => {
      const d = edge(x, y)
      // Slush and snow pushed up around the hole
      if (d > 1.17) return undefined
      if (d > 1.1) return '#c4dbe8'
      if (d > 0.97) return '#f8fcff'
      // The ice is thick, which shows at the far side.
      if (y < 0 && edge(x, y - 7) > 0.97)
        return edge(x, y - 4) > 0.97 ? '#a4d0e2' : '#6ba6c0'
      if (d > 0.9) return '#3f86a0'
      return (y + 60) % 13 === (x >> 5) % 13 ? '#3f86a0' : '#20566f'
    },
    h / 2 - 1,
  )
  for (const [x, y, r] of FLOES) {
    p.disc(w / 2 + x, h / 2 + y + 2, r, () => '#7fb4cc', r * 0.5)
    p.disc(w / 2 + x, h / 2 + y, r, () => '#eef7fb', r * 0.5)
  }
  return sized(p.canvas())
}

/** Pieces of ice that swim in the hole: where, in pixels from its middle, and how large. */
const FLOES: readonly (readonly [number, number, number])[] = [
  [-46, 5, 7],
  [-36, 16, 4],
  [44, 14, 8],
  [29, 23, 4],
  [48, -4, 4],
]

interface Man {
  x: number
  y: number
}

/** The submarine hidden in the lake, seen from above. */
export class Hideout {
  readonly x = HIDEOUT.x * M
  readonly y = HIDEOUT.y * M
  /** Is there a lake with an island on this map? */
  private readonly there: boolean
  private readonly pictures = new Map<string, Canvas>()
  private readonly ids = new Map<string, object>()
  /** From 0, hidden, to 1, up with an open hatch. */
  private up = 0
  private wanted = false
  /** Does somebody stand beside it? Then the hatch is open in winter too. */
  private near = false

  constructor(map: Pick<GameMap, 'ice' | 'swimmable'>) {
    this.there = map.ice(this.x, this.y) || map.swimmable(this.x, this.y)
  }

  private reaches(man: Man, far: number) {
    return this.there && hypot(man.x - this.x, (man.y - this.y) * 1.3) < far
  }

  /** What can be done here; from a boat one reaches it from further away. */
  deeds(
    man: Man,
    boat: boolean,
    winter: boolean,
    enter: () => void,
    rise: () => void,
  ) {
    if (!this.reaches(man, boat ? 84 : 62)) return []
    if (winter || this.up >= 1) return [{ label: 'Einsteigen', run: enter }]
    if (this.wanted) return []
    return [
      {
        label: 'Auftauchen',
        run: () => {
          this.wanted = true
          rise()
        },
      },
    ]
  }

  /** Nobody on foot walks over the hole in the ice, or swims through the submarine. */
  private keepOff(man: Man, winter: boolean) {
    const [a, b] = winter ? [HOLE.a + 6, HOLE.b + 5] : [37, 20],
      dx = man.x - this.x,
      dy = man.y - this.y,
      part = hypot(dx / a, dy / b)
    if (part >= 1) return
    // In the very middle any way out will do.
    man.x = this.x + (part ? dx / part : -a)
    man.y = this.y + (part ? dy / part : 0)
  }

  update(seconds: number, man: Man, afoot: boolean, winter: boolean) {
    if (this.there && afoot && (winter || this.up > 0.3))
      this.keepOff(man, winter)
    this.near = this.reaches(man, 62)
    if (this.wanted && !this.reaches(man, 260)) this.wanted = false
    this.up = max(
      0,
      Math.min(1, this.up + (this.wanted ? seconds : -seconds) / 1.6),
    )
  }

  private once(name: string, make: () => Canvas) {
    let c = this.pictures.get(name)
    if (!c) this.pictures.set(name, (c = make()))
    return c
  }

  private item(name: string, c: Canvas, x: number, y: number, base: number) {
    let id = this.ids.get(name)
    if (!id) this.ids.set(name, (id = {}))
    return { id, c, x, y, base }
  }

  items(
    view: { x: number; y: number; w: number; h: number },
    time: number,
    winter: boolean,
    snow: boolean,
  ): Item[] {
    const { x, y } = this
    if (
      !this.there ||
      x + 90 < view.x ||
      x - 90 > view.x + view.w ||
      y + 60 < view.y ||
      y - 70 > view.y + view.h
    )
      return []
    const all: Item[] = [],
      step = Math.round(this.up * STEPS),
      turn = Math.floor(time * 2) % 4,
      wide = winter ? 38 : step > 2 ? 70 : 16,
      flat = (name: string, c: Canvas, base: number) =>
        all.push(this.item(name, c, x - c.w / 2, y - c.h / 2, base))
    if (winter) flat('hole', this.once('hole', hole), -0.4)
    else if (step < STEPS) flat('shadow', this.once('shadow', shadow), -0.35)
    flat(
      'ripple',
      this.once(`ripple${wide}${turn}`, () => ripple(wide, turn)),
      -0.3,
    )
    const deep = winter ? FROZEN : Math.round(DOWN * (1 - step / STEPS)),
      open = winter ? this.near : step === STEPS,
      name = `sub${deep}${open}${snow}`
    let sub = this.painted.get(name)
    if (!sub) {
      const { canvas, dx, dy } = paintFromAbove(
        model(62, 24, 30, shape(deep, open, snow)),
        HEADING,
        TONES,
      )
      this.painted.set(name, (sub = { canvas, dx, dy }))
    }
    all.push(this.item('sub', sub.canvas, x - sub.dx, y - sub.dy, y + 4))
    for (const [n, [u, v, high]] of REEDS.entries()) {
      const it = this.reed(high, n % 3, winter)
      all.push(
        this.item(`reed${n}`, it.c, x + u - it.x / 2, y + v - it.y / 2, y + v),
      )
    }
    return all
  }

  private readonly painted = new Map<
    string,
    { canvas: Canvas; dx: number; dy: number }
  >()
  private readonly reeds = new Map<string, Drawn>()
  private reed(high: number, s: number, winter: boolean) {
    const name = `${high}${s}${winter}`
    let it = this.reeds.get(name)
    if (!it) {
      it = reed(high, s, winter)
      sized(it.c)
      this.reeds.set(name, it)
    }
    return it
  }
}

/** Reeds around it: where they stand, in units from the middle, and how high they are. */
const REEDS: readonly (readonly [number, number, number])[] = [
  [-38, -12, 34],
  [-33, -14, 40],
  [-35, -9, 30],
  [30, -17, 42],
  [35, -15, 34],
  [39, -18, 38],
  [36, 15, 36],
  [41, 17, 42],
  [32, 18, 32],
  [-20, 21, 34],
  [-15, 23, 40],
  [-25, 22, 30],
]
