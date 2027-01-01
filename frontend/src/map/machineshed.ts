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
  R,
  rgb,
  type Rgb,
} from './art'
import { type Building, M } from './map'

/**
 * The barn for machines on the farm at the Mühlhauser Berg. Plan and roof are those of the
 * aerial image; its front was seen by nobody, so that is invented.
 *
 * Its bays are open. As at the fire station they are holes in the picture of the building,
 * and the floor behind them is part of the ground, so that vehicles stand in between.
 */

/** The first bay from the left of the building, how wide each is and how far they are apart. */
const FIRST = 108,
  WIDE = 43,
  PITCH = 47,
  /** Their height, and how far one can drive in. */
  HIGH = 45,
  DEEP = 66,
  /** So thick are the posts between them; behind those it is one room. */
  THICK = 5
/** The middle of each bay, from the left of the building. */
export const BAYS = [0, 1, 2, 3].map((n) => FIRST + n * PITCH + WIDE / 2)
const END = FIRST + 3 * PITCH + WIDE

const WALL = 56,
  INK = '#2b2022',
  SNOW = '#f4f8fc',
  BOARDS = ['#7a4a33', '#8d583d', '#9f6a4b', '#4f2e22'],
  STEEL = ['#59606a', '#8a929c', '#3d434c'],
  STONE = ['#a8a49b', '#bcb8ae', '#87837b']

interface Spot {
  x: number
  y: number
}

/** Is this place in the barn? `at` is the left end of its front. */
export function inShed(at: Spot, x: number, y: number) {
  const u = x - at.x - FIRST,
    v = y - at.y
  if (u <= 0 || u >= END - FIRST || v <= -DEEP || v >= 0.01) return false
  return v < -THICK || (u % PITCH > 0 && u % PITCH < WIDE)
}

/** Where its lamps shine at night, from the left and above the ground. */
export const SHED_LIGHTS: [number, number][] = [
  [42, 50],
  [BAYS[0] + PITCH / 2, 50],
  [BAYS[2] + PITCH / 2, 50],
]

/** The building, and how far it reaches to the left of its place. */
export function machineShed(
  b: Building,
  sn: boolean,
  lit: boolean,
): { c: Canvas; ov: number } {
  const ov = 4,
    w = b.w * M,
    W = w + ov * 2,
    deep = b.h * M - 22,
    H = deep + WALL,
    ridge = Math.round(deep * 0.42),
    [c, g] = mk(W, H)
  // Boards that stand upright on a low wall of concrete
  pixels(g, ov, deep, w, WALL, (X, Y) => {
    const n = Math.floor(X / 8),
      k = hash(n, 3, 611)
    if (X % 8 === 0) return BOARDS[3]
    return hash(X, Y >> 4, 612) < 0.12
      ? BOARDS[0]
      : k < 0.3
        ? BOARDS[2]
        : BOARDS[1]
  })
  pixels(g, ov, H - 9, FIRST - 4, 9, (X, Y) =>
    Y < 1 ? STONE[1] : hash(X, Y, 613) < 0.12 ? STONE[2] : STONE[0],
  )
  slidingDoor(g, ov + 20, H)
  // A small window of the workshop
  R(g, ov + 77, H - 34, 16, 12, '#e8e2d2')
  R(g, ov + 78, H - 33, 14, 10, lit ? '#ffd98a' : '#6ea3b8')
  R(g, ov + 78, H - 33, 14, 4, lit ? '#fff0bd' : '#a5d3df')
  R(g, ov + 84.5, H - 33, 1, 10, '#e8e2d2')
  // The beam over the bays, and their posts of steel
  const top = H - HIGH
  R(g, ov + FIRST - 4, top - 4, w - FIRST + 4, 4, STEEL[0])
  R(g, ov + FIRST - 4, top - 4, w - FIRST + 4, 1, STEEL[1])
  for (const at of BAYS) g.clearRect(ov + at - WIDE / 2, top, WIDE, HIGH)
  for (let n = 0; n <= BAYS.length; n++) {
    const x = ov + FIRST - 4 + n * PITCH
    R(g, x, top, 4, HIGH, STEEL[0])
    R(g, x, top, 1, HIGH, STEEL[1])
    R(g, x + 3.5, top, 0.5, HIGH, STEEL[2])
    R(g, x, H - 10, 4, 7, '#f2c62e')
    for (const y of [9, 6]) R(g, x, H - y, 4, 1.5, INK)
    R(g, x - 0.5, H - 3, 5, 3, STONE[0])
    // Braces to both sides, clear of what drives through
    if (n < BAYS.length) line(g, x + 4, top + 6, x + 9, top, 1, STEEL[0])
    if (n) line(g, x, top + 6, x - 5, top, 1, STEEL[0])
  }
  R(g, ov, deep, w, 4, 'rgba(20,10,14,.45)')
  for (const [x, up] of SHED_LIGHTS) {
    R(g, ov + x - 3, H - up - 2, 6, 2, INK)
    R(g, ov + x - 2, H - up, 4, 1, lit ? '#fff3c0' : '#d8d3c0')
  }
  roof(g, W, deep, ridge, sn)
  return { c: outline(c, INK), ov }
}

/** The door of the closed part, for hay and tools, on its rail. */
function slidingDoor(g: Ctx, x: number, H: number) {
  R(g, x - 3, H - 43, 52, 2, STEEL[2])
  R(g, x, H - 41, 44, 41, '#24443a')
  for (const side of [0, 22.5]) {
    R(g, x + 1 + side, H - 40, 20.5, 39, '#3f6f5c')
    for (let i = 4; i < 20; i += 4)
      R(g, x + 1 + side + i, H - 40, 0.5, 39, '#2f594a')
    line(g, x + 2 + side, H - 3, x + 20 + side, H - 38, 1.5, '#5d8f78')
    R(g, x + 1 + side, H - 21, 20.5, 1.5, '#5d8f78')
  }
  R(g, x + 19.5, H - 20, 1, 5, '#d8d3c0')
  R(g, x + 24, H - 20, 1, 5, '#d8d3c0')
}

/** Sheets of red metal: the side to the north lies in the shade, the other has faded. */
function roof(g: Ctx, W: number, deep: number, ridge: number, sn: boolean) {
  const north = sn
      ? ['#d3dfed', '#dfe8f3', '#c3d1e3']
      : ['#9c4236', '#a94d3f', '#7f332a'],
    south = sn
      ? ['#e9f0f8', '#f6f9fc', '#d6e1ee']
      : ['#cb7f63', '#d88f72', '#ad664d']
  pixels(g, 0, 0, W, deep, (X, Y) => {
    const back = Y / 2 < ridge,
      tones = back ? north : south,
      rib = X % 6,
      // Between two rafters the sheets let light in.
      clear =
        !sn && !back && X % 94 > 42 && X % 94 < 54 && Y / 2 > ridge + 14
          ? Y / 2 < deep - 14
          : false
    if (clear) return rib === 0 ? '#a9bcb8' : rib < 3 ? '#dbe6de' : '#c6d5cf'
    if (!sn && (Y === ridge + 60 || Y === (ridge * 2 + deep * 2) >> 1))
      return tones[2]
    if (rib === 0) return tones[2]
    if (rib === 1) return tones[1]
    return !sn && noise(X, Y, 26, 614) > 0.7 ? tones[1] : tones[0]
  })
  R(g, 0, ridge - 1.5, W, 3, sn ? '#ffffff' : '#b85a48')
  R(g, 0, ridge + 1.5, W, 0.5, sn ? north[2] : '#7f332a')
  R(g, 0, 0, W, 1, sn ? '#ffffff' : '#b85a48')
  for (const x of [0, W - 1.5])
    R(g, x, 0, 1.5, deep, sn ? '#ffffff' : '#e3d8c8')
  // The gutter
  R(g, 0, deep - 1, W, 1, sn ? '#ffffff' : '#b9bfc4')
  R(g, 0, deep, W, 1.5, STEEL[0])
  // Two ventilators on the ridge
  for (const x of [W * 0.3, W * 0.7]) {
    R(g, x - 3, ridge - 6, 6, 6, STEEL[1])
    R(g, x + 1.5, ridge - 6, 1.5, 6, STEEL[0])
    disc(g, x, ridge - 6.5, 4.5, 2, sn ? SNOW : '#aab1ba')
  }
}

const FLOOR = ['#8b857c', '#98928a', '#77716a', '#c9a850', '#a98a3c'].map(
  (tone) => rgb(tone),
)

/** The floor of the bays, seen from the left end of the front; it gets darker to the back. */
export function shedFloor(x: number, y: number): Rgb {
  const X = Math.floor(x * 2),
    Y = Math.floor(y * 2),
    u = (((x - FIRST) % PITCH) + PITCH) % PITCH,
    // Tyres have left their tracks in the middle of each bay.
    track = Math.abs(Math.abs(u - WIDE / 2) - 8) < 2.5,
    h = hash(X >> 1, Y, 615),
    straw = h < (noise(x, y, 14, 616) > 0.6 ? 0.16 : 0.03),
    tone = straw
      ? FLOOR[h < 0.02 ? 4 : 3]
      : FLOOR[track ? 2 : hash(X, Y, 617) < 0.14 ? 1 : 0],
    shade = Math.max(0.24, Math.min(0.9, 1 + y / 52))
  return [tone[0] * shade, tone[1] * shade, tone[2] * (shade * 0.94 + 0.06)]
}
