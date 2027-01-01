import { ofYear, type SeasonName } from '../map/art'
import { FEAST_TUNES, type FeastTune } from '../feasts/tunes'
import { TUNES } from './pieces'
import { type Note, notesOf, type TimeOfDay } from './tunes'

/** Notes are handed over so many seconds ahead, so that a slow picture does not matter. */
const AHEAD = 0.6
/** Seconds of silence before the first piece, and between two pieces. */
const FIRST = 1.5
const PAUSE = 25
/** At a feast they hardly stop. */
const BREATH = 3
/** When the time of day or the season changes, the piece fades away in so many seconds. */
const FADE = 4
/** A piece is heard at least so many seconds, also where a day lasts only minutes. */
const LEAST = 20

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

/** Plays the piece of the season and the time of day again and again, with pauses. */
export class Music {
  private readonly ctx: BaseAudioContext
  private readonly to: AudioNode
  private piece: {
    name: string
    notes: Note[]
    start: number
    /** When the next piece may begin. */
    until: number
    out: GainNode
    fading: boolean
  } | null = null
  private next = 0

  constructor(ctx: BaseAudioContext, to: AudioNode) {
    this.ctx = ctx
    this.to = echo(ctx, to)
  }

  /** Call it several times a second. */
  update(season: SeasonName, time: TimeOfDay, feast: FeastTune | null = null) {
    const now = this.ctx.currentTime,
      name = feast ?? `${ofYear(season)} ${time}`
    let { piece } = this
    if (!piece || now > piece.until) {
      const { notes, long } = notesOf(
          feast ? FEAST_TUNES[feast] : TUNES[ofYear(season)][time],
        ),
        start = now + (piece ? 0 : FIRST) + 0.1,
        out = this.ctx.createGain()
      piece?.out.disconnect()
      out.connect(this.to)
      const until = start + long + (feast ? BREATH : PAUSE)
      piece = this.piece = { name, notes, start, until, out, fading: false }
      this.next = 0
    }
    const { notes, start, out } = piece
    if (
      name !== piece.name &&
      !piece.fading &&
      (now > start + LEAST || feast || piece.name in FEAST_TUNES)
    ) {
      piece.fading = true
      // In the pause after a piece there is nothing left to fade.
      piece.until = Math.min(piece.until, now + FADE + 1)
      out.gain.setValueAtTime(1, now)
      out.gain.linearRampToValueAtTime(0, now + FADE)
    }
    for (; this.next < notes.length; this.next++) {
      const note = notes[this.next],
        at = start + note.at
      if (at > now + AHEAD) return
      // What was missed while the page was busy is left out.
      if (at >= now - 0.05) playNote(this.ctx, out, note, Math.max(at, now))
    }
  }

  /** The next piece starts from the beginning. */
  stop() {
    this.piece = null
  }
}
