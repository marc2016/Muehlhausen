import { type Air, FAIR } from './greetings'
import { Animal, Deer, type Home, Horse, moving } from './animals'
import { search, type Spot } from './footway'
import { type Canvas, hash, type Look } from './art'
import { fewer } from './crowd'
import { beneath } from './beneath'
import { CHILDREN } from './children'
import { bubble, type Car, Creature, seenFrom } from './creatures'
import {
  type Company,
  doorOf,
  householdOf,
  indoors,
  OTHERS,
  sleeps,
  type Villager,
} from './households'
import { doorsOf } from './houses'
import { LeashedDog } from './leash'
import { type GameMap, type Item, M } from './map'
import { type Outing, type Place, type Stop, Ways } from './outings'
import { type Corner, corners, type Kid, Passer, PEOPLE } from './passers'
import { fits, type Obstacles, type Walker } from './player'
import { legOf, plansOf, type Trip, tripAt } from './plans'
import { AFTERNOON, type Day } from './routine'
import { Scout, type Steps, whole } from './scout'
import { settling } from './wildlife'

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
/** When fewer than this share are out, those who still are go home. */
const LATE = 0.4
/** The part of the passers-by who are children while it is light. */
const YOUNG = 0.3
/** Homes are sorted into squares of this size. */
const SQUARE = 512
const FAR = 50 * M
/** From so far away somebody comes to help. */
const HELP = 45 * M
/** People from so far away come past on their ways. */
const AROUND = 250 * M
/**
 * So many places are looked at in each picture when somebody looks for a way; that takes
 * about a millisecond and a half.
 */
const SEARCHED = 400
/** So many milliseconds of each frame are for new pictures of people and animals. */
const DRAWING = 2
/** So many of these pictures are kept, about 15 MB. */
const MOST = 600
/** So far somebody walks to work. */
const WALK = 500 * M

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

/** Where one steps in at the shops. */
export function shopDoors(map: GameMap): Spot[] {
  return map.world.buildings
    .filter((b) => b.shop)
    .flatMap((shop) => {
      const x = shop.x * M + doorsOf(shop)[0],
        y = (shop.y + shop.h) * M
      // What stands there leaves no room right at the wall.
      for (let off = 6; off < 2 * M; off += 2)
        if (fits(map, x, y + off)) return [{ x, y: y + off }]
      return []
    })
}

const TO_TRAIN = ['Muss zum Zug!', 'Der Zug wartet nich!']
const FROM_TRAIN = ['Grad ausm Zug gestiegen.', 'War ganz schön voll im Zug.']

/** The stations of the villages, as far as those who walk there have to know them. */
export interface Stations {
  /** Is the station near this home in view? */
  awake(home: Spot): boolean
  /** Where one gets onto the platform; undefined while the way is looked for. */
  goal(home: Spot, id: number): Place | null | undefined
}

/** Somebody who would be in the streets now. */
interface Walk {
  who: Villager
  trip: Trip
  back: boolean
  /** Their door is near the view. */
  near: boolean
}

/** How far in front words are drawn: before everything else. */
export const SAID = 1e7

/** How wide the body in a picture is: people stand upright, animals on four legs do not. */
const bodyOf = ({ w, h }: Canvas) => (h > w ? Math.min(11, w * 0.6) : w * 0.7)

/** Everything that moves by itself near the player: animals and passers-by. */
export class Life {
  private readonly map: GameMap
  private readonly random: () => number
  private homes: Home[] = []
  /** In which square of the map each home is, and its place in the list. */
  private squares: Map<number, number[]> | null = null
  private readonly places = new Map<Home, number>()
  /** Homes whose animals depend on the season and the time of day. */
  private wild = new Set<Home>()
  /** Those whose animals belong to another time and are still there. */
  private readonly late = new Set<Home>()
  private time = ''
  private readonly corners: Corner[]
  /** All streets, also those where nobody lives. */
  readonly net: readonly Corner[]
  private readonly awake = new Map<Home, Creature[]>()
  private passers: Passer[] = []
  /** Those who come from elsewhere, such as the postman. */
  visitors: Creature[] = []
  /** Where the villagers take the train. */
  stations: Stations | null = null
  /** Horses that somebody leads. */
  led: Creature[] = []
  /** Horses that are not on their pasture, and those of them that graze elsewhere. */
  private readonly away = new Set<number>()
  private readonly strays = new Map<number, Home>()
  /** What drives through the village by itself. */
  traffic: Car[] = []
  /** The time of year and the weather; the game keeps them up to date. */
  readonly air: Air = { ...FAIR }
  private now: Day = AFTERNOON
  /** The front doors of the houses; `shops` has those of the shops. */
  readonly doors: readonly Spot[]
  private readonly shops: Spot[]
  private readonly ways: Ways
  private readonly pictures = new Map<string, Canvas>()
  /** What was last seen of each, until their next picture is drawn. */
  private readonly last = new WeakMap<Creature, Canvas>()
  /** Until then new pictures may still be drawn in this frame. */
  private until = Infinity
  /** The identity of each bubble, as long as its speaker lives. */
  private readonly bubbles = new WeakMap<Creature, object>()
  private opened = false
  /** When somebody was last seen to come home, in hours. */
  private readonly back = new Map<number, number>()
  /** Whom the player may have seen leave, and for which of their trips. */
  private readonly left = new Map<number, number>()
  /** Seconds until the houses are asked again who is about to leave. */
  private rest = 0
  /** What is in the way, and the same as it is in this picture. */
  private readonly all: Obstacles
  private obstacles: Obstacles
  /** Looking for a way takes long, so only one of them does it in each picture. */
  private readonly scout = new Scout()
  /** How many in a row found no way to where help is needed. */
  private lost = 0

  /** `obstacles` stop everyone; the game adds parked cars to those of the map. */
  constructor(
    map: GameMap,
    obstacles: Obstacles = map,
    random: () => number = Math.random,
    doors: readonly Spot[] = [],
    later = false,
  ) {
    this.doors = doors
    this.shops = doors.length ? shopDoors(map) : []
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
    this.ways = new Ways(this.net)
    if (!later) whole(this.settle())
    this.corners = this.net.filter(
      (c) => c.lively && c.next.some((n) => n.lively),
    )
  }

  /** Finds out where animals live. Until it is done there are none, apart from led horses. */
  *settle(): Steps<void> {
    const wild = fewer(yield* settling(this.map)),
      tame = fewer(yield* moving(this.map))
    // Horses may have been put on other meadows meanwhile.
    this.homes = [...tame, ...wild, ...this.homes]
    this.wild = new Set([...wild, ...tame.filter((home) => home.changes)])
    this.squares = null
  }

  /** What the villagers do at this time of day; the game keeps it up to date. */
  get day() {
    return this.now
  }
  set day(day: Day) {
    this.now = day
  }

  get creatures(): Creature[] {
    return [
      ...[...this.awake.values()].flat(),
      ...this.passers,
      ...this.dogs,
      ...this.visitors,
      ...this.led,
    ]
  }

  /** The dogs on a leash. */
  private get dogs(): LeashedDog[] {
    return this.passers.flatMap(({ dog, gone }) => (dog && !gone ? [dog] : []))
  }

  /** Who holds which dog. */
  leashes(): [Passer, LeashedDog][] {
    return this.passers.flatMap((p): [Passer, LeashedDog][] =>
      p.dog && !p.gone ? [[p, p.dog]] : [],
    )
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
        // Not before the eyes of the player, whom deer may have followed
        (far > AWAKE * 2 &&
          !this.awake
            .get(home)
            ?.some((c) => !c.gone && outside(view, c) < NEAR)) ||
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
      if (p.home) {
        if (p.villager !== null)
          this.back.set(p.villager, this.day.date * 24 + this.day.hour)
        return false
      }
      if (p.away) return false
      // When it gets dark children go home, where nobody sees them vanish.
      return p.kid !== null && this.map.dark ? far < NEAR : far < FAR * 1.5
    })
    // Whoever was sent somewhere since the last picture has looked already.
    this.scout.next()
    this.rest -= seconds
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
  view(until = performance.now() + DRAWING): Item[] {
    this.until = until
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
    for (const c of [...[...this.awake.values()].flat(), ...this.dogs])
      if (
        c instanceof Animal &&
        c.canBePetted(man) &&
        (!best || c.distance(man) < best.distance(man))
      )
        best = c
    return best
  }

  /** The nearest deer that would eat out of the player's hand. */
  hungry(man: Walker): Deer | undefined {
    return [...this.awake.values()]
      .flat()
      .filter((c): c is Deer => c instanceof Deer && c.isHungry(man))
      .sort((a, b) => a.distance(man) - b.distance(man))[0]
  }

  /** Is a deer on its way to the player, or there already? */
  lures(man: Walker) {
    return this.creatures.some((c) => c instanceof Deer && c.notices(man))
  }

  /** Where the families of deer live, from west to east. */
  get meadows(): Spot[] {
    return this.homes
      .filter(({ deer }) => deer)
      .map(({ x, y }) => ({ x, y }))
      .sort((a, b) => a.x - b.x)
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

  /**
   * The place at the street that is reached first from a place beside it, which has to be
   * the same object each time. Undefined until it is found, some pictures later.
   */
  way(from: Spot): Place | null | undefined {
    const { ways, scout } = this
    if (ways.knows(from)) return ways.door(this.map, from)
    if (scout.free) ways.ask(this.map, from, scout)
    return undefined
  }

  /** Looks for the way between two places nearby; false if others do so just now. */
  trail(from: Spot, to: Spot, done: (way: Spot[] | null) => void): boolean {
    if (!this.scout.free) return false
    this.scout.look(search(this.map, from, [to]), done)
    return true
  }

  /** Those who have come to a platform; from now on they are on foot no longer. */
  boarders(): Passer[] {
    const there = this.passers.filter((p) => p.boarding)
    if (there.length) this.passers = this.passers.filter((p) => !p.boarding)
    return there
  }

  /**
   * Somebody sets out for a platform, from out of view: whoever of those who live
   * `here`, behind these doors, takes the train now, or else a guest. Does nothing if nobody can.
   */
  depart(goal: Place, view: View, here: readonly number[]) {
    if (!this.scout.free) return
    // One after the other
    if (this.passers.some((p) => p.headsFor(goal))) return
    const start = this.net.filter((c) => {
      const off = outside(view, c)
      return off > NEAR && off < FAR && c.next.length
    })
    if (!start.length) return
    const one = this.rider(here, 'out'),
      from = this.pick(start),
      to = this.pick(from.next),
      p = this.passer(from, to, one?.who.who ?? this.grown())
    if (!fits(this.map, p.x, p.y) || outside(view, p) < NEAR) return
    if (one) p.villager = one.who.id
    if (
      !p.leave(
        {
          why: 'work',
          stops: [{ place: goal, stay: 0 }],
          words: [TO_TRAIN, null],
          rail: true,
        },
        this.ways,
        { from, to, along: Math.min(3 * M, far(from, to)) },
      )
    )
      return
    if (one) this.left.set(one.who.id, this.day.date * 24 + one.trip.from)
    this.passers.push(p)
  }

  /** Somebody who waits on a platform that nobody has seen yet. */
  waiter(
    { from, to }: Place,
    here: readonly number[],
    unlike: Passer[],
  ): Passer {
    const one = this.rider(here, 'out'),
      p = one
        ? this.passer(from, to, one.who.who)
        : this.stranger([from, to], unlike)
    if (one) {
      p.villager = one.who.id
      this.left.set(one.who.id, this.day.date * 24 + one.trip.from)
    }
    p.travel()
    return p
  }

  /**
   * Somebody gets out of a train: one who lives `here` and goes home, or a guest. False
   * as long as the way to their door is looked for.
   */
  arrive(place: Place, here: readonly number[]): boolean {
    const one = this.rider(here, 'back'),
      home = one && this.way(this.doors[doorOf(one.who.id)])
    if (home === undefined) return false
    const why = home ? one!.trip.why : 'visit',
      p = this.passer(place.from, place.to, home ? one!.who.who : this.grown())
    let goal = home
    if (!goal) {
      const near = (c: Corner) => {
          const way = far(c, place.door!)
          return way > 60 * M && way < 250 * M && c.next.length
        },
        lively = this.corners.filter(near),
        list = lively.length ? lively : this.net.filter(near)
      if (!list.length) return true
      const from = this.pick(list)
      goal = { from, to: from.next[0], along: 0 }
    }
    if (home) {
      p.villager = one!.who.id
      // Whoever has got out does not do so again.
      this.back.set(one!.who.id, this.day.date * 24 + this.day.hour)
    }
    if (
      p.leave(
        {
          why,
          stops: [{ place: goal, stay: 0 }],
          words: [null, (why === 'shop' && one?.trip.say?.[1]) || FROM_TRAIN],
          back: true,
          rail: true,
        },
        this.ways,
        place,
        why === 'shop',
      )
    )
      this.passers.push(p)
    return true
  }

  /** Does one of those who live `here` come home by train now? */
  returns(here: readonly number[]): boolean {
    return !!this.rider(here, 'back')
  }

  /** Who of those who live `here` takes the train now, or comes back with it. */
  private rider(here: readonly number[], leg: 'out' | 'back'): Walk | null {
    const { date, hour } = this.day
    for (const i of here)
      for (const who of householdOf(i).villagers) {
        const trip = this.trip(who)
        if (!trip?.rail || legOf(trip, hour) !== leg) continue
        if (leg === 'out' && this.left.get(who.id) === date * 24 + trip.from)
          continue
        if (this.passers.some((p) => p.villager === who.id)) continue
        return { who, trip, back: leg === 'back', near: false }
      }
    return null
  }

  /** A guest who looks like nobody who is in the streets, as long as that is possible. */
  private grown() {
    const first = Math.floor(this.random() * PEOPLE.length),
      all = PEOPLE.map((_, i) => (first + i) % PEOPLE.length)
    return (
      all.find((n) => !this.passers.some((p) => p.person === n && !p.gone)) ??
      first
    )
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
    // most at home, and so does the night.
    const { rain, storm } = this.air,
      { share } = this.day,
      wanted = Math.ceil(
        Math.min(PASSERS, start.length / 3) *
          (1 - 0.3 * rain - 0.4 * storm) *
          share,
      )
    if (this.passers.length > wanted && (storm > 0.5 || share < LATE)) {
      // Who is out of view is home already, one after the other.
      const home = this.passers.findIndex(
        (p) => !p.busy && outside(view, p) > NEAR,
      )
      if (home >= 0) this.passers.splice(home, 1)
      else if (share < LATE) this.sendOneHome()
    } else if (this.map.dark) this.sendOneHome(true)
    // Where people live, only they are in the streets; what does not work out at
    // once is tried with another one, and after the map has opened in the next picture.
    let tries = this.opened ? 1 : 40
    while (this.passers.length < wanted) {
      if (!this.scout.free) break
      if (this.doors.length) {
        const passer = this.rest > 0 ? null : this.outing(view, start)
        if (passer) this.passers.push(passer)
        else if (this.rest > 0 || --tries <= 0) break
        continue
      }
      const from = this.pick(start),
        to = this.pick(from.next.filter((c) => c.lively)),
        other = this.passer(from, to, this.somebody())
      // Off the corner the start may be in view or blocked; the next picture tries again.
      if (
        !fits(this.map, other.x, other.y) ||
        (this.opened && (outside(view, other) < NEAR || !this.scout.free)) ||
        !other.free()
      )
        break
      this.passers.push(other)
    }
    if (!this.opened) this.scout.limit(SEARCHED)
    this.opened = true
  }

  /** It is late: the next one who is still out goes to their house, or the next child. */
  private sendOneHome(young = false) {
    const who = this.passers.find(
      (p) => !p.late && !p.busy && !p.gone && (!young || p.kid !== null),
    )
    if (!who || !this.doors.length) return
    const own = who.villager === null ? undefined : doorOf(who.villager),
      door =
        own === undefined
          ? this.doors.reduce((a, b) => (far(b, who) < far(a, who) ? b : a))
          : this.doors[own],
      home = this.placeOf(door)
    if (home) who.goHome(this.ways, home)
    else if (this.ways.knows(door)) who.late = true
  }

  /** What this one is out of the house for now, if they are and have not come home. */
  private trip(v: Villager): Trip | null {
    const { date, hour, party } = this.day,
      { rain } = this.air,
      dark = !!this.map.dark
    // Children are not out in the dark.
    if (v.child && dark) return null
    const door = doorOf(v.id),
      plan = plansOf(door, date)[v.id - householdOf(door).villagers[0].id],
      trip =
        tripAt(plan, hour) ??
        // While there is a party the grown-ups are out again and again.
        (party && !v.child
          ? {
              why: hash(v.id, date, 633) < 0.4 ? 'walk' : 'visit',
              from: hour - 0.5,
              to: hour + 1,
            }
          : null)
    if (!trip || (this.back.get(v.id) ?? -Infinity) >= date * 24 + trip.from)
      return null
    // In the rain and in the dark most do without their walk; the dog has to go out.
    if (
      trip.why === 'walk' &&
      !party &&
      hash(v.id, date, 634) < Math.max(0.8 * rain, dark ? 0.7 : 0)
    )
      return null
    return trip
  }

  /** Who near the view would be in the streets now, and what for. */
  private about(view: View): Walk[] {
    const { date, hour, party } = this.day,
      list: Walk[] = []
    for (const [i, door] of this.doors.entries()) {
      const off = outside(view, door)
      if (off >= AROUND) continue
      for (const who of householdOf(i).villagers) {
        if (this.passers.some((p) => p.villager === who.id)) continue
        const trip = this.trip(who)
        if (!trip || (trip.why === 'shop' && !trip.rail && !this.shops.length))
          continue
        const leg = party
            ? this.random() < 0.3
              ? 'back'
              : 'out'
            : legOf(trip, hour),
          // Whoever has left for this already can only be on the way back.
          gone = this.left.get(who.id) === date * 24 + trip.from
        if (
          leg === 'away' ||
          (gone && leg === 'out' && (trip.why === 'work' || trip.rail)) ||
          // They get out of the train before the eyes of the player.
          (leg === 'back' && trip.rail && this.stations?.awake(door))
        )
          continue
        const walk = {
          who,
          trip,
          back: gone || leg === 'back',
          near: off < FAR,
        }
        // Most of those who come past live nearby.
        list.push(walk, ...(walk.near ? [walk, walk] : []))
      }
    }
    return list
  }

  /**
   * Somebody who comes out of a house, or who is on the way already and out of view.
   * Null if there is no way; the next picture tries it with somebody else.
   */
  private outing(view: View, start: Corner[]): Passer | null {
    const near = this.about(view)
    if (!near.length) {
      this.rest = 1
      return null
    }
    const { who, trip, back, near: close } = this.pick(near),
      { why } = trip,
      door = this.doors[doorOf(who.id)],
      home = this.placeOf(door)
    if (!home) return null
    const stops = back ? [] : this.stops(trip, door, who.id)
    if (!stops) return null
    // Whoever goes to work comes back much later.
    const away = (why === 'work' || !!trip.rail) && !back,
      rail = away && !!stops.at(-1)?.place.platform
    if (!away) stops.push({ place: home, stay: 0 })
    let place = home
    if (back || !close || this.random() < 0.5) {
      const from = this.pick(start)
      place = {
        from,
        to: this.pick(from.next.filter((c) => c.lively)),
        along: 0,
      }
    }
    const passer = this.passer(
      place.from,
      place.to,
      who.child ? { kid: who.who } : who.who,
    )
    passer.villager = who.id
    if (
      !place.door &&
      (!fits(this.map, passer.x, passer.y) ||
        (this.opened && outside(view, passer) < NEAR))
    )
      return null
    const outing: Outing = {
      why,
      stops,
      words: rail && why === 'work' ? [TO_TRAIN, null] : trip.say,
      back,
      rail,
      away: away && !!stops.at(-1)?.place.door,
    }
    // Without a door the constructor has put them beside the street.
    if (
      !passer.leave(
        outing,
        this.ways,
        place.door
          ? place
          : { ...place, along: Math.min(3 * M, far(place.from, place.to)) },
        back && why === 'shop',
      )
    )
      return null
    if (why === 'dog')
      passer.dog = new LeashedDog(
        this.map,
        this.random,
        passer,
        householdOf(doorOf(who.id)).dog!,
      )
    this.left.set(who.id, this.day.date * 24 + trip.from)
    return passer
  }

  /** The place in front of a door. If the way to it is new, only the next picture has it. */
  private placeOf(door: Spot): Place | null {
    const { ways, scout } = this
    if (this.opened && !ways.knows(door)) {
      if (scout.free) ways.ask(this.map, door, scout)
      return null
    }
    return ways.door(this.map, door)
  }

  /** Where somebody goes before they come home again; null if there is nothing. */
  private stops(
    { why, near, rail }: Trip,
    home: Spot,
    id: number,
  ): Stop[] | null {
    const between = (least: number, most: number) => {
        const list = this.corners.filter((c) => {
          const way = far(c, home)
          return way > least * M && way < most * M
        })
        return list.length ? this.pick(list) : null
      },
      at = (c: Corner | null, stay: number): Stop[] =>
        c ? [{ place: { from: c, to: c.next[0], along: 0 }, stay }] : [],
      inside = (place: Place | null, stay: number) => place && [{ place, stay }]
    if (rail) {
      const goal = this.stations?.goal(home, id)
      // The next picture knows more.
      if (goal === undefined && this.stations) return null
      if (goal) return [{ place: goal, stay: 0 }]
    }
    switch (rail ? 'work' : why) {
      case 'shop':
        // The one that is nearest to their home.
        return inside(
          this.placeOf(
            this.shops.reduce((a, b) => (far(b, home) < far(a, home) ? b : a)),
          ),
          30 + 40 * this.random(),
        )
      case 'visit': {
        const others = this.doors.filter(
          (d) => far(d, home) > 25 * M && far(d, home) < 200 * M,
        )
        return others.length
          ? inside(this.placeOf(this.pick(others)), 60 + 120 * this.random())
          : null
      }
      case 'work': {
        // Some work in a shop of the village, if one is near enough to walk.
        const shop = near
          ? this.shops.find((s) => far(s, home) < WALK)
          : undefined
        if (shop) return inside(this.placeOf(shop), 0)
        const goal = at(between(200, 600), 0)
        return goal.length ? goal : null
      }
      default: {
        const wide = why === 'dog' ? 120 : 250
        return [
          ...at(between(40, wide), 2 + 4 * this.random()),
          ...at(between(40, wide), 2 + 4 * this.random()),
        ]
      }
    }
  }

  /**
   * Who is at home behind the door at which the player stands, or behind another one
   * with a number of its own: twice that of its building, and that of the door in it.
   * Visitors are there, too.
   */
  company(at: Spot, other: number): Company {
    const door = this.doors.findIndex((d) => far(d, at) < M),
      { villagers, dog } = householdOf(door < 0 ? OTHERS + other : door),
      { day } = this,
      passers = this.passers.filter((p) => !p.home),
      entering = this.passers.filter((p) => p.home),
      asleep = (child: boolean) => sleeps(child, day, other >> 1),
      people = villagers
        .filter(
          (v) =>
            !passers.some((p) => p.villager === v.id) &&
            // Whoever has come home from it is there.
            (!this.trip(v) || entering.some((p) => p.villager === v.id)),
        )
        .map((v) => ({
          look: indoors(v),
          child: v.child,
          asleep: asleep(v.child),
        })),
      guests =
        door < 0 ? [] : passers.filter((p) => p.gone && p.distance(at) < 2 * M)
    return {
      people: [
        ...people,
        ...guests.map(({ person, kid }) => ({
          look: indoors({ who: kid ?? person, child: kid !== null }),
          child: kid !== null,
          asleep: false,
        })),
      ],
      children: villagers.filter(({ child }) => child).length,
      // It is out with one of them.
      dog: passers.some(
        (p) => p.dog && p.villager !== null && doorOf(p.villager) === door,
      )
        ? null
        : dog,
      air: { ...this.air },
    }
  }

  /** Somebody in the village; by day it may be a child. */
  private somebody(): number | Kid {
    return this.random() < YOUNG && !this.map.dark
      ? { kid: Math.floor(this.random() * CHILDREN.length) }
      : Math.floor(this.random() * PEOPLE.length)
  }

  private passer(from: Corner, to: Corner, person: number | Look | Kid) {
    const { map, random, air, scout } = this
    return new Passer(map, random, from, to, person, air, scout)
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
    const picture = this.portrait(c),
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
        casts:
          c.swims || up > 40
            ? undefined
            : { wide: bodyOf(picture), high: picture.h * 0.9, up },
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
  /** One picture after the other; whoever has to wait shows the one before for a moment. */
  private portrait(c: Creature) {
    const look = c.look(),
      before = this.last.get(c)
    if (before && !this.pictures.has(look) && performance.now() > this.until)
      return before
    const picture = this.picture(look, () => c.draw())
    this.last.set(c, picture)
    return picture
  }
  private picture(key: string, draw: () => Canvas) {
    const c = this.pictures.get(key) ?? draw()
    // The last ones seen stay; a day in the village has thousands of them.
    this.pictures.delete(key)
    this.pictures.set(key, c)
    if (this.pictures.size > MOST)
      this.pictures.delete(this.pictures.keys().next().value!)
    return c
  }
}
