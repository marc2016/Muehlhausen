import { type Canvas, type Ctx, hash, mix, mk, R } from '../map/art'
import { layersOf } from './art'
import type { FeastName } from './feasts'
import type { PieceKind } from './sites'

// The pictures on the posters of the feasts, seen from close by.

const W = 72,
  H = 60
/** The colours above and of the ground, and what stands there: how large and where. */
interface Sight {
  sky: readonly [string, string]
  ground: string
  things: readonly (readonly [PieceKind, number, number, number, number?])[]
}
const NIGHT = ['#131a3c', '#3a3a6a'] as const,
  DAY = ['#5fb0e4', '#dff2f4'] as const
const SIGHTS: Record<FeastName, Sight> = {
  knut: {
    sky: NIGHT,
    ground: '#dfe9f4',
    things: [
      ['lights', 36, 42, 0.6, 104],
      ['grill', 55, 45, 0.5],
      ['fire', 24, 56, 0.75],
    ],
  },
  easterFire: {
    sky: ['#2a1c44', '#c8604a'],
    ground: '#3f6a3c',
    things: [
      ['drinks', 14, 44, 0.45],
      ['grill', 58, 44, 0.45],
      ['fire', 36, 57, 0.8],
    ],
  },
  may: {
    sky: DAY,
    ground: '#7cb85a',
    things: [
      ['maypole', 18, 57, 0.52],
      ['band', 49, 50, 0.6],
    ],
  },
  barbecue: {
    sky: DAY,
    ground: '#7cb85a',
    things: [
      ['castle', 54, 47, 0.5],
      ['grill', 22, 50, 0.65],
      ['table', 52, 57, 0.5],
    ],
  },
  summer: {
    sky: DAY,
    ground: '#8ac05a',
    things: [
      ['castle', 15, 46, 0.42],
      ['sweets', 55, 46, 0.5],
      ['band', 36, 56, 0.6],
    ],
  },
  christmas: {
    sky: NIGHT,
    ground: '#e6eef8',
    things: [
      ['lights', 36, 40, 0.6, 104],
      ['fir', 36, 46, 0.8],
      ['drinks', 17, 52, 0.55],
      ['sweets', 55, 52, 0.55],
    ],
  },
}

function draw(name: FeastName, g: Ctx) {
  const { sky, ground, things } = SIGHTS[name],
    night = sky !== DAY
  for (let i = 0; i < 7; i++) R(g, 0, i * 6, W, 6, mix(...sky, i / 6))
  if (night)
    for (let i = 0; i < 30; i++)
      R(g, hash(i, 1, 520) * W, hash(i, 2, 520) * 26, 0.5, 0.5, '#fff6dc')
  R(g, 0, 40, W, H - 40, ground)
  for (let i = 0; i < 50; i++)
    R(
      g,
      hash(i, 3, 520) * W,
      41 + hash(i, 4, 520) * (H - 42),
      1,
      0.5,
      mix(ground, '#2a4a5a', 0.25),
    )
  for (const [kind, x, y, size, wide] of things)
    for (const { c, dx, dy } of layersOf({ kind, x, y, wide }, name, '', {
      snow: name === 'knut' || name === 'christmas',
      open: true,
      time: 0,
    }))
      g.drawImage(c, x - dx * size, y - dy * size, c.w * size, c.h * size)
}

const drawn = new Map<FeastName, Canvas>()
/** The picture on the large poster. */
export function sight(name: FeastName): Canvas {
  let c = drawn.get(name)
  if (!c) {
    const [d, g] = mk(W, H)
    ;(g as CanvasRenderingContext2D).imageSmoothingEnabled = false
    draw(name, g)
    drawn.set(name, (c = d))
  }
  return c
}
