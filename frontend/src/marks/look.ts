import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  noise,
  outline,
  pixels,
  put,
  R,
  type SeasonName,
  snowHeap,
  tree,
} from '../map/art'
import { species } from '../map/foliage'
import { FLOWERS, TREES } from './kinds'
import type { Stage } from './marks'
import { CHIPS, TRUNK } from './trunk'

// How it looks what players leave in the village. In each picture the place of the
// mark is in the middle at the bottom, or in the middle where it lies flat.

const SOIL = '#7a5230',
  DARK = '#543518',
  STEM = '#3f8a35',
  LEAF = '#5fae45',
  COAL = '#3b3f52',
  TWIG = '#8a5230'

const kept = new Map<string, Canvas>()
const once = (key: string, make: () => Canvas): Canvas => {
  let c = kept.get(key)
  if (!c) kept.set(key, (c = make()))
  return c
}

const edged = (w: number, h: number, draw: (g: Ctx) => void) => {
  const [c, g] = mk(w, h)
  draw(g)
  return outline(c)
}

function heap(g: Ctx, x: number, y: number, w: number, h: number, c: string[]) {
  for (let v = 0; v < h; v += 0.5) {
    const q = w * Math.sqrt(1 - (v / h) ** 2)
    R(g, x - q, y - v, q * 2, 0.5, c[0])
  }
  for (let i = 0; i < w * h * 0.7; i++) {
    const u = hash(i, 7) * 2 - 1,
      v = hash(7, i)
    if (u * u + v * v < 0.8) R(g, x + u * w, y - v * h, 1, 1, c[1 + (i % 2)])
  }
}

/** A hole in the ground with the earth beside it; the hole is in the middle. */
export const hole = () =>
  once('hole', () => {
    const [c, g] = mk(48, 18)
    disc(g, 23.5, 11, 10, 4.5, SOIL)
    disc(g, 23.5, 11, 8, 3.5, DARK)
    disc(g, 23.5, 11.5, 6, 2, '#3a2412')
    put(
      g,
      edged(15, 7, (q) => heap(q, 7, 7, 6.5, 5.5, [SOIL, '#94663c', DARK])),
      31,
      7,
    )
    return c
  })

/** Ground without snow, and the heaps that were shovelled to its sides. */
export const cleared = (seed: number) =>
  once('cleared' + seed, () => {
    const [c, g] = mk(52, 32),
      side = seed % 2 ? 1 : -1
    // The edge of the snow around it: a dark step at the top, a bright rim below.
    pixels(g, 0, 0, 52, 32, (X, Y) => {
      const dx = (X / 2 - 26) / 14,
        d = (y: number) =>
          dx ** 4 +
          ((y / 2 - 17) / 9) ** 4 +
          (noise(X, y, 5, seed) - 0.5) * 0.7 +
          (noise(X, y, 2, seed + 3) - 0.5) * 0.25
      if (d(Y) > 1) return d(Y - 2) < 1 ? '#f8fbff' : null
      if (d(Y - 3) > 1) return d(Y - 1) > 1 ? '#8ba3c4' : '#5d6680'
      const h = hash(X, Y, seed)
      // Wet ground with grit, and a little snow that the shovel left
      return noise(X, Y * 3, 7, seed + 5) > 0.76
        ? h < 0.5
          ? '#cfdcec'
          : '#b4c5da'
        : h > 0.95
          ? '#a3a1ab'
          : h < 0.1
            ? '#686673'
            : noise(X, Y, 9, seed + 6) > 0.5
              ? '#7c7a86'
              : '#85838e'
    })
    const at = (x: number) => 26 + side * x
    snowHeap(
      g,
      52,
      32,
      [
        [at(-16), 13, 7, 7],
        [at(17), 21, 8, 9.5],
        [at(-17), 25, 6, 5.5],
      ],
      seed,
    )
    return c
  })

/** A heap beside a lane. */
export const pile = (sort: number) =>
  once('heap' + sort, () => {
    const [c, g] = mk(26, 16),
      r = 7 + (sort % 3)
    snowHeap(g, 26, 16, [[13, 12, r, 6 + ((sort * 2) % 4)]], sort)
    return c
  })

/** The balls of a snowman from below, each with how far up it is and its radius: middling, small and large. */
const SNOWMEN = [
  [
    [4.5, 5],
    [11, 3.5],
    [16, 3],
  ],
  [
    [3.5, 4],
    [8.5, 3],
    [12.5, 2.5],
  ],
  [
    [6, 7],
    [15, 5],
    [22, 4],
  ],
] as const

/**
 * A snowman with a scarf in one of three colours. Three sorts at a time are of one size:
 * a little smaller than an adult, as small as a child, and a little larger than an adult.
 */
export const snowman = (sort: number) =>
  once('snowman' + sort, () => {
    const balls = SNOWMEN[Math.floor(sort / 3) % 3],
      [[, foot], [chest, belly], [face, head]] = balls,
      half = (v: number) => Math.round(v * 2) / 2,
      brim = face + half(head * 0.85),
      hat = half(head * 1.3),
      arm = foot + 3,
      // The twigs reach out on both sides, and an outline goes around it all.
      w = Math.ceil(arm + 2) * 2,
      h = Math.ceil(brim + hat + 2),
      scarf = ['#d9483a', '#3f82d0', '#4a9a4a'][sort % 3],
      [c, g] = mk(w + 2, h + 2)
    disc(g, w / 2 + 2, h, foot + 2, foot * 0.3, 'rgba(48,66,108,.26)')
    put(
      g,
      edged(w, h, (g) => {
        const x = w / 2 - 0.5,
          y = h - 1
        for (const [up, r] of balls)
          for (let v = -r; v < r; v += 0.5) {
            const q = Math.sqrt(r * r - v * v)
            for (let u = -Math.floor(q * 2) / 2; u < q; u += 0.5) {
              const s =
                (u + v) / r + (hash(u * 2 + 40, v * 2 + 40, r) - 0.5) * 0.4
              R(
                g,
                x + u,
                y - up + v * 0.92,
                0.5,
                0.5,
                s > 0.8 ? '#b7c9e2' : s > 0.2 ? '#dbe6f4' : '#ffffff',
              )
            }
          }
        const top = half(head * 0.7)
        R(g, x - head - 0.5, y - brim, head * 2 + 1.5, 1, COAL)
        R(g, x - top, y - brim - hat, top * 2 + 0.5, hat, COAL)
        R(g, x - top, y - brim - 1, top * 2 + 0.5, 1, scarf)
        for (const u of [-half(head / 2), half(head / 3)])
          R(g, x + u, y - face - 1, 1, 1, COAL)
        R(g, x, y - face + 0.5, head + 0.5, 1, '#f08a2a')
        const neck = face - half(head * 0.7)
        R(g, x - head, y - neck, head * 2 + 0.5, 1.5, scarf)
        R(g, x + 1, y - neck + 0.5, 1.5, belly + 0.5, scarf)
        R(g, x + 1, y - neck + belly + 0.5, 1.5, 0.5, '#ffd24a')
        for (const v of [chest, chest - 2.5, half(foot * 1.1)])
          R(g, x - 0.5, y - v, 1, 1, COAL)
        const at = chest + 0.5
        line(g, x - belly + 0.5, y - at, x - arm, y - at - belly, 0.5, TWIG)
        line(g, x + belly - 0.5, y - at, x + arm, y - at - belly + 1, 0.5, TWIG)
      }),
      0,
      0,
    )
    return c
  })

const stump = () =>
  once('stump', () =>
    edged(16, 11, (g) => {
      R(g, 3, 4, 10, 6, '#7a4a2a')
      R(g, 3, 4, 2, 6, '#a06a3c')
      R(g, 11, 4, 2, 6, '#573019')
      R(g, 1, 8.5, 14, 2, '#7a4a2a')
      disc(g, 7.5, 3.5, 4.5, 2, '#e0b47c')
      disc(g, 7.5, 3.5, 2.5, 1, '#c98f58')
      disc(g, 7.5, 3.5, 0.5, 0.5, '#e0b47c')
    }),
  )

/** Two leaves on a stem; the winter lays some snow beside them. */
const sprout = (tall: number) =>
  once('sprout' + tall, () =>
    edged(12, 12, (g) => {
      disc(g, 5.5, 10.5, 5, 1, SOIL)
      R(g, 5.5, 11 - tall, 1, tall, STEM)
      disc(g, 3, 11 - tall, 2, 1, LEAF)
      disc(g, 8, 9.5 - tall, 2, 1, '#7cc75a')
    }),
  )

/** The stump with a sprout beside it. */
const again = () =>
  once('again', () => {
    const [c, g] = mk(28, 15)
    put(g, stump(), 5, 2)
    put(g, sprout(6), 13, 0)
    return c
  })

/** The same tree in half its size. */
const young = (whole: Canvas): Canvas => {
  const [c, g] = mk(whole.w / 2, whole.h / 2)
  g.imageSmoothingEnabled = false
  g.drawImage(whole, 0, 0, c.w, c.h)
  return c
}
const halves = new WeakMap<Canvas, Canvas>()

/** A tree of the map that was felled, so long after. */
export function regrown(stage: Stage, whole: () => Canvas): Canvas {
  if (stage === 'stump') return stump()
  if (stage === 'sprout') return again()
  const c = whole()
  if (stage === 'grown') return c
  let small = halves.get(c)
  if (!small) halves.set(c, (small = young(c)))
  return small
}

const PLANTED: Record<string, (season: SeasonName, seed: number) => Canvas> = {
  fir: (season, seed) => tree(season, 'tanne', seed),
}

/** The full-grown planted tree. */
export function treeOf(sort: number, season: SeasonName, seed: number): Canvas {
  const { look } = TREES[sort] ?? TREES[0]
  return once(`tree${look}${season}${seed}`, () =>
    PLANTED[look]
      ? PLANTED[look](season, seed)
      : species(season, look as Exclude<typeof look, 'fir'>, seed),
  )
}

export const plantedTree = (
  sort: number,
  stage: Stage,
  season: SeasonName,
  seed: number,
): Canvas =>
  stage === 'stump' || stage === 'sprout'
    ? sprout(stage === 'stump' ? 4 : 7)
    : regrown(stage, () => treeOf(sort, season, seed))

function bloom(g: Ctx, x: number, y: number, sort: number) {
  const { shape, colour, heart } = FLOWERS[sort] ?? FLOWERS[0]
  if (shape === 'sun') {
    disc(g, x, y, 3.5, 3.5, colour)
    for (let i = 0; i < 8; i++)
      R(
        g,
        x + Math.cos(i * 0.785) * 4,
        y + Math.sin(i * 0.785) * 4,
        1.5,
        1.5,
        colour,
      )
    disc(g, x, y, 1.5, 1.5, heart)
  } else if (shape === 'star') {
    R(g, x - 2.5, y - 0.5, 6, 2, colour)
    R(g, x - 0.5, y - 2.5, 2, 6, colour)
    R(g, x - 1.5, y - 1.5, 4, 4, colour)
    R(g, x - 0.5, y - 0.5, 2, 2, heart)
  } else if (shape === 'cup') {
    R(g, x - 1.5, y - 1, 4, 3.5, colour)
    R(g, x - 1.5, y - 2, 1, 1, colour)
    R(g, x, y - 2, 1, 1, colour)
    R(g, x + 1.5, y - 2, 1, 1, colour)
    R(g, x - 0.5, y - 0.5, 1, 2, heart)
  } else {
    R(g, x, y - 2, 1, 1, heart)
    R(g, x - 1, y - 1, 3, 3, colour)
    R(g, x - 1.5, y + 1, 4, 1.5, colour)
    R(g, x, y + 2, 1, 0.5, heart)
  }
}

/** A few flowers of one kind. */
export const flower = (sort: number, stage: Stage): Canvas =>
  stage === 'stump'
    ? sprout(4)
    : once(`flower${sort}${stage}`, () =>
        edged(22, 22, (g) => {
          const tall = FLOWERS[sort]?.shape === 'sun' ? 4 : 0
          disc(g, 10.5, 20, 9, 1.5, SOIL)
          for (const [x, y] of [
            [4, 1],
            [16, 0],
            [10, 2],
          ]) {
            const high = stage === 'grown' ? 10 + tall + y : 6 + y
            R(g, x, 20 - high, 1, high, STEM)
            R(g, x - 2, 17 - y, 2, 1, LEAF)
            R(g, x + 1, 15.5 - y, 2, 1, LEAF)
            if (stage === 'grown') bloom(g, x, 19 - high, sort)
            if (stage === 'young') R(g, x - 0.5, 13 - y, 2, 2, LEAF)
          }
        }),
      )

/** The trunk of a felled tree; it lies to the right of the stump. */
export const trunk = () =>
  once('trunk', () =>
    edged(TRUNK.to - TRUNK.from + 3, 11, (g) => {
      const w = TRUNK.to - TRUNK.from
      R(g, 0, 0, w, 10, '#7a4a2a')
      R(g, 0, 0, w, 2, '#a06a3c')
      R(g, 0, 8, w, 2, '#573019')
      for (let i = 0; i < w * 1.2; i++)
        R(
          g,
          hash(i, 8) * (w - 4),
          2 + Math.floor(hash(8, i) * 6),
          3,
          0.5,
          i % 2 ? '#573019' : '#8f5a34',
        )
      disc(g, w - 0.5, 4.5, 2, 5, '#e0b47c')
      disc(g, w - 0.5, 4.5, 1, 3, '#c98f58')
      disc(g, w - 0.5, 4.5, 0.5, 0.5, '#e0b47c')
    }),
  )

/** What is left on the ground when it is sawn up. */
export const sawdust = () =>
  once('sawdust', () => {
    const w = TRUNK.to - TRUNK.from,
      [c, g] = mk(w, 14)
    for (let i = 0; i < 230; i++) {
      const a = hash(i, 3) * Math.PI * 2,
        // Three small heaps where the cuts were
        d = Math.sqrt(hash(3, i)) * 7
      R(
        g,
        ((i % 3) + 0.5) * (w / 3) + Math.cos(a) * d,
        7 + Math.sin(a) * d * 0.4,
        1.5,
        0.5,
        CHIPS[i % CHIPS.length],
      )
    }
    return c
  })

const FRAMES = 9
const falls = new WeakMap<Canvas, Canvas[]>()

/** A tree that tips over to the right; `part` goes from 0 to 1. */
export function tipping(whole: Canvas, part: number): Canvas {
  let frames = falls.get(whole)
  if (!frames) falls.set(whole, (frames = []))
  const n = Math.min(FRAMES - 1, Math.floor(part * FRAMES))
  if (!frames[n]) {
    const [c, g] = mk(whole.h * 2 + 8, whole.h + 12)
    g.imageSmoothingEnabled = false
    g.translate(c.w / 2, c.h - 9)
    g.rotate((n / (FRAMES - 1)) ** 2 * 1.5)
    put(g, whole, -whole.w / 2, 4 - whole.h)
    frames[n] = c
  }
  return frames[n]
}
