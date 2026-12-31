import type { Job } from '../farm/fields'
import { LACK } from '../map/art'
import { BICYCLE, bicycle, riding } from './bicycle'
import { BUS, bus } from './bus'
import { CAR, CAR_MODELS } from './car'
import { COMBINE, COMBINE_MODELS } from './combine'
import type { Drive } from './drive'
import {
  BEET,
  beet,
  CHOPPER,
  chopper,
  GIANT,
  giant,
  TELEHANDLER,
  telehandler,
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
import { BEACONS, FIRE, fireEngine, FLASHES } from './fire'
import { KART, kart } from './kart'
import type { Model, Tones } from './model'
import { HELICOPTER, helicopter } from './helicopter'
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
import { jumping, SKATEBOARD, skateboard, skating } from './skateboard'
import { TOW, towTruck } from './towtruck'
import { TRACTOR, tractor } from './tractor'
import { bales, tipper, TRAILER } from './trailer'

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
  /** Several pictures are shown in turn while it moves. */
  driven: Model[]
  /** The player sits or stands on it, not in it. */
  open?: true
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
  /** It has a rotor and can fly. */
  flies?: true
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

export const KINDS = {
  car: {
    size: CAR,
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
    empty: tipper,
    driven: [tipper],
    colours: [
      farm('#6fb04c', '#4a8f3a', '#2f652b', RED),
      farm('#ee6a4a', '#c8402c', '#8f2a20', CREAM),
    ],
  },
  bales: {
    size: TRAILER,
    empty: bales,
    driven: [bales],
    colours: [farm('#ee6a4a', '#b8372a', '#8f2a20', CREAM)],
  },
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
    empty: wagon,
    driven: [wagon],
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
  telehandler: {
    size: TELEHANDLER,
    empty: telehandler(false),
    driven: [telehandler(true)],
    colours: [farm('#ffe07a', '#f0bc30', '#b88618', CREAM)],
  },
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
  kart: {
    size: KART,
    empty: kart(false),
    driven: [kart(true)],
    towable: true,
    colours: [
      paint({ r: '#66a8e0', m: '#3f7fc0', d: '#2a5690' }),
      paint({ r: '#ffffff', m: '#f0eee8', d: '#c8c6c0' }),
      paint({ r: '#ee6a4a', m: '#d2342c', d: '#9c221f' }),
    ],
  },
  bicycle: {
    size: BICYCLE,
    empty: bicycle,
    driven: riding,
    open: true,
    colours: LACK.map(paint),
  },
  skateboard: {
    size: SKATEBOARD,
    empty: skateboard,
    driven: skating,
    jump: jumping,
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
    flies: true,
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
    flies: true,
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
  parcelVan: {
    size: PARCEL_VAN,
    empty: parcelVan.empty,
    driven: [parcelVan.driven],
    colours: [VAN_TONES],
  },
  postBike: {
    size: POST_BIKE,
    ...postBike,
    open: true,
    colours: [BIKE_TONES],
  },
} satisfies Record<string, Kind>

export type KindName = keyof typeof KINDS
