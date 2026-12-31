import { Animal, type Home } from './animals'
import { type Canvas, type Ctx, disc, hash, R, type SeasonName } from './art'
import { CROPS, type GameMap, M } from './map'
import { type Car, sided } from './creatures'
import { treeAt } from './flora'
import type { Side, Walker } from './player'

// Wild animals that are shy: birds, ducks, hares and squirrels.

const EYE = '#1c1620'

interface Point {
  x: number
  y: number
}

/** The colours of a bird: back, wing, belly, head, beak. */
type Feathers = [string, string, string, string, string]

export const BIRDS = {
  sparrow: ['#9a6f48', '#6d4c30', '#d8c8ae', '#8a8078', '#4a4038'],
  blackbird: ['#26242c', '#17161c', '#302e38', '#26242c', '#f0a020'],
  robin: ['#8a7656', '#6e5c42', '#efe8da', '#e2662a', '#3a302a'],
  tit: ['#7d9a4c', '#5a7fa8', '#f0d84a', '#20222c', '#20222c'],
  crow: ['#22222c', '#14141c', '#2a2a36', '#22222c', '#3a3a44'],
} satisfies Record<string, Feathers>
export type BirdName = keyof typeof BIRDS

export type Pose = 'stand' | 'peck' | 'up' | 'down'

export function bird(name: BirdName, side: Side, pose: Pose): Canvas {
  const [back, wing, belly, head, beak] = BIRDS[name],
    big = name === 'crow' ? 1.6 : name === 'blackbird' ? 1.25 : 1,
    flying = pose === 'up' || pose === 'down'
  return sided(Math.ceil(10 * big), Math.ceil(9 * big), side, (g) => {
    // Sizes are given for a sparrow, larger birds are drawn with more pixels.
    const r = (x: number, y: number, w: number, h: number, c: string) =>
      R(g, x * big, y * big, w * big + 0.25, h * big + 0.25, c)
    const y = flying ? 3.5 : 3
    r(0.5, y, 2, 1, wing)
    r(2, y, 4, 2.5, back)
    r(2.5, y + 1.5, 3.5, 1.5, belly)
    if (!flying) {
      r(3.5, 6, 0.5, 1.5, beak)
      r(5, 6, 0.5, 1.5, beak)
      r(2, y + 0.5, 2.5, 1, wing)
    } else if (pose === 'up') r(2.5, 0.5, 2, 3.5, wing)
    else r(2.5, 5, 2, 2.5, wing)
    const hx = pose === 'peck' ? 6 : 5.5,
      hy = pose === 'peck' ? 4.5 : y - 2
    r(hx, hy, 2.5, 2.5, head)
    if (name === 'tit') r(hx + 1, hy + 1, 1.5, 1, '#ffffff')
    r(hx + 1.5, hy + 0.5, 0.5, 0.5, name === 'crow' ? '#8a8a98' : EYE)
    if (pose === 'peck') r(hx + 1.5, hy + 2.5, 0.5, 1, beak)
    else r(hx + 2.5, hy + 1, 1, 0.5, beak)
  })
}

/** Animals that look only to the left or to the right, and that also fear cars. */
abstract class Wild extends Animal {
  protected override readonly reach: number = 0

  override turn(dx: number) {
    if (Math.abs(dx) > 0.05) this.side = dx < 0 ? 1 : 2
  }
  override update(seconds: number, man: Walker, car: Car | null = null) {
    // The driver is not seen, only the car, which is larger and louder.
    super.update(
      seconds,
      car && Math.abs(car.speed) > 5 ? (car as unknown as Walker) : man,
    )
  }
}

export class Bird extends Wild {
  protected readonly wide = 1
  protected readonly range = 5 * M
  readonly name: BirdName
  private up = 0
  private away: Point | null = null
  private time = 0

  constructor(
    map: GameMap,
    random: () => number,
    home: Point,
    name: BirdName,
    at: Point = home,
  ) {
    super(map, random, home, 0, at)
    this.name = name
    this.time = random() * 9
  }
  override get height() {
    // On the ground it hops instead of walking.
    return this.away
      ? this.up
      : this.step
        ? Math.abs(Math.sin(this.time * 14)) * 1.5
        : 0
  }
  get flying() {
    return !!this.away
  }
  override allowed(x: number, y: number) {
    return (
      super.allowed(x, y) &&
      this.map.edge(1, x, y) > 3 &&
      this.map.edge(0, x, y) > 1
    )
  }
  private get pose(): Pose {
    if (this.away) return Math.floor(this.time * 11) % 2 ? 'up' : 'down'
    return !this.goal && Math.floor(this.time * 2.6) % 5 < 2 ? 'peck' : 'stand'
  }
  look() {
    return `${this.name}${this.side}${this.pose}`
  }
  draw() {
    return bird(this.name, this.side, this.pose)
  }
  protected roam(seconds: number, man: Walker) {
    this.time += seconds
    if (
      !this.away &&
      this.distance(man) < (this.name === 'robin' ? 2.5 : 4.5) * M
    ) {
      const turn =
        Math.atan2(this.y - man.y, this.x - man.x) + (this.random() - 0.5) * 1.2
      this.away = { x: Math.cos(turn), y: Math.sin(turn) }
      this.turn(this.away.x)
    }
    if (!this.away) return this.wander(16, seconds)
    this.x += this.away.x * 95 * seconds
    this.y += this.away.y * 60 * seconds
    this.up += 46 * seconds
    if (this.up > 170) this.gone = true
  }
}

export class Duck extends Wild {
  protected readonly wide = 4
  protected readonly range = 14 * M
  private time = 0

  /** Only on open water, not under a bridge. */
  override allowed(x: number, y: number) {
    const { map } = this
    return (
      [-3, 3].every((d) => map.water(x + d, y) < -4) &&
      map.water(x, y - 5) < -1 &&
      map.edge(1, x, y) > 8 &&
      map.edge(2, x, y) > 6 &&
      map.walk(x, y) > 6 &&
      Math.hypot(x - this.home.x, y - this.home.y) < this.range
    )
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
  private get pose() {
    if (this.goal) return this.frame % 2 ? 'long' : 'short'
    return this.rest % 4 < 1.6 ? 'up' : 'sit'
  }
  override get height() {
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

/** Which birds are where: many at the houses, crows on the fields. */
export function birdAt(
  cover: string,
  homely: boolean,
  season: SeasonName,
  r: number,
): BirdName {
  if (cover in CROPS) return 'crow'
  if (cover === 'forest')
    return r < 0.4 ? 'blackbird' : r < 0.75 ? 'tit' : 'robin'
  // Robins come to the houses when it is cold.
  if (homely) {
    if (r < (season === 'winter' ? 0.4 : 0.12)) return 'robin'
    return r < 0.65 ? 'sparrow' : r < 0.82 ? 'tit' : 'blackbird'
  }
  return r < 0.25 ? 'crow' : r < 0.6 ? 'blackbird' : 'sparrow'
}
const FLOCK: Record<BirdName, number> = {
  sparrow: 4,
  crow: 3,
  tit: 2,
  blackbird: 1,
  robin: 1,
}

/** The places of one kind of animal: one in some squares of a grid, if it may live there. */
function scatter(
  map: GameMap,
  size: number,
  share: number,
  seed: number,
  settle: (home: Point, r: number) => Home | null,
): Home[] {
  const homes: Home[] = []
  for (let v = 0; v < map.H / size; v++)
    for (let u = 0; u < map.W / size; u++) {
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
  return homes
}

const zero = () => 0

export function wildlife(map: GameMap): Home[] {
  const birds = scatter(map, 18, 0.34, 131, (home, r) => {
      if (!new Bird(map, zero, home, 'crow').allowed(home.x, home.y))
        return null
      const cover = map.cover(home.x, home.y)
      return {
        ...home,
        make: (random) => {
          const name = birdAt(
              cover,
              map.homely(home.x / M, home.y / M),
              map.season,
              r,
            ),
            flock: Bird[] = []
          for (let n = 0; n < FLOCK[name]; n++) {
            const at = {
              x: home.x + n * (random() - 0.5) * 22,
              y: home.y + n * (random() - 0.5) * 16,
            }
            const one = new Bird(map, random, home, name, at)
            if (one.allowed(at.x, at.y)) flock.push(one)
          }
          return flock
        },
      }
    }),
    ducks = scatter(map, 5, 0.4, 141, (home) =>
      new Duck(map, zero, home, 0).allowed(home.x, home.y)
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
    hares = scatter(map, 60, 0.45, 151, (home) =>
      ['meadow', 'furrow', 'beet'].includes(map.cover(home.x, home.y)) &&
      new Hare(map, zero, home, 0).allowed(home.x, home.y)
        ? { ...home, make: (random) => [new Hare(map, random, home, 0)] }
        : null,
    ),
    squirrels: Home[] = []
  map.world.things.forEach(([kind, x, y], i) => {
    if (kind !== 'tree' || hash(i, 3, 161) > 0.035) return
    if (!['oak', 'beech', 'chestnut', 'lime'].includes(treeAt(map, x, y)))
      return
    const home = { x: x * M, y: y * M + 2 }
    squirrels.push({
      ...home,
      make: (random) => [new Squirrel(map, random, home, 0)],
    })
  })
  return [...birds, ...ducks, ...hares, ...squirrels]
}
