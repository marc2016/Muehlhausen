import { LACK } from '../map/art'
import { BICYCLE, bicycle, riding } from './bicycle'
import { BUS, bus } from './bus'
import { CAR, CAR_MODELS } from './car'
import { COMBINE, COMBINE_MODELS } from './combine'
import type { Drive } from './drive'
import { FIRE, fireEngine, FLASHES } from './fire'
import type { Model, Tones } from './model'
import { jumping, SKATEBOARD, skateboard, skating } from './skateboard'
import { TRACTOR, tractor } from './tractor'
import { bales, tipper, TRAILER } from './trailer'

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
  /** The tones of its blue lights, which flash in turn; the last are off. */
  blue?: Record<string, Tones>[]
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
  CREAM: Tones = ['#fff3dc', '#ead9b0', '#bfa97c']

export const KINDS = {
  car: {
    size: CAR,
    empty: CAR_MODELS.empty,
    driven: [CAR_MODELS.driven],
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
    colours: [
      farm('#ee6a4a', '#c8402c', '#8f2a20', CREAM),
      farm('#6fb04c', '#4a8f3a', '#2f652b', CREAM),
    ],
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
    colours: [paint({ r: '#f0533c', m: '#cc2a22', d: '#8f1a18' })],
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
} satisfies Record<string, Kind>

export type KindName = keyof typeof KINDS
