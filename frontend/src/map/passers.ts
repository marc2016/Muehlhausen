import type { Look, SeasonName } from './art'
import { Creature } from './creatures'
import { type GameMap, M } from './map'
import { fits, type Walker, walk } from './player'
import { pose } from './poses'
import { sheltered, type Umbrella, UMBRELLAS } from './umbrella'
import { dressed } from './wardrobe'
import type { Weather } from './weather'

/** Invented people; none of them is a resident of the village. */
export const PEOPLE: Look[] = [
  {
    skin: '#f2c39c',
    hair: '#d9d6d0',
    hl: '#f4f2ee',
    shirt: '#5f7f9f',
    pants: '#6a5a48',
    shoe: '#3a2a20',
    hat: '#7a6a50',
  },
  {
    skin: '#f0b48a',
    hair: '#c98a3a',
    hl: '#e8b45e',
    shirt: '#3f9a6a',
    pants: '#35405a',
    shoe: '#e8e4da',
    long: true,
  },
  {
    skin: '#8a5a3a',
    hair: '#241a1c',
    hl: '#4a3a3c',
    shirt: '#e8c23a',
    pants: '#3a3f4a',
    shoe: '#b03a2a',
  },
  {
    skin: '#f2b88c',
    hair: '#4a2c1c',
    hl: '#6e4630',
    shirt: '#39507a',
    pants: '#4a4a52',
    shoe: '#2a2420',
    beard: true,
  },
  {
    skin: '#e8b08a',
    hair: '#a8402a',
    hl: '#d0644a',
    shirt: '#8a5aa8',
    pants: '#3a4a6a',
    shoe: '#5a3420',
    long: true,
    scarf: '#f0e4c8',
  },
  {
    skin: '#c98a5e',
    hair: '#1f1a20',
    hl: '#4a4450',
    shirt: '#d05a3a',
    pants: '#5a4a3a',
    shoe: '#2a2420',
    beard: true,
    hat: '#2f5a4a',
  },
  {
    skin: '#f6cba6',
    hair: '#b9b4ac',
    hl: '#dcd8d0',
    shirt: '#c8708a',
    pants: '#5a5468',
    shoe: '#4a3a34',
    apron: true,
  },
]
const WARNINGS = ['Hömma!', 'Vorsicht!', 'Ey, langsam!']
const GREETINGS = [
  'Moin!',
  'Tach!',
  'Hallo!',
  'Guten Tag!',
  'Glück auf!',
  'Na, wie isset?',
  'Schön hier, ne?',
]
const WET_GREETINGS = [
  'So ein Sauwetter!',
  'Regnet wie aus Eimern!',
  'Moin, Schirm vergessen?',
  'Gut für den Garten!',
]
const STORMY_GREETINGS = ['Schnell nach Hause!', 'Hömma, dat donnert!']

/** What the passers-by notice of the time of year and the weather. */
export type Air = Pick<Weather, 'rain' | 'snow' | 'storm' | 'grey'> & {
  season: SeasonName
}
export const FAIR: Air = {
  season: 'sommer',
  rain: 0,
  snow: 0,
  storm: 0,
  grey: 0,
}

/** A point of the net of streets, in units. */
export interface Corner {
  x: number
  y: number
  /** People go here: there is a house nearby and it is not at the rim of the map. */
  lively: boolean
  next: Corner[]
}

/** Joins the centre lines of the streets; lines that meet share a point. */
export function corners(map: GameMap): Corner[] {
  const net = new Map<string, Corner>(),
    houses = map.world.buildings.filter((b) => b.form === 'haus'),
    corner = ([x, y]: [number, number]) => {
      const key = `${x},${y}`
      let c = net.get(key)
      if (!c) {
        const inside = Math.min(x, y, map.W - x, map.H - y) > 10
        c = {
          x: x * M,
          y: y * M,
          lively:
            inside &&
            houses.some(
              (b) => Math.hypot(b.x + b.w / 2 - x, b.y + b.h / 2 - y) < 35,
            ),
          next: [],
        }
        net.set(key, c)
      }
      return c
    }
  for (const lines of Object.values(map.world.streets))
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const a = corner(line[i - 1]),
          b = corner(line[i])
        if (a === b || a.next.includes(b)) continue
        a.next.push(b)
        b.next.push(a)
      }
  return [...net.values()]
}

/**
 * Where to walk beside a point of the centre line, to the right of the direction
 * (u, v): in the middle of the pavement, or at the edge of a street without one.
 */
export function beside(
  map: GameMap,
  x: number,
  y: number,
  u: number,
  v: number,
) {
  let edge = 0
  for (let far = 0; far < 9 * M; far += 2) {
    const a = x - v * far,
      b = y + u * far,
      road = map.edge(1, a, b)
    if (road < -7) edge = far
    if (road > 6 && map.walk(a, b) < -2 && fits(map, a, b))
      return { x: a, y: b }
    if (road > 14) break
  }
  return { x: x - v * edge, y: y + u * edge }
}

/** Someone who walks along the streets and greets the player. */
export class Passer extends Creature {
  override girth = 9
  readonly person: number
  /** The way from one corner to the next, and how far along it the goal is. */
  private from: Corner
  private to: Corner
  private along = 0
  private goal!: { x: number; y: number }
  private stuck = 0
  /** Seconds left of going around something, and to which side. */
  private dodge = 0
  private hand = 1
  private pause = 0
  /** Seconds until this one greets again. */
  private shy = 0
  private readonly sky: Air
  /** Put on before leaving the house, so it stays on after the rain. */
  private readonly raincoat: boolean
  /** Not everybody has one along. */
  private readonly umbrella: Umbrella | null
  /** Some open their umbrella at the first drops, others later. */
  private readonly patience: number
  /** The storm turns this one's umbrella inside out. */
  private readonly unlucky: boolean

  constructor(
    map: GameMap,
    random: () => number,
    from: Corner,
    to: Corner,
    person: number,
    air: Air = FAIR,
  ) {
    super(map, random, 0, 0)
    this.from = from
    this.to = to
    this.person = person
    this.sky = air
    // Dark clouds are a warning too.
    this.raincoat = (air.rain > 0 || air.grey > 0.4) && random() < 0.35
    this.umbrella =
      !this.raincoat && random() < 0.8
        ? UMBRELLAS[Math.floor(random() * UMBRELLAS.length)]
        : null
    this.patience = 0.02 + 0.35 * random()
    this.unlucky = random() < 0.4
    this.advance()
    this.x = this.goal.x
    this.y = this.goal.y
  }

  /** Begins somewhere on the way, with a word to the player. */
  start({ x, y }: { x: number; y: number }, words: string) {
    const { from, to } = this,
      long = Math.hypot(to.x - from.x, to.y - from.y) || 1,
      along =
        ((x - from.x) * (to.x - from.x) + (y - from.y) * (to.y - from.y)) / long
    this.along = Math.max(0, Math.min(long, along))
    this.advance()
    Object.assign(this, { x, y })
    this.say(words, 3)
    this.pause = 1.6
    this.shy = 25
  }

  /** In the snow everybody dresses warmly, also when an admin made it snow in July. */
  private get clothes(): SeasonName {
    return this.sky.snow > 0.2 ? 'winter' : this.sky.season
  }

  /** How the umbrella is held, if it is open. */
  private get shelter() {
    const { sky, umbrella, patience, unlucky } = this
    if (!umbrella || sky.rain <= patience) return ''
    return unlucky && sky.storm > 0.6 ? 'blown' : 'open'
  }

  look() {
    const { person, side, frame, clothes, raincoat, shelter, umbrella } = this
    return `person${person}${side}${frame}${clothes}${raincoat}${shelter && shelter + umbrella}`
  }
  draw() {
    const { shelter, side, frame } = this,
      look = dressed(
        PEOPLE[this.person],
        this.person,
        this.clothes,
        this.raincoat,
      )
    return shelter
      ? sheltered(look, side, frame, this.umbrella!, shelter === 'blown')
      : pose(look, side, frame)
  }

  private greeting() {
    const { rain, storm } = this.sky,
      list =
        storm > 0.5 ? STORMY_GREETINGS : rain > 0.4 ? WET_GREETINGS : GREETINGS
    return list[Math.floor(this.random() * list.length)]
  }

  protected override startled() {
    if (this.words) return
    this.say(WARNINGS[Math.floor(this.random() * WARNINGS.length)], 2)
  }

  protected live(seconds: number, man: Walker) {
    this.shy -= seconds
    this.pause -= seconds
    const far = this.distance(man)
    if (far < 3.5 * M && this.shy <= 0) {
      this.say(this.greeting(), 2.5)
      this.pause = 2.5
      this.shy = 25
    }
    if (this.pause > 0) {
      this.step = 0
      if (far > 1) this.turn(man.x - this.x, man.y - this.y)
      return
    }
    const dx = this.goal.x - this.x,
      dy = this.goal.y - this.y,
      left = Math.hypot(dx, dy)
    if (left < 6) return this.advance()
    const { x, y, step } = this,
      u = dx / left,
      v = dy / left
    // Around an obstacle: half ahead, half to one side.
    this.dodge -= seconds
    const aside = this.dodge > 0 ? this.hand : 0,
      ahead = aside ? 0.6 : 1
    // Less than half as fast as the player, with steps to match. In a storm they run.
    const pace = 1 + 0.9 * this.sky.storm + 0.25 * this.sky.rain
    walk(
      this.map,
      this,
      (u * ahead - v * aside * 0.8) * 0.42 * pace,
      (v * ahead + u * aside * 0.8) * 0.42 * pace,
      seconds,
    )
    this.step = step + seconds * 5 * pace
    if ((this.x - x) * u + (this.y - y) * v > seconds * 12) {
      this.stuck = Math.max(0, this.stuck - seconds)
      return
    }
    // A lamp or a parked car: try one side, then the other. Behind a hedge only the
    // middle of the street helps, which is always free. In the end turn back.
    this.stuck += seconds
    if (this.stuck > 5) this.back()
    else if (this.dodge <= 0) {
      if (this.stuck > 1) this.goal = this.middle()
      this.hand = -this.hand
      this.dodge = 0.5 + this.stuck / 2
    }
  }

  /** Sets the goal to the next free place along the way. */
  private advance() {
    for (let i = 0; i < 5; i++) {
      this.further()
      if (fits(this.map, this.goal.x, this.goal.y)) return
    }
  }

  private further() {
    const step = 3 * M
    let length = Math.hypot(this.to.x - this.from.x, this.to.y - this.from.y)
    this.along += step
    for (let i = 0; this.along > length && i < 20; i++) {
      this.along -= length
      const ways = this.to.next.filter((c) => c !== this.from && c.lively),
        next = ways[Math.floor(this.random() * ways.length)] ?? this.from
      this.from = this.to
      this.to = next
      length = Math.hypot(this.to.x - this.from.x, this.to.y - this.from.y)
    }
    this.along = Math.min(this.along, length)
    const u = (this.to.x - this.from.x) / length,
      v = (this.to.y - this.from.y) / length
    this.goal = beside(
      this.map,
      this.from.x + u * this.along,
      this.from.y + v * this.along,
      u,
      v,
    )
  }

  /** The place on the centre line from which the goal was set. */
  private middle() {
    const { from, to } = this,
      part = this.along / (Math.hypot(to.x - from.x, to.y - from.y) || 1)
    return {
      x: from.x + (to.x - from.x) * part,
      y: from.y + (to.y - from.y) * part,
    }
  }

  private back() {
    const length = Math.hypot(this.to.x - this.from.x, this.to.y - this.from.y)
    ;[this.from, this.to] = [this.to, this.from]
    this.along = Math.max(0, length - this.along)
    this.stuck = 0
    this.advance()
  }
}
