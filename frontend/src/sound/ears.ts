import { ofYear } from '../map/art'
import { Cat, Cow, Dog, Frog, Horse, Mouse } from '../map/animals'
import { Bird, type BirdName } from '../map/birds'
import type { Moment } from '../map/calendar'
import type { Creature } from '../map/creatures'
import { GameMap, M } from '../map/map'
import { jumping, type Walker } from '../map/player'
import type { Delivery } from '../map/post'
import type { Trains } from '../map/trains'
import type { Worker } from '../crafts/crews'
import type { Tool } from '../crafts/trades'
import { Hen } from '../map/wildlife'
import { wrap } from '../vehicles/drive'
import { type Kind, type KindName, KINDS } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'
import type { Effect } from './effects'
import {
  airy,
  audible,
  beeps,
  flying,
  type Going,
  large,
  starts,
} from './motor'
import { type Sound, VOICES } from './sound'

/** From this far away a stream and an animal can be heard, in units. */
const STREAM = 16 * M
const VOICE = 18 * M
/** How the work of craftspeople sounds. */
const STROKES: Partial<Record<Tool, Effect>> = {
  hammer: 'wood',
  brush: 'scrape',
  roller: 'swish',
  saw: 'scrape',
  shears: 'clink',
  rake: 'scrape',
  mower: 'tick',
  wrench: 'clink',
  tongs: 'find',
  hoe: 'scrape',
}
/** Trains are heard from further off, and their whistle further still. */
const TRAIN = 55 * M
const WHISTLE = 110 * M
/** Engines are heard from so far away, and helicopters from further off. */
const ENGINE = 26 * M
const ROTOR = 80 * M
/** So loud are the vehicles of others at most. */
const OTHERS = 0.75
/** The starter turns for so many seconds before the engine runs. */
const STARTER = 0.45
/** The warning of a truck that goes backwards comes once in so many seconds. */
const WARNING = 0.75
/** Tyres squeal above this share of the top speed, once in so many seconds, ... */
const FAST = 0.5
const SQUEAL = 0.3
/** ... in a bend of so many radians per second, or if so much speed is lost. */
const BEND = 1.9
const HARD = 300
/** What loses speed even faster has hit something. */
const HIT = 600
/** Below this speed it stands, and above this one its brakes were needed. */
const STANDS = 3
const ROLLS = 30
/** A bicycle ticks once per so many units. */
const TICK = 9
/** The hooves of a team come down once per so many units. */
const HOOF = 17

/** What the ears need of the vehicles. */
export interface Driven {
  driven: Vehicle | null
  jumping: boolean
  /** Somebody else drives, so the engine runs already. */
  along?: boolean
}

const hasTeam = (kind: KindName) => !!(KINDS[kind] as Kind).team
const isBoat = (kind: KindName) => !!(KINDS[kind] as Kind).boat
/** A vehicle that somebody else drives. */
export interface Runner {
  /** Always the same for the same vehicle. */
  who: object
  kind: KindName
  x: number
  y: number
  speed: number
}

/** How the wheels sound on each ground. */
const UNDER: Partial<Record<Effect, Going>> = {
  gravel: { rough: 2.6, bright: 1.7 },
  grass: { rough: 1.8, bright: 0.6 },
  snow: { rough: 1.6, bright: 0.45 },
}
/** Water sprays from the tyres. */
const SPRAY: Going = { rough: 2.4, bright: 2.6 }

export const HORNS: Partial<Record<KindName, Effect>> = {
  car: 'horn',
  tiny: 'horn',
  estate: 'horn',
  saloon: 'horn',
  offroader: 'horn',
  pickup: 'horn',
  van: 'horn',
  cabrio: 'horn',
  sport: 'horn',
  classic: 'horn',
  camper: 'horn',
  alcove: 'horn',
  sleek: 'horn',
  liner: 'deepHorn',
  tractor: 'deepHorn',
  combine: 'deepHorn',
  bus: 'deepHorn',
  fire: 'siren',
  police: 'siren',
  policeVan: 'siren',
  ambulance: 'siren',
  doctor: 'siren',
  tow: 'deepHorn',
  lorry: 'deepHorn',
  dumper: 'deepHorn',
  unit: 'deepHorn',
  garbage: 'deepHorn',
  cleaner: 'horn',
  taxi: 'horn',
  taxiVan: 'horn',
  kart: 'horn',
  scooter: 'horn',
  forklift: 'horn',
  heavyForklift: 'deepHorn',
  giant: 'deepHorn',
  chopper: 'deepHorn',
  beet: 'deepHorn',
  telehandler: 'horn',
  bicycle: 'bell',
  postBike: 'bell',
  parcelVan: 'horn',
  gritter: 'deepHorn',
  smallGritter: 'deepHorn',
  sweeper: 'horn',
  smallSweeper: 'horn',
  motorboat: 'horn',
  landau: 'neigh',
  prairie: 'neigh',
  gig: 'neigh',
}

/** What the ears need of the weather. */
export interface Wet {
  /** How hard it rains, from 0 to 1. */
  rain: number
  /** Is there a puddle at this place? */
  puddle(x: number, y: number): boolean
}
const DRY: Wet = { rain: 0, puddle: () => false }

/** What birds call, and how many seconds pass between the calls of one of them. */
const CALLS: Partial<Record<BirdName, [Effect, number]>> = {
  crow: ['caw', 45],
  raven: ['caw', 30],
  magpie: ['caw', 60],
  pigeon: ['coo', 40],
  stork: ['clatter', 25],
}

/** On what the player walks. */
export function ground(
  map: Pick<GameMap, 'paved' | 'walk' | 'dirt'>,
  x: number,
  y: number,
  snow: boolean,
): Effect {
  if (map.paved(x, y) < 0 || map.walk(x, y) < 0) return 'hard'
  if (snow) return 'snow'
  return map.dirt(x, y) < 0 ? 'gravel' : 'grass'
}

/** How loud the nearest stream is at a place, from 0 to 1. */
export function streamAt(map: GameMap, x: number, y: number): number {
  const lines = map.world.streams.map(([, line]) => line),
    near = map.near(lines, x, y, 0, 0, STREAM)
  if (!near.length) return 0
  const [far] = GameMap.along(near, x, y)
  return Math.max(0, 1 - far / STREAM) ** 2
}

/** Compares each picture with the one before and plays what happened. */
export class Ears {
  private readonly sound: Sound
  private readonly map: GameMap
  private readonly random: () => number
  private foot = 0
  private up = false
  private driven: Vehicle | null = null
  private speed = 0
  private jumping = false
  private way = 0
  private look = 0
  private bird = 3
  /** For how long the player has been in the vehicle, and what is under it. */
  private sits = 0
  private under: Effect = 'hard'
  private wet = 0
  private angle = 0
  private bend = 0
  private warning = 0
  private squeal = 0
  /** The trucks and buses that will let air off when they stop. */
  private readonly rolling = new WeakSet<object>()
  private readonly said = new WeakMap<Creature, string>()

  constructor(sound: Sound, map: GameMap, random: () => number = Math.random) {
    this.sound = sound
    this.map = map
    this.random = random
  }

  update(
    seconds: number,
    man: Walker,
    fleet: Driven,
    creatures: Creature[],
    { season, night }: Pick<Moment, 'season' | 'night'>,
    wet: Wet = DRY,
  ) {
    this.wet = wet.rain
    if (fleet.driven && this.look < seconds) {
      const { x, y } = fleet.driven
      this.under = ground(this.map, x, y, season === 'winter')
    }
    if (fleet.driven || this.driven) this.ride(seconds, fleet)
    else this.walk(man, season === 'winter', wet)
    for (const c of creatures) this.creature(c, man, seconds)
    this.look -= seconds
    if (this.look < 0) {
      this.look = 0.25
      this.sound.stream(streamAt(this.map, man.x, man.y))
      this.sound.rain(wet.rain)
    }
    this.bird -= seconds
    if (this.bird < 0) {
      const pause = { fruehling: 3, sommer: 5, herbst: 9, winter: 22 }[
        ofYear(season)
      ]
      this.bird = pause * (0.5 + this.random())
      // In the rain birds are silent.
      if (night < 0.5 && wet.rain < 0.2)
        this.sound.effect(
          'bird',
          0.25 + this.random() * 0.6,
          this.random() * 1.6 - 0.8,
        )
    }
  }

  /** Trains that roll by or whistle. */
  rail(
    trains: Pick<Trains, 'near' | 'whistles' | 'puffs' | 'brakes'>,
    man: Walker,
    /** Is the player in it? Then it is not as loud as beside the track. */
    within = false,
  ) {
    const near = trains.near(man)
    // A train that stands only hums.
    this.sound.train(
      near
        ? Math.max(0, 1 - near.far / TRAIN) ** 2 *
            (0.12 + 0.88 * near.pace) *
            (within ? 0.4 : 1)
        : 0,
    )
    for (const { x, y } of trains.puffs) {
      const far = Math.hypot(x - man.x, y - man.y)
      if (far < TRAIN)
        this.sound.effect('puff', (1 - far / TRAIN) ** 2, (x - man.x) / TRAIN)
    }
    for (const { x, y, stands } of trains.brakes) {
      const far = Math.hypot(x - man.x, y - man.y)
      if (far < TRAIN)
        this.sound.effect(
          stands ? 'air' : 'brakes',
          (1 - far / TRAIN) ** 1.5 * (within ? 0.5 : 1),
          (x - man.x) / TRAIN,
        )
    }
    for (const { x, y, steam } of trains.whistles) {
      const far = Math.hypot(x - man.x, y - man.y)
      if (far < WHISTLE)
        this.sound.effect(
          steam ? 'steam' : 'whistle',
          (1 - far / WHISTLE) ** 1.5,
          (x - man.x) / WHISTLE,
        )
    }
  }

  /** The van and the bicycle of the post. */
  post(deliveries: readonly Delivery[], man: Walker) {
    for (const { heard, x, y } of deliveries) {
      const far = Math.hypot(x - man.x, y - man.y)
      if (heard && far < VOICE)
        this.sound.effect(heard, (1 - far / VOICE) ** 1.5, (x - man.x) / VOICE)
    }
  }

  /** What craftspeople do is heard with each stroke. */
  work(workers: readonly Worker[], man: Walker) {
    for (const { strikes, gone, tool, x, y } of workers) {
      const effect = STROKES[tool],
        far = Math.hypot(x - man.x, y - man.y)
      if (strikes && !gone && effect && far < VOICE)
        this.sound.effect(
          effect,
          0.5 * (1 - far / VOICE) ** 1.5,
          (x - man.x) / VOICE,
        )
    }
  }

  /** The vehicles that others drive, and those of them that honk just now. */
  traffic(
    runners: Iterable<Runner>,
    honks: Iterable<{ x: number; y: number; kind: KindName }>,
    man: { x: number; y: number },
  ) {
    const near = []
    for (const { who, kind, x, y, speed } of runners) {
      const range = flying(kind) ? ROTOR : ENGINE,
        far = Math.hypot(x - man.x, y - man.y)
      if (far >= range || !audible(kind)) continue
      const volume = OTHERS * (1 - far / range) ** 1.5,
        pan = (x - man.x) / range
      near.push({
        who,
        kind,
        pace: Math.abs(speed) / KINDS[kind].size.speed,
        volume,
        pan,
      })
      this.brake(who, kind, speed, volume, pan)
    }
    near.sort((a, b) => b.volume - a.volume)
    this.sound.passing(near.slice(0, VOICES))
    for (const { x, y, kind } of honks) {
      const far = Math.hypot(x - man.x, y - man.y),
        horn = HORNS[kind]
      if (horn && far < ENGINE)
        this.sound.effect(
          horn,
          0.7 * (1 - far / ENGINE) ** 1.5,
          (x - man.x) / ENGINE,
        )
    }
  }

  /** Buses and trucks let air off once they have come to a stop. */
  private brake(
    who: object,
    kind: KindName,
    speed: number,
    volume: number,
    pan = 0,
  ) {
    if (!airy(kind)) return
    const pace = Math.abs(speed)
    if (pace > ROLLS) this.rolling.add(who)
    else if (pace < STANDS && this.rolling.delete(who))
      this.sound.effect('air', volume, pan)
  }

  /** The horn or the bell of what the player drives. */
  horn(driven: Vehicle | null) {
    const horn = driven && HORNS[driven.kind]
    if (horn) this.sound.effect(horn)
  }

  /** The player goes inside: nothing of the outside is heard. */
  leave() {
    this.sound.motor(null)
    this.sound.passing([])
    this.sound.stream(0)
    this.sound.rain(0)
    this.sound.train(0)
    this.sound.hush()
    this.driven = null
    this.look = 0
  }

  private walk(man: Walker, snow: boolean, wet: Wet) {
    const foot = footOf(man),
      landed = this.up && !jumping(man)
    if (landed || (foot !== this.foot && foot))
      this.sound.effect(
        wet.puddle(man.x, man.y)
          ? 'puddle'
          : ground(this.map, man.x, man.y, snow),
        landed ? 0.9 : 0.45,
      )
    this.foot = foot
    this.up = jumping(man)
  }

  private ride(seconds: number, { driven, jumping, along }: Driven) {
    const { sound } = this
    if (driven !== this.driven) {
      const { size, kind } = (driven ?? this.driven)!
      sound.effect(
        size.light || isBoat(kind) || hasTeam(kind) ? 'mount' : 'carDoor',
        0.8,
      )
      if (!driven) {
        sound.motor(null)
        if (starts(this.driven!.kind) && !along) sound.effect('stop', 0.8)
      } else {
        const own = starts(driven.kind) && !along
        if (own) sound.effect(large(driven.kind) ? 'bigStart' : 'start', 0.8)
        this.sits = own ? 0 : STARTER
        this.angle = driven.angle
        this.speed = driven.speed
      }
    } else if (driven) {
      // Brakes are slower than this: something was in the way.
      const lost = Math.abs(this.speed) - driven.speed * Math.sign(this.speed)
      if (lost > 45 + 450 * seconds)
        if (isBoat(driven.kind)) sound.effect('puddle', 1)
        else sound.effect('crash', Math.min(1, lost / 260))
      if (jumping !== this.jumping) sound.effect(jumping ? 'pop' : 'land', 0.7)
    }
    const gained =
      driven && driven === this.driven
        ? (Math.abs(driven.speed) - Math.abs(this.speed)) / (seconds || 1)
        : 0
    this.driven = driven
    this.jumping = jumping
    this.speed = driven?.speed ?? 0
    if (!driven) return
    const pace = Math.abs(driven.speed)
    this.sits += seconds
    if (!driven.high && !jumping && !isBoat(driven.kind))
      this.tyres(seconds, driven, gained)
    // In the air the wheels do not roll.
    // A rotor works hardest while it lifts and flies.
    const work = driven.high
      ? 0.4 + (0.6 * pace) / driven.size.speed
      : pace / driven.size.speed
    if (this.sits > STARTER)
      sound.motor(driven.kind, jumping ? 0 : work, {
        // Without gas it only rolls; at an even speed the engine works a little.
        load: gained > 5 ? 1 : gained < -5 ? 0 : 0.5,
        ...this.wheels(driven.kind),
      })
    if (hasTeam(driven.kind)) {
      this.way += pace * seconds
      if (this.way < HOOF) return
      this.way %= HOOF
      sound.effect(this.under === 'hard' ? 'hoof' : this.under, 0.55)
      return
    }
    if (driven.kind !== 'bicycle' && driven.kind !== 'postBike') return
    this.way += pace * seconds
    if (this.way < TICK) return
    this.way %= TICK
    sound.effect('tick', 0.6)
  }

  /** What the ground does to the sound of the wheels. */
  private wheels(kind: KindName): Going | undefined {
    if (!starts(kind) || isBoat(kind)) return undefined
    return this.under === 'hard' && this.wet > 0.25 ? SPRAY : UNDER[this.under]
  }

  /** Squeals in fast bends and when braking hard, and warns when going backwards. */
  private tyres(seconds: number, driven: Vehicle, gained: number) {
    const { kind, angle, speed, size } = driven,
      turned = Math.abs(wrap(angle - this.angle)) / (seconds || 1)
    this.angle = angle
    this.brake(driven, kind, speed, 0.8)
    this.warning -= seconds
    this.squeal -= seconds
    if (speed < -STANDS && beeps(kind) && this.warning <= 0) {
      this.warning = WARNING
      this.sound.effect('reverse', 0.8)
    }
    if (!starts(kind)) return
    const fast = Math.abs(speed) > FAST * size.speed
    // A short turn of the wheel is not enough.
    this.bend = fast && turned > BEND ? this.bend + seconds : 0
    if (this.under !== 'hard' || this.squeal > 0) return
    if (this.bend < 0.12 && !(fast && gained < -HARD && gained > -HIT)) return
    this.squeal = SQUEAL
    // On a wet street they slide more quietly.
    this.sound.effect('squeal', this.wet > 0.25 ? 0.3 : 0.7)
  }

  private creature(c: Creature, man: Walker, seconds: number) {
    const before = this.said.get(c) ?? '',
      far = c.distance(man)
    this.said.set(c, c.words)
    if (c.gone || far > VOICE) return
    const spoke = c.words !== '' && c.words !== before,
      // Most only speak when they are petted; otherwise they call now and then.
      calls = (every: number) => this.random() < seconds / every
    let voice: Effect | null = null
    if (c instanceof Dog && spoke) voice = 'bark'
    else if (c instanceof Frog && spoke) voice = 'croak'
    else if (c instanceof Cow && (spoke || calls(45))) voice = 'moo'
    else if (c instanceof Cat && (spoke || calls(25))) voice = 'meow'
    else if (c instanceof Horse && (spoke || calls(50))) voice = 'neigh'
    else if (c instanceof Mouse && spoke) voice = 'squeak'
    else if (c instanceof Hen) {
      if (c.rooster ? spoke : calls(30)) voice = c.rooster ? 'crow' : 'cluck'
    } else if (c instanceof Bird) {
      const [call, every] = CALLS[c.name] ?? []
      if (c.name === 'owl' && spoke) voice = 'hoot'
      else if (call && calls(every!)) voice = call
    }
    if (voice)
      this.sound.effect(voice, (1 - far / VOICE) ** 1.5, (c.x - man.x) / VOICE)
  }
}

/** Changes whenever a foot comes down; 0 while someone stands. */
export const footOf = (man: Walker) =>
  man.step ? 1 + Math.floor((man.step + 1) / 2) : 0
