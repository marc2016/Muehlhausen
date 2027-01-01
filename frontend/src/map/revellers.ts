import { type Canvas, hash, mk, outline, R } from './art'
import { Creature } from './creatures'
import type { Lamp } from './darkness'
import { footway, sides, type Spot } from './footway'
import { type GameMap, type Item, M } from './map'
import { type Corner, PEOPLE } from './passers'
import { fits, type Side } from './player'
import { atTheFeet, BELOW } from './residents'
import { pose } from './poses'
import { dressed } from './wardrobe'

// The villagers who light rockets: one now and then on New Year's Eve, and groups after it.

/** Two groups are at least so far apart, in units. */
const APART = 32 * M
/** Places are looked for so often along a street. */
const EVERY = 6 * M
/** Where people stand around the crate, in degrees; in front they would hide it. */
const AROUND = [180, 0, -135, -45, 40, 140, -90]
/** The crate itself and what is in front of it. */
const IN_FRONT = [
  [0, 0],
  [-10, 10],
  [0, 10],
  [10, 10],
  [0, 20],
]
/** How far from the crate they stand. */
const WIDE = 25
const DEEP = 18
/** A group has at least and at most so many people. */
const LEAST = 4
const MOST = 6
/** Rockets have to stay so far from the street. */
const KERB = 3

/** Groups so far outside the view are there already when it reaches them. */
const NEAR = 20 * M
/** From so far away people come out of their houses. */
const HOME = 70 * M
/** Whoever comes along the street looks harder for the way. */
const SEARCH = 14000
/** Units per second. */
const WALK = 34
/** The next one leaves the house after so many seconds. */
const LATER = 0.6
/** Seconds to put a rocket into the crate, and until its fuse has burned down. */
const PLACE = 0.5
const FUSE = 1.1
/** So many rockets fit into the crate. */
const HOLES = 4
/** More rockets a second are never lit in view, however wide it is. */
const IN_VIEW = 4
/** Below this rate a group still waits for midnight. */
const EAGER = 0.05
/** So many at most are out alone near the player. */
const LONERS = 3
/** Seconds until another one is looked for if nobody could come. */
const AGAIN = 3
/** How often somebody alone brings a fountain instead of a rocket. */
const FOUNTAINS = 0.35
/** Seconds that a fountain burns, and to look up before going in. */
const SPRAYS = 6
const LOOKS = 2.5
/** How far away the player hears what they say, in units. */
const EARSHOT = 150

const WAITING = [
  'Gleich isset soweit!',
  'Wie spät hammwa?',
  'Hömma, noch nich anzünden!',
  'Hasse die Streichhölzer?',
]
const CHEERS = [
  'Frohes Neues!',
  'Prosit Neujahr!',
  'Boah, guck ma!',
  'Dat is ne schöne!',
  'Aaaah!',
  'Oooh!',
  'Alles Gute, woll?',
]
const ALONE = [
  'Eine geht schon ma!',
  'Nur ma testen!',
  'Ich kann nich warten!',
  'Guten Rutsch!',
  'Vorsicht, heiß!',
]
const PLEASED = ['Schön, ne?', 'Hach!', 'Dat war ma wat!', 'Guten Rutsch!']
const LIGHTING = ['Achtung, geht los!', 'Alle zurück!', 'Die Nächste!']

/** Where a group stands: the crate in the middle and the people around it. */
export interface Place extends Spot {
  id: number
  slots: Spot[]
}

/** Is there a vehicle at this place? */
type Taken = (x: number, y: number) => boolean

/** Can somebody stand here without being in the way? */
const good = (map: GameMap, parked: Taken, x: number, y: number) =>
  fits(map, x, y) &&
  !parked(x, y) &&
  map.edge(1, x, y) > KERB &&
  !map.swimmable(x, y) &&
  !map.onRails(x, y)

/** The people around a crate at this place, as far as there is room for them. */
function slotsAt(map: GameMap, parked: Taken, { x, y }: Spot): Spot[] {
  // Nothing in front hides the crate.
  for (const [dx, dy] of IN_FRONT)
    if (!good(map, parked, x + dx, y + dy)) return []
  return AROUND.flatMap((degrees) => {
    const a = (degrees * Math.PI) / 180,
      dx = Math.cos(a) * WIDE,
      dy = Math.sin(a) * DEEP
    // No fence between them and the crate either.
    return [0.35, 0.7, 1].every((t) =>
      good(map, parked, x + dx * t, y + dy * t),
    )
      ? [{ x: x + dx, y: y + dy }]
      : []
  })
}

/** The places for groups beside the streets with houses, the same for everybody. */
export function placesOf(
  map: GameMap,
  net: readonly Corner[],
  parked: Taken = () => false,
): Place[] {
  const places: Place[] = [],
    taken = (p: Spot) =>
      places.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < APART),
    done = new Set<Corner>()
  for (const from of net) {
    done.add(from)
    if (!from.lively) continue
    for (const to of from.next) {
      if (done.has(to) || !to.lively) continue
      const long = Math.hypot(to.x - from.x, to.y - from.y),
        u = (to.x - from.x) / long,
        v = (to.y - from.y) / long
      for (let far = EVERY / 2; far < long; far += EVERY) {
        const middle = { x: from.x + u * far, y: from.y + v * far }
        if (taken(middle)) continue
        let best: Spot[] = [],
          at: Spot | undefined
        for (const side of sides(map, middle, u, v))
          // Beside a pavement there is often more room a little further away.
          for (const more of [0, 10, 20]) {
            const out = Math.hypot(side.x - middle.x, side.y - middle.y) || 1,
              spot = {
                x: side.x + ((side.x - middle.x) / out) * more,
                y: side.y + ((side.y - middle.y) / out) * more,
              },
              slots = slotsAt(map, parked, spot)
            if (slots.length > best.length) [best, at] = [slots, spot]
          }
        if (!at || best.length < LEAST || taken(at)) continue
        const id = places.length,
          count = LEAST + Math.floor(hash(id, 1, 881) * (MOST - LEAST + 1))
        places.push({ ...at, id, slots: best.slice(0, count) })
      }
    }
  }
  return places
}

const far = (p: Spot, x: number, y: number) => Math.hypot(p.x - x, p.y - y)

/** Draws somebody with something in hand. */
export type Hold = (
  look: (typeof PEOPLE)[number],
  side: Side,
  step: number,
  what: 'rocket' | 'sparkler',
) => Canvas

/** Somebody in a group. */
export class Reveller extends Creature {
  override girth = 9
  readonly person: number
  private readonly slot: Spot
  private readonly crate: Spot
  private readonly hold: Hold
  private readonly likesSparklers: boolean
  /** Where to go next. */
  private way: Spot[] = []
  /** Seconds until this one sets out. */
  private wait = 0
  private leaves = false
  /** Has a rocket to bring to the crate, or puts it in for so many seconds. */
  private brings: (() => void) | null = null
  private placing = 0
  private rocket = true
  private hop = 0
  /** Is it dark enough for sparklers? */
  dark = false

  constructor(
    map: GameMap,
    random: () => number,
    place: Place,
    i: number,
    hold: Hold,
  ) {
    const slot = place.slots[i]
    super(map, random, slot.x, slot.y)
    this.slot = slot
    this.crate = place
    this.hold = hold
    this.person = (place.id * 3 + i) % PEOPLE.length
    this.likesSparklers = hash(place.id, i, 882) < 0.35
    this.turn(place.x - this.x, place.y - this.y)
  }

  /** Comes from a door along this way. */
  come(way: readonly Spot[], wait: number) {
    ;({ x: this.x, y: this.y } = way[0])
    this.way = way.slice(1)
    this.wait = wait
    this.gone = true
  }

  /** Goes in at the end of this way. */
  leave(way: readonly Spot[], wait: number) {
    this.brings = null
    this.placing = 0
    this.way = [...way]
    this.wait = wait
    this.leaves = true
  }

  get idle() {
    return !this.gone && !this.brings && !this.way.length && this.home
  }
  private get home() {
    return this.distance(this.slot) < 2
  }

  /** Carries a rocket, or something small, to the crate; then `lit` is called. */
  bring(lit: () => void, rocket = true) {
    this.brings = lit
    this.rocket = rocket
    this.placing = PLACE
  }

  cheer() {
    if (this.idle) this.hop = 0.5
  }

  /** The step out of the door also happens while this one is not to be seen. */
  tick(seconds: number) {
    this.wait -= seconds
    if (this.gone && !this.leaves && this.wait <= 0) this.gone = false
  }

  /** What is in hand. */
  get held(): 'rocket' | 'sparkler' | null {
    if (this.brings) return this.rocket ? 'rocket' : null
    return this.likesSparklers && this.dark && this.idle ? 'sparkler' : null
  }

  /** With something in hand the picture reaches below the feet. */
  override get height() {
    const up = this.hop > 0 ? 5 * Math.sin((this.hop / 0.5) * Math.PI) : 0
    return up - (this.held ? BELOW : 0)
  }

  look() {
    const { person, side, frame, held } = this
    return `reveller${person}${side}${frame}${held}`
  }
  draw() {
    const { person, side, frame, held } = this,
      look = dressed(PEOPLE[person], person, 'winter')
    return held
      ? atTheFeet(this.hold(look, side, frame, held))
      : pose(look, side, frame)
  }

  private go(to: Spot, seconds: number) {
    const dx = to.x - this.x,
      dy = to.y - this.y,
      left = Math.hypot(dx, dy),
      far = Math.min(left, WALK * seconds)
    if (left < 0.5) return true
    this.x += (dx / left) * far
    this.y += (dy / left) * far
    this.turn(dx, dy)
    this.step += seconds * 7
    return far === left
  }

  protected live(seconds: number) {
    this.hop -= seconds
    if (this.wait > 0) return
    const [next] = this.way
    if (next) {
      if (this.go(next, seconds)) this.way.shift()
      return
    }
    if (this.leaves) {
      this.gone = true
      return
    }
    const { crate, slot, brings } = this
    if (brings) {
      // Close enough to reach it.
      const near = {
        x: crate.x + (slot.x - crate.x) * 0.5,
        y: crate.y + (slot.y - crate.y) * 0.5,
      }
      if (this.distance(near) > 1) return void this.go(near, seconds)
      this.step = 0
      this.turn(crate.x - this.x, crate.y - this.y)
      this.placing -= seconds
      if (this.placing > 0) return
      this.brings = null
      brings()
    }
    if (!this.home) return void this.go(slot, seconds)
    this.step = 0
    this.turn(crate.x - this.x, crate.y - this.y)
  }
}

interface Around extends Spot {
  w: number
  h: number
}

/** A group at its place. */
class Group {
  readonly place: Place
  readonly people: Reveller[]
  /** Seconds until each rocket in the crate flies; null: no rocket. */
  readonly fuses: (number | null)[] = Array.from({ length: HOLES }, () => null)
  private due = 0
  protected quiet = 1
  leaves = false
  protected readonly random: () => number

  constructor(place: Place, people: Reveller[], random: () => number) {
    this.place = place
    this.people = people
    this.random = random
  }

  update(
    seconds: number,
    rate: number,
    dark: boolean,
    man: Spot,
    fire: (x: number, y: number) => void,
  ) {
    const { fuses, place, people, random } = this
    for (const who of people) {
      who.tick(seconds)
      // Whoever is alone has something else to light.
      who.dark = dark && people.length > 1
    }
    fuses.forEach((left, i) => {
      if (left === null) return
      fuses[i] = left - seconds
      if (left > seconds) return
      fuses[i] = null
      this.burnt(i, fire)
      for (const who of people) if (random() < 0.3) who.cheer()
    })
    if (this.leaves) return
    this.quiet -= seconds
    this.act(seconds, rate, far(place, man.x, man.y) < EARSHOT)
  }

  /** Where the rocket in a hole of the crate stands. */
  standsAt(i: number): Spot {
    return { x: this.place.x + holeOf(i), y: this.place.y - 17 }
  }

  /** Does anything stand on the ground here? */
  get shown() {
    return this.people.some(({ gone }) => !gone)
  }

  /** What stands on the ground here. */
  picture(): Canvas {
    return crate(
      this.fuses.reduce<number>(
        (n, f, i) => (f === null ? n : n | (1 << i)),
        0,
      ),
    )
  }

  /** A fuse has burned down. */
  protected burnt(i: number, fire: (x: number, y: number) => void) {
    const { x, y } = this.standsAt(i)
    fire(x, y)
  }

  /** Decides what to do next; `near` if the player hears what they say. */
  protected act(seconds: number, rate: number, near: boolean) {
    const { random } = this
    this.due = Math.min(2, this.due + seconds * rate * 2 * random())
    if (this.due >= 1) this.light()
    if (near && this.quiet <= 0) this.talk(rate > EAGER ? CHEERS : WAITING)
  }

  private light() {
    const { fuses, people, random } = this,
      idle = people.filter((who) => who.idle),
      busy = people.filter((who) => who.held === 'rocket').length,
      free = fuses.filter((left) => left === null).length
    if (!idle.length || free <= busy) return
    this.due--
    const who = idle[Math.floor(random() * idle.length)]
    who.bring(() => (fuses[fuses.indexOf(null)] = FUSE))
    if (this.quiet < 0 && random() < 0.3) this.talk(LIGHTING, who)
  }

  protected talk(words: string[], who?: Reveller) {
    const { people, random } = this,
      out = people.filter(({ gone }) => !gone)
    who ??= out[Math.floor(random() * out.length)]
    if (!who) return
    who.say(words[Math.floor(random() * words.length)], 2.5)
    this.quiet = 5 + random() * 5
  }
}

/** Somebody who comes out alone, lights a few things and goes in again. */
class Loner extends Group {
  /** What is still to be lit: rockets, or fountains. */
  private readonly todo: boolean[]
  /** Is it a fountain that is lit now? */
  private fountain = false
  /** Seconds that a fountain still burns. */
  sprays = 0
  private looks = 1
  /** Is there nothing left to do? */
  done = false
  /** The bottle comes with the first rocket, and goes when its owner does. */
  private put = false

  override get shown() {
    return this.put && !this.leaves
  }

  constructor(place: Place, who: Reveller, random: () => number, most: number) {
    super(place, [who], random)
    this.todo = Array.from(
      { length: 1 + Math.floor(random() * most) },
      () => random() < FOUNTAINS,
    )
  }

  override standsAt(): Spot {
    const { x, y } = this.place
    return { x, y: y - (this.fountain ? 8 : 10) }
  }
  override picture() {
    const lit = this.fuses[0] !== null
    return alone(
      this.fountain && (lit || this.sprays > 0)
        ? 'fountain'
        : lit
          ? 'rocket'
          : 'bottle',
    )
  }
  protected override burnt(_: number, fire: (x: number, y: number) => void) {
    if (this.fountain) this.sprays = SPRAYS
    else fire(this.place.x, this.place.y - 14)
    this.looks = LOOKS
  }
  protected override act(seconds: number, _: number, near: boolean) {
    const {
      people: [who],
      fuses,
      todo,
    } = this
    if (this.sprays > 0) {
      this.sprays -= seconds
      return
    }
    if (!who.idle || fuses[0] !== null) return
    this.looks -= seconds
    if (this.looks > 0) return
    const next = todo.pop()
    if (next === undefined) {
      if (near) this.talk(PLEASED)
      this.done = true
      return
    }
    this.fountain = next
    who.bring(() => {
      fuses[0] = FUSE
      this.put = true
    }, !next)
    if (near && this.quiet <= 0) this.talk(ALONE)
  }
}

const bottles = new Map<string, Canvas>()

/** What somebody alone puts on the ground: a bottle for the rocket, or a fountain. */
function alone(what: 'bottle' | 'rocket' | 'fountain'): Canvas {
  let c = bottles.get(what)
  if (c) return c
  const [d, g] = mk(8, 26)
  if (what === 'fountain') {
    for (let i = 0; i < 8; i++)
      R(g, 3.5 - i * 0.4, 18 + i, 1 + i * 0.8, 1, i % 3 ? '#8a5aa8' : '#ffd24a')
  } else {
    if (what === 'rocket') {
      R(g, 3.5, 8, 1, 10, '#e8d3a0')
      R(g, 3.5, 0, 1, 1, '#d8432f')
      R(g, 3, 1, 2, 1, '#d8432f')
      R(g, 2.5, 2, 3, 6, '#d8432f')
      R(g, 2.5, 4, 3, 1, '#ffd24a')
    }
    R(g, 3, 16, 2, 4, '#3f7a4a')
    R(g, 2, 19, 4, 7, '#3f7a4a')
    R(g, 2.5, 20, 1, 4, '#7fb888')
    R(g, 2, 22, 4, 2, '#f0e4c8')
  }
  bottles.set(what, (c = outline(d)))
  return c
}

/** How far from the middle of the crate a rocket stands. */
const holeOf = (i: number) => (i - (HOLES - 1) / 2) * 4

const crates = new Map<number, Canvas>()

/** The crate with a rocket in each hole whose bit is set in `full`, and a lantern. */
function crate(full: number): Canvas {
  let c = crates.get(full)
  if (c) return c
  const [d, g] = mk(30, 28)
  for (let i = 0; i < HOLES; i++) {
    if (!(full & (1 << i))) continue
    const x = 11 + holeOf(i),
      colour = ['#d8432f', '#3f7fd0', '#4a9a52', '#8a5aa8'][i]
    R(g, x - 0.5, 8, 1, 12, '#e8d3a0')
    R(g, x - 0.5, 1, 1, 1, colour)
    R(g, x - 1, 2, 2, 1, colour)
    R(g, x - 1.5, 3, 3, 6, colour)
    R(g, x - 1.5, 5, 3, 1, '#ffd24a')
  }
  R(g, 1, 17, 20, 10, '#9a6a3c')
  R(g, 1, 17, 20, 1, '#c08a52')
  R(g, 1, 21.5, 20, 1, '#6e4826')
  R(g, 1, 26, 20, 1, '#6e4826')
  R(g, 4, 17, 1.5, 10, '#7e5430')
  R(g, 16.5, 17, 1.5, 10, '#7e5430')
  // The lantern
  R(g, 24, 18, 3, 1, '#4a4450')
  R(g, 23, 19, 5, 1, '#4a4450')
  R(g, 23.5, 20, 4, 5, '#ffd96a')
  R(g, 25, 21, 1, 3, '#fff8d8')
  R(g, 23, 25, 5, 2, '#4a4450')
  crates.set(full, (c = outline(d)))
  return c
}

/** All groups near the player. */
export class Revellers {
  private readonly map: GameMap
  private readonly net: readonly Corner[]
  private readonly doors: readonly Spot[]
  private readonly parked: Taken
  private readonly hold: Hold
  private readonly random: () => number
  private places: Place[] | null = null
  private first?: Place
  private readonly groups = new Map<Place, Group>()
  /** Places at which people have been missed since the last picture. */
  private readonly missed = new Set<Place>()
  /** How many of the groups were outside in the last picture. */
  private share: number | null = null
  /** Seconds until somebody alone comes out. */
  private next: number | null = null

  /** `parked` tells where vehicles stand at first. */
  constructor(
    map: GameMap,
    net: readonly Corner[],
    doors: readonly Spot[],
    parked: Taken,
    hold: Hold,
    random: () => number = Math.random,
  ) {
    this.map = map
    this.net = net
    this.doors = doors
    this.parked = parked
    this.hold = hold
    this.random = random
  }

  /**
   * `share` of the groups are outside, and each lights `rate` rockets a second.
   * In view `alone` villagers a second come out by themselves.
   * `taken` tells where vehicles stand, and `fire` is told where a rocket rises.
   */
  update(
    seconds: number,
    {
      share,
      rate,
      dark,
      alone = 0,
    }: { share: number; rate: number; dark: boolean; alone?: number },
    view: Around,
    man: Spot,
    taken: Taken,
    fire: (x: number, y: number) => void,
  ) {
    const { groups, missed } = this,
      before = this.share
    this.share = share
    if (!share && !alone && !groups.size) return
    this.places ??= placesOf(this.map, this.net, this.parked)
    // Where the game starts there is always somebody.
    const { x, y } = this.map.world.start
    this.first ??= this.places.reduce<Place | undefined>(
      (best, p) =>
        best && far(best, x * M, y * M) <= far(p, x * M, y * M) ? best : p,
      undefined,
    )
    const { first } = this
    const outside = (p: Spot) =>
        Math.max(
          view.x - p.x,
          p.x - view.x - view.w,
          view.y - p.y,
          p.y - view.y - view.h,
        ),
      seen = (p: Spot) => outside(p) < 2 * M,
      wanted = (p: Place) =>
        share > 0 && (p === first || hash(p.id, 3, 883) < share)
    for (const [place, group] of groups)
      if (
        outside(place) > NEAR * 1.5 ||
        (group.leaves && group.people.every(({ gone }) => gone)) ||
        (!wanted(place) && outside(place) > 5 * M)
      )
        groups.delete(place)
    for (const place of missed)
      if (!wanted(place) || outside(place) > NEAR) missed.delete(place)
    // Looking for a way takes long, so only one group does it in each picture.
    let looks = 1
    for (const place of this.places) {
      if (outside(place) > NEAR) continue
      const group = groups.get(place)
      if (wanted(place)) {
        // It is time to come out while the player watches.
        if (before !== null && before < share && outside(place) < 3 * M)
          missed.add(place)
        // Somebody alone goes in first.
        if (group) {
          if (
            group instanceof Loner &&
            group.done &&
            !group.leaves &&
            looks-- > 0
          )
            this.part(group, seen)
          continue
        }
        const late = missed.has(place)
        if (late && looks-- <= 0) continue
        missed.delete(place)
        this.gather(place, taken, late ? seen : null)
      } else if (
        group &&
        !group.leaves &&
        (!(group instanceof Loner) || group.done) &&
        looks-- > 0
      )
        this.part(group, seen)
    }
    if (looks > 0) this.invite(seconds, alone, outside, taken, seen)
    const inView = [...groups.keys()].filter((p) => outside(p) < 0).length,
      most = Math.min(rate, IN_VIEW / Math.max(1, inView))
    for (const group of groups.values())
      group.update(seconds, most, dark, man, fire)
  }

  /** Now and then somebody comes out alone, at a place in view. */
  private invite(
    seconds: number,
    alone: number,
    outside: (p: Spot) => number,
    taken: Taken,
    seen: (p: Spot) => boolean,
  ) {
    if (!alone) {
      this.next = null
      return
    }
    const { groups, random } = this,
      // Sometimes sooner and sometimes later, but not long after the start.
      pause = () => (0.4 + 1.2 * random()) / alone
    this.next = Math.min(this.next ?? pause() / 3, 1.6 / alone) - seconds
    if (this.next > 0) return
    this.next = AGAIN
    const near = this.places!.filter(
        (p) => outside(p) < 3 * M && !groups.has(p) && !taken(p.x, p.y),
      ),
      inside = near.filter((p) => outside(p) < -3 * M),
      free = inside.length ? inside : near
    if (!free.length || groups.size >= LONERS) return
    const place = free[Math.floor(random() * free.length)],
      slots = place.slots.flatMap(({ x, y }, i) => (taken(x, y) ? [] : [i])),
      way = slots.length ? this.wayTo(place, seen) : null
    if (!way) return
    const who = new Reveller(
      this.map,
      random,
      place,
      slots[Math.floor(random() * slots.length)],
      this.hold,
    )
    who.come(way, 0)
    // By day one is enough; the later it gets, the more they bring along.
    groups.set(place, new Loner(place, who, random, alone < 0.03 ? 1 : 3))
    this.next = pause()
  }

  /** Those who are outside now. */
  get out(): Reveller[] {
    return [...this.groups.values()].flatMap(({ people }) =>
      people.filter(({ gone }) => !gone),
    )
  }

  /** The crates and bottles, which stay until everybody has gone in. */
  items(): Item[] {
    return this.present.map((group) => {
      const { place } = group,
        c = group.picture(),
        // Beside the crate there is a lantern.
        x = place.x - (group instanceof Loner ? c.w / 2 : 12)
      return { id: place, c, x, y: place.y + 1 - c.h, base: place.y }
    })
  }

  private get present(): Group[] {
    return [...this.groups.values()].filter(({ shown }) => shown)
  }

  lamps(): Lamp[] {
    return this.present.flatMap((group) => {
      const { x, y } = group.place
      if (!(group instanceof Loner))
        return [{ x: x + 14, y: y - 6, size: 80, strength: 0.75 }]
      return group.sprays > 0
        ? [{ x, y: y - 14, size: 110, strength: 0.9 }]
        : []
    })
  }

  /** Where fuses burn at the moment. */
  burning(): Spot[] {
    return [...this.groups.values()].flatMap((group) =>
      group.fuses.flatMap((left, i) =>
        left === null ? [] : [group.standsAt(i)],
      ),
    )
  }

  /** Where fountains burn, and how strongly from 0 to 1. */
  fountains(): (Spot & { strength: number })[] {
    return [...this.groups.values()].flatMap((group) =>
      group instanceof Loner && group.sprays > 0
        ? [{ ...group.standsAt(), strength: Math.min(1, group.sprays / 1.5) }]
        : [],
    )
  }

  /** The way to the crate from the nearest door, or along the street from out of view. */
  private wayTo(place: Place, seen: (p: Spot) => boolean): Spot[] | null {
    const nearest = (from: readonly Spot[]) => {
        let best: Spot | undefined,
          least = HOME
        for (const p of from) {
          const far = Math.hypot(p.x - place.x, p.y - place.y)
          if (far < least) [best, least] = [p, far]
        }
        return best
      },
      door = nearest(this.doors),
      way = door && footway(this.map, door, [place])
    if (way) return way
    const corner = nearest(this.net.filter((c) => c.lively && !seen(c)))
    return corner ? footway(this.map, corner, [place], SEARCH) : null
  }

  private gather(
    place: Place,
    taken: Taken,
    seen: ((p: Spot) => boolean) | null,
  ) {
    const { map, random, hold, groups } = this,
      people = place.slots.flatMap(({ x, y }, i) =>
        taken(x, y) || taken(place.x, place.y)
          ? []
          : [new Reveller(map, random, place, i, hold)],
      ),
      way = seen && people.length ? this.wayTo(place, seen) : null
    if (way) people.forEach((who, i) => who.come(way, i * LATER))
    groups.set(place, new Group(place, people, random))
  }

  /** They go in again; without a way they stay until nobody looks. */
  private part(group: Group, seen: (p: Spot) => boolean) {
    group.leaves = true
    const way = this.wayTo(group.place, seen)?.reverse()
    if (way) group.people.forEach((who, i) => who.leave(way, i * LATER))
  }
}
