import type { Look, SeasonName } from './art'
import { withBag } from './bag'
import { childDressed } from './children'
import { type Car, Creature } from './creatures'
import { open } from './closures'
import { footway, search, sides, type Spot } from './footway'
import { type Air, FAIR, greeting, hourOf } from './greetings'
import type { LeashedDog } from './leash'
import { type GameMap, M, type Point } from './map'
import type { Outing, Place, Ways } from './outings'
import { type Side, SPEED, type Walker, walk } from './player'
import { pose } from './poses'
import type { Activity } from './routine'
import { Scout } from './scout'
import { sheltered, type Umbrella, UMBRELLAS } from './umbrella'
import { dressed } from './wardrobe'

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
const STRUCK = [
  'Na warte!',
  'Hömma, kalt!',
  'Gleich gibbet wat!',
  'Volltreffer!',
]
const CHILD_STRUCK = ['Hihi!', 'Das gibt Rache!', 'Schneeballschlacht!']
/** What people say about what they are doing. */
const DOINGS: Record<Activity, string[]> = {
  work: ['Muss los, die Arbeit ruft!', 'Moin! Bin spät dran.'],
  dog: ['Der Hund muss ma raus.', 'Der tut nix!'],
  walk: ['Bisken frische Luft!', 'Ne Runde durchs Dorf!'],
  shop: ['Muss noch einkaufen.', 'Brauchse wat aussem Laden?'],
  visit: ['Bin zum Kaffee eingeladen!', 'Geh ma eben rüber.'],
}
const PLATFORM = [
  'Hoffentlich is der pünktlich.',
  'Der Zug kommt gleich.',
  'Fährse auch mit?',
]
const TO_SCHOOL = ['Ab in die Schule!', 'Hab Mathe inner Ersten!']
const SCHOOL_OUT = ['Endlich schulfrei!']
const KNOCKED_OFF = ['Ab nach Hause!', 'So, Feierabend!']
const HOMEWARD = ['Ab nach Hause!', 'So, jetzt ab aufs Sofa!']
const SHOPPED = ['Alles bekommen!', 'Die Tasche is schwer!']

/** A point of the net of streets, in units. */
export interface Corner {
  x: number
  y: number
  /** People go here: there is a house nearby and it is not at the rim of the map. */
  lively: boolean
  next: Corner[]
  /** The same through a tunnel, for cars only. */
  below?: Corner[]
}

/** So near to a house, in metres, people are on the street. */
const NEIGHBOURS = 35

const nets = new WeakMap<GameMap, readonly Corner[]>()

/** The net of the streets of a map. All who ask get the same one, so nobody may change it. */
export function corners(map: GameMap): readonly Corner[] {
  let net = nets.get(map)
  if (!net) nets.set(map, (net = joined(map)))
  return net
}

/** Joins the centre lines of the streets, and of `more`; lines that meet share a point. */
export function joined(map: GameMap, more: Point[][] = []): Corner[] {
  const net = new Map<string, Corner>(),
    // The middles of the houses by squares of the map, as there are thousands of them.
    houses = new Map<string, [number, number][]>(),
    square = (n: number) => Math.floor(n / NEIGHBOURS),
    homely = (x: number, y: number) => {
      for (const u of [-1, 0, 1])
        for (const v of [-1, 0, 1])
          if (
            houses
              .get(`${square(x) + u},${square(y) + v}`)
              ?.some(([a, b]) => Math.hypot(a - x, b - y) < NEIGHBOURS)
          )
            return true
      return false
    },
    corner = ([x, y]: [number, number]) => {
      const key = `${x},${y}`
      let c = net.get(key)
      if (!c) {
        const inside = Math.min(x - map.left, y, map.right - x, map.H - y) > 10
        c = {
          x: x * M,
          y: y * M,
          lively: inside && homely(x, y),
          next: [],
        }
        net.set(key, c)
      }
      return c
    }
  for (const { form, x, y, w, h } of map.world.buildings) {
    if (form !== 'haus') continue
    const middle: [number, number] = [x + w / 2, y + h / 2],
      key = middle.map(square).join()
    houses.set(key, [...(houses.get(key) ?? []), middle])
  }
  for (const lines of [...Object.values(map.world.streets), more])
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const part = open(map.world.closures, line[i - 1], line[i])
        if (!part) continue
        const [a, b] = part.map(corner)
        if (a === b || a.next.includes(b)) continue
        a.next.push(b)
        b.next.push(a)
      }
  // Only cars use the ways below the ground.
  for (const { line } of map.world.tunnels ?? [])
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]].map(corner)
      ;(a.below ??= []).push(b)
      ;(b.below ??= []).push(a)
    }
  return [...net.values()]
}

/** How far ahead people look for their way; a street is crossed only if it pays. */
const AHEAD = 20 * M

/** Whoever has something to do looks harder for the way there. */
const SEARCH = 14000
/** The middle of the street is so close that a longer search would find none either. */
const CLOSE = 1000

/** The number of a child in `CHILDREN`. */
export interface Kid {
  kid: number
}

/** Someone who walks along the streets and greets the player. */
export class Passer extends Creature {
  override girth = 9
  readonly person: number
  /** Which child this is, or null for a grown-up. */
  readonly kid: number | null
  /** What this one wears at work, whatever the weather. */
  private readonly uniform: Look | null
  /** Where to go before anything else, and how that is going. */
  private errand: Spot | null = null
  state: 'walks' | 'there' | 'lost' = 'walks'
  /** The way from one corner to the next, and how far along it the goal is. */
  private from: Corner
  private to: Corner
  private along = 0
  /** The next points of the way there; empty if it has to be looked for. */
  private way: Spot[] = []
  private stuck = 0
  private pause = 0
  /** Where this one waits, or walks to, such as at a bus stop. */
  private place: (Spot & { side: Side; straight: boolean }) | null = null
  /** Seconds until this one greets again. */
  private shy = 0
  private readonly sky: Air
  /** Looks for the ways of all together. */
  private readonly scout: Scout
  /** The search for a way that is not over yet, and how it was before it. */
  private asked: { undo?: Partial<Passer> } | null = null
  /** How often no way was found from here. */
  private failed = 0
  /** Put on before leaving the house, so it stays on after the rain. */
  private readonly raincoat: boolean
  /** Not everybody has one along. */
  private readonly umbrella: Umbrella | null
  /** Some open their umbrella at the first drops, others later. */
  private readonly patience: number
  /** The storm turns this one's umbrella inside out. */
  private readonly unlucky: boolean
  /** What this one has left the house for. */
  private outing: Outing | null = null
  private ways: Ways | null = null
  /** The corners on the way there, and how far to go behind the last but one. */
  private route: Corner[] | null = null
  private last = 0
  /** On the last steps to a door. */
  private entering = false
  /** Seconds until this one comes out of a house again. */
  private indoors = 0
  private bag = false
  /** It is late, and this one goes home. */
  late = false
  /** Has gone in at home and does not come out again. */
  home = false
  /** Has gone in where they work, and stays there for hours. */
  away = false
  /** Has come to the platform from which they take a train. */
  boarding = false
  /** Is on the last steps to the door of a train. */
  leaving = false
  dog: LeashedDog | null = null
  /** The number of this one in the village, if they live behind a door of the map. */
  villager: number | null = null

  constructor(
    map: GameMap,
    random: () => number,
    from: Corner,
    to: Corner,
    person: number | Look | Kid,
    air: Air = FAIR,
    scout = new Scout(),
  ) {
    super(map, random, 0, 0)
    this.from = from
    this.to = to
    this.person = typeof person === 'number' ? person : 0
    this.kid = typeof person === 'object' && 'kid' in person ? person.kid : null
    this.uniform = typeof person === 'number' || 'kid' in person ? null : person
    this.sky = air
    this.scout = scout
    // Dark clouds are a warning too.
    this.raincoat = (air.rain > 0 || air.grey > 0.4) && random() < 0.35
    this.umbrella =
      !this.raincoat && random() < 0.8
        ? UMBRELLAS[Math.floor(random() * UMBRELLAS.length)]
        : null
    this.patience = 0.02 + 0.35 * random()
    this.unlucky = random() < 0.4
    this.further(3 * M)
    const places = this.goals(),
      place = places.at(random() < 0.5 ? -1 : 0) ?? this.middle()
    this.x = place.x
    this.y = place.y
  }

  /** Can this one get to the street, or is it behind the fence of a garden? */
  free() {
    this.scout.rest()
    return footway(this.map, this, [this.middle()], CLOSE) !== null
  }

  /** Has a way looked for; until it is found, this one waits. */
  private seek(
    goals: Spot[],
    tries: number | undefined,
    found: (way: Spot[] | null) => void,
    undo?: object,
  ) {
    const { x, y } = this,
      asked = (this.asked = { undo })
    this.scout.look(search(this.map, { x, y }, goals, tries), (way) => {
      // Something else may have come up.
      if (this.asked !== asked) return
      this.asked = null
      found(way)
    })
  }

  /** The way that is looked for is no longer wanted. */
  private forget() {
    Object.assign(this, this.asked?.undo)
    this.asked = null
  }

  /**
   * Leaves the house at `place`, or is already on the street there if it has no door.
   * False if there is no way.
   */
  leave(outing: Outing, ways: Ways, place: Place, bag = false): boolean {
    const { from, to, along, path } = place
    Object.assign(this, { from, to, along, ways, outing, bag })
    if (place.door) {
      this.x = place.door.x
      this.y = place.door.y
    }
    if ((!path && !this.free()) || !this.head()) return false
    this.way = path ? [...path] : []
    return true
  }

  /** Whatever this one was doing, now they go home. */
  goHome(ways: Ways, home: Place) {
    this.late = true
    this.ways = ways
    this.outing = {
      why: this.outing?.why ?? 'walk',
      stops: [{ place: home, stay: 0 }],
    }
    this.resume()
  }

  /** Looks up the streets to the next stop; without a way this one just walks on. */
  private head(): boolean {
    const { from, to, along, ways, outing } = this,
      found =
        outing?.stops.length &&
        ways?.way({ from, to, along }, outing.stops[0].place)
    this.entering = false
    if (!found) {
      this.giveUp()
      return false
    }
    Object.assign(this, found.place)
    this.route = found.route
    this.last = found.last
    return true
  }

  /** Goes on with the outing from wherever this one is now. */
  private resume() {
    this.forget()
    const place = this.outing && this.ways?.near(this)
    this.way = []
    this.stuck = this.failed = 0
    if (!place) return this.giveUp()
    Object.assign(this, { from: place.from, to: place.to, along: place.along })
    this.head()
  }

  private giveUp() {
    this.outing = this.route = null
    this.entering = this.late = false
  }

  /** At the end of the streets to the next stop. */
  private reach() {
    const stop = this.outing!.stops[0],
      { door, path } = stop.place
    if (door && this.distance(door) >= (this.entering ? 14 : 3)) {
      // If something stands on the usual way, the second time another one is found.
      const known = this.entering || !path ? null : path
      this.seek([known?.at(-1) ?? door], undefined, (way) => {
        if (!way) return this.giveUp()
        if (known) way.push(...known.toReversed())
        this.entering = true
        this.way = [...way, { x: door.x, y: door.y }]
      })
      return
    }
    this.outing!.stops.shift()
    this.step = 0
    if (!door) this.pause = stop.stay
    else if (this.outing!.rail && !this.outing!.back) return this.travel()
    else {
      this.gone = true
      if (!this.outing!.stops.length) {
        if (this.outing!.away) this.away = true
        else this.home = true
        return
      }
      this.indoors = stop.stay
      this.bag ||= this.outing!.why === 'shop'
    }
    if (this.outing!.stops.length) this.head()
    else this.giveUp()
  }

  /** Is on a platform, and waits for the train. */
  travel() {
    this.outing = {
      why: 'visit',
      stops: [],
      rail: true,
      words: [PLATFORM, null],
    }
    this.route = null
    this.boarding = true
  }

  /** Begins somewhere on the way, with a word to the player. */
  start({ x, y }: { x: number; y: number }, words: string) {
    const { from, to } = this,
      long = Math.hypot(to.x - from.x, to.y - from.y) || 1,
      along =
        ((x - from.x) * (to.x - from.x) + (y - from.y) * (to.y - from.y)) / long
    this.along = Math.max(0, Math.min(long, along))
    Object.assign(this, { x, y })
    this.say(words, 3)
    this.pause = 1.6
    this.shy = 25
  }

  /** Goes to a place and stays there; `straight` if it is only a few steps. */
  await(at: Spot, side: Side, straight = false) {
    const { place } = this
    if (place?.x === at.x && place.y === at.y) return
    this.place = { x: at.x, y: at.y, side, straight }
    this.forget()
    this.way = straight ? [at] : []
    this.stuck = 0
    if (!straight)
      this.seek([at], undefined, (way) => {
        this.way = way ?? [{ x: at.x, y: at.y }]
      })
  }

  /** Is this one on the way there, with nothing else to do before? */
  headsFor(goal: Place) {
    return this.outing?.stops[0]?.place === goal
  }

  /** Is this the place where this one waits, or to which they go? */
  awaits({ x, y }: Spot) {
    return this.place?.x === x && this.place.y === y
  }

  /** Is this one where it was to go? */
  get arrived() {
    return !!this.place && this.distance(this.place) < 2.5
  }

  /** Whoever waits for a bus does not jump away from it. */
  override update(seconds: number, man: Walker, car: Car | null = null) {
    if (this.indoors > 0) {
      this.indoors -= seconds
      if (this.indoors <= 0) this.gone = false
    }
    super.update(seconds, man, this.place ? null : car)
  }

  /** On the way to the place, or there. */
  private approach(seconds: number, place: NonNullable<Passer['place']>) {
    if (this.arrived) {
      this.step = 0
      this.side = place.side
      return
    }
    if (this.asked) {
      this.step = 0
      return
    }
    const goal = this.way[0] ?? place,
      dx = goal.x - this.x,
      dy = goal.y - this.y,
      left = Math.hypot(dx, dy)
    if (left < 2) return void this.way.shift()
    const far = Math.min(left, SPEED * 0.5 * seconds),
      { x, y } = this
    // The last steps, or past something in the way, without looking around.
    if (place.straight || this.stuck > 3) {
      this.x += (dx / left) * far
      this.y += (dy / left) * far
      this.turn(dx, dy)
      this.step += seconds * 5
      return
    }
    walk(this.map, this, dx / left, dy / left, far / SPEED / 0.5, 0.5)
    if (Math.hypot(this.x - x, this.y - y) < far / 3) this.stuck += seconds
  }

  /** Is this one on the way to do something? */
  get busy() {
    return !!this.errand
  }

  /** Is this one free to do something for others? Children are not asked. */
  get idle() {
    const { errand, gone, uniform, dog, kid } = this
    return !errand && !gone && !uniform && !dog && kid === null
  }

  /** Goes to a place, with a word about it. False if there is no way. */
  send(to: Spot, words: string): boolean {
    this.scout.rest()
    const way = footway(this.map, this, [to], SEARCH)
    if (!way) return false
    this.forget()
    this.errand = to
    this.state = 'walks'
    this.way = [...way, to]
    this.stuck = 0
    this.pause = 0
    this.say(words, 3)
    return true
  }

  /** What was to be done there is no longer needed. */
  release() {
    this.forget()
    this.errand = null
    this.way = []
    this.stuck = 0
    if (this.outing) this.resume()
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
    const { person, side, frame, clothes, raincoat, shelter, umbrella } = this,
      { uniform, kid, bag } = this,
      who = kid === null ? person : `child${kid}`
    return `person${uniform ? uniform.shirt + uniform.pants : who}${side}${frame}${clothes}${raincoat}${shelter && shelter + umbrella}${bag ? 'bag' : ''}`
  }
  draw() {
    const { shelter, side, frame, person, kid, clothes, raincoat } = this,
      look =
        this.uniform ??
        (kid === null
          ? dressed(PEOPLE[person], person, clothes, raincoat)
          : childDressed(kid, clothes, raincoat)),
      figure = shelter
        ? sheltered(look, side, frame, this.umbrella!, shelter === 'blown')
        : pose(look, side, frame)
    return this.bag ? withBag(figure, side) : figure
  }

  private greeting() {
    const hour = hourOf(this.sky),
      { outing, kid } = this,
      child = kid !== null,
      // After the last stop but one they are on the way home.
      homeward = outing?.rail
        ? !!outing.back
        : outing?.why === 'work'
          ? (outing.back ?? hour >= 12)
          : !!outing && outing.stops.length <= 1,
      usual =
        !outing || (child && outing.why !== 'work')
          ? null
          : outing.why === 'dog'
            ? DOINGS.dog
            : !homeward
              ? child
                ? TO_SCHOOL
                : DOINGS[outing.why]
              : outing.why === 'work'
                ? child
                  ? SCHOOL_OUT
                  : KNOCKED_OFF
                : this.bag
                  ? SHOPPED
                  : HOMEWARD,
      own = outing?.words?.[homeward ? 1 : 0] ?? usual
    return greeting(this.sky, this.random, { child, own })
  }

  /** A snowball has hit this one, who stops and looks around for the player. */
  struck() {
    const list = this.kid === null ? STRUCK : CHILD_STRUCK
    this.say(list[Math.floor(this.random() * list.length)], 2)
    if (!this.errand) this.pause = 2.4
    this.shy = 25
  }

  protected override startled() {
    if (this.words) return
    this.say(WARNINGS[Math.floor(this.random() * WARNINGS.length)], 2)
  }

  protected live(seconds: number, man: Walker) {
    this.shy -= seconds
    this.pause -= seconds
    const far = this.distance(man)
    if (far < 3.5 * M && this.shy <= 0 && !this.errand) {
      this.say(this.greeting(), 2.5)
      // Nobody stops for a chat in the middle of the street.
      if (this.map.edge(1, this.x, this.y) > 0) this.pause = 2.5
      this.shy = 25
    }
    if (this.place) return this.approach(seconds, this.place)
    // Whoever strokes the dog is not left standing.
    if (this.dog?.enjoys) this.pause = Math.max(this.pause, 0.3)
    if (this.pause > 0) {
      this.step = 0
      if (far > 1 && far < 6 * M) this.turn(man.x - this.x, man.y - this.y)
      return
    }
    const [goal] = this.way
    if (!goal) {
      // Until the way is found, which takes a few pictures at most.
      if (this.asked) return
      if (!this.errand) return this.advance()
      this.state = this.distance(this.errand) < 12 ? 'there' : 'lost'
      this.step = 0
      return
    }
    const dx = goal.x - this.x,
      dy = goal.y - this.y,
      left = Math.hypot(dx, dy)
    if (left < 2) return void this.way.shift()
    const { x, y, step } = this,
      u = dx / left,
      v = dy / left,
      // Less than half as fast as the player, with steps to match. In a storm they run.
      // Children are quicker.
      pace =
        (this.kid === null ? 1 : 1.35) +
        0.9 * this.sky.storm +
        0.25 * this.sky.rain
    // Not past the point, however long the picture took.
    walk(this.map, this, u, v, Math.min(seconds, left / SPEED), 0.42 * pace)
    this.step = step + seconds * 5 * pace
    if ((this.x - x) * u + (this.y - y) * v > seconds * 12) {
      this.stuck = Math.max(0, this.stuck - seconds)
      return
    }
    // Something has been put in the way: look for another one, and in the end turn back.
    const before = this.stuck
    this.stuck += seconds
    if (this.errand) {
      // Near enough to reach the door is good enough.
      if (this.stuck > 1.5) this.way = []
      return
    }
    if (this.stuck > 5) this.back()
    else if (Math.floor(before) < Math.floor(this.stuck)) this.way = []
  }

  /**
   * Goes on along the streets, on whichever side is easier to reach. If there is no
   * way, the next pictures try a nearer goal and then the middle of the street.
   */
  private advance() {
    if (!this.scout.free) return
    if (this.route && !this.route.length && this.along >= this.last)
      return this.reach()
    const { from, to, along, failed } = this,
      route = this.route && [...this.route],
      before = { from, to, along, route }
    this.further(failed ? AHEAD / 3 : AHEAD)
    const goals = failed < 2 ? this.goals() : [this.middle()],
      found = (way: Spot[] | null) => {
        this.way = way ?? []
        if (this.way.length) {
          this.failed = 0
          return
        }
        Object.assign(this, before)
        this.failed++
        if (this.failed < 3) return
        // Searching all the time would slow down the game.
        this.failed = 0
        this.pause = 1
        this.back()
      }
    this.seek(goals, undefined, found, before)
  }

  /** Moves the goal along the streets. */
  private further(step: number) {
    let length = Math.hypot(this.to.x - this.from.x, this.to.y - this.from.y)
    this.along += step
    for (let i = 0; this.along > length && i < 20; i++) {
      if (this.route && !this.route.length) break
      this.along -= length
      const ways = this.to.next.filter((c) => c !== this.from && c.lively),
        next =
          this.route?.shift() ??
          ways[Math.floor(this.random() * ways.length)] ??
          this.from
      this.from = this.to
      this.to = next
      length = Math.hypot(this.to.x - this.from.x, this.to.y - this.from.y)
    }
    const end = this.route && !this.route.length ? this.last : length
    this.along = Math.min(this.along, end)
  }

  /** The place on the centre line beside which the goal is. */
  private middle(): Spot {
    const { from, to } = this,
      part = this.along / (Math.hypot(to.x - from.x, to.y - from.y) || 1)
    return {
      x: from.x + (to.x - from.x) * part,
      y: from.y + (to.y - from.y) * part,
    }
  }

  /** The places to go to, on both sides of the street. */
  private goals() {
    const { from, to } = this,
      length = Math.hypot(to.x - from.x, to.y - from.y) || 1
    return sides(
      this.map,
      this.middle(),
      (to.x - from.x) / length,
      (to.y - from.y) / length,
    )
  }

  private back() {
    this.giveUp()
    const length = Math.hypot(this.to.x - this.from.x, this.to.y - this.from.y)
    ;[this.from, this.to] = [this.to, this.from]
    this.along = Math.max(0, length - this.along)
    this.stuck = 0
    this.way = []
  }
}
