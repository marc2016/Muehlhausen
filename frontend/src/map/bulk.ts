import type { Cast } from './cast'
import { wallOf } from './halls'
import { highOf } from './houses'
import { back, BEND } from './mall'
import type { Building } from './map'
import { LONGEST, type Shade } from './shade'

/** Farm buildings that are only low walls. */
const LOW = new Set(['silo', 'dung'])
/** These are round. */
const ROUND = new Set(['rotunda', 'tank', 'slurry'])

/** How high the walls of a building are, and its ridge above them, in units. */
export function bulkOf(b: Building): { wall: number; ridge: number } {
  const wide = b.w * 8,
    deep = b.h * 8,
    /** A roof rises to the middle of the side across its ridge. */
    rise = (most: number) =>
      b.shape === 'flat'
        ? 0
        : Math.min(most, (b.ridge === 'front' ? wide : deep) * 0.34)
  if (b.look && LOW.has(b.look)) return { wall: 10, ridge: 0 }
  if (b.town) {
    const { kind, storeys } = b.town
    return kind === 'church' || kind === 'tower'
      ? { wall: 90, ridge: 20 }
      : { wall: 10 + (storeys ?? 2) * 23, ridge: 0 }
  }
  // Besides the hall there are low things in front of it, and a ramp onto its roof.
  if (b.market && b.market.part !== 'hall') return { wall: 20, ridge: 0 }
  if (b.form === 'garage') return { wall: 22, ridge: 0 }
  if (b.form === 'haus') return { wall: 10 + b.floors * 23, ridge: rise(34) }
  if (b.form === 'scheune') return { wall: 40, ridge: rise(30) }
  return { wall: b.look ? wallOf(b) : 38, ridge: b.look ? rise(14) : 0 }
}

/** The shadow of a building: its walls and its ridge, moved as far as they are high. */
export function shadeOfBuilding(shade: Shade, b: Building, cast: Cast) {
  const x0 = b.x * 8,
    y0 = b.y * 8,
    x1 = x0 + b.w * 8,
    y1 = y0 + b.h * 8,
    { wall, ridge } = bulkOf(b),
    most = LONGEST / Math.max(0.01, Math.hypot(cast.x, cast.y)),
    low = Math.min(wall, most),
    high = Math.min(wall + ridge, most),
    x = (x0 + x1) / 2,
    y = (y0 + y1) / 2
  if ((b.look && ROUND.has(b.look)) || b.mall?.part === 'ramp') {
    for (let up = 0; up <= low; up += 2)
      shade.disc(x + cast.x * up, y + cast.y * up, (x1 - x0) / 2, (y1 - y0) / 2)
    return
  }
  const corners: [number, number][] = [
    [x0, y0],
    [x1, y0],
    [x0, y1],
    // The entrance of the shopping centre is round there.
    ...(b.mall?.part === 'entrance'
      ? [0, 0.3, 0.6, 0.85, 1].map((u): [number, number] => [
          x1 - BEND + u * BEND,
          y1 - back(u),
        ])
      : [[x1, y1] as [number, number]]),
  ]
  shade.hull([
    ...corners,
    ...corners.map(([a, c]): [number, number] => [
      a + cast.x * low,
      c + cast.y * low,
    ]),
    ...(ridge
      ? (b.ridge === 'front'
          ? [
              [x, y0],
              [x, y1],
            ]
          : [
              [x0, y],
              [x1, y],
            ]
        ).map(([a, c]): [number, number] => [
          a + cast.x * high,
          c + cast.y * high,
        ])
      : []),
  ])
}

/** Nobody sees through these. */
const CLOSED = new Set(['boards', 'noise', 'pencils'])

/** The shadow of one piece of a fence: its posts and rails, or all of it. */
export function shadeOfFence(
  shade: Shade,
  kind: string,
  [x, y]: [number, number],
  [dx, dy]: [number, number],
  cast: Cast,
) {
  const high = highOf(kind),
    at = (part: number, up: number): [number, number] => [
      x + dx * part + cast.x * up,
      y + dy * part + cast.y * up,
    ]
  if (CLOSED.has(kind))
    return shade.upright([x, y], [x + dx, y + dy], high, cast)
  for (const up of [high * 0.45, high - 1])
    shade.upright(at(0, up), at(1, up), 1, cast, 1)
  for (const part of [0, 0.5])
    shade.upright(at(part, 0), at(part, 0), high, cast, 1)
}
