import { type Ctx, hash, mix, pixels, R, rpix } from './art'
// How the roof of a house is built up that reaches far back. One slope of tiles as deep as the
// whole house would look stretched, so no slope is deeper here than on a real house: behind it
// follow the other side of the ridge, a flat middle or a lower part of the house.

export interface RoofPlan {
  /**
   * `slope`: one slope up to the far edge. `ridge`: a ridge with a slope behind it.
   * `crown`: slopes on all four sides of a flat middle.
   */
  kind: 'slope' | 'ridge' | 'crown'
  /** How deep the slope is that one sees from the front; of a gable, the whole roof. */
  front: number
  /** How deep the slope behind the ridge is. */
  back: number
  /** How deep the lower part behind this roof is. */
  rest: number
  /** What the lower part is covered with. */
  part: 'flat' | 'gable'
}

/** Up to here one slope looks right. All numbers are in units, eight to a metre. */
const ONE = 84
/** Up to here two slopes do. */
const TWO = 128
/** So deep are the front slope and the one behind it on a deeper house. */
const FRONT = 58,
  BACK = 34
/** From this width on, a deep house has a flat middle. */
const BLOCK = 128
/** So wide are the slopes at the sides and at the back of a flat middle. */
export const SIDE = 22,
  FAR = 16

/** The roof of a house whose picture leaves `W` by `D` units for it. */
export function roofPlan(
  W: number,
  D: number,
  gable: boolean,
  flat: boolean,
  id: number,
): RoofPlan {
  const whole: RoofPlan = {
    kind: 'slope',
    front: D,
    back: 0,
    rest: 0,
    part: 'flat',
  }
  if (flat) return whole
  if (gable) {
    // A wide gable carries a longer roof than a narrow one.
    const most = Math.round(Math.max(60, Math.min(100, W * 0.8)))
    if (D <= most + 24) return whole
    const rest = D - most
    return {
      ...whole,
      front: most,
      rest,
      part:
        rest > 40 && rest < 110 && hash(id, 31, 77) < 0.5 ? 'gable' : 'flat',
    }
  }
  if (D <= ONE) return whole
  if (D <= TWO) {
    const front = Math.round(D * 0.62)
    return { ...whole, kind: 'ridge', front, back: D - front }
  }
  if (W >= BLOCK) return { ...whole, kind: 'crown', front: FRONT, back: FAR }
  return {
    ...whole,
    kind: 'ridge',
    front: FRONT,
    back: BACK,
    rest: D - FRONT - BACK,
  }
}

/** The tiles of a slope that lies away from the light. */
export const shaded = (p: string[]) => [p[3], p[0], mix(p[1], p[0], 0.3), p[3]]

const COVERS = [
  ['#a3a19b', '#bcbab3', '#85837f'],
  ['#77787c', '#8a8b90', '#626367'],
  ['#7f9160', '#98a873', '#6a7b50'],
]

/** A flat roof with its edge, and what stands on a large one: domes of glass and vents. */
export function flatRoof(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  id: number,
  sn: boolean,
) {
  const k = hash(id, 33, 77),
    cover = sn
      ? ['#e8f0f9', '#ffffff', '#d3e0ee']
      : COVERS[k < 0.5 ? 0 : k < 0.85 ? 1 : 2]
  pixels(g, x, y, w, h, (X: number, Y: number) => {
    const n = hash(X >> 1, Y, id + 7)
    return n < 0.1 ? cover[1] : n > 0.9 ? cover[2] : cover[0]
  })
  const light = sn ? '#fff' : '#d6d3ca'
  // The wall of the edge throws a shadow onto the roof.
  R(g, x, y, w, 2, light)
  R(g, x, y + 2, w, 1.5, 'rgba(30,25,45,.3)')
  R(g, x, y, 2, h, light)
  R(g, x + 2, y + 2, 1, h - 2, 'rgba(30,25,45,.3)')
  R(g, x + w - 2, y, 2, h, sn ? '#dbe6f2' : '#a5a29a')
  if (w < 34 || h < 26) return
  furnish(g, x, y, w, h, id, sn)
}

/** Domes of glass, vents and the head of a staircase, here and there on a flat roof. */
export function furnish(
  g: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  id: number,
  sn: boolean,
) {
  const nx = Math.max(1, Math.floor((w - 12) / 52)),
    ny = Math.max(1, Math.floor((h - 10) / 52)),
    stairs = nx * ny > 5 ? Math.floor(hash(id, 35, 77) * nx * ny) : -1
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const what = hash(id, i + 40, j),
        // None stands exactly in a row with the others.
        off = (n: number, room: number) =>
          (hash(id + n, i, j) - 0.5) * Math.max(0, room - 32),
        cx = Math.round(
          x + 6 + ((i + 0.5) * (w - 12)) / nx + off(3, (w - 12) / nx),
        ),
        cy = Math.round(
          y + 5 + ((j + 0.5) * (h - 10)) / ny + off(5, (h - 10) / ny),
        )
      if (j * nx + i === stairs) {
        R(g, cx - 13, cy - 9, 31, 23, 'rgba(30,25,45,.3)')
        R(g, cx - 15, cy - 13, 30, 14, sn ? '#fff' : '#b9b6ae')
        R(g, cx - 15, cy - 13, 30, 1.5, sn ? '#fff' : '#d6d3ca')
        R(g, cx - 15, cy + 1, 30, 12, '#8e8b85')
        R(g, cx - 4, cy + 3, 8, 10, '#5b6470')
      } else if (what < 0.36) {
        // A dome of glass
        R(g, cx - 7, cy - 4, 15, 10, 'rgba(30,25,45,.3)')
        R(g, cx - 8, cy - 5, 14, 9, '#e6e4dc')
        R(g, cx - 7, cy - 4, 12, 7, sn ? '#eef5fc' : '#8fb9cc')
        R(g, cx - 7, cy - 4, 12, 2, '#d5e9f2')
      } else if (what < 0.52) {
        // A vent
        R(g, cx - 5, cy - 4, 13, 11, 'rgba(30,25,45,.3)')
        R(g, cx - 6, cy - 6, 12, 7, sn ? '#fff' : '#c6cacf')
        R(g, cx - 6, cy + 1, 12, 5, '#858b94')
        for (let s = 0; s < 10; s += 2)
          R(g, cx - 5 + s, cy + 2, 1, 3, '#646a73')
      } else if (what < 0.66) {
        // A small pipe
        R(g, cx, cy - 4, 3, 7, '#9aa0a8')
        R(g, cx - 1, cy - 5, 5, 2, sn ? '#fff' : '#c6cacf')
      }
    }
}

/** A roof with its gable to the street, `D` deep, whose lower edges are at `at(x)`. */
export function gableRoof(
  g: Ctx,
  x0: number,
  W: number,
  D: number,
  apex: number,
  p: string[],
) {
  const cx = W / 2,
    dk = [p[3], p[0], p[1], p[3]],
    deep = Math.ceil(cx * 0.68)
  pixels(g, x0, apex, W, D + deep, (X: number, Y: number) => {
    const x = X / 2,
      v = Y / 2 - Math.abs(x + 0.25 - cx) * 0.68
    return v >= 0 && v < D
      ? rpix(x < cx ? x : W - x, v + D * 3 + 6, x < cx ? p : dk)
      : null
  })
  R(g, x0 + cx - 1, apex, 2, D, p[2])
  R(g, x0 + cx + 0.5, apex, 0.5, D, p[0])
  for (let y = 0; y < D; y += 3) R(g, x0 + cx - 1, apex + y, 2, 0.5, p[0])
}

/** What lies behind the front slope of a house whose ridge is at `ridge`; `top` is the far edge. */
export function behindRidge(
  g: Ctx,
  { kind, back, rest }: RoofPlan,
  W: number,
  ov: number,
  top: number,
  ridge: number,
  hip: number,
  p: string[],
  id: number,
  sn: boolean,
) {
  const dk = shaded(p)
  if (rest) flatRoof(g, ov, top, W - ov * 2, rest + 2, id, sn)
  if (kind === 'crown') {
    const deep = ridge - top
    pixels(g, 0, top, W, deep, (X: number, Y: number) => {
      const x = X / 2,
        y = Y / 2,
        // How far it is from each edge, as a part of the slope there
        left = x / SIDE,
        right = (W - x - 0.5) / SIDE,
        far = y / FAR,
        near = Math.min(left, right, far)
      if (near >= 1) return null
      return near === far
        ? rpix(x, FAR - y + 200, dk)
        : near === left
          ? rpix(y, x, p)
          : rpix(y, W - x, dk)
    })
    flatRoof(g, SIDE, top + FAR, W - SIDE * 2, deep - FAR + 1, id, sn)
    return
  }
  const from = ridge - back
  pixels(g, 0, from, W, back, (X: number, Y: number) => {
    const x = X / 2,
      y = Y / 2,
      inset = (hip * y) / back
    return x < inset
      ? rpix(y, x, p)
      : x >= W - inset
        ? rpix(y, W - x, dk)
        : rpix(x, back - y + 200, dk)
  })
  if (hip)
    for (let y = 0; y < back; y++) {
      const inset = Math.round((hip * y) / back)
      R(g, inset, from + y, 1.5, 1, p[2])
      R(g, W - inset - 1.5, from + y, 1.5, 1, p[3])
    }
  else {
    R(g, 0, from, 1, back, sn ? '#fff' : '#d8d4ca')
    R(g, W - 1, from, 1, back, '#6a655f')
  }
}
