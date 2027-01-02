import { hiss, type Kit, tone } from './synth'

const vary = (by: number) => 1 + (Math.random() - 0.5) * 2 * by

/** One note of a jingle: short, with a bright edge. */
const chime = (kit: Kit, after: number, hertz: number, long = 0.35) => {
  tone(kit, { after, long, volume: 0.22, type: 'triangle', pitch: [hertz] })
  tone(kit, { after, long: long / 2, volume: 0.06, pitch: [hertz * 3] })
}

/** Two reeds that beat against each other, like the horn of a vehicle. */
const honk = (kit: Kit, low: number, high: number, long: number) => {
  for (const hertz of [low, high])
    tone(kit, {
      long,
      rise: 0.02,
      volume: 0.34,
      type: 'sawtooth',
      pitch: [hertz],
      dull: 1500,
    })
}

/** A starter: strokes `beat` seconds apart, then the engine catches. */
const crank = (kit: Kit, beat: number, low: number, dull: number) => {
  for (let i = 0; i < 5; i++)
    tone(kit, {
      after: i * beat,
      long: beat * 1.1,
      rise: 0.015,
      volume: 0.16,
      type: 'sawtooth',
      pitch: [low * 1.5, low * 2.1, low * 1.5],
      dull,
    })
  tone(kit, {
    after: 5 * beat,
    long: 0.45,
    rise: 0.05,
    volume: 0.24,
    type: 'sawtooth',
    pitch: [low * 0.4, low * 0.95, low * 0.6],
    dull: dull * 0.6,
  })
}

const ring = (kit: Kit, after: number) => {
  for (const [hertz, volume] of [
    [2100, 0.14],
    [3340, 0.08],
    [5270, 0.04],
  ])
    tone(kit, { after, long: 0.7, volume, pitch: [hertz] })
}

/** What the guitar at the campfire plays: C, G, A minor and F, each twice. */
const CHORDS = [
  [131, 196, 262, 330, 392],
  [98, 196, 247, 294, 392],
  [110, 165, 262, 330, 440],
  [87, 175, 262, 349, 440],
]
let chords = 0

/** Everything that sounds once. Each entry is a recipe of tones and noise. */
export const EFFECTS = {
  /* Steps */
  hard: (kit) => {
    hiss(kit, {
      long: 0.05,
      volume: 0.44,
      filter: 'bandpass',
      hertz: [1700 * vary(0.15)],
    })
    tone(kit, { long: 0.06, volume: 0.35, pitch: [190 * vary(0.1), 90] })
  },
  gravel: (kit) => {
    for (const after of [0, 0.025, 0.055])
      hiss(kit, {
        after,
        long: 0.05,
        volume: 0.54,
        filter: 'bandpass',
        hertz: [2600 * vary(0.3)],
        sharp: 1.2,
      })
  },
  grass: (kit) =>
    hiss(kit, {
      long: 0.11,
      rise: 0.03,
      volume: 0.42,
      filter: 'bandpass',
      hertz: [3000 * vary(0.2), 1500],
    }),
  snow: (kit) => {
    hiss(kit, {
      long: 0.16,
      rise: 0.05,
      volume: 0.7,
      filter: 'bandpass',
      hertz: [900 * vary(0.15), 1700],
      sharp: 2,
    })
  },
  /** A snowball bursts. */
  poof: (kit) => {
    hiss(kit, {
      long: 0.14,
      rise: 0.01,
      volume: 0.7,
      filter: 'lowpass',
      hertz: [1500 * vary(0.15), 500],
    })
    tone(kit, { long: 0.08, volume: 0.35, pitch: [150 * vary(0.1), 70] })
  },
  puddle: (kit) => {
    hiss(kit, {
      long: 0.18,
      rise: 0.02,
      volume: 0.6,
      filter: 'bandpass',
      hertz: [1300 * vary(0.2), 2600],
    })
    tone(kit, { long: 0.1, volume: 0.15, pitch: [420 * vary(0.2), 760] })
  },
  /** The gong of the school. */
  gong: (kit) => {
    for (const [after, hertz] of [
      [0, 659],
      [0.45, 523],
      [0.9, 587],
      [1.35, 392],
    ]) {
      tone(kit, { after, long: 1.3, volume: 0.2, pitch: [hertz] })
      tone(kit, { after, long: 0.7, volume: 0.05, pitch: [hertz * 2.01] })
    }
  },
  wood: (kit) => {
    tone(kit, { long: 0.09, volume: 0.45, pitch: [240 * vary(0.08), 120] })
    hiss(kit, { long: 0.04, volume: 0.15, filter: 'lowpass', hertz: [900] })
  },

  /* Weather */
  /** Rolls far away. */
  thunder: (kit) => {
    for (const [after, volume] of [
      [0, 0.8],
      [0.5, 0.55],
      [1.1, 0.7],
      [1.9, 0.35],
    ])
      hiss(kit, {
        after: after * vary(0.2),
        long: 1.5,
        rise: 0.12,
        volume,
        filter: 'lowpass',
        hertz: [190 * vary(0.2), 60],
      })
  },
  /** The sharp start of thunder that is near. */
  crack: (kit) => {
    for (const after of [0, 0.07, 0.16])
      hiss(kit, {
        after,
        long: 0.22,
        volume: 0.6,
        filter: 'lowpass',
        hertz: [3200 * vary(0.3), 250],
      })
    tone(kit, { long: 0.7, volume: 0.5, pitch: [85, 32] })
  },

  /* At a camp */
  pitch: (kit) => {
    for (const after of [0, 0.18, 0.36])
      tone(kit, { after, long: 0.07, volume: 0.3, pitch: [900, 500] })
    hiss(kit, {
      long: 0.5,
      rise: 0.1,
      volume: 0.25,
      filter: 'lowpass',
      hertz: [1400, 500],
    })
  },
  crackle: (kit) => {
    for (let i = 0; i < 3; i++)
      hiss(kit, {
        after: Math.random() * 0.25,
        long: 0.02 + Math.random() * 0.03,
        volume: 0.2 + Math.random() * 0.25,
        filter: 'bandpass',
        hertz: [1500 + Math.random() * 2500],
      })
    hiss(kit, {
      long: 0.4,
      rise: 0.15,
      volume: 0.1,
      filter: 'lowpass',
      hertz: [500],
    })
  },
  hiss: (kit) =>
    hiss(kit, {
      long: 0.7,
      rise: 0.02,
      volume: 0.35,
      filter: 'highpass',
      hertz: [3000, 1200],
    }),
  strum: (kit) => {
    const chord = CHORDS[Math.floor(chords++ / 2) % CHORDS.length]
    chord.forEach((hertz, i) =>
      tone(kit, {
        after: i * 0.03,
        long: 1.1,
        volume: 0.12,
        type: 'triangle',
        pitch: [hertz],
        dull: 2200,
      }),
    )
  },

  /* Doors and vehicles */
  door: (kit) => {
    hiss(kit, { long: 0.04, volume: 0.25, filter: 'highpass', hertz: [2500] })
    tone(kit, {
      after: 0.05,
      long: 0.22,
      rise: 0.04,
      volume: 0.05,
      type: 'sawtooth',
      pitch: [320, 420, 360],
      dull: 1400,
    })
    tone(kit, { after: 0.3, long: 0.16, volume: 0.4, pitch: [170, 70] })
    hiss(kit, {
      after: 0.3,
      long: 0.08,
      volume: 0.25,
      filter: 'lowpass',
      hertz: [1100],
    })
  },
  /** A large gate that rolls on its rails */
  rollDoor: (kit) => {
    tone(kit, {
      long: 1.5,
      rise: 0.15,
      volume: 0.07,
      type: 'sawtooth',
      pitch: [88, 104, 96],
      dull: 500,
    })
    for (let i = 0; i < 8; i++)
      hiss(kit, {
        after: i * 0.2,
        long: 0.07,
        volume: 0.16,
        filter: 'bandpass',
        hertz: [700 * vary(0.2)],
      })
  },
  carDoor: (kit) => {
    tone(kit, { long: 0.14, volume: 0.4, pitch: [180, 65] })
    hiss(kit, { long: 0.08, volume: 0.35, filter: 'lowpass', hertz: [1600] })
  },
  mount: (kit) => {
    tone(kit, { long: 0.08, volume: 0.2, pitch: [300, 180] })
    hiss(kit, { long: 0.05, volume: 0.12, filter: 'bandpass', hertz: [2400] })
  },
  crash: (kit) => {
    tone(kit, { long: 0.25, volume: 0.6, pitch: [140, 45] })
    hiss(kit, {
      long: 0.22,
      volume: 0.5,
      filter: 'lowpass',
      hertz: [2600, 300],
    })
    tone(kit, {
      long: 0.18,
      volume: 0.06,
      type: 'square',
      pitch: [510, 430],
      dull: 2500,
    })
  },
  couple: (kit) => {
    for (const after of [0, 0.13])
      tone(kit, {
        after,
        long: 0.12,
        volume: 0.12,
        type: 'square',
        pitch: [after ? 420 : 620, 300],
        dull: 2400,
      })
    tone(kit, { after: 0.13, long: 0.12, volume: 0.35, pitch: [160, 70] })
  },
  /** The starter turns a few times, then the engine runs up. */
  start: (kit) => crank(kit, 0.075, 150, 1500),
  bigStart: (kit) => crank(kit, 0.11, 85, 900),
  /** The last strokes of an engine that is switched off. */
  stop: (kit) =>
    tone(kit, {
      long: 0.4,
      volume: 0.16,
      type: 'sawtooth',
      pitch: [70 * vary(0.1), 28],
      dull: 420,
    }),
  /** Tyres that slide over a dry street. */
  squeal: (kit) => {
    const high = 760 * vary(0.08)
    for (const times of [1, 1.31])
      tone(kit, {
        long: 0.38,
        rise: 0.05,
        volume: 0.17,
        type: 'sawtooth',
        pitch: [high * times, high * times * 1.08, high * times * 0.93],
        dull: 2600,
      })
    hiss(kit, {
      long: 0.36,
      rise: 0.05,
      volume: 0.3,
      filter: 'bandpass',
      hertz: [1500, 1100],
      sharp: 2,
    })
  },
  /** Air leaves the brakes of a bus or a truck. */
  air: (kit) =>
    hiss(kit, {
      long: 0.55,
      rise: 0.02,
      volume: 0.3,
      filter: 'highpass',
      hertz: [2600, 1500],
    }),
  /** A warning while it goes backwards. */
  reverse: (kit) =>
    tone(kit, {
      long: 0.34,
      rise: 0.01,
      volume: 0.09,
      type: 'square',
      pitch: [1050],
      dull: 2200,
    }),
  horn: (kit) => honk(kit, 415, 523, 0.5),
  deepHorn: (kit) => honk(kit, 233, 277, 0.8),
  /** The two tones of a German siren, a fourth apart. */
  siren: (kit) => {
    for (let i = 0; i < 6; i++)
      tone(kit, {
        after: i * 0.42,
        long: 0.44,
        rise: 0.02,
        volume: 0.3,
        type: 'sawtooth',
        pitch: [i % 2 ? 580 : 435],
        dull: 2200,
      })
  },
  /** The whistle of a train: a high tone and then a low one. */
  whistle: (kit) => {
    for (const [after, long, hertz] of [
      [0, 0.55, 660],
      [0.6, 0.9, 370],
    ])
      for (const [times, volume] of [
        [1, 0.26],
        [1.26, 0.14],
      ])
        tone(kit, {
          after,
          long,
          rise: 0.03,
          volume,
          type: 'sawtooth',
          pitch: [hertz * times],
          dull: 2400,
        })
  },
  /** The whistle of a steam engine: three tones at once, with much steam. */
  steam: (kit) => {
    for (const [after, long] of [
      [0, 0.35],
      [0.5, 1.3],
    ]) {
      for (const [hertz, volume] of [
        [587, 0.17],
        [698, 0.14],
        [880, 0.1],
      ])
        tone(kit, {
          after,
          long,
          rise: 0.06,
          volume,
          type: 'triangle',
          pitch: [hertz * 0.94, hertz, hertz * 0.96],
        })
      hiss(kit, {
        after,
        long,
        rise: 0.04,
        volume: 0.16,
        filter: 'bandpass',
        hertz: [2400],
      })
    }
  },
  /** The brakes of a train: a high, thin squeal that falls a little. */
  brakes: (kit) => {
    const high = 2350 * vary(0.04)
    for (const [times, volume, after] of [
      [1, 0.05, 0],
      [1.27, 0.035, 0.25],
      [0.74, 0.03, 0.6],
    ])
      tone(kit, {
        after,
        long: 2.3 - after,
        rise: 0.5,
        volume,
        type: 'triangle',
        pitch: [1, 1.03, 0.99, 1.02, 0.93].map((by) => high * times * by),
      })
    hiss(kit, {
      long: 2.4,
      rise: 0.6,
      volume: 0.14,
      filter: 'bandpass',
      hertz: [2600, 1500],
      sharp: 2,
    })
  },
  /** Before an announcement at a station: three tones of a bell, upwards. */
  platformGong: (kit) => {
    for (const [after, hertz] of [
      [0, 523],
      [0.4, 659],
      [0.8, 784],
    ]) {
      tone(kit, { after, long: 1.1, volume: 0.2, pitch: [hertz] })
      tone(kit, { after, long: 0.5, volume: 0.04, pitch: [hertz * 2.01] })
    }
  },
  /** One stroke of a steam engine. */
  puff: (kit) =>
    hiss(kit, {
      long: 0.2,
      rise: 0.02,
      volume: 0.5,
      filter: 'bandpass',
      hertz: [620 * vary(0.1), 260],
    }),
  /** A pea whistle: a high tone that trembles. */
  trill: (kit) => {
    for (let i = 0; i < 14; i++)
      tone(kit, {
        after: i * 0.05,
        long: 0.055,
        volume: 0.13,
        type: 'triangle',
        pitch: [i % 2 ? 2350 : 2750, i % 2 ? 2750 : 2350],
      })
    hiss(kit, { long: 0.7, volume: 0.05, filter: 'bandpass', hertz: [2600] })
  },
  bell: (kit) => {
    ring(kit, 0)
    ring(kit, 0.14)
  },
  /** The free wheel of a bicycle. */
  tick: (kit) =>
    hiss(kit, {
      long: 0.018,
      volume: 0.6,
      filter: 'bandpass',
      hertz: [4200 * vary(0.05)],
      sharp: 4,
    }),
  pop: (kit) => {
    tone(kit, { long: 0.07, volume: 0.35, pitch: [420, 190] })
    hiss(kit, { long: 0.05, volume: 0.25, filter: 'highpass', hertz: [1800] })
  },
  land: (kit) => {
    tone(kit, { long: 0.1, volume: 0.4, pitch: [200, 80] })
    hiss(kit, { long: 0.12, volume: 0.25, filter: 'bandpass', hertz: [1300] })
  },

  /* Animals */
  bark: (kit) => {
    const high = vary(0.15)
    for (const after of [0, 0.2]) {
      tone(kit, {
        after,
        long: 0.13,
        rise: 0.012,
        volume: 0.35,
        type: 'sawtooth',
        pitch: [330 * high, 520 * high, 210 * high],
        dull: 1500,
      })
      hiss(kit, {
        after,
        long: 0.09,
        volume: 0.14,
        filter: 'bandpass',
        hertz: [1100],
      })
    }
  },
  moo: (kit) => {
    const low = vary(0.1),
      long = 1.3 * vary(0.15)
    for (const [times, volume] of [
      [1, 0.24],
      [1.006, 0.16],
    ])
      tone(kit, {
        long,
        rise: 0.18,
        volume,
        type: 'sawtooth',
        pitch: [115, 165, 160, 105].map((hertz) => hertz * low * times),
        dull: 650,
      })
  },
  croak: (kit) => {
    for (let i = 0; i < 7; i++)
      tone(kit, {
        after: i * 0.032 + (i > 2 ? 0.09 : 0),
        long: 0.03,
        volume: 0.2,
        type: 'square',
        pitch: [i > 2 ? 460 : 380],
        dull: 1300,
      })
  },
  meow: (kit) =>
    tone(kit, {
      long: 0.5,
      rise: 0.07,
      volume: 0.13,
      type: 'sawtooth',
      pitch: [520, 860, 800, 480],
      dull: 1900,
    }),
  hoof: (kit) => {
    for (const after of [0, 0.09])
      tone(kit, {
        after,
        long: 0.05,
        rise: 0.002,
        volume: 0.12,
        type: 'triangle',
        pitch: [900 * vary(0.1), 420],
      })
  },
  neigh: (kit) => {
    // Falls while it trembles
    const high = vary(0.08),
      pitch = Array.from(
        { length: 22 },
        (_, i) => (1150 - i * 32) * (i % 2 ? 1.09 : 0.93) * high,
      )
    tone(kit, {
      long: 1.1,
      rise: 0.06,
      volume: 0.13,
      type: 'sawtooth',
      pitch,
      dull: 2200,
    })
  },
  squeak: (kit) => {
    for (const after of [0, 0.11])
      tone(kit, {
        after,
        long: 0.07,
        rise: 0.01,
        volume: 0.08,
        pitch: [2900, 3700, 3100],
      })
  },
  caw: (kit) => {
    const low = vary(0.12)
    for (const after of [0, 0.32]) {
      tone(kit, {
        after,
        long: 0.24,
        rise: 0.02,
        volume: 0.14,
        type: 'sawtooth',
        pitch: [620 * low, 540 * low, 430 * low],
        dull: 2000,
      })
      hiss(kit, {
        after,
        long: 0.22,
        volume: 0.12,
        filter: 'bandpass',
        hertz: [1500 * low],
      })
    }
  },
  coo: (kit) => {
    for (const [after, long, hertz] of [
      [0, 0.18, 410],
      [0.24, 0.42, 480],
      [0.72, 0.26, 400],
    ])
      tone(kit, {
        after,
        long,
        rise: 0.05,
        volume: 0.16,
        pitch: [hertz * 0.94, hertz, hertz * 0.9],
      })
  },
  hoot: (kit) => {
    for (const [after, long] of [
      [0, 0.45],
      [0.75, 0.12],
      [0.95, 0.8],
    ])
      tone(kit, {
        after,
        long,
        rise: 0.06,
        volume: 0.24,
        pitch: [360, 400, 370],
      })
  },
  /** A stork clatters with its beak. */
  clatter: (kit) => {
    for (let i = 0; i < 16; i++)
      hiss(kit, {
        after: i * (0.075 - i * 0.0015),
        long: 0.03,
        volume: 0.34,
        filter: 'bandpass',
        hertz: [1500 + (i % 2) * 250],
        sharp: 3,
      })
  },
  cluck: (kit) => {
    for (const after of [0, 0.17, 0.38])
      tone(kit, {
        after,
        long: 0.08,
        rise: 0.01,
        volume: 0.1,
        type: 'sawtooth',
        pitch: [520 * vary(0.1), 780, 460],
        dull: 1700,
      })
  },
  /** Kikeriki */
  crow: (kit) => {
    for (const [after, long, hertz] of [
      [0, 0.13, 620],
      [0.17, 0.13, 780],
      [0.34, 0.16, 900],
      [0.54, 0.8, 1040],
    ])
      tone(kit, {
        after,
        long,
        rise: 0.03,
        volume: 0.13,
        type: 'sawtooth',
        pitch: [hertz * 0.9, hertz, hertz * 0.96, hertz * 0.7],
        dull: 2600,
      })
  },
  bird: (kit) => {
    const high = 2600 + Math.random() * 1500,
      times = 2 + Math.floor(Math.random() * 4),
      up = Math.random() < 0.5 ? 1.35 : 0.75
    for (let i = 0; i < times; i++)
      tone(kit, {
        after: i * (0.12 + (i % 2) * 0.03),
        long: 0.09,
        rise: 0.015,
        volume: 0.14,
        pitch: [high, high * up, high * (i % 2 ? up : 1)],
      })
  },

  /* Things to do */
  find: (kit) => {
    ;[659, 784, 988, 1319].forEach((hertz, i) => chime(kit, i * 0.08, hertz))
  },
  accept: (kit) => {
    chime(kit, 0, 587)
    chime(kit, 0.12, 784)
  },
  thanks: (kit) => {
    ;[523, 659, 784, 1047, 784, 1047].forEach((hertz, i) =>
      chime(kit, i * 0.12, hertz, i > 4 ? 0.9 : 0.35),
    )
  },

  /* Devices */
  switch: (kit) =>
    hiss(kit, {
      long: 0.025,
      volume: 0.5,
      filter: 'bandpass',
      hertz: [3200],
      sharp: 3,
    }),
  munch: (kit) => {
    for (const after of [0, 0.45, 0.9])
      hiss(kit, {
        after,
        long: 0.13,
        rise: 0.02,
        volume: 0.4,
        filter: 'bandpass',
        hertz: [1500 * vary(0.3), 700],
        sharp: 1.5,
      })
  },
  shutter: (kit) => {
    for (const after of [0, 0.09])
      hiss(kit, {
        after,
        long: 0.04,
        volume: 0.5,
        filter: 'bandpass',
        hertz: [after ? 1800 : 3000],
        sharp: 2,
      })
  },
  beep: (kit) =>
    tone(kit, { long: 0.09, rise: 0.005, volume: 0.16, pitch: [1250] }),
  /** The phone has something new. */
  ping: (kit) => {
    chime(kit, 0, 1175, 0.16)
    chime(kit, 0.1, 1568, 0.3)
  },
  plop: (kit) => {
    tone(kit, { long: 0.12, volume: 0.35, pitch: [260, 620] })
    hiss(kit, { long: 0.12, volume: 0.15, filter: 'highpass', hertz: [2200] })
  },
  splash: (kit) => {
    hiss(kit, {
      long: 0.4,
      rise: 0.02,
      volume: 0.5,
      filter: 'bandpass',
      hertz: [2600, 900],
    })
    tone(kit, { long: 0.14, volume: 0.35, pitch: [420, 180] })
  },
  /** Beer runs out of the cask. */
  pour: (kit) => {
    hiss(kit, {
      long: 0.9,
      rise: 0.08,
      volume: 0.28,
      filter: 'bandpass',
      hertz: [900, 2200],
      sharp: 1.5,
    })
    for (let i = 0; i < 5; i++)
      tone(kit, {
        after: 0.1 + i * 0.14,
        long: 0.09,
        volume: 0.12,
        pitch: [300 + i * 60, 420 + i * 70],
      })
  },
  /** One bubble in the kettle. */
  bubble: (kit) => {
    const hertz = 260 * vary(0.3)
    tone(kit, { long: 0.08, volume: 0.22, pitch: [hertz, hertz * 1.8] })
  },
  /** A football that is only touched, and one that is shot. */
  dribble: (kit) =>
    tone(kit, { long: 0.07, volume: 0.3, pitch: [170 * vary(0.1), 85] }),
  shot: (kit) => {
    tone(kit, { long: 0.13, volume: 0.6, pitch: [210 * vary(0.06), 62] })
    hiss(kit, {
      long: 0.05,
      volume: 0.35,
      filter: 'bandpass',
      hertz: [1200 * vary(0.15)],
    })
  },
  /** People are happy about a goal. */
  cheer: (kit) => {
    hiss(kit, {
      long: 1.7,
      rise: 0.25,
      volume: 0.4,
      filter: 'bandpass',
      hertz: [750, 1250],
      sharp: 1.5,
    })
    for (const [after, hertz] of [
      [0, 392],
      [0.13, 523],
      [0.26, 659],
    ])
      tone(kit, {
        after,
        long: 0.35,
        volume: 0.16,
        type: 'triangle',
        pitch: [hertz],
      })
  },
  /** Two glasses touch. */
  clink: (kit) => {
    for (const [after, hertz] of [
      [0, 2350],
      [0.05, 2960],
    ])
      tone(kit, { after, long: 0.4, volume: 0.13, pitch: [hertz] })
  },
  chop: (kit) => {
    tone(kit, { long: 0.1, volume: 0.5, pitch: [320 * vary(0.08), 110] })
    hiss(kit, {
      long: 0.06,
      volume: 0.4,
      filter: 'bandpass',
      hertz: [1500 * vary(0.15)],
    })
  },
  /** A piece of the running engine; the next one follows before it ends. */
  saw: (kit) => {
    const hertz = 118 * vary(0.05)
    for (const [times, volume] of [
      [1, 0.16],
      [2.02, 0.09],
    ])
      tone(kit, {
        long: 0.2,
        rise: 0.03,
        volume,
        type: 'sawtooth',
        pitch: [hertz * times],
        dull: 1800,
      })
    hiss(kit, {
      long: 0.18,
      rise: 0.04,
      volume: 0.14,
      filter: 'bandpass',
      hertz: [2400 * vary(0.1)],
    })
  },
  timber: (kit) => {
    for (const after of [0, 0.16, 0.28, 0.4])
      tone(kit, { after, long: 0.05, volume: 0.25, pitch: [700, 260] })
    hiss(kit, {
      after: 0.5,
      long: 0.7,
      rise: 0.25,
      volume: 0.5,
      filter: 'bandpass',
      hertz: [1400, 700],
    })
    tone(kit, { after: 0.95, long: 0.35, volume: 0.6, pitch: [110, 45] })
  },
  dig: (kit) => {
    hiss(kit, {
      long: 0.22,
      rise: 0.05,
      volume: 0.5,
      filter: 'bandpass',
      hertz: [900 * vary(0.15), 400],
    })
    tone(kit, { after: 0.05, long: 0.1, volume: 0.25, pitch: [150, 70] })
  },
  scrape: (kit) =>
    hiss(kit, {
      long: 0.34,
      rise: 0.12,
      volume: 0.42,
      filter: 'bandpass',
      hertz: [2200 * vary(0.1), 3400],
    }),
  /** Grit that falls on stone. */
  strew: (kit) =>
    hiss(kit, {
      long: 0.2,
      rise: 0.03,
      volume: 0.22,
      filter: 'highpass',
      hertz: [5200 * vary(0.1), 3800],
    }),
  swish: (kit) =>
    hiss(kit, {
      long: 0.24,
      rise: 0.1,
      volume: 0.4,
      filter: 'bandpass',
      hertz: [700, 2600, 900],
      sharp: 1.5,
    }),
  light: (kit) =>
    hiss(kit, {
      long: 0.7,
      rise: 0.15,
      volume: 0.35,
      filter: 'highpass',
      hertz: [2500],
    }),
  fuse: (kit) =>
    hiss(kit, {
      long: 0.85,
      rise: 0.05,
      volume: 0.2,
      filter: 'highpass',
      hertz: [4500, 6500],
    }),
  sizzle: (kit) =>
    hiss(kit, {
      long: 0.09,
      volume: 0.16 * vary(0.6),
      filter: 'highpass',
      hertz: [5000 * vary(0.2)],
    }),

  /* Father Christmas */
  jingle: (kit) => {
    for (const after of [0, 0.13, 0.26])
      for (const hertz of [3900, 5150, 6700])
        tone(kit, {
          after,
          long: after ? 0.16 : 0.3,
          volume: after ? 0.05 : 0.09,
          pitch: [hertz * vary(0.02)],
        })
  },
  hoho: (kit) => {
    ;[0, 0.3, 0.6].forEach((after, i) => {
      hiss(kit, {
        after,
        long: 0.07,
        volume: 0.12,
        filter: 'bandpass',
        hertz: [900],
      })
      tone(kit, {
        after: after + 0.03,
        long: i > 1 ? 0.38 : 0.24,
        rise: 0.04,
        volume: 0.4,
        type: 'sawtooth',
        pitch: [150 - i * 8, 168 - i * 8, 112 - i * 8],
        dull: 620,
      })
    })
  },
  beam: (kit) => {
    for (const [hertz, volume] of [
      [520, 0.12],
      [783, 0.1],
      [1046, 0.07],
      [1571, 0.05],
    ])
      tone(kit, {
        long: 1.5,
        rise: 0.5,
        volume,
        pitch: [hertz, hertz * 1.5, hertz * 1.46],
      })
    for (let i = 0; i < 10; i++)
      tone(kit, {
        after: 0.2 + i * 0.11,
        long: 0.12,
        volume: 0.04,
        pitch: [2100 + Math.random() * 1900],
      })
  },

  /* Fireworks */
  rocket: (kit) =>
    hiss(kit, {
      long: 0.85,
      rise: 0.1,
      volume: 0.48,
      filter: 'bandpass',
      hertz: [900, 3200],
      sharp: 6,
    }),
  bang: (kit) => {
    tone(kit, { long: 0.5, volume: 0.5, pitch: [120 * vary(0.2), 38] })
    hiss(kit, {
      long: 0.9,
      volume: 0.45,
      filter: 'lowpass',
      hertz: [2200 * vary(0.3), 160],
    })
    for (let i = 0; i < 7; i++)
      hiss(kit, {
        after: 0.25 + Math.random() * 0.8,
        long: 0.03,
        volume: 0.09,
        filter: 'highpass',
        hertz: [3500],
      })
  },
} satisfies Record<string, (kit: Kit) => void>

export type Effect = keyof typeof EFFECTS
