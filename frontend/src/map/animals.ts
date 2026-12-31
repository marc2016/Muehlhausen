import { hash } from './art'
import {
  CATS,
  cat,
  COWS,
  cow,
  Creature,
  DOGS,
  dog,
  frog,
  HEART,
} from './creatures'
import { type GameMap, M } from './map'
import type { Walker } from './player'

interface Point {
  x: number
  y: number
}
/** A place where animals live, in units. They are made when it comes near the view. */
export interface Home extends Point {
  make(random: () => number): Creature[]
}

/** Is there room for a body that reaches `r` units to both sides? */
const room = (map: GameMap, x: number, y: number, r: number) =>
  !map.blocked(x, y) &&
  !map.blocked(x - r, y) &&
  !map.blocked(x + r, y) &&
  !map.blocked(x - r, y - 4) &&
  !map.blocked(x + r, y - 4)

/** Walks to goals around its home and rests in between. */
export abstract class Animal extends Creature {
  protected goal: Point | null = null
  protected readonly home: Point
  readonly coat: number
  protected rest: number
  /** Half the width of the body and how far it goes from home, in units. */
  protected abstract readonly wide: number
  protected abstract readonly range: number
  /** From this far away it can be petted, in units; 0 is never. */
  protected readonly reach: number = 24
  /** Seconds that it still enjoys being petted. */
  protected petted = 0

  constructor(
    map: GameMap,
    random: () => number,
    home: Point,
    coat: number,
    at: Point = home,
  ) {
    super(map, random, at.x, at.y)
    this.home = home
    this.coat = coat
    this.rest = random() * 5
    this.side = random() < 0.5 ? 1 : 2
  }

  override allowed(x: number, y: number) {
    return (
      room(this.map, x, y, this.wide) &&
      Math.hypot(x - this.home.x, y - this.home.y) < this.range
    )
  }

  /** What it does when nobody pets it. */
  protected abstract roam(seconds: number, man: Walker): void

  protected live(seconds: number, man: Walker) {
    if (this.petted > 0 && this.canBePetted(man)) {
      this.petted -= seconds
      this.enjoy(seconds, man)
      return
    }
    this.petted = 0
    this.roam(seconds, man)
  }

  canBePetted(man: Walker) {
    return !this.gone && this.distance(man) < this.reach
  }

  /** The player turns to it and strokes it. */
  pet(man: Walker) {
    const dx = this.x - man.x,
      dy = this.y - man.y
    if (Math.abs(dx) > Math.abs(dy)) man.side = dx < 0 ? 1 : 2
    else man.side = dy < 0 ? 3 : 0
    this.petted = 2.5
    this.stop(2)
    this.say(HEART, 2.5)
  }

  protected enjoy(_seconds: number, _man: Walker) {
    this.stop(2)
  }

  /** Goes towards a point; false if something is in the way. */
  protected go(to: Point, speed: number, seconds: number) {
    const far = this.distance(to),
      way = Math.min(far, speed * seconds)
    if (far < 0.5) return false
    const dx = (to.x - this.x) / far,
      dy = (to.y - this.y) / far,
      x = this.x + dx * way,
      y = this.y + dy * way
    if (!this.allowed(x, y)) return false
    this.x = x
    this.y = y
    this.turn(dx, dy)
    this.step += (way / 78) * 14
    return true
  }

  protected stop(seconds: number) {
    this.goal = null
    this.step = 0
    this.rest = seconds
  }

  protected wander(speed: number, seconds: number) {
    if (this.goal) {
      if (!this.go(this.goal, speed, seconds)) this.stop(2 + this.random() * 6)
      return
    }
    this.rest -= seconds
    if (this.rest > 0) return
    const turn = this.random() * Math.PI * 2,
      far = Math.sqrt(this.random()) * this.range
    this.goal = {
      x: this.home.x + Math.cos(turn) * far,
      y: this.home.y + Math.sin(turn) * far,
    }
  }
}

export class Cow extends Animal {
  protected readonly wide = 20
  protected readonly range = 15 * M
  override girth = 13
  protected override readonly reach = 36
  private grazing = true

  override allowed(x: number, y: number) {
    return (
      super.allowed(x, y) &&
      [-18, 0, 18].every((d) => this.map.cover(x + d, y) === 'meadow') &&
      this.map.edge(0, x, y) > 8
    )
  }
  look() {
    return `cow${this.coat}${this.side}${this.frame}${this.grazing}`
  }
  draw() {
    return cow(COWS[this.coat], this.side, this.frame, this.grazing)
  }
  protected override enjoy(seconds: number, man: Walker) {
    super.enjoy(seconds, man)
    this.grazing = false
  }
  protected roam(seconds: number, man: Walker) {
    // It looks up when someone is near.
    if (this.distance(man) < 5 * M) {
      this.stop(Math.max(1, this.rest))
      this.grazing = false
      return
    }
    this.wander(10, seconds)
    this.grazing = !this.goal && Math.floor(this.rest / 3) % 2 === 0
  }
}

export class Dog extends Animal {
  protected readonly wide = 5
  protected readonly range = 11 * M
  private quiet = 0

  override allowed(x: number, y: number) {
    return super.allowed(x, y) && this.map.edge(1, x, y) > 2
  }
  look() {
    return `dog${this.coat}${this.side}${this.frame}`
  }
  draw() {
    return dog(DOGS[this.coat], this.side, this.frame)
  }
  /** It wags its tail even faster. */
  protected override enjoy(seconds: number, man: Walker) {
    this.goal = null
    this.quiet = 6
    this.turn(man.x - this.x, man.y - this.y)
    this.step += seconds * 12
  }
  protected roam(seconds: number, man: Walker) {
    this.quiet -= seconds
    const far = this.distance(man)
    if (far > 9 * M) return this.wander(24, seconds)
    if (this.quiet <= 0) {
      this.say('Wuff!', 1.2)
      this.quiet = 6 + this.random() * 8
    }
    this.goal = null
    this.rest = 1
    if (far > 20 && this.go(man, 62, seconds)) return
    // It has arrived, or a fence is in the way: it stands and wags its tail.
    this.turn(man.x - this.x, man.y - this.y)
    this.step += seconds * 6
  }
}

export class Cat extends Animal {
  protected readonly wide = 4
  protected readonly range = 14 * M
  private flight = 0
  /** Seconds that it does not fear the player any more. */
  private trust = 0
  /** Where the player was, and for how many seconds. */
  private seen = { x: NaN, y: NaN, still: 0 }

  override allowed(x: number, y: number) {
    return super.allowed(x, y) && this.map.edge(1, x, y) > 2
  }
  private get sitting() {
    return !this.goal && this.step === 0
  }
  look() {
    return this.sitting
      ? `cat${this.coat}`
      : `cat${this.coat}${this.side}${this.frame}`
  }
  draw() {
    return cat(CATS[this.coat], this.side, this.frame, this.sitting)
  }
  protected roam(seconds: number, man: Walker) {
    const { seen } = this,
      far = this.distance(man)
    if (man.x === seen.x && man.y === seen.y) seen.still += seconds
    else this.seen = { x: man.x, y: man.y, still: 0 }
    this.flight -= seconds
    this.trust -= seconds
    if (this.flight <= 0 && this.seen.still > 1.5 && far < 9 * M) {
      // Someone who stands still makes it curious.
      this.goal = null
      if (far < 17 || !this.go(man, 34, seconds)) this.stop(2)
      return
    }
    if (far < 4 * M && this.flight <= 0 && this.trust <= 0) this.flee(man)
    this.wander(this.flight > 0 ? 95 : 20, seconds)
  }
  override pet(man: Walker) {
    super.pet(man)
    this.trust = 30
  }
  /** Takes the free way that leads farthest from the player. */
  private flee(man: Walker) {
    let best = this.distance(man)
    this.goal = null
    for (let i = 0; i < 16; i++) {
      const turn = (i / 16) * Math.PI * 2
      let to: Point | null = null
      for (let far = 4; far <= 56; far += 4) {
        const next = {
          x: this.x + Math.cos(turn) * far,
          y: this.y + Math.sin(turn) * far,
        }
        if (!this.allowed(next.x, next.y)) break
        to = next
      }
      const away = to ? Math.hypot(to.x - man.x, to.y - man.y) : 0
      if (away > best) {
        best = away
        this.goal = to
      }
    }
    this.flight = 0.6
  }
}

export class Frog extends Animal {
  protected readonly wide = 1
  protected readonly range = 3 * M
  protected override readonly reach = 0
  private leap = 0
  private leaving = false

  override allowed(x: number, y: number) {
    if (this.leaving) return true
    const water = this.map.edge(0, x, y)
    return super.allowed(x, y) && water > 1 && water < 14
  }
  look() {
    return `frog${this.side}${this.leap > 0}`
  }
  draw() {
    return frog(this.side, this.leap > 0)
  }
  /** How high it is above the ground. */
  get height() {
    return this.leap > 0 ? Math.sin((this.leap / 0.35) * Math.PI) * 6 : 0
  }
  protected roam(seconds: number, man: Walker) {
    if (!this.leaving && this.distance(man) < 4 * M) {
      const water = this.water()
      if (water) {
        this.leaving = true
        this.goal = water
        this.leap = 0.35
      }
    }
    if (this.leap > 0) {
      this.leap -= seconds
      if (this.goal && !this.go(this.goal, this.leaving ? 90 : 26, seconds))
        this.goal = null
      if (this.leap > 0) return
      if (this.leaving && this.map.edge(0, this.x, this.y) < -1)
        this.gone = true
      else if (this.leaving) this.leap = 0.35
      else this.stop(1 + this.random() * 5)
      return
    }
    this.rest -= seconds
    if (this.rest > 0) return
    if (this.random() < 0.3) this.say('Quak', 1)
    this.leap = 0.35
    this.goal = {
      x: this.x + (this.random() - 0.5) * 30,
      y: this.y + (this.random() - 0.5) * 20,
    }
  }
  /** The nearest place in the water. */
  private water(): Point | null {
    for (let far = 2; far < 40; far += 2)
      for (let i = 0; i < 12; i++) {
        const x = this.x + Math.cos((i / 6) * Math.PI) * far,
          y = this.y + Math.sin((i / 6) * Math.PI) * far
        if (this.map.edge(0, x, y) < -2) return { x, y }
      }
    return null
  }
}

/** Herds beside the pasture fences that have a meadow next to them. */
function herds(map: GameMap): Home[] {
  const homes: Home[] = [],
    grass = (x: number, y: number) =>
      map.cover(x * M, y * M) === 'meadow' && !map.blocked(x * M, y * M)
  for (const [kind, line] of map.world.barriers) {
    if (kind !== 'pasture' || line.length < 8) continue
    const i = line.length >> 1,
      [ax, ay] = line[i - 1],
      [bx, by] = line[i],
      length = Math.hypot(bx - ax, by - ay) || 1
    for (const side of [1, -1]) {
      const at = (far: number): [number, number] => [
          ax - ((by - ay) / length) * far * side,
          ay + ((bx - ax) / length) * far * side,
        ],
        [x, y] = at(18)
      if (![4, 8, 12, 18, 24].every((far) => grass(...at(far)))) continue
      const home = { x: x * M, y: y * M }
      if (homes.some((h) => Math.hypot(h.x - home.x, h.y - home.y) < 100 * M))
        continue
      homes.push({
        ...home,
        make: (random) => {
          const herd: Cow[] = [],
            coat = Math.floor(hash(x, y, 91) * COWS.length)
          for (let n = 0; n < 40 && herd.length < 5; n++) {
            const spot = {
                x: home.x + (random() - 0.5) * 24 * M,
                y: home.y + (random() - 0.5) * 20 * M,
              },
              one = new Cow(map, random, home, coat, spot)
            if (
              one.allowed(spot.x, spot.y) &&
              herd.every((other) => other.distance(spot) > 5 * M)
            )
              herd.push(one)
          }
          return herd
        },
      })
    }
  }
  return homes
}

/** A dog or a cat in front of some houses. */
function pets(map: GameMap): Home[] {
  const homes: Home[] = []
  map.world.buildings.forEach((b, i) => {
    const k = hash(i, 7, 92)
    if (b.form !== 'haus' || k > 0.28) return
    const Kind = k < 0.12 ? Dog : Cat,
      coat = Math.floor(hash(i, 8, 93) * 3)
    // The first free place in front of the house or beside it
    for (const [x, y] of [
      [b.x + b.w / 2, b.y + b.h + 3],
      [b.x + 1, b.y + b.h + 2],
      [b.x + b.w + 3, b.y + b.h - 1],
      [b.x - 3, b.y + b.h - 1],
    ]) {
      const home = { x: x * M, y: y * M }
      if (!new Kind(map, () => 0, home, coat).allowed(home.x, home.y)) continue
      homes.push({
        ...home,
        make: (random) => [new Kind(map, random, home, coat)],
      })
      return
    }
  })
  return homes
}

/** Frogs at the banks of streams and ponds. */
function frogs(map: GameMap): Home[] {
  const homes: Home[] = []
  for (let v = 0; v < map.H / 3; v++)
    for (let u = 0; u < map.W / 3; u++) {
      if (hash(u, v, 94) > 0.08) continue
      const home = {
        x: (u + hash(u, v, 95)) * 3 * M,
        y: (v + hash(u, v, 96)) * 3 * M,
      }
      if (new Frog(map, () => 0, home, 0).allowed(home.x, home.y))
        homes.push({
          ...home,
          make: (random) => [new Frog(map, random, home, 0)],
        })
    }
  return homes
}

export const homes = (map: GameMap): Home[] => [
  ...herds(map),
  ...pets(map),
  ...frogs(map),
]
