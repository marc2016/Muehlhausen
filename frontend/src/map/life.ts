import { Animal, type Home, Horse, homes } from './animals'
import type { Canvas, Look } from './art'
import { fewer } from './crowd'
import { beneath } from './beneath'
import { CHILDREN } from './children'
import { bubble, type Car, Creature, seenFrom } from './creatures'
import { type GameMap, type Item, M } from './map'
import {
  type Air,
  type Corner,
  corners,
  FAIR,
  type Kid,
  Passer,
  PEOPLE,
} from './passers'
import { fits, type Obstacles, type Walker } from './player'
import { wildlife } from './wildlife'

/** A part of the map in units. */
export interface View {
  x: number
  y: number
  w: number
  h: number
}
/** So far outside the view animals wake up, and twice as far they are dropped. */
const AWAKE = 20 * M
/** How many passers-by there are, and how far outside the view they start and end. */
const PASSERS = 10
const NEAR = 5 * M
/** The part of the passers-by who are children while it is light. */
const YOUNG = 0.3
/** Homes are sorted into squares of this size. */
const SQUARE = 512
const FAR = 50 * M
/** From so far away somebody comes to help. */
const HELP = 45 * M

const outside = (view: View, { x, y }: { x: number; y: number }) =>
  Math.max(view.x - x, x - view.x - view.w, view.y - y, y - view.y - view.h)

const far = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y)

const nearest = (cars: Car[], { x, y }: Creature) => {
  let best: Car | undefined,
    least = Infinity
  for (const car of cars) {
    const far = (car.x - x) ** 2 + (car.y - y) ** 2
    if (far < least) [best, least] = [car, far]
  }
  return best
}

/** How far in front words are drawn: before everything else. */
export const SAID = 1e7

/** Everything that moves by itself near the player: animals and passers-by. */
export class Life {
  private readonly map: GameMap
  private readonly random: () => number
  private readonly homes: Home[]
  /** In which square of the map each home is, and its place in the list. */
  private squares: Map<number, number[]> | null = null
  private readonly places = new Map<Home, number>()
  /** Homes whose animals depend on the season and the time of day. */
  private readonly wild: Set<Home>
  /** Those whose animals belong to another time and are still there. */
  private readonly late = new Set<Home>()
  private time = ''
  private readonly corners: Corner[]
  /** All streets, also those where nobody lives. */
  readonly net: Corner[]
  private readonly awake = new Map<Home, Creature[]>()
  private passers: Passer[] = []
  /** Those who come from elsewhere, such as the postman. */
  visitors: Creature[] = []
  /** Horses that somebody leads. */
  led: Creature[] = []
  /** Horses that are not on their pasture, and those of them that graze elsewhere. */
  private readonly away = new Set<number>()
  private readonly strays = new Map<number, Home>()
  /** What drives through the village by itself. */
  traffic: Car[] = []
  /** The time of year and the weather; the game keeps them up to date. */
  readonly air: Air = { ...FAIR }
  private readonly pictures = new Map<string, Canvas>()
  /** The identity of each bubble, as long as its speaker lives. */
  private readonly bubbles = new WeakMap<Creature, object>()
  private opened = false
  /** What is in the way, and the same as it is in this picture. */
  private readonly all: Obstacles
  private obstacles: Obstacles
  /** Looking for a way takes long, so only one of them does it in each picture. */
  private readonly looks = { left: 0 }
  /** How many in a row found no way to where help is needed. */
  private lost = 0

  /** `obstacles` stop everyone; the game adds parked cars to those of the map. */
  constructor(
    map: GameMap,
    obstacles: Obstacles = map,
    random: () => number = Math.random,
  ) {
    this.all = obstacles
    // The homes ask for thousands of places.
    this.obstacles = obstacles.sorted?.() ?? obstacles
    // The same map, only that more is in the way.
    this.map = Object.create(map, {
      blocked: {
        value: (x: number, y: number) => this.obstacles.blocked(x, y),
      },
    }) as GameMap
    this.random = random
    this.net = corners(map)
    this.wild = new Set(fewer(wildlife(this.map)))
    this.homes = [...fewer(homes(this.map)), ...this.wild]
    this.corners = this.net.filter(
      (c) => c.lively && c.next.some((n) => n.lively),
    )
  }

  get creatures(): Creature[] {
    return [
      ...[...this.awake.values()].flat(),
      ...this.passers,
      ...this.visitors,
      ...this.led,
    ]
  }

  /**
   * The homes that may wake up or fall asleep, in their order. There are
   * thousands, and only those near the view or awake have to be looked at.
   */
  private nearHomes(view: View): Home[] {
    const { homes, places } = this,
      cell = (a: number) => Math.floor(a / SQUARE)
    if (!this.squares) {
      this.squares = new Map()
      places.clear()
      for (const [n, home] of homes.entries()) {
        const key = cell(home.y) * 1e4 + cell(home.x),
          there = this.squares.get(key)
        if (there) there.push(n)
        else this.squares.set(key, [n])
        places.set(home, n)
      }
    }
    const found = new Set<number>()
    for (const home of this.awake.keys()) {
      const n = places.get(home)
      if (n !== undefined) found.add(n)
    }
    for (let j = cell(view.y - AWAKE); j <= cell(view.y + view.h + AWAKE); j++)
      for (
        let i = cell(view.x - AWAKE);
        i <= cell(view.x + view.w + AWAKE);
        i++
      )
        for (const n of this.squares.get(j * 1e4 + i) ?? []) found.add(n)
    return [...found].sort((a, b) => a - b).map((n) => homes[n])
  }

  /**
   * Moves everything on by `seconds`. The player may sit in `car`. Nobody `pushes`
   * them where they are not on foot, such as on a bench or in the air.
   */
  update(
    seconds: number,
    man: Walker,
    view: View,
    car: Car | null = null,
    pushes = true,
  ) {
    this.obstacles = this.all.sorted?.() ?? this.all
    const time = `${this.map.season}${this.map.dark}`
    if (time !== this.time) {
      this.time = time
      for (const home of this.awake.keys())
        if (this.wild.has(home)) this.late.add(home)
    }
    for (const home of this.nearHomes(view)) {
      const far = outside(view, home)
      if (
        far > AWAKE * 2 ||
        // Day and night animals take turns where nobody sees it.
        (this.late.has(home) &&
          far > NEAR &&
          this.awake.get(home)!.every((c) => c.gone || outside(view, c) > NEAR))
      ) {
        this.awake.delete(home)
        this.late.delete(home)
      }
      if (far < AWAKE && !this.awake.has(home))
        this.awake.set(
          home,
          home
            .make(this.random)
            .filter(
              (c) =>
                this.strays.get((c as Horse).id) === home ||
                !(c instanceof Horse && this.away.has(c.id)),
            ),
        )
    }
    this.passers = this.passers.filter((p) => {
      const far = outside(view, p)
      // When it gets dark children go home, where nobody sees them vanish.
      return p.kid !== null && this.map.dark ? far < NEAR : far < FAR * 1.5
    })
    // Whoever was sent somewhere since the last picture has looked already.
    this.looks.left = Math.max(0, Math.min(1, this.looks.left + 1))
    this.invite(view)
    const cars = car ? [car, ...this.traffic] : this.traffic
    for (const c of this.creatures) {
      // Whoever comes to help is not scared by those who wait and honk.
      const all = c instanceof Passer && c.busy ? (car ? [car] : []) : cars
      c.update(seconds, man, nearest(all, c) ?? null)
    }
    if (car) this.halt(car)
    else if (pushes) this.pushAside(man)
  }

  /** The pictures of all who are awake, and of what they say. */
  view(): Item[] {
    return this.creatures.flatMap((c) => (c.gone ? [] : this.items(c)))
  }

  /** Takes a horse from wherever it grazes; it is up to others now where it is. */
  take(id: number) {
    this.away.add(id)
    const stray = this.strays.get(id)
    if (stray) {
      this.homes.splice(this.homes.indexOf(stray), 1)
      this.squares = null
      this.strays.delete(id)
      this.awake.delete(stray)
    }
    for (const [home, there] of this.awake)
      if (home.horses)
        this.awake.set(
          home,
          there.filter((c) => (c as Horse).id !== id),
        )
  }

  /** Lets a horse graze around a place in a meadow. */
  graze(id: number, { x, y }: { x: number; y: number }) {
    this.take(id)
    const at = { x, y },
      home: Home = {
        ...at,
        always: true,
        make: (random) => [new Horse(this.map, random, at, id)],
      }
    this.strays.set(id, home)
    this.homes.push(home)
    this.squares = null
  }

  /** The horse will be on its own pasture again. */
  sendHome(id: number) {
    this.take(id)
    this.away.delete(id)
  }

  /** The place in a meadow nearest to a point where a horse can graze, if any is close. */
  meadow(at: { x: number; y: number }): { x: number; y: number } | null {
    for (let far = 0; far <= 32; far += 8)
      for (let i = 0; i < (far ? 8 : 1); i++) {
        const x = at.x + Math.cos((i / 4) * Math.PI) * far,
          y = at.y + Math.sin((i / 4) * Math.PI) * far
        if (new Horse(this.map, this.random, { x, y }, 0).allowed(x, y))
          return { x, y }
      }
    return null
  }

  /** The nearest animal that the player can pet from here. */
  pettable(man: Walker): Animal | undefined {
    let best: Animal | undefined
    for (const c of [...this.awake.values()].flat())
      if (
        c instanceof Animal &&
        c.canBePetted(man) &&
        (!best || c.distance(man) < best.distance(man))
      )
        best = c
    return best
  }

  /** Somebody gets out of a car and goes on along the street on foot. */
  alight(
    person: number | Look,
    at: { x: number; y: number },
    [from, to]: [Corner, Corner],
    words: string,
  ) {
    const passer = this.passer(from, to, person)
    passer.start(at, words)
    this.passers.push(passer)
  }

  /** A passer-by who is near enough to go to a place; then no more one of these. */
  recruit(at: { x: number; y: number }, far: number): Passer | undefined {
    const i = this.passers.findIndex((p) => p.idle && p.distance(at) < far)
    return i < 0 ? undefined : this.passers.splice(i, 1)[0]
  }

  /** Somebody who is on this street, for a place that nobody has seen yet. */
  stranger([from, to]: [Corner, Corner], unlike: Passer[] = []) {
    let person = Math.floor(this.random() * PEOPLE.length)
    for (let i = 0; i < PEOPLE.length; i++)
      if (unlike.some((p) => p.person === person))
        person = (person + 1) % PEOPLE.length
    return new Passer(this.map, this.random, from, to, person, this.air)
  }

  /**
   * Finds somebody nearby who walks to a place, or who comes along out of view.
   * Null if nobody can get there.
   */
  help(to: { x: number; y: number }, view: View, words: string): Passer | null {
    const near = this.passers
        .filter((p) => p.idle && p.distance(to) < HELP)
        .sort((a, b) => a.distance(to) - b.distance(to))
        .slice(0, 2),
      // Only one looks for the way at a time; the next call asks another one.
      who = near[this.lost++ % (near.length + 1)] ?? this.comer(to, view)
    if (!who?.send(to, words)) return null
    this.lost = 0
    if (!this.passers.includes(who)) this.passers.push(who)
    return who
  }

  /** Somebody in work clothes comes from out of view, or null if there is no way. */
  fetch(
    look: Look,
    to: { x: number; y: number },
    view: View,
    words: string,
  ): Passer | null {
    const who = this.comer(to, view, look)
    if (!who?.send(to, words)) return null
    this.passers.push(who)
    return who
  }

  /** Somebody who sets out at a corner out of view. */
  private comer(
    to: { x: number; y: number },
    view: View,
    person: number | Look = Math.floor(this.random() * PEOPLE.length),
  ): Passer | null {
    const from = this.corners
      .filter((c) => outside(view, c) > NEAR && far(c, to) < 2 * HELP)
      .sort((a, b) => far(a, to) - far(b, to))[0]
    if (!from) return null
    const next = from.next.find((c) => c.lively) ?? from.next[0]
    return this.passer(from, next, person)
  }

  /** Somebody is no longer on foot. */
  board(passer: Passer) {
    this.passers = this.passers.filter((p) => p !== passer)
  }

  /** Lets new passers-by start at street corners, out of view once the map is open. */
  private invite(view: View) {
    const start = this.corners.filter((c) => {
      const far = outside(view, c)
      return far < FAR && (!this.opened || far > NEAR)
    })
    // Few corners mean few houses, and there fewer people walk. Bad weather keeps
    // most at home.
    const { rain, storm } = this.air,
      wanted = Math.ceil(
        Math.min(PASSERS, start.length / 3) * (1 - 0.3 * rain - 0.4 * storm),
      )
    if (this.passers.length > wanted) {
      // Who is out of view is home already, one after the other.
      const home = this.passers.findIndex((p) => outside(view, p) > NEAR)
      if (home >= 0 && storm > 0.5) this.passers.splice(home, 1)
    }
    while (this.passers.length < wanted) {
      const from = this.pick(start),
        to = this.pick(from.next.filter((c) => c.lively)),
        young = this.random() < YOUNG && !this.map.dark,
        n = this.random(),
        person = young
          ? { kid: Math.floor(n * CHILDREN.length) }
          : Math.floor(n * PEOPLE.length),
        passer = this.passer(from, to, person)
      // Off the corner the start may be in view or blocked; the next picture tries again.
      if (
        !fits(this.map, passer.x, passer.y) ||
        (this.opened &&
          (outside(view, passer) < NEAR || this.looks.left <= 0)) ||
        !passer.free()
      )
        break
      this.passers.push(passer)
    }
    this.opened = true
  }
  private passer(from: Corner, to: Corner, person: number | Look | Kid) {
    const { map, random, air, looks } = this
    return new Passer(map, random, from, to, person, air, looks)
  }
  private pick<T>(list: T[]): T {
    return list[Math.floor(this.random() * list.length)]
  }

  /** A car stops in front of those who did not get away, or pushes them aside. */
  private halt(car: Car) {
    for (const c of this.creatures) {
      if (c.gone || !c.girth) continue
      const { ahead, beside, aside } = seenFrom(car, c),
        room = car.size.width / 2 + c.girth / 2 - Math.abs(beside)
      if (room <= 0 || ahead > c.girth || ahead < -car.size.length) continue
      const near = beside < 0 ? -1 : 1,
        free = [near, -near]
          .map((side) => {
            const way = side === near ? room : car.size.width + c.girth - room
            return {
              x: c.x + aside.x * side * way,
              y: c.y + aside.y * side * way,
            }
          })
          .find(({ x, y }) => c.allowed(x, y))
      if (ahead < 0 && free) Object.assign(c, free)
      else if (ahead > -car.size.length / 2) car.speed = 0
    }
  }

  /** Nobody walks through a cow or a passer-by. */
  private pushAside(man: Walker) {
    for (const c of this.creatures) {
      const far = c.distance(man)
      if (far >= c.girth) continue
      const dx = far ? (man.x - c.x) / far : 1,
        dy = far ? (man.y - c.y) / far : 0,
        x = c.x + dx * c.girth,
        y = c.y + dy * c.girth
      if (fits(this.map, x, man.y)) man.x = x
      if (fits(this.map, man.x, y)) man.y = y
    }
  }

  private items(c: Creature): Item[] {
    const picture = this.picture(c.look(), () => c.draw()),
      up = c.height,
      x = c.x - picture.w / 2,
      y = c.y + 1 - picture.h - up,
      shown = c.swims ? beneath(this.map, picture, x, y) : picture
    if (!shown) return []
    const list: Item[] = [
      {
        id: c,
        c: shown,
        x,
        y,
        // High in the air it is in front of the trees that it flies past.
        base: up > 10 ? c.y + up * 2 : c.y,
      },
    ]
    if (c.words) {
      const words = this.picture(`"${c.words}`, () => bubble(c.words))
      let id = this.bubbles.get(c)
      if (!id) this.bubbles.set(c, (id = {}))
      list.push({
        id,
        c: words,
        x: c.x - words.w / 2,
        y: c.y - picture.h - words.h,
        base: SAID,
      })
    }
    return list
  }
  private picture(key: string, draw: () => Canvas) {
    let c = this.pictures.get(key)
    if (!c) this.pictures.set(key, (c = draw()))
    return c
  }
}
