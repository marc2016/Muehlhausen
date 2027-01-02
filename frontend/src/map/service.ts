import { faded } from './cast'
import {
  headingOf,
  paint,
  type Picture,
  prepare,
  shownAngle,
} from '../vehicles/model'
import type { KindName } from '../vehicles/kinds'
import type { Regular } from '../vehicles/loans'
import type { Model, Tones } from '../vehicles/model'
import { gritter, SERVICE, smallGritter } from '../vehicles/service'
import {
  SMALL_SWEEPER_LIGHTS,
  SMALL_SWEEPERS,
  SWEEPER_LIGHTS,
  SWEEPER_TONES,
  SWEEPERS,
} from '../vehicles/sweeper'
import { type Look, mk } from './art'
import type { Car } from './creatures'
import type { Lamp } from './darkness'
import type { View } from './life'
import type { GameMap, Item } from './map'
import { CLEAR, type Closing, open, Round, type Spot } from './rounds'
import { type Part, reach, sidestep } from './trains'
import { seenAt } from '../vehicles/squash'

/** So many vehicles share the round. */
export const VEHICLES = 4
/**
 * So many units a vehicle drives in a second, about 27 km/h with all bends. A larger
 * map does not make them race: each lane has its turn less often then.
 */
export const PACE = 60
/** The time between two vehicles is a multiple of this, the timetable of the trains. */
export const TRAINS = 240
/** A vehicle waits for a player for so long, and is never later than this. */
const PATIENCE = 60
const LATEST = 120
/** It lets villagers in their cars go first for so long, then shoves them. */
const POLITE = 6
/** How much faster it drives while it is late. */
const HURRY = 0.35
/** From this gap on it brakes for a player, and here it stands. */
const BRAKE = 50
const STAND = 9
/** Half of what it takes across the street. */
const HALF = 15
/** A sweeper drives up to so much further to the right than the round leads. */
export const KERB = 6
/** They drive around a hole in the street with so much room, and swing out so early. */
const BESIDE = 4
const SWING = 90
/** So far ahead everyone but the player gets out of the way. */
const AHEAD = 16
/** The yellow lights take turns after so many seconds. */
const FLASH = 0.35

/** A shape, and where it is from the point on the round to its ends. */
interface Shape {
  kind: KindName
  models: Model[]
  shift: number
  front: number
  rear: number
  beacon: number[]
  /** Where it throws salt, if it does. */
  disc?: number
}

const SHAPES: Shape[] = [
  {
    kind: 'gritter',
    models: [gritter(false), gritter(true)],
    shift: 0,
    front: 42,
    rear: -40,
    beacon: [22, 25],
    disc: -36,
  },
  {
    kind: 'smallGritter',
    models: [smallGritter(false), smallGritter(true)],
    // So that both have their blade at the same place
    shift: 10,
    front: 32,
    rear: -31,
    beacon: [-6, 29],
    disc: -27,
  },
]

/** Who drives them: a warm cap and a jacket that is seen in the snow. */
const DRIVER: Look = {
  skin: '#e8b08a',
  hair: '#6e4630',
  hl: '#8f6244',
  shirt: '#e0dc3a',
  pants: '#e8862c',
  shoe: '#2a2420',
  hat: '#ee7414',
}

/** Those who do the same work on the round. */
interface Crew {
  /** Their names in `Fleet.regulars` begin with this. */
  name: string
  count: number
  shapes: Shape[]
  tones: Record<string, Tones>
  look: Look
  /** They drive in the middle between two of those who clear the snow. */
  between?: true
  /** They keep to the kerb where the street is wide. */
  kerb?: true
  /** Half of what one takes across the street, if it is not as wide as the others. */
  half?: number
}

const WINTER: Crew = {
  name: 'plough',
  count: VEHICLES,
  shapes: SHAPES,
  tones: SERVICE,
  look: DRIVER,
}

/** The sweepers, which clean the streets all year. */
export const SWEEPING: Crew = {
  name: 'sweeper',
  count: 2,
  shapes: [
    {
      kind: 'sweeper',
      models: SWEEPERS.driven,
      shift: 0,
      front: 29,
      rear: -29,
      beacon: SWEEPER_LIGHTS,
    },
  ],
  tones: SWEEPER_TONES,
  look: { ...DRIVER, hat: undefined },
  between: true,
  kerb: true,
}

/** A narrow one that cleans the old town of Unna. */
export const TOWN_SWEEPING: Crew = {
  name: 'small',
  count: 1,
  shapes: [
    {
      kind: 'smallSweeper',
      models: SMALL_SWEEPERS.driven,
      shift: 0,
      front: 24,
      rear: -21,
      beacon: SMALL_SWEEPER_LIGHTS,
    },
  ],
  tones: SWEEPER_TONES,
  look: { ...DRIVER, hat: undefined },
  half: 11,
}
/** So many units it drives in a second: people are on foot there. */
const STROLL = 42
/** Inside the ring, in metres, and the streets of the ring itself. */
const OLD_TOWN = { left: -2735, top: 1345, right: -2330, bottom: 1830 }
const RING = ['Nordring', 'Ostring', 'Südring', 'Westring', 'Ringtunnel']

/** The round through the streets of the old town. */
export const townRound = (map: GameMap) =>
  new Round(map, (length) => length / STROLL, [], {
    ...OLD_TOWN,
    without: RING,
  })

interface Vehicle extends Regular {
  id: object
  /** The salt behind it, and the snow beside its blade. */
  salt: object
  snow: object
  shape: Shape
  spot: Spot
  /** How far behind its timetable it is, and how long it has been waiting. */
  late: number
  waited: number
  /** Seconds that it still stands because somebody whistled. */
  halt: number
  /** For how long it has been letting cars go first. */
  polite: number
  /** From when to when somebody else had it, in seconds. */
  gone: { from: number; to: number } | null
}

const mod = (a: number, b: number) => ((a % b) + b) % b
const close = (
  a: { x: number; y: number },
  b: { x: number; y: number },
  far: number,
) => Math.hypot(a.x - b.x, a.y - b.y) < far

/**
 * The vehicles that clear the streets, of snow or of dirt. As with the trains their
 * place follows from the time alone, but they wait for the player.
 */
export class Service {
  readonly round: Round
  /** So many seconds after one vehicle the next one comes. */
  readonly spacing: number
  private readonly map: GameMap
  private readonly closings: Closing[]
  private readonly crew: Crew
  /** How much later than the first of the winter service the first one comes. */
  private readonly shift: number
  readonly vehicles: Vehicle[]
  /** Half of what one of them takes across the street. */
  private readonly half: number
  private time = 0
  private player: Part | null = null
  /** Open holes in the streets. */
  holes: readonly Car[] = []
  private readonly pictures = new Map<string, Picture>()

  /** Two crews can share a `round`; then they never meet on the same lane. */
  constructor(
    map: GameMap,
    closings: Closing[] = [],
    crew: Crew = WINTER,
    round?: Round,
  ) {
    this.map = map
    this.closings = closings
    this.crew = crew
    this.half = crew.half ?? HALF
    const turns = (length: number) =>
      Math.max(1, Math.round(length / PACE / VEHICLES / TRAINS))
    this.round =
      round ??
      new Round(map, (length) => TRAINS * turns(length) * VEHICLES, closings)
    this.spacing = this.round.period / crew.count
    // Whole rounds of the trains, as the timetable at the crossing depends on them
    this.shift = crew.between
      ? TRAINS * Math.floor(this.round.period / VEHICLES / TRAINS / 2)
      : 0
    this.vehicles = Array.from(
      { length: this.round.length ? crew.count : 0 },
      (_, i) => this.make(i),
    )
  }

  private make(i: number): Vehicle {
    const { crew } = this,
      shape = crew.shapes[i % crew.shapes.length],
      size = { length: shape.front - shape.rear, width: 2 * this.half },
      closings = () => this.closings,
      now = () => this.time,
      place = () => this.place(v, 0),
      v: Vehicle = {
        id: {},
        salt: {},
        snow: {},
        shape,
        spot: { x: 0, y: 0, angle: 0, speed: 0 },
        late: 0,
        waited: 0,
        halt: 0,
        polite: 0,
        gone: null,
        name: `${crew.name}${i}`,
        look: crew.look,
        size,
        here: true,
        walker: null,
        get x() {
          return place()[0]
        },
        get y() {
          return place()[1]
        },
        get angle() {
          return v.spot.angle
        },
        get speed() {
          return v.spot.speed
        },
        get away() {
          return v.gone?.to === Infinity
        },
        set away(is) {
          if (is === v.away) return
          if (is) v.gone = { from: now(), to: Infinity }
          else v.gone!.to = now()
        },
        hold() {
          if (!closings().some((c) => close(v.spot, c, CLEAR + 10)))
            v.halt = Math.max(v.halt, 0.5)
        },
      }
    return v
  }

  /** Those that nobody has taken. */
  private get working() {
    return this.vehicles.filter((v) => !v.away)
  }

  /** `time` is in seconds and the same for all players. */
  update(time: number, player: Part | null, cars: Part[] = []) {
    this.player = player
    const passed = time - this.time
    // After a pause, as inside a house, nobody was in the way.
    if (passed < 0 || passed > 2) return this.step(time, 0, player, cars)
    // Small steps, so that a slow frame does not carry a vehicle past the player.
    const steps = Math.max(1, Math.ceil(passed / 0.05)),
      from = this.time
    for (let i = 1; i <= steps; i++)
      this.step(from + (passed * i) / steps, passed / steps, player, cars)
  }

  private step(
    time: number,
    seconds: number,
    player: Part | null,
    cars: Part[],
  ) {
    this.time = time
    this.vehicles.forEach((v, i) => {
      v.spot = this.where(i)
      // The round goes on as if it had never been away.
      if (v.away) {
        v.late = Math.max(0, v.late - seconds * HURRY)
        return
      }
      const room = player ? this.room(v, player) : 1,
        patient = v.waited <= PATIENCE && v.late < LATEST,
        way = Math.min(
          1,
          ...cars
            .filter((c) => Math.hypot(c.x - v.spot.x, c.y - v.spot.y) < 150)
            .map((c) => this.room(v, c)),
        ),
        gives = v.polite < POLITE && v.late < LATEST ? way : 1,
        held = v.halt > 0 && v.late < LATEST,
        pace =
          held || this.trainAhead(v, time)
            ? 0
            : Math.min(gives, patient ? room : 1)
      v.halt -= seconds
      // Only once it is past them it is patient again.
      v.polite = way < 0.1 ? v.polite + seconds : way < 1 ? v.polite : 0
      v.waited = room < 1 ? v.waited + seconds : 0
      v.late = Math.max(
        0,
        Math.min(LATEST, v.late + seconds * (pace < 1 ? 1 - pace : -HURRY)),
      )
      v.spot = this.where(i)
      if (pace < 0.1) v.spot.speed = 0
    })
  }

  /** Where a vehicle is at this moment. */
  private where(i: number): Spot {
    const spot = this.round.at(this.phase(i)),
      right = this.around(
        spot,
        this.crew.kerb
          ? Math.max(
              0,
              Math.min(KERB, -this.map.edge(1, spot.x, spot.y) - this.half),
            )
          : 0,
      )
    if (!right) return spot
    spot.x -= Math.sin(spot.angle) * right
    spot.y += Math.cos(spot.angle) * right
    return spot
  }

  /** How far to the right it drives, if it would be `right` without the holes. */
  private around({ x, y, angle }: Spot, right: number) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    let out = right
    for (const hole of this.holes) {
      const along = Math.abs((hole.x - x) * c + (hole.y - y) * s),
        across = (hole.y - y) * c - (hole.x - x) * s,
        room = this.half + hole.size.length / 2 + BESIDE
      if (along > SWING + 60 || Math.abs(across - right) > room) continue
      // Towards the middle of the street, where the hole is not.
      const t = Math.min(1, Math.max(0, (SWING + 60 - along) / SWING)),
        part = t * t * (3 - 2 * t)
      out = Math.min(out, right + (across - room - right) * part)
    }
    return out
  }

  /** What can be heard of the vehicles. */
  running() {
    return this.working.map((v) => ({
      who: v.id,
      kind: v.shape.kind,
      x: v.x,
      y: v.y,
      speed: v.spot.speed,
    }))
  }

  /** The vehicles as others on the street see them. */
  get out(): Car[] {
    return this.working.map((v) => {
      const { front, rear } = v.shape,
        [x, y] = this.place(v, (front + rear) / 2)
      return {
        x,
        y,
        angle: v.spot.angle,
        speed: v.spot.speed,
        size: { length: front - rear, width: 2 * this.half },
      }
    })
  }

  /** Whoever is so near stands for some seconds, but never on the railway. */
  whistle(at: { x: number; y: number }, far: number, seconds: number) {
    for (const v of this.vehicles)
      if (
        close(v.spot, at, far) &&
        !this.closings.some((c) => close(v.spot, c, CLEAR + 10))
      )
        v.halt = seconds
  }

  /** The time on the round at which a vehicle is. */
  private phase(i: number) {
    return mod(
      this.time - this.shift - i * this.spacing - this.vehicles[i].late,
      this.round.period,
    )
  }

  /** How many seconds ago a place was cleared that is reached at `at`. */
  age(at: number) {
    let least = Infinity
    this.vehicles.forEach(({ gone }, i) => {
      let age = mod(this.phase(i) - at, this.round.period)
      // It did not come by while somebody else had it.
      if (gone && age > this.time - gone.to && age < this.time - gone.from)
        age += this.round.period
      least = Math.min(least, age)
    })
    return least
  }

  /** A late vehicle may meet a train that it would have missed. */
  private trainAhead({ spot, late }: Vehicle, time: number) {
    const u = Math.cos(spot.angle),
      w = Math.sin(spot.angle)
    if (late > 0)
      for (const c of this.closings) {
        const ahead = (c.x - spot.x) * u + (c.y - spot.y) * w,
          far = Math.hypot(c.x - spot.x, c.y - spot.y)
        // In front of it, not on it
        if (ahead > 0 && far >= CLEAR && far < CLEAR + 10 && !open(c, time, 5))
          return true
      }
    return false
  }

  /** From 1 for driving on to 0 for waiting, by the way in front. */
  private room(v: Vehicle, player: Part) {
    const { gap, beside } = this.seen(v, player)
    if (beside > 0 || gap < -20 || gap > BRAKE) return 1
    return Math.max(0, Math.min(1, (gap - STAND) / (BRAKE - STAND)))
  }

  /** How far a part is in front of a vehicle, and beside its way. */
  private seen({ spot, shape }: Vehicle, part: Part) {
    const u = Math.cos(spot.angle),
      v = Math.sin(spot.angle),
      dx = part.x - spot.x,
      dy = part.y - spot.y,
      along = dx * u + dy * v - shape.shift,
      across = dy * u - dx * v,
      [a, b] = reach(part, u, v)
    return {
      u,
      v,
      across,
      wide: b,
      gap: along - a - shape.front,
      behind: shape.rear - along - a,
      beside: Math.abs(across) - b - this.half,
    }
  }

  /** As for the trains: the way out of the way. */
  aside(
    parts: Part[],
    seconds: number,
    free: (dx: number, dy: number) => boolean,
  ): [number, number] | null {
    for (const vehicle of this.working) {
      const { spot, waited, late } = vehicle
      if (Math.abs(parts[0].x - spot.x) + Math.abs(parts[0].y - spot.y) > 200)
        continue
      let left = Infinity,
        right = -Infinity,
        hit = false
      const waits =
          parts[0] === this.player && waited <= PATIENCE && late < LATEST,
        { u, v } = this.seen(vehicle, parts[0])
      for (const part of parts) {
        const { across, wide, gap, behind, beside } = this.seen(vehicle, part)
        left = Math.min(left, across - wide)
        right = Math.max(right, across + wide)
        if (beside < 0 && behind < 0 && gap < (waits ? 0 : AHEAD)) hit = true
      }
      if (!hit) continue
      const way = sidestep(
        [this.half - left, -this.half - right],
        u,
        v,
        seconds,
        free,
      )
      if (way) return way
    }
    return null
  }

  private place({ spot, shape }: Vehicle, along: number, across = 0) {
    const c = Math.cos(spot.angle),
      s = Math.sin(spot.angle),
      a = along + shape.shift
    return [spot.x + c * a - s * across, spot.y + s * a + c * across] as const
  }

  /** A place on its picture, which does not have every direction. */
  private onPicture(v: Vehicle, along: number, across = 0) {
    const angle = shownAngle(headingOf(v.spot)),
      [x, y] = this.place(v, 0)
    return seenAt(
      { x, y, angle, speed: 0 },
      v.shape.models[0].length,
      along,
      across,
    )
  }

  /** The yellow lights that shine at this moment, in units. */
  beacons(): [number, number][] {
    const side = Math.floor(this.time / FLASH) % 2 ? 5.5 : -5.5
    return this.working.map((v) => {
      const [along, high] = v.shape.beacon,
        [x, y] = this.onPicture(v, along, side)
      return [x, y - high]
    })
  }

  lamps(): Lamp[] {
    return this.working.flatMap((v) => {
      const [x, y] = this.onPicture(v, v.shape.front - 14),
        [a, b] = this.onPicture(v, 0)
      return [
        {
          x,
          y: y - 8,
          size: 220,
          strength: 0.9,
          angle: shownAngle(headingOf(v.spot)),
        },
        { x: a, y: b - 8, size: 70, strength: 0.5 },
      ]
    })
  }

  /** The vehicles in this part of the map; `busy` while they push snow. */
  view(view: View, busy: boolean): Item[] {
    const items: Item[] = []
    this.vehicles.forEach((v, i) => {
      if (v.away) return
      const { spot, shape } = v,
        [x, y] = this.place(v, 0)
      const far = Math.max(
        view.x - x,
        x - view.x - view.w,
        view.y - y,
        y - view.y - view.h,
      )
      if (far > 800) return
      // Drawing it for the first time takes long, so that begins before it is seen.
      const until = performance.now() + 2
      if (!shape.models.every((model) => prepare(model, until)) || far > 70)
        return
      const heading = headingOf(spot),
        { shapes, tones } = this.crew,
        // The brushes turn while it moves.
        frame =
          shape.disc === undefined
            ? Math.floor(spot.speed < 8 ? 0 : this.time * 10) %
              shape.models.length
            : +busy,
        p = this.keep(`${i % shapes.length},${heading},${frame}`, () =>
          paint(shape.models[frame], heading, tones),
        )
      items.push({
        id: v.id,
        c: p.canvas,
        x: x - p.dx,
        y: y - p.dy,
        base: y + p.lead!,
      })
      if (spot.speed < 8 || shape.disc === undefined) return
      items.push(
        ...spray(
          v,
          (along, across) => this.onPicture(v, along, across),
          shape.disc,
          busy ? shape.front : null,
          this.time,
        ),
      )
    })
    return items
  }

  private keep(name: string, draw: () => Picture) {
    let p = this.pictures.get(name)
    if (!p || faded(p)) this.pictures.set(name, (p = draw()))
    return p
  }
}

const flying = new Map<string, Picture>()

/** The salt behind a vehicle, and the snow beside its blade if that is down. */
export function spray(
  ids: { salt: object; snow: object },
  place: (along: number, across: number) => readonly [number, number],
  disc: number,
  blade: number | null,
  time: number,
): Item[] {
  const frame = Math.floor(time * 12) % 4,
    one = (id: object, along: number, across: number, snow: boolean): Item => {
      const [x, y] = place(along, across),
        key = `${snow},${frame}`
      let p = flying.get(key)
      if (!p) flying.set(key, (p = grains(snow, frame)))
      return { id, c: p.canvas, x: x - p.dx, y: y - p.dy, base: y + 1 }
    },
    items = [one(ids.salt, disc - 7, 0, false)]
  if (blade !== null) items.push(one(ids.snow, blade - 8, 16, true))
  return items
}

/** Salt that flies around the disc, or snow that rolls off the blade. */
function grains(snow: boolean, frame: number): Picture {
  const w = snow ? 18 : 34,
    h = snow ? 14 : 22,
    [canvas, g] = mk(w, h)
  for (let i = 0; i < (snow ? 26 : 34); i++) {
    const turn = i * 2.4 + frame * 1.7,
      far = Math.sqrt(((i * 7 + frame * 5) % 23) / 23),
      size = snow && i % 3 === 0 ? 1.5 : i % 4 ? 0.5 : 1
    g.fillStyle = i % 3 ? '#ffffff' : '#c3d5ea'
    g.fillRect(
      Math.floor((w / 2 + Math.cos(turn) * far * (w / 2 - 2)) * 2) / 2,
      Math.floor((h / 2 + Math.sin(turn) * far * (h / 2 - 2)) * 2) / 2,
      size,
      size,
    )
  }
  return { canvas, dx: w / 2, dy: h / 2 + 2 }
}
