/** Where and when a sound is made. */
export interface Kit {
  ctx: BaseAudioContext
  to: AudioNode
  /** When it starts, in seconds of the context. */
  at: number
  noise: AudioBuffer
}

/** Two seconds of noise, from which steps, water and bangs are filtered. */
export function makeNoise(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
    data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

/** Rises quickly to `volume` and fades until `long` seconds have passed. */
function envelope(
  { ctx, to }: Kit,
  at: number,
  volume: number,
  rise: number,
  long: number,
) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + rise)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(rise * 2, long))
  gain.connect(to)
  return gain
}

export interface Tone {
  /** Seconds after the start of the effect. */
  after?: number
  long: number
  volume: number
  rise?: number
  type?: OscillatorType
  /** The pitch glides from the first to the last, in hertz. */
  pitch: number[]
  /** Takes away what is higher, in hertz. */
  dull?: number
}

export function tone(kit: Kit, t: Tone) {
  const { ctx } = kit,
    at = kit.at + (t.after ?? 0),
    osc = ctx.createOscillator(),
    [first, ...others] = t.pitch
  osc.type = t.type ?? 'sine'
  osc.frequency.setValueAtTime(first, at)
  others.forEach((hertz, i) =>
    osc.frequency.exponentialRampToValueAtTime(
      hertz,
      at + (t.long * (i + 1)) / others.length,
    ),
  )
  let out: AudioNode = osc
  if (t.dull) {
    const filter = ctx.createBiquadFilter()
    filter.frequency.value = t.dull
    out = out.connect(filter)
  }
  out.connect(envelope(kit, at, t.volume, t.rise ?? 0.005, t.long))
  osc.start(at)
  osc.stop(at + t.long + 0.02)
}

export interface Hiss {
  after?: number
  long: number
  volume: number
  rise?: number
  filter: BiquadFilterType
  /** Where the filter is, from the start to the end, in hertz. */
  hertz: number[]
  sharp?: number
}

export function hiss(kit: Kit, h: Hiss) {
  const { ctx, noise } = kit,
    at = kit.at + (h.after ?? 0),
    source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    [first, last] = h.hertz
  source.buffer = noise
  source.loop = true
  filter.type = h.filter
  filter.Q.value = h.sharp ?? 0.7
  filter.frequency.setValueAtTime(first, at)
  if (last) filter.frequency.exponentialRampToValueAtTime(last, at + h.long)
  source
    .connect(filter)
    .connect(envelope(kit, at, h.volume, h.rise ?? 0.004, h.long))
  // Another part of the noise each time, so that no two steps are the same.
  source.start(at, Math.random() * 1.9)
  source.stop(at + h.long + 0.02)
}
