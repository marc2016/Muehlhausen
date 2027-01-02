import { falling } from '../map/cast'
import { FLASHING, isSweeper } from './sweeper'
import type { GameObjects, Scene } from 'phaser'

import type { Working } from '../farm/fields'
import { bakeAhead } from './ahead'
import { Album } from './album'
import { type Canvas, hash, type Look, mk, shadow } from '../map/art'
import type { Car } from '../map/creatures'
import type { Lamp } from '../map/darkness'
import type { Gates } from '../map/gates'
import { type GameMap, M, type World } from '../map/map'
import type { Part as Moved } from '../map/trains'
import { fits, type Obstacles, type Walker } from '../map/player'
import type { Ride } from '../online/connection'
import type { Guest } from '../online/others'
import { reduce } from '../map/reduce'
import type { TextureStore } from '../map/textures'
import { forDrivers, type Tunnel, tunnelled, tunnelsOf } from '../map/tunnel'
import { DOWN } from '../map/tunnelview'
import { PX } from '../map/zoom'
import {
  covers,
  distance,
  drive,
  folded,
  follow,
  type Drive,
  type Ground,
  hasRoom,
  type Motion,
  place,
  rim,
  type Towed,
  type Feel,
  type Wheel,
} from './drive'
import {
  aboard,
  bedOut,
  carry,
  dropping,
  haul,
  type Load,
  loading,
  reaches,
  roped,
  seen,
  spot,
  spread,
} from './haul'
import { canLand, climb, fly, pad, ROTOR, rotor } from './helicopter'
import { pusher, type Pusher, WOODEN } from './barrow'
import { leap } from './iceskates'
import { slide, type Slopes } from './sled'
import { sleighPicture, sleighPose, sleighShadow } from './sleigh'
import { HORSES } from '../map/creatures'
import type { Fork } from './forklift'
import { type Kind, type KindName, KINDS } from './kinds'
import { deckWith } from './shapes'
import { wareTones } from './wares'
import { type Clothes, clothes } from './rider'
import { secondTones, withCompanion } from './companion'
import {
  headingOf,
  HEADINGS,
  type Model,
  paintBlades,
  paintFromAbove,
  painting,
  type Picture,
  prepare,
  shownAngle,
} from './model'
import {
  AWAY,
  lineBuses,
  parked,
  regulars,
  spare,
  type Vehicle,
} from './parked'
import { made, nameOf, type Pocket, unpacked } from './pocket'
import { slidingSpot } from './boattrailer'
import { CARRIAGE_TONES, GAITS, STRIDE, type Team, teamHorse } from './carriage'
import { COATS } from './horsetrailer'
import { riderTones, type Stowed, stowedSpot } from './opentrailer'
import { lead, meant, NEAR, seenAt } from './squash'
import { type Berthed, harbour, type Shore } from './harbour'
import { type Body, shove } from './shove'
import {
  COUPLED,
  HEAP,
  NECK,
  RAISED_SPEED,
  SOIL_STEPS,
  TIP_STEPS,
} from './lorry'
import { laden, loadTones, STEPS, towTruck, WINCH } from './towtruck'

/** From this far away the player can get in, in units. */
const REACH = 20
/** Slower than this the player can get out. */
const SLOW = 25
/** The pictures of a pedal or a step change after so many units. */
const STEP = 7
/** How long a jump takes, in seconds. */
const JUMP = 0.5
/** The blue lights take turns after so many seconds. */
const FLASH = 0.28

/** The eye of a trailer has to be this close to the hitch. */
const COUPLING = 28
/** From this far away the player walks into a motorhome. */
const DOORSTEP = 11

/** Is a vehicle on this place of the ground? */
const lies = (v: Vehicle, x: number, y: number) => covers(v, v.size, x, y)
/**
 * Is it also seen there? Only then it is in the way of the player, who would run into
 * something invisible otherwise.
 */
const stands = (v: Vehicle, x: number, y: number) =>
  lies(v, x, y) && lies(v, x, meant(v, v.size.length, y))

const workOf = (v: Vehicle) => (KINDS[v.kind] as Kind).work
/** Lets a machine down for work or lifts it; some unfold and need more room. */
function lower(v: Vehicle, down: boolean) {
  const { size, wide }: Kind = KINDS[v.kind]
  v.down = down
  v.size = down && wide ? wide : size
}
const tipsOf = (v: Vehicle) => (KINDS[v.kind] as Kind).tips
/** So many seconds a body takes up or down, its soil out of it and new soil into it. */
const TIPPING = 3,
  POURING = 2,
  FILLING = 4
/** From so far up the soil slides, and so close to a heap a tipper is filled. */
const STEEP = 0.6
const AT_HEAP = 34
/** A heap of soil that was tipped out is gone after so many seconds; so many lie there. */
const HEAP_STAYS = 300
const HEAPS = 12
/** Whoever has horses behind them drives more calmly, as does a lorry with a trailer. */
const gentle = ({ size, tows, raised }: Vehicle): Drive =>
  raised
    ? { ...size, speed: RAISED_SPEED, offroad: RAISED_SPEED }
    : tows?.size.plate
      ? { ...size, ...COUPLED }
      : tows?.horses?.length
        ? {
            ...size,
            speed: size.speed * 0.8,
            offroad: size.offroad * 0.8,
            power: size.power * 0.7,
          }
        : size
const craftOf = (v: Vehicle) => (KINDS[v.kind] as Kind).flies
const flies = (v: Vehicle) => !!craftOf(v)
const isDrawn = (v: Vehicle) => !!(KINDS[v.kind] as Kind).drawn
/** How whoever wears it is drawn; see `Kind`. */
const figureOf = (v: Vehicle) => (KINDS[v.kind] as Kind).figure
const hasBlue = (v: Vehicle) => !!(KINDS[v.kind] as Kind).blue

/** What is pushed on foot; see `Kind`. */
const pushedOf = (v: Vehicle) => (KINDS[v.kind] as Kind).pushed
/** Is it moved by somebody on foot, as a wheelbarrow or a pallet jack? */
export const isWalked = (v: Vehicle) => {
  const { pushed, walked } = KINDS[v.kind] as Kind
  return !!pushed || walked !== undefined
}
/**
 * Does it go through a tunnel, and never over the square above it? Whoever walks, rides a
 * bicycle or lands there is always on top.
 */
export const heavy = (v: Car) => {
  if ('light' in v.size && v.size.light) return false
  if (!('kind' in v)) return true
  const one = v as Vehicle
  return !flies(one) && !isWalked(one) && !boatOf(one)
}
const forkOf = (v: Vehicle) => (KINDS[v.kind] as Kind).fork

/** The horses in front of it; see `Kind`. */
const teamOf = (v: Vehicle) => (KINDS[v.kind] as Kind).team

const boatOf = (v: Vehicle) => (KINDS[v.kind] as Kind).boat
/** From this far away one can get into a boat, and out of it onto land. */
const ASHORE = 34

/** Where something is on its way onto a trailer or off it. */
export const onTheWay = (v: Vehicle, stowed: Stowed) => {
  const boat = boatOf(v)
  return boat ? slidingSpot(stowed, boat.draft) : stowedSpot(stowed, v.size)
}

/** What can be done with a machine: some hang, some unfold, some only run. */
export type Lever =
  'tip' | 'settle' | 'lower' | 'raise' | 'unfold' | 'fold' | 'on' | 'off'

/** What the flight button does now; without room below, nothing. */
export type FlightStep = 'start' | 'land' | 'full'

/** A trailer that is hitched or left moves to its place in so many seconds. */
const GLIDE = 0.4

/** The turning rotor goes on by so many headings after so many seconds. */
const SPIN = 3
const BLINK = 0.04
/** What flies is above everything on the ground, but below the night. */
const SKY = 1e6

/** One picture on the map, its ground at (x, y). */
interface Part {
  picture: Picture
  x: number
  y: number
  depth: number
}
/** Its picture may still have to be drawn. */
type Piece = Omit<Part, 'picture'> & { picture?: Picture }

/** A picture that is to be drawn: its name among the kept ones, and how. */
interface Plan {
  key: string
  heading: number
  model: Model
  begin: () => (until: number) => Picture | undefined
}

/** How a carriage and its horses are drawn: the direction and the step of each. */
interface Harness {
  heading: number
  strides: number[]
}

/** A vehicle that another player moves. */
interface Lent {
  clothes: Clothes
  /** How far it has come. */
  way: number
  /** How fast it goes, in units per second. */
  pace: number
  /** The id of the driver; a trailer has none. */
  driver?: number
}

/** The player beside another one who drives, or beside a villager. */
interface Seat {
  driver: number | null
  vehicle: Vehicle
  /** Seconds until they get out even if another player does not stop. */
  wait?: number
}

/** Whoever wants to get out does not wait longer for the driver to stop. */
const PATIENCE = 3

/** Milliseconds of each frame for new pictures of vehicles ... */
const BUDGET = 6
/**
 * ... or this part of the time since the frame before, if that is more: a slow
 * device shows fewer frames and would get fewer pictures in a second ...
 */
const SHARE = 0.3
const LONGEST = 14
/** ... of which the driven vehicle takes at most this part, as it always turns ... */
const OWN = 0.7
/** ... and so many for the directions into which it may turn next ... */
const FORESEEN = 3
/** ... of which so many for those that nobody sees yet ... */
const UNSEEN = 2
/**
 * ... and while the map is still dark, so that nobody sees it stop. With less, everything
 * else in the game would be done again and again before the village can be seen.
 */
const LOADING = 400
/** So far outside the view, in units, vehicles get ready to be drawn. */
const AHEAD = 800

/** A car pushes another car this fast; what is heavier goes slower. */
const PUSH = 60
const SLOWEST = 15
const FASTEST = 85
/** Vehicles are sorted into squares of this size, in units. */
const CELL = 128
/** So much room is left around parked vehicles. */
const ROOM = 8
/** More squares than there are in a row, also for what is off the map. */
const ROW = 1 << 20
/** No vehicle gets this far within one picture. */
const DRIFT = 24
/** The others hear for so many seconds where a pushed vehicle is. */
const TOLD = 2
/** The server takes no more pushed vehicles at once. */
const MOST = 8

/** All vehicles on the map, and the one that the player drives. */
/** So many pictures of vehicles are drawn at the same time; more are begun again. */
const JOBS = 12
/** The shadow of what flies stays nearer to it than that of a house as high. */
const ALOFT = 0.6

export class Fleet implements Ground {
  readonly vehicles: Vehicle[]
  driven: Vehicle | null = null
  /** The seat beside another player, if the player rides along with them. */
  private seat: Seat | null = null
  /** The id of this player, by which others say that they ride along. */
  self: number | null = null
  /** What those wear who ride along, in whatever vehicle. */
  private readonly companions = new Map<Vehicle, Clothes>()
  /** Those that other players drive or pull. */
  private lent = new Map<Vehicle, Lent>()
  /** What else is in the way of everyone: the vehicles of the post. */
  others?: { covers(x: number, y: number): boolean }
  /** What the player and the others have taken out of their bags and ride on. */
  private own: Vehicle | null = null
  private readonly bags = new Map<number, Vehicle>()
  /** The sleigh of Father Christmas while the player may fly it. */
  sleigh: Vehicle | null = null
  /** What went back into a bag and has to leave the scene. */
  private readonly packed: Vehicle[] = []
  private readonly wardrobe = new WeakMap<Look, Clothes>()
  /** What the player wears. */
  private worn?: Clothes
  /** The cars on tow trucks, and which truck has them. */
  private readonly cargo = new Map<Vehicle, Vehicle>()
  /** What stands on open trailers, or is on its way up or down. */
  readonly stowed = new Map<Vehicle, Stowed>()
  /** Tow trucks and trailers in all their shapes. */
  /** The same of forklifts. */
  private readonly lifts = new Map<string, Model>()
  private readonly shapes = new Map<string, Model>()
  /** The last pictures of the vehicles in the view, of shadows on their own, and of
   * what lies under a semi-trailer. */
  private readonly last = [
    new WeakMap<Vehicle, Picture>(),
    new WeakMap<Vehicle, Picture>(),
    new WeakMap<Vehicle, Picture>(),
  ]
  /** The directions that these pictures show. */
  private readonly faced = new WeakMap<Vehicle, number>()
  /** The last pictures of carriages with their horses, all in one direction. */
  private readonly teams = new WeakMap<
    Vehicle,
    { heading: number; pictures: Picture[] }
  >()
  /**
   * The pictures that were begun for a vehicle and are not done; in the same order
   * as `last`. They are finished before another one is begun.
   */
  private readonly begun = [
    new WeakMap<Vehicle, Plan>(),
    new WeakMap<Vehicle, Plan>(),
    new WeakMap<Vehicle, Plan>(),
  ]
  /** The same of carriages: the direction and the steps that are being drawn. */
  private readonly hitching = new WeakMap<Vehicle, Harness>()
  /** New pictures are only begun before this time. */
  private until = Infinity
  /** What each is hitched to or lies on, in this frame. */
  private readonly hosts = new Map<Vehicle, Vehicle>()
  /** So far down the screen they are drawn from where they are; see `shift`. */
  private readonly shifts = new WeakMap<
    Vehicle,
    { host?: Vehicle; off: number; since: number; now: number }
  >()
  /** When the frame before was drawn. */
  private drawnAt = 0
  /** Does every vehicle in the view look as it should? */
  complete = false
  /** The ropes of the winches. */
  private ropes?: GameObjects.Graphics
  /** The cars that villagers drive, and what the drivers wear. */
  readonly hired = new Map<Vehicle, Clothes>()
  /** Cars of a job: nobody else gets into them, and no villager takes them. */
  readonly kept = new Set<Vehicle>()
  /** Cars that are not on the map until a villager needs one. */
  private readonly spare: Vehicle[]
  /** The buses of the line; see `Buses`. */
  readonly buses: Vehicle[]
  /** What drives by timetable while nobody has taken it, by its name there. */
  readonly regulars: Map<string, Vehicle>
  /** Where the others stand at first, and those that wait to be put back there. */
  private readonly starts = new Map<Vehicle, Motion>()
  private readonly lost = new Set<Vehicle>()
  /** Where boats go: on open water, as long as it is not frozen. */
  readonly water: Ground = {
    blocked: (x, y) =>
      this.frozen ||
      !this.map.openWater(x, y, true) ||
      this.occupied(this.vehicles, x, y),
    road: () => true,
  }
  /** Is the player in the tunnel, and sees what drives there? */
  get down() {
    return !!this.ridden && this.sunk(this.ridden)
  }
  /** Is the lake frozen? See `freeze`. */
  private frozen = false
  /** How hard the wind blows, from 0 to 1. */
  wind = 0
  /** Where the boats are in winter. */
  private readonly berths: Map<Vehicle, Berthed>
  /** Is there no snow at a place on a street? Without it all streets are clear. */
  cleared?: (x: number, y: number) => boolean
  /** The gates of the level crossings, which stop vehicles while they are closed. */
  gates?: Pick<Gates, 'stops'>
  readonly bars: NonNullable<Ground['bars']> = (from, to) =>
    !!this.gates?.stops(from, to)
  /** What sleds slide on. */
  private readonly slopes: Slopes = {
    blocked: (x, y) => this.blocked(x, y),
    road: (x, y) => this.road(x, y),
    bars: this.bars,
    height: (x, y) => this.map.height(x, y),
    ice: (x, y) => this.map.ice(x, y),
    bare: (x, y) =>
      this.cleared
        ? this.cleared(x, y)
        : this.map.edge(1, x, y) < 4 || this.map.edge(2, x, y) < 4,
  }
  /** How much snow lies on a vehicle, from 0 to 4; without it there is none. */
  snowOn?: (v: Vehicle) => number
  /** Do blades push snow at the moment? */
  snowy = false
  /** What the player has just pushed, and how long the others still hear of it. */
  private readonly pushed = new Map<Vehicle, number>()
  /** What other players push at the moment. */
  private slid = new Set<Vehicle>()
  private leaving = false
  /** How far the driven vehicle has come, and how long it is still in the air. */
  private way = 0
  private air = 0
  /** Time for the blue lights, in seconds. */
  private time = 0
  private readonly pictures = new Album()
  /** Figures behind wheelbarrows, by what they wear, their direction and step. */
  private readonly pushers = new WeakMap<Look, Map<number, Pusher>>()
  /** The pictures that are being drawn, the one asked for last at the end. */
  private readonly jobs = new Map<
    string,
    (until: number) => Picture | undefined
  >()
  private readonly shown = new Map<
    object,
    { image: GameObjects.Image; canvas: Canvas }[]
  >()
  /** Where helicopters stand. */
  private readonly pads: { x: number; y: number }[]
  /** Where soil can be loaded, and what tippers have left in this game. */
  private readonly earth: { x: number; y: number }[]
  private heaps: { x: number; y: number; left: number }[] = []
  /** The tractor units and the tippers. */
  private readonly units: Vehicle[]
  private readonly tippers: Vehicle[]
  /** The direction was let go since the helicopter stands on the ground. */
  private still = false
  private readonly scene: Scene
  private readonly store: TextureStore
  private readonly map: GameMap
  /** The map as it is for what is heavy, and the tunnels in it. */
  private readonly streets: GameMap
  private readonly tunnels: readonly Tunnel[]

  /** The vehicles by squares, and where each was when it was put there, see `sorted`. */
  private readonly squares = {
    cells: new Map<number, Vehicle[]>(),
    places: new Map<Vehicle, readonly [x: number, y: number, far: number]>(),
  }

  /** Without a `lot` the vehicles of the village are there, else only those of the lot. */
  constructor(
    scene: Scene,
    store: TextureStore,
    map: GameMap,
    world: World,
    lot?: Vehicle[],
  ) {
    this.scene = scene
    this.store = store
    this.map = map
    this.streets = forDrivers(map, world)
    this.tunnels = tunnelsOf(world)
    this.vehicles = []
    // The same ones have room in every season.
    this.vehicles =
      lot ??
      parked(
        {
          blocked: (x, y) =>
            this.blocked(x, y) ||
            map.tabled(x, y) ||
            tunnelled(this.tunnels, x, y),
          road: (x, y) => this.road(x, y),
        },
        world,
      )
    this.spare = lot ? [] : spare()
    for (const v of this.vehicles) this.starts.set(v, { ...v })
    this.berths = lot ? new Map() : harbour(this, world as Shore)
    this.vehicles.push(...this.berths.keys())
    this.buses = lot ? [] : lineBuses()
    this.regulars = lot ? new Map() : regulars()
    this.vehicles.push(...this.spare, ...this.buses, ...this.regulars.values())
    this.earth = [...(world.things ?? []), ...(world.works ?? [])].flatMap(
      ([kind, x, y]) =>
        /^(earth|sand)_heap$/.test(kind) ? [{ x: x * M, y: y * M }] : [],
    )
    this.units = this.vehicles.filter((v) => (KINDS[v.kind] as Kind).split)
    this.tippers = this.vehicles.filter(tipsOf)
    this.pads = this.vehicles.flatMap(({ home }) => (home ? [{ ...home }] : []))
  }

  /** Everything on wheels, also what comes out of a bag. */
  /**
   * Has the shapes of all kinds of vehicles worked out beside the game, those close
   * to (x, y) first, so that they are there when the vehicles come into view.
   */
  warm(x: number, y: number) {
    const far = new Map<KindName, number>()
    for (const v of this.vehicles)
      far.set(
        v.kind,
        Math.min(far.get(v.kind) ?? Infinity, Math.hypot(v.x - x, v.y - y)),
      )
    const close = [...far.keys()].sort((a, b) => far.get(a)! - far.get(b)!),
      others = (Object.keys(KINDS) as KindName[]).filter((k) => !far.has(k))
    this.cool()
    this.cool = bakeAhead([...close, ...others])
  }

  /** Stops what `warm` began. */
  cool = () => {}

  get all(): Vehicle[] {
    return [
      ...this.vehicles,
      ...(this.own ? [this.own] : []),
      ...(this.sleigh ? [this.sleigh] : []),
      ...this.bags.values(),
    ]
  }

  /** Obstacles for everyone else: the map and all vehicles but those that
   * a player moves. */
  blocked(x: number, y: number) {
    return this.slips(x, y) || this.shut(this.vehicles, x, y)
  }

  /** Obstacles for the player on foot, who can also swim. */
  readonly afoot: Obstacles = {
    blocked: (x, y) => this.shut(this.vehicles, x, y, true, stands),
  }

  /** The same for one step, without a look at every vehicle of the map. */
  stepping(): Obstacles {
    const at = this.sort()
    return { blocked: (x, y) => this.shut(at(x, y), x, y, true, stands) }
  }

  /** The same for the player at the wheel. */
  private get wheeled(): Ground {
    const near = this.sort()
    return {
      blocked: (x, y) =>
        this.slips(x, y) || this.shut(near(x, y), x, y, false, stands),
      road: (x, y) => this.road(x, y),
      shove: (at, next, size) => this.shove(at, next, size),
      bars: this.bars,
    }
  }

  /** The vehicles sorted by place, as long as none moves further than `DRIFT`. */
  sorted(): Obstacles {
    const at = this.sort()
    return { blocked: (x, y) => this.shut(at(x, y), x, y) }
  }

  /** Tells which vehicles may be at a place now. */
  private sort(): (x: number, y: number) => Vehicle[] {
    const { cells, places } = this.squares,
      cell = (a: number) => Math.floor(a / CELL),
      none: Vehicle[] = [],
      each = (x: number, y: number, far: number, what: (k: number) => void) => {
        for (let j = cell(y - far); j <= cell(y + far); j++)
          for (let i = cell(x - far); i <= cell(x + far); i++) what(j * ROW + i)
      },
      leave = (v: Vehicle, [x, y, far]: readonly [number, number, number]) =>
        each(x, y, far, (key) => {
          const there = cells.get(key)!
          there.splice(there.indexOf(v), 1)
        })
    // Nearly all stand where they stood before; only the others change their squares.
    for (const v of this.vehicles) {
      const far = (v.size.length + v.size.width) / 2 + DRIFT,
        last = places.get(v)
      if (last && last[0] === v.x && last[1] === v.y && last[2] === far)
        continue
      if (last) leave(v, last)
      places.set(v, [v.x, v.y, far])
      each(v.x, v.y, far, (key) => {
        const there = cells.get(key)
        if (there) there.push(v)
        else cells.set(key, [v])
      })
    }
    if (places.size > this.vehicles.length) {
      // One of them is gone.
      cells.clear()
      places.clear()
      return this.sort()
    }
    return (x, y) => cells.get(cell(y) * ROW + cell(x)) ?? none
  }

  /** The same for what is heavy, which is down in the tunnel where others are above it. */
  readonly below: Ground = {
    blocked: (x, y) =>
      tunnelled(this.tunnels, x, y)
        ? this.streets.blocked(x, y) ||
          this.occupied(this.vehicles, x, y, stands, true)
        : // In front of the tunnel there is a wall only for those who walk.
          this.slips(x, y) ||
          this.streets.blocked(x, y) ||
          this.crowded(this.vehicles, x, y, stands),
    road: (x, y) => this.road(x, y) || this.streets.edge(1, x, y) < 4,
    shove: (at, next, size) => this.shove(at, next, size),
    bars: this.bars,
  }

  /** Is it in a tunnel? */
  sunk(v: Vehicle) {
    return heavy(v) && tunnelled(this.tunnels, v.x, v.y)
  }

  /** Vehicles stay off the ice, and ice skates stay on it. A sled goes anywhere. */
  private slips(x: number, y: number) {
    const { driven } = this
    if (driven?.kind === 'sled') return false
    return !!driven && this.map.ice(x, y) !== (driven.kind === 'iceskates')
  }

  private shut(
    vehicles: Vehicle[],
    x: number,
    y: number,
    swims = false,
    on = lies,
  ) {
    return this.map.blocked(x, y, swims) || this.crowded(vehicles, x, y, on)
  }

  /** Is anything here but what belongs to the map? */
  private crowded(vehicles: Vehicle[], x: number, y: number, on = lies) {
    return (
      !!this.others?.covers(x, y) ||
      this.occupied(vehicles, x, y, on) ||
      (!!this.sleigh && this.occupied([this.sleigh], x, y))
    )
  }

  /** Does one of the vehicles stand here that nobody moves? */
  private occupied(
    vehicles: Vehicle[],
    x: number,
    y: number,
    on = lies,
    /** Is it asked by somebody in the tunnel? */
    down = false,
  ) {
    return vehicles.some(
      (v) =>
        // First, because it rules out nearly all of them at once
        on(v, x, y) &&
        !v.high &&
        v !== this.driven &&
        v !== this.driven?.tows &&
        !this.lent.has(v) &&
        !this.carried(v) &&
        !this.beneath(v, x, y) &&
        (heavy(v) === down || !tunnelled(this.tunnels, x, y)),
    )
  }

  /** Is this place under the front of a semi-trailer that the player backs up to? */
  private beneath(v: Vehicle, x: number, y: number) {
    const { driven } = this
    if (!v.size.plate || !v.size.eye || !driven?.size.plate || driven.tows)
      return false
    return (
      !folded(driven, v) &&
      (x - v.x) * Math.cos(v.angle) + (y - v.y) * Math.sin(v.angle) >
        v.size.length / 2 - NECK
    )
  }

  /** The semi-trailer on a tractor unit, or the one under which it stands. */
  private semiOn(unit: Vehicle): Vehicle | undefined {
    if (unit.tows) return unit.tows
    const [x, y] = place(unit, unit.size.hitch!, 0)
    return this.vehicles.find((t) => {
      if (!t.size.plate || !t.size.eye) return false
      const [a, b] = place(t, t.size.eye, 0)
      return Math.hypot(a - x, b - y) < NECK && !folded(unit, t)
    })
  }

  /** Is it on another vehicle, or on its way there? */
  carried(v: Vehicle) {
    return this.cargo.has(v) || this.stowed.has(v)
  }

  /** Is any vehicle here, whoever drives it? */
  taken(x: number, y: number) {
    const here = (v: Vehicle) => lies(v, x, y) && !v.high && !this.carried(v)
    // Asked for many places, so without a list of its own.
    return (
      this.vehicles.some(here) ||
      (!!this.own && here(this.own)) ||
      [...this.bags.values()].some(here)
    )
  }

  /**
   * Tells where vehicles stand when nobody has moved any, so that the answer is the
   * same for everybody. Around each there is a little room.
   */
  parkedAtFirst(): (x: number, y: number) => boolean {
    const cells = new Map<string, [Motion, Drive][]>(),
      key = (x: number, y: number) =>
        `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`
    for (const [{ size }, v] of this.starts) {
      const room = {
          ...size,
          length: size.length + 2 * ROOM,
          width: size.width + 2 * ROOM,
        },
        far = room.length / 2,
        near = new Set(
          [-far, far].flatMap((dx) =>
            [-far, far].map((dy) => key(v.x + dx, v.y + dy)),
          ),
        )
      for (const cell of near)
        cells.set(cell, [...(cells.get(cell) ?? []), [v, room]])
    }
    return (x, y) =>
      !!cells.get(key(x, y))?.some(([v, room]) => covers(v, room, x, y))
  }

  road(x: number, y: number) {
    return (
      this.map.edge(1, x, y) < 4 ||
      this.map.edge(2, x, y) < 4 ||
      this.map.ice(x, y)
    )
  }

  /** What the player sits in, as the driver or beside another player. */
  get ridden(): Vehicle | null {
    return this.driven ?? this.seat?.vehicle ?? null
  }

  /** What the player with this id drives. */
  drivenBy(id: number): Vehicle | null {
    if (id === this.self) return this.driven ?? this.chauffeured
    for (const [v, { driver }] of this.lent) if (driver === id) return v
    return null
  }

  /** The id of the player with whom this one rides along; none for a villager. */
  get aboard(): number | undefined {
    return this.seat?.driver ?? undefined
  }

  /** What a villager drives the player around in. */
  get chauffeured(): Vehicle | null {
    return this.seat?.driver === null ? this.seat.vehicle : null
  }

  /** The player sits down beside the villager who drives it. */
  rideWith(vehicle: Vehicle) {
    this.seat = { driver: null, vehicle }
  }

  /** Does somebody ride along with the player? */
  get accompanied() {
    return !!this.driven && this.companions.has(this.driven)
  }

  /** Another player drives it, and the seat beside them can be had now. */
  joinable(v: Vehicle) {
    const lent = this.lent.get(v),
      { open, single }: Kind = KINDS[v.kind]
    return (
      lent?.driver !== undefined &&
      !open &&
      !single &&
      // Nobody sits down on a load.
      !(pushedOf(v) && v.piles?.length) &&
      !this.companions.has(v) &&
      lent.pace < SLOW &&
      !v.high
    )
  }

  /** Does somebody drive it or pull it at the moment? */
  moved(v: Vehicle) {
    return (
      v === this.driven ||
      v === this.driven?.tows ||
      this.lent.has(v) ||
      this.hired.has(v)
    )
  }

  /**
   * Puts a car with a villager on the map, or returns null if there is no room.
   * Once all have been left somewhere, one that `forgotten` allows is taken.
   */
  hire(
    driver: Clothes,
    at: { x: number; y: number; angle: number },
    forgotten: (at: Vehicle) => boolean,
  ): Vehicle | null {
    const idle = this.spare.filter(
        (v) =>
          !this.moved(v) && !this.carried(v) && !v.tows && !this.kept.has(v),
      ),
      away = idle.filter((v) => v.x <= AWAY),
      list = away.length ? away : idle.filter(forgotten),
      car = list[Math.floor(Math.random() * list.length)]
    if (!car) return null
    const place = { ...car, ...at, speed: 0 },
      wide = { ...car.size, length: car.size.length * 2.5 }
    if (
      !hasRoom(this, place, car.size) ||
      this.vehicles.some(
        (v) =>
          v !== car &&
          Math.abs(v.x - at.x) < 200 &&
          rim(v, v.size).some(([x, y]) => covers(place, wide, x, y)),
      )
    )
      return null
    Object.assign(car, at, { speed: 0 })
    this.hired.set(car, driver)
    return car
  }

  /** Those of some kinds that nobody has now, wherever they are. */
  idle(kinds: readonly KindName[]): Vehicle[] {
    return this.vehicles.filter(
      (v) =>
        kinds.includes(v.kind) &&
        !this.moved(v) &&
        !this.kept.has(v) &&
        !this.carried(v) &&
        !v.tows &&
        !v.load &&
        !v.high,
    )
  }

  /** Puts a car on the bed of a tow truck, ready to go. */
  loadUp(truck: Vehicle, car: Vehicle) {
    truck.load = {
      car,
      part: 1,
      up: true,
      turned: false,
      ground: dropping(false, car.size),
    }
    this.cargo.set(car, truck)
    carry(truck, truck.load)
  }

  /** Lets the car on a tow truck down, which takes a while. False without room. */
  letDown(truck: Vehicle): boolean {
    const { load } = truck
    if (!load) return false
    const ground = dropping(load.turned, load.car.size)
    if (!this.clear(truck, { ...load, ground })) return false
    Object.assign(load, { up: false, ground })
    return true
  }

  /** The villager and the car are gone; what has a place will be there again. */
  dismiss(car: Vehicle) {
    this.hired.delete(car)
    if (car.load) this.unload(car.load.car)
    if (flies(car)) Object.assign(car, { high: 0, aloft: false })
    Object.assign(car, { x: AWAY, y: AWAY, speed: 0 })
    if (this.starts.has(car)) this.lost.add(car)
  }

  /** Puts back what was driven away, where nobody sees it happen. */
  settle(hidden: (at: { x: number; y: number }) => boolean) {
    for (const v of this.lost) {
      const { x, y, angle } = this.starts.get(v)!
      // Another player may have it by now.
      if (v.x > AWAY) this.lost.delete(v)
      else if (
        hidden({ x, y }) &&
        hasRoom(this, { ...v, x, y, angle }, v.size)
      ) {
        Object.assign(v, { x, y, angle, speed: 0 })
        this.lost.delete(v)
      }
    }
  }

  /** What moves near a gate, and what stands in it. */
  around(gate: { x: number; y: number }) {
    return this.all
      .filter((v) => {
        const south = Math.abs(Math.sin(v.angle)) * (v.size.length / 2)
        return (
          Math.hypot(v.x - gate.x, v.y - gate.y) < 200 &&
          !v.high &&
          (this.moved(v) ||
            (v.y + south > gate.y - 5 && v.y - south < gate.y + 2))
        )
      })
      .map((v) => ({ x: v.x, y: v.y, half: v.size.length / 2 }))
  }

  /** Does it stand somewhere without anybody in it? */
  waits(v: Vehicle) {
    return v.x > AWAY && !this.moved(v)
  }

  /** Could a villager drive it away? Not with a trailer, a load or wings. */
  loose(v: Vehicle) {
    return (
      !this.moved(v) &&
      !this.kept.has(v) &&
      !this.carried(v) &&
      !v.size.eye &&
      !v.tows &&
      !v.load &&
      !flies(v) &&
      !boatOf(v) &&
      !forkOf(v) &&
      !pushedOf(v)
    )
  }

  /** Those that clear the snow and that somebody drives. */
  *clearing(): Iterable<Vehicle> {
    for (const v of this.regulars.values())
      if (
        (KINDS[v.kind] as Kind).snow &&
        (v === this.driven || this.lent.has(v) || this.hired.has(v))
      )
        yield v
  }

  /** Everything that somebody else drives, and how fast. */
  *running(): Iterable<{ vehicle: Vehicle; speed: number }> {
    const { ridden } = this
    for (const [vehicle, { driver, pace }] of this.lent)
      if (driver !== undefined && vehicle !== ridden)
        yield { vehicle, speed: pace }
    for (const vehicle of this.hired.keys())
      if (vehicle !== ridden) yield { vehicle, speed: vehicle.speed }
  }

  /** The sweepers that other players drive. */
  get sweepersOfOthers(): Vehicle[] {
    return [...this.lent.keys()].filter(({ kind }) => isSweeper(kind))
  }

  /** The yellow lights of those who clean the streets and are driven by somebody, in units. */
  ambers(seconds: number): [number, number][] {
    const { driven } = this,
      own = driven && FLASHING.has(driven.kind) ? [driven] : [],
      others = [...this.lent.keys()].filter(({ kind }) => FLASHING.has(kind)),
      side = Math.floor(seconds / 0.35) % 2 ? 5.5 : -5.5
    return [...own, ...others].map((v) => {
      const [along, high] = (KINDS[v.kind] as Kind).amber!,
        [x, y] = place(v, along, side)
      return [x, y - high]
    })
  }

  /** What the player drives, for the other players. */
  get ride(): Ride | undefined {
    // The villagers of other games are somewhere else, so there the player drives.
    const v = this.driven ?? this.chauffeured
    if (!v) return undefined
    return {
      vehicle:
        v === this.own || v === this.sleigh
          ? nameOf(v)
          : this.vehicles.indexOf(v),
      angle: v.angle,
      ...(v.blue && { blue: true }),
      ...(v.aloft && { air: true }),
      ...(this.tool?.down && { work: true }),
      ...(v.tows && {
        trailer: this.vehicles.indexOf(v.tows),
        trailerAngle: v.tows.angle,
      }),
      ...(v.load && {
        load: {
          vehicle: this.vehicles.indexOf(v.load.car),
          part: Math.round(v.load.part * 100) / 100,
          ...(v.load.turned && { turned: true }),
        },
      }),
      ...(this.pushed.size && {
        pushed: [...this.pushed.keys()].map((one) => ({
          vehicle: this.vehicles.indexOf(one),
          x: one.x,
          y: one.y,
          angle: one.angle,
        })),
      }),
    }
  }

  /**
   * Moves the vehicles of the other players; whatever they have left stays
   * where it is. Returns who sits in one: a player whose vehicle is not to be
   * had, because this one drives it too, is shown on foot.
   */
  lend(
    guests: Map<number, Guest>,
    look: (id: number) => Look,
    seconds = 1 / 60,
  ): Set<number> {
    const before = this.lent,
      seated = new Set<number>(),
      mine = [
        this.driven,
        this.driven?.tows,
        this.driven?.load?.car,
        this.chauffeured,
      ]
    this.lent = new Map()
    const free = (v?: Vehicle): v is Vehicle =>
      !!v && !mine.includes(v) && !this.lent.has(v)
    for (const [id, { x, y, ride }] of guests) {
      const v = ride && (this.fromBag(id, ride) ?? this.vehicles[ride.vehicle])
      if (!free(v) || v.size.eye) continue
      // Whoever drives a car has it, whatever truck it was on here.
      this.unload(v)
      // Before the truck drives on, so that the car stays where it was put.
      if (v.load && !ride!.load) this.putDown(v)
      const old = before.get(v),
        gone = Math.hypot(x - v.x, y - v.y),
        way = (old?.way ?? 0) + gone,
        wears = this.dressed(look(id)),
        // Smooth, since the others are heard of only now and then.
        now = old ? Math.min(v.size.speed, gone / (seconds || 1)) : 0,
        pace =
          (old?.pace ?? 0) + (now - (old?.pace ?? 0)) * Math.min(1, 6 * seconds)
      Object.assign(v, {
        x,
        y,
        angle: ride!.angle,
        speed: 0,
        blue: hasBlue(v) && !!ride!.blue,
      })
      if (flies(v)) v.aloft = !!ride!.air
      this.hired.delete(v)
      this.lent.set(v, { way, clothes: wears, pace, driver: id })
      if (workOf(v)) lower(v, !!ride!.work)
      else if (tipsOf(v)) v.down = !!ride!.work
      seated.add(id)
      this.lendLoad(v, ride!.load, free)
      const trailer =
        ride!.trailer === undefined ? undefined : this.vehicles[ride!.trailer]
      if (!v.size.hitch || !free(trailer) || !trailer.size.eye) {
        v.tows = undefined
        continue
      }
      if (v.tows !== trailer) {
        for (const other of this.vehicles)
          if (other.tows === trailer) other.tows = undefined
        v.tows = trailer
      }
      const angle = ride!.trailerAngle ?? v.angle,
        [a, b] = place(v, v.size.hitch, 0)
      Object.assign(trailer, {
        angle,
        x: a - Math.cos(angle) * trailer.size.eye,
        y: b - Math.sin(angle) * trailer.size.eye,
      })
      if (workOf(trailer)) lower(trailer, !!ride!.work)
      this.lent.set(trailer, { way, clothes: wears, pace })
    }
    this.slid = new Set()
    for (const { ride } of guests.values())
      for (const { vehicle, x, y, angle } of ride?.pushed ?? []) {
        const v = this.vehicles[vehicle]
        // What the player pushes is where the player sees it.
        if (!free(v) || this.carried(v) || flies(v) || this.pushed.has(v))
          continue
        this.slid.add(v)
        this.hired.delete(v)
        Object.assign(v, { x, y, angle, speed: 0 })
        if (v.load) carry(v, v.load)
      }
    for (const [id, v] of this.bags)
      if (!this.lent.has(v)) {
        this.bags.delete(id)
        this.packed.push(v)
      }
    // What someone has left is folded up again.
    for (const v of before.keys()) {
      if (this.lent.has(v)) continue
      this.rest(v)
      // A truck left in the middle of it finishes on its own.
      if (v.load) v.load.up = v.load.part > 0.5
    }
    this.seatCompanions(guests, look, seated)
    return seated
  }

  /** Puts those beside their drivers who ride along with somebody. */
  private seatCompanions(
    guests: Map<number, Guest>,
    look: (id: number) => Look,
    seated: Set<number>,
  ) {
    const { companions, self, seat } = this,
      cars = new Map<number, Vehicle>()
    companions.clear()
    for (const [v, { driver }] of this.lent)
      if (driver !== undefined) cars.set(driver, v)
    const own = this.driven ?? this.chauffeured
    if (self !== null && own) cars.set(self, own)
    const riders = [...guests].flatMap(([id, { aboard }]) =>
      aboard === undefined ? [] : [{ id, aboard, look: () => look(id) }],
    )
    // Whoever has been in the village longer keeps the seat if two take it at once.
    riders.sort((a, b) => a.id - b.id)
    for (const { id, aboard, look } of riders) {
      const v = cars.get(aboard)
      if (!v || companions.has(v)) continue
      // Then this player gets it, and the other game finds that out too.
      if (aboard === seat?.driver && self !== null && self < id) continue
      const { open, single }: Kind = KINDS[v.kind]
      if (open || single) continue
      companions.set(v, this.dressed(look()))
      seated.add(id)
    }
  }

  /**
   * Takes the player along who sits beside another one. Returns true once they
   * have got out, because they wanted to or because the driver is gone.
   */
  accompany(man: Walker, seconds: number): boolean {
    const { seat } = this
    if (!seat) return false
    const { vehicle: v } = seat,
      villager = seat.driver === null,
      lent = this.lent.get(v),
      stays = villager
        ? this.hired.has(v)
        : lent?.driver === seat.driver && !this.companions.has(v)
    if (seat.wait !== undefined) seat.wait -= seconds
    const out =
        seat.wait !== undefined &&
        !v.high &&
        (villager
          ? Math.abs(v.speed) < SLOW
          : !lent || lent.pace < SLOW || seat.wait <= 0),
      at =
        !stays || out
          ? (villager && this.pavement(v)) || this.beside(v, true)
          : null
    if (stays && !at) {
      if (this.worn) this.companions.set(v, this.worn)
      if (lent) v.speed = lent.pace
      ;({ x: man.x, y: man.y } = v)
      return false
    }
    this.seat = null
    if (!villager) v.speed = 0
    // Without room beside it the player is put where there is some.
    Object.assign(man, at ?? { x: v.x, y: v.y }, { step: 0 })
    return true
  }

  /** What another player rides that was in their bag, if that is so. */
  private fromBag(id: number, { vehicle, angle }: Ride): Vehicle | undefined {
    const old = this.bags.get(id)
    if (old && nameOf(old) === vehicle) return old
    const v = unpacked(vehicle, angle)
    if (v) {
      if (old) this.packed.push(old)
      this.bags.set(id, v)
    }
    return v
  }

  /** Puts what is in the bag under the player's feet; returns whether there is room. */
  unpack(kind: Pocket, { x, y, side }: Walker): boolean {
    const v: Vehicle = {
      ...made(kind),
      x,
      y,
      angle: [Math.PI / 2, Math.PI, 0, -Math.PI / 2][side],
    }
    if (this.ridden || !hasRoom(this, v, v.size)) return false
    this.own = v
    this.enter(v)
    return true
  }

  /** The sleigh comes down from the sky to this place and waits there. */
  bringSleigh(x: number, y: number) {
    const v = made('sleigh')
    Object.assign(v, {
      x,
      y,
      high: craftOf(v)!.high,
      aloft: false,
      home: { x, y, angle: 0 },
    })
    this.sleigh = v
  }

  /** Father Christmas has taken his sleigh back. */
  takeSleigh() {
    if (!this.sleigh) return
    if (this.driven === this.sleigh) this.abandon()
    this.packed.push(this.sleigh)
    this.sleigh = null
  }

  /** The sleighs that somebody flies or that come down, and how high they are. */
  *sleighs(): Iterable<Vehicle> {
    for (const v of this.all) if (v.kind === 'sleigh' && v.high) yield v
  }

  /** Does the player ride on what is from the bag? */
  get unpacked() {
    return !!this.own
  }

  /** What was ridden goes back into the bag. */
  private pack() {
    if (this.own) this.packed.push(this.own)
    this.own = null
  }

  /** Tells what the player wears, who is seen in what they drive. */
  wear(look: Look) {
    this.worn = this.dressed(look)
  }

  private dressed(look: Look) {
    let wears = this.wardrobe.get(look)
    if (!wears) this.wardrobe.set(look, (wears = clothes(look)))
    return wears
  }

  /** Takes over what another player has on their tow truck. */
  private lendLoad(
    v: Vehicle,
    told: Ride['load'],
    free: (v?: Vehicle) => v is Vehicle,
  ) {
    const car =
        told && (KINDS[v.kind] as Kind).bed && this.vehicles[told.vehicle],
      truck = car && this.cargo.get(car)
    if (
      !car ||
      !(KINDS[car.kind] as Kind).towable ||
      !free(car) ||
      // Two trucks cannot have the same car.
      (truck && truck !== v && this.lent.has(truck))
    ) {
      if (v.load) this.putDown(v)
      return
    }
    const turned = !!told.turned
    if (v.load?.car !== car) {
      if (v.load) this.unload(v.load.car)
      this.unload(car)
      const ground = seen(v, car)
      v.load = loading(
        car,
        told.part < 0.5 && reaches(ground, car.size)
          ? ground
          : dropping(turned, car.size),
      )
      this.cargo.set(car, v)
    }
    const { load } = v,
      { part } = load
    load.turned = turned
    if (told.part < part && load.up) {
      load.up = false
      load.ground = dropping(turned, car.size)
    } else if (told.part > part) load.up = true
    load.part = Math.max(0, Math.min(1, told.part))
    carry(v, load)
  }

  /** Ends unloading, of which the last step may not have been told. */
  private putDown(truck: Vehicle) {
    const load = truck.load!
    if (load.up) load.ground = dropping(load.turned, load.car.size)
    load.up = false
    haul(truck, load, Infinity)
    this.unload(load.car)
  }

  /** The car belongs to no truck any more and stays where it is. */
  private unload(car: Vehicle) {
    const truck = this.cargo.get(car)
    if (truck) truck.load = undefined
    this.cargo.delete(car)
    this.stowed.delete(car)
  }

  near({ x, y }: { x: number; y: number }): Vehicle | undefined {
    let best: Vehicle | undefined,
      least = REACH
    for (const v of this.sleigh
      ? [...this.vehicles, this.sleigh]
      : this.vehicles) {
      // Nearly all are too far away, and this is asked several times per frame.
      const dx = v.x - x,
        dy = v.y - y,
        far = 2 * REACH + (v.size.length + v.size.width) / 2
      if (dx * dx + dy * dy > far * far) continue
      // Nobody can ride in a trailer.
      if (v.size.eye || this.carried(v) || this.kept.has(v)) continue
      // Nobody gets through the ceiling of the tunnel.
      if (this.sunk(v)) continue
      const boat = boatOf(v)
      if (boat && this.frozen) continue
      // It is only passing overhead.
      if (v.high && this.hired.has(v)) continue
      const lent = this.lent.has(v)
      if (lent && !this.joinable(v)) continue
      // To ride along comes first, however close the next car stands.
      const d =
        distance(v, v.size, x, y) -
        (lent ? REACH : 0) -
        // Between a boat and the shore there is a bit of water.
        (boat ? ASHORE - REACH : 0)
      if (d < least && (!lent || d < 0)) {
        least = d
        best = v
      }
    }
    return best
  }

  /** What the player pushes right now; people and animals get out of its way. */
  get sliding(): Car[] {
    return [...this.pushed]
      .filter(([, left]) => left > TOLD - 0.2)
      .map(([{ x, y, angle, size }]) => ({ x, y, angle, size, speed: 40 }))
  }

  /** Has another player just pushed it? */
  slides(v: Vehicle) {
    return this.slid.has(v)
  }

  /** Is somebody still beside the vehicle that was made free for them? */
  reaches(v: Vehicle, { x, y }: { x: number; y: number }) {
    return !this.moved(v) && distance(v, v.size, x, y) < 2 * REACH
  }

  enter(vehicle: Vehicle) {
    const lent = this.lent.get(vehicle)
    if (lent) {
      if (this.joinable(vehicle)) this.seat = { driver: lent.driver!, vehicle }
      return
    }
    this.hired.delete(vehicle)
    this.driven = vehicle
    this.leaving = false
    if (workOf(vehicle)) lower(vehicle, true)
    this.air = 0
    this.still = false
  }

  get canJump() {
    const v = this.driven
    return !!v && !!(KINDS[v.kind] as Kind).jump
  }

  /** Is the driven vehicle in the air? */
  get jumping() {
    return this.air > 0
  }

  jump() {
    if (this.canJump && !this.air) this.air = JUMP
  }

  /** The machine that the player can work with: what they pull or drive. */
  private get tool(): Vehicle | undefined {
    const v = this.driven
    return (
      [v?.tows, v].find((one) => one && (workOf(one) || tipsOf(one))) ??
      undefined
    )
  }

  /** What the lever for the machine does now. */
  get lever(): Lever | null {
    const { tool } = this
    if (!tool) return null
    const { wide, up, tips }: Kind = KINDS[tool.kind]
    if (tips) return tool.down ? 'settle' : 'tip'
    if (wide) return tool.down ? 'fold' : 'unfold'
    if (!up) return tool.down ? 'off' : 'on'
    return tool.down ? 'raise' : 'lower'
  }

  /** Returns whether there was room for it. */
  pullLever(): boolean {
    const { tool } = this
    if (!tool) return false
    if (tipsOf(tool)) {
      tool.down = !tool.down
      return true
    }
    lower(tool, !tool.down)
    if (!tool.down || hasRoom(this, tool, tool.size)) return true
    lower(tool, false)
    return false
  }

  /** All machines that are at work now, those of other players too. */
  working(): Working[] {
    const { driven } = this
    return [driven, driven?.tows, ...this.lent.keys()].flatMap((v, i) => {
      const work = v?.down && workOf(v)
      return work ? [{ ...work, along: work.at, at: v, own: i < 2 }] : []
    })
  }

  /** A machine that nobody uses takes no more room than it needs. */
  private rest(v?: Vehicle) {
    if (v && workOf(v)) lower(v, false)
    else if (v && tipsOf(v)) v.down = false
    if (!v || !flies(v)) return
    // Nobody is left in it: from the air it goes back to its place.
    if (v.aloft) Object.assign(v, v.home)
    v.aloft = false
    v.high = 0
  }

  /** The player is suddenly somewhere else. */
  abandon() {
    this.seat = null
    const v = this.driven
    if (!v) return
    v.speed = 0
    this.driven = null
    this.leaving = false
    this.pack()
    if (flies(v) || tipsOf(v)) this.rest(v)
    // Nobody could get to it out there.
    if (boatOf(v) && !this.beside(v)) this.berth(v)
  }

  /** A boat is back where it belongs in this season. */
  private berth(v: Vehicle) {
    const { afloat, ashore } = this.berths.get(v) ?? {},
      at = this.frozen ? ashore : afloat
    if (at) Object.assign(v, at, { speed: 0 })
  }

  /** In winter nobody can use a boat, and those outside stand on land. */
  freeze(frozen: boolean) {
    if (frozen === this.frozen) return
    this.frozen = frozen
    for (const v of this.berths.keys()) {
      // Also one that was just on its way into the water or out of it
      const stowed = this.stowed.get(v)
      if (stowed) Object.assign(stowed, { part: 1, up: true })
      else if (boatOf(v)) {
        if (v === this.ridden) this.abandon()
        this.berth(v)
      }
    }
  }

  /** Does this boat lie in the water? */
  floats(v: Vehicle) {
    return !this.frozen && !!boatOf(v) && this.map.openWater(v.x, v.y, true)
  }

  /** The boats that move, for their wakes. */
  sailing(): { at: Motion; size: Drive; pace: number }[] {
    const { driven } = this
    return [...(driven ? [driven] : []), ...this.lent.keys()]
      .filter(boatOf)
      .map((at) => ({
        at,
        size: at.size,
        pace: this.lent.get(at)?.pace ?? Math.abs(at.speed),
      }))
  }

  /** The player has pulled the boat onto a trailer and stands at `at` now. */
  land(man: Walker, at: { x: number; y: number }) {
    this.driven = null
    this.leaving = false
    Object.assign(man, { x: at.x, y: at.y, step: 0 })
  }

  /** Is it a boat that is too far out for the player to get out? */
  get adrift() {
    const v = this.ridden
    return !!v && !!boatOf(v) && !this.beside(v)
  }

  /** Is the vehicle in which the player sits above the ground? */
  get flying() {
    return !!this.ridden?.high
  }

  get flight(): FlightStep | null {
    const v = this.driven
    if (!v || !flies(v)) return null
    if (!v.aloft) return 'start'
    return canLand(this, v, craftOf(v)) ? 'land' : 'full'
  }

  /** Takes off or lands. Returns whether that is possible here. */
  lift(): boolean {
    const { flight } = this
    if (!flight || flight === 'full') return false
    this.driven!.aloft = flight === 'start'
    this.leaving = false
    return true
  }

  get canFlash() {
    return !!this.driven && hasBlue(this.driven)
  }

  /** Switches the blue lights; they stay as they are when the player leaves. */
  flash() {
    if (this.canFlash) this.driven!.blue = !this.driven!.blue
  }

  tick(seconds: number) {
    this.time += seconds
    for (const [v, left] of this.pushed)
      if (left > seconds) this.pushed.set(v, left - seconds)
      else this.pushed.delete(v)
    for (const v of this.tippers) this.tip(v, seconds)
    for (const heap of this.heaps) heap.left -= seconds
    for (const v of this.lent.keys())
      if (flies(v)) climb(v, seconds, craftOf(v))
    const { sleigh } = this
    if (sleigh && sleigh !== this.driven)
      climb(sleigh, seconds, craftOf(sleigh))
    for (const [car, truck] of this.cargo) {
      const load = truck.load!
      if (this.lent.has(truck) || (load.up && load.part === 1)) continue
      if (haul(truck, load, seconds)) this.unload(car)
    }
  }

  /**
   * Raises or lowers the body of a tipper, whose soil slides out of it. It is
   * filled again where it stands at a heap. All follows from where it is and
   * whether it is up, so that the others see it too without being told.
   */
  private tip(v: Vehicle, seconds: number) {
    const { raised = 0, soil = 1 } = v,
      way = seconds / TIPPING
    v.raised = Math.max(0, Math.min(1, raised + (v.down ? way : -way)))
    if (soil && v.raised > STEEP) {
      v.soil = Math.max(0, soil - seconds / POURING)
      if (v.soil) return
      const [x, y] = place(v, -v.size.length / 2 - 6, 0)
      this.heaps.push({ x, y, left: HEAP_STAYS })
      if (this.heaps.length > HEAPS) this.heaps[0].left = 0
    } else if (
      soil < 1 &&
      !v.raised &&
      (this.lent.get(v)?.pace ?? Math.abs(v.speed)) < 5 &&
      this.earth.some(({ x, y }) => distance(v, v.size, x, y) < AT_HEAP)
    )
      v.soil = Math.min(1, soil + seconds / FILLING)
  }

  private get phase() {
    return Math.floor(this.time / FLASH) % 2
  }

  /** Where blue lights shine at this moment, in units. */
  beacons(): [number, number][] {
    return this.vehicles
      .filter((v) => v.blue)
      .map((v) => {
        const [along, across, height] = (KINDS[v.kind] as Kind).beacons![
            this.phase
          ],
          [x, y] = this.onPicture(v, along, across),
          load = this.cargo.get(v)?.load
        return [x, y - height - (load ? spot(load).high : 0)]
      })
  }

  /**
   * The vehicle as it is seen: its picture has only some directions, and follows a
   * turn later where there is no time to draw it. Lights have to stay on it.
   */
  private seen(v: Vehicle): Vehicle {
    return { ...v, angle: shownAngle(this.faced.get(v) ?? headingOf(v)) }
  }

  /** The headlights of all vehicles that somebody drives. */
  headlights(): Lamp[] {
    const out: Lamp[] = []
    for (const v of this.all) {
      // A trailer has none.
      // The nose of Rudolf shines all the time.
      if (v.size.eye || isWalked(v) || !(this.moved(v) || isDrawn(v))) continue
      if (this.sunk(v)) continue
      if (isDrawn(v)) {
        const y = v.y - 20 - (v.high ?? 0)
        for (const x of [-40, 0, 40])
          out.push({ x: v.x + x, y, size: 70, strength: 0.6 })
        continue
      }
      const front = v.size.length / 2 - 2,
        { light } = v.size,
        side = light ? 0 : v.size.width / 2 - 3,
        high = v.high ?? 0,
        seen = this.seen(v)
      for (const across of light ? [0] : [-side, side]) {
        const [x, y] = this.onPicture(v, front, across)
        out.push({
          x,
          y: y - 6 - high,
          size: light ? 130 : 210,
          strength: light ? 0.9 : 0.7,
          angle: seen.angle,
        })
      }
      // A light in the cabin, on whoever sits behind the glass.
      for (const [x, y] of this.last[0].get(v)?.faces ?? [])
        out.push({
          x: v.x + x,
          y: v.y + this.shift(v) + y - high,
          size: 17,
          strength: 0.85,
          white: true,
        })
      // Enough to see the vehicle itself.
      out.push({
        x: v.x,
        y: this.foot(v) - 8 - high,
        size: 50,
        strength: 0.4,
      })
    }
    return out
  }

  /**
   * The vehicle brakes, and the player gets out as soon as it stands. Whoever only
   * rides along waits a little for the driver to stop.
   */
  stop() {
    // Nobody gets out in a tunnel.
    if (this.down) return
    if (this.seat) this.seat.wait ??= PATIENCE
    else this.leaving = true
  }

  drive(
    x: number,
    y: number,
    seconds: number,
    wheel?: Wheel,
    /** Help for the player; see `Feel`. */
    feel?: Feel,
  ) {
    const v = this.driven!
    if (flies(v)) return this.steer(v, x, y, seconds, wheel)
    this.air = Math.max(0, this.air - seconds)
    this.way += Math.abs(v.speed) * seconds
    // The truck has to stand while its bed is down.
    if (this.hauling) return
    if (v.kind === 'sled' && !this.leaving)
      return slide(this.slopes, v, x, y, seconds, wheel)
    if (this.leaving) {
      const brake = 400 * seconds
      v.speed =
        Math.abs(v.speed) <= brake ? 0 : v.speed - Math.sign(v.speed) * brake
      drive(this.groundOf(v), v, v.size, 0, 0, seconds, this.towed)
    } else {
      const ground = this.groundOf(v)
      drive(
        ground,
        v,
        this.paced(v),
        x,
        y,
        seconds,
        this.towed,
        wheel,
        boatOf(v) ? undefined : feel,
      )
    }
    if (v.load) carry(v, v.load)
  }

  private groundOf(v: Vehicle): Ground {
    return boatOf(v) ? this.water : heavy(v) ? this.below : this.wheeled
  }

  /** The wind takes a sailing boat along, and horses make a car slower. */
  private paced(v: Vehicle): Drive {
    if (pushedOf(v)) {
      const heavy = this.companions.has(v) ? 4 : (v.piles?.length ?? 0),
        slower = 1 - 0.07 * Math.min(4, heavy)
      return {
        ...v.size,
        speed: v.size.speed * slower,
        offroad: v.size.offroad * slower,
      }
    }
    if (forkOf(v)) {
      const slower = v.piles?.[0] ? 0.8 : 1
      return {
        ...v.size,
        speed: v.size.speed * slower,
        offroad: v.size.offroad * slower,
      }
    }
    if (v.kind !== 'sailboat') return gentle(v)
    const speed = v.size.speed * (0.6 + 0.4 * this.wind)
    return { ...v.size, speed, offroad: speed }
  }

  /** The driven vehicle pushes others aside; see `Ground`. */
  shove(at: Motion, next: Motion, size: Drive): number {
    const { driven } = this
    // Nobody pushes a car with a bicycle.
    if (!driven || size.light) return 0
    const own = new Set([driven, driven.tows, driven.load?.car]),
      hanging = new Set([
        ...this.vehicles.flatMap(({ tows, load }) => [tows, load?.car]),
        ...this.stowed.keys(),
        // The trailer under which a tractor unit stands does not roll away.
        driven.size.plate ? this.semiOn(driven) : undefined,
      ]),
      near = this.vehicles.filter(
        (v) =>
          !own.has(v) &&
          !hanging.has(v) &&
          !this.lent.has(v) &&
          (heavy(v) || !tunnelled(this.tunnels, v.x, v.y)) &&
          Math.abs(v.x - next.x) + Math.abs(v.y - next.y) < 400,
      ),
      // A helicopter or a boat on land stays where it is.
      stays = (v: Vehicle) => flies(v) || !!boatOf(v),
      still = near.filter((v) => stays(v) && !v.high),
      groups = new Map(
        near
          .filter((v) => !stays(v))
          .map((v) => {
            const all = [v, v.tows, v.load?.car].filter((one) => !!one),
              body: Body = {
                parts: all.map((one) => ({ at: one, size: one.size })),
              }
            return [body, all]
          }),
      ),
      blocked = (x: number, y: number) =>
        this.streets.blocked(x, y) ||
        this.map.ice(x, y) ||
        !!this.others?.covers(x, y) ||
        still.some((v) => covers(v, v.size, x, y))
    // Against a wall nothing is pushed.
    if (rim(next, size).some(([x, y]) => blocked(x, y))) return 0
    const found = shove(
      next,
      size,
      [next.x - at.x, next.y - at.y],
      [...groups.keys()],
      blocked,
    )
    if (!found) return 0
    // Nor is anything pushed through a closed gate.
    for (const [{ parts }, spots] of found.moves)
      if (
        this.bars(
          parts,
          parts.map(({ size }, i) => ({ at: spots[i], size })),
        )
      )
        return 0
    for (const [body, spots] of found.moves)
      groups.get(body)!.forEach((v, i) => {
        Object.assign(v, spots[i], { speed: 0 })
        // Each game has villagers of its own; the others see only what stands.
        if (this.hired.has(v) || this.carried(v)) return
        if (this.pushed.has(v) || this.pushed.size < MOST)
          this.pushed.set(v, TOLD)
      })
    return Math.max(
      SLOWEST,
      Math.min(FASTEST, (PUSH * size.length * size.width) / (found.heavy || 1)),
    )
  }

  /**
   * Pushes vehicles out of the way of trains and the like; those of others
   * move at theirs.
   */
  makeWay(
    trains: {
      aside(
        parts: Moved[],
        seconds: number,
        free: (dx: number, dy: number) => boolean,
      ): [number, number] | null
      /** Can anything at this place be in the way at the moment? */
      busy?(x: number, y: number): boolean
    },
    seconds: number,
  ) {
    let taken: Set<Vehicle | null | undefined> | null = null
    for (const v of this.all) {
      // Nearly always nothing comes, and that is quick to tell.
      if (trains.busy && !trains.busy(v.x, v.y)) continue
      // What is pulled or carried moves with its vehicle.
      taken ??= new Set([
        ...this.vehicles.flatMap((v) => [v.tows, v.load?.car]),
        ...this.stowed.keys(),
      ])
      // A helicopter in the air is above it all.
      if (this.lent.has(v) || taken.has(v) || v.high) continue
      const all = [v, v.tows, v.load?.car].filter((one) => !!one),
        // Its own old place does not count as taken.
        ground: Ground = {
          blocked: (x, y) => this.streets.blocked(x, y),
          road: () => true,
        },
        way = trains.aside(all, seconds, (dx, dy) =>
          all.every((one) =>
            hasRoom(ground, { ...one, x: one.x + dx, y: one.y + dy }, one.size),
          ),
        )
      if (!way) continue
      v.speed = 0
      for (const one of all) {
        one.x += way[0]
        one.y += way[1]
      }
    }
  }

  /** Pushing a direction takes off as well. */
  private steer(
    v: Vehicle,
    x: number,
    y: number,
    seconds: number,
    wheel?: Wheel,
  ) {
    if (this.leaving) v.aloft = false
    else if (v.high) this.still = false
    else if (Math.hypot(x, y) < 0.15) this.still = true
    else if (this.still) v.aloft = true
    const { left, right, H } = this.map,
      inside = (a: number, b: number) =>
        a > left * M + 40 && b > 60 && a < right * M - 40 && b < H * M - 40
    this.way += Math.abs(v.speed) * seconds
    fly(this, inside, v, x, y, seconds, wheel, craftOf(v))
    // There was no room to land.
    if (v.aloft) this.leaving = false
  }

  private get towed(): Towed | undefined {
    const at = this.driven?.tows
    return at && { at, size: at.size }
  }

  /** Is a car on its way onto the driven truck or off it? */
  get hauling() {
    const load = this.driven?.load
    return !!load && !(load.up && load.part === 1)
  }

  /** A car behind the driven truck that there is room to pull up. */
  private towable(): Load | undefined {
    const truck = this.driven!
    for (const car of this.vehicles) {
      if (!(KINDS[car.kind] as Kind).towable) continue
      if (this.moved(car) || this.carried(car) || car.tows) continue
      const ground = seen(truck, car)
      if (!reaches(ground, car.size)) continue
      const load = loading(car, ground)
      if (this.clear(truck, load)) return load
    }
    return undefined
  }

  /** Could a tow truck that stands there pull up a car that stands here? */
  pullable(truck: Motion, car: Vehicle, at: Motion): boolean {
    const there = { ...car, ...at },
      size = KINDS.tow.size,
      ground = seen(truck, there)
    return (
      hasRoom(this, { ...truck }, size) &&
      hasRoom(this, there, car.size) &&
      reaches(ground, car.size) &&
      this.clear(
        { ...car, kind: 'tow', ...truck, size, load: undefined },
        loading(there, ground),
      )
    )
  }

  /** Is there room for the bed and for the car all the way? */
  private clear(truck: Vehicle, load: Load): boolean {
    const { car } = load,
      // Of all vehicles only a few are close enough to be in the way.
      near = this.vehicles.filter(
        (v) =>
          v !== truck &&
          v !== car &&
          Math.abs(v.x - truck.x) < 300 &&
          Math.abs(v.y - truck.y) < 300 &&
          !this.carried(v),
      ),
      others: Ground = {
        road: () => false,
        blocked: (x, y) =>
          this.streets.blocked(x, y) ||
          near.some((v) => covers(v, v.size, x, y)),
      }
    if (!hasRoom(others, ...spread(truck, truck.size))) return false
    for (let part = 0; part <= 1; part += 0.05) {
      const at = { ...car }
      carry(truck, { ...load, car: at, part })
      if (!hasRoom(others, at, car.size)) return false
    }
    return true
  }

  /** What the player can do with a trailer or a car here. */
  get coupling(): 'hitch' | 'unhitch' | 'load' | 'unload' | null {
    const v = this.driven
    if (!v || Math.abs(v.speed) > SLOW) return null
    if ((KINDS[v.kind] as Kind).bed) {
      if (this.hauling) return null
      if (!v.load) return this.towable() ? 'load' : null
      const { turned, car } = v.load,
        down = { ...v.load, ground: dropping(turned, car.size) }
      return this.clear(v, down) ? 'unload' : null
    }
    return v.tows ? 'unhitch' : this.trailer() ? 'hitch' : null
  }

  /** A trailer whose drawbar is at the hitch of the driven vehicle. */
  private trailer() {
    const v = this.driven!,
      { hitch } = v.size,
      { towable: weak, strong }: Kind = KINDS[v.kind]
    if (!hitch) return undefined
    const [x, y] = place(v, hitch, 0)
    return this.vehicles.find((t) => {
      const { eye } = t.size
      if (!eye || this.lent.has(t) || folded(v, t)) return false
      if (v.size.plate !== t.size.plate) return false
      // A car is not strong enough for farm machinery.
      const { light }: Kind = KINDS[t.kind]
      if (weak && light !== 'every' && !(light && strong)) return false
      const [a, b] = place(t, eye, 0)
      return Math.hypot(a - x, b - y) < COUPLING
    })
  }

  couple() {
    const v = this.driven,
      what = this.coupling
    if (!v || !what) return
    if (what === 'load') {
      v.speed = 0
      v.load = this.towable()!
      this.cargo.set(v.load.car, v)
      return
    }
    if (what === 'unload') {
      v.speed = 0
      const { turned, car } = v.load!
      Object.assign(v.load!, {
        up: false,
        ground: dropping(turned, car.size),
      })
      return
    }
    if (v.tows) {
      this.rest(v.tows)
      v.tows = undefined
      return
    }
    // The last bit to the hitch the trailer is pulled by hand.
    const trailer = this.trailer()!
    v.tows = trailer
    const at = follow(v, v.size, this.towed!)
    if (!hasRoom(this, at, trailer.size)) {
      v.tows = undefined
      return
    }
    Object.assign(trailer, at)
    // What needs no more room is ready for work at once.
    if (workOf(trailer)) lower(trailer, !(KINDS[trailer.kind] as Kind).wide)
  }

  /** Puts the player beside the vehicle, on the driver's side if there is room. */
  leave(man: Walker): boolean {
    const v = this.driven
    if (
      !v ||
      !this.leaving ||
      Math.abs(v.speed) > SLOW ||
      this.air ||
      this.hauling ||
      v.high
    )
      return false
    v.speed = 0
    this.leaving = false
    this.driven = null
    // What goes into the bag is not in the way.
    const at = v === this.own && fits(this, v.x, v.y) ? v : this.beside(v)
    if (at) {
      this.pack()
      Object.assign(man, { x: at.x, y: at.y, step: 0 })
      this.rest(v)
      this.rest(v.tows)
      return true
    }
    // No room at all: the player stays inside.
    this.driven = v
    // A boat goes on to the shore.
    this.leaving = !boatOf(v)
    return false
  }

  /** The motorhome with nobody in it beside which the player stands, on any side. */
  home({ x, y }: { x: number; y: number }): Vehicle | undefined {
    if (this.ridden) return undefined
    let best: Vehicle | undefined,
      least = REACH
    for (const v of this.vehicles) {
      if (!(KINDS[v.kind] as Kind).living || !this.waits(v)) continue
      const d = distance(v, v.size, x, y)
      if (d >= least || this.slid.has(v) || this.carried(v)) continue
      least = d
      best = v
    }
    return best
  }

  /** Does somebody who walks this way get in, through the door or at the back? */
  opens(v: Vehicle, man: { x: number; y: number }, x: number, y: number) {
    const [a, b] = this.door(v),
      c = Math.cos(v.angle),
      s = Math.sin(v.angle),
      far = Math.hypot(x, y),
      dx = man.x - v.x,
      dy = man.y - v.y
    if (far < 0.5) return false
    // The door is on the right-hand side.
    if (Math.hypot(a - man.x, b - man.y) < DOORSTEP)
      return x * s - y * c >= 0.7 * far
    const behind = -(dx * c + dy * s) - v.size.length / 2
    return (
      behind >= 0 &&
      behind < DOORSTEP &&
      Math.abs(dy * c - dx * s) < v.size.width / 2 &&
      x * c + y * s >= 0.7 * far
    )
  }

  /** Can the player go from the wheel to the back of a motorhome now? */
  get walkable() {
    const v = this.driven
    return (
      !!v &&
      !!(KINDS[v.kind] as Kind).living &&
      !this.leaving &&
      Math.abs(v.speed) <= SLOW
    )
  }

  /** Where somebody stands in front of the door of a motorhome. */
  private door(v: Vehicle) {
    const { living }: Kind = KINDS[v.kind]
    return place(v, living!.door, v.size.width / 2 + 8)
  }

  /** The player steps out of the door of the motorhome they are in, or beside it. */
  stepOut(man: Walker) {
    const v = this.driven
    if (!v) return
    const [x, y] = this.door(v)
    v.speed = 0
    this.driven = null
    const at = !this.sunk(v) && fits(this, x, y) ? { x, y } : this.beside(v)
    // Without any room they sit at the wheel again.
    if (at) Object.assign(man, at)
    else this.driven = v
  }

  /** Where somebody can get out, on their own side if there is room. */
  beside(v: Vehicle, right = false): { x: number; y: number } | null {
    // In the tunnel everybody stays in the car.
    if (this.sunk(v)) return null
    const side = (v.size.width / 2 + 8) * (right ? -1 : 1),
      end = v.size.length / 2 + 8
    for (const [along, across] of [
      // Whoever pushed it stands behind it already.
      ...(isWalked(v) ? [[-end, 0]] : []),
      [2, -side],
      [2, side],
      [-12, -side],
      [-12, side],
      [-end, 0],
      [end, 0],
    ]) {
      const [x, y] = place(v, along, across)
      if (fits(this, x, y)) return { x, y }
    }
    return boatOf(v) ? this.shore(v) : null
  }

  /** Where a passenger gets out on the right without standing in the way of the cars. */
  private pavement(v: Vehicle) {
    const side = v.size.width / 2 + 8
    for (const along of [2, -12, 16])
      for (let out = side; out < side + 3 * M; out += 4) {
        const [x, y] = place(v, along, out)
        if (!fits(this, x, y)) break
        if (this.map.edge(1, x, y) >= 2) return { x, y }
      }
    return null
  }

  /** The land that is nearest to a boat. */
  private shore(v: Vehicle) {
    let best: { x: number; y: number } | null = null,
      least = ASHORE
    const { length, width } = v.size
    for (let far = 8; far <= ASHORE + 6; far += 6)
      for (const [x, y] of rim(v, {
        ...v.size,
        length: length + far * 2,
        width: width + far * 2,
      })) {
        const away = distance(v, v.size, x, y)
        if (away < least && fits(this, x, y)) {
          best = { x, y }
          least = away
        }
      }
    return best
  }

  /** Shows the vehicles in this part of the map, in units. */
  draw(
    view: { x: number; y: number; w: number; h: number },
    coarse: number,
    loading = false,
  ) {
    const seen = (x: number, y: number, border: number) =>
      x > view.x - border &&
      y > view.y - border &&
      x < view.x + view.w + border &&
      y < view.y + view.h + border
    this.join()
    this.drawRopes(coarse)
    this.pictures.next()
    for (const at of this.pads)
      this.show(
        at,
        seen(at.x, at.y, 70)
          ? [{ picture: this.pad(), ...at, depth: -0.8 }]
          : [],
        coarse,
      )
    for (const heap of this.heaps)
      this.show(
        heap,
        heap.left > 0 && seen(heap.x, heap.y, 40)
          ? [
              {
                picture: this.keep('soil', () => paintFromAbove(HEAP, 0, {})),
                ...heap,
                depth: heap.y,
              },
            ]
          : [],
        coarse,
      )
    this.heaps = this.heaps.filter(({ left }) => left > 0)
    for (const v of this.packed.splice(0)) this.show(v, [], coarse)
    const start = performance.now(),
      budget = loading
        ? // At first the shapes that the helper has worked out meanwhile still have to arrive.
          this.drawnAt && LOADING
        : Math.max(BUDGET, Math.min(LONGEST, (start - this.drawnAt) * SHARE)),
      whole = start + budget
    this.drawnAt = start
    this.until = whole
    this.complete = true
    const ahead: Vehicle[] = [],
      bare: Vehicle[] = [],
      rest: Vehicle[] = [],
      { driven } = this
    for (const v of this.all) {
      if (seen(v.x, v.y, 95 + (v.high ?? 0))) {
        if (v !== driven) (this.shown.has(v) ? rest : bare).push(v)
        continue
      }
      this.show(v, [], coarse)
      for (const last of this.last) last.delete(v)
      this.faced.delete(v)
      for (const begun of this.begun) begun.delete(v)
      this.teams.delete(v)
      this.hitching.delete(v)
      if (seen(v.x, v.y, AHEAD)) ahead.push(v)
    }
    // Those of which nothing is to be seen yet come first, then the player's own.
    // Where the time runs out, others keep the picture they had.
    for (const v of bare) this.show(v, this.parts(v), coarse)
    if (driven && !loading)
      this.until = Math.min(
        whole,
        Math.max(start, performance.now()) + budget * OWN,
      )
    if (driven && seen(driven.x, driven.y, 95 + (driven.high ?? 0)))
      this.show(driven, this.parts(driven), coarse)
    this.until = whole
    for (const v of rest) this.show(v, this.parts(v), coarse)
    // What comes next is drawn with the time that is left: the directions next to
    // that of the player's own, and what is about to come into view.
    const { complete } = this
    if (!loading) this.until = Math.min(whole, performance.now() + FORESEEN)
    if (driven) this.foresee(driven)
    if (!loading) this.until = Math.min(whole, performance.now() + UNSEEN)
    for (const v of ahead) {
      if (performance.now() > this.until) break
      if (isDrawn(v)) continue
      this.pieces(v)
    }
    this.until = whole
    this.complete = complete
  }

  /**
   * Draws the pictures of the driven vehicle in the directions next to its own, the
   * closest first, so that they are there when it turns.
   */
  private foresee(v: Vehicle) {
    if (
      isDrawn(v) ||
      isWalked(v) ||
      figureOf(v) ||
      this.cargo.has(v) ||
      this.stowed.has(v)
    )
      return
    const at = headingOf(v),
      team = teamOf(v),
      done = ({ key, model, begin }: Plan) => !!this.ready(key, model, begin)
    for (let n = 1; n <= HEADINGS / 2; n++)
      for (const side of [n, -n]) {
        const heading = (at + side + HEADINGS) % HEADINGS
        if (team) {
          // Each horse in each of its steps; 0 is standing.
          for (let stride = 0; stride <= GAITS; stride++)
            if (
              !this.team(v, team, {
                heading,
                strides: team.horses.map(() => stride),
              })
            )
              return
          continue
        }
        const plans =
          v.size.plate && this.semiOn(v) && !v.size.eye
            ? [
                this.plan(v, heading, 'shadow'),
                this.plan(v, heading, 'body', 'frame'),
                this.plan(v, heading, 'body', 'cab'),
              ]
            : flies(v) || v.size.plate
              ? [this.plan(v, heading, 'shadow'), this.plan(v, heading, 'body')]
              : [this.plan(v, heading)]
        for (const plan of plans) if (!done(plan)) return
      }
  }

  /** Finds out what belongs together and has to be seen so. */
  private join() {
    const { hosts } = this
    hosts.clear()
    for (const v of this.vehicles) if (v.tows) hosts.set(v.tows, v)
    for (const unit of this.units) {
      const semi = this.semiOn(unit)
      if (semi) hosts.set(semi, unit)
    }
    for (const [car, truck] of this.cargo) hosts.set(car, truck)
    for (const [v, { trailer }] of this.stowed) hosts.set(v, trailer)
  }

  /** How far down the screen the middle of its picture is from its place. */
  private led(v: Vehicle) {
    return (
      this.last[0].get(v)?.lead ??
      lead(v.size.length, Math.sin(this.seen(v).angle))
    )
  }

  /**
   * How far down the screen a vehicle is drawn from where it is. Pictures are short up
   * and down the screen, so a trailer moves up to what pulls it. It glides there when
   * it is hitched, and back when it is left.
   */
  private shift(v: Vehicle): number {
    const host = this.hosts.get(v),
      goal = host
        ? host.y +
          this.shift(host) +
          this.led(host) +
          (v.y - host.y) * NEAR -
          this.led(v) -
          v.y
        : 0,
      old = this.shifts.get(v)
    if (!old && !host) return 0
    if (!old || old.host !== host)
      this.shifts.set(v, {
        host,
        off: old ? old.now - goal : 0,
        since: this.time,
        now: goal,
      })
    const at = this.shifts.get(v)!,
      left = Math.max(0, 1 - (this.time - at.since) / GLIDE)
    return (at.now = goal + at.off * left * left)
  }

  /** At which angle a vehicle is drawn, and how far down the screen from its place. */
  seenAs(v: Vehicle): [angle: number, shift: number] {
    return [this.seen(v).angle, isWalked(v) ? 0 : this.shift(v)]
  }

  /** Where the middle of a vehicle is seen on the ground: what is below hides it. */
  private foot(v: Vehicle) {
    return v.y + this.shift(v) + this.led(v)
  }

  /** Where a place on a vehicle is seen, on the ground below it. */
  private onPicture(
    v: Vehicle,
    along: number,
    across: number,
  ): [x: number, y: number] {
    const [x, y] = place(this.seen(v), along, across)
    return [x, this.foot(v) + (y - v.y) * NEAR]
  }

  /** How far a vehicle reaches above its place, in units. */
  rise(v: Vehicle): number {
    return Math.max(
      0,
      ...this.parts(v).map(({ picture, y }) => v.y - y + (picture.rise ?? 0)),
    )
  }

  /** What shows of a vehicle that is going into a tunnel, for whoever is not in there. */
  private outside(v: Vehicle): [number, number] | null {
    if (this.down || !heavy(v)) return null
    for (const t of this.tunnels) {
      const shows = t.outside(v.x, v.y, v.size.length)
      if (shows) return shows
    }
    return null
  }

  private show(what: object, parts: Part[], coarse: number) {
    const snap = (units: number) => Math.floor((units * PX) / coarse) * coarse,
      before = this.shown.get(what) ?? []
    if (!parts.length && !before.length) return
    const shows = 'kind' in what ? this.outside(what as Vehicle) : null
    const now = parts.map(({ picture, x, y, depth }, i) => {
      const old = before[i],
        canvas = reduce(picture.canvas, coarse)
      let image = old?.image
      if (canvas !== old?.canvas) {
        const key = this.store.share(canvas)
        image = image
          ? image.setTexture(...key)
          : this.scene.add.image(0, 0, ...key).setOrigin(0, 0)
        if (old) this.store.release(old.canvas)
      }
      const left = snap(x - picture.dx)
      image
        .setScale(coarse)
        .setPosition(left, snap(y - picture.dy))
        .setDepth(depth)
      if (shows) {
        // What is in the tunnel already is gone.
        const from = Math.max(0, (shows[0] * PX - left) / coarse),
          to = Math.min(canvas.width, (shows[1] * PX - left) / coarse)
        image.setCrop(from, 0, Math.max(0, to - from), canvas.height)
      } else if (image.isCropped) image.setCrop()
      return { image, canvas }
    })
    for (const { image, canvas } of before.slice(now.length)) {
      image.destroy()
      this.store.release(canvas)
    }
    if (now.length) this.shown.set(what, now)
    else this.shown.delete(what)
  }

  /** Those pictures of a vehicle that are ready. */
  private parts(v: Vehicle): Part[] {
    // Nobody sees what is in the tunnel from above, and so its picture can wait.
    const sunk = this.sunk(v)
    if (sunk && !this.down && !this.tunnels.some((t) => t.shows(v))) return []
    const pieces = this.pieces(v),
      up = sunk && this.down ? DOWN : 0,
      ready = pieces
        .filter((part): part is Part => !!part.picture)
        .map((part) => (up ? { ...part, depth: part.depth + up } : part))
    // Nobody sees a tractor unit without its cabin.
    return v.size.plate && ready.length < pieces.length ? [] : ready
  }

  /** Most vehicles are one picture; what flies is apart from its shadow. */
  private pieces(v: Vehicle): Piece[] {
    const truck = this.cargo.get(v)
    if (truck) {
      const load = truck.load!
      // On the bed it is part of the picture of the truck.
      if (aboard(load)) return []
      // Nothing of the truck hides the car that it pulls up.
      const depth = Math.max(this.foot(v), this.foot(truck) + 0.2),
        y = v.y + this.shift(v) - spot(load).high
      return [{ picture: this.picture(v), x: v.x, y, depth }]
    }
    const stowed = this.stowed.get(v)
    if (stowed) {
      // Up there it is part of the picture of the trailer.
      if (stowed.part === 1) return []
      const depth = Math.max(this.foot(v), this.foot(stowed.trailer) + 0.2),
        y = v.y + this.shift(v) - onTheWay(v, stowed).high
      return [{ picture: this.picture(v), x: v.x, y, depth }]
    }
    if (isWalked(v)) return this.pushing(v)
    const skating = figureOf(v) && this.skating(v)
    if (skating) return skating
    if (v.size.plate) return this.coupled(v)
    if (teamOf(v)) return this.harnessed(v, teamOf(v)!)
    if (!flies(v)) {
      const north = v.y - Math.abs(Math.sin(v.angle)) * (v.size.length / 2)
      return [
        {
          picture: this.picture(v),
          x: v.x,
          y: v.y + this.shift(v),
          depth: this.map.depthAt(v.x, this.foot(v), north),
        },
      ]
    }
    if (isDrawn(v)) return this.drawn(v)
    const high = v.high ?? 0,
      runs = v === this.driven || this.lent.has(v) || this.hired.has(v),
      depth = high ? SKY + v.y : v.y,
      [rx, ry] = this.onPicture(v, ROTOR.along, 0),
      top = high + ROTOR.height,
      turn = runs
        ? Math.floor(this.time / BLINK) * SPIN
        : Math.round((v.angle / Math.PI / 2) * HEADINGS),
      quarter = HEADINGS / 4,
      heading = ((turn % quarter) + quarter) % quarter,
      // Before its shadow, which would take the time while it turns.
      body = this.picture(v, 'body'),
      blades = (only: 'body' | 'shadow') =>
        prepare(rotor, this.until)
          ? this.keep(`rotor,${heading},${only}`, () =>
              paintBlades(rotor, heading, only),
            )
          : undefined,
      parts: Piece[] = [
        {
          picture: this.picture(v, 'shadow'),
          x: v.x + falling().x * ALOFT * high,
          y: v.y + falling().y * ALOFT * high,
          depth: depth - 0.02,
        },
        { picture: body, x: v.x, y: v.y - high, depth },
        { picture: blades('body'), x: rx, y: ry - top, depth: depth + 0.01 },
      ]
    // Blades that turn are too fast for a shadow.
    if (!runs)
      parts.push({
        picture: blades('shadow'),
        x: rx + falling().x * ALOFT * top,
        y: ry + falling().y * ALOFT * top,
        depth: depth - 0.01,
      })
    return parts
  }

  /**
   * A semi-trailer lies above the frame of its tractor unit, whose cabin hides it or
   * is hidden by it. So both are drawn in layers, and their shadows below all.
   */
  private coupled(v: Vehicle): Piece[] {
    const pulled = !!v.size.eye,
      unit = pulled ? this.units.find((one) => this.semiOn(one) === v) : v,
      semi = pulled ? v : this.semiOn(v)
    if (!unit || !semi)
      return [
        {
          picture: this.picture(v),
          x: v.x,
          y: v.y + this.shift(v),
          depth: this.foot(v),
        },
      ]
    const low = Math.min(this.foot(unit), this.foot(semi)),
      { x } = v,
      y = v.y + this.shift(v),
      depth = this.foot(v),
      // The shadows come last, or they would take the time while it turns.
      shadow = (): Piece => ({
        picture: this.picture(v, 'shadow'),
        x,
        y,
        depth: low - 0.06,
      })
    if (pulled) {
      const body = { picture: this.picture(v, 'body'), x, y, depth }
      return [shadow(), body]
    }
    const front = Math.sin(shownAngle(headingOf(v))) > -0.01,
      frame = {
        picture: this.picture(v, 'body', 'frame'),
        x,
        y,
        depth: low - 0.02,
      },
      cab = {
        picture: this.picture(v, 'body', 'cab'),
        x,
        y,
        depth: front ? Math.max(depth, this.foot(semi)) + 0.02 : low - 0.04,
      }
    return [shadow(), frame, cab]
  }

  /**
   * A carriage, its pole and each of its horses are pictures of their own, so few
   * are needed while the horses trot. They are drawn in layers from far to near.
   */
  private harnessed(v: Vehicle, { horses, body, pole }: Team): Piece[] {
    const lent = this.lent.get(v),
      goes =
        (v === this.driven || lent || this.hired.has(v)) &&
        Math.abs(lent?.pace ?? v.speed) > 4,
      way = lent?.way ?? this.way,
      wanted: Harness = {
        heading: headingOf(v),
        // The two do not trot in step.
        strides: horses.map((_, i) =>
          goes ? 1 + ((Math.floor(way / STRIDE) + i * 2) % GAITS) : 0,
        ),
      },
      // What was begun is finished first. While the carriage turns and the horses
      // trot, what is wanted changes faster than it can be drawn.
      goal = this.hitching.get(v) ?? wanted,
      now = this.team(v, teamOf(v)!, goal)
    // All turn at once, or the horses would leave their carriage behind.
    if (now) {
      this.teams.set(v, { heading: goal.heading, pictures: now })
      this.faced.set(v, goal.heading)
      this.hitching.delete(v)
    } else this.hitching.set(v, goal)
    const shown = this.teams.get(v)
    if (!shown) return []
    const at = { ...v, angle: shownAngle(shown.heading) },
      [wagon, bar, ...animals] = [[body, 0], [pole.at, 0], ...horses].map(
        ([along, across], i): Piece => {
          const picture = shown.pictures[i],
            [x, y] = seenAt(at, v.size.length, along, across)
          return { picture, x, y: y - picture.lead!, depth: y }
        },
      )
    animals.sort((a, b) => a.y - b.y)
    const team =
        animals.length > 1 ? [animals[0], bar, animals[1]] : [...animals, bar],
      layers = Math.sin(at.angle) < -0.01 ? [...team, wagon] : [wagon, ...team]
    let depth = -Infinity
    for (const layer of layers)
      layer.depth = depth = Math.max(layer.depth, depth + 0.01)
    return layers
  }

  /** The pictures of a carriage, its pole and its horses, if all of them are ready. */
  private team(
    v: Vehicle,
    { horses, pole, coats }: Team,
    { heading, strides }: Harness,
  ): Picture[] | undefined {
    const extra = (key: string, model: Model) =>
        this.ready(`${key},${heading}`, model, () =>
          painting(model, heading, { ...CARRIAGE_TONES, ...COATS }),
        ),
      { key, model, begin } = this.plan(v, heading),
      now = [
        this.ready(key, model, begin),
        extra(`pole,${v.kind}`, pole.model),
        ...horses.map((_, i) => {
          const coat = coats[v.colour][i]
          return extra(
            `horse,${coat},${strides[i]}`,
            teamHorse(coat, strides[i]),
          )
        }),
      ]
    return now.every((one): one is Picture => !!one) ? now : undefined
  }

  /** Somebody on foot is behind it, or in front for the viewer, with the arms above all. */
  private pushing(v: Vehicle): Piece[] {
    const y = v.y + this.led(v),
      own = { picture: this.picture(v), x: v.x, y: v.y, depth: y },
      lent = this.lent.get(v),
      look =
        lent?.clothes.look ?? (v === this.driven ? this.worn?.look : undefined)
    if (!look) return [own]
    const heading = headingOf(v),
      goes = Math.abs(lent?.pace ?? v.speed) > 4,
      step = goes ? Math.floor((lent?.way ?? this.way) / (STEP * 1.4)) % 4 : 0
    let drawn = this.pushers.get(look)
    if (!drawn) this.pushers.set(look, (drawn = new Map()))
    const grips = (KINDS[v.kind] as Kind).walked,
      key = ((grips ? HEADINGS : 0) + heading) * 4 + step
    let man = drawn.get(key)
    if (!man) drawn.set(key, (man = pusher(look, heading, step, grips)))
    const depth = y + (Math.abs(man.y) < 3 ? -0.1 : man.y)
    return [
      { picture: man.figure, x: v.x + man.x, y: y + man.y, depth },
      own,
      {
        picture: man.arms,
        x: v.x + man.x,
        y: y + man.y,
        // Somebody who sits before them hides them.
        depth:
          this.companions.has(v) && man.y < -3
            ? depth + 0.05
            : Math.max(depth, y) + 0.05,
      },
    ]
  }

  /** On ice skates somebody looks as on foot, with a shadow below a jump. */
  private skating(v: Vehicle): Piece[] | undefined {
    const lent = this.lent.get(v),
      own = v === this.driven,
      look = (lent?.clothes ?? (own ? this.worn : undefined))?.look
    if (!look) return undefined
    const { x, y } = v,
      goes = Math.abs(lent?.pace ?? v.speed) > 4,
      high = own && this.air ? leap(1 - this.air / JUMP) : 0,
      way = goes ? (lent?.way ?? this.way) : 0,
      canvas = figureOf(v)!(look, headingOf(v), way),
      dy = canvas.h - 1,
      man = { canvas, dx: canvas.w / 2, dy, rise: dy },
      parts: Piece[] = [{ picture: man, x, y: y - high, depth: y }]
    if (high) {
      const below = this.keep('skater,shadow', () => ({
        canvas: shadow(),
        dx: 6,
        dy: 3,
      }))
      parts.unshift({ picture: below, x, y, depth: y - 0.01 })
    }
    return parts
  }

  /** The sleigh is seen from the side, whatever way it goes. */
  private drawn(v: Vehicle): Piece[] {
    const lent = this.lent.get(v),
      worn = lent?.clothes ?? (v === this.driven ? this.worn : undefined),
      high = v.high ?? 0,
      pace = lent?.pace ?? v.speed,
      pose = sleighPose(
        v,
        pace,
        // In the air they trot even while the sleigh stands still.
        (lent?.way ?? this.way) + (high ? this.time * 90 : 0),
      ),
      key = `sleigh,${pose.join()},${worn?.key ?? ''}`,
      depth = high ? SKY + v.y : v.y
    return [
      {
        picture: this.keep('sleigh,shadow', sleighShadow),
        x: v.x,
        y: v.y,
        depth: depth - 0.02,
      },
      {
        picture: this.keep(key, () => sleighPicture(pose, worn?.look ?? null)),
        x: v.x,
        y: v.y - high,
        depth,
      },
    ]
  }

  /** The colours of a vehicle, with its blue lights as they are now. */
  private tones(v: Vehicle) {
    const { colours, blue }: Kind = KINDS[v.kind]
    return {
      ...colours[v.colour],
      ...(blue && blue[v.blue ? this.phase : blue.length - 1]),
    }
  }

  /** The ropes from the winches to the cars that they pull. */
  private drawRopes(coarse: number) {
    this.ropes?.clear()
    for (const [car, truck] of this.cargo) {
      const load = truck.load!
      if (!roped(load)) continue
      this.ropes ??= this.scene.add.graphics()
      const { high } = spot(load),
        front = ((load.turned ? -1 : 1) * car.size.length) / 2,
        [x, y] = this.onPicture(truck, WINCH[0], 0),
        [a, b] = this.onPicture(car, front, 0),
        from = [x * PX, (y - WINCH[1]) * PX],
        to = [a * PX, (b - high - 4) * PX],
        n = Math.ceil(
          Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1])) /
            coarse,
        )
      this.ropes.setDepth(this.foot(truck) + 0.1).fillStyle(0x34323c)
      for (let i = 0; i <= n; i++) {
        const [u, v] = [0, 1].map(
          (k) =>
            Math.floor((from[k] + ((to[k] - from[k]) * i) / n) / coarse) *
            coarse,
        )
        this.ropes.fillRect(u, v, coarse, coarse)
      }
    }
  }

  /** All pictures of vehicles in the scene. */
  *images() {
    for (const parts of this.shown.values()) yield* parts
  }

  /** What the kept pictures take of the memory. */
  get bytes() {
    return this.pictures.bytes
  }

  private keep(key: string, draw: () => Picture) {
    return this.pictures.get(key, draw)
  }

  private pad() {
    return this.keep('pad', () => {
      const size = 126,
        [canvas, g] = mk(size, size)
      for (let j = 0; j < size * PX; j++)
        for (let i = 0; i < size * PX; i++) {
          const what = pad((i + 0.5) / PX - size / 2, (j + 0.5) / PX - size / 2)
          if (!what) continue
          g.fillStyle =
            what === 'line'
              ? '#f4f1e4'
              : ['#7c7b86', '#83828d', '#8a8994'][(hash(i, j, 5) * 3) | 0]
          g.fillRect(i / PX, j / PX, 1 / PX, 1 / PX)
        }
      return { canvas, dx: size / 2, dy: size / 2 }
    })
  }

  /** The shape of a vehicle as it is now. */
  private look(v: Vehicle, part?: 'cab' | 'frame') {
    const { split }: Kind = KINDS[v.kind],
      [pose, whole] = this.pose(v, KINDS[v.kind]),
      posed =
        part === 'frame'
          ? split!.frame
          : part === 'cab'
            ? split!.cab(pose !== 'empty')
            : whole,
      companion = part === 'frame' ? undefined : this.companions.get(v)
    return {
      name: part ? `${pose},${part}` : pose,
      companion,
      model: companion
        ? (pushedOf(v)?.passenger(v.colour === WOODEN) ?? withCompanion(posed))
        : posed,
    }
  }

  /**
   * The picture of a vehicle, or the one before while there is no time for a new one.
   * A picture that was begun is finished and shown before the next one is begun:
   * a vehicle that turns wants another one before any is done, and would never turn.
   */
  private picture(
    v: Vehicle,
    only?: 'body' | 'shadow',
    part?: 'cab' | 'frame',
  ): Picture | undefined {
    const slot = part === 'frame' ? 2 : only === 'shadow' ? 1 : 0,
      last = this.last[slot],
      begun = this.begun[slot],
      wanted = this.plan(v, headingOf(v), only, part),
      old = begun.get(v),
      plan =
        old && !this.pictures.has(wanted.key) && this.jobs.has(old.key)
          ? old
          : wanted,
      picture = this.ready(plan.key, plan.model, plan.begin, last.get(v))
    if (this.pictures.has(plan.key)) {
      begun.delete(v)
      if (!slot) this.faced.set(v, plan.heading)
    } else begun.set(v, plan)
    if (picture) last.set(v, picture)
    return picture
  }

  /** What the picture of a vehicle in a direction is called and how it is drawn. */
  private plan(
    v: Vehicle,
    heading: number,
    only?: 'body' | 'shadow',
    part?: 'cab' | 'frame',
  ): Plan {
    const kind: Kind = KINDS[v.kind],
      { name, companion, model } = this.look(v, part),
      // Of a wheelbarrow only who sits in it is in the picture.
      worn = isWalked(v)
        ? companion
        : (this.lent.get(v)?.clothes ??
          (v === this.driven ? this.worn : this.hired.get(v))),
      light = kind.blue && (v.blue ? this.phase : kind.blue.length - 1),
      snow = only === 'shadow' ? 0 : (this.snowOn?.(v) ?? 0),
      key = `${v.kind},${name},${v.colour},${heading},${worn?.key ?? ''},${light},${only},${v.load?.car.colour ?? ''},${v.load?.car.blue ? this.phase : ''},${companion?.key ?? ''},${snow},${only === 'body' ? '' : falling().key}`
    const begin = () =>
      painting(
        model,
        heading,
        {
          ...kind.colours[v.colour],
          ...(kind.fork && v.piles?.[0] && wareTones(v.piles[0] - 1)),
          ...(v.load && loadTones(this.tones(v.load.car))),
          ...(kind.deck &&
            Object.assign(
              {},
              ...this.ridersOn(v).map(([ride, { slot }]) =>
                riderTones(slot, this.tones(ride)),
              ),
            )),
          ...worn?.tones,
          ...(companion && secondTones(companion.tones)),
          ...(light !== undefined && kind.blue![light]),
        },
        only,
        worn?.look,
        snow,
        companion?.look,
      )
    return { key, heading, model, begin }
  }

  /** A picture, or `before` while there is no time to draw it. */
  private ready(
    key: string,
    model: Model,
    begin: () => (until: number) => Picture | undefined,
    before?: Picture,
  ): Picture | undefined {
    let done: Picture | undefined
    if (!this.pictures.has(key)) {
      // What was begun stays for the next frame, or it would never be done.
      if (performance.now() > this.until) {
        this.complete = false
        return before
      }
      // A large vehicle is drawn over several frames.
      const job =
        this.jobs.get(key) ?? (prepare(model, this.until) ? begin() : undefined)
      done = job?.(this.until)
      this.jobs.delete(key)
      if (!done) {
        if (job) {
          this.jobs.set(key, job)
          if (this.jobs.size > JOBS)
            this.jobs.delete(this.jobs.keys().next().value!)
        }
        this.complete = false
        return before
      }
    }
    return this.keep(key, () => done ?? begin()(Infinity)!)
  }

  private pose(v: Vehicle, kind: Kind): [string, Model] {
    const { empty, driven, jump, up, rest, snow } = kind,
      lent = this.lent.get(v),
      hired = this.hired.has(v),
      own = v === this.driven || v === this.driven?.tows
    if (kind.boat && this.frozen && !this.stowed.has(v))
      return ['stored', kind.boat.stored]
    if (kind.tips) return this.tipped(v, kind.tips, own || !!lent || hired)
    if (kind.bed) return this.truck(v, own || !!lent || hired)
    if (kind.pushed) {
      const { model, bare } = kind.pushed,
        wooden = v.colour === WOODEN
      return this.piled(
        v,
        (piles) => model(piles, wooden),
        wooden ? bare : empty,
      )
    }
    if (kind.fork) return this.lifting(v, kind.fork, own || !!lent)
    if (kind.horses) return this.stable(v, kind.horses.model)
    if (kind.piles) return this.piled(v, kind.piles.model, empty)
    if (kind.deck) return this.decked(v)
    if (kind.harvest) return this.heaped(v, kind.harvest.model)
    const sled = this.snowy && kind.team?.sled,
      used = own || !!lent || hired
    if (hired && kind.team) {
      const { coached } = sled || kind.team
      return [sled ? 'sledCoached' : 'coached', coached]
    }
    if (sled) return used ? ['sledding', sled.driven] : ['sled', sled.empty]
    if (!used) return ['empty', empty]
    if (snow && this.snowy) return ['snow', snow.model]
    if (up && !v.down) return ['up', up]
    if (rest && own && Math.abs(this.driven!.speed) < 5) return ['rest', rest]
    if (!lent && jump && this.air) {
      const i = Math.floor((1 - this.air / JUMP) * jump.length)
      return [`jump${i}`, jump[i]]
    }
    const i = Math.floor((lent?.way ?? this.way) / STEP) % driven.length
    return [`driven${i}`, driven[i]]
  }

  /** A forklift with what lies on its fork, which goes up in steps. */
  private lifting(v: Vehicle, fork: Fork, driven: boolean): [string, Model] {
    const [load = 0, up = 0] = v.piles ?? [],
      name = `${driven ? 'driven' : 'empty'},${load},${up}`,
      key = `${v.kind},${name}`
    let model = this.lifts.get(key)
    if (!model) {
      // There are many, and each is large; the oldest make room.
      if (this.lifts.size >= 12)
        this.lifts.delete(this.lifts.keys().next().value!)
      this.lifts.set(
        key,
        (model = fork.model(driven, up * fork.rise, load - 1)),
      )
    }
    return [name, model]
  }

  /** A trailer with what is seen of the things in it. */
  private piled(
    { kind, colour, piles = [] }: Vehicle,
    build: NonNullable<Kind['piles']>['model'],
    bare: Model,
  ): [string, Model] {
    const name = piles.join()
    // The helper knows this one, so the game does not have to work it out.
    if (!piles.length) return [name, bare]
    const key = `${kind},${kind === 'barrow' && colour === WOODEN},${name}`
    let model = this.shapes.get(key)
    if (!model) this.shapes.set(key, (model = build(piles)))
    return [name, model]
  }

  /** A trailer with what is seen of the harvest in it. */
  private heaped(
    { kind, harvest }: Vehicle,
    build: NonNullable<Kind['harvest']>['model'],
  ): [string, Model] {
    if (!harvest?.step) return ['', KINDS[kind].empty]
    const name = `${harvest.crop}${harvest.step}`,
      key = `${kind},${name}`
    let model = this.shapes.get(key)
    if (!model)
      this.shapes.set(key, (model = build(harvest.step, harvest.crop)))
    return [name, model]
  }

  /** What stands on this trailer. */
  private ridersOn(deck: Vehicle) {
    return [...this.stowed].filter(
      ([, { trailer, part }]) => trailer === deck && part === 1,
    )
  }

  /** A trailer with the vehicles on it. */
  private decked(v: Vehicle): [string, Model] {
    const on = this.ridersOn(v),
      open = !!v.open,
      { frozen } = this,
      key = `${v.kind},${open},${frozen},${on.map(([{ kind }, { slot }]) => kind + slot).join()}`
    return [
      `${key},${on.map(([{ colour }]) => colour).join()}`,
      deckWith(
        v.kind,
        on.map(([{ kind }, { slot }]) => ({ kind, slot })),
        open,
        frozen,
      ),
    ]
  }

  /** A horse trailer with those horses that are in it. */
  private stable(
    { kind, horses = [], open = false }: Vehicle,
    build: NonNullable<Kind['horses']>['model'],
  ): [string, Model] {
    const coats = horses.map((id) => id % HORSES.length),
      name = `${coats.join('')},${open}`
    if (!coats.length && !open) return [name, KINDS[kind].empty]
    const key = `${kind},${name}`
    let model = this.shapes.get(key)
    if (!model) this.shapes.set(key, (model = build(coats, open)))
    return [name, model]
  }

  /** A tipper with its body and its soil as they are now. */
  private tipped(
    { kind, raised = 0, soil = 1 }: Vehicle,
    build: NonNullable<Kind['tips']>,
    driven: boolean,
  ): [string, Model] {
    const up = Math.ceil(raised * TIP_STEPS) / TIP_STEPS,
      left = Math.ceil(soil * SOIL_STEPS) / SOIL_STEPS,
      name = `${driven ? 'driven' : 'empty'},${up},${left}`,
      key = `${kind},${name}`,
      { empty, driven: used } = KINDS[kind]
    if (!up && left === 1) return [name, driven ? used[0] : empty]
    let model = this.shapes.get(key)
    if (!model) this.shapes.set(key, (model = build(driven, up, left)))
    return [name, model]
  }

  /** A tow truck with its bed where it is now, and with the car on it. */
  private truck({ load }: Vehicle, driven: boolean): [string, Model] {
    const step = load ? Math.round(bedOut(load.part) * STEPS) : 0,
      out = step / STEPS,
      on = load && aboard(load) ? load : undefined,
      name = `${driven},${step},${on ? `${on.car.kind},${on.turned}` : ''}`
    if (!step && !on)
      return [name, driven ? KINDS.tow.driven[0] : KINDS.tow.empty]
    let model = this.shapes.get(name)
    if (!model) {
      model = towTruck(driven, out)
      if (on) {
        const { empty, colours, blue }: Kind = KINDS[on.car.kind]
        model = laden(
          model,
          empty,
          { ...colours[0], ...blue?.[0] },
          on.turned,
          out,
        )
      }
      this.shapes.set(name, model)
    }
    return [name, model]
  }
}
