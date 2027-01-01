import type { Canvas } from '../map/art'
import { noise } from '../map/art'
import { Pixels } from './pixels'

const { abs, hypot, max, min, PI, round, sin } = Math

interface Species {
  long: number
  tall: number
  back: string
  side: string
  belly: string
  fin: string
  bars?: string
  /** As slender as a pike. */
  slim?: true
  /** Units per second. */
  speed: number
}

export const SPECIES = {
  roach: {
    long: 17,
    tall: 4,
    back: '#8fb0b8',
    side: '#dfeaec',
    belly: '#ffffff',
    fin: '#e0563f',
    speed: 17,
  },
  perch: {
    long: 21,
    tall: 5,
    back: '#5f7a3c',
    side: '#a8b85a',
    belly: '#f0e6b0',
    fin: '#f07a3c',
    bars: '#3f5a30',
    speed: 14,
  },
  trout: {
    long: 24,
    tall: 5,
    back: '#7a6a4c',
    side: '#c8a878',
    belly: '#f6ecd0',
    fin: '#d88a58',
    bars: '#8a3c30',
    speed: 20,
  },
  carp: {
    long: 32,
    tall: 9,
    back: '#8a5a2c',
    side: '#d09a48',
    belly: '#f4dc9a',
    fin: '#a85a30',
    speed: 9,
  },
  pike: {
    long: 52,
    tall: 6,
    back: '#4f6a34',
    side: '#86a04c',
    belly: '#e4dca0',
    fin: '#b8783c',
    bars: '#c8d48a',
    slim: true,
    speed: 12,
  },
  // They live in the dark and need no eyes to find their way.
  blind: {
    long: 19,
    tall: 4,
    back: '#e8b8b8',
    side: '#f6dcd8',
    belly: '#ffffff',
    fin: '#e89a9a',
    speed: 10,
  },
} satisfies Record<string, Species>
export type FishName = keyof typeof SPECIES

/** A fish that heads right, in two pictures. */
export function fish(name: FishName, frame: number): Canvas {
  const f: Species = SPECIES[name],
    p = new Pixels(f.long + 16, f.tall * 2 + 16),
    cy = f.tall + 8,
    wag = frame ? 1.6 : -1.6
  for (let i = 0; i < f.long; i++) {
    const u = i / f.long,
      r =
        f.tall *
        (f.slim
          ? min(1, u * 5, (1 - u) * 2.6 + 0.12)
          : sin(PI * (0.12 + u * 0.84)) ** 0.8),
      bend = sin(u * 3 + wag) * (1 - u) * 1.5
    for (let j = -round(r); j <= round(r); j++) {
      const t = j / max(1, r),
        bar = i % 5 === 0 || (!f.slim && i % 5 === 1)
      p.set(
        7 + i,
        cy + j + bend,
        f.bars && bar && t < 0.5 && u < 0.8
          ? f.bars
          : t < -0.35
            ? f.back
            : t < 0.4
              ? f.side
              : f.belly,
      )
    }
  }
  for (let i = 0; i < 7; i++)
    for (let j = -i * 0.8; j <= i * 0.8; j++)
      if (abs(j) > i * 0.35 - 1.5) p.set(8 - i, cy + j + wag, f.fin)
  const at = 7 + f.long * (f.slim ? 0.28 : 0.5),
    top = cy - f.tall * (f.slim ? 1 : 0.9) + 1
  for (let i = 0; i < f.long * 0.26; i++) {
    for (let j = 0; j < 4 - i * 0.3; j++)
      p.set(at + i - j * 0.6, top - j, f.slim ? f.back : f.fin)
    if (i < 4) p.set(7 + f.long * 0.6 - i * 0.6, cy + f.tall + i * 0.7, f.fin)
  }
  if (name !== 'blind') {
    p.set(6 + f.long * 0.86, cy - 1, '#ffe07a')
    p.set(7 + f.long * 0.86, cy - 1, '#1c1420')
  }
  return p.outline('#2b2434').canvas()
}

/** The old catfish heads right; his tail swings in four pictures. */
export function catfish(frame: number): Canvas {
  const p = new Pixels(168, 64),
    cy = 30,
    swing = (frame / 4) * PI * 2
  for (let i = 0; i < 124; i++) {
    const u = i / 124,
      r =
        u > 0.72
          ? 15 * Math.sqrt(max(0, 1 - ((u - 0.72) / 0.29) ** 2))
          : 3 + 12 * (u / 0.72) ** 0.9,
      bend = sin(u * 5 + swing) * (1 - u) * 5
    for (let j = -round(r); j <= round(r); j++) {
      const t = j / max(1, r),
        n = noise(i, j, 6, 4)
      p.set(
        10 + i,
        cy + j + bend,
        t > 0.45
          ? n > 0.6
            ? '#c8c0a0'
            : '#e0d8b8'
          : n > 0.62
            ? '#4a5644'
            : t < -0.5
              ? '#8a9a78'
              : '#66745c',
      )
    }
    if (u < 0.62)
      for (let j = 0; j < 4; j++) p.set(10 + i, cy + r + bend + j, '#54604c')
  }
  const tail = sin(swing) * 5
  for (let i = 0; i < 10; i++)
    for (let j = -i; j <= i; j++) p.set(12 - i, cy + tail + j * 0.9, '#54604c')
  for (let i = 0; i < 9; i++)
    p.line(86, cy - 12, 78 + i, cy - 21 + i * 0.4, '#54604c')
  for (let i = 0; i < 8; i++) p.line(98, cy + 12, 84 + i, cy + 21, '#54604c')
  p.disc(121, cy - 5, 3, '#ffe07a')
  p.rect(121, cy - 6, 2, 3, '#1c1420')
  p.line(118, cy + 5, 133, cy + 3, '#2b2434')
  p.outline('#2b2434')
  for (let i = 0; i < 26; i++) {
    p.set(130 + i * 0.7, cy + 1 - i * 0.8 + (i * i) / 60, '#a8a484')
    p.set(128 - i * 0.5, cy + 8 + i * 0.75, '#a8a484')
  }
  return p.canvas()
}

/** A jellyfish of a colour; it opens and closes in two pictures. */
export function jelly(r: number, light: string, dark: string, frame: number) {
  const w = r + (frame ? 0 : Math.ceil(r / 5)),
    p = new Pixels(r * 3 + 6, r * 4 + 10),
    cx = Math.floor(p.w / 2),
    cy = r + 3
  p.disc(
    cx,
    cy,
    w,
    (a, b) =>
      b > r * 0.25
        ? undefined
        : hypot(a / w, b / r) > 1 - 1.6 / r ||
            (abs(a + b) % Math.ceil(r * 0.6) === 0 && b < 0)
          ? light
          : dark,
    r,
  )
  const gap = Math.max(2, Math.round(r / 4))
  for (let i = -w + 1; i < w; i += gap) {
    const long = r * (1.4 + 0.5 * sin(i * 7.3))
    for (let j = 0; j < long; j++)
      if (j % 4 !== 3)
        p.set(
          cx + i * (1 - j / (r * 9)) + sin(j / 3 + i + frame * 1.5) * 1.2,
          cy + r * 0.25 + j,
          j > r ? dark : light,
        )
  }
  return p.canvas()
}
