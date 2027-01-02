import type { Spot } from '../map/footway'
import { type GameMap, M } from '../map/map'
import type { Corner } from '../map/passers'
import { landing } from '../map/village'
import type { Roads } from '../vehicles/roads'
import { byCar } from './bycar'
import { onFoot } from './onfoot'

/** How the player moves: along the streets, on paths, too, or through the air. */
export type Means = 'car' | 'foot' | 'air'

export interface Traveller extends Spot {
  means: Means
  /** Where a car heads. */
  u: number
  v: number
}

/** The way to the goal. */
export interface Route {
  points: Spot[]
  /** How far each point is from the first, in units. */
  far: number[]
  /** From here on it is only for walking, in units from the first point. */
  walk: number
  /** One cannot get quite to the goal. */
  short: boolean
}

/** So long it may take in one frame to look for the way, in milliseconds. */
const BUDGET = 5
/** Whoever is so far away from the way gets a new one, in units. */
const OFF = { foot: 12 * M, car: 16 * M, air: 0 }
/** Seconds until a new way is looked for again. */
const PATIENCE = 2
/** A goal that has moved so far needs a new way. */
const MOVED = 15 * M
/** The goal is reached from so far away. */
const THERE = { foot: 3 * M, car: 12 * M, air: 20 * M }
/** The last part is shown for walking if the goal is further from the street. */
const ASIDE = 14 * M
/** The player is looked for on the way so far back and ahead. */
const BACK = 10 * M,
  AHEAD = 60 * M
/** The arrow points to where the way is after so many units. */
const SIGHT = 10 * M

const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y)

/** Joins points to a way; from number `walk` on it is only for walking. */
function route(points: Spot[], walk: number, short: boolean): Route {
  let sum = 0
  const far = points.map((p, i) => (sum += i ? distance(points[i - 1], p) : 0))
  return { points, far, walk: far[walk] ?? sum, short }
}

/** The place after so many units of a way. */
export function along({ points, far }: Route, at: number): Spot {
  let i = far.findIndex((f) => f >= at)
  if (i < 0) i = points.length - 1
  if (!i) return points[0]
  const part = Math.min(1, (at - far[i - 1]) / (far[i] - far[i - 1] || 1)),
    [a, b] = [points[i - 1], points[i]]
  return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part }
}

/** Leads the player to a place and finds a new way whenever they leave the old one. */
export class Navigation {
  goal: (Spot & { name: string }) | null = null
  /** Where the goal is now, if it moves; null if it is gone. */
  private chased?: () => Spot | null
  route: Route | null = null
  /** How far the player has come on the way, in units. */
  at = 0
  /** Is there no way at all? */
  lost = false
  private readonly map: GameMap
  private readonly roads: Roads
  private readonly net: readonly Corner[]
  /** Hears when the player has arrived or must walk on. */
  private readonly say: (text: string, there: boolean) => void
  private search?: Generator<void, Route | null>
  private means?: Means
  private wait = 0
  private told = false
  private man: Spot = { x: 0, y: 0 }

  constructor(
    map: GameMap,
    roads: Roads,
    net: readonly Corner[],
    say: (text: string, there: boolean) => void,
  ) {
    this.map = map
    this.roads = roads
    this.net = net
    this.say = say
  }

  /**
   * Leads the player to the free place nearest to a point. `chased` tells where
   * the goal is now, if it can move. `seated`: nobody has to get out for it.
   */
  start(name: string, to: Spot, chased?: () => Spot | null, seated = false) {
    this.stop()
    this.chased = chased
    this.goal = { name, ...(landing(this.map, to) ?? { x: to.x, y: to.y }) }
    this.told = seated
  }

  stop() {
    this.goal = this.route = null
    this.chased = undefined
    this.search = this.means = undefined
    this.at = this.wait = 0
    this.told = this.lost = false
  }

  /** How many metres are left; in the air or without a way as the crow flies. */
  get left() {
    const { goal, route, at, man } = this
    if (!goal) return 0
    return (
      (route ? route.far[route.far.length - 1] - at : distance(man, goal)) / M
    )
  }

  /** Where to go now. */
  get ahead(): Spot | null {
    const { route, at } = this
    return route ? along(route, at + SIGHT) : this.goal
  }

  /** Call it for every frame, after the player has moved. */
  update(seconds: number, man: Traveller) {
    this.chase()
    const { goal } = this
    if (!goal) return
    this.man = { x: man.x, y: man.y }
    this.wait -= seconds
    if (man.means !== this.means) {
      // To a goal that moves the old way is good enough for a moment.
      if (this.means || man.means === 'air') this.route = null
      this.means = man.means
      this.search = man.means === 'air' ? undefined : this.look(man, goal)
      this.wait = PATIENCE
    }
    if (this.search) this.think()
    const { route } = this
    if (!route) {
      if (distance(man, goal) < THERE[man.means]) this.arrive()
      return
    }
    const off = this.follow(route, man),
      end = man.means === 'car' ? route.walk : route.far[route.far.length - 1],
      last = along(route, end)
    if (
      end - this.at < THERE[man.means] &&
      distance(man, last) < THERE[man.means] * 1.7
    ) {
      if (end === route.far[route.far.length - 1]) return this.arrive()
      if (!this.told) this.say('Ab hier geht es zu Fuß weiter.', false)
      this.told = true
      return
    }
    if (off > OFF[man.means] && !this.search && this.wait <= 0) {
      this.search = this.look(man, goal)
      this.wait = PATIENCE
    }
  }

  /**
   * Looks for a new way once the goal has moved on. The old one stays meanwhile. That the
   * goal is gone counts at once: on a slow device a search goes on for many seconds.
   */
  private chase() {
    const { goal, chased } = this
    if (!goal || !chased || this.wait > 0) return
    const now = chased()
    if (!now) {
      this.stop()
      this.say(`${goal.name} ist nicht mehr da.`, false)
    } else if (!this.search && distance(now, goal) > MOVED) {
      Object.assign(goal, landing(this.map, now) ?? { x: now.x, y: now.y })
      this.means = undefined
    }
  }

  private arrive() {
    const { goal, route } = this
    this.stop()
    this.say(
      route?.short
        ? `Näher kommt man nicht heran: ${goal!.name}`
        : `Du bist da: ${goal!.name}`,
      true,
    )
  }

  /** Goes on with the search as long as there is time. */
  private think() {
    const until = performance.now() + BUDGET
    do {
      const { done, value } = this.search!.next()
      if (!done) continue
      this.search = undefined
      this.lost = !value
      if (value) {
        this.route = value
        this.at = 0
      }
      return
    } while (performance.now() < until)
  }

  /** Finds out how far the player has come. Returns how far they are from the way. */
  private follow({ points, far }: Route, man: Spot) {
    let off = Infinity,
      at = this.at
    for (let i = 1; i < points.length; i++) {
      if (far[i] < this.at - BACK) continue
      if (far[i - 1] > this.at + AHEAD) break
      const [a, b] = [points[i - 1], points[i]],
        u = b.x - a.x,
        v = b.y - a.y,
        t = Math.max(
          0,
          Math.min(
            1,
            ((man.x - a.x) * u + (man.y - a.y) * v) / (u * u + v * v || 1),
          ),
        ),
        d = Math.hypot(a.x + u * t - man.x, a.y + v * t - man.y)
      if (d < off) {
        off = d
        at = far[i - 1] + (far[i] - far[i - 1]) * t
      }
    }
    this.at = at
    return off
  }

  private *look(man: Traveller, goal: Spot): Generator<void, Route | null> {
    const { map, roads, net } = this
    if (man.means === 'car') {
      const way = byCar(map, roads, net, man, goal, man)
      if (way) {
        const end = way[way.length - 1]
        if (distance(end, goal) < ASIDE)
          return route(way, way.length - 1, false)
        const rest = yield* onFoot(map, end, goal)
        return route([...way, ...rest.way.slice(1)], way.length - 1, rest.short)
      }
    }
    const { way, short } = yield* onFoot(map, man, goal)
    return way.length > 1 || !short ? route(way, 0, short) : null
  }
}
