import type { SeasonName } from '../map/art'

// The background music. It was composed for this game, one piece per season.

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

const bars = (text: string) => text.split('|').map((bar) => bar.trim())

export const TUNES: Record<SeasonName, Tune> = {
  fruehling: {
    tempo: 96,
    beats: 4,
    voice: 'flute',
    form: 'AABA',
    parts: {
      A: {
        chords: bars('G | D | Em | C | G | D | C D | G'),
        melody: bars(`
          D5:1 B4:.5 D5:.5 G5:1.5 A5:.5 | F#5:1 E5:.5 D5:.5 A4:2 |
          B4:1 E5:.5 F#5:.5 G5:1 E5:1 | E5:1.5 D5:.5 C5:2 |
          D5:1 B4:.5 D5:.5 G5:1.5 A5:.5 | B5:1 A5:.5 F#5:.5 A5:2 |
          E5:1 G5:1 F#5:1 A5:1 | G5:3 -:1`),
      },
      B: {
        chords: bars('Em | Bm | C | G | Am | Em | C | D'),
        melody: bars(`
          G5:1.5 F#5:.5 E5:1 B4:1 | D5:1.5 E5:.5 F#5:2 |
          E5:1 G5:1 C5:1 E5:1 | D5:3 -:1 |
          C5:1 E5:1 A5:1.5 G5:.5 | G5:1 F#5:.5 E5:.5 B4:2 |
          C5:1 D5:.5 E5:.5 G5:1 E5:1 | F#5:1 E5:.5 F#5:.5 A5:2`),
      },
    },
  },
  sommer: {
    tempo: 120,
    beats: 3,
    voice: 'flute',
    form: 'AABABA',
    parts: {
      A: {
        chords: bars('D | A | Bm | G | D | Em | A | D'),
        melody: bars(`
          F#5:1 A5:1 F#5:1 | E5:2 C#5:1 | D5:1 F#5:1 B5:1 |
          B5:1 A5:.5 G5:.5 D5:1 | F#5:1 A5:1 D6:1 | B5:1.5 A5:.5 G5:1 |
          E5:1 F#5:.5 G5:.5 C#5:1 | D5:3`),
      },
      B: {
        chords: bars('G | D | Em | Bm | G | D | Em | A'),
        melody: bars(`
          B5:2 G5:1 | A5:2 F#5:1 | G5:1 F#5:.5 E5:.5 B4:1 | D5:3 |
          B5:1 D6:1 B5:1 | A5:1 F#5:1 D5:1 | E5:1 G5:1 B5:1 | A5:2 -:1`),
      },
    },
  },
  herbst: {
    tempo: 80,
    beats: 4,
    voice: 'reed',
    form: 'AABA',
    parts: {
      A: {
        chords: bars('Am | F | C | G | Am | F | Dm E | Am'),
        melody: bars(`
          A4:1.5 B4:.5 C5:1 E5:1 | A4:1 C5:1 F5:1.5 E5:.5 |
          E5:1.5 D5:.5 C5:1 G4:1 | B4:1 D5:1 B4:2 |
          A4:1.5 B4:.5 C5:1 E5:1 | A5:1.5 G5:.5 F5:1 C5:1 |
          F5:1 D5:1 E5:1 G#4:1 | A4:3 -:1`),
      },
      B: {
        chords: bars('F | G | C | Am | F | G | E | E'),
        melody: bars(`
          C5:1 F5:1 A5:1.5 G5:.5 | G5:1 D5:1 B4:2 |
          E5:1 G5:1 C6:1 B5:.5 G5:.5 | A5:2 E5:2 |
          A5:1 G5:.5 F5:.5 C5:2 | B4:1 D5:1 G5:1 F5:1 |
          E5:1.5 D5:.5 B4:2 | E5:2 G#4:2`),
      },
    },
  },
  winter: {
    tempo: 72,
    beats: 4,
    voice: 'bell',
    form: 'AABA',
    parts: {
      A: {
        chords: bars('F | C | Dm | Bb | F | C | Bb C | F'),
        melody: bars(`
          C5:1 F5:1 A5:2 | G5:1.5 F5:.5 E5:2 |
          D5:1 F5:1 A5:1.5 G5:.5 | F5:2 D5:2 |
          C5:1 F5:1 A5:1 C6:1 | Bb5:1 A5:.5 G5:.5 E5:2 |
          D5:1 F5:1 E5:1 G5:1 | F5:3 -:1`),
      },
      B: {
        chords: bars('Dm | Am | Bb | F | Gm | Dm | Bb | C'),
        melody: bars(`
          A5:1.5 G5:.5 F5:1 D5:1 | E5:2 C5:2 |
          D5:1 F5:1 Bb5:1 A5:1 | A5:3 -:1 |
          Bb5:1 A5:.5 G5:.5 D5:2 | F5:1 E5:.5 F5:.5 A5:2 |
          D6:1 C6:.5 Bb5:.5 F5:2 | G5:1 E5:1 C5:2`),
      },
    },
  },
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
  const { beats, form, parts, voice } = tune,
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
        if (beats === 3)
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
