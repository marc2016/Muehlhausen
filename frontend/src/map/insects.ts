import { ofYear, type SeasonName, type YearSeason } from './art'
import { M } from './map'
import type { View } from './life'

// Butterflies, bees and dragonflies near the player, and what drifts through the air.
// They are so small that they are drawn as a few points instead of pictures.

interface Point {
  x: number
  y: number
}
const NAMES = ['butterfly', 'bee', 'dragonfly', 'firefly'] as const
export type InsectName = (typeof NAMES)[number]

interface Insect extends Point {
  name: InsectName
  colours: readonly [string, string]
  /** Where it flies to, and how long it stays there. */
  goal: Point
  rest: number
  height: number
  time: number
}
interface Speck extends Point {
  colour: string
  time: number
  speed: number
}

/** Native butterflies: brimstone, cabbage white, common blue, peacock, orange-tip. */
const WINGS = {
  brimstone: ['#f4ea4a', '#d8c828'],
  white: ['#ffffff', '#d5dbe2'],
  blue: ['#7f9cf4', '#4f6cd0'],
  peacock: ['#c8401f', '#3a2a5a'],
  tip: ['#ffffff', '#f59a24'],
} as const
/** Which of them fly in a season; fireflies at night, the others by day. */
const FLYING: Record<
  YearSeason,
  { wings: (keyof typeof WINGS)[]; share: Record<InsectName, number> }
> = {
  fruehling: {
    wings: ['brimstone', 'brimstone', 'tip', 'white', 'peacock'],
    share: { butterfly: 10, bee: 7, dragonfly: 0, firefly: 0 },
  },
  sommer: {
    wings: ['white', 'white', 'blue', 'blue', 'peacock', 'brimstone'],
    share: { butterfly: 14, bee: 9, dragonfly: 6, firefly: 16 },
  },
  herbst: {
    wings: ['peacock', 'white'],
    share: { butterfly: 2, bee: 2, dragonfly: 1, firefly: 0 },
  },
  winter: {
    wings: [],
    share: { butterfly: 0, bee: 0, dragonfly: 0, firefly: 0 },
  },
}
/** Dandelion seeds in spring and summer, leaves in autumn; snow falls elsewhere. */
const DRIFT: Record<
  YearSeason,
  { count: number; colours: string[]; fall: number }
> = {
  fruehling: { count: 10, colours: ['#ffffff', '#ffe0ea', '#f6b6cb'], fall: 5 },
  sommer: { count: 6, colours: ['#ffffff', '#fffbe0'], fall: 2 },
  herbst: { count: 14, colours: ['#ea8429', '#c9561f', '#edb93b'], fall: 13 },
  winter: { count: 0, colours: [], fall: 0 },
}

export type Dot = (
  x: number,
  y: number,
  w: number,
  h: number,
  colour: number,
  alpha: number,
) => void

/** What the insects look for. */
export interface Places {
  flowers: readonly Point[]
  /** Points at the water in view. */
  water: readonly Point[]
}

export class Insects {
  insects: Insect[] = []
  specks: Speck[] = []
  private readonly random: () => number

  constructor(random: () => number = Math.random) {
    this.random = random
  }

  update(
    seconds: number,
    season: SeasonName,
    view: View,
    places: Places,
    man: Point,
    dark = false,
  ) {
    const { share } = FLYING[ofYear(season)],
      { insects } = this,
      flies = (name: InsectName) =>
        (name === 'firefly') === dark ? share[name] : 0
    this.insects = insects.filter(
      (i) =>
        flies(i.name) > 0 &&
        i.x > view.x - 60 &&
        i.x < view.x + view.w + 60 &&
        i.y > view.y - 60 &&
        i.y < view.y + view.h + 60,
    )
    for (const name of NAMES) {
      const spots = name === 'dragonfly' ? places.water : places.flowers,
        // A single flower does not draw a crowd.
        wanted = Math.min(flies(name), Math.ceil(spots.length / 5)),
        there = this.insects.filter((i) => i.name === name).length
      if (there < wanted)
        this.insects.push(this.insect(name, season, this.pick(spots)))
    }
    for (const i of this.insects)
      this.fly(
        i,
        seconds,
        i.name === 'dragonfly' ? places.water : places.flowers,
        man,
      )
    this.drift(seconds, season, view)
  }

  /** Takes a butterfly or dragonfly near this point out of the air and names it. */
  catch(x: number, y: number, reach: number) {
    const n = this.insects.findIndex(
      (i) =>
        i.name !== 'bee' && Math.hypot(i.x - x, i.y - i.height - y) < reach,
    )
    if (n < 0) return null
    const [{ name, colours }] = this.insects.splice(n, 1)
    if (name === 'dragonfly') return name
    return (Object.keys(WINGS) as (keyof typeof WINGS)[]).find(
      (wings) => WINGS[wings] === colours,
    )!
  }

  private pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length)]
  }

  private insect(name: InsectName, season: SeasonName, at: Point): Insect {
    const { random } = this
    return {
      name,
      colours:
        name === 'butterfly'
          ? WINGS[this.pick(FLYING[ofYear(season)].wings)]
          : name === 'bee'
            ? ['#f0b428', '#3a2a1c']
            : name === 'firefly'
              ? ['#e8ff7a', '#9ae84a']
              : this.pick([
                  ['#3fb0e8', '#1f5a9c'],
                  ['#58c47a', '#1f6a4a'],
                ] as const),
      x: at.x + (random() - 0.5) * 20,
      y: at.y + (random() - 0.5) * 20,
      goal: at,
      rest: 0,
      height: 8,
      time: random() * 9,
    }
  }

  private fly(i: Insect, seconds: number, spots: readonly Point[], man: Point) {
    i.time += seconds
    const dx = i.goal.x - i.x,
      dy = i.goal.y - i.y,
      far = Math.hypot(dx, dy),
      scared = i.name !== 'bee' && Math.hypot(man.x - i.x, man.y - i.y) < 14
    if (far < 2 && !scared) {
      i.height += (4 - i.height) * Math.min(1, seconds * 5)
      i.rest -= seconds
      if (i.rest > 0) return
    }
    if (far < 2 || scared) {
      // Mostly to a flower nearby, so that it does not cross the whole view.
      const near = spots.filter(
          (s) => Math.hypot(s.x - i.x, s.y - i.y) < 9 * M,
        ),
        to = near.length ? this.pick(near) : { x: i.x + 30, y: i.y - 20 }
      if (far < 2 || i.rest <= 0) i.goal = to
      i.rest =
        i.name === 'dragonfly' ? 0.4 + this.random() : 1 + this.random() * 4
    }
    const speed = { butterfly: 20, bee: 34, dragonfly: 75, firefly: 9 }[i.name],
      // Butterflies flutter, dragonflies fly straight.
      stray = i.name === 'dragonfly' ? 0 : i.name === 'bee' ? 12 : 22,
      way = Math.min(
        1,
        (speed * seconds) / (Math.hypot(i.goal.x - i.x, i.goal.y - i.y) || 1),
      )
    i.x += (i.goal.x - i.x) * way + Math.sin(i.time * 5.3) * stray * seconds
    i.y += (i.goal.y - i.y) * way + Math.cos(i.time * 4.1) * stray * seconds
    i.height +=
      (9 + Math.sin(i.time * 6) * 4 - i.height) * Math.min(1, seconds * 4)
  }

  private drift(seconds: number, season: SeasonName, view: View) {
    const { count, colours, fall } = DRIFT[ofYear(season)],
      { random } = this,
      // As many for the same area, whatever the size of the view
      wanted = Math.min(60, Math.round((count * view.w * view.h) / 80_000))
    if (this.specks.some((s) => !colours.includes(s.colour))) this.specks = []
    this.specks.length = Math.min(this.specks.length, wanted)
    while (this.specks.length < wanted)
      this.specks.push({
        x: view.x + random() * view.w,
        y: view.y + random() * view.h,
        colour: this.pick(colours),
        time: random() * 9,
        speed: 0.7 + random() * 0.6,
      })
    for (const s of this.specks) {
      s.time += seconds
      s.x += (8 + Math.sin(s.time * 1.3) * 9) * s.speed * seconds
      s.y += (fall + Math.cos(s.time * 1.9) * 5) * s.speed * seconds
      // Out on one side, in on the other
      s.x = view.x + ((((s.x - view.x) % view.w) + view.w) % view.w)
      s.y = view.y + ((((s.y - view.y) % view.h) + view.h) % view.h)
    }
  }

  /** `glow` draws what shines, above the darkness. */
  draw(dot: Dot, glow: Dot = dot) {
    const paint = (
      x: number,
      y: number,
      w: number,
      h: number,
      c: string,
      alpha = 1,
    ) => dot(x, y, w, h, parseInt(c.slice(1), 16), alpha)
    for (const s of this.specks)
      paint(s.x, s.y, Math.sin(s.time * 3) > 0 ? 1.5 : 1, 1, s.colour, 0.9)
    for (const { name, colours, x, y: ground, height, time } of this.insects) {
      const y = ground - height,
        [a, b] = colours
      if (name === 'firefly') {
        // It lights up slowly and goes out again.
        const light = Math.max(0, Math.sin(time * 1.9)) ** 0.6
        if (light < 0.05) continue
        const [halo, core] = [b, a].map((c) => parseInt(c.slice(1), 16))
        glow(x - 2.5, y - 1.5, 6, 4, halo, light * 0.16)
        glow(x - 1.5, y - 2.5, 4, 6, halo, light * 0.16)
        glow(x - 0.5, y - 0.5, 2, 2, halo, light * 0.5)
        glow(x, y, 1, 1, core, light)
        continue
      }
      paint(x - 1, ground, 2, 0.5, '#1a2040', 0.25)
      if (name === 'butterfly') {
        // The wings open and close, slowly while it sits.
        const open = Math.sin(time * (height < 5 ? 4 : 22)) > -0.2
        if (open) {
          paint(x - 2.5, y - 1.5, 2.5, 2, a)
          paint(x + 0.5, y - 1.5, 2.5, 2, a)
          paint(x - 2, y + 0.5, 2, 1.5, b)
          paint(x + 0.5, y + 0.5, 2, 1.5, b)
        } else {
          paint(x - 1, y - 2, 1, 3, a)
          paint(x + 0.5, y - 2, 1, 3, b)
        }
        paint(x, y - 1, 0.5, 2.5, '#2b1a24')
      } else if (name === 'bee') {
        paint(x - 1, y, 2, 1, a)
        paint(x, y, 0.5, 1, b)
        paint(
          x - 0.5,
          y - 1,
          1.5,
          1,
          '#ffffff',
          Math.sin(time * 60) > 0 ? 0.75 : 0.35,
        )
      } else {
        paint(x - 2, y, 4.5, 0.5, a)
        paint(x + 1.5, y - 0.5, 1, 1.5, b)
        const wing = Math.sin(time * 50) > 0 ? 0.8 : 0.45
        paint(x, y - 2, 0.5, 2, '#eaf7fb', wing)
        paint(x + 1, y - 2, 0.5, 2, '#eaf7fb', wing)
        paint(x, y + 0.5, 0.5, 1.5, '#eaf7fb', wing)
        paint(x + 1, y + 0.5, 0.5, 1.5, '#eaf7fb', wing)
      }
    }
  }
}
