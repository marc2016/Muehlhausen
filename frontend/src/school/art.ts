import {
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  type Look,
  mix,
  mk,
  outline,
  pixels,
  R,
  win,
} from '../map/art'
import { EDGE } from '../map/furniture'
import { label } from '../map/houses'
import { DOOR, PARTITION, WALL } from '../map/interior'
import { box as chest, doors, WHITE, WOOD } from '../map/joinery'
import {
  BACK,
  CUT,
  GAP,
  type Room,
  type School,
  type Setting,
} from './building'
import { LESSONS } from './times'

/** Draws the rooms of the Osterfeldschule and what stands in them. */

const LINE = '#2f2220',
  BEECH = ['#b08a5c', '#d8b482', '#eacb9c'],
  STEEL = ['#6a727c', '#a2aab4', '#dfe5ea'],
  SHADOW = 'rgba(30,18,30,.2)',
  TOP = '#4b3a3c',
  TOP_LIGHT = '#6a5454',
  RAINBOW = ['#d9483a', '#e8872e', '#ffd24a', '#4a9a62', '#3a7ad8', '#8a5bb0']
/** Each class has a colour of its own, on its sign and its door. */
const TINTS = [
  '#d9483a',
  '#e8872e',
  '#d8a820',
  '#4a9a62',
  '#3a9aa6',
  '#3a7ad8',
  '#8a5bb0',
]

const picture = (w: number, h: number, draw: (g: Ctx) => void): Canvas => {
  const [c, g] = mk(w, h)
  draw(g)
  return outline(c, LINE)
}

/** What lies at one place of a table. */
function setting(g: Ctx, x: number, y: number, what: Setting, seed: number) {
  const tint = RAINBOW[Math.floor(hash(seed, 1, 951) * 6)]
  if (what === 'work') {
    R(g, x, y, 9, 6, '#fdfcf6')
    R(g, x + 4.5, y, 0.5, 6, '#b9c4cf')
    for (let i = 1; i < 5; i++) R(g, x + 1, y + i, 3, 0.5, '#7f93ad')
    R(g, x + 6, y + 2, 2, 0.5, '#7f93ad')
    line(g, x + 9.5, y + 1, x + 11.5, y + 4.5, 0.5, tint)
  } else if (what === 'food') {
    R(g, x, y, 8, 5, tint)
    R(g, x + 1, y + 1, 6, 3, '#f0d8a8')
    R(g, x + 1, y + 2, 3, 1.5, '#a87442')
    disc(g, x + 10.5, y + 2, 1, 1, '#d9483a')
  } else if (what === 'art') {
    R(g, x, y, 10, 7, '#ffffff')
    R(g, x + 1, y + 4, 8, 2, '#7cc64c')
    R(g, x + 3, y + 2, 3, 3, tint)
    disc(g, x + 7.5, y + 1.5, 1, 1, '#ffd24a')
    for (let i = 0; i < 3; i++)
      R(g, x + 11 + i, y + 2 + (i % 2), 0.5, 3, RAINBOW[(seed + i * 2) % 6])
  }
}

/** A double desk, seen from behind those who sit at it. */
export const desk = (what: Setting): Canvas =>
  picture(30, 20, (g) => {
    R(g, 0, 0, 30, 9, BEECH[1])
    R(g, 0, 0, 30, 0.5, BEECH[2])
    for (let i = 0; i < 5; i++)
      R(g, 2 + i * 6, 2 + (i % 3) * 2, 4, 0.5, BEECH[2])
    R(g, 0, 9, 30, 2, BEECH[0])
    R(g, 2, 11, 26, 2, STEEL[0])
    for (const x of [1, 27]) R(g, x, 11, 2, 9, STEEL[1])
    setting(g, 3, 2, what, 3)
    setting(g, 17, 1.5, what, 8)
    if (what !== 'empty') return
    // After school the chairs are on the desks, so that the floor can be swept.
    for (const x of [5, 19]) {
      R(g, x, 2, 7, 4, '#3a7ad8')
      R(g, x, 2, 7, 1, '#7fb0f0')
      for (const u of [0, 6]) R(g, x + u, 0, 1, 3, STEEL[1])
    }
  })

/** A chair from behind. */
export const chair = (): Canvas =>
  picture(10, 15, (g) => {
    R(g, 0, 0, 10, 6, '#3a7ad8')
    R(g, 0, 0, 10, 1, '#7fb0f0')
    R(g, 3, 2, 4, 1.5, '#2a5aa8')
    R(g, 1, 6, 1, 8, STEEL[1])
    R(g, 8, 6, 1, 8, STEEL[1])
    R(g, 1, 8, 8, 2, '#2a5aa8')
  })

export const teacherDesk = (): Canvas =>
  picture(34, 24, (g) => {
    chest(g, 34, 24, 11, WOOD[2])
    R(g, 2, 2, 9, 6, '#2f3138')
    R(g, 3, 3, 7, 4, '#6fa0c8')
    R(g, 14, 2, 6, 7, '#d9483a')
    R(g, 15, 3, 6, 6, '#3a7ad8')
    R(g, 26, 1, 4, 5, '#f4f2ea')
    R(g, 27, 0, 2, 2, '#4f8f3e')
    doors(g, 12, 34, 11, 2, WOOD[2])
  })

/** A bench along the wall, with bags on it and shoes below. */
export const coats = (seed: number): Canvas =>
  picture(40, 12, (g) => {
    R(g, 0, 7, 40, 2, BEECH[1])
    R(g, 0, 7, 40, 0.5, BEECH[2])
    for (const x of [1, 37]) R(g, x, 9, 2, 3, BEECH[0])
    for (let i = 0; i < 6; i++) {
      const c = RAINBOW[Math.floor(hash(seed, i, 952) * 6)],
        x = 1 + i * 6.5
      if (hash(seed, i, 954) < 0.85) {
        R(g, x, 0, 5.5, 7, c)
        R(g, x, 0, 5.5, 2.5, mix(c, '#ffffff', 0.3))
        R(g, x + 2, 3, 1.5, 1.5, '#ffe9a0')
      }
      if (i && hash(seed, i, 955) < 0.7) {
        R(g, x, 10, 2, 2, RAINBOW[(seed + i) % 6])
        R(g, x + 2.5, 10, 2, 2, RAINBOW[(seed + i) % 6])
      }
    }
  })

/* The gym */
export const vault = (): Canvas =>
  picture(28, 26, (g) => {
    R(g, 2, 0, 24, 7, '#a86a42')
    R(g, 2, 0, 24, 1.5, '#cf9468')
    for (let i = 0; i < 3; i++) {
      R(g, 1 - i * 0.5, 7 + i * 6, 26 + i, 5.5, BEECH[1])
      R(g, 1 - i * 0.5, 12 + i * 6, 26 + i, 0.5, BEECH[0])
      R(g, 9, 9 + i * 6, 10, 1.5, LINE)
    }
  })
export const mats = (): Canvas =>
  picture(40, 20, (g) => {
    for (let i = 0; i < 3; i++) {
      const c = ['#2f6ab0', '#3a7ad8', '#3f86e8'][2 - i]
      R(g, i, i * 3, 38, 14 - i, c)
      R(g, i, 12 + i * 2 - 2, 38, 2, mix(c, '#101830', 0.35))
    }
    R(g, 4, 2, 30, 0.5, '#9cc4ff')
  })
/** A trolley with balls. */
export const box = (): Canvas =>
  picture(24, 24, (g) => {
    for (let i = 0; i < 9; i++) {
      const c = RAINBOW[(i * 5) % 6]
      disc(g, 4 + (i % 4) * 5, 5 + Math.floor(i / 4) * 4, 3, 3, c)
      R(g, 3 + (i % 4) * 5, 3 + Math.floor(i / 4) * 4, 1, 1, '#ffffff')
    }
    for (let x = 0; x < 24; x += 3.5) R(g, x, 6, 0.5, 14, STEEL[1])
    R(g, 0, 5, 24, 1, STEEL[2])
    R(g, 0, 19, 24, 1.5, STEEL[0])
    for (const x of [2, 20]) disc(g, x, 22, 1, 1, LINE)
  })
export const ball = (c: string): Canvas =>
  picture(6, 6, (g) => {
    disc(g, 2.5, 3, 2.5, 2.5, c)
    R(g, 1.5, 1, 1.5, 1, '#ffffff')
  })

/* The other rooms */
/** A bean bag. */
export const pouch = (seed: number): Canvas =>
  picture(18, 13, (g) => {
    const c = RAINBOW[Math.floor(hash(seed, 2, 956) * 6)]
    disc(g, 8.5, 7, 8.5, 5.5, mix(c, '#201020', 0.25))
    disc(g, 8.5, 6, 8, 5, c)
    disc(g, 6, 4, 3, 1.5, mix(c, '#ffffff', 0.35))
  })
export const cubicle = (): Canvas =>
  picture(18, 42, (g) => {
    R(g, 0, 0, 18, 42, '#3a9aa6')
    R(g, 0, 0, 18, 2, '#8fd0d8')
    R(g, 2, 5, 14, 34, '#4fb0bc')
    R(g, 2, 5, 14, 1, '#8fd0d8')
    R(g, 12, 21, 2, 2, '#f4f2ea')
    R(g, 0, 39, 18, 3, '#2a6a74')
  })
export const washbasins = (): Canvas =>
  picture(42, 20, (g) => {
    chest(g, 42, 20, 10, WHITE)
    for (const x of [3, 16, 29]) {
      R(g, x, 2, 10, 6, '#c3cbd0')
      R(g, x + 1, 3, 8, 4.5, '#a9d3e6')
      R(g, x + 4.5, 0, 1, 4, STEEL[1])
    }
  })
export const counter = (): Canvas =>
  picture(60, 26, (g) => {
    chest(g, 60, 26, 11, WOOD[2])
    doors(g, 12, 60, 13, 4, WOOD[2])
    R(g, 4, 3, 12, 6, '#a2aab4')
    R(g, 5, 4, 10, 4, '#6fa0c8')
    R(g, 21, 1, 14, 8, STEEL[1])
    R(g, 22, 2, 12, 5, '#ffe08a')
    for (let i = 0; i < 4; i++)
      R(g, 40, 6 - i, 9, 2, i % 2 ? '#dfe5ea' : '#fff')
    R(g, 52, 2, 4, 6, '#8ac0e0')
  })
/** A table for four. */
export const careTable = (what: Setting): Canvas =>
  picture(38, 22, (g) => {
    R(g, 0, 0, 38, 12, '#e8dcc0')
    R(g, 0, 0, 38, 0.5, '#fff8e6')
    R(g, 0, 12, 38, 2, '#a89878')
    for (const x of [1, 35]) R(g, x, 14, 2, 8, STEEL[1])
    if (what === 'food')
      for (const [x, y] of [
        [9, 3],
        [29, 3],
        [9, 9],
        [29, 9],
      ]) {
        disc(g, x - 0.5, y, 4, 1.8, '#ffffff')
        disc(g, x - 0.5, y, 2.5, 1, '#f0c860')
        R(g, x, y - 0.5, 1, 1, '#d9483a')
      }
    else if (what !== 'empty')
      for (const [x, y] of [
        [3, 0.5],
        [23, 0.5],
        [3, 6],
        [23, 6],
      ])
        setting(g, x, y, what, x + y * 2)
    else {
      R(g, 12, 3, 13, 7, '#4a9a62')
      for (let i = 0; i < 5; i++)
        R(g, 14 + i * 2, 4 + (i % 3) * 2, 1, 1, RAINBOW[i])
    }
  })
export const staffTable = (): Canvas =>
  picture(74, 30, (g) => {
    R(g, 0, 0, 74, 19, WOOD[1][1])
    R(g, 0, 0, 74, 0.5, WOOD[1][2])
    R(g, 0, 19, 74, 2, WOOD[1][0])
    for (const x of [2, 69]) R(g, x, 21, 3, 9, WOOD[1][0])
    for (let i = 0; i < 5; i++) {
      const x = 5 + i * 14,
        y = 3 + (i % 2) * 8
      setting(g, x, y, 'work', i)
      R(g, x + 1, y + 7 - (i % 2) * 9, 2.5, 2.5, RAINBOW[i])
    }
    // Biscuits for everybody
    disc(g, 37, 12, 5, 2, '#dfe5ea')
    for (let i = 0; i < 4; i++) disc(g, 34 + i * 2, 11.5, 1, 1, '#a87442')
  })
export const officeDesk = (): Canvas =>
  picture(48, 28, (g) => {
    chest(g, 48, 28, 13, WOOD[0])
    doors(g, 14, 48, 13, 3, WOOD[0])
    R(g, 4, 0, 14, 9, '#2f3138')
    R(g, 5, 1, 12, 7, '#4a5a6a')
    R(g, 9, 9, 4, 1.5, '#2f3138')
    R(g, 33, 3, 9, 5, '#d9483a')
    R(g, 34, 2, 7, 2, '#8a2a20')
    R(g, 22, 4, 8, 6, '#fdfcf6')
  })

const time = (minute: number) =>
  `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`
/** The times of the lessons, for everybody to read in the hall. */
export const noticeBoard = (): Canvas =>
  picture(56, 68, (g) => {
    for (const x of [4, 50]) R(g, x, 48, 2, 20, STEEL[1])
    R(g, 0, 0, 56, 58, BEECH[0])
    R(g, 1.5, 1.5, 53, 55, '#fdfcf6')
    R(g, 1.5, 1.5, 53, 8, '#3a7ad8')
    label(g, 'Schulzeiten', 28, 6, 6, '#ffffff')
    const rows: [string, string, string?][] = [
      ['1.', time(LESSONS[0][0])],
      ['2.', time(LESSONS[1][0])],
      ['Pause', time(LESSONS[1][1]), '#4a9a62'],
      ['3.', time(LESSONS[2][0])],
      ['4.', time(LESSONS[3][0])],
      ['Pause', time(LESSONS[3][1]), '#4a9a62'],
      ['5.', time(LESSONS[4][0])],
      ['6.', time(LESSONS[5][0])],
    ]
    rows.forEach(([name, at, tint], i) => {
      const y = 13.5 + i * 5.5
      if (tint) R(g, 2, y - 3, 52, 5.5, '#d4efd8')
      label(g, name, name.length > 2 ? 14 : 8, y, 4.5, tint ?? '#33465a')
      label(g, at, 42, y, 4.5, '#33465a')
    })
  })

/** The board of a classroom with what is written on it. */
export const SCREEN = { x: 56, y: -41, w: 66, h: 26 }
export function screen(title: string, lines: readonly string[]): Canvas {
  const { w, h } = SCREEN,
    [c, g] = mk(w, h)
  R(g, 0, 0, w, h, '#2f3138')
  R(g, 1.5, 1.5, w - 3, h - 3, title ? '#f6fafd' : '#3a4652')
  if (!title) return c
  R(g, 1.5, 1.5, w - 3, 7, '#dcebf6')
  label(g, title, w / 2, 5.5, 5, '#3a6a94')
  lines.forEach((s, i) => {
    // Long lines are written smaller.
    const size = Math.min(8, 112 / Math.max(1, s.length))
    label(g, s, w / 2, 16.5 + i * 8, size, '#23303a')
  })
  return c
}

/** The arm of somebody who knows the answer. */
export function arm(look: Look): Canvas {
  return picture(2.5, 9, (g) => {
    R(g, 0, 0, 2.5, 3, look.skin)
    R(g, 0, 3, 2.5, 6, look.shirt)
  })
}
export function note(n: number): Canvas {
  return picture(5, 7, (g) => {
    const c = RAINBOW[n % 6]
    disc(g, 1, 5.5, 1, 1, c)
    R(g, 2, 0, 1, 6, c)
    R(g, 2, 0, 3, 1.5, c)
  })
}
/** The hands of a clock on the wall. */
export function clockFace(minute: number): Canvas {
  const [c, g] = mk(11, 11),
    hand = (turn: number, long: number, tint: string) => {
      const a = turn * Math.PI * 2 - Math.PI / 2
      line(g, 5, 5, 5 + Math.cos(a) * long, 5 + Math.sin(a) * long, 0.5, tint)
    }
  disc(g, 5, 5, 5, 5, '#2b2e38')
  disc(g, 5, 5, 4.2, 4.2, '#fffdf4')
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    R(g, 5 + Math.cos(a) * 3.8, 5 + Math.sin(a) * 3.8, 0.5, 0.5, '#8a8f98')
  }
  hand(minute / 720, 2.3, '#1c1c28')
  hand(minute / 60, 3.6, '#1c1c28')
  return c
}
/** Where it hangs in a room, from its left edge. */
export const CLOCK = { x: 35, y: -42 }

/* Walls and floors */

/** A line with pictures that the children have painted. */
function gallery(g: Ctx, x: number, y: number, n: number, seed: number) {
  line(g, x, y, x + n * 11, y, 0.5, '#8a7a6a')
  for (let i = 0; i < n; i++) {
    const u = x + 1 + i * 11,
      r = (k: number) => hash(seed + i, k, 957)
    R(g, u, y, 9, 8, '#ffffff')
    R(g, u + 0.5, y + 0.5, 8, 7, ['#cfe8f6', '#fdf0c0', '#f6dce6'][i % 3])
    R(g, u + 0.5, y + 5.5, 8, 2, '#7cc64c')
    const c = RAINBOW[Math.floor(r(1) * 6)]
    if (r(2) < 0.35) {
      R(g, u + 2.5, y + 3, 4, 3, c)
      R(g, u + 3, y + 2, 3, 1, '#8c3a3a')
    } else if (r(2) < 0.7) {
      R(g, u + 4, y + 3.5, 0.5, 3, '#4f8f3e')
      disc(g, u + 4, y + 2.5, 1.5, 1.5, c)
    } else {
      disc(g, u + 2.5, y + 2.5, 1, 1, '#ffd24a')
      R(g, u + 4.5, y + 3, 1, 3.5, c)
      R(g, u + 4.5, y + 2, 1, 1, '#f0b48a')
    }
  }
}
function sign(g: Ctx, room: Room, x: number, y: number) {
  const w = room.name.length * 4.2 + 6,
    tint = room.group === undefined ? '#33607f' : TINTS[room.group]
  R(g, x, y, w, 9, LINE)
  R(g, x + 0.5, y + 0.5, w - 1, 8, tint)
  R(g, x + 0.5, y + 0.5, w - 1, 1, mix(tint, '#ffffff', 0.35))
  label(g, room.name, x + w / 2, y + 5, 5.5, '#ffffff')
}

const WALLS: Record<Room['kind'], [paint: string, base: string]> = {
  class: ['#f4ead2', '#e0cfa8'],
  gym: ['#efe6d4', '#b98a5a'],
  library: ['#cfe4c4', '#8fb888'],
  toilet: ['#e4f0f2', '#8cc4cc'],
  care: ['#fbe6c8', '#eabf88'],
  staff: ['#dfe6ec', '#a9bccb'],
  office: ['#e6dff0', '#b9abd0'],
  hall: ['#f4ead2', '#e0cfa8'],
}

/** The back wall of a room, with its foot at y = 0 and its left edge at x = 0. */
function back(g: Ctx, room: Room, night: boolean) {
  const { kind, w, y, x } = room,
    [paint, base] = WALLS[kind],
    outer = y === 0,
    window = (at: number, wide = 20) => {
      win(g, at, -36, false, null, false, wide, 16)
      if (night) R(g, at, -36, wide, 16, 'rgba(11,19,56,.72)')
    }
  pixels(g, 0, -WALL, w, WALL, (X, Y) =>
    hash(X, Y, 958) < 0.04 ? mix(paint, '#a08a70', 0.12) : paint,
  )
  R(g, 0, -WALL, w, 2, mix(paint, '#705848', 0.35))
  if (kind === 'toilet')
    for (let X = 0; X < w; X += 5) R(g, X, -22, 0.5, 22, '#ffffff')
  R(g, 0, kind === 'gym' ? -14 : -13, w, kind === 'gym' ? 14 : 13, base)
  R(g, 0, -13.5, w, 1, mix(base, '#ffffff', 0.35))
  R(g, 0, -2, w, 2, mix(base, '#402820', 0.35))
  // The door of a front room is in this wall.
  sign(g, room, 3, -46)
  switch (kind) {
    case 'class':
      // Letters over the board
      R(g, SCREEN.x - 3, SCREEN.y - 1.5, SCREEN.w + 6, SCREEN.h + 3, STEEL[1])
      for (const s of [SCREEN.x - 3, SCREEN.x + SCREEN.w])
        R(g, s, SCREEN.y - 1.5, 3, SCREEN.h + 3, '#dfe5ea')
      if (outer) window(4)
      if (outer) window(129, 24)
      else {
        R(g, 128, -38, 28, 18, '#5f87b8')
        R(g, 129, -37, 26, 16, '#a9d3e6')
        for (const [a, b, c, d] of [
          [3, 3, 7, 4],
          [5, 7, 3, 5],
          [12, 2, 10, 5],
          [14, 7, 4, 4],
          [21, 10, 3, 2],
        ])
          R(g, 129 + a, -37 + b, c, d, '#7cba62')
      }
      gallery(g, 124, -18, 3, x)
      return
    case 'gym':
      for (const at of [84, 114, 144]) window(at, 24)
      // Wall bars
      for (const at of [52, 176]) {
        for (const u of [0, 22]) R(g, at + u, -40, 2, 40, BEECH[0])
        for (let v = -38; v < 0; v += 4) R(g, at, v, 24, 1.5, BEECH[1])
      }
      R(g, 212, -43, 24, 16, '#ffffff')
      R(g, 219, -37, 10, 8, '#d9483a')
      R(g, 220, -36, 8, 6, '#ffffff')
      R(g, 218, -28, 12, 1.5, '#e8872e')
      for (let i = 0; i < 5; i++)
        line(g, 219 + i * 2.2, -27, 220.5 + i * 1.6, -19, 0.5, '#f4f2ea')
      return
    case 'library':
      // A jungle, painted on the wall
      for (let i = 0; i < 40; i++) {
        const at = 2 + hash(i, 1, 959) * (w - 8),
          up = 4 + hash(i, 2, 959) * 14
        line(
          g,
          at,
          -2,
          at + (hash(i, 3, 959) - 0.5) * 14,
          -up - 2,
          1,
          ['#4f8f4a', '#6fb05a', '#3a7a45'][i % 3],
        )
      }
      window(82, 22)
      gallery(g, 108, -40, 4, 4)
      return
    case 'care':
      gallery(g, 76, -42, 4, 30)
      gallery(g, 134, -42, 10, 50)
      for (let i = 0; i < 24; i++)
        R(g, 30 + i * 9.5, -19 + (i % 2), 5, 3, RAINBOW[i % 6])
      return
    case 'staff':
      // A pigeonhole for everybody, and the plan
      R(g, 86, -38, 36, 22, '#ffffff')
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 5; j++)
          R(
            g,
            88 + i * 7,
            -36 + j * 4,
            6,
            3,
            mix(RAINBOW[(i * 2 + j) % 6], '#ffffff', 0.45),
          )
      return
    case 'office':
      R(g, 72, -40, 22, 16, WOOD[1][1])
      R(g, 73, -39, 20, 14, '#a9d3e6')
      R(g, 73, -31, 20, 6, '#7cc64c')
      R(g, 80, -35, 6, 5, '#b56249')
      return
    case 'toilet':
      R(g, 30, -41, 56, 2, '#8cc4cc')
  }
}

function floors(g: Ctx, school: School) {
  const { w, h, rooms } = school
  // Linoleum in the corridor and the hall
  pixels(g, 0, 0, w, h, (X, Y) => {
    const k = hash(X >> 1, Y >> 1, 960)
    return X % 64 === 0 || Y % 64 === 0
      ? '#b3aa98'
      : k < 0.05
        ? '#d9d2c2'
        : k > 0.95
          ? '#b9b09e'
          : '#c8c0b0'
  })
  // A coloured line leads through the corridor.
  for (const [i, c] of RAINBOW.slice(0, 3).entries())
    R(g, 0, 130 + i * 2, w, 2, mix(c, '#c8c0b0', 0.45))
  for (const { kind, x, y, w: wide, group } of rooms) {
    if (kind === 'hall') continue
    g.save()
    g.translate(x, y)
    const deep = h - BACK
    if (kind === 'gym') {
      pixels(g, 0, 0, wide, deep, (X, Y) => {
        const r = (Y / 5) | 0
        if (Y % 5 === 4 || (X + (r % 3) * 29) % 88 === 0) return '#b98a52'
        return hash((X + (r % 3) * 29) / 88, r, 961) < 0.4
          ? '#d8ac70'
          : '#cfa064'
      })
      for (const [a, b, c, d, t] of [
        [20, 18, 210, 1, '#f4f2ea'],
        [20, 100, 210, 1, '#f4f2ea'],
        [20, 18, 1, 83, '#f4f2ea'],
        [229, 18, 1, 83, '#f4f2ea'],
        [124, 18, 1, 83, '#3a7ad8'],
      ] as const)
        R(g, a, b, c, d, t)
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * Math.PI * 2
        R(g, 124 + Math.cos(a) * 22, 59 + Math.sin(a) * 15, 1, 1, '#d9483a')
      }
    } else if (kind === 'toilet')
      pixels(g, 0, 0, wide, deep, (X, Y) =>
        X % 12 === 0 || Y % 12 === 0
          ? '#a9c4c8'
          : ((X / 12) | 0) % 2 === ((Y / 12) | 0) % 2
            ? '#dcebee'
            : '#eef6f7',
      )
    else {
      const [a, b] = {
        class: ['#d9c49c', '#cfb88c'],
        library: ['#8fb07c', '#83a670'],
        care: ['#e0b88a', '#d6ab7a'],
        staff: ['#a9b4bf', '#9fabb7'],
        office: ['#b9aecb', '#afa3c3'],
      }[kind]
      pixels(g, 0, 0, wide, deep, (X, Y) =>
        kind === 'class' || kind === 'care'
          ? Y % 12 === 11 || (X + ((Y / 12) | 0) * 37) % 96 === 0
            ? mix(b, '#6a4a30', 0.25)
            : hash(((X + ((Y / 12) | 0) * 37) / 96) | 0, (Y / 12) | 0, 963) <
                0.4
              ? b
              : a
          : hash(X, Y, 962) < 0.3
            ? b
            : a,
      )
      if (kind === 'care')
        for (let i = 0; i < 5; i++)
          disc(
            g,
            216,
            66,
            30 - i * 6,
            15 - i * 3,
            mix(RAINBOW[i], '#ffffff', 0.25),
          )
      if (group !== undefined) {
        // A colourful mat behind the door
        R(g, 5, y ? 4 : deep - 12, 18, 8, mix(TINTS[group], '#3a2a20', 0.25))
        R(g, 6, y ? 5 : deep - 11, 16, 6, TINTS[group])
      }
    }
    R(g, 0, 0, wide, 3, SHADOW)
    g.restore()
  }
}

/**
 * The rooms without what stands in them. The floor begins EDGE to the right of the
 * left edge of the picture and EDGE + WALL below its top.
 */
export function schoolShell(school: School, night: boolean): Canvas {
  const { w, h, door, rooms, stands, hall } = school,
    deep = h - BACK,
    [c, g] = mk(w + EDGE * 2, EDGE + WALL + h + 12)
  R(g, 0, 0, c.w, EDGE + WALL + h + EDGE, TOP)
  R(g, 0, 0, c.w, 1, TOP_LIGHT)
  R(g, 0, 0, 1, c.h - 6, TOP_LIGHT)
  g.translate(EDGE, EDGE + WALL)
  floors(g, school)
  for (const room of rooms) {
    const { x, y, w: wide, kind } = room
    if (!y) {
      g.save()
      g.translate(x, 0)
      back(g, room, night)
      g.restore()
      // The wall to the corridor, with the opening of the door
      for (const [from, to] of [
        [x, room.door - GAP],
        [room.door + GAP, x + wide],
      ]) {
        R(g, from, deep, to - from, CUT, TOP)
        R(g, from, deep, to - from, 0.5, TOP_LIGHT)
      }
      R(g, x, deep + CUT, wide, 3, SHADOW)
    }
    const end = x + wide
    if (end < w) {
      const from = y ? BACK - WALL - 5 : -WALL
      R(g, end, from, PARTITION, (y ? h : deep + CUT) - from, TOP)
      R(g, end, from, 1, (y ? h : deep + CUT) - from, TOP_LIGHT)
      // Towards the hall one sees the end of the wall from the corridor.
      if (kind === 'hall' || end + PARTITION === hall.x)
        R(g, end, from, PARTITION, 1, TOP_LIGHT)
    }
  }
  for (const s of stands) R(g, s.x, s.y - 2, s.w, 4, SHADOW)
  // The front door is of glass, and light falls in.
  R(g, door - DOOR - 2, h, DOOR * 2 + 4, 12, '#3a6a94')
  R(g, door - DOOR, h, DOOR * 2, 12, '#e9dcb4')
  R(g, door - DOOR, h, DOOR * 2, 2, '#c4c0b6')
  if (!night)
    for (let i = 0; i < 4; i++)
      R(
        g,
        door - DOOR - i * 2,
        h - 4 - i * 4,
        DOOR * 2 + i * 4,
        4,
        `rgba(255,240,180,${0.3 - i * 0.07})`,
      )
  R(g, door - 14, h - 11, 28, 8, '#4a5058')
  R(g, door - 13, h - 10, 26, 6, '#6a727c')
  return c
}

/**
 * The wall behind the front rooms from `x` on. It stands in front of those who walk
 * behind it, and one sees them through its doors.
 */
export function frontWall(rooms: readonly Room[], night: boolean): Canvas {
  const from = rooms[0].x,
    last = rooms[rooms.length - 1],
    [c, g] = mk(last.x + last.w - from, WALL + 5)
  for (const room of rooms) {
    g.save()
    g.translate(room.x - from, WALL + 5)
    back(g, room, night)
    R(g, 0, -WALL - 5, room.w, 5, TOP)
    R(g, 0, -WALL - 5, room.w, 0.5, TOP_LIGHT)
    const at = room.door - room.x
    R(g, at - GAP - 2, -36, GAP * 2 + 4, 36, BEECH[0])
    R(g, at - GAP - 2, -36, GAP * 2 + 4, 1, BEECH[2])
    g.clearRect(at - GAP, -34, GAP * 2, 34)
    if (room !== last) {
      R(g, room.w, -WALL - 5, PARTITION, WALL + 5, TOP)
      R(g, room.w, -WALL - 5, 1, WALL + 5, TOP_LIGHT)
    }
    g.restore()
  }
  return c
}
