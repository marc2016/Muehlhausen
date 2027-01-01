import { barrels, hopPole } from './breweryArt'
import { pizzaTable, pizzeriaFront } from './pizzeria'
import { barrelTable, beerTable } from './pubArt'
import { TERRACE } from './tavernaArt'
import { bakeryFront, crates, pavementBoard, shopFront } from './shop'
import type { Building, Goal } from './map'
import { type Chain, chain, chainOf, garland, windowLights } from './festive'
import {
  raw,
  mk,
  put,
  half,
  R,
  pixels,
  mix,
  hash,
  noise,
  rgb,
  line,
  bulb,
  disc,
  outline,
  SEASONS,
  blob,
  wall,
  timber,
  flowers,
  ROOF,
  rpix,
  plate,
  type Ctx,
  type Season,
  type SeasonName,
} from './art'
import { FENCES, fence } from './works'
// Houses as they stand in Mühlhausen today: brick or plaster, one to three storeys, gabled,
// hipped or flat roofs, white windows with roller shutters. Uses the helpers of art.js.
const BRICK: Record<string, string[] | undefined> = {
  rot: ['#8a4634', '#a95a43', '#b7664c', '#c67a5c'],
  dunkel: ['#5c332c', '#74433a', '#824c41', '#965c4e'],
  sand: ['#a88a62', '#c4a67a', '#d0b387', '#ddc49b'],
  klinker: ['#8f8c86', '#a9a69f', '#b7b4ac', '#c9c6bd'],
}
/** Upright boards: the joint, then three shades. */
const BOARDS: Record<string, string[] | undefined> = {
  holz: ['#3f2c20', '#5d4331', '#6b4e39', '#7a5b44'],
  rotholz: ['#4f1d17', '#7c3026', '#8b382c', '#9a4536'],
}
/** Small slates, each row shifted by half a slate. */
const SLATE = ['#353c47', '#48505d', '#535c6a', '#616b7a']
const PLASTER: Record<string, string[] | undefined> = {
  weiss: ['#f3f0e8', '#e2ddd0'],
  creme: ['#f1e3bd', '#dfcd9f'],
  grau: ['#cfd0cf', '#b9bbbc'],
  // Only painters bring these.
  gelb: ['#f3cf74', '#dfb95c'],
  blau: ['#b9d2e2', '#a2bdd0'],
  rosa: ['#eec2b2', '#dbab9a'],
  gruen: ['#c6d7ab', '#b1c394'],
}
export const TILES: Record<string, string[]> = {
  rot: ['#8f3626', '#ab4630', '#c25a3c', '#6b2519'],
  braun: ['#5f3c2f', '#765040', '#8f6650', '#432820'],
  anthrazit: ['#3d4350', '#4c5362', '#626a7b', '#2a2e39'],
  grau: ROOF.grau,
  hell: ROOF.hell,
  gruen: ROOF.gruen,
  snow: ROOF.snow,
}
function facade(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: string,
) {
  const b = BRICK[kind],
    p = PLASTER[kind]
  if (b) {
    const joint = mix(b[0], '#b9b0a2', 0.35) // running bond with light joints
    pixels(g, x, y, w, h, (X: number, Y: number) => {
      const r = (Y / 3) | 0,
        u = X + (r & 1) * 4
      if (Y % 3 === 2 || u % 8 === 7) return joint
      const k = hash(u >> 3, r, w)
      return k < 0.1 ? b[0] : k < 0.38 ? b[1] : k < 0.86 ? b[2] : b[3]
    })
  } else if (p)
    pixels(g, x, y, w, h, (X: number, Y: number) => {
      const k = hash(X, Y, w),
        n = noise(X, Y, 26, w)
      return k < 0.07
        ? p[1]
        : n > 0.74
          ? mix(p[0], p[1], 0.45)
          : k > 0.97
            ? '#ffffff'
            : p[0]
    })
  else if (BOARDS[kind]) {
    const c = BOARDS[kind]!
    pixels(g, x, y, w, h, (X: number, Y: number) => {
      const i = (X / 5) | 0
      if (X % 5 === 4) return c[0]
      return hash(X, Y >> 3, i) < 0.12 ? c[1] : c[1 + ((hash(i, 3, w) * 3) | 0)]
    })
  } else if (kind === 'schiefer')
    pixels(g, x, y, w, h, (X: number, Y: number) => {
      const r = (Y / 4) | 0,
        u = X + (r & 1) * 3
      if (Y % 4 === 3 || u % 6 === 5) return SLATE[0]
      return SLATE[1 + ((hash((u / 6) | 0, r, w) * 3) | 0)]
    })
  else {
    if (kind === 'fachrot') R(g, x, y, w, h, '#a3382c')
    else wall(g, x, y, w, h, 'fach')
    timber(g, x, y, w, h, 16)
    return
  }
  R(g, x, y, 1, h, 'rgba(255,255,255,.18)')
  R(g, x + w - 2, y, 2, h, 'rgba(40,20,20,.18)')
}
function pane(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  sn: boolean,
  shut: number,
) {
  R(g, x - 1, y - 1, w + 2, h + 2, '#5a544e')
  R(g, x - 0.5, y - 0.5, w + 1, h + 1, '#fbfaf5')
  pixels(g, x + 0.5, y + 0.5, w - 1, h - 1, (X: number, Y: number) => {
    const d = X + Y
    return d % 23 > 17 && Y > 5
      ? '#a9cddd'
      : Y < 6
        ? '#8fb9cf'
        : Y > h * 2 - 8
          ? '#4a7088'
          : '#5c86a0'
  })
  // Curtains at the sides, a plant on the sill.
  const k = hash(x, y, w)
  if (k < 0.7)
    for (const [a, d] of [
      [x + 0.5, 1],
      [x + w - 2.5, -1],
    ]) {
      R(g, a, y + 0.5, 2, h - 2, '#eeeae0')
      R(g, a + (d > 0 ? 0.5 : 1), y + 0.5, 0.5, h - 2, '#cfc9bb')
    }
  if (k > 0.55) {
    R(g, x + w * 0.3, y + h - 3, 2, 2, '#b5623e')
    R(g, x + w * 0.3 - 0.5, y + h - 5, 3, 2, '#4f8f3e')
    R(g, x + w * 0.3, y + h - 5.5, 1, 1, '#7cc24c')
  }
  if (w > 9) R(g, x + w / 2 - 0.5, y, 1, h, '#fbfaf5')
  R(g, x + w / 2 + 0.5, y + h / 2, 0.5, 1.5, '#8a8f98')
  if (shut) {
    R(g, x, y, w, shut, '#d9d5ca')
    for (let i = 1; i < shut; i++) R(g, x, y + i, w, 0.5, '#b5b0a3')
    R(g, x, y + shut - 0.5, w, 0.5, '#8f8a7e')
  }
  R(g, x - 2, y + h + 1, w + 4, 1.5, sn ? '#fff' : '#c9c4b8')
  R(g, x - 2, y + h + 2, w + 4, 0.5, '#8f8a7e')
  R(g, x - 1, y + h + 2.5, w + 2, 0.5, 'rgba(0,0,0,.22)')
}
const DOORS = ['#f4f2ea', '#6b3f28', '#3f4a58', '#3f6b4b', '#8c2f2a', '#2f5570']
function entrance(g: Ctx, x: number, y: number, c: string, sn: boolean) {
  // x is the middle, y the ground
  R(g, x - 8, y - 24, 16, 24, '#4a4540')
  R(g, x - 7, y - 23, 14, 23, '#fbfaf5')
  R(g, x - 5, y - 22, 10, 22, c)
  R(g, x - 4.5, y - 21, 0.5, 20, 'rgba(255,255,255,.35)')
  R(g, x - 3.5, y - 19.5, 7, 9, '#fbfaf5')
  R(g, x - 4, y - 8.5, 8, 0.5, 'rgba(0,0,0,.3)')
  R(g, x - 4, y - 4, 8, 0.5, 'rgba(0,0,0,.3)')
  R(g, x - 3, y - 19, 6, 8, '#8fb9cf')
  R(g, x - 3, y - 19, 6, 2, '#c6e2ee')
  R(g, x + 3, y - 9, 1, 3, '#d8d3c0')
  R(g, x - 5, y - 1, 10, 1, 'rgba(0,0,0,.35)')
  R(g, x - 11, y - 29, 22, 3, sn ? '#fff' : '#555b66')
  R(g, x - 11, y - 26, 22, 1, '#2f333b')
  R(g, x + 10, y - 19, 2, 4, '#f2d98a')
  R(g, x - 9, y - 1, 18, 2, '#c4c0b6')
  R(g, x - 9, y - 0.5, 18, 0.5, '#8f8a80')
  R(g, x - 5, y - 0.5, 10, 1, '#5f6b52')
  R(g, x + 9.5, y - 15, 3, 3.5, '#d9dbde')
  R(g, x + 9.5, y - 14, 3, 0.5, '#7a7f88') // mat and letter box
}
/** A wooden arch with candles, as it stands in many windows in Advent. */
function candleArch(g: Ctx, x: number, y: number) {
  R(g, x - 4, y - 1, 9, 1, '#8a5631')
  for (const [dx, h] of [
    [-3.5, 3],
    [-1.5, 5],
    [0.5, 6],
    [2.5, 5],
    [4, 3],
  ]) {
    R(g, x + dx, y - h, 0.5, h - 1, '#f4ead2')
    R(g, x + dx - 0.5, y - h - 1.5, 1.5, 1.5, 'rgba(255,205,90,.55)')
    R(g, x + dx, y - h - 1, 0.5, 1, '#fff3b0')
  }
}
function wreath(g: Ctx, x: number, y: number) {
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    R(
      g,
      half(x + Math.cos(a) * 2.5 - 0.5),
      half(y + Math.sin(a) * 2.5 - 0.5),
      1.5,
      1.5,
      i % 3 ? '#2f6b3a' : '#4f9448',
    )
  }
  R(g, x - 1, y + 2, 2.5, 1.5, '#d2322a')
}
/** Is it a barn with a large gate? The smallest and the largest ones have a front door. */
export const hasGate = ({ form, w, wing }: Building) =>
  form === 'scheune' && w * 8 >= 92 && w * 8 < 190 && !wing
/** The middle of each front door, in units from the left edge of the house. */
export function doorsOf(b: Building): number[] {
  const w = b.w * 8
  if (b.door) return b.door.map((d) => d * 8)
  if (b.wing) return []
  // The gate of a barn is in the middle.
  if (hasGate(b)) return [w / 2]
  if (b.ridge === 'front' && b.shape !== 'flat') return [w / 2]
  return b.doors === 2 ? [w / 2 - 13, w / 2 + 13] : [w * 0.32]
}
/** How wide the front of a shop is. Its door is in the middle, and another house may hide the rest. */
const frontOf = (b: Building) => doorsOf(b)[0] * 2
/** Windows are this far apart. */
const GAP = 24

/**
 * The windows below the roof: their middle, counted from the left of the wall, their
 * lower edge above the ground, their width and whether somebody is at home behind them.
 */
export function windowsOf(b: Building, id: number) {
  const w = b.w * 8,
    r = (n: number) => hash(id, n, 77),
    doors = doorsOf(b),
    n = Math.max(1, Math.floor((w - 8) / GAP)),
    out: { i: number; f: number; x: number; wide: number; lit: boolean }[] = []
  // A shop has two large ones beside its door.
  if (b.shop)
    for (const [i, part] of [0.21, 0.79].entries()) {
      const wide = frontOf(b)
      out.push({
        i,
        f: 0,
        x: Math.round(part * wide),
        wide: wide / 2 - 15,
        lit: true,
      })
    }
  for (let f = b.shop ? 1 : 0; f < b.floors; f++)
    for (let i = 0; i < n; i++) {
      const x = Math.round(((i + 0.5) * w) / n),
        wide = f === 0 && r(i + 9) < 0.3 && w / n > 26 ? 18 : 12
      if (f === 0 && doors.some((d) => Math.abs(d - x) < 11 + wide / 2))
        continue
      out.push({ i, f, x, wide, lit: !!b.pub || r(i + f * 9 + 120) < 0.55 })
    }
  return out
}
/** The glass door to the terrace, on the side of a house that faces its garden. */
function terraceDoor(g: Ctx, x: number, y: number, sn: boolean) {
  R(g, x - 10, y - 22, 20, 21, '#4a4540')
  R(g, x - 9.5, y - 21.5, 19, 20.5, '#fbfaf5')
  for (const s of [-8.5, 0.5]) {
    R(g, x + s, y - 20.5, 8, 18.5, '#7fa9c0')
    R(g, x + s, y - 20.5, 8, 4, '#b9d8e6')
    R(g, x + s + 0.5, y - 14, 1, 11, '#a6cadb')
    line(g, x + s + 2, y - 5, x + s + 6.5, y - 13, 0.5, '#d5e9f2')
  }
  R(g, x + 1, y - 11, 0.5, 3, '#6a6f78')
  R(g, x - 11, y - 1, 22, 2, '#c4c0b6')
  // An awning, rolled in.
  R(g, x - 12, y - 25, 24, 3, sn ? '#fff' : '#e9e4d6')
  R(g, x - 12, y - 22.5, 24, 0.5, '#8a8378')
}
/** The measures of a house in its picture, in units from the upper left corner. */
function frameOf(b: Building, id: number) {
  const w = b.w * 8,
    h = b.h * 8,
    ov = 5,
    W = w + ov * 2,
    wh = 10 + b.floors * 23,
    flat = b.shape === 'flat',
    front = b.ridge === 'front' && !flat,
    gh = front ? Math.round(w * 0.34) : 0,
    top = 14,
    D = front
      ? Math.max(22, h - gh - Math.round(wh * 0.45))
      : Math.max(flat ? 16 : 26, h - Math.round(wh * 0.5) + (flat ? 0 : 6)),
    /** The upper left corner of the chimney. */
    chimney =
      flat || b.wing
        ? null
        : {
            x: Math.round(
              front ? W / 2 + 9 : W * (0.68 + hash(id, 6, 77) * 0.12),
            ),
            y: front ? Math.round(top + D * 0.25) - 6 : 2,
          }
  return {
    w,
    ov,
    W,
    wh,
    flat,
    front,
    gh,
    top,
    D,
    H: top + D + gh + wh,
    chimney,
  }
}
/** So many of the houses have lights on the roof at Christmas. */
const FESTIVE = 0.88
/** Where the lights hang on the edge of the roof, from the top of the picture. */
function eaveOf(b: Building, id: number, x: number) {
  const { W, D, gh, top, front } = frameOf(b, id)
  return front
    ? top + D + Math.abs(x + 0.5 - W / 2) * 0.68 + 4
    : top + D + gh + 2.5
}
/** A light on a building: from the left of its wall and above the ground, in units. */
export interface Glow {
  at: number
  up: number
  size: number
  strength: number
  /** Without the yellow of a lamp, so that coloured bulbs keep their colours. */
  white?: boolean
}
/** What shines along a chain that is `w` long. */
export function glowsOf(
  chain: Chain,
  w: number,
  up: (x: number) => number,
): Glow[] {
  const n = Math.max(2, Math.round(w / 11)),
    white = chain === 'colours'
  return Array.from({ length: n }, (_, i) => {
    const at = ((i + 0.5) * w) / n
    return { at, up: up(at), size: 15, strength: 0.9, white }
  })
}
/** Where the Christmas lights on a house shine. */
export function festiveGlow(b: Building, id: number): Glow[] {
  const { w, W, H, ov, top } = frameOf(b, id),
    on = festiveOn(b, id),
    out: Glow[] = []
  if (on.chain)
    out.push(
      ...glowsOf(on.chain, W, (x) => H - eaveOf(b, id, x)).map((glow) => ({
        ...glow,
        at: glow.at - ov,
      })),
    )
  if (on.ridge)
    for (let x = 6; x < w; x += 12)
      out.push({ at: x, up: H - top, size: 12, strength: 0.7 })
  if (on.windows)
    for (const { x, f } of windowsOf(b, id))
      out.push({ at: x, up: 17 + f * 23, size: 17, strength: 0.7 })
  const doors = doorsOf(b)
  if (on.garland)
    for (const at of doors) out.push({ at, up: 14, size: 24, strength: 0.8 })
  return out
}
/** What this house wears at Christmas. */
function festiveOn(b: Building, id: number) {
  const r = (n: number) => hash(id, n, 77),
    chain = chainOf(id, FESTIVE),
    front = !b.back && !b.shop
  return {
    chain,
    // Some chains go on up the sides of the roof and along its ridge.
    ridge: chain && b.ridge !== 'front' && b.shape === 'gabled' && r(82) < 0.4,
    windows: !b.shop && r(83) < 0.3,
    garland: front && r(84) < 0.4,
    wreath: front && r(81) < 0.8,
  }
}
/** How high a house reaches in its picture, from the ground to the top of the roof. */
export const heightOf = (b: Building, id: number) => {
  const { H, top } = frameOf(b, id)
  return H - top
}
/** A roof as someone sees it who wants to land on it. All places are in units. */
export interface Roof {
  /** The middle of the roof and its lower edge. */
  x: number
  y: number
  low: number
  /** So much of it can carry a sleigh, along the ridge and down the slope. */
  w: number
  h: number
  /** The middle of the opening of the chimney. */
  chimney: { x: number; y: number } | null
}
/** The roof of a building, or null where nobody gets a present. */
export function roofOf(b: Building, id: number): Roof | null {
  if (b.wing || b.look) return null
  const left = b.x * 8,
    foot = (b.y + b.h) * 8
  if (b.form === 'garage' || b.form === 'halle') {
    const { D, wh } = shedFrame(b),
      low = foot - wh
    return { x: left + b.w * 4, y: low - D / 2, low, w: 0, h: 0, chimney: null }
  }
  // Barns have a picture of their own.
  if (b.form !== 'haus') return null
  const { ov, W, D, H, front, top, chimney } = frameOf(b, id),
    up = foot - H
  return {
    x: left + b.w * 4,
    y: up + top + D / 2,
    low: up + top + D,
    // The roof of a gable that looks to the street falls to both sides.
    w: front ? 0 : W,
    h: front ? 0 : D,
    chimney: chimney && {
      x: left - ov + chimney.x + 4.5,
      y: up + chimney.y + 1,
    },
  }
}
/** Garages and halls: the depth of the roof and the height of the wall. */
export function shedFrame(b: Building) {
  const hall = b.form === 'halle'
  // Only the roof shows, down to the roof of the garage in front of it.
  if (b.rear) return { wh: 12, D: b.h * 8 }
  return { wh: hall ? 40 : 24, D: Math.max(12, b.h * 8 - (hall ? 24 : 12)) }
}
export function house(
  b: Building,
  id: number,
  season: SeasonName,
  advent = false,
  night = false,
) {
  const { w, ov, W, flat, front, gh, top, D, H, chimney } = frameOf(b, id),
    sn = season === 'winter',
    r = (n: number) => hash(id, n, 77),
    p = TILES[sn ? 'snow' : b.roof],
    [c, g] = mk(W, H),
    y0 = top + D + gh,
    cx = W / 2,
    on = advent ? festiveOn(b, id) : null,
    shutter = (i: number) => (r(i + 40) < 0.16 ? 6 : r(i + 40) < 0.3 ? 3 : 0)
  const slope = (x: number) => Math.round(Math.abs(x + 0.5 - cx) * 0.68)
  facade(
    g,
    ov,
    front ? top + D : y0 - 2,
    w,
    H - (front ? top + D : y0 - 2),
    b.wall,
  )
  // Another material above the ground floor, or only in the gable.
  const high = front ? top + D : y0 - 2
  if (b.upper && b.floors > 1) {
    facade(g, ov, high, w, H - 27 - high, b.upper)
    R(g, ov, H - 27, w, 1, 'rgba(40,25,25,.45)')
  }
  if (b.gable && front) {
    facade(g, ov, high, w, gh + 3, b.gable)
    R(g, ov, y0 + 3, w, 1, 'rgba(40,25,25,.45)')
  }
  R(g, ov, H - 5, w, 5, BRICK[b.wall] ? '#6f6a66' : '#8d8b88')
  R(g, ov, H - 5, w, 1, '#a5a29c')
  // Doors and windows, floor by floor.
  const doors = doorsOf(b)
  for (const { i, f, x: middle, wide, lit } of windowsOf(b, id)) {
    if (b.shop && f === 0) continue
    const x = ov + middle,
      y = H - 24 - f * 23
    pane(g, x - (wide >> 1), y, wide, 13, sn, shutter(i + f * 9))
    if (night && lit) {
      // Someone is at home.
      const top = shutter(i + f * 9)
      g.globalCompositeOperation = 'multiply'
      R(g, x - (wide >> 1), y + top, wide, 13 - top, '#ffb63c')
      g.globalCompositeOperation = 'lighter'
      R(g, x - (wide >> 1), y + top, wide, 13 - top, '#b07a28')
      g.globalCompositeOperation = 'source-over'
    }
    if (advent && r(i + f * 9 + 90) < 0.45)
      candleArch(g, x - (wide > 12 ? 5 : 0.5), y + 12.5)
    if (on?.windows) windowLights(g, x - (wide >> 1), y, wide, 13)
    const { fl } = SEASONS[season]
    if (f === 0 && fl && r(i + 60) < 0.16) flowers(g, x - 7, y + 14, 14, fl)
  }
  if (b.balcony && b.floors > 1)
    balcony(g, ov + (w >> 1), H - 31, Math.min(44, w - 20), b.balcony, sn)
  if (b.floors > 1 && BRICK[b.wall] && !b.upper)
    for (let f = 1; f < b.floors; f++)
      R(g, ov, H - 5 - f * 23 + 1, w, 1, BRICK[b.wall]![0])
  if (b.shop)
    (b.shop === 2 ? bakeryFront : shopFront)(g, ov, H - 1, frontOf(b), night)
  for (const [i, d] of b.shop ? [] : doors.entries()) {
    const x = ov + Math.round(d)
    if (b.back) terraceDoor(g, x, H - 1, sn)
    else entrance(g, x, H - 1, DOORS[(id + i * 2) % DOORS.length], sn)
  }
  if (on) {
    for (const d of doors) {
      if (on.garland) garland(g, ov + Math.round(d), H - 1)
      if (on.wreath) wreath(g, ov + Math.round(d), H - 16)
    }
  }
  if (front) {
    if (gh > 24) pane(g, cx - 6, top + D + gh - 12, 12, 12, sn, shutter(3))
    if (gh > 38)
      for (const s of [-1, 1])
        pane(g, cx + s * 24 - 5, top + D + gh - 9, 10, 10, sn, 0)
    for (let x = 0; x < W; x++) g.clearRect(x, 0, 1, top + D + slope(x))
    const dk = [p[3], p[0], p[1], p[3]]
    pixels(g, 0, 0, W, H, (X: number, Y: number) => {
      const x = X / 2,
        y = Y / 2,
        e = top + D + Math.abs(x + 0.25 - cx) * 0.68
      return y < e && y >= e - D
        ? rpix(x < cx ? x : W - x, y - e + D * 4 + 6, x < cx ? p : dk)
        : null
    })
    for (let x = 0; x < W; x += 0.5) {
      const Y = half(top + D + Math.abs(x + 0.25 - cx) * 0.68)
      R(g, x, Y, 0.5, 2, sn ? '#fff' : '#e8e4da')
      R(g, x, Y + 1.5, 0.5, 0.5, '#c4bfb2')
      R(g, x, Y + 2, 0.5, 1, '#8c887e')
      if (x >= ov && x < W - ov) R(g, x, Y + 3, 0.5, 2, 'rgba(40,25,25,.3)')
    }
    R(g, cx - 1, top, 2, D, p[2])
    R(g, cx + 0.5, top, 0.5, D, p[0])
    for (let y = 0; y < D; y += 3) R(g, cx - 1, top + y, 2, 0.5, p[0])
    if (b.solar && !sn && D > 26)
      panels(
        g,
        8,
        W / 2 - 12,
        (x: number) => top + D + slope(x) - D + 7,
        Math.min(3, ((D - 12) / 11) | 0),
        0.68,
      )
  } else if (flat) {
    R(g, 1, top, W - 2, D, sn ? '#e8f0f9' : '#8f8d8c')
    for (let i = 0; i < (W * D) / 7; i++)
      R(
        g,
        2 + hash(i, id) * (W - 6),
        top + hash(id, i) * D,
        hash(i, 5) < 0.3 ? 1 : 0.5,
        0.5,
        sn ? '#fff' : hash(i, 3) < 0.5 ? '#a9a7a3' : '#757373',
      )
    R(g, 1, top, W - 2, 2, sn ? '#fff' : '#c9c7c2')
    R(g, 1, top, 2, D, '#c9c7c2')
    R(g, W - 3, top, 2, D, '#6c6a6b')
    R(g, 1, y0 - 4, W - 2, 5, '#dedbd3')
    R(g, 1, y0, W - 2, 1, '#6c6a6b')
    if (w > 60) {
      R(g, W * 0.6, top + D * 0.3, 12, 8, '#dfeef4')
      R(g, W * 0.6, top + D * 0.3, 12, 2, '#fff')
    }
  } else {
    const hip = b.shape === 'hipped' ? Math.min(W * 0.28, D * 0.8) : 0
    pixels(g, 0, top, W, D, (X: number, Y: number) => {
      const x = X / 2,
        inset = hip * (1 - Y / 2 / D)
      return x < inset || x >= W - inset ? null : rpix(x, Y / 2, p)
    })
    for (let y = 0; y < D; y++) {
      const inset = Math.round(hip * (1 - y / D))
      if (hip) {
        R(g, inset, top + y, 2, 1, p[2])
        R(g, W - inset - 2, top + y, 2, 1, p[3])
      }
    }
    R(g, hip, top, W - hip * 2, 2, p[2])
    R(g, hip, top + 1.5, W - hip * 2, 0.5, p[0])
    for (let x = hip; x < W - hip; x += 3) R(g, x, top, 0.5, 2, p[0])
    if (!hip) {
      R(g, 0, top, 1, D, sn ? '#fff' : '#d8d4ca')
      R(g, W - 1, top, 1, D, '#6a655f')
    }
    R(g, 0, y0 - 1, W, 1, sn ? '#fff' : '#cfd2d6')
    R(g, 0, y0, W, 2, '#8a8f97')
    R(g, ov, y0 + 2, w, 3, 'rgba(40,25,25,.35)') // gutter
    // Dormers, roof windows and solar panels.
    const k = r(5),
      room = W - hip * 2 - 40
    if (b.solar && !sn && D > 24)
      panels(
        g,
        hip + 10,
        W - hip - 24,
        () => top + 6,
        Math.min(4, ((D - 10) / 11) | 0),
        0,
      )
    else if (D > 38 && b.floors < 3 && k < 0.34 && room > 30) {
      const n = room > 90 ? 2 : 1
      for (let i = 0; i < n; i++)
        dormer(
          g,
          Math.round(hip + 20 + ((i + 0.5) * room) / n) - 11,
          y0 - 27,
          p,
          b.wall,
          sn,
        )
    } else if (k < 0.72 && D > 32)
      for (let x = hip + 16; x < W - hip - 40; x += 34) {
        R(g, x, y0 - 24, 9, 12, '#2f333b')
        R(g, x + 1, y0 - 23, 7, 10, sn ? '#eef5fc' : '#7fa9c0')
        R(g, x + 1, y0 - 23, 7, 3, '#b9d8e6')
        line(g, x + 2, y0 - 15, x + 6, y0 - 19, 0.5, '#d5e9f2')
        R(g, x, y0 - 12, 9, 0.5, '#8a8f97')
      }
  }
  if (chimney) {
    const { x, y } = chimney
    R(g, x, y, 9, 17, sn ? '#7a5148' : '#6d4a42')
    R(g, x + 6, y, 3, 17, '#523530')
    for (let i = 3; i < 17; i += 2) {
      R(g, x, y + i, 9, 0.5, '#4c312c')
      for (let j = i % 4; j < 9; j += 3)
        R(g, x + j, y + i - 1.5, 0.5, 1.5, '#4c312c')
    }
    R(g, x - 1, y, 11, 3, sn ? '#fff' : '#9a9692')
    R(g, x + 3, y, 3, 1, '#2a2020')
  }
  if (!front && r(7) < 0.3) {
    const x = W - 20,
      y = y0 - 13
    disc(g, x, y, 4, 4, '#d9dbde')
    disc(g, x + 1, y, 2, 2, '#b3b7bd')
    R(g, x, y + 4, 1, 4, '#6a6f78')
  }
  // The sign stands on the edge of the roof.
  if (b.pizzeria) pizzeriaFront(g, ov + Math.round(doors[0]), H - 1)
  if (on?.chain) chain(g, on.chain, 1, W - 1, (x) => eaveOf(b, id, x))
  if (on?.ridge) {
    for (let y = top + 4; y < y0 - 2; y += 4)
      for (const x of [0.5, W - 1.5]) bulb(g, x, y, y % 8 < 4)
    for (let x = 2; x < W - 2; x += 4)
      if (!chimney || x < chimney.x - 2 || x > chimney.x + 11)
        bulb(g, x, top, x % 8 < 4)
  }
  R(g, ov + 1, y0, 2, H - y0 - 1, '#9aa0a8')
  R(g, ov + 2, y0, 1, H - y0 - 1, '#6f757e') // downpipe
  return { c: outline(c, '#2f2220'), ov }
}
/** A balcony on the first floor; `y` is its lower edge, `colour` that of its boards. */
function balcony(
  g: Ctx,
  cx: number,
  y: number,
  wide: number,
  colour: string,
  sn: boolean,
) {
  const [light, dark] = {
      rot: ['#b5382f', '#8f2a24'],
      grau: ['#7d828a', '#62666d'],
    }[colour] ?? ['#f4f2ea', '#cfccc2'],
    x = cx - (wide >> 1)
  R(g, cx - 5, y - 17, 10, 16, '#e8e6df')
  R(g, cx - 4, y - 16, 8, 15, '#7fa3c4')
  R(g, cx - 0.5, y - 16, 1, 15, '#e8e6df')
  R(g, x, y - 8, wide, 8, light)
  for (let i = 3; i < wide; i += 4) R(g, x + i, y - 7, 0.5, 7, dark)
  R(g, x - 0.5, y - 9, wide + 1, 1, sn ? '#fff' : dark)
  R(g, x - 1, y, wide + 2, 1.5, '#a5a29c')
  R(g, x, y + 1.5, wide, 2, 'rgba(30,20,30,.35)')
}
// Solar panels in rows; `at` gives the upper edge, which falls to the side on a gable roof.
export function panels(
  g: Ctx,
  x0: number,
  x1: number,
  at: (x: number) => number,
  rows: number,
  fall: number,
) {
  for (let x = x0; x + 8 <= x1 + 8; x += 8.5)
    for (let r = 0; r < rows; r++) {
      pixels(
        g,
        x,
        at(x) + r * 11 - (fall ? 5 : 0),
        8,
        10.5 + (fall ? 5.5 : 0),
        (X: number, Y: number) => {
          const y = fall ? Y - 10 + Math.floor(X * fall) : Y
          if (y < 0 || y > 20) return null
          if (!X || X === 15 || !y || y === 20) return '#aab2c0'
          if (X % 5 === 0 || y % 5 === 0) return '#3a4d7a'
          return (X + y) % 34 > 27 ? '#4a69a4' : y < 8 ? '#27375f' : '#1d2947'
        },
      )
    }
}
function dormer(
  g: Ctx,
  x: number,
  y: number,
  p: string[],
  kind: string,
  sn: boolean,
) {
  R(
    g,
    x,
    y + 6,
    23,
    18,
    BRICK[kind] ? '#e9e5da' : (PLASTER[kind] || ['#f4e8cc'])[0],
  )
  R(g, x, y + 6, 23, 1, 'rgba(0,0,0,.25)')
  pane(g, x + 5, y + 9, 13, 11, sn, 0)
  R(g, x - 3, y, 29, 6, p[1])
  R(g, x - 3, y, 29, 2, p[2])
  R(g, x - 3, y + 6, 29, 1, sn ? '#cfdeee' : '#e8e4da')
}
/* Fences: one piece from (0, 0) to (dx, dy) */
const BARRIERS: Record<string, number> = {
  fence: 11,
  white: 11,
  mesh: 13,
  pasture: 12,
  handrail: 10,
  pipe_rail: 10,
  guard_rail: 9,
}
export function barrier(
  kind: string,
  dx: number,
  dy: number,
  season: SeasonName,
) {
  const up = BARRIERS[kind] ?? FENCES[kind],
    pad = 5,
    w = Math.abs(dx) + pad * 2,
    h = Math.abs(dy) + up + 6,
    [c, g] = mk(w, h),
    sn = season === 'winter'
  const n = Math.max(Math.abs(dx), Math.abs(dy), 1),
    X = (i: number) => (pad + (dx < 0 ? -dx : 0) + (dx * i) / n) | 0,
    Y = (i: number) => (up + 2 + (dy < 0 ? -dy : 0) + (dy * i) / n) | 0
  const order = [...Array(n + 1).keys()]
  if (dy < 0) order.reverse()
  const flat = Math.abs(dx) >= Math.abs(dy)
  for (const i of order) {
    const x = X(i),
      y = Y(i),
      post = i === 0 || i === n >> 1
    if (kind in FENCES) fence(kind, g, x, y, i, n, flat, sn)
    else if (kind === 'fence' || kind === 'white') {
      const a =
        kind === 'white'
          ? ['#f4f2ea', '#c9c6bb', '#fff']
          : ['#a87442', '#7a4a2a', '#d8a56a']
      R(g, x, y - 8, 1, 2, a[1])
      R(g, x, y - 4, 1, 2, a[1])
      if (i % 4 < 2) {
        R(g, x, y - 10, 1, 10, i % 4 ? a[1] : a[0])
        R(g, x, y - 11, 1, 1, sn ? '#fff' : a[2])
      }
      if (!flat && i % 4 < 2) R(g, x - 1, y - 10, 2, 9, a[0])
      if (i % 4 === 0) {
        R(g, x + 0.5, y - 9, 0.5, 8, a[1])
        R(g, x, y - 7.5, 0.5, 0.5, '#4a4038')
        R(g, x, y - 3.5, 0.5, 0.5, '#4a4038')
      }
    } else if (kind === 'mesh') {
      R(g, x, y - 11, 1, 1, '#4f7a5c')
      R(g, x, y - 1, 1, 1, '#4f7a5c')
      if (i % 3 === 0) R(g, x, y - 11, 1, 11, '#6f9a7caa')
      R(g, x, y - 6, 1, 1, '#6f9a7c')
      if (post) R(g, x - 1, y - 13, 2, 14, '#3d6349')
    } else if (kind === 'pasture') {
      R(g, x, y - 9, 1, 1, '#d8d2c4')
      R(g, x, y - 5, 1, 1, '#d8d2c4')
      if (i === 0) {
        R(g, x - 1, y - 12, 3, 13, '#7a5636')
        R(g, x - 1, y - 12, 1, 13, '#a8794c')
        R(g, x - 1, y - 12, 3, 1, sn ? '#fff' : '#c99a66')
      }
    } else if (kind === 'handrail') {
      // Three rails of old steel on the beam that carries the bridge
      const t = flat ? 1 : 1.5
      R(g, x, y - 1, t, 3, i % 11 === 5 ? '#4b5040' : '#646955')
      R(g, x, y - 1, t, 0.5, '#8d927a')
      R(g, x, y - 10, t, 1.5, sn ? '#fff' : '#7b8270')
      R(g, x, y - 9.5, t, 1, '#5b6152')
      R(g, x, y - 7.5, t, 0.5, '#838a76')
      R(g, x, y - 4.5, t, 1, '#7b8270')
      if (i % 10 === 0 || i === n) {
        R(g, x, y - 10, 1.5, 11, '#565b4c')
        R(g, x, y - 10, 0.5, 11, '#9aa08c')
      }
    } else if (kind === 'pipe_rail') {
      // Two bars of galvanised pipe, as they stand along pavements
      const t = flat ? 1 : 1.5
      R(g, x, y - 10, t, 1.5, sn ? '#fff' : '#c9ced3')
      R(g, x, y - 9, t, 0.5, '#868d95')
      R(g, x, y - 5.5, t, 1, '#a9b0b7')
      if (i % 12 === 0 || i === n) {
        R(g, x, y - 10, 1.5, 11, '#868d95')
        R(g, x, y - 10, 0.5, 11, '#c9ced3')
      }
    } else if (kind === 'guard_rail') {
      if (i % 16 === 0) R(g, x, y - 6, 1.5, 7, '#6f757c')
      R(g, x, y - 8, 1, 3, sn ? '#eef3f9' : '#c3c8cd')
      R(g, x, y - 6.5, 1, 0.5, '#8b9198')
      R(g, x, y - 5, 1, 0.5, '#7c838a')
    }
  }
  return {
    c: outline(
      c,
      [
        'mesh',
        'pasture',
        'handrail',
        'pipe_rail',
        'guard_rail',
        'site_fence',
      ].includes(kind)
        ? 'rgba(40,40,30,.25)'
        : '#2f2a20',
    ),
    x: X(0) + 1,
    y: Y(0) + 1,
  }
}
/* Football goals, 7.32 by 2.44 metres and two metres deep */
/** The ground of a goal from post to post, around the net, in metres. */
export function goalCorners([x, y, u, v]: Goal): [number, number][] {
  const at = (side: number, deep: number): [number, number] => [
    x - v * side + u * deep,
    y + u * side + v * deep,
  ]
  return [at(-3.66, 0), at(-3.66, 2), at(3.66, 2), at(3.66, 0)]
}
/** A goal that looks in the direction (-u, -v); x and y are the middle of its line. */
export function goalFrame(u: number, v: number) {
  const [c, g] = mk(84, 92),
    ox = 42,
    oy = 56
  // A place in the goal: along the line, behind it and above the ground.
  const at = (side: number, deep: number, up: number): [number, number] => [
    ox + (-v * side + u * deep) * 8,
    oy + (u * side + v * deep - up) * 8,
  ]
  const bar = (
    a: [number, number],
    b: [number, number],
    w: number,
    col: string,
  ) => line(g, a[0], a[1], b[0], b[1], w, col)
  const net = 'rgba(235,240,245,.55)',
    H = 2.44
  // The net hangs from the bar to the back; its sides are triangles.
  for (let s = -3.66; s <= 3.67; s += 0.366)
    bar(at(s, 0, H), at(s, 2, 0), 0.5, net)
  for (let t = 0.2; t < 1; t += 0.2)
    bar(at(-3.66, 2 * t, H * (1 - t)), at(3.66, 2 * t, H * (1 - t)), 0.5, net)
  for (const s of [-3.66, 3.66])
    for (let t = 0.2; t < 1; t += 0.2) {
      bar(at(s, 2 * t, 0), at(s, 2 * t, H * (1 - t)), 0.5, net)
      bar(at(s, 0, H * t), at(s, 2 * (1 - t), H * t), 0.5, net)
    }
  bar(at(-3.66, 2, 0), at(3.66, 2, 0), 1, '#aab0b8')
  for (const s of [-3.66, 3.66]) bar(at(s, 0, 0), at(s, 2, 0), 1, '#aab0b8')
  for (const s of [-3.66, 3.66]) bar(at(s, 0, 0), at(s, 0, H), 1.5, '#ffffff')
  bar(at(-3.66, 0, H), at(3.66, 0, H), 1.5, '#ffffff')
  return { c: outline(c, 'rgba(40,50,40,.45)'), x: ox + 1, y: oy + 1 }
}
/* Things in gardens and streets; the last row is the ground */
/** Draws a thing into its upper left corner and returns its width and height. */
export type Draw = (g: Ctx, S: Season, sn: boolean, more?: unknown) => number[]
export const PROPS: Record<string, Draw> = {
  crates: (g) => crates(g, ['apples', 'potatoes']),
  hop_pole: (g, S, sn) => hopPole(g, S.n, sn),
  barrels: (g, _, sn) => barrels(g, sn),
  shop_board: pavementBoard,
  beer_table: (g, _, sn) => beerTable(g, sn),
  barrel_table: (g, _, sn) => barrelTable(g, sn),
  pizza_table: pizzaTable,
  ...Object.fromEntries(
    Object.entries(TERRACE).map(([kind, draw]) => [
      kind,
      (g: Ctx, _: Season, sn: boolean) => draw(g, sn),
    ]),
  ),
  /** The wooden hut at the bus stop in the centre: dark boards, open to the street. */
  wooden_shelter(g: Ctx, _S: Season, sn: boolean) {
    facade(g, 3, 14, 22, 23, 'holz')
    R(g, 5, 16, 18, 20, 'rgba(25,14,8,.55)')
    R(g, 6, 28, 16, 2, '#8a6442')
    R(g, 6, 28, 16, 0.5, '#b08a60')
    for (const x of [7, 20]) R(g, x, 30, 1, 6, '#4a3222')
    for (const x of [3, 23]) {
      R(g, x, 13, 2, 25, '#5d4331')
      R(g, x, 13, 0.5, 25, '#86654a')
    }
    const p = TILES[sn ? 'snow' : 'rot']
    pixels(g, 0, 1, 28, 13, (X: number, Y: number) => {
      const inset = (1 - Y / 26) * 5
      return X / 2 < inset || X / 2 >= 28 - inset ? null : rpix(X / 2, Y / 2, p)
    })
    R(g, 5, 1, 18, 1, p[2])
    R(g, 0, 13, 28, 1, '#4a3222')
    return [28, 38]
  },
  /** A pole of the telephone line, with a stay. */
  wooden_pole(g: Ctx, _S: Season, sn: boolean) {
    line(g, 10, 20, 2, 68, 1.5, '#5f4a36')
    R(g, 10, 2, 2.5, 68, '#6f5740')
    R(g, 10, 2, 1, 68, '#937558')
    R(g, 6, 6, 11, 1.5, '#5f4a36')
    for (const x of [6, 15]) R(g, x, 3.5, 1.5, 2.5, '#d9dbde')
    if (sn) R(g, 10, 1.5, 2.5, 1, '#fff')
    return [18, 70]
  },
  /** The boards for notices beside it, on three posts. */
  village_board(g: Ctx, _S: Season, sn: boolean) {
    for (const x of [1, 11, 21]) R(g, x, 2, 1.5, 24, '#9aa0a8')
    R(g, 0, 3, 24, 13, '#8b9198')
    R(g, 0.5, 3.5, 23, 12, '#f4f2ea')
    for (const [x, y, w, h, c] of [
      [2, 5, 5, 7, '#f0d98a'],
      [8, 5, 4, 5, '#a9cde0'],
      [13, 6, 3, 4, '#e7b3a4'],
      [17, 5, 5, 7, '#bcd8a8'],
    ] as [number, number, number, number, string][]) {
      R(g, x, y, w, h, c)
      for (let i = 1.5; i < h - 1; i += 1.5)
        R(g, x + 1, y + i, w - 2, 0.5, '#6a6f78')
    }
    R(g, 0, 2, 24, 1, sn ? '#fff' : '#6a6f78')
    return [24, 26]
  },
  /** A wheel with twigs on a pole, as people put it up for storks. */
  stork_nest(g: Ctx, _S: Season, sn: boolean) {
    R(g, 13, 13, 3, 53, '#7a5a3c')
    R(g, 13, 13, 1, 53, '#9a7850')
    line(g, 6, 13, 13, 22, 1, '#6a4c30')
    line(g, 22, 13, 15, 22, 1, '#6a4c30')
    R(g, 4, 11, 21, 2, '#5f4630')
    disc(g, 14, 8, 13, 4, '#6d5236')
    for (let i = 0; i < 46; i++) {
      const x = 1 + hash(i, 1, 5) * 23,
        y = 5 + hash(i, 2, 5) * 6,
        c = ['#8f7048', '#4f3a26', '#a88858', '#7a5c3a'][i % 4]
      line(g, x, y, x + 4, y + (hash(i, 3, 5) - 0.5) * 3, 0.5, c)
    }
    disc(g, 14, 5.5, 9, 1.5, sn ? '#eef4fb' : '#4a3826')
    if (sn) R(g, 5, 11, 19, 0.5, '#eef4fb')
    return [28, 66]
  },
  flowerbed(g: Ctx, S: Season, sn: boolean) {
    disc(g, 13, 10, 13, 5, sn ? '#cddcec' : '#6d4a30')
    if (S.fl)
      for (let i = 0; i < 16; i++) {
        const x = (3 + hash(i, 1) * 20) | 0,
          y = (5 + hash(i, 2) * 7) | 0
        R(g, x, y, 1, 4, '#3f8a35')
        R(g, x - 1, y - 2, 3, 3, S.fl[i % 4])
        R(g, x, y - 1, 1, 1, '#ffe88a')
      }
    return [28, 16]
  },
  iris(g: Ctx, S: Season, sn: boolean) {
    const col = sn
      ? ['#b09a70', '#8f7a52']
      : S.n === 'Herbst'
        ? ['#a8893c', '#7f6a30']
        : ['#4f9a44', '#2f7038']
    for (let i = 0; i < 9; i++) {
      const x = 2 + i * 1.5,
        h = sn ? 4 + hash(i, 4) * 4 : 9 + hash(i, 4) * 6
      line(g, 8 + (x - 8) * 0.4, 17, x, 17 - h, 1, col[i % 2])
    }
    if (S.n === 'Frühling' || S.n === 'Sommer')
      for (const [x, y] of [
        [4, 3],
        [10, 1],
        [13, 6],
      ]) {
        R(g, x, y + 2, 0.5, 8, '#3f8a3c')
        R(g, x - 1.5, y + 0.5, 3.5, 1.5, '#ffd92e')
        R(g, x - 0.5, y - 0.5, 1.5, 3.5, '#ffe768')
        R(g, x, y + 1, 0.5, 1, '#c77a12')
      }
    return [17, 18]
  },
  butterbur(g: Ctx, S: Season, sn: boolean) {
    // Big round leaves, as they cover the banks of the streams
    const col = sn
      ? ['#8f7f62', '#a8987a', '#fff']
      : S.n === 'Herbst'
        ? ['#7f7a34', '#a59a48', '#c4b862']
        : ['#2f7238', '#4a9446', '#79b95c']
    for (const [x, y, w] of [
      [5, 6, 4.5],
      [15, 5, 4.5],
      [10, 4, 4],
      [7, 11, 5],
      [15, 11, 5],
    ]) {
      const s = sn ? w * 0.55 : w
      disc(g, x, y + 0.5, s, s * 0.62, col[0])
      disc(g, x, y, s - 0.5, s * 0.55, col[1])
      R(g, x - s * 0.6, y - 1.5, s, 0.5, col[2])
      R(g, x, y - 1, 0.5, s * 0.6, col[0])
    }
    return [21, 15]
  },
  fern(g: Ctx, S: Season, sn: boolean) {
    const col = sn
      ? ['#9a8560', '#b59f76']
      : S.n === 'Herbst'
        ? ['#a8702a', '#c98f3e']
        : ['#3a8240', '#66ab4e']
    for (let i = -3; i <= 3; i++)
      for (let t = 0; t < 1; t += 0.09) {
        const x = 9 + i * 2.7 * t,
          y = 13 - (11 - Math.abs(i) * 1.4) * Math.sin(t * 2.1)
        R(g, half(x), half(y), 0.5, 1, col[0])
        R(g, half(x - 1), half(y), 2.5 * (1 - t * 0.6), 0.5, col[i & 1])
      }
    return [19, 14]
  },
  boulder(g: Ctx, _: Season, sn: boolean) {
    disc(g, 7, 6, 6, 4, '#73747a')
    disc(g, 6, 5, 5, 3, '#96979d')
    disc(g, 5, 4, 3, 1.5, sn ? '#fff' : '#b9babf')
    disc(g, 14, 8, 3, 2, '#808188')
    R(g, 12.5, 6.5, 2, 0.5, sn ? '#fff' : '#b0b1b7')
    if (!sn) {
      R(g, 8, 4, 3, 1, '#6f8f4c')
      R(g, 9, 5, 2, 0.5, '#86a85c')
    }
    return [18, 11]
  },
  /** A tub from a coal mine on a piece of its track, as a memorial. */
  mine_cart(g: Ctx, _: Season, sn: boolean) {
    for (const x of [2, 9, 16]) R(g, x, 18.5, 3, 3, sn ? '#e6eef7' : '#5d4431')
    R(g, 0, 19, 21, 1, '#8a8f98')
    R(g, 0, 20, 21, 0.5, '#565a62')
    // Coal, or the snow on it
    for (const [x, y, w] of [
      [6, 4, 4],
      [11, 3, 4.5],
      [15, 4, 3.5],
    ]) {
      disc(g, x, y, w, 2.5, sn ? '#dbe7f4' : '#1d1e24')
      disc(g, x - 0.5, y - 0.5, w - 1, 1.5, sn ? '#fff' : '#33353e')
    }
    if (!sn)
      for (const [x, y] of [
        [5, 3],
        [9.5, 2],
        [12, 3],
        [15, 3.5],
      ])
        R(g, x, y, 1, 0.5, '#6a6e7a')
    // The tub gets narrower towards the wheels.
    for (let y = 4.5; y < 16; y += 0.5) {
      const w = 9.5 - Math.max(0, y - 9) * 0.35
      R(g, 10.5 - w, y, w * 2, 0.5, y < 10 ? '#6f4636' : '#5f3b2e')
      R(g, 10.5 - w, y, 1, 0.5, '#8d5d48')
      R(g, 9.5 + w, y, 1, 0.5, '#472b22')
    }
    R(g, 0.5, 4.5, 20, 1.5, '#8b909a')
    R(g, 0.5, 4.5, 20, 0.5, sn ? '#fff' : '#b9bec8')
    for (const x of [4, 10, 16]) {
      R(g, x, 6, 1, 9.5, '#82533f')
      for (const y of [7, 10, 13]) R(g, x, y, 0.5, 0.5, '#b98a72')
    }
    for (const x of [5.5, 15.5]) {
      disc(g, x, 17, 2.5, 2.5, '#2c2e36')
      disc(g, x, 17, 1.5, 1.5, '#6d727c')
      R(g, x - 0.5, 16.5, 1, 1, '#2c2e36')
    }
    R(g, 8, 15.5, 5, 1, '#3a3c44')
    return [21, 22]
  },
  hollow_tree(g: Ctx, _: Season, sn: boolean) {
    // The stump of an old willow, open to the front
    for (let y = 0; y < 30; y++) {
      const w = 9 + (y > 22 ? (y - 22) * 0.7 : 0) + Math.sin(y * 0.5) * 0.6
      R(g, 13 - w, y + 2, w * 2, 1, '#75604a')
      for (let x = -w; x < w; x += 1.5)
        R(
          g,
          13 + x,
          y + 2,
          0.5,
          1,
          hash(x | 0, y >> 2, 3) < 0.5 ? '#574534' : '#8f7a60',
        )
      if (y > 4) {
        const o = Math.min(5.5, 1.5 + (y - 4) * 0.35)
        R(g, 12 - o, y + 2, o * 2, 1, '#4a2a1a')
        R(g, 12 - o, y + 2, 1.5, 1, '#c99a5c')
        R(g, 12 + o - 1.5, y + 2, 1, 1, '#a8703c')
        R(g, 11, y + 2, 2, 1, '#33190f')
      }
    }
    for (const [x, h] of [
      [5, 3],
      [9, 0],
      [16, 1],
      [20, 4],
    ])
      R(g, x, h, 2.5, 5, '#75604a')
    if (sn) for (const x of [4.5, 9, 15.5, 19.5]) R(g, x, 1, 3, 1, '#fff')
    disc(g, 12, 31, 7, 1.5, '#5a2f1c')
    return [27, 34]
  },
  spring(g, _, sn) {
    // Stones around the pool, which is part of the ground
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2,
        r = 1 + hash(i, 5) * 0.14,
        w = 3 + hash(i, 6) * 2,
        x = 24 + Math.cos(a) * 19 * r,
        y = 22 + Math.sin(a) * 18 * r
      if (hash(i, 9) < 0.15) continue
      disc(g, x, y, w, w * 0.75, '#6f7078')
      disc(g, x, y - 1, w - 0.5, w * 0.6, i % 3 ? '#9a9ba2' : '#8b8478')
      R(g, x - w / 2, y - w * 0.6 - 0.5, w * 0.8, 1, sn ? '#fff' : '#c6c7cc')
    }
    // The water wells up in rings.
    for (const [x, y, w] of [
      [19, 19, 8],
      [21, 22, 5],
      [27, 25, 7],
    ])
      R(g, x, y, w, 0.5, '#d9f1fa')
    return [49, 43]
  },
  vegetables(g: Ctx, _: Season, sn: boolean) {
    R(g, 0, 0, 36, 22, '#7b5133')
    for (let r = 0; r < 4; r++) {
      R(g, 0, r * 6 + 4, 36, 1, '#5f3c26')
      // Snow lies on the rows, the earth shows between them, and some kale is left.
      if (sn) {
        R(g, 0, r * 6, 36, 4, '#f4f8fd')
        R(g, 0, r * 6 + 3, 36, 1, '#cddcec')
        for (let i = r % 2; i < 6; i += 2) {
          R(g, 3 + i * 6, r * 6 + 1, 3, 3, '#4d8a4a')
          R(g, 3 + i * 6, r * 6, 3, 1, '#fff')
        }
      }
      if (!sn)
        for (let i = 0; i < 6; i++) {
          R(g, 2 + i * 6, r * 6, 4, 4, r % 2 ? '#58a045' : '#7cc24c')
          R(g, 3 + i * 6, r * 6, 2, 1, '#b5e07a')
          if (r === 1) R(g, 3 + i * 6, r * 6 + 2, 1, 1, '#e2572f')
        }
    }
    return [36, 22]
  },
  table(g: Ctx, _: Season, sn: boolean) {
    for (const x of [2, 30]) {
      R(g, x, 26, 6, 3, '#d9d5ca')
      R(g, x, 29, 1, 5, '#8a8f98')
      R(g, x + 5, 29, 1, 5, '#8a8f98')
    }
    R(g, 11, 24, 16, 5, '#c98f58')
    R(g, 18, 10, 2, 24, '#8a8f98')
    const c = ['#d2432f', '#f4f2ea']
    for (let i = 0; i < 6; i++)
      for (let y = 0; y < 9; y++) {
        const a = (18 * (y + 2)) / 10
        R(g, 19 - a + (i * a) / 3, 2 + y, a / 3 + 1, 1, sn ? '#fff' : c[i % 2])
      }
    return [38, 34]
  },
  trampoline(g: Ctx) {
    for (const x of [3, 18, 33]) R(g, x, 14, 2, 14, '#5a6270')
    disc(g, 18, 17, 17, 7, '#2f63a8')
    disc(g, 18, 17, 14, 5, '#23262e')
    for (const x of [2, 11, 25, 34]) R(g, x, 0, 1, 17, '#6a7280')
    R(g, 2, 1, 33, 1, '#2f63a8')
    return [38, 28]
  },
  laundry(g: Ctx, _: Season, sn: boolean) {
    for (const x of [0, 40]) R(g, x, 0, 2, 26, '#8a8f98')
    R(g, 0, 2, 42, 1, '#e8e4da')
    if (!sn)
      (
        [
          ['#fff', 9, 12],
          ['#5a88b8', 7, 9],
          ['#e0a83c', 8, 13],
          ['#d2643f', 7, 8],
        ] as [string, number, number][]
      ).reduce(
        (x, [c, w, h]) => (
          R(g, x, 3, w, h, c),
          R(g, x, 3, w, 1, 'rgba(0,0,0,.2)'),
          x + w + 1
        ),
        4,
      )
    return [42, 26]
  },
  woodpile(g: Ctx, _: Season, sn: boolean) {
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 6; i++) {
        R(g, i * 5, 3 + r * 4, 4, 4, '#a8794c')
        R(g, i * 5 + 1, 4 + r * 4, 2, 2, '#e0b47c')
      }
    R(g, -1, 0, 32, 3, sn ? '#fff' : '#5f6d5a')
    return [30, 19]
  },
  greenhouse(g: Ctx, _: Season, sn: boolean) {
    R(g, 1, 12, 34, 20, '#a9cfd0')
    R(g, 3, 20, 30, 11, '#5f9a4a')
    for (let i = 0; i < 9; i++)
      disc(
        g,
        5 + i * 3.3,
        20 + (i % 3) * 2,
        2,
        3,
        i % 2 ? '#4f8a3e' : '#7cb85a',
      )
    if (!sn)
      for (let i = 0; i < 5; i++) R(g, 6 + i * 6, 22, 1.5, 1.5, '#d8402f')
    R(g, 1, 12, 34, 20, 'rgba(205,235,238,.42)')
    R(g, 0, 0, 36, 12, sn ? '#eef5fc' : '#c6e4e6')
    line(g, 6, 10, 14, 2, 1, '#fff')
    line(g, 24, 10, 32, 2, 1, '#fff')
    for (let x = 0; x <= 36; x += 7) R(g, Math.min(x, 35), 0, 1, 32, '#eef2f0')
    for (const y of [0, 11.5, 31]) R(g, 0, y, 36, 1, '#eef2f0')
    R(g, 15, 14, 1, 18, '#8fa3a3')
    R(g, 21, 14, 1, 18, '#8fa3a3')
    return [36, 32]
  },
  compost(g: Ctx, _: Season, sn: boolean) {
    R(g, 1, 3, 14, 12, '#4f3a26')
    for (let i = 0; i < 12; i++)
      R(
        g,
        2 + hash(i, 3) * 11,
        2 + hash(i, 5) * 4,
        2,
        1,
        i % 3 ? '#7a9a3c' : '#a9793f',
      )
    if (sn) R(g, 1, 2, 14, 3, '#fff')
    for (let y = 6; y < 16; y += 3) {
      R(g, 0, y, 16, 2, '#9a7146')
      R(g, 0, y + 1.5, 16, 0.5, '#6b4528')
    }
    for (const x of [0, 14]) R(g, x, 3, 2, 14, '#7a5432')
    return [16, 17]
  },
  raised_bed(g: Ctx, s: Season, sn: boolean) {
    R(g, 0, 5, 20, 9, '#9a7146')
    R(g, 0, 8, 20, 0.5, '#6b4528')
    R(g, 0, 11, 20, 0.5, '#6b4528')
    R(g, 1, 3, 18, 4, sn ? '#eef5fc' : '#5f3c26')
    if (!sn)
      for (let i = 0; i < 6; i++) {
        disc(g, 3 + i * 2.8, 3.5, 1.8, 2.5, i % 2 ? '#58a045' : '#7cc24c')
        if (s.fl && i % 2) R(g, 2.5 + i * 2.8, 2, 1, 1, s.fl[i % s.fl.length])
      }
    return [20, 14]
  },
  sandpit(g: Ctx, _: Season, sn: boolean) {
    R(g, 0, 0, 28, 18, '#a8743f')
    R(g, 0, 0, 28, 1, '#cf9a5e')
    R(g, 2, 2, 24, 13, sn ? '#eef5fc' : '#ecd394')
    if (!sn)
      for (let i = 0; i < 30; i++)
        R(g, 3 + hash(i, 1) * 22, 3 + hash(i, 2) * 11, 0.5, 0.5, '#c9a85e')
    disc(g, 9, 8, 4, 2.5, sn ? '#fff' : '#f7e4b0')
    R(g, 17, 6, 4, 4, '#d2432f')
    R(g, 17, 6, 4, 1, '#f0705a')
    R(g, 13, 11, 5, 1, '#2f63a8')
    return [28, 18]
  },
  barbecue(g: Ctx, _: Season, sn: boolean) {
    line(g, 5, 12, 2, 22, 1, '#3a3f49')
    line(g, 9, 12, 12, 22, 1, '#3a3f49')
    R(g, 7, 12, 1, 9, '#3a3f49')
    disc(g, 7, 9, 6.5, 4.5, '#2b2f38')
    disc(g, 7, 6.5, 6.5, 4, sn ? '#eef5fc' : '#454b58')
    R(g, 1, 8.5, 12, 0.5, '#8a8f98')
    R(g, 6, 1, 2, 1.5, '#c98f58')
    disc(g, 12, 21, 1.5, 1.5, '#23262e')
    return [15, 23]
  },
  loungers(g: Ctx, _: Season, sn: boolean) {
    for (const x of [1, 17]) {
      R(g, x, 4, 11, 20, '#8a5f38')
      R(g, x + 1, 3, 9, 19, sn ? '#eef5fc' : '#3f7fb0')
      for (let y = 6; y < 21 && !sn; y += 4) R(g, x + 1, y, 9, 1.5, '#f4f2ea')
      R(g, x + 2, 3, 7, 3, '#fbfaf5')
      for (const k of [0, 10]) R(g, x + k, 22, 1, 4, '#6b4528')
    }
    return [29, 26]
  },
  garden_shed(g: Ctx, _: Season, sn: boolean) {
    R(g, 2, 14, 30, 22, '#9a6a40')
    for (let x = 2; x < 32; x += 4) R(g, x, 14, 1, 22, '#7a4f2c')
    R(g, 0, 0, 34, 14, sn ? '#eef5fc' : '#4c5362')
    R(g, 0, 0, 34, 2, sn ? '#fff' : '#6a7284')
    R(g, 0, 13, 34, 1, '#2a2e39')
    R(g, 7, 18, 9, 18, '#6b4528')
    R(g, 14, 26, 1, 2, '#ffd75e')
    R(g, 20, 19, 8, 8, '#f4f2ea')
    R(g, 21, 20, 6, 6, '#7fa9c0')
    return [34, 36]
  },
  swing(g: Ctx) {
    line(g, 5, 0, 0, 28, 2, '#c0503a')
    line(g, 33, 0, 38, 28, 2, '#c0503a')
    R(g, 4, 0, 32, 2, '#c0503a')
    for (const x of [11, 23]) {
      R(g, x, 2, 1, 18, '#8a8f98')
      R(g, x + 6, 2, 1, 18, '#8a8f98')
      R(g, x - 1, 20, 9, 2, '#3f6f8a')
    }
    return [40, 30]
  },
  vending_machine(g: Ctx) {
    R(g, 0, 0, 18, 32, '#3f7fc0')
    R(g, 2, 2, 14, 17, '#dfeef4')
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 3; i++)
        R(
          g,
          3 + i * 4,
          4 + r * 5,
          3,
          3,
          ['#fff', '#f2c14a', '#d2432f'][(i + r) % 3],
        )
    R(g, 3, 22, 12, 5, '#23262e')
    R(g, 0, 30, 18, 2, '#23262e')
    return [18, 32]
  },
  siren(g: Ctx) {
    R(g, 7, 10, 3, 60, '#9aa0a8')
    R(g, 1, 0, 15, 4, '#c4c8d0')
    R(g, 3, 4, 11, 6, '#8a8f98')
    return [17, 70]
  },
  bollard(g: Ctx) {
    R(g, 0, 0, 4, 11, '#f4f2ea')
    R(g, 0, 3, 4, 3, '#d2432f')
    return [4, 11]
  },
  bicycle_parking(g: Ctx) {
    for (let i = 0; i < 4; i++) {
      R(g, i * 9, 4, 1, 10, '#8a8f98')
      R(g, i * 9 + 5, 4, 1, 10, '#8a8f98')
      R(g, i * 9, 3, 6, 1, '#c4c8d0')
    }
    disc(g, 6, 11, 4, 4, '#26242c')
    disc(g, 18, 11, 4, 4, '#26242c')
    disc(g, 6, 11, 2, 2, '#c4c8d0')
    disc(g, 18, 11, 2, 2, '#c4c8d0')
    line(g, 6, 10, 12, 5, 2, '#d2432f')
    line(g, 12, 5, 18, 10, 2, '#d2432f')
    return [36, 16]
  },
  gate(g: Ctx) {
    for (let y = 2; y < 12; y += 4) R(g, 0, y, 30, 1, '#9aa0a8')
    for (const x of [0, 15, 29]) R(g, x, 0, 2, 14, '#6a7280')
    return [31, 14]
  },
  place_sign(g: Ctx, _: Season, sn: boolean, village?: unknown) {
    R(g, 6, 20, 2, 18, '#9aa0a8')
    R(g, 47, 20, 2, 18, '#9aa0a8')
    R(g, 0, 0, 55, 24, '#1c1a18')
    R(g, 0.5, 0.5, 54, 23, '#ffd21f')
    R(g, 1.5, 1.5, 52, 21, '#1c1a18')
    R(g, 2, 2, 51, 20, '#ffd21f')
    label(g, village ? String(village) : 'Mühlhausen', 27.5, 9, 7, '#1c1a18')
    label(g, 'Kreisstadt Unna', 27.5, 17.5, 5, '#1c1a18')
    if (sn) R(g, 0, 0, 55, 1.5, '#fff')
    return [55, 38]
  },
  pool(g: Ctx, _: Season, sn: boolean) {
    disc(g, 22, 15, 21, 13, '#8a8f98')
    disc(g, 22, 13, 21, 12, '#dfe6ea')
    disc(g, 22, 13, 19, 10, sn ? '#cddcec' : '#4fb8de')
    if (!sn)
      for (let i = 0; i < 26; i++)
        R(
          g,
          7 + hash(i, 4) * 28,
          6 + hash(4, i) * 14,
          2 + hash(i, 6) * 2,
          0.5,
          i % 3 ? '#a5e2f4' : '#2f94c0',
        )
    R(g, 35, 1, 1, 14, '#c4c8d0')
    R(g, 39, 1, 1, 14, '#c4c8d0')
    for (const y of [3, 6, 9]) R(g, 35, y, 5, 0.5, '#8a8f98')
    return [45, 30]
  },
  pool_square(g: Ctx, _: Season, sn: boolean) {
    R(g, 0, 0, 34, 56, '#d8d2c4')
    for (let i = 0; i < 56; i += 4) R(g, 0, i, 34, 0.5, '#b9b3a5')
    for (let i = 0; i < 34; i += 4) R(g, i, 0, 0.5, 56, '#b9b3a5')
    R(g, 4, 4, 26, 48, '#f4f2ea')
    R(g, 5, 5, 24, 46, sn ? '#cddcec' : '#4fb8de')
    R(g, 5, 5, 24, 3, '#2f94c0')
    if (!sn)
      for (let i = 0; i < 44; i++)
        R(
          g,
          6 + hash(i, 4) * 19,
          9 + hash(4, i) * 40,
          3,
          0.5,
          i % 3 ? '#a5e2f4' : '#2f94c0',
        )
    return [34, 56]
  },
  // Street furniture as it stands in Germany.
  letterbox(g: Ctx, _: Season, sn: boolean) {
    R(g, 3, 10, 1.5, 15, '#6a6f78')
    R(g, 9.5, 10, 1.5, 15, '#6a6f78')
    R(g, 0, 0, 14, 15, '#f7c600')
    R(g, 0, 0, 14, 1.5, sn ? '#fff' : '#ffe06a')
    R(g, 12.5, 1, 1.5, 14, '#c99a00')
    R(g, 2, 3, 9, 1.5, '#2a2620')
    R(g, 3, 7, 7, 5, '#fff')
    for (let i = 0; i < 3; i++) R(g, 4, 8 + i * 1.5, 5, 0.5, '#8a8f98')
    return [14, 25]
  },
  /** Six metres of a row in the solar field, tilted to the south. */
  solar_panel(g: Ctx, _: Season, sn: boolean) {
    for (const x of [6, 39]) {
      R(g, x, 18, 2, 10, '#7c838a')
      R(g, x, 18, 0.5, 10, '#aab0b6')
    }
    R(g, 0, 0, 48, 21, '#9aa3ad')
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) {
        R(g, 0.5 + i * 8, 0.5 + j * 7, 7, 6, '#24406e')
        R(g, 0.5 + i * 8, 0.5 + j * 7, 7, 1.5, '#3f63a0')
        R(g, 4 + i * 8, 0.5 + j * 7, 0.5, 6, '#4f74b0')
        R(g, 0.5 + i * 8, 3.5 + j * 7, 7, 0.5, '#1a3056')
      }
    if (sn) R(g, 0, 0, 48, 5, '#f4f8fc')
    return [48, 28]
  },
  /** A mast of steel for mobile phones */
  communication_tower(g: Ctx, _: Season, sn: boolean) {
    for (let j = 0; j < 60; j++) {
      const w = 5 + j / 9,
        x = 12 - w / 2
      R(g, x, 10 + j, 1.5, 1, '#c3c8cd')
      R(g, x + w - 1.5, 10 + j, 1.5, 1, '#7c838a')
      const t = j % 12
      R(g, x + (w * t) / 12, 10 + j, 1, 1, '#9aa3ad')
      R(g, x + w - 1 - (w * t) / 12, 10 + j, 1, 1, '#8b9198')
    }
    R(g, 11.5, 0, 1, 10, '#8b9198')
    for (const x of [5, 17]) {
      R(g, x, 10, 2.5, 13, '#eef0f0')
      R(g, x + 2, 10, 0.5, 13, '#9aa3ad')
    }
    R(g, 7, 15, 10, 1, '#7c838a')
    R(g, 1, 58, 8, 12, sn ? '#e6eef7' : '#a9ada6')
    R(g, 1, 58, 8, 2, '#d5d9d3')
    return [24, 70]
  },
  cabinet(g: Ctx, _: Season, sn: boolean) {
    R(g, 0, 1, 18, 18, '#a9ada6')
    R(g, 0, 0, 18, 2, sn ? '#fff' : '#c9ccc5')
    R(g, 9, 2, 0.5, 16, '#7c807a')
    R(g, 16.5, 2, 1.5, 17, '#888c85')
    for (let i = 0; i < 3; i++) {
      R(g, 2, 4 + i, 5, 0.5, '#7c807a')
      R(g, 11, 4 + i, 4.5, 0.5, '#7c807a')
    }
    R(g, 7.5, 10, 1, 2, '#4a4e4a')
    R(g, 0, 18, 18, 2, '#6f736d')
    return [18, 20]
  },
  hydrant_sign(g: Ctx) {
    R(g, 4, 8, 1.5, 14, '#9aa0a8')
    R(g, 0, 0, 9.5, 8, '#d2342c')
    R(g, 0.5, 0.5, 8.5, 7, '#fff')
    plate(g, 'H', 2, 1.5)
    R(g, 4, 2, 3.5, 0.5, '#1c1c28')
    R(g, 4.5, 4, 0.5, 3, '#1c1c28')
    R(g, 2.5, 5, 5, 0.5, '#1c1c28')
    return [10, 22]
  },
  delineator(g: Ctx, _: Season, sn: boolean) {
    R(g, 0, 0, 3, 15, '#f4f2ea')
    R(g, 2.5, 0, 0.5, 15, '#c4c0b6')
    R(g, 0, 3, 3, 4, '#23262e')
    R(g, 1, 3.5, 1, 3, '#ffb93a')
    if (sn) R(g, 0, 0, 3, 1, '#fff')
    return [3, 15]
  },
  hydrangea(g: Ctx, S: Season, sn: boolean) {
    put(
      g,
      blob(
        22,
        18,
        [
          [7, 11, 6],
          [15, 11, 6],
          [11, 8, 7],
        ],
        sn
          ? ['#a9bfd8', '#cddcec', '#eef5fc', '#ffffff']
          : ['#2e6b34', '#418a3c', '#62a848', '#8ccb5c'],
        3,
      ),
      0,
      0,
    )
    if (S.fl)
      for (let i = 0; i < 9; i++) {
        const x = 2 + hash(i, 8) * 15,
          y = 2 + hash(8, i) * 10,
          c = i % 3 ? '#8c9fe8' : '#e08ac0'
        disc(g, x, y, 1.5, 1, c)
        R(g, x, y - 0.5, 1, 0.5, '#e4e8ff')
      }
    return [22, 18]
  },
  box(g: Ctx, _: Season, sn: boolean) {
    put(
      g,
      blob(
        16,
        16,
        [[8, 8, 7.5]],
        sn
          ? ['#a9bfd8', '#cddcec', '#eef5fc', '#ffffff']
          : ['#1f5530', '#2c6b38', '#438a45', '#69ab55'],
        5,
      ),
      0,
      0,
    )
    return [16, 16]
  },
  thuja(g: Ctx, _: Season, sn: boolean) {
    put(
      g,
      blob(
        16,
        40,
        [
          [8, 9, 5],
          [8, 17, 6.5],
          [8, 26, 7.5],
          [8, 33, 7],
        ],
        sn
          ? ['#35675a', '#5d8b80', '#cddcec', '#ffffff']
          : ['#1f5236', '#2c6a41', '#418550', '#66a25a'],
        6,
      ),
      0,
      0,
    )
    return [16, 40]
  },
}
/* Signs. The first ones follow the German road traffic regulations. */
const letters = (
  g: Ctx | null,
  s: string,
  x: number,
  y: number,
  size: number,
  c: string,
) => {
  // small text without grey edges
  const [t, q] = raw(Math.ceil(size * s.length * 1.7) + 8, Math.ceil(size * 3))
  q.font = `bold ${size * 2}px Arial, Helvetica, sans-serif`
  q.textBaseline = 'middle'
  const w = Math.ceil(q.measureText(s).width)
  q.fillText(s, 1, size * 1.5)
  const id = q.getImageData(0, 0, t.width, t.height),
    k = rgb(c)
  for (let i = 0; i < id.data.length; i += 4) {
    id.data[i + 3] = id.data[i + 3] > 105 ? 255 : 0
    id.data.set(k, i)
  }
  q.putImageData(id, 0, 0)
  if (g)
    g.drawImage(
      t,
      half(x - w / 4),
      half(y - size * 0.75),
      t.width / 2,
      t.height / 2,
    )
  return w / 2
}
export const label = (
  g: Ctx,
  s: string,
  x: number,
  y: number,
  size: number,
  c: string,
) => letters(g, s, x, y, size, c)
const pole = (g: Ctx, x: number, y: number, h: number) => {
  R(g, x - 0.5, y, 2, h, '#9aa0a8')
  R(g, x - 0.5, y, 0.5, h, '#d5d9de')
}
export const SIGNS: Record<string, Draw> = {
  give_way(g: Ctx) {
    pole(g, 8, 13, 22)
    for (let y = 0; y < 14; y += 0.5) {
      const w = 8 * (1 - y / 14)
      R(g, 8.5 - w, y, w * 2, 0.5, '#d2342c')
    }
    for (let y = 1.5; y < 9; y += 0.5) {
      const w = 5.6 * (1 - (y - 1.5) / 9.5)
      R(g, 8.5 - w, y, w * 2, 0.5, '#fff')
    }
    return [17, 35]
  },
  priority(g: Ctx) {
    pole(g, 8, 14, 21)
    for (let y = -8; y <= 8; y += 0.5) {
      const w = 8 - Math.abs(y)
      R(g, 8.5 - w, 8 + y, w * 2, 0.5, '#fff')
    }
    for (let y = -5; y <= 5; y += 0.5) {
      const w = 5 - Math.abs(y)
      R(g, 8.5 - w, 8 + y, w * 2, 0.5, '#ffcf1f')
    }
    return [17, 35]
  },
  limit70: (g: Ctx) => limit(g, '70'),
  limit50: (g: Ctx) => limit(g, '50'),
  limit30: (g: Ctx) => limit(g, '30'),
  no_stopping(g: Ctx) {
    pole(g, 8, 15, 20)
    disc(g, 8, 8, 7.5, 7.5, '#d2342c')
    disc(g, 8, 8, 5.5, 5.5, '#1f5fb4')
    for (const s of [-1, 1])
      line(g, 8 - 4 * s, 4, 8 + 4 * s, 12, 1.5, '#d2342c')
    return [17, 35]
  },
  children(g: Ctx) {
    warning(g)
    for (const [x, y] of [
      [5.5, 7.5],
      [9.5, 6.5],
    ]) {
      R(g, x, y, 1.5, 1.5, '#1c1c28')
      R(g, x, y + 1.5, 1.5, 2, '#1c1c28')
      R(g, x - 0.5, y + 3.5, 0.5, 1, '#1c1c28')
      R(g, x + 1.5, y + 3.5, 0.5, 1, '#1c1c28')
    }
    return [17, 35]
  },
  walkers(g: Ctx) {
    warning(g)
    R(g, 8, 5, 1.5, 1.5, '#1c1c28')
    R(g, 7.5, 6.5, 2, 2.5, '#1c1c28')
    R(g, 7, 9, 1, 2, '#1c1c28')
    R(g, 9.5, 9, 1, 2, '#1c1c28')
    return [17, 35]
  },
  /** A junction where the traffic from the right goes first. */
  right_first(g: Ctx) {
    warning(g)
    line(g, 6, 6, 11, 11, 1.5, '#1c1c28')
    line(g, 11, 6, 6, 11, 1.5, '#1c1c28')
    return [17, 35]
  },
  stop_sign(g: Ctx) {
    pole(g, 8, 15, 20)
    for (let y = 0; y < 16; y += 0.5) {
      const w = 8 - Math.max(0, 4.5 - y, y - 11)
      R(g, 8.5 - w, y, w * 2, 0.5, '#fff')
      if (y > 0.5 && y < 15) R(g, 9 - w, y, w * 2 - 1, 0.5, '#d2342c')
    }
    label(g, 'STOP', 9, 8.5, 5, '#fff')
    return [17, 35]
  },
  zone30(g: Ctx) {
    pole(g, 9, 21, 16)
    R(g, 0, 0, 19, 22, '#8a8f98')
    R(g, 0.5, 0.5, 18, 21, '#fff')
    disc(g, 9, 8, 7, 7, '#d2342c')
    disc(g, 9, 8, 5, 5, '#fff')
    label(g, '30', 9.5, 8.7, 5, '#1c1c28')
    label(g, 'ZONE', 9.5, 18.5, 3.6, '#1c1c28')
    return [19, 37]
  },
  crossing(g: Ctx) {
    pole(g, 8, 16, 19)
    // A blue and white sleeve, so that drivers see the crossing early.
    for (let y = 22; y < 34; y += 3)
      R(g, 7.5, y, 2.5, 3, (y - 22) % 6 ? '#f4f2ea' : '#1f5fb4')
    R(g, 0, 0, 17, 17, '#1f5fb4')
    R(g, 0, 0, 17, 0.5, '#fff')
    R(g, 0, 16.5, 17, 0.5, '#fff')
    R(g, 0, 0, 0.5, 17, '#fff')
    R(g, 16.5, 0, 0.5, 17, '#fff')
    for (let y = 2; y < 15; y += 0.5) {
      const w = (7 * (y - 2)) / 13
      R(g, 8.5 - w, y, w * 2, 0.5, '#fff')
    }
    R(g, 8, 5, 1.5, 1.5, '#1c1c28')
    R(g, 7.5, 7, 2.5, 3.5, '#1c1c28')
    line(g, 8, 10, 6.5, 13, 1, '#1c1c28')
    line(g, 9, 10, 10.5, 13, 1, '#1c1c28')
    return [17, 35]
  },
  living_street(g: Ctx) {
    pole(g, 12, 15, 20)
    R(g, 0, 0, 26, 17, '#fff')
    R(g, 0.5, 0.5, 25, 16, '#1f5fb4')
    R(g, 17, 4, 7, 6, '#fff')
    for (let i = 0; i < 4; i++) R(g, 17 + i, 4 - i, 7 - i * 2, 1, '#fff')
    R(g, 4, 3, 2, 2, '#fff')
    R(g, 3.5, 5.5, 3, 5, '#fff')
    R(g, 4, 10, 1, 4, '#fff')
    R(g, 5.5, 10, 1, 4, '#fff')
    R(g, 10, 6, 1.5, 1.5, '#fff')
    R(g, 9.5, 8, 2.5, 3, '#fff')
    R(g, 10, 11, 1.5, 3, '#fff')
    R(g, 13, 12, 6, 2, '#fff')
    return [26, 35]
  },
  parking_sign(g: Ctx) {
    pole(g, 8, 16, 19)
    R(g, 0, 0, 17, 17, '#fff')
    R(g, 0.5, 0.5, 16, 16, '#1f5fb4')
    label(g, 'P', 8.7, 9, 11, '#ffffff')
    return [17, 35]
  },
}
/** A cairn and a board of wood with the name and the height of a hill. */
export function summit(names: string[], sn: boolean) {
  const w =
      Math.max(...names.map((n) => letters(null, n, 0, 0, 6, '#ffffff'))) + 12,
    [c, g] = mk(w + 26, 52),
    m = w / 2
  for (const x of [m - w * 0.32, m + w * 0.32]) {
    R(g, x - 1.5, 4, 3, 44, '#7a5432')
    R(g, x - 1.5, 4, 1, 44, '#a97c4e')
  }
  R(g, 1, 8, w - 2, names.length * 10 + 4, '#5f3f24')
  R(g, 2, 9, w - 4, names.length * 10 + 2, '#a8743f')
  for (let y = 12; y < names.length * 10 + 10; y += 5)
    R(g, 3, y, w - 6, 0.5, '#8f6034')
  names.forEach((n, i) => label(g, n, m, 15 + i * 10, 6, '#fff6dc'))
  R(g, 0, 5, w, 3, sn ? '#fff' : '#6b4528')
  // Stones that walkers have piled up
  for (const [x, y, a, b, tone] of [
    [6, 46, 6, 4, '#8c8a90'],
    [17, 46, 7, 4.5, '#7d7b82'],
    [11, 40, 6.5, 4, '#9a989e'],
    [13, 34, 5, 3.5, '#85838a'],
    [12, 29, 3.5, 2.5, '#a3a1a7'],
  ] as const) {
    disc(g, w + x, y + 0.5, a, b, '#4c4a52')
    disc(g, w + x, y, a - 0.5, b - 0.5, tone)
    disc(g, w + x - 1, y - 1, a * 0.5, b * 0.4, sn ? '#fff' : '#bcbac0')
  }
  return { c: outline(c, '#2f2220'), dx: m + 1 }
}
export function streetSign(names: string[]) {
  // white letters on blue, one board for each street
  const w =
      Math.max(...names.map((n) => letters(null, n, 0, 0, 5, '#ffffff'))) + 7,
    [c, g] = mk(w, 30 + names.length * 9)
  pole(g, w / 2 - 0.5, 2, 28 + names.length * 9)
  names.forEach((n, i) => {
    R(g, 0, i * 9, w, 8.5, '#f4f2ea')
    R(g, 0.5, i * 9 + 0.5, w - 1, 7.5, '#1d4f9c')
    label(g, n, w / 2, i * 9 + 4.6, 5, '#ffffff')
  })
  return { c: outline(c, '#1c2230'), dx: w / 2 + 1 }
}
/** A red ring with the highest speed in it. */
function limit(g: Ctx, speed: string) {
  pole(g, 8, 15, 20)
  disc(g, 8, 8, 7.5, 7.5, '#d2342c')
  disc(g, 8, 8, 5.5, 5.5, '#fff')
  label(g, speed, 8.5, 8.7, 6, '#1c1c28')
  return [17, 35]
}
/** A white triangle with a red rim, which warns of what is drawn in it. */
function warning(g: Ctx) {
  pole(g, 8, 14, 21)
  for (let y = 0; y < 14; y += 0.5) {
    const w = (8 * (y + 0.5)) / 14
    R(g, 8.5 - w, y, w * 2, 0.5, '#d2342c')
    if (y > 3.5 && y < 12.5) R(g, 10.3 - w, y, w * 2 - 3.6, 0.5, '#fff')
  }
}
/** Yellow signs to other places; `<` or `>` at the end of a name says where it points. */
export function directionSign(names: string[]) {
  const texts = names.map((n) => n.replace(/[<>]/g, '')),
    w =
      Math.max(...texts.map((n) => letters(null, n, 0, 0, 5, '#1c1c28'))) + 13,
    [c, g] = mk(w, 24 + names.length * 9)
  pole(g, w / 2 - 0.5, 2, 22 + names.length * 9)
  names.forEach((n, i) => {
    const left = n.startsWith('<')
    for (let y = 0; y < 8.5; y += 0.5) {
      const tip = Math.abs(y - 4),
        edge = y === 0 || y === 8
      R(g, left ? tip : 0, i * 9 + y, w - tip, 0.5, '#1c1c28')
      if (!edge)
        R(g, left ? tip + 0.5 : 0.5, i * 9 + y, w - tip - 1, 0.5, '#f5c400')
    }
    label(g, texts[i], w / 2 + (left ? 2 : -2), i * 9 + 4.6, 5, '#1c1c28')
  })
  return { c: outline(c, '#1c2230'), dx: w / 2 + 1 }
}
export function trafficLight(phase: number, sn: boolean, first = false) {
  // 0 red, 1 red and amber, 2 green, 3 amber
  const high = first ? 13 : 0,
    [c, g] = mk(11, 46 + high)
  if (first) {
    // The sign for priority over oncoming cars: a red arrow down, a white one up
    R(g, 0, 0, 11, 11, '#f4f2ea')
    R(g, 0.5, 0.5, 10, 10, '#1d4f9c')
    R(g, 5, 11, 1, 2, '#8a8f98')
    R(g, 3, 3, 1, 5, '#e0483a')
    R(g, 2, 6.5, 3, 1, '#e0483a')
    R(g, 7, 3, 1.5, 6, '#ffffff')
    R(g, 6, 3.5, 3.5, 1, '#ffffff')
    R(g, 7, 2, 1.5, 1, '#ffffff')
    g.translate(0, high)
  }
  R(g, 4, 22, 3, 24, '#8a8f98')
  R(g, 4, 22, 1, 24, '#c4c8d0')
  R(g, 0, 0, 11, 24, '#23262e')
  if (sn) R(g, 0, 0, 11, 2, '#fff')
  const on = [phase < 2, phase % 2 === 1, phase === 2],
    a = ['#ff4a3a', '#ffc02e', '#4be06a'],
    b = ['#5a2522', '#5c4a20', '#1f4a2c']
  for (let i = 0; i < 3; i++) {
    disc(g, 5, 5 + i * 7, 3, 3, on[i] ? a[i] : b[i])
    if (on[i]) R(g, 4, 3 + i * 7, 2, 1, '#fff')
  }
  return { c: outline(c, '#15171c'), dx: 6 }
}
