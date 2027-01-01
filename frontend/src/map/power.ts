import { type Ctx, line, R } from './art'
import { type Big, edged } from './works'

// The power lines: masts of steel lattice, and what stands in the substation where they end.

const STEEL = ['#68727e', '#929ca8', '#bcc5cf'],
  GLASS = '#7a4a34',
  SNOW = '#f4f8fc'

const bar = (g: Ctx, a: number, b: number, c: number, d: number, tone = 1) =>
  line(g, a, b, c, d, tone ? 1 : 0.5, STEEL[tone])

/** So high is a mast, and where its cables hang: how far to the side and how high. */
const HIGH = 208
export const HOLDS: readonly [side: number, up: number][] = [
  [0, HIGH],
  [-24, 166],
  [24, 166],
  [-38, 134],
  [38, 134],
  [-26, 102],
  [26, 102],
]

const mast = (sn: boolean) =>
  edged(92, HIGH + 2, (g) => {
    const m = 46,
      foot = HIGH + 1,
      /** Half of its width at a height */
      half = (y: number) => 1.5 + Math.max(0, y - 36) * 0.072
    for (let y = 6, n = 0; y < foot - 4; n++) {
      const next = Math.min(foot, y + 6 + half(y) * 1.5),
        a = half(y),
        b = half(next)
      bar(g, m - a, y, m + b, next, n % 2)
      bar(g, m + a, y, m - b, next, (n + 1) % 2)
      R(g, m - a, y, a * 2, 0.5, STEEL[0])
      y = next
    }
    bar(g, m - 1, 1, m - half(foot), foot, 2)
    bar(g, m + 1, 1, m + half(foot), foot, 0)
    bar(g, m + 0.5, 1, m + half(foot) - 0.5, foot, 1)
    for (const [side, up] of HOLDS.slice(1)) {
      const y = foot - up - 9,
        x = m + side,
        s = Math.sign(side)
      bar(g, m, y - 7, x, y, 1)
      bar(g, m, y + 1, x, y + 1, side < 0 ? 2 : 1)
      for (let i = 6; i < Math.abs(side) - 2; i += 6)
        bar(g, m + i * s, y, m + (i + 4) * s, y - 5 + i * 0.13, 0)
      if (sn) line(g, m, y - 8, x, y - 1, 1, SNOW)
      // The insulators
      for (let i = 0; i < 8; i += 2) {
        R(g, x - 1.5, y + 1 + i, 3, 1, GLASS)
        R(g, x - 0.5, y + 2 + i, 1, 1, '#c99a7c')
      }
    }
    for (const s of [-1, 1])
      R(g, m + s * half(foot) - 3, foot - 3, 6, 4, '#b5b2aa')
  })

/** A frame in the substation with wires that hang from it */
const gantry = (sn: boolean) =>
  edged(106, 74, (g) => {
    for (const x of [2, 50, 98]) {
      for (let y = 8; y < 72; y += 6) {
        bar(g, x, y, x + 5, y + 6, 0)
        bar(g, x + 5, y, x, y + 6, 0)
      }
      R(g, x, 4, 1, 69, STEEL[2])
      R(g, x + 5, 4, 1, 69, STEEL[0])
      R(g, x - 1, 71, 8, 3, '#b5b2aa')
    }
    for (let x = 2; x < 102; x += 6) bar(g, x, 4, x + 6, 9, 0)
    R(g, 0, 3, 106, 1, sn ? SNOW : STEEL[2])
    R(g, 0, 9, 106, 1, STEEL[0])
    for (const x of [14, 28, 42, 64, 78, 92]) {
      for (let i = 0; i < 8; i += 2) R(g, x - 1.5, 10 + i, 3, 1, GLASS)
      R(g, x - 0.5, 18, 0.5, 30, '#3a3f48')
      // Each wire ends on a switch.
      for (let i = 0; i < 8; i += 2) R(g, x - 1.5, 48 + i, 3, 1, '#a8b0b8')
      R(g, x - 2, 56, 4, 2, STEEL[1])
      R(g, x - 1, 58, 2, 15, STEEL[0])
    }
  })

const transformer = (sn: boolean) =>
  edged(60, 50, (g) => {
    for (const x of [14, 28, 42]) {
      for (let i = 0; i < 14; i += 2)
        R(g, x - 2 + (i % 4 ? 0.5 : 0), 2 + i, i % 4 ? 3 : 4, 2, GLASS)
      R(g, x - 0.5, 0, 1, 2, STEEL[2])
    }
    R(g, 4, 10, 50, 6, '#6f8a78')
    R(g, 4, 10, 50, 1, sn ? SNOW : '#a4bcae')
    R(g, 8, 16, 42, 28, '#7f9a88')
    R(g, 8, 16, 42, 1, sn ? SNOW : '#a4bcae')
    for (const x of [0, 50])
      for (let i = 0; i < 10; i += 2) {
        R(g, x + i, 20, 1.5, 22, '#8fa898')
        R(g, x + i + 1, 20, 0.5, 22, '#57705f')
      }
    R(g, 24, 24, 10, 12, '#e9e4d6')
    // The warning that everybody knows
    for (let y = 0; y < 8; y++) R(g, 29 - y / 2, 26 + y, y + 1, 1, '#f2c21e')
    line(g, 30, 28, 28.5, 31, 0.5, '#2f2a2c')
    line(g, 28.5, 31, 30, 33, 0.5, '#2f2a2c')
    R(g, 4, 44, 52, 5, '#a5a29c')
    R(g, 4, 44, 52, 1, '#c8c5be')
  })

const steel = (
  solid: [number, number],
  reach: [number, number],
  draw: (sn: boolean) => Big,
) => ({
  solid,
  reach,
  draw: (season: string) => draw(season === 'winter'),
})

export const POWER = {
  power_mast: steel([2, 2], [54, 220], mast),
  gantry: steel([6.4, 0.6], [60, 84], gantry),
  transformer: steel([3.6, 2.4], [38, 60], transformer),
}

/** A cable between two points as a line that hangs through in the middle. */
export function cable(
  a: readonly [number, number],
  b: readonly [number, number],
): [number, number][] {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    parts = Math.max(4, Math.ceil(long / 80))
  return Array.from({ length: parts + 1 }, (_, i) => {
    const t = i / parts
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t + long * 0.12 * t * (1 - t),
    ]
  })
}
