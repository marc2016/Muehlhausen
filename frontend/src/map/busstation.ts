import { type Ctx, hash, mk, R, type SeasonName } from './art'
import type { Big } from './works'

// The long roof over the platform of the bus station in Unna. It lies aslant on the map, so
// it is put up in slices next to each other, each at its own depth; people on the platform
// stand in front of it or behind its posts.

/** How wide a slice is, and how much lower its right end lies, in units. */
const WIDE = 64
const FALL = 16
/** How deep the roof is, and how high it hangs. */
const DEEP = 46
const HIGH = 34
/** How high the picture is; its lower edge is the foot of the post. */
const TALL = DEEP / 2 + FALL / 2 + HIGH + 3

const INK = '#2f2a2c',
  ROOF = ['#b9bab3', '#a9aaa4', '#cfd0ca', '#8b8d88'],
  SNOW = ['#f4f8fc', '#dbe6f2', '#ffffff', '#cfdcea'],
  POST = ['#dfe3e6', '#8f979f']

type End = 'west' | 'east' | undefined

const slice =
  (dome: boolean, end?: End) =>
  (season: SeasonName): Big => {
    const [c, g] = mk(WIDE, TALL),
      tones = season === 'winter' ? SNOW : ROOF,
      /** Where the middle of the roof is at this column. */
      middle = (x: number) => DEEP / 2 + 1 + (x / WIDE) * FALL,
      /** The ends are round. */
      half = (x: number) => {
        const from = end === 'west' ? x : end === 'east' ? WIDE - x : WIDE,
          round = DEEP / 2
        return from >= round
          ? round
          : Math.sqrt(Math.max(0, round ** 2 - (round - from) ** 2))
      }
    post(g)
    for (let x = 0; x < WIDE; x += 0.5) {
      const m = Math.round(middle(x) * 2) / 2,
        h = Math.round(half(x) * 2) / 2
      if (h < 1) continue
      for (let y = -h; y < h; y += 0.5) {
        const seam = x % 4 < 0.5,
          ridge = Math.abs(y) < 1
        R(
          g,
          x,
          m + y,
          0.5,
          0.5,
          ridge
            ? tones[3]
            : seam || hash(x * 2, y * 2, 7) < 0.05
              ? tones[1]
              : y < -h + 2
                ? tones[2]
                : tones[0],
        )
      }
      // The edge towards the street
      R(g, x, m + h, 0.5, 2.5, POST[1])
      R(g, x, m + h, 0.5, 0.5, POST[0])
      R(g, x, m + h + 2.5, 0.5, 0.5, INK)
      R(g, x, m - h - 0.5, 0.5, 0.5, INK)
    }
    if (dome) skylight(g, WIDE / 2, middle(WIDE / 2), season === 'winter')
    return { c, dx: WIDE / 2 }
  }

/** A slender post in the middle of the platform. */
function post(g: Ctx) {
  const foot = TALL,
    x = WIDE / 2 - 1.5
  R(g, x - 0.5, foot - HIGH - 4, 4, HIGH + 4, INK)
  R(g, x, foot - HIGH - 4, 3, HIGH + 4, POST[1])
  R(g, x, foot - HIGH - 4, 1, HIGH + 4, POST[0])
  R(g, x - 2, foot - 2, 7, 2, '#6c727d')
}

function skylight(g: Ctx, cx: number, cy: number, snow: boolean) {
  for (let y = -5; y <= 5; y += 0.5)
    for (let x = -6; x <= 6; x += 0.5) {
      const r = Math.hypot(x / 6, y / 5)
      if (r > 1) continue
      R(
        g,
        cx + x,
        cy + y,
        0.5,
        0.5,
        r > 0.85
          ? '#6c727d'
          : x + y < -3
            ? '#eef8fb'
            : snow && y > 1
              ? '#dbe6f2'
              : '#9fc4d0',
      )
    }
}

const roof = (dome: boolean, end?: End) => ({
  // Only the post stands in the way.
  solid: [0.3, 0.4] as [number, number],
  reach: [WIDE / 2 + 2, TALL + 4] as [number, number],
  draw: slice(dome, end),
})

export const BUS_STATION = {
  bus_roof: roof(false),
  bus_roof_dome: roof(true),
  bus_roof_west: roof(false, 'west'),
  bus_roof_east: roof(true, 'east'),
}
