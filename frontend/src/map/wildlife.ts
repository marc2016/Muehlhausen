import type { Home } from './animals'
import { wintry, type Ctx, disc, hash, line, R } from './art'
import {
  atWater,
  Bird,
  birdAt,
  type BirdName,
  Flyer,
  flock,
  Percher,
  storksAreHere,
} from './birds'
import { type GameMap, M } from './map'
import { sided } from './creatures'
import { treeAt } from './flora'
import type { Walker } from './player'
import { type Steps, whole } from './scout'
import { type Corner, inside } from './signs'
import { EYE, type Point, Wild } from './wild'

// Which wild animals live where, and those that are no birds. Hens are among them,
// since they are out by day only and run away as well.

/** From the middle of the widest bridge below which ducks swim to its side, in units. */
const NARROW = 20

export class Duck extends Wild {
  protected readonly wide = 4
  protected readonly range = 14 * M
  private time = 0

  override readonly swims = true

  /** Where all of it is on the water, also below a narrow bridge. */
  override allowed(x: number, y: number) {
    const { map } = this
    return (
      map.water(x, y) < -2 &&
      !map.ashoreBy(x, y, 5.5, 8) &&
      !map.ice(x, y) &&
      map.toDeck(x, y) > -NARROW &&
      Math.hypot(x - this.home.x, y - this.home.y) < this.range
    )
  }
  /** Is there no bridge above it? */
  open(x: number, y: number) {
    return this.map.toDeck(x, y) > 10
  }
  look() {
    return `duck${this.coat}${this.side}${Math.floor(this.time) % 2}`
  }
  draw() {
    const drake = this.coat === 0
    return sided(14, 10, this.side, (g) =>
      duck(g, drake, Math.floor(this.time) % 2),
    )
  }
  protected roam(seconds: number, man: Walker) {
    this.time += seconds * 1.4
    const near = this.distance(man) < 5 * M
    if (near && !this.goal) {
      const far = this.distance(man) || 1
      // Straight away from the player, or along the stream if that leads onto land.
      for (const turn of [0, 0.6, -0.6, 1.2, -1.2]) {
        const a =
            Math.atan2((this.y - man.y) / far, (this.x - man.x) / far) + turn,
          to = { x: this.x + Math.cos(a) * 20, y: this.y + Math.sin(a) * 20 }
        if (this.allowed(this.x + Math.cos(a) * 3, this.y + Math.sin(a) * 3)) {
          this.goal = to
          break
        }
      }
    }
    // Below a bridge it does not rest.
    if (!this.goal && !this.open(this.x, this.y)) this.rest = 0
    this.wander(near ? 26 : 8, seconds)
  }
}

function duck(g: Ctx, drake: boolean, wave: number) {
  const [body, wing, head] = drake
    ? ['#c9c6bf', '#8d8478', '#1f6a45']
    : ['#a5794e', '#7d5836', '#94693f']
  R(g, 0.5, 4.5, 2, 1.5, drake ? '#26242c' : wing)
  disc(g, 5.5, 6, 4, 1.5, body)
  R(g, 3, 5, 4.5, 1.5, wing)
  R(g, 4.5, 6, 1.5, 0.5, '#4f6fd8')
  R(g, 8, 4, 2, 2.5, drake ? '#6d4030' : body)
  R(g, 8, 1.5, 3, 3, head)
  if (drake) R(g, 8, 4.5, 2.5, 0.5, '#fff')
  R(g, 11, 3, 2, 1, '#e8b030')
  R(g, 9.5, 2, 0.5, 0.5, EYE)
  // The water in front of it and behind it
  R(g, wave ? 0 : 1, 8, 11, 0.5, '#c2e6f0')
}

export class Hare extends Wild {
  protected readonly wide = 3
  protected readonly range = 34 * M
  private flight = 0

  override allowed(x: number, y: number) {
    return (
      super.allowed(x, y) &&
      this.map.edge(1, x, y) > 4 &&
      this.map.edge(0, x, y) > 2
    )
  }
  protected get pose() {
    if (this.goal) return this.frame % 2 ? 'long' : 'short'
    return this.rest % 4 < 1.6 ? 'up' : 'sit'
  }
  override get height(): number {
    return this.pose === 'long' ? 2 : 0
  }
  look() {
    return `hare${this.side}${this.pose}`
  }
  draw() {
    const { pose } = this
    return sided(18, 15, this.side, (g) => hare(g, pose))
  }
  protected roam(seconds: number, man: Walker) {
    this.flight -= seconds
    if (this.distance(man) < 8 * M && this.flight <= 0) {
      const a = Math.atan2(this.y - man.y, this.x - man.x)
      // It doubles back like a real one, if the straight way is not free.
      for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
        const x = this.x + Math.cos(a + turn) * 110,
          y = this.y + Math.sin(a + turn) * 110
        if (!this.allowed(x, y)) continue
        this.goal = { x, y }
        this.flight = 0.9
        break
      }
    }
    this.wander(this.flight > 0 ? 125 : 22, seconds)
  }
}

export function hare(g: Ctx, pose: 'long' | 'short' | 'up' | 'sit') {
  const m = '#a98258',
    d = '#7f5e3d',
    b = '#eadcc4'
  if (pose === 'long' || pose === 'short') {
    const l = pose === 'long' ? 2 : 0
    R(g, 2 - l / 2, 10, 4, 1.5, d)
    R(g, 10 + l / 2, 10, 3 + l / 2, 1, d)
    R(g, 3, 6.5, 10, 4, m)
    R(g, 4, 5.5, 5, 1, m)
    R(g, 1.5, 6, 2, 2, b)
    R(g, 11.5, 5, 4, 3.5, m)
    R(g, 8, 3.5, 5, 1, d)
    R(g, 8.5, 4.5, 4, 0.5, m)
    R(g, 14, 6, 0.5, 1, EYE)
    return
  }
  const y = pose === 'up' ? 0 : 3
  disc(g, 6.5, 10, 4, 3, m)
  R(g, 2, 11, 2, 2, b)
  R(g, 5, 12.5, 6, 1, d)
  R(g, 8, 6 + y / 2, 3, 6.5 - y / 2, m)
  R(g, 8, 5 + y, 4, 3, m)
  R(g, 8.5, y, 1, 5, d)
  R(g, 10, y, 1, 5, m)
  R(g, 10.5, 5.5 + y, 0.5, 1, EYE)
  R(g, 11.5, 7 + y, 0.5, 0.5, '#d98a8a')
}

/** Runs away like a hare, but with a bushy tail. */
export class Fox extends Hare {
  override get height() {
    return this.pose === 'long' ? 1 : 0
  }
  override look() {
    return `fox${this.side}${this.pose}`
  }
  override draw() {
    const { pose } = this
    return sided(26, 17, this.side, (g) => fox(g, pose))
  }
}

function fox(g: Ctx, pose: 'long' | 'short' | 'up' | 'sit') {
  const m = '#d8692a',
    d = '#a8481a',
    w = '#fbf1e2',
    k = '#2a2028'
  if (pose === 'up') {
    // Sitting, with the tail around its feet
    disc(g, 10, 12, 4, 3.5, m)
    R(g, 3, 13.5, 7, 2, d)
    R(g, 2, 13.5, 2, 2, w)
    R(g, 11, 7, 4, 8, m)
    R(g, 13.5, 8, 1.5, 5, w)
    R(g, 12, 14, 1, 2, k)
    R(g, 14, 14, 1, 2, k)
  } else {
    const l = pose === 'long' ? 2 : 0
    R(g, 8 - l, 12, 1.5, 4, k)
    R(g, 10 - l / 2, 12, 1, 3.5, k)
    R(g, 15 + l / 2, 12, 1, 3.5, k)
    R(g, 17 + l, 12, 1.5, 4, k)
    R(g, 7, 8, 11, 4.5, m)
    R(g, 8, 12, 9, 0.5, w)
    line(g, 6, 9, 2, 10 - l, 3, d)
    line(g, 6, 8.5, 2.5, 9.5 - l, 2, m)
    R(g, 0, 10 - l, 2.5, 2.5, w)
  }
  const x = pose === 'up' ? 11 : 16,
    y = pose === 'up' ? 2 : 4.5
  R(g, x, y + 1, 5, 4, m)
  R(g, x, y - 1.5, 1.5, 2.5, k)
  R(g, x + 3, y - 1.5, 1.5, 2.5, k)
  R(g, x + 0.5, y - 0.5, 0.5, 1.5, m)
  R(g, x + 3.5, y - 0.5, 0.5, 1.5, m)
  R(g, x + 3, y + 3.5, 4, 1.5, w)
  R(g, x + 5, y + 3, 2.5, 1, m)
  R(g, x + 7, y + 3, 1, 1, k)
  R(g, x + 3.5, y + 2, 0.5, 1, EYE)
}

/** Out at night. It does not run, it rolls up. */
export class Hedgehog extends Wild {
  protected readonly wide = 2
  protected readonly range = 9 * M
  private rolled = 0

  private get pose() {
    return this.rolled > 0 ? 'ball' : this.frame % 2 ? 'step' : 'stand'
  }
  look() {
    return `hedgehog${this.side}${this.pose}`
  }
  draw() {
    const { pose } = this
    return sided(13, 9, this.side, (g) => hedgehog(g, pose))
  }
  protected roam(seconds: number, man: Walker) {
    this.rolled -= seconds
    if (this.distance(man) < 3 * M) {
      this.rolled = 2.5
      this.stop(1)
    }
    if (this.rolled <= 0) this.wander(9, seconds)
  }
}

function hedgehog(g: Ctx, pose: 'ball' | 'step' | 'stand') {
  const m = '#6a5240',
    d = '#3f2f26',
    tip = '#c8ae88',
    ball = pose === 'ball'
  disc(g, 5.5, 5, ball ? 4 : 5, 3.5, m)
  for (let i = 0; i < 16; i++) {
    const x = 1.5 + ((i * 2.3) % 8),
      y = 2.5 + ((i * 1.7) % 4)
    R(g, x, y, 0.5, 1, i % 2 ? d : tip)
  }
  if (ball) return
  R(g, 9, 4.5, 2.5, 2.5, '#c49a70')
  R(g, 11.5, 5.5, 0.5, 0.5, EYE)
  R(g, 10, 5, 0.5, 0.5, EYE)
  const s = pose === 'step' ? 1 : 0
  R(g, 3 + s, 8, 1.5, 0.5, '#8a6a50')
  R(g, 8 - s, 8, 1.5, 0.5, '#8a6a50')
}

const HENS = [
  ['#b8622e', '#8a421c', '#6a2f14'],
  ['#f4efe2', '#d2c8b4', '#ffffff'],
  ['#4a4048', '#322a32', '#6a5a62'],
  // The rooster
  ['#c8541e', '#8a2f14', '#1f6a4a'],
] as const
const ROOSTER = 3

/** Where grain lies for the hens; they forget their fear of the player there. */
export const grain: { at: Point | null } = { at: null }

/** Hens scratch in front of the barns and run aside, the rooster crows. */
export class Hen extends Wild {
  protected readonly wide = 2
  private time = 0
  /** The corners of the run that it does not leave, in metres. */
  private readonly run: Corner[] | undefined

  constructor(
    map: GameMap,
    random: () => number,
    home: Point,
    coat: number,
    at: Point,
    run?: Corner[],
  ) {
    super(map, random, home, coat, at)
    this.run = run
  }

  protected get range() {
    return (this.run ? 16 : 8) * M
  }
  override allowed(x: number, y: number) {
    return (
      super.allowed(x, y) && (!this.run || inside(this.run, x / M, y / M) > 0.4)
    )
  }
  get rooster() {
    return this.coat === ROOSTER
  }
  private get pose() {
    if (this.goal) return this.frame % 2 ? 'step' : 'stand'
    return Math.floor((this.time + this.coat) * 2.2) % 5 < 2 ? 'peck' : 'stand'
  }
  look() {
    return `hen${this.coat}${this.side}${this.pose}`
  }
  draw() {
    const { coat, pose } = this
    return sided(15, 15, this.side, (g) => hen(g, coat, pose))
  }
  protected roam(seconds: number, man: Walker) {
    this.time += seconds
    const { at } = grain
    if (at && this.distance(at) < 15 * M) {
      if (!this.goal && this.distance(at) > 14)
        this.goal = {
          x: at.x + (this.random() - 0.5) * 24,
          y: at.y + (this.random() - 0.5) * 12,
        }
      if (this.goal) this.wander(45, seconds)
      return
    }
    const near = this.distance(man) < 2.5 * M
    if (near) {
      const a = Math.atan2(this.y - man.y, this.x - man.x)
      for (const turn of [0, 0.7, -0.7, 1.4, -1.4]) {
        const to = {
          x: this.x + Math.cos(a + turn) * 20,
          y: this.y + Math.sin(a + turn) * 20,
        }
        if (!this.allowed(to.x, to.y)) continue
        this.goal = to
        break
      }
    }
    if (this.rooster && !this.words && this.random() < seconds / 25)
      this.say('Kikeriki!', 2)
    this.wander(near ? 55 : 14, seconds)
  }
}

function hen(g: Ctx, coat: number, pose: 'peck' | 'step' | 'stand') {
  const [m, d, t] = HENS[coat],
    cock = coat === ROOSTER,
    red = '#d8281f',
    leg = '#e0a030',
    s = pose === 'step' ? 1 : 0
  R(g, 5 - s, 11, 0.5, 3, leg)
  R(g, 8 + s, 11, 0.5, 3, leg)
  R(g, 5 - s, 14, 1.5, 0.5, leg)
  R(g, 8 + s, 14, 1.5, 0.5, leg)
  disc(g, 6.5, 8.5, 4, 3, m)
  if (cock) {
    // The tail in a high arch
    R(g, 0.5, 3, 2, 5, t)
    R(g, 1.5, 2, 2, 5, '#2a8a5c')
    R(g, 2.5, 4, 1.5, 4, d)
  } else R(g, 1.5, 4.5, 2.5, 4, d)
  R(g, 4, 7.5, 4, 2, d)
  const x = pose === 'peck' ? 10.5 : 8.5,
    y = pose === 'peck' ? 9 : cock ? 1.5 : 2.5
  if (pose === 'peck') line(g, 8.5, 7, 10.5, 9, 2, cock ? '#e8a83a' : m)
  else R(g, 8, y + 2, 3, 6 - y / 2, cock ? '#e8a83a' : m)
  R(g, x, y, 3, 2.5, cock ? '#e8a83a' : m)
  R(g, x, y - 1, cock ? 3 : 2, 1, red)
  R(g, x + 2, y + 2, 1, cock ? 1.5 : 1, red)
  R(g, x + 3, y + 1, 1, 0.5, leg)
  R(g, x + 1.5, y + 0.5, 0.5, 0.5, EYE)
}

export class Squirrel extends Wild {
  protected readonly wide = 1
  protected readonly range = 8 * M
  private climb = 0
  private fleeing = false

  override get height() {
    return this.climb
  }
  private get pose() {
    return this.climb > 0
      ? 'climb'
      : this.goal
        ? this.frame % 2
          ? 'run'
          : 'leap'
        : 'sit'
  }
  look() {
    return `squirrel${this.side}${this.pose}`
  }
  draw() {
    const { pose } = this
    return sided(14, 12, this.side, (g) => squirrel(g, pose))
  }
  override allowed(x: number, y: number) {
    // Its tree stands in the way of everyone else.
    return (
      Math.hypot(x - this.home.x, y - this.home.y) < 14 || super.allowed(x, y)
    )
  }
  protected roam(seconds: number, man: Walker) {
    if (this.climb > 0) {
      this.climb += 70 * seconds
      if (this.climb > 44) this.gone = true
      return
    }
    if (this.distance(man) < 6 * M && !this.fleeing) {
      this.fleeing = true
      this.goal = this.home
    }
    if (this.fleeing) {
      if (this.distance(this.home) < 3 || !this.go(this.home, 85, seconds)) {
        // Without a free way it hides as well: it is too quick to be followed.
        if (this.distance(this.home) < 16) this.climb = 1
        else this.fleeing = false
      }
      return
    }
    this.wander(48, seconds)
  }
}

export function squirrel(g: Ctx, pose: 'climb' | 'run' | 'leap' | 'sit') {
  const m = '#b5562a',
    d = '#8a3d1c',
    b = '#f4e6d2'
  if (pose === 'climb') {
    R(g, 5, 2, 2.5, 6, m)
    R(g, 5, 0, 2.5, 2.5, m)
    R(g, 4, 7, 2, 4.5, d)
    R(g, 4, 3, 1, 1, d)
    R(g, 7.5, 5, 1, 1, d)
    return
  }
  if (pose !== 'sit') {
    const y = pose === 'leap' ? 5 : 6
    R(g, 0, y - 1, 5, 2.5, d)
    R(g, 0.5, y - 1.5, 3.5, 1, m)
    R(g, 5, y, 5, 2.5, m)
    R(g, 5, y + 2, 4, 0.5, b)
    R(g, 9.5, y - 1.5, 2.5, 2.5, m)
    R(g, 9.5, y - 2.5, 0.5, 1, d)
    R(g, 11, y - 0.5, 0.5, 0.5, EYE)
    R(g, pose === 'leap' ? 4 : 5.5, y + 2.5, 1.5, 1, d)
    R(g, pose === 'leap' ? 10 : 8.5, y + 2.5, 1.5, 1, d)
    return
  }
  R(g, 1.5, 1, 3, 8, d)
  R(g, 1, 2, 3, 5, m)
  R(g, 2.5, 0.5, 2.5, 1.5, m)
  R(g, 5, 5.5, 3.5, 4.5, m)
  R(g, 7.5, 6, 1.5, 3, b)
  R(g, 6, 2.5, 3.5, 3, m)
  R(g, 6.5, 1, 0.5, 1.5, d)
  R(g, 8, 3.5, 0.5, 0.5, EYE)
  R(g, 9, 6.5, 1, 1, '#7a4a20')
}

/** The places of one kind of animal: one in some squares of a grid, if it may live there. */
function* scatter(
  map: GameMap,
  size: number,
  share: number,
  seed: number,
  settle: (home: Point, r: number) => Home | null,
): Steps<Home[]> {
  const homes: Home[] = []
  for (let v = 0; v < map.H / size; v++) {
    yield map.W / size
    for (let u = Math.floor(map.left / size); u < map.right / size; u++) {
      if (hash(u, v, seed) > share) continue
      const home = settle(
        {
          x: (u + hash(u, v, seed + 1)) * size * M,
          y: (v + hash(u, v, seed + 2)) * size * M,
        },
        hash(u, v, seed + 3),
      )
      if (home) homes.push(home)
    }
  }
  return homes
}

const zero = () => 0

/** Where a bird can stand, whatever its kind. */
const landing = (map: GameMap, { x, y }: Point) =>
  new Bird(map, zero, { x, y }, 'crow').allowed(x, y)
/** Trees in whose branches there is room, with a trunk to climb. */
const TALL = ['oak', 'beech', 'chestnut', 'lime']

/** All homes of wild animals. Who is there depends on the season and the time of day. */
export const wildlife = (map: GameMap): Home[] => whole(settling(map))

/** The same, bit by bit: there are thousands of places to ask about. */
export function* settling(map: GameMap): Steps<Home[]> {
  const { world } = map,
    // There are so many that each is asked about its place only when the player is near.
    flocks = yield* scatter(map, 18, 0.42, 131, (home, r) => ({
      ...home,
      make: (random) =>
        landing(map, home)
          ? flock(
              map,
              random,
              home,
              birdAt(
                map.cover(home.x, home.y),
                map.homely(home.x / M, home.y / M),
                map.season,
                r,
              ),
            )
          : [],
    })),
    storks = yield* scatter(map, 50, 0.5, 191, (home) =>
      map.cover(home.x, home.y) === 'meadow' && landing(map, home)
        ? {
            ...home,
            make: (random) =>
              storksAreHere(map.season)
                ? flock(map, random, home, 'stork')
                : [],
          }
        : null,
    ),
    shore = yield* scatter(map, 9, 0.16, 201, (home) =>
      map.edge(0, home.x, home.y) < 26 && landing(map, home)
        ? {
            ...home,
            make: (random) =>
              flock(map, random, home, atWater(map.season, home)),
          }
        : null,
    ),
    ducks = yield* scatter(map, 5, 0.4, 141, (home) =>
      !map.deep(home.x, home.y) &&
      new Duck(map, zero, home, 0).allowed(home.x, home.y) &&
      map.toDeck(home.x, home.y) > 10
        ? {
            ...home,
            make: (random) =>
              [0, 1].flatMap((coat) => {
                const at = { x: home.x + coat * 12, y: home.y + coat * 3 },
                  one = new Duck(map, random, home, coat, coat ? at : home)
                return one.allowed(one.x, one.y) ? [one] : []
              }),
          }
        : null,
    ),
    hares = yield* scatter(map, 60, 0.45, 151, (home) =>
      ['meadow', 'furrow', 'beet'].includes(map.cover(home.x, home.y)) &&
      new Hare(map, zero, home, 0).allowed(home.x, home.y)
        ? { ...home, make: (random) => [new Hare(map, random, home, 0)] }
        : null,
    ),
    foxes = yield* scatter(map, 90, 0.5, 211, (home) =>
      ['meadow', 'forest'].includes(map.cover(home.x, home.y)) &&
      !map.homely(home.x / M, home.y / M) &&
      new Fox(map, zero, home, 0).allowed(home.x, home.y)
        ? { ...home, make: (random) => [new Fox(map, random, home, 0)] }
        : null,
    ),
    hedgehogs = yield* scatter(map, 26, 0.5, 221, (home) =>
      map.homely(home.x / M, home.y / M) && landing(map, home)
        ? {
            ...home,
            // They sleep through the winter.
            make: (random) =>
              map.dark && !wintry(map.season)
                ? [new Hedgehog(map, random, home, 0)]
                : [],
          }
        : null,
    ),
    buzzards = yield* scatter(map, 70, 0.5, 231, (home) =>
      map.homely(home.x / M, home.y / M)
        ? null
        : {
            ...home,
            make: (random) =>
              map.dark ? [] : [new Flyer(map, random, home, 'buzzard')],
          },
    ),
    others: Home[] = []

  world.things.forEach(([kind, x, y], i) => {
    if (kind === 'stork_nest') {
      const home = { x: x * M, y: y * M + 1 }
      others.push({
        ...home,
        always: true,
        make: (random) =>
          storksAreHere(map.season)
            ? [new Percher(map, random, home, 'stork', 60)]
            : [],
      })
    }
    if (kind !== 'tree') return
    const luck = hash(i, 3, 161)
    if (luck > 0.075 || !TALL.includes(treeAt(map, x, y))) return
    const home = { x: x * M, y: y * M + 2 }
    if (luck < 0.035)
      others.push({
        ...home,
        make: (random) =>
          map.stage(x, y) ? [] : [new Squirrel(map, random, home, 0)],
      })
    else {
      const [name, seat]: [BirdName, number] =
        luck < 0.055 ? ['owl', 40] : ['woodpecker', 12]
      others.push({
        ...home,
        make: (random) =>
          map.dark === (name === 'owl') && !map.stage(x, y)
            ? [new Percher(map, random, home, name, seat)]
            : [],
      })
    }
  })
  world.buildings.forEach(({ form, x, y, w, h }, i) => {
    const barn = form === 'scheune',
      home = { x: (x + w / 2) * M, y: (y + h + 3) * M }
    // Swallows nest at the barns and at some houses, and bats live there as well.
    if (barn || hash(i, 1, 241) < 0.07)
      others.push({
        ...home,
        make: (random) => {
          const name = map.dark ? 'bat' : 'swallow',
            here = map.dark ? !wintry(map.season) : storksAreHere(map.season)
          return Array.from(
            { length: here ? 2 : 0 },
            () => new Flyer(map, random, home, name),
          )
        },
      })
    if (!barn) return
    others.push({
      ...home,
      make: (random) =>
        map.dark
          ? []
          : [ROOSTER, 0, 1, 2, 0].flatMap((coat, n) => {
              // Not every barn has a rooster, or they would never be quiet.
              if (coat === ROOSTER && hash(i, 2, 241) > 0.6) return []
              const at = {
                  x: home.x + (random() - 0.5) * 60,
                  y: home.y + n * 4 - 6,
                },
                one = new Hen(map, random, home, coat, at)
              return one.allowed(at.x, at.y) ? [one] : []
            }),
    })
  })
  // Some live at a hen house, whatever the barns have.
  for (const [kind, x, y] of map.world.things)
    if (kind === 'hen_house') {
      const home = { x: (x + 1) * M, y: (y + 2.5) * M }
      others.push({
        ...home,
        always: true,
        make: (random) =>
          map.dark
            ? []
            : [0, 1, 2, 1].map(
                (coat, n) =>
                  new Hen(map, random, home, coat, {
                    x: home.x + (n - 1.5) * 12,
                    y: home.y + (n % 2) * 8,
                  }),
              ),
      })
    }
  // A hen house with a run has more of them, and they stay in there.
  for (const { run, grain } of world.buildings) {
    if (!run || !grain) continue
    const xs = run.map(([x]) => x),
      ys = run.map(([, y]) => y),
      left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...ys),
      bottom = Math.max(...ys),
      home = { x: ((left + right) / 2) * M, y: ((top + bottom) / 2) * M }
    others.push({
      ...home,
      always: true,
      make: (random) =>
        map.dark
          ? []
          : [ROOSTER, 0, 1, 2, 0, 1, 0, 2, 1].flatMap((coat) => {
              for (let i = 0; i < 20; i++) {
                const at = {
                    x: (left + random() * (right - left)) * M,
                    y: (top + random() * (bottom - top)) * M,
                  },
                  one = new Hen(map, random, home, coat, at, run)
                if (one.allowed(at.x, at.y)) return [one]
              }
              return []
            }),
    })
  }
  return [
    ...storks,
    ...shore,
    ...ducks,
    ...hares,
    ...foxes,
    ...hedgehogs,
    ...buzzards,
    ...others,
    ...flocks,
  ]
}
