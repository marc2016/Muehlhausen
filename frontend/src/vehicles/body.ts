import type { Model } from './model'
import { model } from './parts'
const { abs, hypot, max } = Math

/** What makes one model of car different from another, in units. */
export interface Shape {
  half: number
  wide: number
  belt: number
  roof: number
  /** Wheels: front and rear axle and radius. */
  axles: [number, number]
  r: number
  /** Ground clearance and how far the bonnet falls to the front. */
  clear: number
  fall: number
  /** Cabin: feet of windscreen and rear window, how far each leans in, and the sides. */
  front: number
  back: number
  lean: [number, number, number]
  /** Posts between the side windows, doors and handles. */
  posts: number[]
  doors: number[]
  /** Side windows end here; behind is sheet metal. */
  blind?: number
  /** The radius of its corners, the form of its lamps and the material of its roof. */
  round?: number
  lamps?: 'round' | 'slim'
  roofed?: string
  /** What only this model has; null leaves a gap. */
  extra?: (x: number, y: number, z: number) => string | undefined | null
}

/** A car of this shape; `driven` shows who drives behind the glass. */
export const build = (s: Shape, driven: boolean): Model =>
  model(
    Math.ceil(s.half * 2) + 6,
    Math.ceil(s.wide * 2) + 4,
    Math.ceil(s.roof + 6),
    (x, y, z) => {
      const a = abs(x),
        b = abs(y),
        { half, wide, belt, roof, r } = s
      const more = s.extra?.(x, y, z)
      if (more !== undefined) return more ?? undefined
      for (const at of s.axles) {
        const d = hypot(x - at, z - r)
        if (d < r && b > wide - 4 && b < wide + 0.4)
          return b > wide - 0.2 && d < r * 0.52 ? 'chrome' : 'tyre'
        if (d < r + 0.8 && b > wide - 4) return undefined
      }
      const top = x > s.front - 1 ? belt - (x - s.front + 1) * s.fall : belt
      const round = s.round ?? 3
      if (z > s.clear && z < top && a < half && b < wide) {
        if (hypot(max(0, a - half + round), max(0, b - wide + round)) > round)
          return undefined
        const end = a > half - 1,
          low = z < s.clear + 1.4
        const L = top - 4.6,
          H = top - 1.8
        if (
          a > half - 2.4 &&
          b > wide - (s.lamps === 'slim' ? 6 : 4.4) &&
          z > (s.lamps === 'slim' ? H - 1.4 : L) &&
          z < H
        )
          return x > 0 ? 'lamp' : 'rear'
        if (end) {
          if (b < 3 && z > s.clear + 1.8 && z < s.clear + 4.2) return 'plate'
          if (x > 0 && b < wide - 5 && z > L + 0.8 && z < H) return 'black'
        }
        if (low) return 'black'
        if (b > wide - 0.6) {
          if (s.doors.some((d) => abs(x - d) < 0.4)) return 'seam'
          if (
            z > belt - 2.8 &&
            z < belt - 2 &&
            s.doors.slice(1).some((d) => x > d + 1 && x < d + 3)
          )
            return 'chrome'
        }
        if (z > top - 0.6 && x > s.front && abs(b - wide * 0.6) < 0.3)
          return 'seam'
        if (
          z > top - 0.6 &&
          x < s.back - 0.5 &&
          x > s.back - 1.2 &&
          b < wide - 2
        )
          return 'seam'
        return 'paint'
      }
      if (
        x > s.front - 4 &&
        x < s.front - 2 &&
        b > wide - 1.5 &&
        b < wide + 1 &&
        z > belt &&
        z < belt + 2
      )
        return 'paint'
      const t = (z - belt) / (roof - belt)
      if (t < 0 || t > 1) return undefined
      const front = s.front - t * s.lean[0],
        back = s.back + t * s.lean[1],
        side = wide - 1 - t * s.lean[2]
      if (x > front || x < back || b > side) return undefined
      const metal = z > roof - 1
      if (metal) return s.roofed ?? 'paint'
      const ahead = x > front - 1.2,
        behind = x < back + 1.2
      if ((ahead || behind) && b > side - 1.1) return 'paint'
      if (
        !ahead &&
        !behind &&
        (x > front - 1.8 ||
          s.posts.some((p) => abs(x - p) < 0.7) ||
          x < (s.blind ?? back + 2.2))
      )
        return 'paint'
      if (behind && s.blind !== undefined && s.blind > back + 6 && z < belt + 2)
        return 'paint'
      if (driven && y < 0 && z < roof - 1.6) {
        const high = z > roof - 4
        if (ahead && y < -1.5 && y > -6.5 && z > belt + 0.6)
          return high ? 'hair' : 'skin'
        const seat = s.front - s.lean[0] - 4
        if (
          !ahead &&
          y < 1 - side &&
          x > seat - 2.5 &&
          x < seat + 2.5 &&
          z > belt + 0.6
        )
          return high || x < seat - 0.5 ? 'hair' : 'skin'
      }
      return t > 0.6 ? 'glint' : 'glass'
    },
  )
