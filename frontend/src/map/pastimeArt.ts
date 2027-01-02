import { sleepPart } from '../camp/art'
import { POSES } from '../camp/camp'
import {
  type Canvas,
  type Ctx,
  line,
  mirrored,
  type Look,
  mk,
  outline,
  person,
  put,
  R,
} from './art'
import type { Seat } from './bench'
import type { Item } from './map'
import { SIDES } from './poses'

// How those look who read or nod off on a bench.

const PAPER = '#fff6e0',
  PRINT = '#b9a88c'
/** The covers of the books, each with its darker spine. */
const COVERS = [
  ['#4a7fc4', '#2f5690'],
  ['#c8503c', '#8e3226'],
  ['#4f9a54', '#2f6a38'],
] as const

/** Above the heads of everybody else. */
const ABOVE = 1.5e6
/** Where the head ends in the picture of somebody who sits, in units. */
const NECK = 15
/** So much wider is the picture on both sides, for the open book. */
const ASIDE = 3

type Frame =
  'out' | 'lift' | 'read' | 'blink' | 'turn' | 'over' | 'tired' | 'low' | 'deep'

/** What is seen `t` seconds after it began. */
function frameOf(pose: number, t: number): Frame {
  if (pose !== POSES.read)
    return t < 1 ? 'tired' : Math.floor(t / 1.4) % 2 ? 'low' : 'deep'
  if (t < 0.3) return 'out'
  if (t < 0.6) return 'lift'
  const part = t % 5.4
  if (part > 5.2) return 'over'
  if (part > 5) return 'turn'
  return part > 2.4 && part < 2.55 ? 'blink' : 'read'
}

/** The book and what holds it; (x, y) is the middle of its upper edge. */
function book(
  g: Ctx,
  p: Look,
  frame: Frame,
  asleep: boolean,
  x: number,
  y: number,
  [cover, spine]: (typeof COVERS)[number],
) {
  const hand = p.gloves ?? p.skin,
    hands = (aside: number, low: number) => {
      for (const u of [x - aside - 1, x + aside - 1]) R(g, u, low, 2, 2, hand)
    },
    edged = (draw: (h: Ctx) => void) => {
      const [c, h] = mk(21, 12)
      h.translate(x - 1, 3)
      draw(h)
      put(g, outline(c), 0, y - 4)
    }
  if (asleep) {
    // It has sunk onto the lap, open.
    edged((h) => {
      R(h, -6, 3, 12, 4, cover)
      R(h, -5.5, 2.5, 11, 4, PAPER)
      R(h, -0.5, 2.5, 1, 4, PRINT)
      for (const v of [3.5, 4.5, 5.5])
        for (const u of [-4.5, 1.5]) R(h, u, v, 3, 0.5, PRINT)
    })
    return hands(5.5, y + 5)
  }
  if (frame === 'out' || frame === 'lift') {
    const [u, v] = frame === 'out' ? [2, 2] : [-3, 1]
    edged((h) => {
      R(h, u, v, 6, 6, cover)
      R(h, u, v, 1, 6, spine)
      R(h, u + 2, v + 1.5, 3, 1, PAPER)
    })
    R(g, x + u - 1, y + v + 3, 2, 2, hand)
    if (frame === 'lift') R(g, x + u + 5, y + v + 3, 2, 2, hand)
    return
  }
  edged((h) => {
    R(h, -6, 0.5, 12, 6, cover)
    R(h, -6, 6, 12, 0.5, spine)
    R(h, -5.5, 0, 11, 0.5, PAPER)
    R(h, -0.5, 0.5, 1, 6, spine)
    R(h, 1.5, 2, 3, 1, PAPER)
    // A page on its way from one side to the other.
    if (frame === 'turn') line(h, 0, 0, 3, -2, 0.5, PAPER)
    if (frame === 'over') line(h, 0, 0, -3, -2, 0.5, PAPER)
  })
  hands(6, y + 4)
}

/** The book seen from the side, before the chest or on the lap of somebody who looks to a side. */
function bookAside(
  g: Ctx,
  p: Look,
  asleep: boolean,
  [cover]: (typeof COVERS)[number],
  looks: 'left' | 'right',
) {
  const [c, h] = mk(6, 7)
  if (asleep) {
    R(h, 0, 4, 6, 2, cover)
    R(h, 0.5, 3.5, 5, 1, PAPER)
  } else {
    R(h, 1, 0, 1.5, 6, cover)
    R(h, 2.5, 0.5, 1, 5, PAPER)
    R(h, 2.5, 4, 3, 2, p.gloves ?? p.skin)
  }
  const book = outline(c),
    y = NECK + (asleep ? 0 : -1)
  if (looks === 'left') put(g, book, ASIDE - 1, y)
  // A figure is 18 units wide.
  else put(g, mirrored(book), ASIDE + 19 - book.w, y)
}

/** Lets the head sink by `low` units. */
function bowed(c: Canvas, low: number): Canvas {
  const [d, g] = mk(c.w, c.h),
    rows = (from: number, to: number, y: number) =>
      g.drawImage(
        c,
        0,
        from * 2,
        c.width,
        (to - from) * 2,
        0,
        y,
        c.w,
        to - from,
      )
  rows(NECK, c.h, NECK)
  rows(0, NECK, low)
  return d
}

const drawn = new WeakMap<Look, Map<string, Canvas>>()

/**
 * Somebody on a bench `t` seconds after they began to read or to sleep, or nothing if
 * they do something else. `which` book it is depends on the seat.
 */
export function resting(
  look: Look,
  pose: number | undefined,
  t: number,
  which: number,
  /** To which side they look; without it, towards the viewer. */
  looks?: 'left' | 'right',
): Canvas | undefined {
  if (pose !== POSES.read && pose !== POSES.doze && pose !== POSES.nod) return
  let pictures = drawn.get(look)
  if (!pictures) drawn.set(look, (pictures = new Map()))
  const frame = frameOf(pose, t),
    cover = which % COVERS.length,
    key = `${pose}${frame}${cover}${looks}`,
    known = pictures.get(key)
  if (known) return known
  const asleep = pose !== POSES.read,
    holds = pose !== POSES.doze,
    sunk = { tired: 0, low: 1, deep: 1.5 }[frame as string] ?? 0.5,
    body = bowed(
      person(look, SIDES[looks!] ?? 0, 0, true, false, {
        shut: asleep || frame === 'blink',
        bent: holds,
      }),
      sunk,
    ),
    [c, g] = mk(body.w + ASIDE * 2, body.h)
  put(g, body, ASIDE, 0)
  if (holds && looks) bookAside(g, look, asleep, COVERS[cover], looks)
  else if (holds) book(g, look, frame, asleep, c.w / 2, NECK + 1, COVERS[cover])
  pictures.set(key, c)
  return c
}

/** Which book is read on a seat: neighbours have different ones. */
export const bookAt = ({ x }: Seat) => Math.floor(x / 14)

const letters = new WeakMap<Seat, object[]>()

/** The letters that rise from a sleeper whose head is `tall` units above the feet. */
export function snoring(seat: Seat, tall: number, t: number): Item[] {
  if (t < 1) return []
  let ids = letters.get(seat)
  if (!ids) letters.set(seat, (ids = [{}, {}]))
  return ids.map((id, n) => {
    const part = (t / 3 + n / 2) % 1,
      { c, x, y } = sleepPart(Math.floor(part * 3))
    return {
      id,
      c,
      x: seat.x + 9 + part * 9 + Math.sin(part * 9) * 1.5 - x,
      y: seat.y - tall + 4 - part * 14 - y,
      base: ABOVE,
    }
  })
}
