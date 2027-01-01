import type { Lamp } from './darkness'

/** Draws a filled square with its middle at (x, y), in units of the map. */
export type Brush = (
  x: number,
  y: number,
  size: number,
  colour: number,
  alpha: number,
) => void

export interface Area {
  x: number
  y: number
  w: number
  h: number
}

interface Rocket {
  /** Where it bursts, and how far to the left of that it starts. */
  x: number
  lean: number
  /** Where it starts and where it bursts. */
  from: number
  to: number
  age: number
  size: number
  colour: number
  second: number
  kind: 'ball' | 'ring' | 'willow'
  /** Turns the sparks, so that no two bursts look the same. */
  turn: number
  /** Did somebody in the village send it up? */
  own?: true
}

const COLOURS = [0xff5a47, 0xffd23c, 0x7ee06a, 0x6aa8ff, 0xf08ae0, 0xffffff]
const GOLD = 0xffc65a
/** Seconds up into the sky and seconds of sparks. */
const RISE = 0.9,
  GLOW = 2.1
const MOST = 40

/** How far up a rocket is, from 0 to 1. */
const climb = (age: number) => 1 - (1 - age / RISE) ** 2

/** Where a rocket is on its way up. */
const placeAt = ({ x, lean, from, to }: Rocket, age: number) => ({
  x: x - lean * (1 - climb(age)),
  y: from + (to - from) * climb(age),
})

/** The rockets over the village: some start somewhere in view, others at a place. */
export class Fireworks {
  private rockets: Rocket[] = []
  private due = 0
  private readonly random: () => number
  private readonly heard: (what: 'rocket' | 'bang', x: number) => void

  /** `heard` is told where a rocket starts and where it bursts. */
  constructor(
    random: () => number = Math.random,
    heard: (what: 'rocket' | 'bang', x: number) => void = () => {},
  ) {
    this.random = random
    this.heard = heard
  }

  /** Lets `seconds` pass and starts `rate` rockets per second over `view`. */
  update(seconds: number, view: Area, rate: number) {
    for (const r of this.rockets) {
      const rising = r.age < RISE
      r.age += seconds
      if (rising && r.age >= RISE) this.heard('bang', r.x)
    }
    this.rockets = this.rockets.filter((r) => r.age < RISE + GLOW)
    this.due += seconds * rate * 2 * this.random()
    for (; this.due >= 1; this.due--)
      if (this.rockets.length < MOST) this.start(view)
  }

  /** A player sends one up from (x, y), so high that it stays in view. */
  launch(x: number, y: number, view: Area) {
    const rise = Math.min(140, view.h * 0.32)
    this.begin(x, y, y - rise * (0.85 + this.random() * 0.15), true)
  }

  /** A group lights one at (x, y). It does not matter if it bursts out of view. */
  light(x: number, y: number) {
    if (this.rockets.length >= MOST) return
    const { random } = this
    this.begin(x, y, y - 85 - random() * 75, true, (random() - 0.5) * 70)
  }

  /** The light of the rockets that rose in the village. */
  lamps(): Lamp[] {
    return this.rockets.flatMap((rocket) => {
      const { x, to, age, own } = rocket
      if (!own) return []
      if (age < RISE) return [{ ...placeAt(rocket, age), size: 50 }]
      const left = 1 - (age - RISE) / (GLOW * 0.72)
      return left > 0 ? [{ x, y: to, size: 170, strength: left }] : []
    })
  }

  private start(view: Area) {
    const { random } = this,
      to = view.y + view.h * (0.12 + random() * 0.55)
    this.begin(
      view.x + view.w * (0.06 + random() * 0.88),
      to + 90 + random() * 50,
      to,
    )
  }

  private begin(x: number, from: number, to: number, own?: true, lean = 0) {
    const { random } = this,
      pick = () => COLOURS[Math.floor(random() * COLOURS.length)],
      kind = (['ball', 'ball', 'ring', 'willow'] as const)[
        Math.floor(random() * 4)
      ]
    this.rockets.push({
      x: x + lean,
      lean,
      from,
      to,
      age: 0,
      size: (own ? 48 : 34) + random() * 26,
      colour: kind === 'willow' ? GOLD : pick(),
      second: pick(),
      kind,
      turn: random() * 6.28,
      own,
    })
    this.heard('rocket', x)
  }

  draw(brush: Brush) {
    for (const r of this.rockets)
      if (r.age < RISE) this.drawRise(r, brush)
      else this.drawBurst(r, brush)
  }

  private drawRise(r: Rocket, brush: Brush) {
    for (let i = 0; i < 12; i++) {
      const age = r.age - i * 0.025 * RISE
      if (age < 0) break
      const { x, y } = placeAt(r, age)
      brush(
        x + Math.sin(i * 2.4) * i * 0.12,
        y,
        i ? 1.5 : 2.5,
        i < 3 ? 0xfff3c4 : GOLD,
        1 - i / 12,
      )
    }
  }

  private drawBurst(r: Rocket, brush: Brush) {
    const t = r.age - RISE,
      long = r.kind === 'willow' ? GLOW : GLOW * 0.72,
      fade = 1 - t / long
    if (fade <= 0) return
    const rings = r.kind === 'ring' ? [1, 0.45] : [1, 0.76, 0.52, 0.28]
    rings.forEach((ring, k) => {
      const n = Math.round(8 + ring * 20)
      for (let i = 0; i < n; i++) {
        const a = r.turn + k * 0.7 + (i / n) * Math.PI * 2
        // Each spark pulls a short tail behind it.
        for (let tail = 0; tail < 4; tail++) {
          const s = t - tail * 0.05
          if (s < 0) break
          const reach = r.size * ring * (1 - Math.exp(-3.2 * s)),
            fall = (r.kind === 'willow' ? 11 : 6) * s * s
          // Sparks flicker before they go out.
          if (fade < 0.45 && (i * 7 + Math.floor(t * 14)) % 3 === 0) continue
          brush(
            r.x + Math.cos(a) * reach,
            r.to + Math.sin(a) * reach + fall,
            tail ? 1.5 : 2.5,
            t < 0.12 ? 0xffffff : k % 2 ? r.second : r.colour,
            Math.min(1, fade * 1.6) * (1 - tail * 0.24),
          )
        }
      }
    })
  }
}
