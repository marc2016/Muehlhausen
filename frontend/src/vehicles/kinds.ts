import type { Crop, Job } from '../farm/fields'
import { type Canvas, LACK, type Look } from '../map/art'
import { BICYCLE, bicycle, riding } from './bicycle'
import { BUS, bus } from './bus'
import { CAR, CAR_MODELS } from './car'
import {
  CABRIO,
  cabrio,
  CAMPER,
  CLASSIC,
  ESTATE,
  OFFROAD,
  PICKUP,
  SALOON,
  sized,
  SPORT,
  TINY,
  VAN,
} from './cars'
import { BARROW, BARROW_COLOURS, barrow, type Grips, passenger } from './barrow'
import {
  BOAT_TONES,
  BOATS,
  type BoatLook,
  DINGHY,
  MOTORBOAT,
  PEDALO,
  ROWBOAT,
  SAILBOAT,
  SWAN,
} from './boats'
import {
  type Berth,
  boatTrailer,
  LARGE_BOAT_TRAILER,
  SMALL_BOAT_TRAILER,
} from './boattrailer'
import { build, type Shape } from './body'
import { COMBINE, COMBINE_MODELS } from './combine'
import {
  CARRIAGE_TONES,
  CARRIAGES,
  GIG,
  LANDAU,
  PRAIRIE,
  type Team,
} from './carriage'
import type { Drive } from './drive'
import {
  BEET,
  beet,
  CHOPPER,
  chopper,
  GIANT,
  giant,
  TELEHANDLER,
  TELE_FORK,
} from './harvesters'
import {
  BALER,
  baler,
  DRILL,
  drill,
  drillUp,
  HARROW,
  harrow,
  harrowUp,
  MOWER,
  MOWER_WIDE,
  mower,
  mowerFolded,
  PLOUGH,
  plough,
  ploughUp,
  RAKE,
  RAKE_WIDE,
  rake,
  rakeFolded,
  SLURRY,
  SLURRY_WIDE,
  slurry,
  slurryFolded,
  SPRAYER,
  SPRAYER_WIDE,
  sprayer,
  sprayerFolded,
  sprayerOn,
  SPREADER,
  spreader,
  WAGON,
  wagon,
} from './implements'
import {
  BIKE_TONES,
  PARCEL_VAN,
  parcelVan,
  POST_BIKE,
  postBike,
  VAN_TONES,
} from './delivery'
import { cleaner, CLEANER, CLEANER_LIGHT, CLEANER_TONES } from './cleaner'
import { GARBAGE, GARBAGE_TONES, garbageTruck } from './garbage'
import { BEACONS, FIRE, fireEngine, FLASHES } from './fire'
import {
  airy,
  COATS,
  covered,
  HORSE_BOX,
  HORSE_VAN,
  large,
} from './horsetrailer'
import { KART, kart } from './kart'
import { SCOOTER, SCOOTER_TONES, scooter, scooting } from './scooter'
import {
  JACK_GRIPS,
  type Fork,
  FORKLIFT,
  HEAVY_FORK,
  HEAVY_FORKLIFT,
  JACK_FORK,
  PALLET_JACK,
  SMALL_FORK,
} from './forklift'
import type { Model, Tones } from './model'
import { LOADED_TONES } from './wares'
import { COPTER, type Craft, HELICOPTER, helicopter } from './helicopter'
import { SLEIGH, SLEIGH_CRAFT } from './sleigh'
import {
  AMBULANCE,
  ambulance,
  DOCTOR,
  doctorCar,
  POLICE,
  POLICE_VAN,
  policeCar,
  policeVan,
} from './rescue'
import {
  BLADE,
  GRITTER,
  gritter,
  SERVICE,
  SMALL_GRITTER,
  smallGritter,
} from './service'
import { alcove, liner, type Living, LIVING, sleek } from './motorhomes'
import {
  coupled,
  boxLorry,
  container,
  curtain,
  DUMPER,
  dumper,
  LORRY,
  SEMI,
  tank,
  timber,
  UNIT,
  unit,
  unitCab,
  unitFrame,
} from './lorry'
import { jumping, SKATEBOARD, skateboard, skating } from './skateboard'
import { SLED, sled, sledding } from './sled'
import { ICESKATES, iceskates, skater } from './iceskates'
import { gliding, hopping, SKATES, skates } from './skates'
import {
  SMALL_SWEEPER,
  SMALL_SWEEPER_LIGHTS,
  SMALL_SWEEPERS,
  SWEEPER,
  SWEEPER_LIGHTS,
  SWEEPER_TONES,
  SWEEPERS,
} from './sweeper'
import {
  BOX_PLACES,
  BOX_TRAILER,
  boxTrailer,
  FLAT_PLACES,
  FLAT_TRAILER,
  flatTrailer,
  GOODS_TONES,
  RAMP_TRAILER,
  rampTrailer,
  type Rider,
} from './opentrailer'
import { IVORY, TAXI_SIZE, TAXI_VAN_SIZE, taxiCar, taxiVan } from './taxi'
import { TOW, towTruck } from './towtruck'
import { TRACTOR, tractor } from './tractor'
import { BALES, bales, STEPS, tipper, TRAILER } from './trailer'

/** Where along a machine the ground changes, and over which width. */
export interface Work {
  job: Job
  at: number
  wide: number
}

export interface Kind {
  size: Drive
  /** What the vehicle looks like alone and with the player in it. */
  empty: Model
  /** The player can walk around in it. */
  living?: Living
  /** Several pictures are shown in turn while it moves. */
  driven: Model[]
  /** The player sits or stands on it, not in it. */
  open?: true
  /** Whoever wears it is drawn like this, as on foot, after so much of the way. */
  figure?: (look: Look, heading: number, way: number) => Canvas
  /** There is no second seat, for somebody who rides along. */
  single?: true
  /** The pictures of a jump, if it can do one. */
  jump?: Model[]
  /** What it does to the ground while it is down. */
  work?: Work
  /** Its size when it is unfolded for work; else it is as large as always. */
  wide?: Drive
  /** What it looks like in use while it is up or folded. */
  up?: Model
  /** What it looks like down while it stands still. */
  rest?: Model
  /** It has a bed that takes a car. */
  bed?: true
  /** Its body tips soil out; what it looks like that far up with so much left. */
  tips?: (driven: boolean, up: number, soil: number) => Model
  /** Its cabin and the rest, which lies under a semi-trailer. */
  split?: { cab: (driven: boolean) => Model; frame: Model }
  /** A semi-trailer as one with its tractor unit, for roads without bends. */
  coupled?: Model
  /** It takes so many horses; what it looks like with some, and with its ramp down. */
  horses?: {
    room: number
    model: (coats: readonly number[], open: boolean) => Model
  }
  /** It takes things out of the bag, seen as piles; so many have a place. */
  piles?: { places: number; model: (piles: readonly number[]) => Model }
  /** It takes the harvest; what it looks like with so many steps of something in it. */
  harvest?: { steps: number; model: (step: number, crop?: Crop) => Model }
  /** It is pushed on foot; what it looks like with things or with somebody in it. */
  pushed?: {
    model: (piles: readonly number[], wooden: boolean) => Model
    passenger: (wooden: boolean) => Model
    /** The one of wood with nothing in it; the other is `empty`. */
    bare: Model
  }
  /** It lifts pallets or containers. */
  fork?: Fork
  /** Its player walks behind it and holds it here. */
  walked?: Grips
  /** Small vehicles stand on it; what it looks like with some, and with its ramp down. */
  deck?: (riders: readonly Rider[], open: boolean) => Model
  /** It is small enough for such a deck. */
  stows?: true
  /** It floats: how large it is, and what it looks like out of the water. */
  boat?: BoatLook & { berth: Berth }
  /** The deck is for one boat of this size or a smaller one. */
  berth?: Berth
  /** So light that cars pull it too, not only tractors: strong ones, or every one. */
  light?: 'strong' | 'every'
  /** A car that pulls more than others. */
  strong?: true
  /** A tow truck can take it. */
  towable?: true
  /** The tones of its blue lights, which flash in turn; the last are off. */
  blue?: Record<string, Tones>[]
  /** Where the two blue lights are: along, across and above the middle. */
  beacons?: [number, number, number][]
  /** What it looks like while it pushes snow, and where its blade does so. */
  snow?: { model: Model; blade: number; disc: number }
  /** Where its two yellow lights are: along and above the middle. */
  amber?: [number, number]
  /** Horses pull it; see `Team`. */
  team?: Team
  /** It can fly. */
  flies?: Craft
  /** It is drawn from the side, not as a model; see `Fleet`. */
  drawn?: true
  colours: Record<string, Tones>[]
}

const paint = ({ m, r, d }: { m: string; r: string; d: string }) => ({
  paint: [r, m, d] as Tones,
  seam: [d, d, d] as Tones,
})
const farm = (r: string, m: string, d: string, rim: Tones) => ({
  ...paint({ r, m, d }),
  rim,
})
const RED: Tones = ['#ee6a4a', '#c8402c', '#8f2a20'],
  YELLOW: Tones = ['#ffe07a', '#f0bc30', '#b88618'],
  CREAM: Tones = ['#fff3dc', '#ead9b0', '#bfa97c']

const pair = (along: number, height: number): [number, number, number][] => [
  [along, -4.5, height],
  [along, 4.5, height],
]
const SIGNAL: Tones = ['#f0503a', '#d8321f', '#a02014'],
  BLUE: Tones = ['#3f74c8', '#2458a8', '#1a4282'],
  SILVER: Tones = ['#f4f6f8', '#dfe3e8', '#b4bac4']
const service = (body: Tones, seam: string, band: Tones) => ({
  paint: body,
  seam: [seam, seam, seam] as Tones,
  band,
})

const MINT = paint({ r: '#a4dcc4', m: '#74c0a4', d: '#4a8c74' }),
  SUN = paint({ r: '#ffd35c', m: '#e8b030', d: '#b07a1c' }),
  POPPY = paint({ r: '#ee6a4a', m: '#d2432f', d: '#962a22' }),
  SEA = paint({ r: '#66a8e0', m: '#3f7fc0', d: '#2a5690' }),
  WINE = paint({ r: '#b04a5c', m: '#8c3044', d: '#5e1e2e' }),
  NIGHT = paint({ r: '#5a6274', m: '#3c4250', d: '#23272f' }),
  GREY = paint({ r: '#c8ccd4', m: '#a2a8b2', d: '#6c727e' }),
  WHITE = paint({ r: '#fbfbf8', m: '#e4e4e0', d: '#a9aaa8' }),
  FOREST = paint({ r: '#6c9460', m: '#4a7044', d: '#30502e' }),
  SAND = paint({ r: '#e8d4a4', m: '#ccb47c', d: '#988250' }),
  PETROL = paint({ r: '#4aa0a8', m: '#2c8088', d: '#1e5c64' }),
  SKY = paint({ r: '#a8d4ec', m: '#7cb8dc', d: '#4e88ac' }),
  ORANGE = paint({ r: '#ffa860', m: '#ec7c30', d: '#a8501a' })

/** One more model of car; `drive` is how it drives other than the small one. */
const car = (
  shape: Shape,
  drive: Partial<Drive>,
  colours: Record<string, Tones>[],
  look = (driven: boolean) => build(shape, driven),
) => ({
  size: sized(shape, drive),
  empty: look(false),
  driven: [look(true)],
  towable: true as const,
  colours,
})

/** How motorhomes drive. */
const MOTORHOME = { speed: 145, offroad: 65, power: 75, radius: 44 }

const harvest = (
  steps: number,
  model: NonNullable<Kind['harvest']>['model'],
) => {
  const empty = model(0)
  return { empty, driven: [empty], harvest: { steps, model } }
}

/** Lorries have rims of steel. */
const lorry = (r: string, m: string, d: string) =>
  farm(r, m, d, ['#eef0f4', '#c4c8d0', '#9a9fa9'])
const LORRIES = {
  red: lorry('#ee6a4a', '#d2342c', '#9c221f'),
  blue: lorry('#66a8e0', '#3f7fc0', '#2a5690'),
  green: lorry('#7ec46a', '#4f9a44', '#356f30'),
  orange: lorry('#ffb64a', '#f0921e', '#b0640f'),
  yellow: lorry('#ffe07a', '#f2c233', '#b88a1c'),
  white: lorry('#ffffff', '#ecece4', '#bfc3c4'),
}
const semi = (model: Model, colours: Record<string, Tones>[]) => ({
  size: SEMI,
  empty: model,
  driven: [model],
  coupled: coupled(model),
  colours,
})

type Stable = NonNullable<Kind['horses']>
const stable = (room: number, model: Stable['model']) => {
  const empty = model([], false)
  return { empty, driven: [empty], horses: { room, model } }
}

const carrier = (
  places: number,
  model: (piles: readonly number[]) => Model,
) => {
  const empty = model([])
  return {
    empty,
    driven: [empty],
    piles: { places, model },
    light: 'every' as const,
  }
}
const lifter = (size: Drive, fork: Fork, colours: Record<string, Tones>[]) => ({
  size,
  empty: fork.model(false, 0, -1),
  driven: [fork.model(true, 0, -1)],
  single: true as const,
  fork,
  colours,
})
const BARE = rampTrailer([], false)
/** The model of what is drawn from the side. */
const NOTHING: Model = { length: 1, width: 1, height: 1, at: () => undefined }

const boat = (
  size: Drive,
  look: BoatLook,
  berth: Berth,
  colours: Record<string, Tones>[],
) => ({
  size,
  empty: look.empty,
  driven: look.driven,
  boat: { ...look, berth },
  colours: colours.map((one) => ({ ...BOAT_TONES, ...one })),
})
const boatCarrier = (size: Drive, berth: Berth) => {
  const deck = boatTrailer(berth),
    empty = deck([])
  return {
    size,
    empty,
    driven: [empty],
    deck,
    berth,
    light: berth === 'small' ? ('every' as const) : ('strong' as const),
    colours: [BOAT_TONES],
  }
}

export const KINDS = {
  car: {
    size: { ...CAR, hitch: -22 },
    empty: CAR_MODELS.empty,
    driven: [CAR_MODELS.driven],
    towable: true,
    colours: [
      ...LACK,
      { m: '#e4e4e0', r: '#fbfbf8', d: '#a9aaa8' },
      { m: '#9aa0a8', r: '#c0c5cc', d: '#666c76' },
      { m: '#3c4250', r: '#5a6274', d: '#23272f' },
    ].map(paint),
  },
  tiny: car(
    TINY,
    { speed: 175, offroad: 80, power: 140, radius: 26, hitch: -18 },
    [MINT, SUN, POPPY, WHITE],
  ),
  estate: car(ESTATE, { radius: 38, hitch: -26 }, [SEA, WINE, GREY, NIGHT]),
  saloon: car(SALOON, { speed: 210, offroad: 85, radius: 38, hitch: -26 }, [
    NIGHT,
    GREY,
    WHITE,
    SEA,
  ]),
  // Better on fields than other cars, but no better than a tractor
  offroader: {
    strong: true,
    ...car(OFFROAD, { speed: 180, offroad: 104, power: 120, hitch: -24 }, [
      FOREST,
      SAND,
      NIGHT,
    ]),
  },
  pickup: {
    strong: true,
    ...car(PICKUP, { speed: 185, offroad: 102, radius: 40, hitch: -28 }, [
      POPPY,
      PETROL,
      WHITE,
    ]),
  },
  van: car(
    VAN,
    { speed: 175, offroad: 75, power: 100, radius: 40, hitch: -28 },
    [
      { ...WHITE, band: SEA.paint },
      { ...ORANGE, band: CREAM },
      { ...SEA, band: CREAM },
    ],
  ),
  cabrio: car(
    CABRIO,
    { speed: 215, offroad: 85, power: 145 },
    [POPPY, SKY, WHITE],
    cabrio,
  ),
  sport: car(SPORT, { speed: 260, offroad: 70, power: 200, radius: 36 }, [
    SUN,
    POPPY,
    NIGHT,
  ]),
  classic: car(CLASSIC, { speed: 160, offroad: 80, power: 90, hitch: -23 }, [
    SKY,
    WINE,
    FOREST,
  ]),
  camper: {
    ...car(
      CAMPER,
      { speed: 155, offroad: 75, power: 85, radius: 40, hitch: -27 },
      [ORANGE, PETROL, MINT],
    ),
    living: LIVING.camper,
  },
  // Larger and heavier than cars; no tow truck takes them.
  alcove: {
    size: { ...CAR, length: 57, width: 22, ...MOTORHOME },
    empty: alcove(false),
    driven: [alcove(true)],
    living: LIVING.alcove,
    colours: [
      { ...WHITE, band: ORANGE.paint },
      { ...PETROL, band: PETROL.paint },
    ],
  },
  sleek: {
    size: { ...CAR, length: 56, width: 21, ...MOTORHOME, speed: 160 },
    empty: sleek(false),
    driven: [sleek(true)],
    living: LIVING.sleek,
    colours: [
      { ...NIGHT, band: NIGHT.paint },
      { ...SAND, band: POPPY.paint },
    ],
  },
  liner: {
    size: {
      ...CAR,
      length: 67,
      width: 23,
      ...MOTORHOME,
      speed: 130,
      power: 60,
      radius: 48,
    },
    empty: liner(false),
    driven: [liner(true)],
    living: LIVING.liner,
    colours: [
      { ...WHITE, band: PETROL.paint },
      { ...MINT, band: ORANGE.paint },
    ],
  },
  tractor: {
    size: TRACTOR,
    empty: tractor(false),
    driven: [tractor(true)],
    colours: [
      farm('#6fb04c', '#4a8f3a', '#2f652b', RED),
      farm('#ee6a4a', '#c8402c', '#8f2a20', CREAM),
      farm('#66a8e0', '#3f7fc0', '#2a5690', CREAM),
    ],
  },
  tipper: {
    size: TRAILER,
    ...harvest(STEPS, tipper),
    colours: [
      farm('#6fb04c', '#4a8f3a', '#2f652b', RED),
      farm('#ee6a4a', '#c8402c', '#8f2a20', CREAM),
    ],
  },
  bales: {
    size: TRAILER,
    ...harvest(BALES, bales),
    colours: [farm('#ee6a4a', '#b8372a', '#8f2a20', CREAM)],
  },
  // Horse trailers: a closed one, one of wood without a roof, and a large one.
  horseBox: {
    size: HORSE_BOX,
    ...stable(2, covered),
    light: 'strong',
    colours: [{ ...POPPY, ...COATS }],
  },
  horseCart: {
    size: HORSE_BOX,
    ...stable(2, airy),
    light: 'strong',
    colours: [{ ...FOREST, ...COATS }],
  },
  horseVan: {
    size: HORSE_VAN,
    ...stable(4, large),
    colours: [{ ...SEA, ...COATS }],
  },
  // Carriages: an open one, a covered wagon, and a small one with one horse.
  landau: {
    size: LANDAU,
    ...CARRIAGES.landau,
    colours: [
      { ...FOREST, ...CARRIAGE_TONES },
      { ...WINE, ...CARRIAGE_TONES },
    ],
  },
  prairie: {
    size: PRAIRIE,
    ...CARRIAGES.prairie,
    colours: [{ ...FOREST, ...CARRIAGE_TONES }],
  },
  gig: {
    size: GIG,
    ...CARRIAGES.gig,
    colours: [{ ...SEA, ...CARRIAGE_TONES }],
  },
  // Open trailers for every car: a small one, a large one, and one with a ramp.
  boxTrailer: {
    size: BOX_TRAILER,
    ...carrier(BOX_PLACES.length, boxTrailer),
    colours: [
      {
        ...paint({ r: '#e4e7ec', m: '#b9bfc9', d: '#878e9a' }),
        ...GOODS_TONES,
      },
    ],
  },
  flatTrailer: {
    size: FLAT_TRAILER,
    ...carrier(FLAT_PLACES.length, flatTrailer),
    colours: [{ ...FOREST, ...GOODS_TONES, ...LOADED_TONES }],
  },
  rampTrailer: {
    size: RAMP_TRAILER,
    empty: BARE,
    driven: [BARE],
    deck: rampTrailer,
    light: 'every',
    colours: [POPPY],
  },
  smallBoatTrailer: boatCarrier(SMALL_BOAT_TRAILER, 'small'),
  largeBoatTrailer: boatCarrier(LARGE_BOAT_TRAILER, 'large'),
  pedalo: boat(PEDALO, BOATS.pedalo, 'small', [
    {},
    {
      float: ['#ee8a6a', '#d9573f', '#9c3526'],
      trim: ['#fff6e2', '#f0e2c0', '#c8b48a'],
    },
    {
      float: ['#8fd4b8', '#56b08c', '#37795f'],
      trim: ['#ffe07a', '#f0bc30', '#b88618'],
    },
  ]),
  swan: boat(SWAN, BOATS.swan, 'large', [{}]),
  motorboat: boat(MOTORBOAT, BOATS.motorboat, 'large', [POPPY, SEA, NIGHT]),
  rowboat: boat(ROWBOAT, BOATS.rowboat, 'small', [MINT, WINE]),
  sailboat: boat(SAILBOAT, BOATS.sailboat, 'large', [SEA, WINE]),
  dinghy: boat(DINGHY, BOATS.dinghy, 'small', [ORANGE, GREY]),
  combine: {
    size: COMBINE,
    ...COMBINE_MODELS,
    up: COMBINE_MODELS.driven[0],
    work: { job: 'reap', at: 24, wide: 36 },
    colours: [
      farm('#ee6a4a', '#c8402c', '#8f2a20', CREAM),
      farm('#6fb04c', '#4a8f3a', '#2f652b', CREAM),
    ],
  },
  plough: {
    size: PLOUGH,
    empty: plough,
    driven: [plough],
    up: ploughUp,
    work: { job: 'plough', at: -6, wide: 20 },
    colours: [farm('#ee6a4a', '#c8402c', '#8f2a20', CREAM)],
  },
  harrow: {
    size: HARROW,
    empty: harrow,
    driven: [harrow],
    up: harrowUp,
    work: { job: 'harrow', at: -12, wide: 36 },
    colours: [farm('#66a8e0', '#3f7fc0', '#2a5690', CREAM)],
  },
  drill: {
    size: DRILL,
    empty: drill,
    driven: [drill],
    up: drillUp,
    work: { job: 'sow', at: -9, wide: 30 },
    colours: [farm('#6fb04c', '#4a8f3a', '#2f652b', RED)],
  },
  sprayer: {
    size: SPRAYER,
    wide: SPRAYER_WIDE,
    empty: sprayerFolded,
    driven: [sprayerOn],
    up: sprayerFolded,
    rest: sprayer,
    work: { job: 'spray', at: -24, wide: 130 },
    colours: [farm('#6fb04c', '#4a8f3a', '#2f652b', YELLOW)],
  },
  slurry: {
    size: SLURRY,
    wide: SLURRY_WIDE,
    empty: slurryFolded,
    driven: [slurry],
    up: slurryFolded,
    work: { job: 'slurry', at: -33, wide: 44 },
    colours: [farm('#6fb04c', '#4a8f3a', '#2f652b', YELLOW)],
  },
  spreader: {
    size: SPREADER,
    empty: spreader,
    driven: [spreader],
    work: { job: 'dung', at: -30, wide: 60 },
    colours: [farm('#ffa860', '#e87a2c', '#a8501a', CREAM)],
  },
  mower: {
    size: MOWER,
    wide: MOWER_WIDE,
    empty: mowerFolded,
    driven: [mower],
    up: mowerFolded,
    work: { job: 'mow', at: -3, wide: 80 },
    colours: [farm('#ee6a4a', '#c8402c', '#8f2a20', CREAM)],
  },
  rake: {
    size: RAKE,
    wide: RAKE_WIDE,
    empty: rakeFolded,
    driven: [rake],
    up: rakeFolded,
    work: { job: 'rake', at: -4, wide: 70 },
    colours: [farm('#ffe07a', '#f0bc30', '#b88618', CREAM)],
  },
  baler: {
    size: BALER,
    empty: baler,
    driven: [baler],
    work: { job: 'bale', at: 10, wide: 24 },
    colours: [farm('#ee6a4a', '#c8402c', '#8f2a20', CREAM)],
  },
  wagon: {
    size: WAGON,
    ...harvest(STEPS, wagon),
    work: { job: 'gather', at: 20, wide: 22 },
    colours: [farm('#6fb04c', '#4a8f3a', '#2f652b', RED)],
  },
  giant: {
    size: GIANT,
    empty: giant(false),
    driven: [giant(true)],
    colours: [farm('#6fb04c', '#4a8f3a', '#2f652b', YELLOW)],
  },
  chopper: {
    size: CHOPPER,
    empty: chopper(false),
    driven: [chopper(true)],
    up: chopper(true, 5),
    work: { job: 'chop', at: 24, wide: 46 },
    colours: [farm('#6fb04c', '#4a8f3a', '#2f652b', YELLOW)],
  },
  beet: {
    size: BEET,
    empty: beet(false),
    driven: [beet(true)],
    up: beet(true, 5),
    work: { job: 'lift', at: 38, wide: 36 },
    colours: [farm('#ee6a4a', '#c8402c', '#8f2a20', CREAM)],
  },
  telehandler: lifter(TELEHANDLER, TELE_FORK, [
    farm('#ffe07a', '#f0bc30', '#b88618', CREAM),
  ]),
  bus: {
    size: BUS,
    empty: bus(false),
    driven: [bus(true)],
    colours: [
      { ...paint({ r: '#ee6a4a', m: '#d2342c', d: '#9c221f' }), band: CREAM },
      {
        ...paint({ r: '#fff3dc', m: '#ead9b0', d: '#bfa97c' }),
        band: ['#6fb04c', '#4a8f3a', '#2f652b'],
      },
    ],
  },
  fire: {
    size: FIRE,
    empty: fireEngine(false),
    driven: [fireEngine(true)],
    blue: FLASHES,
    beacons: BEACONS,
    colours: [paint({ r: '#f0533c', m: '#cc2a22', d: '#8f1a18' })],
  },
  tow: {
    size: TOW,
    empty: towTruck(false),
    driven: [towTruck(true)],
    bed: true,
    colours: [farm('#ffc24a', '#f09a1c', '#b46c10', RED)],
  },
  lorry: {
    size: LORRY,
    empty: boxLorry(false),
    driven: [boxLorry(true)],
    colours: [LORRIES.blue, LORRIES.red, LORRIES.green],
  },
  dumper: {
    size: DUMPER,
    empty: dumper(false),
    driven: [dumper(true)],
    tips: dumper,
    colours: [LORRIES.orange, LORRIES.yellow],
  },
  unit: {
    size: UNIT,
    empty: unit(false),
    driven: [unit(true)],
    split: { cab: unitCab, frame: unitFrame },
    colours: [LORRIES.blue, LORRIES.red, LORRIES.green, LORRIES.white],
  },
  curtain: semi(curtain, [LORRIES.blue, LORRIES.orange]),
  container: semi(container, [LORRIES.red, LORRIES.blue]),
  tank: semi(tank, [LORRIES.green]),
  timber: semi(timber, [LORRIES.green]),
  kart: {
    size: KART,
    stows: true,
    empty: kart(false),
    driven: [kart(true)],
    single: true,
    towable: true,
    colours: [
      paint({ r: '#66a8e0', m: '#3f7fc0', d: '#2a5690' }),
      paint({ r: '#ffffff', m: '#f0eee8', d: '#c8c6c0' }),
      paint({ r: '#ee6a4a', m: '#d2342c', d: '#9c221f' }),
    ],
  },
  bicycle: {
    size: BICYCLE,
    stows: true,
    empty: bicycle,
    driven: riding,
    open: true,
    colours: LACK.map(paint),
  },
  skateboard: {
    size: SKATEBOARD,
    stows: true,
    empty: skateboard,
    driven: skating,
    jump: jumping,
    open: true,
    colours: LACK.map(paint),
  },
  skates: {
    size: SKATES,
    empty: skates,
    driven: gliding,
    jump: hopping,
    open: true,
    colours: LACK.map(paint),
  },
  police: {
    size: POLICE,
    empty: policeCar(false),
    driven: [policeCar(true)],
    towable: true,
    blue: FLASHES,
    beacons: pair(-2, 18),
    colours: [service(SILVER, '#9aa2ae', BLUE)],
  },
  policeVan: {
    size: POLICE_VAN,
    empty: policeVan(false),
    driven: [policeVan(true)],
    blue: FLASHES,
    beacons: pair(7, 22),
    colours: [service(SILVER, '#9aa2ae', BLUE)],
  },
  ambulance: {
    size: AMBULANCE,
    empty: ambulance(false),
    driven: [ambulance(true)],
    blue: FLASHES,
    beacons: pair(10, 26),
    colours: [service(['#ffffff', '#f0eee8', '#c8c6c0'], '#a8a6a0', SIGNAL)],
  },
  doctor: {
    size: DOCTOR,
    empty: doctorCar(false),
    driven: [doctorCar(true)],
    blue: FLASHES,
    beacons: pair(-1, 21),
    colours: [service(['#fff06a', '#f4d828', '#c0a41a'], '#b09412', SIGNAL)],
  },
  policeHelicopter: {
    size: HELICOPTER,
    empty: helicopter(false, 'POLIZEI'),
    driven: [helicopter(true, 'POLIZEI')],
    flies: COPTER,
    colours: [
      {
        ...service(['#5a8ad8', '#2f62b4', '#214a8c'], '#214a8c', SILVER),
        white: ['#2458a8', '#2458a8', '#1a4282'],
      },
    ],
  },
  rescueHelicopter: {
    size: HELICOPTER,
    empty: helicopter(false, 'NOTARZT'),
    driven: [helicopter(true, 'NOTARZT')],
    flies: COPTER,
    colours: [service(['#ffe566', '#f6cf24', '#c49e16'], '#b09412', SIGNAL)],
  },
  gritter: {
    size: GRITTER,
    empty: gritter(false, false),
    driven: [gritter(false)],
    snow: { model: gritter(true), blade: BLADE.truck, disc: -36 },
    amber: [22, 25],
    colours: [SERVICE],
  },
  smallGritter: {
    size: SMALL_GRITTER,
    empty: smallGritter(false, false),
    driven: [smallGritter(false)],
    snow: { model: smallGritter(true), blade: BLADE.tractor, disc: -27 },
    amber: [-6, 29],
    colours: [SERVICE],
  },
  sweeper: {
    size: SWEEPER,
    ...SWEEPERS,
    amber: SWEEPER_LIGHTS,
    colours: [SWEEPER_TONES],
  },
  smallSweeper: {
    size: SMALL_SWEEPER,
    ...SMALL_SWEEPERS,
    amber: SMALL_SWEEPER_LIGHTS,
    colours: [SWEEPER_TONES],
  },
  parcelVan: {
    size: PARCEL_VAN,
    empty: parcelVan.empty,
    driven: [parcelVan.driven],
    colours: [VAN_TONES],
  },
  garbage: {
    size: GARBAGE,
    empty: garbageTruck.empty,
    driven: [garbageTruck.driven],
    colours: [GARBAGE_TONES],
  },
  cleaner: {
    size: CLEANER,
    empty: cleaner.empty,
    driven: [cleaner.driven],
    amber: CLEANER_LIGHT,
    colours: [CLEANER_TONES],
  },
  postBike: {
    size: POST_BIKE,
    ...postBike,
    open: true,
    colours: [BIKE_TONES],
  },
  iceskates: {
    size: ICESKATES,
    empty: iceskates,
    driven: [iceskates],
    jump: [iceskates],
    figure: skater,
    open: true,
    colours: LACK.map(paint),
  },
  taxi: {
    size: TAXI_SIZE,
    empty: taxiCar(false),
    driven: [taxiCar(true)],
    towable: true,
    colours: [IVORY],
  },
  taxiVan: {
    size: TAXI_VAN_SIZE,
    empty: taxiVan(false),
    driven: [taxiVan(true)],
    towable: true,
    colours: [IVORY],
  },
  scooter: {
    size: SCOOTER,
    empty: scooter,
    driven: [scooting],
    open: true,
    single: true,
    colours: [SCOOTER_TONES],
  },
  sled: {
    size: SLED,
    empty: sled,
    driven: sledding,
    open: true,
    colours: [POPPY],
  },
  barrow: {
    size: BARROW,
    empty: barrow([], false),
    driven: [barrow([], false)],
    pushed: { model: barrow, passenger, bare: barrow([], true) },
    colours: BARROW_COLOURS,
  },
  forklift: {
    ...lifter(FORKLIFT, SMALL_FORK, [
      farm('#ffb64a', '#f0921e', '#b0640f', CREAM),
      farm('#66a8e0', '#3f7fc0', '#2a5690', CREAM),
    ]),
    open: true,
  },
  heavyForklift: lifter(HEAVY_FORKLIFT, HEAVY_FORK, [
    farm('#ee6a4a', '#d2342c', '#9c221f', CREAM),
  ]),
  palletJack: {
    ...lifter(PALLET_JACK, JACK_FORK, [
      farm('#7ec46a', '#4f9a44', '#356f30', CREAM),
    ]),
    walked: JACK_GRIPS,
  },
  sleigh: {
    size: SLEIGH,
    empty: NOTHING,
    driven: [NOTHING],
    single: true,
    flies: SLEIGH_CRAFT,
    drawn: true,
    colours: [{}],
  },
} satisfies Record<string, Kind>

export type KindName = keyof typeof KINDS
