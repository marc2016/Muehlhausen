import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  mk,
  noise,
  outline,
  R,
  rgb,
  type Rgb,
} from './art'
import type { View } from './life'
import { dotsOf, letters, widthOf } from './halls'
import { facade } from './houses'
import { type Building, type GameMap, type Item, M } from './map'
import { type Big, edged } from './works'

/**
 * The fire station with its yard. Plan, roof, paving and the drain are those of the aerial
 * image; nobody had a picture of its front, so that and what stands around are invented.
 *
 * Its gate is a real hole in the picture of the building: behind it lies the floor of the
 * garage, which is part of the ground, and whoever drives in is seen through it.
 */

/** The gate: its middle from the left of the building, half its width and its height. */
export const GATE = { at: 37, half: 23, high: 42 }
/** So far one can drive in. */
const BAY = 70
/** So thick is the closed gate. */
const THICK = 5
/** The walls at the eaves, and the ridge, which is not in the middle. */
const EAVES = 50,
  RIDGE = { at: 76, high: 80 },
  ROOF_DEEP = 66

const INK = '#2f2a2c',
  SNOW = '#f4f8fc',
  RED = '#c8322a',
  DARK_RED = '#8f2019',
  WHITE = '#f8f7f2'

/** How high the gable is at this place. */
const gable = (x: number, w: number) =>
  x < RIDGE.at
    ? EAVES + ((RIDGE.high - EAVES) * x) / RIDGE.at
    : RIDGE.high - ((RIDGE.high - EAVES - 12) * (x - RIDGE.at)) / (w - RIDGE.at)

function pane(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  lit: boolean,
) {
  R(g, x - 1, y - 1, w + 2, h + 2, WHITE)
  R(g, x, y, w, h, lit ? '#ffd98a' : '#6ea3b8')
  R(g, x, y, w, h * 0.4, lit ? '#fff0bd' : '#a5d3df')
  if (!lit) R(g, x + w * 0.2, y, w * 0.2, h, '#c9e8ee')
  R(g, x + w / 2 - 0.5, y, 1, h, WHITE)
  R(g, x - 2, y + h + 1, w + 4, 1.5, '#b9b4a8')
}

/** The building, and how far it reaches to the left of its place. */
export function fireHouse(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const over = 3,
    w = b.w * M,
    W = w + over * 2,
    H = ROOF_DEEP + RIDGE.high + 2,
    [c, g] = mk(W, H),
    top = (x: number) => H - gable(Math.max(0, Math.min(w, x - over)), w) - 2,
    left = over + GATE.at - GATE.half
  facade(g, over, H - RIDGE.high, w, RIDGE.high, 'creme')
  facade(g, over, H - 13, w, 13, 'rot')
  R(g, over, H - 13.5, w, 1, '#d8d2c4')
  R(g, over, H - 3, w, 3, '#8a8680')
  // Above the gate
  R(g, left - 2.5, H - GATE.high - 2.5, GATE.half * 2 + 5, GATE.high + 2.5, RED)
  R(g, left - 2.5, H - GATE.high - 2.5, GATE.half * 2 + 5, 0.5, '#ee6a58')
  const name = 'FEUERWEHR',
    wide = widthOf(name, 1.5)
  R(g, 28.5, H - 60, wide + 5, 14.5, INK)
  R(g, 29, H - 59.5, wide + 4, 13.5, RED)
  R(g, 29, H - 59.5, wide + 4, 0.5, '#ee6a58')
  letters(g, name, 31, H - 58, 1.5, lit ? '#fff3c0' : WHITE)
  // A flame in the gable
  disc(g, RIDGE.at + over, H - 69, 5.5, 5.5, WHITE)
  disc(g, RIDGE.at + over, H - 69, 4.5, 4.5, RED)
  disc(g, RIDGE.at + over, H - 67.5, 2, 2.5, '#ffd24a')
  R(g, RIDGE.at + over - 0.5, H - 73, 1.5, 4, '#ffd24a')
  // Window, entrance and window
  pane(g, 68.5, H - 32, 9, 13, lit)
  const at = over + (b.door?.[0] ?? 10.75) * M
  R(g, at - 7, H - 25, 14, 25, WHITE)
  R(g, at - 5.5, H - 23.5, 11, 23.5, DARK_RED)
  R(g, at - 5.5, H - 23.5, 11, 1, RED)
  R(g, at - 3.5, H - 21, 7, 9, lit ? '#ffd98a' : '#a5d3df')
  R(g, at - 3.5, H - 16, 7, 0.5, WHITE)
  R(g, at + 3.5, H - 10, 1, 3, '#e4e8ee')
  R(g, at - 9, H - 28, 18, 2.5, sn ? SNOW : '#59606d')
  R(g, at - 8, H - 1.5, 16, 1.5, '#b9b4a8')
  pane(g, 102, H - 32, 8, 13, lit)
  // Blue lamp beside the gate, and floodlights for the yard
  R(g, 65, H - 41, 3, 1, INK)
  disc(g, 66.5, H - 38, 1.5, 2, lit ? '#9fd4ff' : '#3a7ad8')
  for (const x of [left + 4, left + GATE.half * 2 - 8]) {
    R(g, x, H - GATE.high - 4, 5, 2.5, INK)
    R(g, x + 0.5, H - GATE.high - 2.5, 4, 1, '#fff0bd')
  }
  // The roof of metal: both sides slope down from the ridge, the newer one is paler.
  const old = sn
      ? ['#e3ecf6', '#d3dfed', '#c3d1e3']
      : ['#b04535', '#c05443', '#8d3327'],
    young = sn
      ? ['#f1f6fb', '#e4edf7', '#d0dcea']
      : ['#cf7a68', '#dd8e7c', '#ab5d4d']
  for (let x = 0; x < W; x += 0.5) {
    const edge = top(x),
      tones = x - over < RIDGE.at ? old : young
    g.clearRect(x, 0, 0.5, edge)
    for (let y = 0; y < ROOF_DEEP; y += 0.5) {
      const rib = y % 3,
        k = hash(Math.floor(x / 9), Math.floor(y / 3), 985)
      let tone = rib < 0.5 ? tones[2] : rib < 1.5 ? tones[1] : tones[0]
      // Sheets lie one above the other, and some have faded.
      if (!sn && (x - over) % 26 < 0.5) tone = tones[2]
      else if (!sn && k < 0.07) tone = tones[1]
      R(g, x, edge - ROOF_DEEP + y, 0.5, 0.5, tone)
    }
    R(g, x, edge - 2, 0.5, 3, sn ? '#ffffff' : WHITE)
    R(g, x, edge + 1, 0.5, 1.5, 'rgba(30,25,45,.35)')
  }
  const ridge = RIDGE.at + over,
    peak = top(ridge)
  R(g, ridge - 1, peak - ROOF_DEEP, 2, ROOF_DEEP, sn ? '#ffffff' : '#d9695a')
  R(g, ridge + 1, peak - ROOF_DEEP, 0.5, ROOF_DEEP, old[2])
  // The siren that calls the volunteers
  const s = peak - 40
  R(g, ridge - 0.5, s + 5, 1.5, 9, '#6c727d')
  disc(g, ridge, s + 5, 5, 2, '#8a919c')
  R(g, ridge - 4, s, 8.5, 4, '#c9ced6')
  disc(g, ridge, s, 5, 2, sn ? SNOW : '#e4e8ee')
  // A skylight
  for (const x of [26, 48]) {
    const y = top(x + 5) - 38
    R(g, x - 1, y - 1, 12, 15, '#8f97a4')
    R(g, x, y, 10, 13, sn ? SNOW : '#a5d3df')
    if (!sn) R(g, x + 1, y + 1, 3, 11, '#dff3f7')
  }
  g.clearRect(left, H - GATE.high, GATE.half * 2, GATE.high)
  return { c: outline(c, INK), ov: over }
}

/** What is lit at night: from the left and above the ground. */
export const FIRE_LIGHTS: [number, number][] = [
  [GATE.at - 13, GATE.high],
  [GATE.at + 13, GATE.high],
  [70, 26],
  [103, 26],
]

/** The gate rolled up so far, from 0, closed, to 1. */
function shutter(up: number, lit: boolean): Canvas {
  const w = GATE.half * 2,
    h = Math.max(4, Math.round(GATE.high * (1 - up) * 2) / 2),
    [c, g] = mk(w, h),
    // The panels go up together; what has passed the lintel is not seen.
    gone = GATE.high - h
  R(g, 0, 0, w, h, RED)
  for (let n = 0; n < 6; n++) {
    const y = n * 7 - gone
    R(g, 0, y, w, 0.5, '#ee6a58')
    R(g, 0, y + 6, w, 1, DARK_RED)
    // A row of windows
    if (n === 2)
      for (let i = 0; i < 4; i++) {
        R(g, 3 + i * 10.5, y + 1, 8.5, 4.5, INK)
        R(g, 3.5 + i * 10.5, y + 1.5, 7.5, 3.5, lit ? '#ffd98a' : '#8cc0cf')
        R(g, 4 + i * 10.5, y + 1.5, 2, 3.5, lit ? '#fff0bd' : '#c9e8ee')
      }
  }
  const handle = 31 - gone
  if (handle > 0) R(g, w / 2 - 3, handle, 6, 1, WHITE)
  R(g, 0, h - 1.5, w, 1.5, INK)
  for (let x = 0; x < w; x += 6) R(g, x, h - 1.5, 3, 1.5, '#ffcf1f')
  return c
}

const STEPS = 20,
  /** So many seconds the gate takes. */
  SLOW = 1.6

interface Spot {
  x: number
  y: number
}
export interface Roller extends Spot {
  /** Half of what it is long; 0 for somebody on foot. */
  half: number
}

/** The gate of the fire station, which opens for whoever comes close. */
export class FireGate {
  /** From 0, closed, to 1. */
  up = 0
  private readonly map: GameMap
  private readonly at: Spot | null
  private readonly id = {}
  private readonly pictures = new Map<string, Canvas>()

  constructor(map: GameMap) {
    this.map = map
    this.at = map.gateway
    map.gateShut = true
  }

  /** Returns true when it begins to move. */
  update(seconds: number, all: Iterable<Roller>): boolean {
    const { at, up } = this
    if (!at) return false
    const open = [...all].some((one) => wanted(at, one))
    this.up = Math.max(0, Math.min(1, up + (open ? seconds : -seconds) / SLOW))
    this.map.gateShut = this.up < 0.8
    return (up === 0 && this.up > 0) || (up === 1 && this.up < 1)
  }

  view(view: View): Item[] {
    const { at, map } = this
    if (
      !at ||
      at.x + GATE.half < view.x ||
      at.x - GATE.half > view.x + view.w ||
      at.y < view.y ||
      at.y - GATE.high > view.y + view.h
    )
      return []
    const step = Math.round(this.up * STEPS),
      name = `${step},${map.litHouses}`
    let c = this.pictures.get(name)
    if (!c) this.pictures.set(name, (c = shutter(step / STEPS, map.litHouses)))
    return [
      {
        id: this.id,
        c,
        x: at.x - GATE.half,
        y: at.y - GATE.high,
        // In front of the building and of what stands in it
        base: at.y + 0.2,
      },
    ]
  }
}

/** Does the gate open for this one, or stay open so that it is not hit? */
export function wanted(at: Spot, { x, y, half }: Roller) {
  const dx = Math.abs(x - at.x),
    dy = y - at.y
  if (dx > GATE.half + (half ? 22 : 4)) return false
  return half ? dy > -BAY && dy < half + 62 : dy > -BAY && dy < 30
}

/** Is this place in the garage? There is no wall, only the gate if it is `shut`. */
export function inBay(at: Spot, x: number, y: number, shut: boolean) {
  const dy = y - at.y
  return (
    Math.abs(x - at.x) < GATE.half && dy > -BAY && dy < (shut ? -THICK : 0.01)
  )
}

/* The yard */

const list = (tones: string[]) => tones.map((tone) => rgb(tone)),
  STONES = list(['#bdb5a8', '#c9c2b6', '#b0a89b', '#958d81', '#c3b7a5']),
  COLD = list(['#aeb0b4', '#bbbdc1', '#a1a3a8', '#878a91', '#b4b6bb']),
  WHITE_LINE = rgb('#f1efe6'),
  YELLOW = rgb('#e9bf3a'),
  IRON = list(['#3a3d45', '#6c727d']),
  FLAKES = list(['#f3f8fd', '#dde8f4']),
  FLOOR = list(['#7d7a80', '#74717a', '#8a878d']),
  PAINT = 1.2

/** The letters on the ground: the dots of each of their rows. */
let written: string[] | undefined
function onGround(u: number, v: number) {
  if (!written) {
    const dots = dotsOf('FEUERWEHR')
    written = dots[0].map((_, row) => dots.map((one) => one[row]).join('0'))
  }
  return written[Math.floor(v)]?.[Math.floor(u)] === '1'
}

/**
 * The ground of the yard and of the garage, seen from the foot of the gate. `rim` says
 * that the paving ends close by. In winter the volunteers keep it clear of snow.
 */
export function forecourt(
  x: number,
  y: number,
  rim: boolean,
  win: boolean,
): Rgb {
  const X = Math.floor(x * 2),
    Y = Math.floor(y * 2)
  if (y < 0) return garage(x, y, X, Y)
  const h = hash(X, Y, 986)
  // The drain runs across the yard, as on the aerial image.
  if (y >= 46 && y < 49 && x > -42 && x < 68) {
    if (y < 46.5 || y >= 48.5) return IRON[1]
    return ((X % 4) + 4) % 4 < 2 ? IRON[0] : IRON[1]
  }
  const tones = win ? COLD : STONES,
    worn = noise(x, y, 5, 987) < 0.17 || h < 0.07
  if (win) {
    const lies = noise(x, y, 26, 988) * 0.75 + noise(x, y, 7, 989) * 0.25
    if (rim || lies > 0.66) return FLAKES[h < 0.12 ? 1 : 0]
  }
  if (!worn) {
    // The lane in front of the gate stays free.
    if (y > 3 && y < 44 && Math.abs(Math.abs(x) - GATE.half - 3) < PAINT)
      return WHITE_LINE
    if (y > 4 && y < 42 && Math.abs(x) < GATE.half && (x + y + 400) % 22 < 2)
      return YELLOW
    // Below the drain it says for whom.
    if (y >= 58 && y < 72 && x >= -40 && x < 41)
      if (onGround((x + 40) / 1.5, (y - 58) / 2)) return WHITE_LINE
    // Places for the cars of the volunteers
    if (x > 50 && x < 68 && y > 54 && y < 124 && (y - 56) % 24 < PAINT * 1.5)
      return WHITE_LINE
  }
  // Around the yard lies a row of dark stones.
  if (rim)
    return X % 10 === 0 || Y % 10 === 0
      ? tones[3]
      : h < 0.5
        ? tones[2]
        : tones[3]
  // Stones of concrete in the pattern of a herringbone, two to one
  const a = Math.floor(X / 6),
    b = Math.floor(Y / 6),
    turn = (((a + b) % 4) + 4) % 4,
    u = ((X % 6) + 6) % 6,
    v = ((Y % 6) + 6) % 6,
    flat = turn < 2,
    first = turn % 2 === 0
  if (flat ? v === 0 || (first && u === 0) : u === 0 || (first && v === 0))
    return tones[3]
  const one = flat ? [first ? a : a - 1, b] : [a, first ? b : b - 1],
    m = hash(one[0], one[1], 990),
    stain = noise(x, y, 40, 991)
  if (stain > 0.72 && h < 0.35) return tones[2]
  return m < 0.16
    ? tones[2]
    : m > 0.84
      ? tones[4]
      : m > 0.6
        ? tones[1]
        : tones[0]
}

/** Floor and back wall of the garage, as far as the gate shows them. */
function garage(x: number, y: number, X: number, Y: number): Rgb {
  if (y > -15) {
    if (Math.abs(Math.abs(x) - 15) < 0.8) return YELLOW
    return FLOOR[hash(X, Y, 992) < 0.12 ? 1 : y > -2 ? 2 : 0]
  }
  // Jackets and helmets on their hooks along the wall
  const n = Math.floor((x + 24) / 6),
    u = (((x + 24) % 6) + 6) % 6
  if (y > -16) return rgb('#4a4750')
  if (y > -31 && y < -19 && u > 1 && u < 5)
    return rgb(y > -24.5 && y < -23 ? '#e8e060' : n % 3 ? '#2c3350' : '#383f60')
  if (y > -36 && y < -32 && u > 1.2 && u < 4.8)
    return rgb(y > -33 ? '#a89030' : '#f0e088')
  return rgb(y < -38 ? '#57545e' : '#67646e')
}

/* What stands around the yard */

/** A mast at which the hoses dry. */
const mast = (sn: boolean) =>
  edged(30, 100, (g) => {
    R(g, 14, 2, 2.5, 97, '#a9afb8')
    R(g, 14, 2, 1, 97, '#d5d9de')
    R(g, 3, 5, 24, 2, '#8a919c')
    line(g, 15, 14, 5, 7, 1, '#8a919c')
    line(g, 15, 14, 25, 7, 1, '#8a919c')
    for (const [x, long, tone] of [
      [3.5, 74, '#e6dfca'],
      [8, 66, '#d9cfb4'],
      [20, 78, '#e6dfca'],
      [24.5, 60, '#c8463a'],
    ] as const) {
      R(g, x, 7, 2, long, tone)
      R(g, x + 1.5, 7, 0.5, long, 'rgba(40,30,30,.3)')
      R(g, x - 0.5, 7 + long, 3, 2.5, '#8a919c')
    }
    R(g, 11.5, 95, 7.5, 4, '#8f8c86')
    R(g, 13, 0, 4.5, 2, sn ? SNOW : '#6c727d')
  })

const hydrant = (sn: boolean) =>
  edged(12, 20, (g) => {
    R(g, 4, 4, 5, 15, RED)
    R(g, 4, 4, 1, 15, '#ee6a58')
    R(g, 8, 4, 1, 15, DARK_RED)
    R(g, 3, 1, 7, 3, sn ? SNOW : '#d9dde2')
    R(g, 5, 0, 3, 1, sn ? SNOW : '#a9afb8')
    for (const x of [0.5, 9]) {
      R(g, x, 8, 3.5, 4, '#a9afb8')
      R(g, x, 8, 3.5, 1, '#e4e8ee')
    }
    R(g, 3, 17, 7, 2.5, '#8f8c86')
  })

/** The trailer with the pump, below its roof beside the hall. */
const carport = (sn: boolean) =>
  edged(30, 50, (g) => {
    R(g, 1, 20, 28, 29, '#4a4750')
    R(g, 5, 24, 20, 17, RED)
    R(g, 5, 24, 20, 1, '#ee6a58')
    R(g, 5, 35, 20, 2, WHITE)
    for (let y = 26; y < 34; y += 1.5) R(g, 8, y, 14, 0.5, '#a9afb8')
    for (const x of [7, 20]) R(g, x, 38, 3, 2, '#ffb040')
    R(g, 6, 41, 18, 2, INK)
    for (const x of [5.5, 20.5]) R(g, x, 41, 4, 7, '#25242c')
    for (const x of [0, 27.5]) R(g, x, 18, 2.5, 32, '#8b5a3f')
    R(g, 0, 0, 30, 19, sn ? SNOW : '#b5bac1')
    if (!sn) for (let x = 2; x < 30; x += 3) R(g, x, 0, 0.5, 19, '#8a919c')
    R(g, 0, 18, 30, 2, '#6c4630')
  })

/** A house front of boards with flaps, at which the young ones aim with water. */
const target = (sn: boolean) =>
  edged(36, 40, (g) => {
    for (const x of [3, 31]) R(g, x, 12, 2, 27, '#6c4630')
    for (let y = 13; y < 33; y += 4) {
      R(g, 2, y, 32, 3.5, '#b98550')
      R(g, 2, y + 3, 32, 0.5, '#7a5432')
    }
    for (let y = 0; y < 12; y += 0.5)
      R(g, 17 - y * 1.4, y, 2 + y * 2.8, 0.5, y < 2 && sn ? SNOW : '#a8442f')
    for (const [x, burns] of [
      [7, true],
      [21, false],
    ] as const) {
      R(g, x - 1, 15, 10, 12, WHITE)
      R(g, x, 16, 8, 10, '#33343c')
      if (!burns) continue
      disc(g, x + 4, 23, 2.5, 3, '#f08a2c')
      disc(g, x + 4, 24, 1, 1.5, '#ffe070')
    }
  })

/** Nobody parks in front of the yard. */
const notice = (sn: boolean) =>
  edged(46, 36, (g) => {
    for (const x of [6, 38]) R(g, x, 14, 2, 22, '#8a919c')
    R(g, 0, 0, 46, 21, RED)
    R(g, 1, 1, 44, 19, WHITE)
    letters(g, 'FEUERWEHR', 23 - widthOf('FEUERWEHR', 0.5) / 2, 3, 0.5, RED)
    letters(g, 'EINFAHRT', 23 - widthOf('EINFAHRT', 0.5) / 2, 8.5, 0.5, INK)
    letters(
      g,
      'FREI HALTEN',
      23 - widthOf('FREI HALTEN', 0.5) / 2,
      14,
      0.5,
      INK,
    )
    if (sn) R(g, 0, -0.5, 46, 1.5, SNOW)
  })

/** The flag of the brigade */
const flag = (sn: boolean) =>
  edged(34, 84, (g) => {
    R(g, 3, 2, 1.5, 81, '#e4e8ee')
    R(g, 4, 2, 0.5, 81, '#8a919c')
    R(g, 2.5, 0, 2.5, 2, sn ? SNOW : '#ffcf1f')
    for (let x = 0; x < 27; x += 0.5) {
      const y = 4 + Math.sin(x / 5) * 1.5
      R(g, 5 + x, y, 0.5, 6, RED)
      R(g, 5 + x, y + 6, 0.5, 6, WHITE)
      if (Math.sin(x / 5 + 1) > 0.6)
        R(g, 5 + x, y, 0.5, 12, 'rgba(30,25,50,.12)')
    }
    R(g, 1, 80, 6, 3, '#8f8c86')
  })

type Draw = (sn: boolean) => Big
const thing = (
  solid: [half: number, deep: number],
  reach: [side: number, up: number],
  draw: Draw,
) => ({ solid, reach, draw: (season: string) => draw(season === 'winter') })

/** Kinds of things on the map, see `YARD`. */
export const FIRE_THINGS = {
  fire_mast: thing([0.5, 0.6], [18, 104], mast),
  fire_hydrant: thing([0.4, 0.5], [10, 24], hydrant),
  fire_carport: thing([1.9, 2.6], [20, 54], carport),
  fire_target: thing([2.1, 0.6], [22, 44], target),
  fire_notice: thing([2.3, 0.4], [26, 40], notice),
  fire_flag: thing([0.3, 0.4], [34, 88], flag),
}
