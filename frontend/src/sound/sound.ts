import type { FeastTune } from '../feasts/tunes'
import type { Moment } from '../map/calendar'
import type { KindName } from '../vehicles/kinds'
import { type Effect, EFFECTS } from './effects'
import { type Going, Motor } from './motor'
import { Music } from './music'
import { makeNoise } from './synth'
import { timeOfDay } from './tunes'

/** What the player wants to hear. */
export type Mode = 'all' | 'effects' | 'off'
export const MODES: readonly Mode[] = ['all', 'effects', 'off']

const KEY = 'muehlhausen.sound'
const MUSIC = 0.42
const EFFECT = 0.8
/** Seconds until most of a change of the volume of the music is done. */
const SWELL = 1.2
/** The same effect starts again only after so many seconds. */
const AGAIN = 0.05

/** So many vehicles near the player are heard at once, besides the own one. */
export const VOICES = 4

/** A vehicle that somebody else drives. */
export interface Passing {
  /** Always the same for the same vehicle. */
  who: object
  kind: KindName
  pace: number
  volume: number
  pan: number
}

/** The engine of a passing vehicle, with its place between left and right. */
interface Voice {
  who: object | null
  motor: Motor
  gain: GainNode
  side: StereoPannerNode
}

interface Running {
  ctx: AudioContext
  effects: GainNode
  loud: GainNode
  noise: AudioBuffer
  motor: Motor
  voices: Voice[]
  stream: GainNode
  rain: GainNode
  train: GainNode
  music: Music
}

function recall(): Mode {
  try {
    const mode = localStorage.getItem(KEY) as Mode
    return MODES.includes(mode) ? mode : 'all'
  } catch {
    return 'all'
  }
}

/** Everything that can be heard. It is silent until the browser allows sound. */
export class Sound {
  mode: Mode = 'all'
  private moment: (() => Moment) | null = null
  /** How loud the music is where the player is, from 0 to 1. */
  private share = 1
  private running: Running | null = null
  private readonly last = new Map<Effect, number>()
  /** What should be heard now, also while it is silent. */
  private engine: { kind: KindName | null; pace: number; going?: Going } = {
    kind: null,
    pace: 0,
  }
  /** What is played at the feast where the player is, instead of the other music. */
  feast: FeastTune | null = null
  private water = 0
  private drops = 0
  private rails = 0

  /** Asks for sound at once and, where the browser refuses, again at every tap and key. */
  listen() {
    this.mode = recall()
    // iPhones also stop the sound during a call, so every tap may wake it.
    for (const event of ['pointerup', 'touchend', 'keydown', 'click'])
      addEventListener(event, () => this.wake(), { capture: true })
    document.addEventListener('visibilitychange', () => this.wake())
    setInterval(() => this.playMusic(), 150)
    this.wake()
  }

  /** The next of the three modes. */
  toggle(): Mode {
    return this.choose(MODES[(MODES.indexOf(this.mode) + 1) % MODES.length])
  }

  choose(mode: Mode): Mode {
    this.mode = mode
    if (mode === 'off') this.hush()
    try {
      localStorage.setItem(KEY, this.mode)
    } catch {
      // The choice then lasts until the page is closed.
    }
    this.wake()
    return this.mode
  }

  /** The music belongs to the season and the time of day, which go on inside houses too. */
  play(moment: () => Moment, share = 1) {
    this.moment = moment
    this.share = share
    this.level(SWELL)
  }

  /** Whether music plays, which the browser may still refuse. */
  get musical() {
    return this.mode === 'all' && !!this.heard
  }

  private level(seconds: number) {
    const r = this.running
    r?.loud.gain.setTargetAtTime(
      this.mode === 'all' ? MUSIC * this.share : 0,
      r.ctx.currentTime,
      seconds,
    )
  }

  /** `pan` goes from -1 on the left to 1 on the right. */
  effect(name: Effect, volume = 1, pan = 0) {
    const r = this.heard
    if (!r || volume <= 0.01) return
    const at = r.ctx.currentTime
    if (at - (this.last.get(name) ?? -1) < AGAIN) return
    this.last.set(name, at)
    const gain = r.ctx.createGain(),
      side = r.ctx.createStereoPanner()
    gain.gain.value = volume
    side.pan.value = Math.max(-1, Math.min(1, pan))
    gain.connect(side).connect(r.effects)
    EFFECTS[name]({ ctx: r.ctx, to: gain, at: at + 0.005, noise: r.noise })
  }

  /**
   * Says something in German with the voice of the device. A voice that would send the
   * words to a server is not used, so some devices stay silent.
   */
  speak(words: string, volume = 1) {
    if (!this.heard || volume <= 0.05 || !('speechSynthesis' in globalThis))
      return
    const voice = speechSynthesis
      .getVoices()
      .find(({ lang, localService }) => /^de\b/.test(lang) && localService)
    if (!voice) return
    const said = new SpeechSynthesisUtterance(words)
    said.voice = voice
    said.lang = voice.lang
    said.volume = Math.min(1, volume) * 0.6
    said.rate = 0.95
    speechSynthesis.cancel()
    speechSynthesis.speak(said)
  }
  /** Browsers only look for their voices once they are asked for them. */
  prepare() {
    if ('speechSynthesis' in globalThis) speechSynthesis.getVoices()
  }
  /** Breaks off what is being said. */
  hush() {
    if ('speechSynthesis' in globalThis) speechSynthesis.cancel()
  }

  motor(kind: KindName | null, pace = 0, going?: Going) {
    if (!kind && !this.engine.kind) return
    this.engine = { kind, pace: Math.min(1, pace), going }
    this.heard?.motor.run(kind, this.engine.pace, going)
  }

  /** The vehicles that pass by, the loudest first. */
  passing(list: readonly Passing[]) {
    const r = this.heard
    if (!r) return
    const now = r.ctx.currentTime,
      near = list.slice(0, VOICES),
      { voices } = r
    for (const v of voices)
      if (v.who && !near.some(({ who }) => who === v.who)) {
        v.who = null
        v.gain.gain.setTargetAtTime(0, now, 0.1)
        v.motor.run(null, 0)
      }
    for (const { who, kind, pace, volume, pan } of near) {
      let v = voices.find((one) => one.who === who)
      if (!v) {
        // At most `VOICES` are asked for, so one is free or not made yet.
        v = voices.find((one) => !one.who)
        if (!v) voices.push((v = this.voice(r)))
        v.who = who
      }
      v.motor.run(kind, Math.min(1, pace))
      v.gain.gain.setTargetAtTime(volume, now, 0.1)
      v.side.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), now, 0.1)
    }
  }

  private voice({ ctx, effects, noise }: Running): Voice {
    const gain = ctx.createGain(),
      side = ctx.createStereoPanner()
    gain.gain.value = 0
    gain.connect(side).connect(effects)
    return { who: null, motor: new Motor(ctx, gain, noise), gain, side }
  }

  /** The murmur of water, from 0 to 1. */
  stream(volume: number) {
    this.water = volume
    const r = this.heard
    r?.stream.gain.setTargetAtTime(volume * 0.3, r.ctx.currentTime, 0.3)
  }

  /** The patter of rain, from 0 to 1. */
  rain(volume: number) {
    if (!volume && !this.drops) return
    this.drops = volume
    const r = this.heard
    r?.rain.gain.setTargetAtTime(volume * 0.22, r.ctx.currentTime, 0.4)
  }

  /** The rolling of a train, from 0 to 1. */
  train(volume: number) {
    if (!volume && !this.rails) return
    this.rails = volume
    const r = this.heard
    r?.train.gain.setTargetAtTime(volume, r.ctx.currentTime, 0.1)
  }

  /** Nothing is made while nobody could hear it, or it would all come at once. */
  private get heard() {
    const { running, mode } = this
    return running && mode !== 'off' && running.ctx.state === 'running'
      ? running
      : null
  }

  private wake() {
    const silent = this.mode === 'off' || document.hidden
    if (!this.running) {
      if (silent) return
      try {
        this.running = this.start()
      } catch {
        // This browser has no sound; the game goes on without.
        return
      }
    }
    const { ctx } = this.running
    this.level(0.05)
    void (silent ? ctx.suspend() : ctx.resume().then(() => this.catchUp()))
      // Before the first tap the browser refuses; the next one tries again.
      .catch(() => {})
  }

  /** What changed during the silence, such as getting out of a car. */
  private catchUp() {
    const { kind, pace, going } = this.engine
    this.heard?.motor.run(kind, pace, going)
    this.stream(this.water)
    const r = this.heard
    r?.train.gain.setTargetAtTime(this.rails, r.ctx.currentTime, 0.1)
    this.rain(this.drops)
  }

  private playMusic() {
    const { heard, moment } = this
    if (!heard) return
    if (this.mode !== 'all' || !moment) return heard.music.stop()
    const { season, time } = moment()
    heard.music.update(season, timeOfDay(time), this.feast)
  }

  private start(): Running {
    const ctx = new AudioContext(),
      noise = makeNoise(ctx),
      limit = ctx.createDynamicsCompressor(),
      effects = ctx.createGain(),
      loud = ctx.createGain(),
      stream = ctx.createGain(),
      rain = ctx.createGain(),
      train = ctx.createGain()
    limit.threshold.value = -12
    limit.connect(ctx.destination)
    effects.gain.value = EFFECT
    effects.connect(limit)
    loud.gain.value = 0
    loud.connect(limit)
    stream.gain.value = 0
    stream.connect(effects)
    murmur(ctx, stream, noise)
    rain.gain.value = 0
    rain.connect(effects)
    patter(ctx, rain, noise)
    train.gain.value = 0
    train.connect(effects)
    rolling(ctx, train, noise)
    return {
      ctx,
      effects,
      loud,
      noise,
      stream,
      rain,
      train,
      motor: new Motor(ctx, effects, noise),
      voices: [],
      music: new Music(ctx, loud),
    }
  }
}

/** Water: two bands of noise that swell at their own pace. */
export function murmur(
  ctx: BaseAudioContext,
  to: AudioNode,
  noise: AudioBuffer,
) {
  for (const [hertz, sharp, share, pace] of [
    [520, 1.2, 0.8, 0.43],
    [1500, 2.5, 0.5, 0.71],
  ]) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      wave = ctx.createOscillator(),
      swell = ctx.createGain()
    source.buffer = noise
    source.loop = true
    filter.type = 'bandpass'
    filter.frequency.value = hertz
    filter.Q.value = sharp
    gain.gain.value = share
    wave.frequency.value = pace
    swell.gain.value = hertz * 0.25
    wave.connect(swell).connect(filter.frequency)
    source.connect(filter).connect(gain).connect(to)
    // The two bands must not start at the same place of the noise.
    source.start(0, pace)
    wave.start()
  }
}

/** Rain: a bright hiss of many drops and a softer one on roofs and leaves. */
export function patter(
  ctx: BaseAudioContext,
  to: AudioNode,
  noise: AudioBuffer,
) {
  for (const [hertz, share, start] of [
    [4200, 0.5, 0.2],
    [1100, 0.7, 1.1],
  ]) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain()
    source.buffer = noise
    source.loop = true
    filter.type = 'bandpass'
    filter.frequency.value = hertz
    filter.Q.value = 0.5
    gain.gain.value = share
    source.connect(filter).connect(gain).connect(to)
    source.start(0, start)
  }
}

/** Steel wheels: a low rumble and a hiss that beat as they pass the joints. */
export function rolling(
  ctx: BaseAudioContext,
  to: AudioNode,
  noise: AudioBuffer,
) {
  for (const [hertz, sharp, share, beat] of [
    [110, 0.8, 0.9, 0.35],
    [900, 0.9, 0.12, 0.08],
  ]) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      joints = ctx.createOscillator(),
      depth = ctx.createGain()
    source.buffer = noise
    source.loop = true
    filter.type = 'bandpass'
    filter.frequency.value = hertz
    filter.Q.value = sharp
    gain.gain.value = share
    joints.type = 'triangle'
    joints.frequency.value = 3.4
    depth.gain.value = beat
    joints.connect(depth).connect(gain.gain)
    source.connect(filter).connect(gain).connect(to)
    source.start()
    joints.start()
  }
}

/** The one sound of the game. */
export const sound = new Sound()
