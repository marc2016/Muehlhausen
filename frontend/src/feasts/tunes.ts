import type { Tune } from '../sound/tunes'

// What is played at the feasts.

const bars = (text: string) => text.split('|').map((bar) => bar.trim())

export const FEAST_TUNES = {
  /** A polka composed for this game. */
  dance: {
    tempo: 112,
    beats: 2,
    voice: 'reed',
    form: 'AABBA',
    parts: {
      A: {
        chords: bars('G | G | D | D | D | D | G | G'),
        melody: bars(`
        D5:.5 G5:.5 B5:.5 G5:.5 | D5:.5 G5:.5 B5:1 |
        C6:.5 A5:.5 F#5:.5 A5:.5 | D5:.5 F#5:.5 A5:1 |
        D5:.5 F#5:.5 A5:.5 F#5:.5 | C6:.5 B5:.5 A5:1 |
        B5:.5 D6:.5 B5:.5 A5:.5 | G5:1 -:1`),
      },
      B: {
        chords: bars('C | G | D | G | C | G | D | G'),
        melody: bars(`
        E5:.5 G5:.5 C6:1 | B5:.5 A5:.5 G5:1 |
        A5:.5 F#5:.5 D5:.5 F#5:.5 | G5:.5 A5:.5 B5:1 |
        C6:.5 B5:.5 A5:.5 G5:.5 | D6:.5 B5:.5 G5:1 |
        F#5:.5 A5:.5 C6:.5 F#5:.5 | G5:1 -:1`),
      },
    },
  },
  /** "O Tannenbaum", an old folk tune. */
  carol: {
    tempo: 96,
    beats: 3,
    voice: 'bell',
    calm: true,
    form: 'ABA',
    parts: {
      A: {
        chords: bars('F | F | F | Gm | F'),
        melody: bars(`
        -:2 C5:1 | F5:.75 F5:.25 F5:1.5 G5:.5 |
        A5:.75 A5:.25 A5:1.5 A5:.5 | G5:.5 A5:.5 Bb5:1 E5:1 |
        G5:1 F5:2`),
      },
      B: {
        chords: bars('F | F | Gm | C | F'),
        melody: bars(`
        -:2.5 C6:.5 | C6:.5 A5:.5 D6:1.5 C6:.5 |
        C6:.5 Bb5:.5 Bb5:1.5 Bb5:.5 | Bb5:.5 G5:.5 C6:1.5 Bb5:.5 |
        Bb5:.5 A5:.5 A5:2`),
      },
    },
  },
} as const satisfies Record<string, Tune>
export type FeastTune = keyof typeof FEAST_TUNES
