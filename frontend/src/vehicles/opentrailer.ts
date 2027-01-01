import { wrap, type Drive } from './drive'
import type { Spot } from './haul'
import type { Model, Tones } from './model'
import type { Vehicle } from './parked'
import { bar, model, wheel } from './parts'
import { TRAILER } from './trailer'
import { loadedAt } from './wares'

const { abs, atan2, hypot, max, min, sin } = Math

/** A small one of sheet metal, a large flat one, and a low one with a ramp. */
export const BOX_TRAILER: Drive = { ...TRAILER, length: 32, width: 21, eye: 31 }
export const FLAT_TRAILER: Drive = {
  ...TRAILER,
  length: 53,
  width: 24,
  eye: 42,
}
export const RAMP_TRAILER: Drive = {
  ...TRAILER,
  length: 47,
  width: 24,
  eye: 38,
}

type At = Model['at']

/** The colours of what lies in the trailers. */
export const GOODS_TONES: Record<string, Tones> = {
  card: ['#dcb07a', '#c98f58', '#9a6a3c'],
  tape: ['#fff3dc', '#ead9b0', '#c8b48a'],
  pumpkin: ['#ffa84a', '#ee8424', '#b85c14'],
  rib: ['#e88a2c', '#cc6a16', '#98480e'],
  leaf: ['#8cc152', '#6fa53f', '#4f8230'],
  bark: ['#8a5a34', '#6f4526', '#50301a'],
  cut: ['#f0cf98', '#e2b878', '#c09455'],
  ring: ['#c99a5c', '#b98548', '#8f6432'],
  red: ['#ee5a44', '#d2342c', '#9c221f'],
  plum: ['#8a6cc0', '#694c9c', '#483272'],
  potato: ['#e2c284', '#c9a262', '#987540'],
  gift: ['#66a8e0', '#3f7fc0', '#2a5690'],
  bow: ['#ffe07a', '#f0bc30', '#b88618'],
  leafA: ['#f0a03a', '#d98424', '#b0661a'],
  leafB: ['#e0662c', '#c04f20', '#963a16'],
  leafC: ['#f4cc4a', '#dcae30', '#b0861e'],
  leafD: ['#a8502c', '#8a3e22', '#682c18'],
  snowA: ['#ffffff', '#eaf2fa', '#c2d2e6'],
  snowB: ['#f2f7fc', '#dce8f4', '#b4c6de'],
  hayA: ['#f4dd8e', '#dcbf68', '#b0913f'],
  hayB: ['#e4c464', '#c8a548', '#9a7c30'],
  dungA: ['#7a5232', '#60402a', '#46301f'],
  dungB: ['#8f6840', '#704c30', '#523824'],
}

/** Each pile fills a place of this size on the floor, seen from its middle. */
const LONG = 11
const WIDE = 8

const box =
  (l: number, w: number, h: number, what: string, tape: string): At =>
  (x, y, z) =>
    abs(x) > l / 2 || abs(y) > w / 2 || z > h
      ? undefined
      : abs(y) < 0.9 || (what === 'gift' && abs(x) < 0.9)
        ? tape
        : what

const crate =
  (fill: string): At =>
  (x, y, z) => {
    const a = abs(x),
      b = abs(y)
    if (a > LONG / 2 || b > WIDE / 2) return undefined
    if (a > LONG / 2 - 0.8 || b > WIDE / 2 - 0.8)
      return z > 5.5 ? undefined : (z | 0) % 3 === 2 ? 'log' : 'wood'
    const bump = hypot(((x + 60) % 3) - 1.5, ((y + 60) % 3) - 1.5)
    if (z >= 4.6 && (z >= 6.2 || bump >= 1.35)) return undefined
    const n = (((x + 60) / 3) | 0) * 3 + (((y + 60) / 3) | 0)
    return n % 5 || fill === 'potato' ? fill : 'leaf'
  }

/** Split wood lies across the trailer, so that its cut ends are seen. */
const wood: At = (x, y, z) => {
  const row = (z / 3.4) | 0,
    along = x + 60 + (row % 2) * 1.8,
    n = (along / 3.6) | 0
  if (row > 2 || abs(x) > LONG / 2 - row * 1.2) return undefined
  const r = hypot((along % 3.6) - 1.8, z - row * 3.4 - 1.7),
    end = WIDE / 2 + 0.4 - ((n * 7 + row * 3) % 3) * 0.5
  if (r > 1.95 || abs(y) > end) return undefined
  return abs(y) < end - 0.7 ? 'bark' : r < 0.8 ? 'ring' : 'cut'
}

const pumpkin: At = (x, y, z) => {
  const r = 4.1,
    up = z - r * 0.8
  if (hypot(x, y) < 0.9 && up > 0 && up < r * 0.8 + 1.6) return 'leaf'
  if (hypot(x, y, up * 1.25) >= r) return undefined
  return abs(sin(atan2(y, x) * 4)) < 0.3 ? 'rib' : 'pumpkin'
}

/** What a pile can be. Messages name it by its place here, so add only at the end. */
export const PILES = [
  'box',
  'wood',
  'pumpkin',
  'gift',
  'red',
  'plum',
  'potato',
  // These only lie in wheelbarrows.
  'leaves',
  'snow',
  'dung',
  'straw',
] as const
export type Pile = (typeof PILES)[number]
/** What is loose takes the shape of what it lies in; on a trailer it would be a heap. */
const loose =
  (what: string): At =>
  (x, y, z) =>
    hypot(x / 5, y / 4, z / 5) < 1 ? what : undefined
export const SHAPES: Record<Pile, At> = {
  box: box(LONG - 1, WIDE - 0.4, 7, 'card', 'tape'),
  wood,
  pumpkin,
  gift: box(8, 7, 6, 'gift', 'bow'),
  red: crate('red'),
  plum: crate('plum'),
  potato: crate('potato'),
  leaves: loose('leafA'),
  snow: loose('snowA'),
  dung: loose('dungA'),
  straw: loose('hayA'),
}

/** From this number on a pile is a whole pallet or a bale, by its place in `WARES`. */
export const PALLET = 50
export const isPallet = (pile: number) => pile >= PALLET
/** Where those stand on the large trailer, which has no room for anything else then. */
export const PALLET_PLACES = [16.6, 0, -16.6]

/** The places for piles, the front ones first. */
const places = (along: number[], across: number) =>
  along.flatMap((x) => [-across, across].map((y) => [x, y] as const))
export const BOX_PLACES = places([7.2, -7.2], 4.1)
export const FLAT_PLACES = places([19, 6.5, -6.5, -19], 4.9)

const under = (
  half: number,
  wide: number,
  axles: number[],
  eye: number,
  floor: number,
  x: number,
  y: number,
  z: number,
) => {
  const b = abs(y)
  for (const at of axles) {
    const part = wheel(x, b, z, at, 4.2, wide - 0.4, wide + 3)
    if (part) return part === 'rim' ? 'chrome' : part
    const guard = hypot(x - at, z - 4.2)
    if (guard > 4.7 && guard < 5.7 && z > 4.6 && b > wide && b < wide + 3.2)
      return 'black'
  }
  const pole = bar(x, b, z, half - 1, eye, 5)
  if (pole) return pole
  // The small wheel on which it stands alone
  if (abs(x - eye + 6) < 1 && y > 1.2 && y < 2.6 && z < 9)
    return z < 2.4 ? 'tyre' : 'chrome'
  if (abs(x) >= half || b >= wide) return undefined
  if (x < 1 - half && z > floor - 2.4 && z < floor + 0.2)
    return b > wide - 3.4 ? 'rear' : b < 2.6 ? 'plate' : 'black'
  return z > floor - 1.6 && z < floor ? 'black' : undefined
}

const loaded = (
  piles: readonly number[],
  spots: readonly (readonly [number, number])[],
  floor: number,
  x: number,
  y: number,
  z: number,
) => {
  if (z < floor) return undefined
  for (let i = 0; i < piles.length && i < spots.length; i++) {
    const a = x - spots[i][0],
      b = y - spots[i][1]
    // Most are somewhere else, which is seen at once.
    if (abs(a) > LONG / 2 + 1 || abs(b) > WIDE / 2 + 1) continue
    const part = SHAPES[PILES[piles[i]]]?.(a, b, z - floor)
    if (part) return part
  }
  return undefined
}

export const boxTrailer = (piles: readonly number[]): Model =>
  model(76, 28, 28, (x, y, z) => {
    const half = 15.5,
      wide = 9,
      floor = 6.5,
      low = under(half, wide, [-1], BOX_TRAILER.eye!, floor, x, y, z)
    if (low) return low
    const a = abs(x),
      b = abs(y)
    if (a >= half || b >= wide || z < floor) return undefined
    const end = a > half - 1,
      side = b > wide - 1
    if (end || side)
      return z < 14
        ? z > 13
          ? 'chrome'
          : a % 7.6 < 0.7 || (end && side)
            ? 'shade'
            : 'paint'
        : undefined
    return z < floor + 0.6
      ? 'wood'
      : loaded(piles, BOX_PLACES, floor + 0.6, x, y, z)
  })

export const flatTrailer = (piles: readonly number[]): Model => {
  const pallets = piles.filter(isPallet)
  return model(98, 30, 28, (x, y, z) => {
    const half = 26,
      wide = 10.6,
      floor = 8,
      low = under(half, wide, [-6, 4], FLAT_TRAILER.eye!, floor, x, y, z)
    if (low) return low
    const a = abs(x),
      b = abs(y)
    if (a >= half || b >= wide || z < floor) return undefined
    const end = a > half - 1,
      side = b > wide - 1
    if (end || side) {
      if (z >= 13.5) return undefined
      if ((end && side) || (side && a < 0.8)) return 'chrome'
      return z > 12.6 ? 'paint' : (z | 0) % 3 === 1 ? 'log' : 'wood'
    }
    if (z < floor + 0.6) return 'wood'
    if (!pallets.length) return loaded(piles, FLAT_PLACES, floor + 0.6, x, y, z)
    for (const [i, at] of PALLET_PLACES.entries()) {
      const part =
        i < pallets.length &&
        abs(x - at) < 7.6 &&
        loadedAt(pallets[i] - PALLET, x - at, y, z - floor - 0.6)
      if (part) return part
    }
    return undefined
  })
}

const DECK = 6.2
const HALF = 23
/** How far the ramp reaches behind the trailer when it is down. */
export const RAMP = 16

/** A vehicle on the deck: its shape, its place, and which materials are its own. */
export interface Rider {
  shape: Model
  slot: number
  own: Record<string, unknown>
}
/** Where they stand, along and across: one alone in the middle, or two side by side. */
const SLOTS = [
  [0, 0],
  [1.5, -5],
  [-2.5, 4.8],
] as const

const PREFIX = 'rider'
/** The tones of a vehicle on the deck, under names of their own. */
export const riderTones = <T>(
  slot: number,
  tones: Record<string, T>,
): Record<string, T> =>
  Object.fromEntries(
    Object.entries(tones).map(([name, tone]) => [
      `${PREFIX}${slot}:${name}`,
      tone,
    ]),
  )

export const rampTrailer = (riders: readonly Rider[], open: boolean): Model =>
  // The ramp reaches further back than the drawbar to the front.
  model(94, 31, 42, (x, y, z) => {
    const wide = 10.6,
      floor = DECK - 0.7,
      low = under(HALF, wide, [-5, 4], RAMP_TRAILER.eye!, floor, x, y, z)
    if (low) return low
    const a = abs(x),
      b = abs(y)
    if (a < HALF && b < wide && z >= floor) {
      if (z < DECK)
        return b > wide - 1 ? 'paint' : (x + 60) % 4 < 0.7 ? 'log' : 'wood'
      const rail = z > 10 || a % 11 < 0.9 || a > HALF - 1
      if (z < 11 && b > wide - 1 && rail) return 'paint'
      if (
        z < 15 &&
        x > HALF - 1 &&
        (z > 14 || abs(b - 5) < 0.6 || b > wide - 1)
      )
        return 'paint'
    }
    const far = -HALF - x
    if (open) {
      const high = floor * (1 - far / RAMP) + 0.6
      if (
        far > -0.5 &&
        far < RAMP &&
        b < wide - 1 &&
        z < high &&
        z > high - 1.4
      )
        return far % 3.2 < 0.8 ? 'shade' : 'steel'
    } else if (far > -1 && far < 0 && b < wide - 1 && z >= floor && z < 14)
      if (z > 13 || b % 3 < 0.7 || (z | 0) % 3 === 0) return 'steel'
    if (z < DECK) return undefined
    for (const { shape, slot, own } of riders) {
      const [along, across] = SLOTS[slot],
        part = shape.at(x - along, y - across, z - DECK)
      if (part) return part in own ? `${PREFIX}${slot}:${part}` : part
    }
    return undefined
  })

/** A vehicle on the ramp trailer or on the way onto it or off it. */
export interface Stowed {
  trailer: Vehicle
  slot: number
  /** 0 is on the ground, 1 on the deck. */
  part: number
  up: boolean
  /** Where the trailer was in the last picture. */
  at?: [number, number]
  /** Where it stood or will stand, as seen from the trailer. */
  ground: Spot
}

/** Where a vehicle of this size stands after it was let down. */
export const behind = ({ length }: Drive): Spot => ({
  along: -HALF - RAMP - 3 - length / 2,
  across: 0,
  turn: 0,
})

/** The way leads to the foot of the ramp first, and then straight up. */
const FOOT = 0.4

/** Where it is at this moment, and how high above the ground. */
export function stowedSpot(
  { slot, part, ground }: Stowed,
  size: Drive,
): Spot & { high: number } {
  const [along, across] = SLOTS[slot],
    foot = behind(size).along,
    mix = (a: number, b: number, t: number) => a + (b - a) * t
  if (part < FOOT) {
    const t = part / FOOT
    return {
      along: mix(ground.along, foot, t),
      across: mix(ground.across, across, t),
      turn: wrap(ground.turn) * (1 - t),
      high: 0,
    }
  }
  const now = mix(foot, along, (part - FOOT) / (1 - FOOT))
  return {
    along: now,
    across,
    turn: 0,
    high: DECK * max(0, min(1, (now + size.length / 4 + HALF + RAMP) / RAMP)),
  }
}
