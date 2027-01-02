import { clothes } from '../vehicles/rider'
import { build } from '../vehicles/body'
import { VAN } from '../vehicles/cars'
import { KINDS } from '../vehicles/kinds'
import { type Canvas, hash, type SeasonName, wintry } from '../map/art'
import type { Car } from '../map/creatures'
import { type Doing, type Lane, stopsOn } from '../map/deliveries'
import { type Air, FAIR } from '../map/greetings'
import type { View } from '../map/life'
import type { GameMap, Item } from '../map/map'
import type { Side, Walker } from '../map/player'
import { Courier, Delivery, type Trade } from '../map/post'
import { pose } from '../map/poses'
import { Pictures } from '../jobs/art'
import { litter, rubbish, weed } from '../tidy/art'
import {
  barrier,
  bench,
  box,
  burst,
  cone,
  cut,
  dust,
  heap,
  ladder,
  openRoof,
  pail,
  puddle,
  scaffold,
  sparks,
  SPRAYS,
  tiles,
  tint,
} from './art'
import {
  bushSites,
  cleaningSites,
  colourOf,
  type Kind,
  lampSites,
  pipeSites,
  Routine,
  SCAFFOLD,
  type Site,
  sitesAt,
  WORKER,
} from './sites'
import {
  BELOW_FEET,
  type Craft,
  LOOKS,
  type Tool,
  toolbox,
  withTool,
  WORDS,
} from './trades'

/** Seconds from the door to the door. */
export const LASTS = 200
/** Everybody has other customers on so many rounds, then it begins again. */
const LAPS = 4
/** Units of street between two customers of a van. */
const GAP = 5200
/** Points of a lane are so far apart. */
const GRID = 6
/** How far a van pulls over at the most, and over which way. */
const KERB = 16
const GLIDE = 90
/** So many seconds before the plumber comes the pipe bursts. */
export const BURSTS = 420
/** The street is dry again so many seconds after the repair. */
const DRIES = 150
/** Players are not sent where craftspeople come within so many seconds. */
const SOON = 1200
/** A lamp flickers for this part of the time before it is repaired. */
const BROKEN = 0.5
/** So far outside the view things are still drawn, in units. */
const NEAR = 160

interface Firm {
  name: string
  kinds: Kind[]
  /** The hours of work, and do they come on holidays and weekends, too? */
  from: number
  to: number
  always?: boolean
  /** What they drive, if it is not a van. */
  drives?: 'cleaner'
}

/** Each van belongs to people who can do different things. */
const FIRMS: Firm[] = [
  { name: 'craft0', kinds: ['roof', 'sweep'], from: 7, to: 17 },
  { name: 'craft1', kinds: ['paint', 'joiner'], from: 7, to: 17 },
  { name: 'craft2', kinds: ['bush', 'lawn'], from: 7, to: 17 },
  // Nobody wants to wait until Monday for these.
  { name: 'craft3', kinds: ['lamp', 'pipe'], from: 6, to: 22, always: true },
  // The city cleaning
  {
    name: 'craft4',
    kinds: ['litter', 'weeds'],
    from: 6,
    to: 20,
    always: true,
    drives: 'cleaner',
  },
]
/** On Saturdays they stop early. */
const SATURDAY = 13

const MODELS = { empty: build(VAN, false), driven: [build(VAN, true)] }
const trade = ({ name, kinds, drives }: Firm): Trade => {
  const who = WORKER[kinds[0]]
  return {
    name,
    kind: drives ?? 'van',
    size: KINDS[drives ?? 'van'].size,
    ...(drives
      ? { empty: KINDS[drives].empty, driven: KINDS[drives].driven }
      : MODELS),
    tones: {
      ...(drives ? KINDS[drives].colours[0] : KINDS.van.colours[1]),
      ...clothes(LOOKS[who]).tones,
    },
    look: LOOKS[who],
    load: 'tools',
    speed: 140,
    walk: 34,
    out: 14,
    gap: GAP,
    words: WORDS[who],
    angry: drives
      ? 'Ich muss noch sauber machen, lass mich durch!'
      : 'Ich muss zum Kunden, lass mich durch!',
    sound: 'horn',
    hand: LASTS,
    laps: LAPS,
  }
}

/** In winter there are no weeds, but litter in their place. */
const bare = (season: SeasonName) => wintry(season) || season === 'kahl'

/** When nothing grows there are leaves and twigs to rake. */
const rakes = (season: SeasonName) => season === 'herbst' || wintry(season)

const TOOLS: Record<Kind, Tool> = {
  roof: 'hammer',
  sweep: 'brush',
  paint: 'roller',
  joiner: 'saw',
  bush: 'shears',
  lawn: 'mower',
  lamp: 'screwdriver',
  pipe: 'wrench',
  litter: 'tongs',
  weeds: 'hoe',
}

/** Somebody who works at a house or on the street. */
export class Worker extends Courier {
  who: Craft = 'roofer'
  tool: Tool = 'hammer'
  colour = '#ffffff'
  /** How high above the ground. */
  up = 0
  /** Where to look, unless it is where they go. */
  faces: Side | null = null
  busy = false
  /** At the door nobody has anything in hand. */
  private down = false
  private beat = 0
  /** Is a stroke of the work heard just now? */
  strikes = false

  override get height() {
    return this.holds ? this.up - BELOW_FEET : this.up
  }
  private get holds() {
    return !this.atDoor || this.busy || this.faces !== null || this.step > 0
  }

  /** In hand on the way to the work. */
  private get carries(): Tool {
    return this.who === 'picker' || this.who === 'weeder' ? this.tool : 'box'
  }

  override look() {
    const { who, side, frame, tool, busy, down, colour, holds } = this
    return `craft${who}${side}${frame}${holds}${busy && tool}${busy && down}${busy && colour}`
  }
  override draw(): Canvas {
    const { who, side, frame, tool, busy, down, colour, holds } = this
    return holds
      ? withTool(
          who,
          side,
          frame,
          busy ? tool : this.carries,
          busy && down,
          colour,
        )
      : pose(LOOKS[who], side, frame)
  }

  /** High up nobody has to leap out of the way of a car. */
  override update(seconds: number, man: Walker, car: Car | null = null) {
    super.update(seconds, man, this.up > 2 ? null : car)
  }

  protected override live(seconds: number, man: Walker) {
    this.strikes = false
    super.live(seconds, man)
    if (this.faces !== null) this.side = this.faces
    if (!this.busy) return
    this.beat += seconds
    if (this.beat < (this.tool === 'mower' ? 0.15 : 0.42)) return
    this.beat = 0
    this.down = !this.down
    this.strikes = this.down
  }
}

/** One van, and all that is done where it stops. */
export class Crew extends Delivery {
  readonly firm: Firm
  readonly worker: Worker
  /** What is done at each stop, in the order of the timetable. */
  readonly routines: readonly Routine[]
  /** Is it a weekday for work, Saturday, or a day on which nobody works? */
  day: 'work' | 'saturday' | 'free' = 'work'
  /** What is going on where the van stands. */
  current: { routine: Routine; since: number } | null = null
  private readonly sketches = new Pictures()
  /** The fronts of houses in their new colour. */
  private painted?: { key: string; c: Canvas }
  private readonly kerbs = new Map<object, number>()

  constructor(
    map: GameMap,
    firm: Firm,
    lane: Lane,
    sites: Site[],
    random: () => number,
    air: Air,
  ) {
    const what = trade(firm),
      worker = new Worker(map, random, what, air)
    super(
      map,
      what,
      lane,
      sites.map(({ stop }) => stop),
      random,
      air,
      worker,
    )
    this.firm = firm
    this.worker = worker
    this.routines = sites.map((site) => new Routine(site, LASTS))
  }

  override opens(hour: number) {
    const { from, to, always } = this.firm,
      { day } = this
    if (always || day === 'work') return hour >= from && hour < to
    return day === 'saturday' && hour >= from && hour < SATURDAY
  }

  /** Who sits in the van: whoever works at the next stop. */
  override get look() {
    return LOOKS[this.worker.who]
  }

  protected override pull({ stop, far, since }: Doing) {
    const left = Math.min(stop.far - far, since)
    if (left >= GLIDE) return 0
    const t = 1 - left / GLIDE
    return this.kerb(stop, far) * t * t * (3 - 2 * t)
  }
  /** How far to the side there is room where the van stops. */
  private kerb(stop: object, far: number) {
    let most = this.kerbs.get(stop)
    if (most === undefined) {
      const { lane, map, size } = this,
        { x, y, angle } = lane.at(far),
        c = Math.cos(angle),
        s = Math.sin(angle),
        free = (aside: number) =>
          [-1, -0.5, 0, 0.5, 1].every((along) =>
            [-1, 1].every((side) => {
              const a = along * (size.length / 2 + 2),
                b = aside + side * (size.width / 2 + 2)
              return !map.blocked(x + c * a - s * b, y + s * a + c * b)
            }),
          )
      most = Math.max(0, Math.min(KERB, -map.edge(1, x, y) - 3))
      while (most > 0 && !free(most)) most -= 2
      this.kerbs.set(stop, Math.max(0, most))
    }
    return Math.max(0, most)
  }

  protected override visit({ stop, walk }: Doing, arrived: boolean) {
    const { worker } = this,
      routine = this.routines.find(({ site }) => site.stop === stop)!,
      since = walk!.stays,
      { kind } = routine.site
    worker.who = WORKER[kind]
    worker.up = 0
    worker.faces = null
    worker.busy = false
    this.current = null
    if (!walk!.door) return
    if (arrived && since < 2) worker.tell(WORDS[worker.who], 3)
    this.current = { routine, since }
    const at = routine.at(since)
    if (!at) return
    worker.goal = { x: at.x, y: at.y }
    // After a while out of view somebody is at once where they should be.
    if (worker.distance(at) > 40) Object.assign(worker, worker.goal)
    worker.up = at.up
    worker.faces = at.side
    worker.busy = at.busy
    worker.tool =
      kind === 'lawn' && rakes(this.map.season)
        ? 'rake'
        : kind === 'weeds' && bare(this.map.season)
          ? 'tongs'
          : TOOLS[kind]
  }

  /** Whether the van is out, and with whom; also when nobody is at a door. */
  override update(...args: Parameters<Delivery['update']>) {
    super.update(...args)
    if (!this.out || !this.driving) {
      if (!this.out) this.current = null
      return
    }
    this.current = null
    this.worker.who =
      WORKER[
        this.routines.find(
          ({ site }) => site.stop === this.table.at(this.clock).stop,
        )!.site.kind
      ]
  }

  /**
   * How often everything has begun again and the seconds since then. A van that
   * was held up is behind the real time.
   */
  turn(time: number): { n: number; at: number } {
    const { period } = this.table,
      late =
        this.out && !Number.isNaN(this.clock)
          ? ((time % period) - this.clock + period) % period
          : 0,
      own = time - (late < period / 2 ? late : 0)
    return { n: Math.floor(own / period), at: own % period }
  }

  /** Seconds since the worker came to the door of a stop, or until then below 0. */
  private ago(i: number, at: number) {
    const { period, legs } = this.table,
      since = at - legs[i].hands
    return since > period / 2
      ? since - period
      : since < -period / 2
        ? since + period
        : since
  }

  /** The colours of the houses that are painted now and then. */
  walls(time: number, into: Map<number, string>) {
    const { n, at } = this.turn(time)
    this.routines.forEach(({ site, stops }, i) => {
      if (site.kind !== 'paint') return
      const done = at - this.table.legs[i].hands >= stops
      into.set(site.stop.house!, colourOf(site.stop.house!, done ? n : n - 1))
    })
  }

  /** The street lamps that flicker until somebody repairs them, by their place. */
  *broken(time: number): Iterable<Site['at']> {
    const { period, legs } = this.table,
      { at } = this.turn(time)
    for (const [i, { site, stops }] of this.routines.entries()) {
      if (site.kind !== 'lamp') continue
      const left = legs[i].hands + stops - at
      if (((left + period) % period) / period < BROKEN) yield site.at
    }
  }

  /** What is worked on around this time. */
  *soon(time: number): Iterable<Site['at']> {
    const { at } = this.turn(time)
    for (const [i, { site }] of this.routines.entries()) {
      const ago = this.ago(i, at)
      if (ago > -SOON && ago < LASTS + DRIES) yield site.at
    }
  }

  /** What is in the way of cars: open holes in the street. */
  holes(time: number): Car[] {
    if (!this.out) return []
    const { at } = this.turn(time)
    return this.routines.flatMap(({ site, stops }, i) => {
      if (site.kind !== 'pipe') return []
      const ago = this.ago(i, at)
      return ago > -BURSTS && ago < stops ? [hole(site)] : []
    })
  }

  /** Everything around the work. */
  sights(time: number, view: View): Item[] {
    const { map, sketches } = this,
      list: Item[] = []
    if (!this.out) return list
    const { at, n } = this.turn(time)
    this.routines.forEach((routine, i) => {
      const { site } = routine,
        ago = this.ago(i, at)
      if (ago < -BURSTS || ago > LASTS + DRIES) return
      const { x, y } = site.stop.to
      if (
        x < view.x - NEAR ||
        x > view.x + view.w + NEAR ||
        y < view.y - NEAR ||
        y > view.y + view.h + NEAR * 2
      )
        return
      const add = (
        name: string,
        c: Canvas,
        px: number,
        py: number,
        base = py,
      ) => list.push(sketches.at(`${i}${name}`, c, px, py, base))
      if (site.kind === 'pipe') this.water(site, routine, ago, time, add)
      if (site.pieces) this.dirt(routine, ago, add)
      // Everything else is only there as long as somebody is.
      if (ago < 0 || ago >= LASTS) return
      const done = routine.done(ago)
      if (site.ladder) {
        const { ladder: l } = site
        add('ladder', ladder(l.high), l.x, l.y, l.y - 0.5)
      }
      if (ago >= routine.starts - 6 && ago < LASTS - 4) {
        const side = site.stop.to.x < site.at.x ? -1 : 1
        if (site.pieces) add('sack', rubbish(1, 1), x - 12, y + 5)
        else if (site.kind !== 'pipe')
          add(
            'box',
            box('#3f82d0', (g) => toolbox(g, 7, 10, '#3f82d0')),
            site.ladder ? site.ladder.x - 16 : x + side * 14,
            y + 7,
          )
      }
      const house = site.stop.house,
        b = house === undefined ? null : map.world.buildings[house],
        roof = map.season === 'winter' ? 'snow' : (b?.roof ?? 'anthrazit')
      if (site.patch && ago >= routine.starts && ago < routine.stops) {
        const { x: left, y: top, w, h } = site.patch,
          foot = site.at.y + 0.2
        add('open', openRoof(w, h, roof, done), left + w / 2, top + h, foot)
        if (done < 0.9) add('tiles', tiles(roof), left + 18, top + h + 13, foot)
      }
      if (site.front && b) {
        const { left, right, foot, floors } = site.front,
          wall = colourOf(house!, n)
        if (done > 0 && ago < routine.stops)
          for (const [name, c, px, py] of this.fresh(house!, wall, site, done))
            add(name, c, px, py, foot + 0.2)
        if (floors > 1)
          add(
            'scaffold',
            scaffold(right - left + 8, SCAFFOLD),
            (left + right) / 2,
            foot + 4,
            foot + 4.5,
          )
        this.worker.colour = tint(wall)
        add('pail', pail(wall), right + 9, foot + 12)
      }
      if (site.kind === 'joiner' && ago > 3 && ago < LASTS - 4) {
        add('dust', dust(), site.at.x + 2, site.at.y + 9, site.at.y - 8)
        add('bench', bench(done), site.at.x + 2, site.at.y + 7)
      }
      if (site.kind === 'bush' && done > 0)
        add('cuts', heap(map.season, done), site.at.x, site.at.y + 9)
      if (site.kind === 'lawn' && done > 0 && rakes(map.season))
        add('cuts', heap(map.season, done), site.at.x + 32, site.at.y + 18)
      if (site.kind === 'lamp') {
        for (const way of [-1, 1])
          add(`cone${way}`, cone(), site.at.x + 5 + way * 21, site.at.y + 8)
        if (done > 0 && done < 1 && hash(Math.floor(time * 3), i, 9) < 0.5)
          add(
            'sparks',
            sparks(Math.floor(time * 12) % 5),
            site.at.x,
            site.at.y - 20,
            site.at.y + 30,
          )
      }
    })
    return list
  }

  /** What the city cleaning removes, piece by piece. */
  private dirt(
    routine: Routine,
    ago: number,
    add: (n: string, c: Canvas, x: number, y: number, base?: number) => void,
  ) {
    const { pieces, kind, stop } = routine.site,
      salt = Math.round(stop.far),
      done = ago < 0 ? 0 : routine.done(ago)
    if (done >= 1) return
    const { season } = this.map,
      grows = kind === 'weeds' && !bare(season)
    pieces!.forEach(({ x, y }, i) => {
      if (i >= Math.floor(done * pieces!.length))
        add(
          `piece${i}`,
          grows ? weed(salt + i, season) : litter(salt + i),
          x,
          y + 2,
          y,
        )
    })
  }

  private water(
    { at, stop }: Site,
    { starts, stops }: Routine,
    ago: number,
    time: number,
    add: (n: string, c: Canvas, x: number, y: number, base?: number) => void,
  ) {
    // The plumber turns the water off before the pipe is mended.
    const off = starts + (stops - starts) * 0.6,
      high =
        ago < off - 20 ? 1 : ago < off ? 0.25 + ((off - ago) / 20) * 0.75 : 0,
      size =
        ago < off
          ? Math.min(1, (ago + BURSTS) / 60)
          : 1 - (ago - off) / (LASTS + DRIES - off),
      beat = Math.floor(time * 9) % SPRAYS
    if (size > 0)
      add(
        'puddle',
        puddle(size, high ? Math.floor(time * 3) % 3 : 0),
        at.x,
        at.y + 16,
        at.y - 30,
      )
    if (ago < stops) add('burst', burst(beat, high), at.x, at.y + 5, at.y - 1)
    if (ago < 0 || ago >= LASTS - 4) return
    add('barrier', barrier(), at.x, at.y + 15)
    const way = stop.to.x < at.x ? 1 : -1
    add('cone1', cone(), at.x + way * 24, at.y + 6)
    add('cone2', cone(), at.x + way * 19, at.y - 11)
  }

  /** What is painted already, as parts of the house in its new colour. */
  private fresh(
    house: number,
    wall: string,
    { front }: Site,
    done: number,
  ): [name: string, c: Canvas, x: number, y: number][] {
    const { map } = this,
      { left, right, foot, floors } = front!,
      key = `${house}${wall}${map.season}${map.advent}${map.dark}`
    if (this.painted?.key !== key)
      this.painted = { key, c: map.housePainted(house, wall).c }
    const { c } = this.painted,
      wide = right - left,
      // The picture of a house has eaves and an outline on both sides.
      edge = (c.w - wide) / 2,
      step = (p: number) => Math.round((wide * p) / 4) * 4,
      part = (
        name: string,
        from: number,
        to: number,
        top: number,
        low: number,
      ): [string, Canvas, number, number][] =>
        to > from
          ? [
              [
                name,
                cut(c, edge + from, c.h - 1 - top, to - from, top - low),
                left + (from + to) / 2,
                foot - low,
              ],
            ]
          : [],
      low = 23 + 4,
      // Not as high as the gutter and its shade.
      top = 10 + floors * 23 - 5
    if (floors < 2) return part('fresh', 0, step(done), top, 0)
    return [
      ...part('upper', 0, step(Math.min(1, done * 2)), top, low),
      ...part('lower', wide - step(Math.max(0, done * 2 - 1)), wide, low, 0),
    ]
  }
}

const HOLE = { length: 22, width: 18 }
const holes = new WeakMap<Site, Car>()
function hole(site: Site): Car {
  let car = holes.get(site)
  if (!car)
    holes.set(
      site,
      (car = { ...site.at, angle: 0, speed: 0, size: HOLE } as Car),
    )
  return car
}

/**
 * Spreads the sites of a firm over its rounds, with so much way between them.
 * What can be done at few places comes first.
 */
export function plan(sites: Site[], long: number, firm: number): Site[] {
  const rounds: Site[][] = Array.from({ length: LAPS }, () => []),
    taken = new Set<number>(),
    luck = (s: Site) => hash(Math.round(s.stop.far), firm, 741),
    many = (s: Site) => sites.filter(({ kind }) => kind === s.kind).length,
    order = sites
      .map((site) => ({ site, many: many(site), luck: luck(site) }))
      .sort((a, b) => a.many - b.many || a.luck - b.luck)
  for (const { site } of order) {
    const { far, house } = site.stop
    if (house !== undefined && taken.has(house)) continue
    const round = rounds.find((list) =>
      list.every(({ stop }) => {
        const way = Math.abs(stop.far - far)
        return Math.min(way, long - way) >= GAP
      }),
    )
    if (!round) continue
    round.push(site)
    if (house !== undefined) taken.add(house)
  }
  return rounds.flatMap((list, lap) =>
    list
      .sort((a, b) => a.stop.far - b.stop.far)
      .map((site) => ({
        ...site,
        stop: { ...site.stop, far: site.stop.far + lap * long },
      })),
  )
}

/** All craftspeople of the village. */
export class Crafts {
  readonly crews: Crew[] = []
  /** The places that a player or somebody who was called mends: broken until then. */
  readonly own = new Set<Site>()
  private readonly sites: Site[] = []
  private readonly map: GameMap
  private next = 0

  constructor(
    map: GameMap,
    lane: Lane | undefined,
    random: () => number = Math.random,
    air: Air = FAIR,
  ) {
    this.map = map
    if (!lane) return
    const stops = stopsOn(map, lane),
      all = [
        ...stops.flatMap((stop) => sitesAt(map, stop)),
        ...bushSites(map, stops),
        ...lampSites(map, lane, GRID),
        ...pipeSites(map, lane),
        ...cleaningSites(map, lane),
      ]
    this.sites = all
    FIRMS.forEach((firm, i) => {
      const sites = all.filter(({ kind }) => firm.kinds.includes(kind)),
        list = plan(sites, lane.long, i)
      if (list.length)
        this.crews.push(new Crew(map, firm, lane, list, random, air))
    })
  }

  /** Knows which day it is, and changes the walls that were painted since. */
  update(
    time: number,
    day: Crew['day'],
    repaint: (walls: Map<number, string>) => void,
  ) {
    for (const crew of this.crews) crew.day = day
    if (time < this.next && time > this.next - 5) return
    this.next = time + 1
    const walls = new Map<number, string>()
    for (const crew of this.crews) crew.walls(time, walls)
    if (this.map.repainted(walls)) repaint(walls)
    this.map.broken = new Set(
      this.crews.flatMap((crew) =>
        [...crew.broken(time)].map(({ x, y }) => `${x},${y}`),
      ),
    )
    for (const { kind, at } of this.own)
      if (kind === 'lamp')
        (this.map.broken as Set<string>).add(`${at.x},${at.y}`)
  }

  get workers(): Worker[] {
    return this.crews.map(({ worker }) => worker)
  }

  holes(time: number): Car[] {
    const list = this.crews.flatMap((crew) => crew.holes(time))
    for (const site of this.own) if (site.kind === 'pipe') list.push(hole(site))
    return list
  }

  /** Places with such work where nobody comes soon or has just been. */
  places(kind: Kind, time = this.next): Site[] {
    const taken = new Set(this.crews.flatMap((crew) => [...crew.soon(time)]))
    return this.sites.filter(
      (s) => s.kind === kind && !taken.has(s.at) && !this.own.has(s),
    )
  }

  view(time: number, view: View): Item[] {
    return this.crews.flatMap((crew) => crew.sights(time, view))
  }

  /** The chimney sweep who can be greeted from here. */
  sweepNear({ x, y }: { x: number; y: number }): Worker | undefined {
    return this.workers.find(
      (w) =>
        !w.gone && w.who === 'sweep' && Math.hypot(w.x - x, w.y - y) < GREETED,
    )
  }
}
/** From so far away one can greet somebody on a roof. */
const GREETED = 110
