import { type Canvas, hash, mk, ofYear, type SeasonName } from './art'
import { Bird, type Pose } from './birds'
import { bubble, Creature } from './creatures'
import type { Lamp } from './darkness'
import type { Spot } from './footway'
import { SAID, type View } from './life'
import { type GameMap, type Item, M } from './map'
import { PEOPLE } from './passers'
import type { Side, Walker } from './player'
import { pose } from './poses'
import type { Platform } from './station'
import { stationClock, suitcase, trainBoard } from './stationThings'
import { type Call, PERIOD, STAND, type Trains } from './trains'
import { dressed } from './wardrobe'
import type { Big } from './works'

// What goes on at the station of Unna: people with suitcases, pigeons on the roofs, boards,
// clocks and announcements. Who waits follows from the time, so all players see the same.

const NAME = 'Unna'
/** From so far outside the view the station is alive, in units. */
const NEAR = 20 * M
/** Units per second. */
const WALK = 34
/** So far from the middle of the track people wait, and there they get in, in units. */
const BEHIND = 20
const EDGE = 14
/** The doors of a train, beside its middle. */
const DOORS = [-149, -101, -24, 24, 101, 149]
/** Where people wait, beside the middle of the platform. */
const PLACES = [-121, 62, -52, 118, 8, -88, 92, 34]
/** So many wait by day, and at night, when hardly anybody is out. */
const WAITING = [1, 8] as const
/** So many get out. */
const ARRIVING = [1, 6] as const
/** The last one is at the platform so many seconds before the train. */
const LAST = 22
/** They come over so many seconds. */
const SPREAD = 165

/** From the door of the station to the mouth of the tunnel, in metres. */
const SQUARE: [number, number][] = [
  [-2370, 1236],
  [-2370, 1240],
  [-2345, 1240],
  [-2314, 1234],
  [-2310.5, 1230],
]

const CASES = ['#b8403a', '#2f5a8f', '#3f7549', '#d8903a', '#5a4a6a', '#2f2f3a']

const TALK = [
  'Hoffentlich is der pünktlich.',
  'Ich fahr zu Omma.',
  'Gleis 1, oder?',
  'Der Kaffee im Tunnel is gut!',
  'Endlich Urlaub!',
  'Hab ich dat Bügeleisen aus?',
]

const COLD = ['Kalt is dat am Bahnsteig.', 'Hoffentlich is die Heizung an.']

/** An announcement begins so many seconds before the train comes. */
const ANNOUNCED = 34
/** After its gong somebody speaks, and each part is shown for so long. */
const GONG = 1.6
const SHOWN = 4
/** The warning before the doors close, and the whistle, so long after the train has come. */
const CLOSING = STAND - 5
const WHISTLE = STAND - 2

/** What is said at the station just now. */
export interface Heard {
  effect?: 'platformGong' | 'trill'
  speech?: string
  x: number
  y: number
}

/** A way made of straight pieces. */
export class Path {
  readonly long: number
  private readonly points: Spot[]

  constructor(points: Spot[]) {
    this.points = points
    this.long = points
      .slice(1)
      .reduce(
        (sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y),
        0,
      )
  }

  /** The place so far along it, and the direction there. */
  at(far: number) {
    let left = Math.max(0, far)
    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1],
        b = this.points[i],
        dx = b.x - a.x,
        dy = b.y - a.y,
        long = Math.hypot(dx, dy)
      if (left <= long || i === this.points.length - 1) {
        const part = long ? Math.min(1, left / long) : 0
        return { x: a.x + dx * part, y: a.y + dy * part, dx, dy }
      }
      left -= long
    }
    return { ...this.points[0], dx: 0, dy: 1 }
  }
}

/** Somebody who travels by train, with luggage. */
export class Traveller extends Creature {
  readonly who: number
  private readonly luggage: string | null
  private readonly season: () => SeasonName

  constructor(
    map: GameMap,
    who: number,
    luggage: string | null,
    season: () => SeasonName,
  ) {
    super(map, Math.random, 0, 0)
    this.who = who
    this.luggage = luggage
    this.season = season
  }

  /** Where this one is at the moment, and whether on the way. */
  move({ x, y, dx, dy }: ReturnType<Path['at']>, far: number) {
    this.x = x
    this.y = y
    this.turn(dx, dy)
    this.step = far / 5
    this.girth = 0
  }
  wait({ x, y }: Spot, side: Side) {
    this.x = x
    this.y = y
    this.side = side
    this.step = 0
    this.girth = 6
  }

  override allowed() {
    return true
  }
  look() {
    return `traveller${this.who}${this.season()}${this.side}${this.frame}${this.luggage}`
  }
  draw() {
    const { who, side, frame, luggage } = this,
      body = pose(dressed(PEOPLE[who], who, this.season()), side, frame)
    if (!luggage) return body
    // Room on both sides, so that the feet stay in the middle.
    const [c, g] = mk(body.w + 20, body.h),
      x = c.w / 2 + (side === 1 || side === 3 ? 10 : -10),
      put = () => g.drawImage(body, 10, 0, body.w, body.h)
    if (side === 3) put()
    suitcase(g, x, body.h - 1, luggage)
    if (side !== 3) put()
    return c
  }
  protected live() {}
}

/** A pigeon on a roof. When a train comes it flies a round, and sits down again. */
export class RoofPigeon extends Bird {
  private readonly seat: number
  private readonly n: number
  private scared = false
  /** For so many seconds it has been in the air; below 0 it only starts. */
  private flight = 0
  private readonly lands: number

  constructor(map: GameMap, n: number, at: Spot, seat: number) {
    super(map, Math.random, at, 'pigeon')
    this.seat = seat
    this.n = n
    this.lands = 5 + hash(n, 3) * 3
  }
  startle() {
    // Not all at the same moment
    if (!this.scared) this.flight = -hash(this.n, 5) * 0.6
    this.scared = true
  }

  override get flying() {
    return this.flight > 0
  }
  override get height() {
    const part = Math.max(0, this.flight) / this.lands
    return this.seat + Math.sin(Math.PI * part) * 62
  }
  override allowed() {
    return true
  }
  protected override get pose(): Pose {
    if (this.flying) return Math.floor(this.time * 11) % 2 ? 'up' : 'down'
    return !this.map.dark && Math.floor(this.time * 1.7 + this.n) % 7 < 2
      ? 'peck'
      : 'stand'
  }
  protected override roam(seconds: number) {
    this.time += seconds
    if (!this.scared) return
    this.flight += seconds
    if (this.flight <= 0) return
    if (this.flight >= this.lands) {
      this.scared = false
      this.flight = 0
      this.x = this.home.x
      this.y = this.home.y
      return
    }
    const turn = (Math.PI * 2 * this.flight) / this.lands,
      wide = 70 + hash(this.n, 7) * 70,
      way = this.n % 2 ? 1 : -1,
      x = this.home.x + Math.sin(turn) * wide * way
    this.turn(x - this.x)
    this.x = x
    this.y = this.home.y + (Math.cos(turn) - 1) * 16
  }
}

/** How long it takes until the train comes, as the board shows it. */
export function whenOf({ since }: Pick<Call, 'since'>): string {
  if (since < STAND) return 'EINSTEIGEN'
  const minutes = Math.ceil((PERIOD - since) / 60)
  return PERIOD - since < 45 ? 'GLEICH' : `IN ${minutes} MIN`
}

const inside = ({ x, y, w, h }: View, at: Spot, more: number) =>
  at.x > x - more &&
  at.x < x + w + more &&
  at.y > y - more &&
  at.y < y + h + more

interface Board extends Spot {
  track: number
}

export class StationLife {
  private readonly map: GameMap
  private readonly trains: Trains
  private readonly season: () => SeasonName
  private readonly middle: Spot | null
  private readonly boards: Board[]
  /** All clocks on platforms, also those of the other stations. */
  private readonly clocks: Spot[]
  private readonly machines: Spot[]
  private readonly kiosk: Spot | null
  private readonly travellers = new Map<string, Traveller>()
  private pigeons: RoofPigeon[] = []
  private readonly paths = new Map<string, Path>()
  private readonly pictures = new Map<string, Big>()
  private readonly ids = new Map<Spot, object>()
  private readonly bubbles = new Map<Spot, object>()
  private near = false
  private said = 0
  private last: Call | null = null
  /** The board nearest to the player, above which one reads what is said. */
  private listener: Board | null = null
  /** What is heard in this moment. */
  heard: Heard[] = []

  constructor(map: GameMap, trains: Trains, season: () => SeasonName) {
    this.map = map
    this.trains = trains
    this.season = season
    const found: Record<string, Spot[]> = {
        train_board: [],
        station_clock: [],
        ticket_machine: [],
        tunnel_kiosk: [],
      },
      { things, places = [] } = map.world
    for (const [kind, x, y] of things)
      if (Object.hasOwn(found, kind)) found[kind].push({ x: x * M, y: y * M })
    this.boards = found.train_board.map((at) => ({
      ...at,
      track: this.trackOf(at),
    }))
    this.clocks = found.station_clock
    this.machines = found.ticket_machine
    this.kiosk = found.tunnel_kiosk[0] ?? null
    const place = places.find(({ name }) => name === `Bahnhof ${NAME}`)
    // In the middle between the door and the far end of the platforms
    this.middle =
      place && this.boards.length
        ? { x: (place.x + 60) * M, y: place.y * M }
        : null
  }

  /** The platforms here, the one at the square first. */
  private get platforms(): Platform[] {
    const { middle } = this
    return (this.map.world.platforms ?? [])
      .filter(([x]) => middle && Math.abs(x * M - middle.x) < 150 * M)
      .sort((a, b) => b[1] - a[1])
  }
  private trackOf({ x, y }: Spot) {
    const near = (this.map.world.platforms ?? [])
      .filter(([a, , b]) => x > a * M && x < b * M)
      .sort((a, b) => b[1] - a[1])
    return Math.max(
      1,
      near.findIndex(([, y0, , , side, depth]) => {
        const off = (y / M - y0) * side
        return off > -1 && off < depth + 9
      }) + 1,
    )
  }

  /** What sells coffee in the tunnel. */
  get counter(): Spot | null {
    return this.kiosk
  }

  get out(): Creature[] {
    return [...this.travellers.values(), ...this.pigeons]
  }

  /** So far from the middle of its track a place on a platform is. */
  private static beside(
    [x0, y0, x1, y1, side]: Platform,
    along: number,
    off: number,
  ): Spot {
    const x = ((x0 + x1) / 2) * M + along,
      y = (y0 + ((y1 - y0) * (x / M - x0)) / (x1 - x0)) * M
    return { x, y: y + side * off }
  }

  /** The way from the door of the station to a place on a platform. */
  way(platform: Platform, along: number): Path {
    const key = `${platform[1]},${along}`
    let path = this.paths.get(key)
    if (path) return path
    const tunnel = this.map.world.underpasses![0],
      [x0, , x1] = platform,
      // The steps to this platform
      far = (y: number) =>
        Math.abs(y - StationLife.beside(platform, 0, 0).y / M),
      [end, a, b, fall = 0] = [...tunnel.steps].sort(
        (p, q) => far(p[1]) - far(q[1]),
      )[0],
      y = ((a + b) / 2) * M,
      half = ((x1 - x0) / 2) * M
    path = new Path([
      ...SQUARE.map(([x, y]) => ({ x: x * M, y: y * M })),
      { x: SQUARE.at(-1)![0] * M, y },
      // Up the steps, which lie along the platform
      { x: tunnel.box[2] * M, y },
      { x: end * M + 8, y: y + fall * M },
      // Onto the platform first, then along it
      StationLife.beside(platform, -half + 60, BEHIND),
      StationLife.beside(platform, along, BEHIND),
    ])
    this.paths.set(key, path)
    return path
  }

  /** `share` is how many people are out at this time of day, from 0 to 1. */
  update(
    seconds: number,
    view: View,
    man: Walker,
    share: number,
    coarse: number,
  ) {
    this.heard = []
    const { middle, trains, boards } = this
    if (!middle || coarse > 2 || !inside(view, middle, 70 * M + NEAR)) {
      this.near = false
      this.last = null
      this.travellers.clear()
      this.pigeons = []
      return
    }
    const [call] = trains.calls(NAME)
    if (!call) return
    if (!this.near) this.pigeons = this.flock()
    this.populate(call, share)
    this.announce(call)
    this.last = call
    this.near = true
    this.listener = boards.reduce((a, b) =>
      Math.hypot(b.x - man.x, b.y - man.y) <
      Math.hypot(a.x - man.x, a.y - man.y)
        ? b
        : a,
    )
    // Nobody talks over the loudspeaker.
    if (!this.words(call)) this.chat(seconds, man)
    for (const pigeon of this.pigeons) {
      const train = trains.near(pigeon)
      if (train && train.pace > 0.25 && train.far < 90) pigeon.startle()
    }
  }

  private flock(): RoofPigeon[] {
    const roofs = this.map.world.things.filter(
      ([kind, x]) =>
        kind === 'platform_roof' && Math.abs(x * M - this.middle!.x) < 150 * M,
    )
    return Array.from({ length: roofs.length ? 11 : 0 }, (_, n) => {
      const [, x, y] = roofs[Math.floor(hash(n, 1) * roofs.length)],
        aside = (hash(n, 2) - 0.5) * 64
      return new RoofPigeon(
        this.map,
        n,
        { x: x * M + aside, y: y * M + aside * 0.13 },
        36 + hash(n, 4) * 18,
      )
    })
  }

  private traveller(key: string, seed: number, n: number) {
    let one = this.travellers.get(key)
    if (!one) {
      const luggage = hash(seed, n, 11)
      one = new Traveller(
        this.map,
        (Math.floor(hash(seed, 1, 12) * PEOPLE.length) + n) % PEOPLE.length,
        luggage < 0.75
          ? CASES[Math.floor((luggage / 0.75) * CASES.length)]
          : null,
        this.season,
      )
      this.travellers.set(key, one)
    }
    return one
  }

  /** Everybody is where the time says: on the way, at their place, or in the train. */
  private populate({ platform, since, round }: Call, share: number) {
    const kept = new Set<string>(),
      many = ([least, most]: readonly [number, number]) =>
        Math.round(least + (most - least) * Math.min(1, share)),
      /** Whoever is here stays, even if fewer are out now. */
      shown = (key: string, n: number, all: number, far: number) =>
        this.travellers.has(key) || (n < all && (!this.near || far < 60)),
      show = (key: string, seed: number, n: number) => {
        kept.add(key)
        return this.traveller(key, seed, n)
      }
    for (const next of [0, 1])
      PLACES.forEach((along, n) => {
        const wave = round + next,
          key = `w${wave},${n}`,
          path = this.way(platform, along),
          there = LAST + SPREAD * hash(wave, n, 13),
          until = next ? PERIOD - since : -since,
          far = path.long - (until - there) * WALK
        if (far < 0 || !shown(key, n, many(WAITING), far)) return
        if (far < path.long) show(key, wave, n).move(path.at(far), far)
        else if (until > 0) {
          const turn = Math.floor((until + n * 3) / 7),
            look = hash(wave, n, turn),
            track: Side = platform[4] > 0 ? 3 : 0
          show(key, wave, n).wait(
            path.at(path.long),
            look < 0.5 ? track : look < 0.65 ? 1 : look < 0.8 ? 2 : 0,
          )
        } else {
          // The train is there: in through the nearest door, after those who get out.
          const door = DOORS.reduce((a, b) =>
              Math.abs(b - along) < Math.abs(a - along) ? b : a,
            ),
            way = new Path([
              StationLife.beside(platform, along, BEHIND),
              StationLife.beside(platform, door, BEHIND),
              StationLife.beside(platform, door, EDGE),
            ]),
            gone = (since - 2.5 - n * 0.5) * WALK
          if (gone >= way.long) return
          if (gone > 0) show(key, wave, n).move(way.at(gone), gone)
          else show(key, wave, n).wait(way.at(0), platform[4] > 0 ? 3 : 0)
        }
      })
    for (let n = 0; n < ARRIVING[1]; n++) {
      const key = `a${round},${n}`,
        door = DOORS[n],
        out = (since - 0.8 - n * 0.35) * WALK,
        step = BEHIND - EDGE,
        path = this.way(platform, door),
        far = out - step
      if (out < 0 || far >= path.long) continue
      if (!shown(key, n, many(ARRIVING), out)) continue
      const one = show(key, -round, n)
      if (far < 0)
        one.move(
          {
            ...StationLife.beside(platform, door, EDGE + out),
            dx: 0,
            dy: platform[4],
          },
          out,
        )
      else {
        const { x, y, dx, dy } = path.at(path.long - far)
        one.move({ x, y, dx: -dx, dy: -dy }, far)
      }
    }
    for (const key of this.travellers.keys())
      if (!kept.has(key)) this.travellers.delete(key)
  }

  /** Now and then somebody who waits says a word to the player. */
  private chat(seconds: number, man: Walker) {
    this.said -= seconds
    if (this.said > 0) return
    for (const one of this.travellers.values())
      if (one.girth && one.distance(man) < 30) {
        const words =
          ofYear(this.season()) === 'winter' ? [...TALK, ...COLD] : TALK
        one.say(words[Math.floor(Math.random() * words.length)], 3.5)
        this.said = 12
        return
      }
  }

  private announce(call: Call) {
    const { last, boards } = this
    if (!last) return
    const track = this.platforms.indexOf(call.platform) + 1,
      board = boards.find((b) => b.track === track) ?? boards[0],
      // From before the train comes until it leaves, in one piece
      time = ({ since }: Call) => (since > STAND + 30 ? since - PERIOD : since),
      passes = (at: number) => time(last) < at && time(call) >= at,
      tell = (heard: Omit<Heard, 'x' | 'y'>) =>
        this.heard.push({ ...heard, x: board.x, y: board.y })
    if (passes(-ANNOUNCED)) tell({ effect: 'platformGong' })
    if (passes(GONG - ANNOUNCED))
      tell({
        speech: `Auf Gleis ${track} fährt ein: der Zug nach ${call.to}. Vorsicht an der Bahnsteigkante!`,
      })
    if (passes(CLOSING))
      tell({ speech: 'Bitte einsteigen. Die Türen schließen.' })
    if (passes(WHISTLE)) tell({ effect: 'trill' })
  }

  /** The words of the announcement that one can read just now. */
  private words(call: Call): string {
    const track = this.platforms.indexOf(call.platform) + 1,
      since = call.since - PERIOD + ANNOUNCED - GONG,
      parts = [
        `Auf Gleis ${track} fährt ein:`,
        `der Zug nach ${call.to}.`,
        'Vorsicht an der Bahnsteigkante!',
      ]
    if (since >= 0 && since < parts.length * SHOWN)
      return parts[Math.floor(since / SHOWN)]
    return call.since >= CLOSING && call.since < STAND
      ? 'Bitte einsteigen!'
      : ''
  }

  private picture(key: string, draw: () => Big): Big {
    let p = this.pictures.get(key)
    if (!p) {
      this.pictures.set(key, (p = draw()))
      // The hands of the clocks move all the time.
      if (this.pictures.size > 30)
        this.pictures.delete(this.pictures.keys().next().value!)
    }
    return p
  }

  /** Boards, the clocks of all stations at `hours`, and what is announced. */
  items(view: View, hours: number): Item[] {
    const out: Item[] = [],
      winter = this.season() === 'winter',
      put = (at: Spot, { c, dx }: Big) => {
        // It hides the same thing of the map, which stands still.
        out.push({
          id: this.idOf(this.ids, at),
          c,
          x: Math.round((at.x - dx) * 2) / 2,
          y: Math.round((at.y - c.h + 1) * 2) / 2,
          base: at.y + 0.01,
        })
      },
      minutes = Math.floor(hours * 60)
    for (const at of this.clocks)
      if (inside(view, at, 60))
        put(
          at,
          this.picture(`clock${minutes}${winter}`, () =>
            stationClock(winter, minutes / 60),
          ),
        )
    const call = this.last
    if (!this.near || !call) return out
    const track = this.platforms.indexOf(call.platform) + 1,
      to = call.to.toUpperCase(),
      when = whenOf(call),
      words = this.words(call)
    for (const at of this.boards) {
      if (!inside(view, at, 90)) continue
      // Each board names its own platform; where no train stops, it says so.
      const shown =
          at.track === track
            ? { track, to, when }
            : { track: at.track, to: 'KEIN ZUG', when: '' },
        board = this.picture(
          `${shown.track}${shown.to}${shown.when}${winter}`,
          () => trainBoard(winter, shown),
        )
      put(at, board)
      if (!words || at !== this.listener) continue
      const c: Canvas = this.picture(words, () => ({
        c: bubble(words),
        dx: 0,
      })).c
      out.push({
        id: this.idOf(this.bubbles, at),
        c,
        x: at.x - c.w / 2,
        y: at.y - board.c.h - c.h,
        base: SAID,
      })
    }
    return out
  }

  /** The identity of a picture for the scene. */
  private idOf(all: Map<Spot, object>, at: Spot) {
    let id = all.get(at)
    if (!id) all.set(at, (id = {}))
    return id
  }

  /** The screens shine a little, and the kiosk for those who are in the tunnel. */
  lamps(): Lamp[] {
    if (!this.near) return []
    const { kiosk } = this
    return [
      ...this.boards.map(({ x, y }) => ({
        x,
        y: y - 56,
        size: 44,
        strength: 0.6,
        white: true,
      })),
      ...this.machines.map(({ x, y }) => ({
        x,
        y: y - 18,
        size: 22,
        strength: 0.7,
        white: true,
      })),
      ...(kiosk && this.map.lifted
        ? [{ x: kiosk.x, y: kiosk.y - 20, size: 62, strength: 0.95 }]
        : []),
    ]
  }
}
