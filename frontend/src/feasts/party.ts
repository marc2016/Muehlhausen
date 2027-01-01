import type { Canvas, Look, SeasonName } from '../map/art'
import { ofYear } from '../map/art'
import { CHILDREN, childDressed } from '../map/children'
import { Creature } from '../map/creatures'
import type { Lamp } from '../map/darkness'
import { footway, type Spot } from '../map/footway'
import { type GameMap, type Item, M } from '../map/map'
import { PEOPLE } from '../map/passers'
import type { Side } from '../map/player'
import { pose } from '../map/poses'
import { atTheFeet, BELOW } from '../map/residents'
import { dressed } from '../map/wardrobe'
import type { Food } from '../play/pantry'
import { layersOf } from './art'
import type { FeastName, Occasion } from './feasts'
import {
  behind,
  isStall,
  layoutOf,
  MIDDLE,
  type Piece,
  type Post,
  postsOf,
  seatsOf,
  solidsOf,
  type StallName,
} from './sites'

// A feast that is going on: what stands there, and the guests.

/** From so far outside the view everything is got ready, in units. */
const NEAR = 25 * M
/** So far from a house guests come and go. */
const HOME = 90 * M
/** Units per second. */
const WALK = 34
/** The next one sets out after so many seconds. */
const LATER = 1.4
/** How long somebody stays at a place, in seconds. */
const STAYS = [14, 40] as const
/** So near to the middle the player is at the feast. */
const THERE = 16 * M
const EARSHOT = 110
/** The music of the feast is heard as far as this. */
const MUSIC = 45 * M
/** Of all guests so many are children. */
const KIDS = 0.25
/** Of the places for guests so many are taken. */
const FULL = 0.7
/** Looking for a way around the tables takes so many steps at the most. */
const SEARCH = 2500

const TALK: Record<FeastName, readonly string[]> = {
  knut: [
    'Boah, wie dat brennt!',
    'Tschüss, Tannenbaum!',
    'Hier isset schön warm!',
    'Unser Baum war auch dabei!',
  ],
  easterFire: [
    'Frohe Ostern!',
    'Dat is ma ’n Feuer!',
    'Der Winter is vorbei, woll?',
    'Geh nich so nah dran!',
  ],
  may: [
    'Darf ich bitten?',
    'Schöner Maibaum, ne?',
    'Der Mai is gekommen!',
    'Noch ’n Tänzken?',
  ],
  barbecue: [
    'Die Wurst is super!',
    'Danke, liebe Feuerwehr!',
    'Mit Senf oder Ketchup?',
    'Hömma, noch eine Runde!',
  ],
  summer: [
    'Wat für ’n Wetter!',
    'Dat ganze Dorf is da!',
    'Spielen die auch wat Langsames?',
    'Prost, woll?',
  ],
  christmas: [
    'Frohe Weihnachten!',
    'Riecht dat gut hier!',
    'Hasse schon alle Geschenke?',
    'Noch ’n Punsch?',
  ],
}
const SELLERS: Record<StallName, readonly string[]> = {
  grill: ['Frisch vom Grill!', 'Wer will noch ne Wurst?'],
  drinks: ['Wat darf’t sein?', 'Hier gibt et wat zu trinken!'],
  sweets: ['Wat Süßes?', 'Frische Brezeln!'],
}

/** Draws somebody with something in hand. */
export type Hold = (look: Look, side: Side, step: number, what: Food) => Canvas

const pick = <T>(list: readonly T[], random: () => number): T =>
  list[Math.floor(random() * list.length)]

/** Whoever is at a feast. */
export class Guest extends Creature {
  override girth = 8
  readonly number: number
  readonly child: boolean
  private readonly season: () => SeasonName
  private readonly hold: Hold
  /** Where this one is or is going; null on the way home. */
  post: Post | null = null
  private way: Spot[] = []
  private wait = 0
  private stay = 0
  private time: number
  food: Food | null = null
  leaves = false

  constructor(
    map: GameMap,
    random: () => number,
    number: number,
    child: boolean,
    season: () => SeasonName,
    hold: Hold,
  ) {
    super(map, random, 0, 0)
    this.number = number
    this.child = child
    this.season = season
    this.hold = hold
    this.time = random() * 9
  }

  private get person(): Look {
    const { child, number, season } = this
    return child
      ? childDressed(number % CHILDREN.length, season())
      : dressed(
          PEOPLE[number % PEOPLE.length],
          number % PEOPLE.length,
          season(),
        )
  }

  /** Is at the place, and not only on the way. */
  get there() {
    return !!this.post && !this.way.length && this.wait <= 0
  }
  get sits() {
    return this.there && this.post!.doing === 'sit'
  }
  /** Would like to go somewhere else. */
  get bored() {
    return this.there && this.stay <= 0
  }

  /** Is at once where the post is. */
  settle(post: Post) {
    this.post = post
    this.way = []
    this.x = post.x
    this.y = post.y
    this.begin()
  }
  /** Goes there along a way, after so many seconds. */
  go(post: Post | null, way: readonly Spot[], wait = 0) {
    this.post = post
    // Onto a bench it is one more step.
    this.way = post ? [...way, post] : [...way]
    this.wait = wait
    if (!post) this.leaves = true
  }
  /** Stays a little longer, because there is no way to another place. */
  remain() {
    this.stay = 8
  }

  private begin() {
    const { post, random } = this,
      [least, most] = STAYS
    this.stay = least + random() * (most - least)
    this.step = 0
    this.turn(post!.to.x - this.x, post!.to.y - this.y)
    if (post!.doing === 'sit') this.side = 0
  }

  override allowed() {
    // The rows of benches are narrow; the way was looked for already.
    return true
  }

  /** High in the air for a moment, in units. */
  private get hop() {
    if (!this.there) return 0
    const { doing } = this.post!,
      t = this.time
    if (doing === 'hop') return 13 * Math.abs(Math.sin(t * 4.2))
    return doing === 'dance' ? 3 * Math.abs(Math.sin(t * 6)) : 0
  }
  /** What is in hand; nobody dances with a sausage. */
  private get held() {
    const { post, food, leaves } = this
    return !food ||
      leaves ||
      (post && post.doing !== 'watch' && post.doing !== 'chat')
      ? null
      : food
  }
  override get height() {
    return this.hop - (this.held ? BELOW : 0)
  }

  look() {
    const { child, number, side, frame, held, sits } = this
    return `guest${child}${number}${this.season()}${sits ? 's' : `${side}${frame}`}${held}`
  }
  draw() {
    const { person, side, frame, held, sits } = this
    return held
      ? atTheFeet(this.hold(person, side, frame, held))
      : pose(person, side, frame, sits)
  }

  protected live(seconds: number) {
    this.time += seconds
    if (this.wait > 0) {
      this.wait -= seconds
      return
    }
    const [next] = this.way
    if (next) {
      const dx = next.x - this.x,
        dy = next.y - this.y,
        left = Math.hypot(dx, dy),
        far = Math.min(left, WALK * seconds)
      if (left > 0) {
        this.x += (dx / left) * far
        this.y += (dy / left) * far
        this.turn(dx, dy)
        this.step += seconds * 7
      }
      if (far < left) return
      this.way.shift()
      if (!this.way.length && this.post) this.begin()
      return
    }
    if (this.leaves) {
      this.gone = true
      return
    }
    this.stay -= seconds
    if (this.post?.doing === 'dance') {
      // They turn around now and then.
      this.step = Math.floor(this.time * 4) % 4
      this.side = ([0, 2, 3, 1] as const)[Math.floor(this.time / 1.6) % 4]
    }
  }
}

/** Somebody behind the counter of a stall. */
class Seller extends Creature {
  readonly number: number
  private readonly season: () => SeasonName

  constructor(
    map: GameMap,
    random: () => number,
    piece: Piece,
    season: () => SeasonName,
  ) {
    super(map, random, piece.x + 4, piece.y - 9)
    this.number = Math.round(piece.x / M) % PEOPLE.length
    this.season = season
  }
  look() {
    return `seller${this.number}${this.season()}`
  }
  draw() {
    const { number } = this
    return pose(
      { ...dressed(PEOPLE[number], number, this.season()), apron: true },
      0,
      0,
    )
  }
  protected live() {}
}

interface View extends Spot {
  w: number
  h: number
}

/** Everything of the feast that the village celebrates now. */
export class Party {
  private readonly map: GameMap
  private readonly doors: readonly Spot[]
  private readonly hold: Hold
  private readonly random: () => number
  private occasion: Occasion | null = null
  /** What is to be put up, and what stands already. */
  private plan: readonly Piece[] = []
  private readonly up = new Set<Piece>()
  private posts: Post[] = []
  private guests: Guest[] = []
  private sellers: Seller[] = []
  /** Was it open in the last picture? */
  private was: boolean | null = null
  private time = 0
  private quiet = 4
  private readonly ids = new WeakMap<Piece, object[]>()

  constructor(
    map: GameMap,
    doors: readonly Spot[],
    hold: Hold,
    random: () => number = Math.random,
  ) {
    this.map = map
    this.doors = doors
    this.hold = hold
    this.random = random
  }

  /** The middle of the place where it is, in units. */
  static at({ feast }: Occasion): Spot {
    const [x, y] = MIDDLE[feast.site]
    return { x: x * M, y: y * M }
  }

  /**
   * `taken` tells where vehicles and camps are; nothing is put up there, nor where
   * the player stands at the moment.
   */
  update(
    seconds: number,
    occasion: Occasion | null,
    view: View,
    man: Spot,
    taken: (x: number, y: number) => boolean,
  ) {
    const built = occasion?.built ? occasion : null,
      same =
        built?.feast.name === this.occasion?.feast.name &&
        built?.from === this.occasion?.from
    this.time += seconds
    if (!same) {
      this.plan = built ? layoutOf(built.feast.name) : []
      this.up.clear()
      this.guests = []
      this.sellers = []
      this.was = null
      if (this.occasion) this.tell()
    }
    this.occasion = built
    if (!built) return
    this.raise(man, taken)
    const at = Party.at(built),
      outside = Math.max(
        view.x - at.x,
        at.x - view.x - view.w,
        view.y - at.y,
        at.y - view.y - view.h,
      )
    if (outside > NEAR) {
      this.guests = []
      this.was = null
      return
    }
    this.guests = this.guests.filter(({ gone }) => !gone)
    if (built.open) this.fill(man)
    else if (this.was) this.sendHome()
    this.was = built.open
    if (built.open) this.entertain(seconds, man, built.feast.name)
  }

  /** Puts up what is missing and has room now. */
  private raise(man: Spot, taken: (x: number, y: number) => boolean) {
    const { plan, up, map, random } = this
    if (up.size === plan.length) return
    let more = false
    for (const piece of plan) {
      if (up.has(piece)) continue
      const room = solidsOf(piece).every((rect) => {
        const { left, right, top, bottom } = rect
        if (
          man.x > left - 8 &&
          man.x < right + 8 &&
          man.y > top - 4 &&
          man.y < bottom + 8
        )
          return false
        for (let y = top; y <= bottom; y += 6)
          for (let x = left; x <= right; x += 6) if (taken(x, y)) return false
        return true
      })
      if (!room) continue
      up.add(piece)
      more = true
    }
    if (!more) return
    const pieces = [...up]
    this.posts = pieces.flatMap((piece) =>
      piece.kind === 'castle'
        ? [-14, 0, 14].map((dx, i): Post => ({
            doing: 'hop',
            kids: true,
            x: piece.x + dx,
            y: piece.y - 14 - (i % 2) * 6,
            to: { x: piece.x + dx, y: piece.y + 20 },
          }))
        : postsOf(piece),
    )
    this.sellers = pieces
      .filter(({ kind }) => isStall(kind))
      .map((piece) => new Seller(map, random, piece, () => map.season))
    this.tell()
  }

  /** Tells the map where nobody can walk, and where one can sit. */
  private tell() {
    const pieces = [...this.up]
    this.map.setStands(pieces.flatMap(solidsOf), pieces.flatMap(seatsOf))
  }

  /** The last steps to a place, from where one gets to on foot. */
  static steps(post: Post): Spot[] {
    // Between the rows of benches, whose ends are in reach.
    if (post.doing === 'sit')
      return [{ ...behind(post), x: post.aisle! }, behind(post)]
    // The castle is entered from the front.
    return [post.doing === 'hop' ? { x: post.x, y: post.to.y - 10 } : post]
  }
  /** From one place to another. */
  private way(from: Spot[], to: Spot[], tries: number): Spot[] | null {
    const way = footway(this.map, from[0], [to[0]], tries)
    return way && [...from.toReversed(), ...way, ...to]
  }

  private free(man: Spot, kid: boolean): Post[] {
    const used = new Set(this.guests.map(({ post }) => post))
    return this.posts.filter(
      (p) =>
        !used.has(p) &&
        (!p.kids || kid) &&
        Math.hypot(p.x - man.x, p.y - man.y) > 14,
    )
  }

  /** Lets guests come until there are enough. */
  private fill(man: Spot) {
    const { guests, posts, random, map, hold } = this,
      /** The player watches how it begins. */
      late = this.was === false,
      wanted = Math.round(posts.length * FULL)
    if (guests.length >= wanted || (this.was && !late)) return
    const door = late ? this.nearestDoor() : null
    for (let i = guests.length; i < wanted; i++) {
      const child = random() < KIDS,
        free = this.free(man, child)
      if (!free.length) break
      const post = pick(free, random),
        guest = new Guest(
          map,
          random,
          Math.floor(random() * 100),
          child,
          () => map.season,
          hold,
        )
      guest.food = this.bite(child)
      const way = door && this.way([door], Party.steps(post), SEARCH * 3)
      if (way) {
        ;[guest.x, guest.y] = [way[0].x, way[0].y]
        guest.go(post, way, i * LATER)
      } else guest.settle(post)
      guests.push(guest)
    }
  }

  private bite(child: boolean): Food | null {
    const { occasion, random } = this,
      cold = ofYear(this.map.season) === 'winter',
      drink = cold ? 'punch' : child ? 'lemonade' : 'lager'
    if (!occasion || random() < 0.25) return null
    return random() < 0.5 ? 'bratwurst' : drink
  }

  private nearestDoor(): Spot | null {
    const at = Party.at(this.occasion!)
    let best: Spot | null = null,
      least = HOME
    for (const door of this.doors) {
      const far = Math.hypot(door.x - at.x, door.y - at.y)
      if (far < least) [best, least] = [door, far]
    }
    return best
  }

  private sendHome() {
    const door = this.nearestDoor()
    this.guests.forEach((guest, i) => {
      if (guest.leaves) return
      const from = guest.post ? Party.steps(guest.post) : [guest],
        way = door && this.way(from, [door], SEARCH * 3)
      if (way) guest.go(null, way, i * LATER * 0.5)
      else guest.gone = true
    })
  }

  /** Guests change their places and talk. */
  private entertain(seconds: number, man: Spot, feast: FeastName) {
    const { guests, sellers, random } = this,
      // One way in each picture is enough.
      bored = guests.find((guest) => guest.bored)
    if (bored) {
      const free = this.free(man, bored.child),
        post = free.length ? pick(free, random) : null,
        way =
          post &&
          bored.post &&
          this.way(Party.steps(bored.post), Party.steps(post), SEARCH)
      if (post && way) {
        bored.go(post, way)
        if (random() < 0.5) bored.food = this.bite(bored.child)
      } else bored.remain()
    }
    this.quiet -= seconds
    if (this.quiet > 0) return
    this.quiet = 3.5 + random() * 4
    const near = [...guests.filter((guest) => guest.there), ...sellers].filter(
      (who) => who.distance(man) < EARSHOT,
    )
    if (!near.length) return
    const who = pick(near, random),
      stall = [...this.up].find(
        ({ kind, x }) => isStall(kind) && x + 4 === who.x,
      )
    who.say(
      who instanceof Seller && stall
        ? pick(SELLERS[stall.kind as StallName], random)
        : pick(TALK[feast], random),
      3,
    )
  }

  /** Everybody who is there. */
  get people(): Creature[] {
    return this.was ? [...this.guests, ...this.sellers] : this.guests
  }
  /** Those on the benches, whose places are taken. */
  get seated(): Guest[] {
    return this.guests.filter((guest) => guest.post?.doing === 'sit')
  }

  /** Does the player stand in front of a stall that sells now? */
  stallAt({ x, y }: Spot): StallName | null {
    if (!this.was) return null
    for (const piece of this.up)
      if (
        isStall(piece.kind) &&
        Math.abs(x - piece.x) < 26 &&
        y >= piece.y &&
        y < piece.y + 2.5 * M
      )
        return piece.kind
    return null
  }

  /** Is somebody here at the feast while it goes on? */
  static includes(occasion: Occasion | null, man: Spot): boolean {
    if (!occasion?.open) return false
    const at = Party.at(occasion)
    return Math.hypot(at.x - man.x, at.y - man.y) < THERE
  }

  /** What is played, if the player hears it. */
  music(man: Spot): 'dance' | 'carol' | null {
    const { occasion } = this
    if (!occasion?.open) return null
    const band = this.plan.find(({ kind }) => kind === 'band')
    if (!band || Math.hypot(band.x - man.x, band.y - man.y) > MUSIC) return null
    return occasion.feast.name === 'christmas' ? 'carol' : 'dance'
  }

  /** What stands there and is in view. */
  items(view: View): Item[] {
    const { occasion, time, map } = this
    if (!occasion) return []
    const { feast, open } = occasion,
      snow = map.season === 'winter'
    return [...this.up].flatMap((piece) => {
      const half = (piece.wide ?? 0) / 2 + 50
      if (
        piece.x + half < view.x ||
        piece.x - half > view.x + view.w ||
        piece.y + 20 < view.y ||
        piece.y - 120 > view.y + view.h
      )
        return []
      let ids = this.ids.get(piece)
      if (!ids) this.ids.set(piece, (ids = []))
      return layersOf(piece, feast.name, feast.title, { snow, open, time }).map(
        ({ c, dx, dy, aside }, i) => ({
          id: (ids[i] ??= {}),
          c,
          x: piece.x - dx,
          y: piece.y - dy,
          base: piece.y + aside,
        }),
      )
    })
  }

  lamps(): Lamp[] {
    const { occasion, time } = this
    if (!occasion) return []
    return [...this.up].flatMap(({ kind, x, y, wide = 0 }): Lamp[] => {
      if (kind === 'fire') {
        if (!occasion.open) return []
        const flicker =
          1 + 0.05 * Math.sin(time * 9) + 0.03 * Math.sin(time * 23)
        return [
          { x, y: y - 24, size: 260 * flicker },
          { x, y: y - 20, size: 110, strength: 0.8 },
        ]
      }
      if (kind === 'lights')
        return [-0.3, 0, 0.3].map((part) => ({
          x: x + part * wide,
          y: y - 36,
          size: 76,
          strength: 0.75,
        }))
      if (kind === 'fir') return [{ x, y: y - 34, size: 64, strength: 0.6 }]
      if (isStall(kind) || kind === 'band')
        return [
          { x, y: y - 24, size: 84, strength: occasion.open ? 0.95 : 0.4 },
        ]
      return []
    })
  }
}
