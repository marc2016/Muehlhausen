import {
  type Canvas,
  type Ctx,
  line,
  type Look,
  mix,
  mk,
  outline,
  shrunk,
  put,
  R,
} from '../map/art'
import { pose } from '../map/poses'
import type { Side } from '../map/player'

// The craftspeople, their clothes and what they hold.

export type Craft =
  | 'roofer'
  | 'painter'
  | 'electrician'
  | 'plumber'
  | 'gardener'
  | 'sweep'
  | 'joiner'
  | 'picker'
  | 'weeder'

export const LOOKS: Record<Craft, Look> = {
  roofer: {
    skin: '#f2b88c',
    hair: '#4a2c1c',
    hl: '#6e4630',
    shirt: '#f2ead8',
    pants: '#2f2c36',
    shoe: '#241c20',
    hat: '#2f2c36',
    top: 'overall',
    beard: true,
  },
  painter: {
    skin: '#f0b48a',
    hair: '#c8642c',
    hl: '#e88a4a',
    shirt: '#f6f4ee',
    pants: '#e4e2da',
    shoe: '#8a8f98',
    top: 'overall',
    hat: '#f6f4ee',
    headgear: 'cap',
    cut: 'tail',
  },
  electrician: {
    skin: '#8a5a3a',
    hair: '#241a1c',
    hl: '#4a3a3c',
    shirt: '#3f82d0',
    pants: '#2f3f66',
    shoe: '#3a2a20',
    top: 'vest',
    vest: '#ff9a2e',
    hat: '#ffd24a',
    headgear: 'helmet',
    cut: 'bob',
  },
  plumber: {
    skin: '#f2c39c',
    hair: '#8f8a86',
    hl: '#c0bcb6',
    shirt: '#4aa0a8',
    pants: '#2c6a74',
    shoe: '#3a2a20',
    top: 'overall',
    hat: '#4a4f5c',
    headgear: 'beanie',
    moustache: true,
    boots: '#3f6b4b',
  },
  gardener: {
    skin: '#f2b88c',
    hair: '#d9a84a',
    hl: '#f2cc74',
    shirt: '#5f9a4a',
    pants: '#3f6a3a',
    shoe: '#5a3420',
    top: 'overall',
    hat: '#ecc766',
    headgear: 'straw',
    gloves: '#e0a050',
  },
  sweep: {
    skin: '#f0b48a',
    hair: '#3a2a24',
    hl: '#5a4438',
    shirt: '#33313c',
    pants: '#2a2832',
    shoe: '#1f1a20',
    top: 'jacket',
    hat: '#26242c',
    headgear: 'topper',
  },
  joiner: {
    skin: '#f2c39c',
    hair: '#6a3a24',
    hl: '#94583a',
    shirt: '#c8503a',
    pants: '#8a6a48',
    shoe: '#4a2f20',
    top: 'check',
    apron: true,
    cut: 'bun',
  },
  // The city cleaning
  picker: {
    skin: '#f2c39c',
    hair: '#c8642c',
    hl: '#e88a4a',
    shirt: '#e0dc3a',
    pants: '#f07c1c',
    shoe: '#2a2420',
    top: 'overall',
    hat: '#f58220',
    headgear: 'cap',
    cut: 'tail',
    gloves: '#4a4f5c',
  },
  weeder: {
    skin: '#d99a70',
    hair: '#3a2418',
    hl: '#5a3a28',
    shirt: '#f58220',
    pants: '#4a4f5c',
    shoe: '#2a2420',
    top: 'vest',
    vest: '#e0dc3a',
    hat: '#f58220',
    headgear: 'cap',
    beard: true,
    gloves: '#e0a050',
  },
}

/** What they say at the door. */
export const WORDS: Record<Craft, string[]> = {
  roofer: ['Moin! Ich geh ma eben aufs Dach.', 'Da fehlen Ziegel, sehnse?'],
  painter: ['So, welche Farbe solls sein?', 'Nich anlehnen, is gleich frisch!'],
  electrician: ['Hier flackert et, ne?', 'Strom is gleich wieder da!'],
  plumber: ['Ach du je, allet nass!', 'Dat hamwa gleich!'],
  gardener: ['Tach! Wird Zeit fürn Garten.', 'Dat wächst ja wie verrückt!'],
  sweep: ['Glück ins Haus! Der Schornsteinfeger!', 'Ich komm zum Kehren!'],
  joiner: ['Klopf klopf, der Tischler!', 'Dat Brett muss neu, ne?'],
  picker: [
    'Moin! Hier muss ma einer aufräumen.',
    'Wer schmeißt denn sowat wech?',
  ],
  weeder: ['Tach! Dat Zeuch wächst überall.', 'So, dat kommt jetz wech!'],
}

/** What somebody has in hand. */
export type Tool =
  | 'box'
  | 'hammer'
  | 'roller'
  | 'screwdriver'
  | 'wrench'
  | 'shears'
  | 'mower'
  | 'rake'
  | 'brush'
  | 'saw'
  | 'tongs'
  | 'hoe'

const WOOD = '#8a5230',
  LIGHT = '#c98f58',
  STEEL = '#c3c9d2',
  GREY = '#8a92a0',
  INK = '#3b3f52',
  RED = '#d9483a',
  YELLOW = '#ffd24a'

/** Room beside and above a figure for what it holds, in units. */
const ASIDE = 18
const OVER = 14
/** The mower reaches below the feet. */
const UNDER = 3

/** A tool box; its lower middle is at the place. */
export function toolbox(g: Ctx, x: number, y: number, c = RED) {
  R(g, x - 6, y - 6, 12, 6, c)
  R(g, x - 6, y - 6, 12, 1, mix(c, '#ffffff', 0.4))
  R(g, x - 6, y - 4, 12, 0.5, INK)
  R(g, x - 1, y - 4.5, 2, 1.5, YELLOW)
  R(g, x - 3, y - 9, 6, 1, INK)
  R(g, x - 3, y - 9, 1, 3, INK)
  R(g, x + 2, y - 9, 1, 3, INK)
}

type Grip = (
  g: Ctx,
  arm: (x: number, y: number) => void,
  /** The other half of a stroke. */
  down: boolean,
  colour: string,
) => void

/**
 * Tools in the hand of somebody who looks to the right. The feet are at (0, 0);
 * `arm` draws an arm to where the hand is.
 */
const GRIPS: Record<Tool, Grip> = {
  box(g, arm) {
    toolbox(g, 9, -3)
    arm(7, -12)
  },
  hammer(g, arm, down) {
    const y = down ? -10 : -17
    line(g, 9, y + 3, down ? 15 : 12, y - 5, 1.5, LIGHT)
    line(g, down ? 13 : 9, y - 7, down ? 18 : 15, y - 4, 2.5, GREY)
    arm(7, y + 1)
  },
  roller(g, arm, down, colour) {
    const y = down ? -22 : -27
    line(g, 9, -12, 9, y + 2, 1, LIGHT)
    R(g, 5, y - 3, 9, 4, colour)
    R(g, 5, y - 3, 9, 1, mix(colour, '#ffffff', 0.5))
    arm(7, -15)
  },
  screwdriver(g, arm, down) {
    const x = down ? 9 : 8
    R(g, x + 1, -22, 2.5, 3.5, RED)
    R(g, x + 3.5, -21, 3, 1, STEEL)
    arm(x - 1, -20)
  },
  wrench(g, arm, down) {
    const y = down ? -6 : -11
    line(g, 9, y + 3, down ? 14 : 11, y - 6, 1.5, RED)
    R(g, down ? 12 : 9, y - 9, 5, 2, GREY)
    R(g, down ? 12 : 9, y - 9, 1.5, 4, STEEL)
    arm(7, y)
  },
  shears(g, arm, down) {
    const y = down ? -12 : -17
    R(g, 7, y - 2, 6, 4, '#f07a24')
    R(g, 7, y - 2, 6, 1, '#ffb066')
    for (let i = 0; i < 11; i++)
      R(g, 13 + i, y - 1, 1, 2, i % 2 === +down ? STEEL : GREY)
    arm(6, y)
  },
  mower(g, arm) {
    line(g, 7, -12, 14, -4, 1, INK)
    R(g, 12, -5, 11, 4, RED)
    R(g, 12, -5, 11, 1, '#ef7a62')
    R(g, 15, -8, 5, 3, INK)
    for (const x of [13, 20]) {
      R(g, x, -2, 3, 3, INK)
      R(g, x + 1, -1, 1, 1, STEEL)
    }
    arm(5, -13)
  },
  rake(g, arm, down) {
    const x = down ? 11 : 17
    line(g, 5, -18, x, 0, 1, LIGHT)
    for (let i = -3; i <= 3; i += 1.5) R(g, x + i, -1, 0.5, 2.5, '#4f8f3e')
    R(g, x - 3.5, -1.5, 7.5, 1, '#4f8f3e')
    arm(6, -13)
  },
  brush(g, arm, down) {
    const y = down ? -21 : -26
    line(g, 9, -8, 9, y, 1, INK)
    for (let i = 0; i < 24; i++) {
      const a = (i / 12) * Math.PI
      line(
        g,
        9,
        y,
        9 + Math.cos(a) * 5,
        y + Math.sin(a) * 4,
        0.5,
        i % 2 ? '#4a4450' : '#2b2730',
      )
    }
    R(g, 8, y - 1, 2.5, 2.5, STEEL)
    arm(7, -14)
  },
  saw(g, arm, down) {
    const x = down ? 11 : 7
    for (let i = 0; i < 11; i += 0.5)
      R(g, x + 3 + i, -12 + i * 0.15, 0.5, 4.5 - i * 0.28, i % 1 ? STEEL : GREY)
    R(g, x - 1, -13, 4, 5, WOOD)
    arm(x - 2, -12)
  },
  tongs(g, arm, down) {
    const x = down ? 15 : 13,
      y = down ? -1 : -6
    line(g, 8, -14, x, y - 2, 1, GREY)
    R(g, x - 1, y - 2, 1, 2.5, RED)
    R(g, x + 1, y - 2, 1, 2.5, RED)
    // A piece of paper in it
    if (!down) R(g, x - 0.5, y, 2, 2, '#f6f4ee')
    arm(6, -14)
  },
  hoe(g, arm, down) {
    const x = down ? 11 : 15
    line(g, 5, -18, x, -1, 1, LIGHT)
    R(g, x - 1, -1.5, 4, 1.5, GREY)
    arm(6, -13)
  },
}

/** Somebody at work. `colour` is that of the paint. */
export function withTool(
  craft: Craft,
  side: Side,
  step: number,
  tool: Tool,
  down: boolean,
  colour: string,
): Canvas {
  const look = LOOKS[craft],
    body = pose(look, side, step),
    wide = body.w + ASIDE * 2,
    high = body.h + OVER + UNDER,
    [held, h] = mk(wide - 2, high - 2)
  h.translate(wide / 2 - 1, OVER + body.h - 2)
  GRIPS[tool](
    h,
    (x, y) => {
      line(h, side === 3 ? 5 : 0, -15, x, y, 2.5, look.shirt)
      R(h, x, y - 0.5, 3, 3, look.gloves ?? look.skin)
    },
    down,
    colour,
  )
  const [c, g] = mk(wide, high),
    // The figure is drawn smaller than its parts, and so is what it holds.
    things = outline(shrunk(held, wide / 2 - 1, OVER + body.h - 2))
  // Whoever turns the back holds it in front of them, where one sees only the top.
  if (side !== 3) put(g, body, ASIDE, OVER)
  if (side === 1) {
    g.save()
    g.scale(-1, 1)
    put(g, things, -c.w, 0)
    g.restore()
  } else put(g, things, 0, 0)
  if (side === 3) put(g, body, ASIDE, OVER)
  return c
}
/** So far the picture of somebody with a tool goes below their feet. */
export const BELOW_FEET = UNDER
