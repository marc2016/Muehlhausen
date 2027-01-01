import type { YearSeason } from '../map/art'
import type { TimeOfDay, Tune } from './tunes'

// The background music. It was composed for this game: for each season one piece
// for the morning, the day, the evening and the night.

const bars = (text: string) => text.split('|').map((bar) => bar.trim())

export const TUNES: Record<YearSeason, Record<TimeOfDay, Tune>> = {
  fruehling: {
    morgen: {
      tempo: 104,
      beats: 3,
      voice: 'flute',
      calm: true,
      form: 'AABABA',
      parts: {
        A: {
          chords: bars('D | G | D | A | Bm | G | A | D'),
          melody: bars(`
          F#5:1 A5:2 | B5:1.5 A5:.5 G5:1 |
          F#5:1 D5:1 A4:1 | E5:3 |
          D5:1 F#5:1 B5:1 | B5:.5 A5:.5 G5:2 |
          E5:1 G5:1 C#5:1 | D5:3`),
        },
        B: {
          chords: bars('G | D | Em | A | G | D | G | A'),
          melody: bars(`
          G5:1 B5:1 D6:1 | A5:2 F#5:1 |
          G5:1 E5:1 B4:1 | C#5:2 E5:1 |
          D5:1 G5:1 B5:1 | A5:1.5 G5:.5 F#5:1 |
          G5:1 F#5:.5 E5:.5 D5:1 | E5:2 -:1`),
        },
      },
    },
    tag: {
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
    abend: {
      tempo: 76,
      beats: 4,
      voice: 'reed',
      form: 'AABA',
      parts: {
        A: {
          chords: bars('Em | C | G | D | Em | C | D | G'),
          melody: bars(`
          B4:1 E5:1 G5:1.5 F#5:.5 | E5:3 D5:1 |
          D5:1 B4:.5 D5:.5 G5:2 | F#5:2 A4:2 |
          E5:1 G5:1 B5:1.5 A5:.5 | G5:2 E5:2 |
          D5:1 F#5:.5 E5:.5 D5:1 A4:1 | G4:3 -:1`),
        },
        B: {
          chords: bars('C | G | Am | Em | C | G | Am | D'),
          melody: bars(`
          E5:1.5 F#5:.5 G5:2 | D5:1.5 C5:.5 B4:2 |
          C5:1 E5:1 A5:1.5 G5:.5 | G5:1 F#5:.5 E5:.5 B4:2 |
          E5:1 G5:1 C6:1.5 B5:.5 | B5:1 A5:.5 G5:.5 D5:2 |
          C5:1 D5:.5 E5:.5 A4:2 | D5:2 F#5:2`),
        },
      },
    },
    nacht: {
      tempo: 60,
      beats: 4,
      voice: 'bell',
      calm: true,
      form: 'AABA',
      parts: {
        A: {
          chords: bars('C | Am | F | G | C | Am | F G | C'),
          melody: bars(`
          E5:2 G5:2 | C5:3 -:1 |
          A4:1 C5:1 F5:2 | D5:3 -:1 |
          G5:2 E5:1 D5:1 | E5:2 C5:2 |
          A4:1 C5:1 B4:1 D5:1 | C5:3 -:1`),
        },
        B: {
          chords: bars('F | C | Dm | Am | F | C | Dm | G'),
          melody: bars(`
          A5:2 F5:2 | G5:3 -:1 |
          F5:1.5 E5:.5 D5:2 | E5:3 -:1 |
          F5:1 A5:1 C6:2 | G5:1 E5:1 C5:2 |
          D5:1 F5:1 A5:1 F5:1 | G5:2 D5:2`),
        },
      },
    },
  },
  sommer: {
    morgen: {
      tempo: 108,
      beats: 4,
      voice: 'flute',
      form: 'AABA',
      parts: {
        A: {
          chords: bars('G | C | G | D | Em | C | Am D | G'),
          melody: bars(`
          G5:.5 A5:.5 B5:1 D5:2 | E5:1 G5:1 C6:1 B5:.5 A5:.5 |
          B5:1 G5:.5 A5:.5 B5:1 D6:1 | A5:3 -:1 |
          G5:1 F#5:.5 G5:.5 B5:1 E5:1 | E5:1 D5:.5 E5:.5 G5:2 |
          C5:.5 E5:.5 A5:1 F#5:1 A5:1 | G5:3 -:1`),
        },
        B: {
          chords: bars('C | D | Bm | Em | C | G | Am | D'),
          melody: bars(`
          C6:1 B5:.5 A5:.5 G5:2 | A5:1 F#5:1 D5:2 |
          D5:1 F#5:1 B5:1.5 A5:.5 | G5:2 E5:1 -:1 |
          E5:.5 F#5:.5 G5:1 C6:1 B5:1 | B5:1.5 A5:.5 G5:1 D5:1 |
          E5:1 A5:1 C6:1 A5:1 | A5:2 F#5:1 -:1`),
        },
      },
    },
    tag: {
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
    abend: {
      tempo: 92,
      beats: 3,
      voice: 'reed',
      form: 'AABABA',
      parts: {
        A: {
          chords: bars('A | D | A | E | F#m | D | E | A'),
          melody: bars(`
          C#5:1 E5:1 A5:1 | A5:1.5 F#5:.5 D5:1 |
          E5:1 C#5:1 A4:1 | B4:3 |
          A4:1 C#5:1 F#5:1 | F#5:1 E5:.5 D5:.5 A4:1 |
          B4:1 D5:1 G#4:1 | A4:3`),
        },
        B: {
          chords: bars('D | A | Bm | F#m | D | A | Bm | E'),
          melody: bars(`
          F#5:2 A5:1 | E5:2 C#5:1 |
          D5:1 F#5:1 B5:1 | A5:2 F#5:1 |
          F#5:1 A5:.5 G#5:.5 F#5:1 | E5:1 A5:1 C#6:1 |
          B5:1 A5:.5 F#5:.5 D5:1 | E5:2 -:1`),
        },
      },
    },
    nacht: {
      tempo: 66,
      beats: 3,
      voice: 'bell',
      calm: true,
      form: 'AABA',
      parts: {
        A: {
          chords: bars('D | Bm | G | A | D | Bm | Em | D'),
          melody: bars(`
          A5:2 F#5:1 | D5:3 |
          B4:1 D5:1 G5:1 | E5:3 |
          F#5:1 A5:1 D6:1 | B5:2 F#5:1 |
          G5:1 E5:1 B4:1 | D5:3`),
        },
        B: {
          chords: bars('G | D | Em | Bm | G | D | Em | A'),
          melody: bars(`
          B5:2 D5:1 | A5:3 |
          G5:1 F#5:1 E5:1 | D5:2 F#5:1 |
          D5:1 G5:1 B5:1 | A5:2 F#5:1 |
          E5:1 G5:1 B5:1 | A5:2 E5:1`),
        },
      },
    },
  },
  herbst: {
    morgen: {
      tempo: 84,
      beats: 4,
      voice: 'flute',
      calm: true,
      form: 'AABA',
      parts: {
        A: {
          chords: bars('Dm | C | Bb | F | Gm | Dm | Bb C | Dm'),
          melody: bars(`
          A4:1 D5:1 F5:1.5 E5:.5 | E5:2 G5:1 C5:1 |
          D5:1 F5:1 Bb5:2 | A5:3 -:1 |
          G5:1 Bb5:1 A5:.5 G5:.5 D5:1 | F5:1 E5:.5 D5:.5 A4:2 |
          D5:1 F5:1 E5:1 G5:1 | D5:3 -:1`),
        },
        B: {
          chords: bars('F | C | Gm | Dm | F | C | Bb | A'),
          melody: bars(`
          C5:1 F5:1 A5:2 | G5:1.5 F5:.5 E5:2 |
          D5:1 G5:1 Bb5:1.5 A5:.5 | A5:2 F5:2 |
          A5:1 G5:.5 F5:.5 C5:2 | E5:1 G5:1 C6:2 |
          Bb5:1 A5:.5 G5:.5 F5:2 | E5:2 C#5:2`),
        },
      },
    },
    tag: {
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
    abend: {
      tempo: 84,
      beats: 3,
      voice: 'reed',
      form: 'AABABA',
      parts: {
        A: {
          chords: bars('Em | D | C | Bm | Em | D | Bm | Em'),
          melody: bars(`
          E5:1 G5:1 B5:1 | A5:2 F#5:1 |
          G5:1 E5:1 C5:1 | B4:3 |
          G5:1 F#5:.5 G5:.5 B5:1 | A5:1 F#5:1 D5:1 |
          D5:1 F#5:1 B4:1 | E5:3`),
        },
        B: {
          chords: bars('G | D | Am | Em | C | G | Am | B'),
          melody: bars(`
          B5:2 G5:1 | A5:1 F#5:1 D5:1 |
          C5:1 E5:1 A5:1 | G5:3 |
          E5:1 G5:1 C6:1 | B5:2 G5:1 |
          A5:1 G5:.5 E5:.5 C5:1 | D#5:2 F#5:1`),
        },
      },
    },
    nacht: {
      tempo: 58,
      beats: 4,
      voice: 'bell',
      calm: true,
      form: 'AABA',
      parts: {
        A: {
          chords: bars('Am | Em | F | C | Dm | Am | F G | Am'),
          melody: bars(`
          C5:2 E5:2 | B4:3 -:1 |
          A4:1 C5:1 F5:2 | E5:3 -:1 |
          F5:1.5 E5:.5 D5:2 | C5:2 A4:2 |
          A4:1 C5:1 B4:1 D5:1 | A4:3 -:1`),
        },
        B: {
          chords: bars('C | G | Am | F | C | G | Dm | E'),
          melody: bars(`
          G5:2 E5:2 | D5:3 -:1 |
          E5:1 A5:1 C6:2 | A5:2 F5:2 |
          G5:1 E5:1 C5:2 | D5:1 G5:1 B5:2 |
          A5:1 F5:1 D5:2 | E5:2 G#4:2`),
        },
      },
    },
  },
  winter: {
    morgen: {
      tempo: 88,
      beats: 3,
      voice: 'bell',
      form: 'AABABA',
      parts: {
        A: {
          chords: bars('G | Em | C | D | G | Em | D | G'),
          melody: bars(`
          D5:1 G5:1 B5:1 | B5:2 G5:1 |
          E5:1 G5:1 C6:1 | A5:3 |
          B5:1 D6:1 B5:1 | G5:1 F#5:.5 G5:.5 E5:1 |
          F#5:1 A5:1 D5:1 | G5:3`),
        },
        B: {
          chords: bars('C | G | Am | Em | C | G | Am | D'),
          melody: bars(`
          G5:1 E5:1 C5:1 | D5:2 G5:1 |
          A5:1 B5:.5 C6:.5 A5:1 | B5:3 |
          C6:1 B5:.5 A5:.5 G5:1 | B5:1 G5:1 D5:1 |
          E5:1 A5:1 C6:1 | A5:2 F#5:1`),
        },
      },
    },
    tag: {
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
    abend: {
      tempo: 76,
      beats: 4,
      voice: 'reed',
      form: 'AABA',
      parts: {
        A: {
          chords: bars('Bb | Gm | Eb | F | Bb | Gm | Eb F | Bb'),
          melody: bars(`
          D5:1.5 C5:.5 Bb4:1 F5:1 | G5:1.5 F5:.5 D5:2 |
          Eb5:1 G5:1 Bb5:1.5 G5:.5 | F5:3 -:1 |
          D5:1 F5:1 Bb5:1.5 A5:.5 | G5:1 F5:.5 D5:.5 Bb4:2 |
          G4:1 Bb4:1 A4:1 C5:1 | Bb4:3 -:1`),
        },
        B: {
          chords: bars('Eb | Bb | Cm | Gm | Eb | Bb | Cm | F'),
          melody: bars(`
          G5:1.5 F5:.5 Eb5:2 | F5:1 D5:1 Bb4:2 |
          C5:1 Eb5:1 G5:1.5 F5:.5 | D5:3 -:1 |
          Eb5:1 G5:1 Bb5:2 | F5:1 Bb5:1 D5:2 |
          Eb5:1 D5:.5 C5:.5 G5:2 | F5:2 A4:2`),
        },
      },
    },
    nacht: {
      tempo: 56,
      beats: 3,
      voice: 'bell',
      calm: true,
      form: 'AABA',
      parts: {
        A: {
          chords: bars('Eb | Cm | Ab | Bb | Eb | Cm | Bb | Eb'),
          melody: bars(`
          G5:2 Bb5:1 | Eb5:3 |
          C5:1 Eb5:1 Ab5:1 | F5:3 |
          G5:1 Bb5:1 Eb6:1 | C6:2 G5:1 |
          F5:1 Ab5:1 D5:1 | Eb5:3`),
        },
        B: {
          chords: bars('Ab | Eb | Fm | Cm | Ab | Eb | Fm | Bb'),
          melody: bars(`
          C6:2 Ab5:1 | Bb5:3 |
          Ab5:1 G5:1 F5:1 | Eb5:2 G5:1 |
          Ab5:1 C6:1 Eb6:1 | Bb5:2 G5:1 |
          F5:1 Ab5:1 C6:1 | Bb5:2 F5:1`),
        },
      },
    },
  },
}
