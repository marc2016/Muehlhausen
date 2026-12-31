import type { SeasonName } from '../map/art'
import { type Note, notesOf, TUNES } from './tunes'

/** Notes are handed over so many seconds ahead, so that a slow picture does not matter. */
const AHEAD = 0.6
/** Seconds of silence before the first piece, and between two pieces. */
const FIRST = 1.5
const PAUSE = 25

/** Lets an instrument play one note. */
export function playNote(
  ctx: BaseAudioContext,
  to: AudioNode,
  { long, key, voice, volume }: Note,
  at: number,
) {
  const hertz = 440 * 2 ** ((key - 69) / 12),
    gain = ctx.createGain(),
    { gain: level } = gain
  let out: AudioNode = gain,
    end = at + long
  gain.connect(to)
  const osc = (type: OscillatorType, times: number, share: number) => {
      const o = ctx.createOscillator(),
        g = ctx.createGain()
      o.type = type
      o.frequency.value = hertz * times
      g.gain.value = share
      o.connect(g).connect(out)
      return o
    },
    dull = (at: number) => {
      const filter = ctx.createBiquadFilter()
      filter.frequency.value = at
      filter.connect(out)
      out = filter
    },
    /** Struck or plucked: loud at once, then it fades. */
    struck = (loud: number, fade: number) => {
      end = at + fade
      level.setValueAtTime(0.0001, at)
      level.exponentialRampToValueAtTime(loud * volume, at + 0.006)
      level.exponentialRampToValueAtTime(0.0001, end)
    },
    /** Blown: it stays as long as the note. */
    blown = (loud: number, rise: number, fall: number) => {
      end = at + long + fall
      level.setValueAtTime(0, at)
      level.linearRampToValueAtTime(
        loud * volume,
        at + Math.min(rise, long / 2),
      )
      level.setValueAtTime(loud * volume, at + Math.max(long / 2, long - 0.04))
      level.linearRampToValueAtTime(0, end)
    }
  const all: OscillatorNode[] = []
  if (voice === 'flute' || voice === 'reed') {
    if (voice === 'reed') {
      blown(0.12, 0.05, 0.12)
      dull(1300)
      all.push(osc('square', 1, 0.6), osc('triangle', 1, 0.7))
    } else {
      blown(0.2, 0.06, 0.14)
      all.push(osc('triangle', 1, 0.8), osc('sine', 2, 0.15))
    }
    // Long notes start to tremble a little.
    const wave = ctx.createOscillator(),
      depth = ctx.createGain()
    wave.frequency.value = 5
    depth.gain.setValueAtTime(0, at)
    depth.gain.linearRampToValueAtTime(hertz * 0.005, at + 0.5)
    wave.connect(depth)
    for (const o of all) depth.connect(o.frequency)
    all.push(wave)
  } else if (voice === 'bell') {
    struck(0.24, Math.max(1.2, long + 0.8))
    all.push(osc('sine', 1, 0.8), osc('sine', 2, 0.2), osc('sine', 4, 0.12))
  } else if (voice === 'pluck') {
    struck(0.085, 0.7)
    dull(1800)
    all.push(osc('triangle', 1, 1), osc('sawtooth', 1, 0.15))
  } else if (voice === 'bass') {
    struck(0.2, Math.max(0.6, long))
    // The second tone is what small loudspeakers can still play.
    all.push(osc('triangle', 1, 0.8), osc('sine', 2, 0.4))
  } else {
    blown(0.028, 0.35, 0.3)
    dull(900)
    all.push(osc('sawtooth', 1.002, 0.5), osc('triangle', 0.998, 1))
  }
  for (const o of all) {
    o.start(at)
    o.stop(end + 0.03)
  }
}

/** A short echo, as if the music came from between the houses. */
export function echo(ctx: BaseAudioContext, to: AudioNode): AudioNode {
  const into = ctx.createGain(),
    delay = ctx.createDelay(1),
    back = ctx.createGain(),
    wet = ctx.createGain()
  delay.delayTime.value = 0.31
  back.gain.value = 0.3
  wet.gain.value = 0.22
  into.connect(to)
  into.connect(delay).connect(wet).connect(to)
  delay.connect(back).connect(delay)
  return into
}

/** Plays the piece of the season again and again, with pauses. */
export class Music {
  private readonly ctx: BaseAudioContext
  private readonly to: AudioNode
  private season: SeasonName | null = null
  private piece: { notes: Note[]; long: number; start: number } | null = null
  private next = 0

  constructor(ctx: BaseAudioContext, to: AudioNode) {
    this.ctx = ctx
    this.to = echo(ctx, to)
  }

  /** Call it several times a second. A new season starts with the next piece. */
  update(season: SeasonName) {
    const now = this.ctx.currentTime
    if (!this.piece || now > this.piece.start + this.piece.long + PAUSE) {
      const pause = this.season ? 0 : FIRST
      this.season = season
      this.piece = { ...notesOf(TUNES[season]), start: now + pause + 0.1 }
      this.next = 0
    }
    const { notes, start } = this.piece
    for (; this.next < notes.length; this.next++) {
      const note = notes[this.next],
        at = start + note.at
      if (at > now + AHEAD) return
      // What was missed while the page was busy is left out.
      if (at >= now - 0.05) playNote(this.ctx, this.to, note, Math.max(at, now))
    }
  }

  /** The next piece starts from the beginning. */
  stop() {
    this.piece = null
    this.season = null
  }
}
