import { type Air, FAIR, greeting } from './greetings'
import type { Canvas, Look } from './art'
import type { VillageClock } from './calendar'
import { Creature } from './creatures'
import { hash, mk, put } from './art'
import { livesAt } from './households'
import { type GameMap, M } from './map'
import { PEOPLE } from './passers'
import { fits, type Side, type Walker } from './player'
import { pose } from './poses'
import { type Heap, HEAPS, type Stroke } from './slabs'
import { dressed } from './wardrobe'

/** A place in units. */
interface Spot {
  x: number
  y: number
}

/** The pavement in front of a door that belongs to it. */
export interface Strip {
  door: Spot
  /** From where to where it goes. */
  left: number
  right: number
  /** The middle of the pavement every `STEP` units from the left. */
  middle: number[]
}

/** What somebody holds who works outside. */
export type Tool = 'scoop' | 'grit' | 'cart' | 'broom'
/** `on` says whether it is in use at this moment. */
export type Hold = (
  look: Look,
  side: Side,
  step: number,
  tool: Tool,
  on: boolean,
) => ReturnType<typeof pose>

const STEP = 8
/** A strip goes so far to each side of the door, and is at least so long. */
const HALF = 44
const LEAST = 32
/** The pavement begins so far below a door at the most. */
const DEEP = 72
/** The street is so close to its lower edge. */
const KERB = 8

/** Seconds after which it may be somebody's turn again. */
export const CYCLE = 900
/** Cleared pavement is white again after so many seconds, whatever the weather. */
export const GONE = 1200
const FADES = 900
/** Residents come out between these hours. */
const OPEN = 7
const CLOSE = 20
/** How likely somebody comes out in a cycle: without snow, after some and after much. */
const CHANCE = { dry: 0.1, some: 0.28, much: 0.5 }

/** Units per second. */
const WALK = 26
const CLEARS = 3
const STREWS = 7
/** So many seconds a helper comes out later. */
const LATER = 7
/** How far away the player is heard and greeted. */
const NEAR = 40

const HELLOS = [
  'Boah, wat’n Schnee!',
  'Erstmal schippen.',
  'Nich dat hier einer ausrutscht!',
  'Kannse bei mir gleich weitermachen!',
  'Dat gibt Rücken!',
]

/** Looks for the pavement in front of a door; null if there is none, or no way to it. */
export function stripOf(
  map: Pick<GameMap, 'walk' | 'edge' | 'blocked'>,
  door: Spot,
  others: readonly Spot[],
): Strip | null {
  const paved = (x: number, y: number) =>
      map.walk(x, y) < -1 && map.edge(1, x, y) > 2,
    /** The middle of the pavement in a column, close to `around`. */
    level = (x: number, from: number, to: number): number | null => {
      let y = Math.floor(to)
      while (y >= from && !(paved(x, y) && map.edge(1, x, y) < KERB)) y--
      if (y < from) return null
      const low = y
      while (y > low - 18 && paved(x, y - 1)) y--
      // Two people have to fit.
      if (low - y < 7) return null
      return Math.round((low + y) / 2) + 2
    },
    first = level(door.x, door.y, door.y + DEEP)
  if (first === null) return null
  for (let y = door.y; y < first; y += 3) if (!fits(map, door.x, y)) return null
  const reach = (way: 1 | -1) => {
      let far = HALF
      for (const o of others) {
        const dx = (o.x - door.x) * way
        if (dx > 0 && Math.abs(o.y - door.y) < 5 * M)
          far = Math.min(far, dx / 2)
      }
      const ys: number[] = []
      let y = first
      for (let d = STEP; d <= far; d += STEP) {
        const next = level(door.x + d * way, y - 8, y + 14)
        if (
          next === null ||
          Math.abs(next - y) > 5 ||
          !fits(map, door.x + d * way, next)
        )
          break
        ys.push((y = next))
      }
      return ys
    },
    west = reach(-1),
    east = reach(1),
    left = door.x - west.length * STEP,
    right = door.x + east.length * STEP
  return right - left < LEAST
    ? null
    : { door, left, right, middle: [...west.reverse(), first, ...east] }
}

/** The middle of the pavement at `x`. */
export function levelAt({ left, middle }: Strip, x: number) {
  const at = Math.max(0, Math.min(middle.length - 1, (x - left) / STEP)),
    i = Math.min(middle.length - 2, Math.floor(at))
  return middle[i] + (middle[i + 1] - middle[i]) * (at - i)
}

interface Leg {
  from: Spot
  to: Spot
  /** Seconds since the shift began. */
  start: number
  end: number
  tool: Tool
  work: boolean
}

/** The way of somebody from the door and back, with all that they do. */
function plan(
  strip: Strip,
  begin: number,
  parts: readonly { tool: Tool; pace: number; back: boolean }[],
): Leg[] {
  const { door, left, right } = strip,
    legs: Leg[] = []
  let at: Spot = { ...door },
    time = begin
  const go = (to: Spot, pace: number, tool: Tool, work: boolean) => {
      const far = Math.hypot(to.x - at.x, to.y - at.y)
      if (far < 0.5) return
      legs.push({
        from: at,
        to,
        start: time,
        end: (time += far / pace),
        tool,
        work,
      })
      at = to
    },
    /** Along the pavement, which is seldom quite straight. */
    along = (x: number, pace: number, tool: Tool, work: boolean) => {
      const way = Math.sign(x - at.x)
      while (Math.abs(x - at.x) > 0.5) {
        const next = at.x + way * Math.min(STEP, Math.abs(x - at.x))
        go({ x: next, y: levelAt(strip, next) }, pace, tool, work)
      }
    }
  go({ x: door.x, y: levelAt(strip, door.x) }, WALK, parts[0].tool, false)
  for (const { tool, pace, back } of parts) {
    along(back ? right : left, WALK, tool, false)
    along(back ? left : right, pace, tool, true)
  }
  const { tool } = parts[parts.length - 1]
  along(door.x, WALK, tool, false)
  go({ ...door }, WALK, tool, false)
  return legs
}

/** Everything that happens in front of a door in one cycle. */
export class Shift {
  /** When it begins, in seconds. */
  readonly start: number
  readonly strip: Strip
  /** Who comes out: the number of the person and what they do. */
  readonly people: { person: number; legs: Leg[] }[]
  readonly heaps: (Heap & { after: number })[] = []
  private readonly places: (Omit<Stroke, 'cover'> & { after: number })[] = []

  constructor(strip: Strip, start: number, id: number, helped: boolean) {
    this.strip = strip
    this.start = start
    const person = livesAt(id),
      strews = {
        tool: hash(id, 2, 612) < 0.6 ? ('grit' as const) : ('cart' as const),
        pace: STREWS,
        back: true,
      },
      clears = { tool: 'scoop' as const, pace: CLEARS, back: false },
      sweeps = { tool: 'broom' as const, pace: CLEARS, back: false }
    this.people = helped
      ? [
          { person, legs: plan(strip, 0, [clears]) },
          {
            person:
              (person +
                1 +
                Math.floor(hash(id, 3, 612) * (PEOPLE.length - 1))) %
              PEOPLE.length,
            legs: plan(strip, LATER, [sweeps, strews]),
          },
        ]
      : [{ person, legs: plan(strip, 0, [clears, strews]) }]
    for (const { legs } of this.people)
      for (const { to, end, tool, work } of legs)
        if (work && tool !== 'broom') {
          const grit = tool !== 'scoop'
          this.places.push({
            x: to.x + (grit ? -8 : 8),
            y: to.y - 2,
            w: 12,
            h: 14,
            grit,
            after: end,
          })
        }
    const first = this.people[0].legs.find(({ work }) => work)!.start,
      { door, left, right } = strip
    // The way to the door is cleared along with it.
    for (let y = door.y - 2; y < levelAt(strip, door.x) - 6; y += 8)
      this.places.push({ x: door.x, y, w: 8, h: 9, grit: false, after: first })
    for (let x = left + 6, i = 0; x < right; x += 21, i++)
      this.heaps.push({
        x: x + hash(id, i, 613) * 6,
        y: levelAt(strip, x) + 15,
        sort: Math.floor(hash(id, i, 614) * HEAPS),
        after: first + (x - left) / CLEARS,
      })
  }

  /** When the last one is in again. */
  get end() {
    return (
      this.start + Math.max(...this.people.map(({ legs }) => legs.at(-1)!.end))
    )
  }

  /** What is cleared and gritted at a time, and how far the snow has covered it. */
  strokes(now: number, cover: (age: number) => number): Stroke[] {
    const since = now - this.start
    return this.places.flatMap(({ after, ...place }) => {
      const age = since - after
      if (age < 0 || age >= GONE) return []
      return [
        {
          ...place,
          cover: Math.max(cover(age), (age - FADES) / (GONE - FADES), 0),
        },
      ]
    })
  }
}

/** Where somebody is on their way at a time; null before and after it. */
export function whereOn(legs: readonly Leg[], since: number) {
  const leg = legs.find(({ end }) => since < end)
  if (!leg || since < legs[0].start) return null
  const part = Math.max(0, (since - leg.start) / (leg.end - leg.start))
  return {
    x: leg.from.x + (leg.to.x - leg.from.x) * part,
    y: leg.from.y + (leg.to.y - leg.from.y) * part,
    leg,
  }
}

/** So much of a picture with a tool is kept above the feet, and below them. */
const ABOVE = 46
export const BELOW = 4

/** Cuts a picture of somebody with a tool to what is needed around them. */
export function atTheFeet(c: Canvas): Canvas {
  const [d, g] = mk(c.w, ABOVE + BELOW)
  put(g, c, 0, d.h - c.h)
  return d
}

/** Somebody who came out of their house. */
export class Resident extends Creature {
  override girth = 9
  readonly person: number
  private readonly legs: Leg[]
  private readonly hold: Hold
  private readonly air: Air
  private tool: Tool | null
  private on = false
  private shy = 0
  /** Is the work heard at this moment? */
  heard = false

  constructor(
    map: GameMap,
    random: () => number,
    person: number,
    legs: Leg[],
    hold: Hold,
    air: Air = FAIR,
  ) {
    super(map, random, legs[0].from.x, legs[0].from.y)
    this.person = person
    this.legs = legs
    this.hold = hold
    this.air = air
    this.tool = legs[0].tool
  }

  /** Below the feet there is still a bit of the tool. */
  override get height() {
    return this.tool ? -BELOW : 0
  }

  look() {
    const { person, side, frame, tool, on } = this
    return `resident${person}${side}${frame}${tool}${on}`
  }
  draw() {
    const { person, side, frame, tool, on } = this,
      look = dressed(PEOPLE[person], person, 'winter')
    if (!tool) return pose(look, side, frame)
    return atTheFeet(this.hold(look, side, frame, tool, on))
  }

  /** Does this one grit at the moment? */
  get strews() {
    return this.tool === 'grit' || this.tool === 'cart'
  }

  /** Goes on with the timetable, whoever drives by. */
  at(since: number) {
    const place = whereOn(this.legs, since)
    this.heard = false
    if (!place) {
      this.gone = true
      return
    }
    const { leg, x, y } = place,
      far = Math.hypot(x - this.x, y - this.y),
      stroke = Math.floor(since * 1.5)
    this.x = x
    this.y = y
    this.turn(leg.to.x - leg.from.x, leg.to.y - leg.from.y)
    this.step += Math.min(1, far * 0.13)
    this.tool = leg.tool
    const on = leg.work && (leg.tool === 'cart' || stroke % 2 === 0)
    this.heard = on && !this.on
    this.on = on
  }

  override update(seconds: number, man: Walker) {
    super.update(seconds, man)
  }
  protected live(seconds: number, man: Walker) {
    this.shy -= seconds
    if (this.shy > 0 || this.words || this.distance(man) > NEAR) return
    this.say(greeting(this.air, this.random, { own: HELLOS }), 3)
    this.shy = 30 + 20 * this.random()
  }

  /** Whoever says thank you has nothing in hand. */
  emptyHanded() {
    this.tool = null
  }
}

/** A neighbour who comes to the door to say thank you. */
class Grateful extends Resident {
  private readonly stays: number
  private since = 0

  constructor(
    map: GameMap,
    person: number,
    door: Spot,
    words: string,
    hold: Hold,
  ) {
    const out = { x: door.x, y: door.y + 5 },
      leg = { tool: 'broom', work: false } as const
    super(
      map,
      Math.random,
      person,
      [
        { ...leg, from: door, to: out, start: 0, end: 0.4 },
        { ...leg, from: out, to: { ...out }, start: 0.4, end: 4.5 },
        { ...leg, from: out, to: door, start: 4.5, end: 4.9 },
      ],
      hold,
    )
    this.stays = 4.4
    this.emptyHanded()
    this.say(words, 4)
  }

  protected override live(seconds: number, man: Walker) {
    this.since += seconds
    this.at(this.since)
    this.emptyHanded()
    if (this.since > 0.4 && this.since < this.stays) {
      this.step = 0
      this.turn(man.x - this.x, man.y - this.y)
    }
  }
}

interface Around {
  x: number
  y: number
  w: number
  h: number
}
type Sky = Pick<VillageClock, 'weatherOf' | 'version' | 'at'>

/**
 * The residents who clear the pavement in front of their houses. Who comes out, and when,
 * follows from the clock alone, so that all players see the same.
 */
export class Residents {
  private readonly map: GameMap
  private readonly doors: readonly Spot[]
  private readonly clock: Sky
  private readonly air: Air
  private readonly hold: Hold
  private readonly strips = new Map<number, Strip | null>()
  private readonly shifts = new Map<string, Shift | null>()
  private readonly working = new Map<Shift, Resident[]>()
  private version = ''
  private thanks: Grateful[] = []
  /** The shifts near the view whose work can still be seen. */
  current: Shift[] = []
  private next = 0

  constructor(
    map: GameMap,
    doors: readonly Spot[],
    clock: Sky,
    hold: Hold,
    air: Air = FAIR,
  ) {
    this.map = map
    this.doors = doors
    this.clock = clock
    this.hold = hold
    this.air = air
  }

  /** `now` is in seconds. In other seasons nobody has anything to clear. */
  update(now: number, winter: boolean, view: Around) {
    this.thanks = this.thanks.filter((who) => !who.gone)
    if (!winter) {
      this.current = []
      this.working.clear()
      return
    }
    const { version } = this.clock
    if (version !== this.version) {
      this.version = version
      this.shifts.clear()
      this.next = 0
    }
    if (now >= this.next || now < this.next - 5) {
      this.next = now + 1
      this.current = this.near(now, view)
    }
    for (const shift of this.working.keys())
      if (!this.current.includes(shift)) this.working.delete(shift)
    for (const shift of this.current) {
      const since = now - shift.start
      if (since < 0 || now > shift.end) {
        this.working.delete(shift)
        continue
      }
      let people = this.working.get(shift)
      if (!people)
        this.working.set(
          shift,
          (people = shift.people.map(
            ({ person, legs }) =>
              new Resident(
                this.map,
                Math.random,
                person,
                legs,
                this.hold,
                this.air,
              ),
          )),
        )
      shift.people.forEach(({ legs }, i) => {
        // The helper is still inside.
        people[i].gone = since < legs[0].start
        if (!people[i].gone) people[i].at(since)
      })
    }
  }

  /** Those who are outside now. */
  get out(): Resident[] {
    return [...[...this.working.values()].flat(), ...this.thanks].filter(
      (who) => !who.gone,
    )
  }

  /** What they have cleared, and the heaps beside it. */
  cleared(now: number, cover: (age: number) => number) {
    return {
      strokes: this.current.flatMap((shift) => shift.strokes(now, cover)),
      heaps: this.current.flatMap((shift) =>
        shift.heaps.filter(({ after }) => {
          const age = now - shift.start - after
          return age >= 0 && age < FADES + (GONE - FADES) / 2
        }),
      ),
    }
  }

  /** Somebody comes to this door and says thank you. */
  thank(door: Spot, words: string) {
    const person = livesAt(this.doors.indexOf(door))
    this.thanks.push(new Grateful(this.map, person, door, words, this.hold))
  }

  private near(now: number, { x, y, w, h }: Around): Shift[] {
    const list: Shift[] = []
    this.doors.forEach((door, i) => {
      if (
        door.x < x - 80 ||
        door.y < y - 120 ||
        door.x > x + w + 80 ||
        door.y > y + h + 40
      )
        return
      const own = hash(i, 0, 610) * CYCLE,
        n = Math.floor((now - own) / CYCLE)
      for (const k of [n - 1, n]) {
        const shift = this.shift(i, k, own + k * CYCLE)
        if (shift && now - shift.start < GONE + 90) list.push(shift)
      }
    })
    if (this.shifts.size > 400)
      for (const [key, shift] of this.shifts)
        if (!shift || !list.includes(shift)) this.shifts.delete(key)
    return list
  }

  /** Who comes out of a door in a cycle, if anybody. */
  private shift(i: number, n: number, start: number): Shift | null {
    const key = `${i},${n}`,
      known = this.shifts.get(key)
    if (known !== undefined) return known
    const hour = this.clock.at(start * 1000).getUTCHours()
    let snow = 0
    for (let back = 0; back <= CYCLE; back += 60)
      snow = Math.max(snow, this.clock.weatherOf((start - back) * 1000).snow)
    // Large numbers would lose their last digits.
    const turn = n % 100_000,
      chance =
        snow > 0.6 ? CHANCE.much : snow > 0.05 ? CHANCE.some : CHANCE.dry,
      strip =
        hour >= OPEN && hour < CLOSE && hash(i, turn, 615) < chance
          ? this.strip(i)
          : null,
      shift =
        strip &&
        new Shift(strip, start, i, snow > 0.6 && hash(i, turn, 616) < 0.4)
    this.shifts.set(key, shift)
    return shift
  }

  private strip(i: number): Strip | null {
    let strip = this.strips.get(i)
    if (strip === undefined) {
      const { doors, map } = this,
        door = doors[i]
      strip = stripOf(
        map,
        door,
        doors.filter((d) => d !== door && Math.abs(d.x - door.x) < 2 * HALF),
      )
      this.strips.set(i, strip)
    }
    return strip
  }
}
