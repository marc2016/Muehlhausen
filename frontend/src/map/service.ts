import { HEADINGS, paint, type Picture } from '../vehicles/model'
import { gritter, SERVICE, smallGritter } from '../vehicles/service'
import { mk } from './art'
import type { Car } from './creatures'
import type { Lamp } from './darkness'
import type { View } from './life'
import type { GameMap, Item } from './map'
import { CLEAR, type Closing, open, Round, type Spot } from './rounds'
import { type Part, reach, sidestep } from './trains'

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
/** So far ahead everyone but the player gets out of the way. */
const AHEAD = 16
/** The yellow lights take turns after so many seconds. */
const FLASH = 0.35

/** The shapes, and where they are from the point on the round to their ends. */
const SHAPES = [
  {
    models: [gritter(false), gritter(true)],
    shift: 0,
    front: 42,
    rear: -40,
    beacon: [22, 25],
    disc: -36,
  },
  {
    models: [smallGritter(false), smallGritter(true)],
    // So that both have their blade at the same place
    shift: 10,
    front: 32,
    rear: -31,
    beacon: [-6, 29],
    disc: -27,
  },
]

interface Vehicle {
  id: object
  /** The salt behind it, and the snow beside its blade. */
  salt: object
  snow: object
  shape: (typeof SHAPES)[number]
  spot: Spot
  /** How far behind its timetable it is, and how long it has been waiting. */
  late: number
  waited: number
  /** Seconds that it still stands because somebody whistled. */
  halt: number
  /** For how long it has been letting cars go first. */
  polite: number
}

const mod = (a: number, b: number) => ((a % b) + b) % b

/**
 * The vehicles that clear the streets in winter. As with the trains their
 * place follows from the time alone, but they wait for the player.
 */
export class Service {
  readonly round: Round
  /** So many seconds after one vehicle the next one comes. */
  readonly spacing: number
  private readonly closings: Closing[]
  readonly vehicles: Vehicle[]
  private time = 0
  private player: Part | null = null
  private readonly pictures = new Map<string, Picture>()

  constructor(map: GameMap, closings: Closing[] = []) {
    this.closings = closings
    const turns = (length: number) =>
      Math.max(1, Math.round(length / PACE / VEHICLES / TRAINS))
    this.round = new Round(
      map,
      (length) => TRAINS * turns(length) * VEHICLES,
      closings,
    )
    this.spacing = this.round.period / VEHICLES
    this.vehicles = Array.from(
      { length: this.round.length ? VEHICLES : 0 },
      (_, i) => ({
        id: {},
        salt: {},
        snow: {},
        shape: SHAPES[i % SHAPES.length],
        spot: { x: 0, y: 0, angle: 0, speed: 0 },
        late: 0,
        waited: 0,
        halt: 0,
        polite: 0,
      }),
    )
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
      v.spot = this.round.at(this.phase(i))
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
      v.spot = this.round.at(this.phase(i))
      if (pace < 0.1) v.spot.speed = 0
    })
  }

  /** The vehicles as others on the street see them. */
  get out(): Car[] {
    return this.vehicles.map((v) => {
      const { front, rear } = v.shape,
        [x, y] = this.place(v, (front + rear) / 2)
      return {
        x,
        y,
        angle: v.spot.angle,
        speed: v.spot.speed,
        size: { length: front - rear, width: 2 * HALF },
      }
    })
  }

  /** Whoever is so near stands for some seconds, but never on the railway. */
  whistle(at: { x: number; y: number }, far: number, seconds: number) {
    const near = (a: { x: number; y: number }, b: typeof a, d: number) =>
      Math.hypot(a.x - b.x, a.y - b.y) < d
    for (const v of this.vehicles)
      if (
        near(v.spot, at, far) &&
        !this.closings.some((c) => near(v.spot, c, CLEAR + 10))
      )
        v.halt = seconds
  }

  /** The time on the round at which a vehicle is. */
  private phase(i: number) {
    return mod(
      this.time - i * this.spacing - this.vehicles[i].late,
      this.round.period,
    )
  }

  /** How many seconds ago a place was cleared that is reached at `at`. */
  age(at: number) {
    let least = Infinity
    for (let i = 0; i < this.vehicles.length; i++)
      least = Math.min(least, mod(this.phase(i) - at, this.round.period))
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
      beside: Math.abs(across) - b - HALF,
    }
  }

  /** As for the trains: the way out of the way. */
  aside(
    parts: Part[],
    seconds: number,
    free: (dx: number, dy: number) => boolean,
  ): [number, number] | null {
    for (const vehicle of this.vehicles) {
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
      const way = sidestep([HALF - left, -HALF - right], u, v, seconds, free)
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

  /** The yellow lights that shine at this moment, in units. */
  beacons(): [number, number][] {
    const side = Math.floor(this.time / FLASH) % 2 ? 5.5 : -5.5
    return this.vehicles.map((v) => {
      const [along, high] = v.shape.beacon,
        [x, y] = this.place(v, along, side)
      return [x, y - high]
    })
  }

  lamps(): Lamp[] {
    return this.vehicles.flatMap((v) => {
      const [x, y] = this.place(v, v.shape.front - 14),
        [a, b] = this.place(v, 0)
      return [
        { x, y: y - 8, size: 220, strength: 0.9, angle: v.spot.angle },
        { x: a, y: b - 8, size: 70, strength: 0.5 },
      ]
    })
  }

  /** The vehicles in this part of the map; `busy` while they push snow. */
  view(view: View, busy: boolean): Item[] {
    const items: Item[] = []
    this.vehicles.forEach((v, i) => {
      const { spot, shape } = v,
        [x, y] = this.place(v, 0)
      if (
        x < view.x - 70 ||
        y < view.y - 70 ||
        x > view.x + view.w + 70 ||
        y > view.y + view.h + 70
      )
        return
      const heading = mod(
          Math.round((spot.angle / Math.PI / 2) * HEADINGS),
          HEADINGS,
        ),
        kind = i % SHAPES.length,
        p = this.keep(`${kind},${heading},${busy}`, () =>
          paint(shape.models[+busy], heading, SERVICE),
        )
      items.push({ id: v.id, c: p.canvas, x: x - p.dx, y: y - p.dy, base: y })
      if (spot.speed < 8) return
      const frame = Math.floor(this.time * 12) % 4
      const spray = (
        id: object,
        along: number,
        across: number,
        name: string,
      ) => {
        const [a, b] = this.place(v, along, across),
          { canvas, dx, dy } = this.keep(`${name},${frame}`, () =>
            grains(name === 'snow', frame),
          )
        items.push({ id, c: canvas, x: a - dx, y: b - dy, base: b + 1 })
      }
      spray(v.salt, shape.disc - 7, 0, 'salt')
      if (busy) spray(v.snow, shape.front - 8, 16, 'snow')
    })
    return items
  }

  private keep(name: string, draw: () => Picture) {
    let p = this.pictures.get(name)
    if (!p) this.pictures.set(name, (p = draw()))
    return p
  }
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
