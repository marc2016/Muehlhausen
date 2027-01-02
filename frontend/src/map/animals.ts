import { hash } from './art'
import {
  type Car,
  CATS,
  cat,
  COWS,
  cow,
  Creature,
  deer,
  type DeerKind,
  DOGS,
  dog,
  frog,
  HEART,
  horse,
  HORSES,
  MICE,
  mouse,
} from './creatures'
import { calf } from './farm'
import { Guard } from './guards'
import { skaters } from './skaters'
import { type GameMap, M } from './map'
import type { Walker } from './player'
import { type Steps, whole } from './scout'

interface Point {
  x: number
  y: number
}
/** A place where animals live, in units. They are made when it comes near the view. */
export interface Home extends Point {
  /** Lived in however few animals there are. */
  always?: boolean
  /** A family of deer lives here. */
  deer?: boolean
  /** Who lives here depends on the season and the time of day. */
  changes?: boolean
  make(random: () => number): Creature[]
  /** A herd of horses, and the number of its first one. */
  horses?: boolean
  first?: number
}

/** Is there room for a body that reaches `r` units to both sides? */
const room = (map: GameMap, x: number, y: number, r: number) =>
  !map.blocked(x, y) &&
  !map.blocked(x - r, y) &&
  !map.blocked(x + r, y) &&
  !map.blocked(x - r, y - 4) &&
  !map.blocked(x + r, y - 4)

/** Is there no water as it is drawn, whose edge is less even than that of the map? */
const dry = (map: GameMap, x: number, y: number) =>
  map.edge(0, x, y) > 8 ||
  map.water(x, y) > 0.5 ||
  map.toDeck(x, y) < 0 ||
  map.ice(x, y)

/** Walks to goals around its home and rests in between. */
export abstract class Animal extends Creature {
  protected goal: Point | null = null
  protected readonly home: Point
  readonly coat: number
  protected rest: number
  /** Half the width of the body and how far it goes from home, in units. */
  protected abstract readonly wide: number
  protected abstract get range(): number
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
      dry(this.map, x - this.wide, y) &&
      dry(this.map, x + this.wide, y) &&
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

/** Keeps to its meadow and grazes there. */
abstract class Grazer extends Animal {
  protected readonly wide = 20
  protected readonly range = 15 * M
  override girth = 13
  protected override readonly reach = 36
  protected grazing = true

  override allowed(x: number, y: number) {
    return (
      super.allowed(x, y) &&
      [-18, 0, 18].every((d) => this.map.cover(x + d, y) === 'meadow') &&
      this.map.edge(0, x, y) > 8
    )
  }
  protected override enjoy(seconds: number, man: Walker) {
    super.enjoy(seconds, man)
    this.grazing = false
  }
  protected graze(speed: number, seconds: number) {
    this.wander(speed, seconds)
    this.grazing = !this.goal && Math.floor(this.rest / 3) % 2 === 0
  }
}

export class Cow extends Grazer {
  look() {
    return `cow${this.coat}${this.side}${this.frame}${this.grazing}`
  }
  draw() {
    return cow(COWS[this.coat], this.side, this.frame, this.grazing)
  }
  protected roam(seconds: number, man: Walker) {
    // It looks up when someone is near.
    if (this.distance(man) < 5 * M) {
      this.stop(Math.max(1, this.rest))
      this.grazing = false
      return
    }
    this.graze(10, seconds)
  }
}

/** Stays at its hutch and comes to the front when someone looks in. */
export class Calf extends Animal {
  protected readonly wide = 5
  protected readonly range = 2.2 * M
  override girth = 8

  look() {
    return `calf${this.coat}${this.side}${this.frame}`
  }
  draw() {
    return calf(COWS[this.coat], this.side, this.frame)
  }
  protected roam(seconds: number, man: Walker) {
    if (this.distance(man) > 5 * M) return this.wander(8, seconds)
    this.stop(1)
    this.turn(man.x - this.x, man.y - this.y)
  }
}

export class Horse extends Grazer {
  /** The same for this horse in every game; see `horseCoat`. */
  readonly id: number

  constructor(
    map: GameMap,
    random: () => number,
    home: Point,
    id: number,
    at: Point = home,
  ) {
    super(map, random, home, id % HORSES.length, at)
    this.id = id
  }

  look() {
    return `horse${this.coat}${this.side}${this.frame}${this.grazing}`
  }
  draw() {
    return horse(HORSES[this.coat], this.side, this.frame, this.grazing)
  }
  protected roam(seconds: number, man: Walker) {
    const far = this.distance(man)
    if (far > 10 * M) return this.graze(14, seconds)
    // It comes to see who is there.
    this.grazing = false
    this.goal = null
    this.rest = 1
    if (far > 28 && this.go(man, 34, seconds)) return
    this.step = 0
    this.turn(man.x - this.x, man.y - this.y)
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

/** Runs away from someone who walks up to it, but not from someone it trusts. */
abstract class Shy extends Animal {
  protected flight = 0
  /** Seconds that it does not fear the player any more. */
  protected trust = 0
  /** Where the player was, and for how many seconds. */
  private seen = { x: NaN, y: NaN, still: 0 }

  /** Watches the player; returns for how many seconds they stood still. */
  protected watch(seconds: number, man: Walker) {
    const { seen } = this
    if (man.x === seen.x && man.y === seen.y) seen.still += seconds
    else this.seen = { x: man.x, y: man.y, still: 0 }
    this.flight -= seconds
    this.trust -= seconds
    return this.seen.still
  }
  override pet(man: Walker) {
    super.pet(man)
    this.trust = 30
  }
  /** Takes the free way that leads farthest from the player. */
  protected flee(man: Walker) {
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

/** A small one that comes to someone who stands still. */
abstract class Curious extends Shy {
  protected readonly range = 14 * M
  /** It runs from someone who comes closer than this, so fast. */
  protected readonly fear: number = 4 * M
  protected readonly run: number = 95

  override allowed(x: number, y: number) {
    return super.allowed(x, y) && this.map.edge(1, x, y) > 2
  }
  protected roam(seconds: number, man: Walker) {
    const far = this.distance(man),
      still = this.watch(seconds, man)
    if (this.flight <= 0 && still > 1.5 && far < 9 * M) {
      // Someone who stands still makes it curious.
      this.goal = null
      if (far < 17 || !this.go(man, 34, seconds)) this.stop(2)
      return
    }
    if (far < this.fear && this.flight <= 0 && this.trust <= 0) this.flee(man)
    this.wander(this.flight > 0 ? this.run : 20, seconds)
  }
}

export class Cat extends Curious {
  protected readonly wide = 4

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
}

export class Mouse extends Curious {
  protected readonly wide = 2
  protected override readonly range = 7 * M
  protected override readonly fear = 3 * M
  protected override readonly run = 110

  look() {
    return `mouse${this.coat}${this.side}${this.frame}`
  }
  draw() {
    return mouse(MICE[this.coat], this.side, this.frame)
  }
}

/** From so far away deer notice feed in somebody's hand, and so far they follow it. */
const SMELL = 45 * M
const FOLLOW = 120 * M
/** Seconds that a deer eats, and after which it is hungry again. */
const MEAL = 4
const FULL = 60

export class Deer extends Shy {
  protected readonly wide: number
  protected override readonly reach = 30
  readonly kind: DeerKind
  /** All who live together, the doe first; the others follow her. */
  private readonly family: Deer[]
  private grazing = false
  /** Seconds that it still walks around something. */
  private detour = 0
  /** Seconds that it still eats, and until it is hungry again. */
  private eating = 0
  private full = 0
  /** Does it come to the player's feed, and on which side of them does it stand? */
  private lured = false
  private hand = 1

  constructor(
    map: GameMap,
    random: () => number,
    home: Point,
    kind: DeerKind,
    family: Deer[],
    at: Point = home,
  ) {
    super(map, random, home, 0, at)
    this.kind = kind
    this.family = family
    this.wide = kind === 'fawn' ? 5 : 10
    this.girth = kind === 'fawn' ? 0 : 9
    family.push(this)
  }

  /** It follows feed farther than it goes by itself, and can come back from there. */
  protected get range() {
    return this.lured
      ? FOLLOW
      : Math.max(32 * M, this.distance(this.home) + 0.01)
  }
  override allowed(x: number, y: number) {
    return (
      super.allowed(x, y) &&
      this.map.edge(0, x, y) > 6 &&
      this.map.edge(1, x, y) > 16
    )
  }
  look() {
    return `${this.kind}${this.side}${this.frame}${this.grazing}`
  }
  draw() {
    return deer(this.kind, this.side, this.frame, this.grazing)
  }
  /** Whoever pets one of them is trusted by all. */
  override pet(man: Walker) {
    super.pet(man)
    this.grazing = false
    for (const one of this.family) one.trust = this.trust
  }
  /** Does it smell the feed from where it is? */
  notices(man: Walker) {
    return !this.gone && this.distance(man) < SMELL
  }
  /** Is it within reach and has not eaten for a while? */
  isHungry(man: Walker) {
    return this.full <= 0 && this.canBePetted(man)
  }
  /** It eats what the player gives it, and the family trusts them for longer. */
  feed(man: Walker) {
    this.pet(man)
    this.petted = 0
    this.eating = MEAL
    this.full = FULL
    for (const one of this.family) one.trust = FULL
  }
  override update(seconds: number, man: Walker, car: Car | null = null) {
    this.full -= seconds
    this.lured = !!man.lures && this.notices(man)
    super.update(seconds, man, car)
  }

  /** Goes to a point, and around what is in the way. */
  private head(to: Point, pace: number, seconds: number) {
    this.detour -= seconds
    if (this.detour > 0 && this.goal && this.go(this.goal, pace, seconds))
      return
    this.goal = null
    if (this.go(to, pace, seconds)) return
    const turn =
      Math.atan2(to.y - this.y, to.x - this.x) +
      (this.random() < 0.5 ? -1 : 1) * (0.7 + this.random() * 1.2)
    this.goal = {
      x: this.x + Math.cos(turn) * 4 * M,
      y: this.y + Math.sin(turn) * 4 * M,
    }
    this.detour = 1
  }

  /** Comes to the feed. Each has a place of its own beside the player. */
  private come(seconds: number, man: Walker) {
    const [doe] = this.family,
      dx = this.x - man.x
    if (Math.abs(dx) > 12) this.hand = dx < 0 ? -1 : 1
    const behind = this !== doe && this.hand === doe.hand,
      to =
        this.kind === 'fawn'
          ? { x: man.x + this.hand * 9, y: man.y + 14 }
          : { x: man.x + this.hand * 24, y: man.y + (behind ? -14 : 2) },
      far = this.distance(man)
    this.flight = 0
    // Whoever puts the feed away does not frighten them at once.
    this.trust = Math.max(this.trust, 15)
    if (
      this.distance(to) < 3 ||
      (far < this.reach && !this.allowed(to.x, to.y))
    ) {
      this.stop(2)
      this.turn(man.x - this.x, man.y - this.y)
    } else this.head(to, far > 12 * M ? 60 : 34, seconds)
  }

  protected roam(seconds: number, man: Walker) {
    const far = this.distance(man),
      still = this.watch(seconds, man),
      fawn = this.kind === 'fawn'
    this.grazing = false
    if (this.eating > 0) {
      this.eating -= seconds
      this.stop(2)
      // Now and then it lifts its head to chew.
      this.grazing = this.eating % 1.6 > 0.5
      return
    }
    if (this.lured) return this.come(seconds, man)
    if (this.flight > 0) return this.wander(125, seconds)
    if (far < 14 * M && this.trust <= 0 && still < 3) {
      this.flee(man)
      return this.wander(125, seconds)
    }
    if (fawn && still > 4 && far < 22 * M) {
      // Someone who stands still makes the fawn curious.
      this.goal = null
      if (far < 20 || !this.go(man, 26, seconds)) this.stop(2)
      return
    }
    const [doe] = this.family,
      apart = this.distance(doe)
    if (apart > (fawn ? 5 : 9) * M) {
      return this.head(doe, apart > 12 * M ? 110 : 30, seconds)
    }
    this.wander(16, seconds)
    this.grazing = !this.goal && Math.floor(this.rest / 2) % 2 === 0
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
    return water > 1 && water < 14 && super.allowed(x, y)
  }
  look() {
    return `frog${this.side}${this.leap > 0}`
  }
  draw() {
    return frog(this.side, this.leap > 0)
  }
  override get height() {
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

/** Herds beside the pasture fences that have a meadow next to them: cows, on some of them horses. */
function herds(map: GameMap): Home[] {
  const homes: Point[] = [],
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
      homes.push(home)
    }
  }
  // Every fourth herd is one of horses, and the nearest one of cows.
  return homes
    .sort((a, b) => fromStart(map, a) - fromStart(map, b))
    .map((home, i) => ({
      ...home,
      ...herd(map, home, i % 4 === 1),
      always: true,
    }))
}

const herd = (map: GameMap, home: Point, horses: boolean) => ({
  horses,
  make(this: Home, random: () => number) {
    const herd: Grazer[] = [],
      breed = Math.floor(hash(home.x / M, home.y / M, 91) * COWS.length)
    for (let n = 0; n < 40 && herd.length < (horses ? 4 : 5); n++) {
      const spot = {
          x: home.x + (random() - 0.5) * 24 * M,
          y: home.y + (random() - 0.5) * 20 * M,
        },
        one = horses
          ? new Horse(map, random, home, (this.first ?? 0) + herd.length, spot)
          : new Cow(map, random, home, breed, spot)
      if (
        one.allowed(spot.x, spot.y) &&
        herd.every((other) => other.distance(spot) > 5 * M)
      )
        herd.push(one)
    }
    return herd
  },
})

const fromStart = ({ world: { start } }: GameMap, p: Point) =>
  Math.hypot(p.x - start.x * M, p.y - start.y * M)

/** A dog, a cat or a mouse in front of some houses, and several mice at each barn. */
function pets(map: GameMap): Home[] {
  const homes: Home[] = []
  map.world.buildings.forEach((b, i) => {
    const k = hash(i, 7, 92)
    const barn = b.form === 'scheune'
    if (!barn && (b.form !== 'haus' || k > 0.36)) return
    const Kind = barn || k > 0.28 ? Mouse : k < 0.12 ? Dog : Cat,
      coats = Kind === Mouse ? MICE.length : 3,
      coat = Math.floor(hash(i, 8, 93) * coats)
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
        make: (random) =>
          Array.from(
            { length: barn ? 3 : 1 },
            (_, n) => new Kind(map, random, home, (coat + n) % coats),
          ),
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
    for (let u = Math.floor(map.left / 3); u < map.right / 3; u++) {
      if (hash(u, v, 94) > 0.08) continue
      const home = {
        x: (u + hash(u, v, 95)) * 3 * M,
        y: (v + hash(u, v, 96)) * 3 * M,
      }
      // Nearly all are far from any water, which is quick to tell.
      const water = map.edge(0, home.x, home.y)
      if (water <= 1 || water >= 14) continue
      if (new Frog(map, () => 0, home, 0).allowed(home.x, home.y))
        homes.push({
          ...home,
          make: (random) => [new Frog(map, random, home, 0)],
        })
    }
  return homes
}

/** How many families of deer there are, and how far they are apart, in units. */
const FAMILIES = 2
const APART = 300 * M
/** So wide are the rings around the start in which places for them are looked for. */
const RING = 100 * M

/** Families of deer in the open beside woods, those nearest to the start first. */
function families(map: GameMap, herds: Home[]): Home[] {
  const { buildings } = map.world,
    ring = (x: number, y: number, far: number) =>
      Array.from({ length: 8 }, (_, i) => ({
        x: x + Math.cos((i * Math.PI) / 4) * far * M,
        y: y + Math.sin((i * Math.PI) / 4) * far * M,
      })),
    // Asked for every eighth metre of the map, so without lists.
    woods = (x: number, y: number) => {
      for (let i = 0; i < 8; i++)
        if (
          map.cover(
            x + Math.cos((i * Math.PI) / 4) * 20 * M,
            y + Math.sin((i * Math.PI) / 4) * 20 * M,
          ) === 'forest'
        )
          return true
      return false
    },
    open = ({ x, y }: Point) =>
      x > map.left * M &&
      y > 0 &&
      x < map.right * M &&
      y < map.H * M &&
      map.edge(0, x, y) > 10 &&
      map.edge(1, x, y) > 25 &&
      room(map, x, y, 10)
  // Small maps, as in the tests, have no woods.
  if (!map.world.land?.includes('forest')) return []
  // The places by their distance from the start, so that only the nearest are asked about.
  const rings: Point[][] = []
  for (let v = 40; v < map.H - 40; v += 8)
    for (let u = map.left + 40; u < map.right - 40; u += 8) {
      const place = { x: u * M, y: v * M }
      ;(rings[Math.floor(fromStart(map, place) / RING)] ??= []).push(place)
    }
  const homes: Home[] = [],
    lonely = ({ x, y }: Point) =>
      herds.every((h) => Math.hypot(h.x - x, h.y - y) > 60 * M) &&
      buildings.every(
        (b) =>
          Math.hypot(
            Math.max(b.x - x / M, x / M - b.x - b.w, 0),
            Math.max(b.y - y / M, y / M - b.y - b.h, 0),
          ) > 40,
      ),
    /** The places of a ring at the edge of a wood, the nearest first. */
    near = (ring: Point[]) => {
      const places = ring.filter(({ x, y }) => {
          const cover = map.cover(x, y)
          return (cover === 'meadow' || cover === 'grass') && woods(x, y)
        }),
        steps = new Map(places.map((place) => [place, fromStart(map, place)]))
      return places.sort((a, b) => steps.get(a)! - steps.get(b)!)
    },
    all = (function* () {
      for (const ring of rings) if (ring) yield* near(ring)
    })()
  for (const place of all) {
    if (homes.length === FAMILIES) break
    if (
      homes.some((h) => Math.hypot(h.x - place.x, h.y - place.y) < APART) ||
      !open(place) ||
      !lonely(place) ||
      ![4, 9].every((far) => ring(place.x, place.y, far).every(open))
    )
      continue
    const { x, y } = place
    homes.push({
      ...place,
      always: true,
      deer: true,
      make: (random) => {
        const family: Deer[] = []
        new Deer(map, random, place, 'doe', family)
        new Deer(map, random, place, 'fawn', family, { x: x + 3 * M, y })
        new Deer(map, random, place, 'stag', family, { x, y: y - 4 * M })
        return family
      },
    })
  }
  return homes
}

/** Animals whose place the map names. */
function residents(map: GameMap): Home[] {
  return (map.world.animals ?? []).map(([kind, x, y], i) => {
    const home = { x: x * M, y: y * M }
    if (kind === 'cow' || kind === 'horse')
      return {
        ...home,
        always: true,
        ...herd(map, home, kind === 'horse'),
      }
    const Kind = kind === 'dog' ? Dog : Calf
    return {
      ...home,
      always: true,
      make: (random) => [new Kind(map, random, home, i % 3)],
    }
  })
}

/** Those who stand at the closed streets. */
function guards(map: GameMap): Home[] {
  return (map.world.guards ?? []).map(([role, x, y], i) => {
    const home = { x: x * M, y: y * M }
    return {
      ...home,
      always: true,
      make: (random) => [new Guard(map, random, home, role, i)],
    }
  })
}

export const homes = (map: GameMap): Home[] => whole(moving(map))

/** The same, one kind after the other. */
export function* moving(map: GameMap): Steps<Home[]> {
  const cows = herds(map),
    all: Home[] = []
  for (const some of [
    guards,
    skaters,
    residents,
    () => cows,
    () => families(map, cows),
    pets,
    frogs,
  ]) {
    all.push(...some(map))
    yield 1
  }
  // Every game counts the horses in the same way.
  all
    .filter(({ horses }) => horses)
    .forEach((home, i) => (home.first = i * HORSES.length))
  return all
}
