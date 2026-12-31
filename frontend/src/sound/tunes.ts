// How a piece of music is written down, and how it becomes notes.

/** Each has its own music. */
export type TimeOfDay = 'morgen' | 'tag' | 'abend' | 'nacht'

/** `time` is what the clocks show, such as 07:30. */
export function timeOfDay(time: string): TimeOfDay {
  const hour = parseInt(time, 10)
  if (hour < 5 || hour >= 22) return 'nacht'
  if (hour < 10) return 'morgen'
  return hour < 17 ? 'tag' : 'abend'
}

export type Voice = 'flute' | 'reed' | 'bell' | 'pluck' | 'bass' | 'pad'

interface Part {
  /** One entry per bar; two chords share a bar. */
  chords: string[]
  /** One entry per bar: notes with their beats, a dash is a rest. */
  melody: string[]
}

export interface Tune {
  /** Beats per minute and per bar. */
  tempo: number
  beats: number
  voice: Voice
  /** Only one soft note per beat goes with the melody. */
  calm?: boolean
  parts: Record<'A' | 'B', Part>
  /** The order of the parts. */
  form: string
}

export interface Note {
  /** Seconds from the start of the piece. */
  at: number
  long: number
  /** The number of the key on a keyboard, 69 is the A with 440 hertz. */
  key: number
  voice: Voice
  /** From 0 to 1. */
  volume: number
}

const STEPS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}

/** The number of a note such as F#5 on the keyboard. */
export function keyOf(name: string): number {
  const [, letter, sign, octave] = /^([A-G])([#b]?)(\d)$/.exec(name)!
  return STEPS[letter] + (sign === '#' ? 1 : sign ? -1 : 0) + 12 * (+octave + 1)
}

/** The three notes of a chord such as Bm, the lowest between C3 and B3. */
export function chordOf(name: string): number[] {
  const minor = name.endsWith('m'),
    root = keyOf(`${minor ? name.slice(0, -1) : name}3`)
  return [root, root + (minor ? 3 : 4), root + 7]
}

export const melodyOf = (bar: string) =>
  bar.split(/\s+/).map((entry) => {
    const [name, beats] = entry.split(':')
    return { key: name === '-' ? null : keyOf(name), beats: +beats }
  })

/** Writes out all notes of a piece in the order in which they sound. */
export function notesOf(tune: Tune): { notes: Note[]; long: number } {
  const { beats, calm, form, parts, voice } = tune,
    beat = 60 / tune.tempo,
    notes: Note[] = []
  let bar = 0
  ;[...form].forEach((name, turn) => {
    const { chords, melody } = parts[name as 'A' | 'B']
    chords.forEach((chord, i) => {
      const start = bar++ * beats,
        add = (at: number, long: number, key: number, v: Voice, volume = 1) =>
          notes.push({
            at: (start + at) * beat,
            long: long * beat,
            key,
            voice: v,
            volume,
          })
      let at = 0
      for (const note of melodyOf(melody[i])) {
        if (note.key !== null) add(at, note.beats, note.key, voice)
        at += note.beats
      }
      const names = chord.split(' '),
        span = beats / names.length
      names.forEach((one, k) => {
        const [root, third, fifth] = chordOf(one),
          from = k * span
        add(from, span, root - 12, 'bass')
        // The first time the melody is almost alone; then the chords fill in.
        if (turn)
          for (const key of [root, third, fifth]) add(from, span, key, 'pad')
        if (calm)
          for (let n = 0; n < span; n++)
            add(
              from + n,
              1,
              [root, fifth, third + 12, fifth][n],
              'pluck',
              n ? 0.5 : 0.7,
            )
        else if (beats === 3)
          for (const later of [1, 2])
            for (const key of [third, fifth])
              add(from + later, 1, key + 12, 'pluck', 0.7)
        else {
          const broken = [
            root,
            fifth,
            third + 12,
            fifth,
            root + 12,
            fifth,
            third + 12,
            fifth,
          ]
          for (let n = 0; n < span * 2; n++)
            add(from + n / 2, 1, broken[n], 'pluck', n % 4 ? 0.7 : 1)
        }
      })
    })
  })
  notes.sort((a, b) => a.at - b.at)
  return { notes, long: bar * beats * beat }
}
