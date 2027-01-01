import {
  type Canvas,
  type Look,
  mk,
  outline,
  person,
  put,
  R,
  shorter,
  TALL,
} from './art'
import type { GameMap } from './map'

/** Swimming is so much slower than walking. */
export const SLOW = 0.55

/** 0 on land, 1 and 2 where one still wades, 3 where one swims. */
export type Depth = 0 | 1 | 2 | 3

/** How much of a figure is below the water, in units, for each depth. */
const SUNK = [0, 6, 9, 12] as const

/** The same for this figure: where grown-ups still wade, children are in deeper. */
export const sunkOf = (look: Look, deep: Depth) =>
  look.child ? Math.round(SUNK[deep] * 0.6) : SUNK[deep]

/** How far from the shore each depth begins, in units. */
const WADE = 8
const SWIM = 16

/** How deep somebody stands in the lake; the same for all who see them. */
export function depthAt(map: GameMap, x: number, y: number): Depth {
  if (!map.swimmable(x, y)) return 0
  const far = -map.edge(0, x, y)
  return far > SWIM ? 3 : far > WADE ? 2 : 1
}

const FOAM = '#eefaff',
  LIGHT = '#a9dcec',
  SHADE = 'rgba(24,62,84,.35)'

/** Nobody swims in a coat, a scarf or a hat. */
const bathing = (look: Look): Look => ({
  ...look,
  top: 'tshirt',
  bottom: 'shorts',
  hat: undefined,
  headgear: undefined,
  scarf: undefined,
  gloves: undefined,
  apron: undefined,
  boots: undefined,
  raised: undefined,
})

/** The water around a body, `w` units wide with its middle at (x, y). */
function ring(g: Parameters<typeof R>[0], x: number, y: number, w: number) {
  R(g, x - w / 2 + 1, y, w - 2, 2, SHADE)
  R(g, x - w / 2, y + 0.5, 3, 1, FOAM)
  R(g, x + w / 2 - 3, y + 0.5, 3, 1, FOAM)
  R(g, x - w / 2 + 2, y + 1.5, w - 4, 1, LIGHT)
  R(g, x - 2, y + 2, 5, 0.5, FOAM)
}

/** The upper part of a figure that stands in the water. */
function upright(look: Look, side: number, frame: number, sunk: number) {
  const body = person(look, side, frame),
    seen = body.h - sunk,
    [c, g] = mk(26, seen + 2)
  put(g, body, (26 - body.w) / 2, 0)
  // Below the surface nothing is to be seen.
  g.clearRect(0, seen - 0.5, 26, 4)
  ring(g, 13, seen - 1, 17)
  return c
}

/** Towards the viewer or away: one arm after the other comes over the water. */
function crawling(look: Look, side: number, frame: number) {
  const c = upright(look, side, 0, sunkOf(look, 3)),
    [arm, a] = mk(3, 7),
    g = c.getContext('2d')!,
    left = frame < 2,
    high = frame % 2 === 0
  R(a, 0, 0, 2.5, 6, look.skin)
  R(a, 0, 4, 2.5, 2.5, look.shirt)
  put(g, outline(arm), left ? 3 : 18, c.h - (high ? 11 : 7))
  R(g, left ? 2 : 18, c.h - 2, 6, 1, FOAM)
  return c
}

/** To the right: the body lies in the water behind the head, and the feet kick. */
function across(look: Look, frame: number) {
  const [c, g] = mk(34, 17),
    [flat, f] = mk(32, 15),
    head = person(look, 2, 0),
    kick = frame % 2
  // The back, and the arm that reaches forwards or comes over the water.
  R(f, 6, 11, 11, 3, look.shirt)
  R(f, 3, 11.5, 4, 2.5, look.pants)
  if (frame === 0) R(f, 24, 11.5, 6, 2, look.skin)
  if (frame === 1) R(f, 13, 11.5, 2.5, 2, look.skin)
  if (frame === 2) {
    R(f, 10, 7.5, 2.5, 4, look.skin)
    R(f, 8, 6.5, 3, 2, look.skin)
  }
  if (frame === 3) {
    R(f, 23, 7.5, 2.5, 3, look.skin)
    R(f, 24.5, 6.5, 4, 2, look.skin)
  }
  put(g, outline(flat), 0, 0)
  // Only the head of the figure, down to the chin.
  const chin = head.h - TALL + shorter(look) + 10
  g.drawImage(head, 0, 0, head.width, chin * 2, 13, 15 - chin, head.w, chin)
  g.clearRect(0, 14.5, 34, 3)
  R(g, 4, 13.5, 25, 1.5, SHADE)
  R(g, 7, 14.5, 22, 1, LIGHT)
  R(g, 14, 14, 4, 1, FOAM)
  R(g, 26, 14, 4, 1, FOAM)
  R(g, 0, 13 - kick * 2, 3, 2, FOAM)
  R(g, 3, 11 + kick * 2, 2, 2, FOAM)
  R(g, 1, 15, 6, 1, FOAM)
  return c
}

function mirrored(c: Canvas) {
  const [m, g] = mk(c.w, c.h)
  g.scale(-1, 1)
  put(g, c, -c.w, 0)
  return m
}

const drawn = new WeakMap<Look, Map<string, Canvas>>()

/**
 * Somebody in the water, whose lower edge is the surface. `step` counts the
 * strokes as it counts steps on land; at 0 they tread water.
 */
export function swimmer(look: Look, side: number, step: number, deep: Depth) {
  let all = drawn.get(look)
  if (!all) drawn.set(look, (all = new Map()))
  const frame = Math.floor(step) % 4,
    moves = step > 0,
    key = `${deep}${side}${frame}${moves}`
  let c = all.get(key)
  if (!c) {
    const bather = bathing(look)
    if (deep < 3 || !moves) c = upright(bather, side, frame, sunkOf(look, deep))
    else if (side === 0 || side === 3) c = crawling(bather, side, frame)
    else {
      c = across(bather, frame)
      if (side === 1) c = mirrored(c)
    }
    all.set(key, c)
  }
  return c
}
