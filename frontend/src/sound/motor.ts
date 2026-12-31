import type { KindName } from '../vehicles/kinds'

interface Sort {
  /** Strokes per second when it stands and at full speed. */
  idle: number
  full: number
  /** How hard the single strokes can be heard, from 0 to 1. */
  beat: number
  volume: number
  dull: number
  /** The noise of the wheels, or of the combine's drum. */
  roll: number
  rollAt: number
}

const CAR: Sort = {
  idle: 42,
  full: 125,
  beat: 0.15,
  volume: 0.13,
  dull: 520,
  roll: 0.05,
  rollAt: 700,
}
const VAN: Sort = { ...CAR, idle: 32, full: 100, beat: 0.3, volume: 0.15 }
/** The blades beat the air, a dozen times a second. */
const ROTOR: Sort = {
  idle: 9,
  full: 15,
  beat: 0.95,
  volume: 0.24,
  dull: 380,
  roll: 0.2,
  rollAt: 900,
}

/** Without an engine only the water is heard. */
const WATER: Sort = {
  idle: 1,
  full: 1,
  beat: 0,
  volume: 0,
  dull: 100,
  roll: 0.18,
  rollAt: 480,
}

/** What runs or rolls. A bicycle only ticks, see Ears. */
const SORTS: Partial<Record<KindName, Sort>> = {
  car: CAR,
  tiny: { ...CAR, idle: 48, full: 140, volume: 0.11 },
  estate: CAR,
  saloon: CAR,
  offroader: VAN,
  pickup: VAN,
  van: VAN,
  cabrio: CAR,
  sport: { ...CAR, idle: 36, full: 165, beat: 0.22, volume: 0.17, dull: 760 },
  classic: { ...CAR, idle: 26, full: 90, beat: 0.45 },
  camper: { ...VAN, beat: 0.4 },
  alcove: { ...VAN, beat: 0.4 },
  sleek: VAN,
  liner: { ...VAN, idle: 26, full: 82 },
  police: CAR,
  doctor: CAR,
  policeVan: VAN,
  ambulance: VAN,
  policeHelicopter: ROTOR,
  rescueHelicopter: ROTOR,
  tractor: {
    idle: 15,
    full: 34,
    beat: 0.8,
    volume: 0.18,
    dull: 620,
    roll: 0.05,
    rollAt: 420,
  },
  combine: {
    idle: 19,
    full: 36,
    beat: 0.6,
    volume: 0.17,
    dull: 560,
    roll: 0.14,
    rollAt: 900,
  },
  giant: {
    idle: 13,
    full: 30,
    beat: 0.8,
    volume: 0.2,
    dull: 520,
    roll: 0.06,
    rollAt: 360,
  },
  chopper: {
    idle: 20,
    full: 38,
    beat: 0.55,
    volume: 0.18,
    dull: 640,
    roll: 0.16,
    rollAt: 1300,
  },
  beet: {
    idle: 17,
    full: 32,
    beat: 0.65,
    volume: 0.18,
    dull: 520,
    roll: 0.12,
    rollAt: 600,
  },
  telehandler: {
    idle: 20,
    full: 44,
    beat: 0.7,
    volume: 0.16,
    dull: 680,
    roll: 0.05,
    rollAt: 480,
  },
  bus: {
    idle: 24,
    full: 70,
    beat: 0.4,
    volume: 0.16,
    dull: 480,
    roll: 0.07,
    rollAt: 520,
  },
  fire: {
    idle: 26,
    full: 88,
    beat: 0.4,
    volume: 0.17,
    dull: 560,
    roll: 0.07,
    rollAt: 560,
  },
  gritter: {
    idle: 24,
    full: 76,
    beat: 0.45,
    volume: 0.18,
    dull: 520,
    roll: 0.14,
    rollAt: 700,
  },
  smallGritter: {
    idle: 19,
    full: 46,
    beat: 0.6,
    volume: 0.16,
    dull: 560,
    roll: 0.12,
    rollAt: 700,
  },
  // The brushes are louder than the engine.
  sweeper: {
    idle: 22,
    full: 54,
    beat: 0.45,
    volume: 0.14,
    dull: 620,
    roll: 0.26,
    rollAt: 1500,
  },
  // Nothing of it is heard but the bell and the wheel.
  postBike: {
    idle: 1,
    full: 1,
    beat: 0,
    volume: 0,
    dull: 100,
    roll: 0,
    rollAt: 1100,
  },
  tow: {
    idle: 24,
    full: 80,
    beat: 0.45,
    volume: 0.16,
    dull: 540,
    roll: 0.06,
    rollAt: 540,
  },
  // Its small engine runs fast and is loud.
  kart: {
    idle: 58,
    full: 210,
    beat: 0.3,
    volume: 0.11,
    dull: 1100,
    roll: 0.04,
    rollAt: 900,
  },
  motorboat: {
    idle: 24,
    full: 105,
    beat: 0.35,
    volume: 0.15,
    dull: 480,
    roll: 0.2,
    rollAt: 520,
  },
  dinghy: {
    idle: 34,
    full: 130,
    beat: 0.35,
    volume: 0.1,
    dull: 700,
    roll: 0.14,
    rollAt: 520,
  },
  pedalo: WATER,
  swan: WATER,
  rowboat: WATER,
  sailboat: WATER,
  skateboard: {
    idle: 1,
    full: 1,
    beat: 0,
    volume: 0,
    dull: 100,
    roll: 0.3,
    rollAt: 1100,
  },
  // The blades hiss over the ice.
  iceskates: {
    idle: 1,
    full: 1,
    beat: 0,
    volume: 0,
    dull: 100,
    roll: 0.14,
    rollAt: 3200,
  },
  skates: {
    idle: 1,
    full: 1,
    beat: 0,
    volume: 0,
    dull: 100,
    roll: 0.2,
    rollAt: 1500,
  },
}

/** The engine and wheels of the vehicle that the player drives. */
export class Motor {
  private readonly ctx: BaseAudioContext
  private readonly low: OscillatorNode
  private readonly high: OscillatorNode
  private readonly stroke: OscillatorNode
  private readonly shake: GainNode
  private readonly strokes: GainNode
  private readonly dull: BiquadFilterNode
  private readonly volume: GainNode
  private readonly rolling: GainNode
  private readonly wheels: BiquadFilterNode

  constructor(ctx: BaseAudioContext, to: AudioNode, noise: AudioBuffer) {
    this.ctx = ctx
    const osc = (type: OscillatorType) => {
        const o = ctx.createOscillator()
        o.type = type
        o.start()
        return o
      },
      gain = (value: number) => {
        const g = ctx.createGain()
        g.gain.value = value
        return g
      }
    this.low = osc('sawtooth')
    this.high = osc('square')
    this.stroke = osc('sine')
    this.shake = gain(0)
    this.strokes = gain(1)
    this.volume = gain(0)
    this.dull = ctx.createBiquadFilter()
    this.low.connect(this.dull)
    this.high.connect(gain(0.35)).connect(this.dull)
    this.dull.connect(this.strokes).connect(this.volume).connect(to)
    this.stroke.connect(this.shake).connect(this.strokes.gain)

    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    source.start()
    this.wheels = ctx.createBiquadFilter()
    this.wheels.type = 'bandpass'
    this.rolling = gain(0)
    source.connect(this.wheels).connect(this.rolling).connect(to)
  }

  /** `pace` is the share of the top speed; null switches it off. */
  run(kind: KindName | null, pace: number) {
    const sort = kind && SORTS[kind],
      now = this.ctx.currentTime,
      glide = (param: AudioParam, value: number) =>
        param.setTargetAtTime(value, now, 0.07)
    if (!sort) {
      glide(this.volume.gain, 0)
      glide(this.rolling.gain, 0)
      return
    }
    const strokes = sort.idle + (sort.full - sort.idle) * pace,
      // Strokes that slow are heard one by one; the tone lies above them.
      pitch = strokes < 40 ? strokes * 3 : strokes
    glide(this.low.frequency, pitch)
    glide(this.high.frequency, pitch * 1.5)
    glide(this.stroke.frequency, strokes < 40 ? strokes : strokes / 2)
    glide(this.shake.gain, sort.beat * (1 - pace * 0.4))
    glide(this.dull.frequency, sort.dull * (1 + pace))
    glide(this.volume.gain, sort.volume * (0.7 + pace * 0.3))
    glide(this.wheels.frequency, sort.rollAt * (0.7 + pace * 0.5))
    glide(this.rolling.gain, sort.roll * pace)
  }
}
