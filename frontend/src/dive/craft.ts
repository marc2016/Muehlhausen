import { type Canvas, type Look, noise, person, P } from '../map/art'
import { blend, dither, type Ink, Pixels, ramp } from './pixels'

const { abs, cos, hypot, max, min, PI, round, sin, sqrt } = Math

/** The picture of the submarine, and where its middle is in it. */
export const CRAFT = { w: 150, h: 100, x: 76, y: 58 }
/** From its middle to the lamp and to the claw, when it looks to the right. */
export const LAMP = { x: 43, y: 23 }
export const CLAW = { x: 52, y: 33 }

const BRASS: [number, string][] = [
  [0, '#ffe9a8'],
  [0.25, '#f0bf5a'],
  [0.5, '#cf8f38'],
  [0.75, '#9a5c2a'],
  [1, '#643522'],
]
const LIGHT = '#f6d98a',
  METAL = '#c98f3c',
  DARK = '#7a4a24',
  INK = '#3a2118',
  LIT = '#ffe07a',
  GLINT = '#fffbe0'

/** Half the height of the hull at a place along it; negative beyond its ends. */
function half(x: number) {
  if (x < -54 || x > 48) return -1
  if (x < -8) return 4.5 + 16.5 * sqrt(max(0, 1 - ((-8 - x) / 47) ** 2))
  return x < 30 ? 21 : 21 * sqrt(max(0, 1 - ((x - 30) / 19) ** 2))
}

const brass = (t: number, x: number, y: number) =>
  ramp(
    BRASS,
    Math.floor(max(0, min(1, (t + 1) / 2)) * 6 + dither(x, y) * 0.55) / 6,
  )

type Put = (x: number, y: number, ink: Ink) => void

function propeller(put: Put, turn: number) {
  const wide = [1, 0.6, 0.25, 0.6][turn]
  for (let j = -15; j <= 15; j++) {
    const w = 1 + 2.4 * abs(sin((j / 15) * PI))
    for (let i = -w; i <= w; i++)
      put(-59 + i * wide, j, j < 0 ? '#e8b85a' : '#a8702c')
  }
  for (const y of [-17, 17])
    for (let x = -65; x <= -51; x++) {
      put(x, y, '#8a5a34')
      put(x, y + 1, '#5a3420')
    }
  for (let x = -62; x < -40; x++)
    for (let y = 6; y < 16 - abs(x + 51) * 0.1; y++) {
      put(x, -y, '#a33b2b')
      put(x, y, '#742820')
    }
}

function tower(p: Pixels, put: Put) {
  const { x: X, y: Y } = CRAFT
  for (let y = -38; y < -14; y++)
    for (let x = -19; x <= 11; x++)
      if (abs(x + 4) <= 15 - max(0, -30 - y) * 0.3)
        put(x, y, brass(((x + 4) / 15) * -0.75 + 0.05, x, y))
  p.rect(X - 18, Y - 40, 29, 2, LIGHT)
  p.rect(X - 18, Y - 38, 29, 1, DARK)
  p.rect(X - 12, Y - 43, 16, 3, '#b8803a')
  p.rect(X - 12, Y - 43, 16, 1, '#ffe9a8')
  p.disc(X - 4, Y - 28, 5, (x, y) =>
    hypot(x, y) > 3.7 ? (y < 0 ? LIGHT : METAL) : x + y < -2 ? GLINT : LIT,
  )
  // The periscope
  p.rect(X + 6, Y - 54, 3, 18, '#b9bec8')
  p.rect(X + 8, Y - 54, 1, 18, '#747a88')
  p.rect(X + 6, Y - 57, 9, 4, '#d8dce4')
  p.rect(X + 6, Y - 54, 9, 1, '#747a88')
  p.rect(X + 14, Y - 57, 2, 4, '#8fe0f0')
}

function hull(p: Pixels, put: Put) {
  for (let x = -54; x <= 48; x++) {
    const r = round(half(x))
    for (let y = -r; y <= r; y++) {
      let c: Ink = brass((y / max(1, r)) * 0.95, x, y)
      if (y >= 5 && y <= 9 && x < 24) c = y < 7 ? '#c8503a' : '#8e3026'
      if ([-38, -22, 20].includes(x)) c = blend(c, INK, 0.42)
      if ([-36, -20, 18].includes(x) && abs(y) % 5 === 0)
        c = y < 0 ? '#fff4cc' : '#f0bf5a'
      // Verdigris, where the water got at the brass
      if (y > -16 && x < 20 && noise(x + 90, y * 1.4, 9, 3) > 0.69)
        c = blend(c, '#5fae94', 0.55)
      put(x, y, c)
    }
  }
  for (const x of [-29, -7])
    p.disc(CRAFT.x + x, CRAFT.y - 4, 7.3, (a, b) => {
      const d = hypot(a, b)
      if (d > 5) return a + b < 0 ? LIGHT : d > 6.3 ? DARK : METAL
      return a + b < -4 ? GLINT : b > 2 ? '#f2b84a' : LIT
    })
}

const DOME = { x: 29, r: 20 }

function dome(p: Pixels, put: Put, look: Look) {
  const { x: dx, r } = DOME,
    X = CRAFT.x + dx,
    Y = CRAFT.y
  p.disc(X, Y, r, (a, b) => {
    if (hypot(a, b) > r - 2.6)
      return a * 0.5 + b < -3 ? LIGHT : b > 9 ? DARK : METAL
    if (b > 10) return b > 11 ? '#5a3a30' : '#8a5a40'
    return a < -11 ? '#c87f48' : b < -12 ? '#ffdf9a' : '#f6c070'
  })
  const man = Pixels.of(person(look, 2, 0)),
    // A hat makes the picture higher, but not the one below it.
    above = man.h - person(P.du, 2, 0).height
  for (let j = 0; j < 31 + above; j++)
    for (let i = 0; i < man.w; i++) {
      const x = i - Math.floor(man.w / 2) - 3,
        y = j - above - 16,
        k = (j * man.w + i) * 4
      if (man.data[k + 3] > 100 && hypot(x, y) < r - 3)
        put(dx + x, y, [man.data[k], man.data[k + 1], man.data[k + 2]])
    }
  p.line(X + 9, Y + 11, X + 7, Y + 6, '#3a2a30', 2)
  p.rect(X + 4, Y + 4, 6, 2, '#3a2a30')
  p.set(X + 12, Y + 8, '#ff6a4a')
  p.set(X + 14, Y + 7, '#7ae08a')
  for (let a = 0; a < 8; a++)
    put(
      dx + cos((a / 4) * PI) * (r - 1.4),
      sin((a / 4) * PI) * (r - 1.4),
      '#fff4cc',
    )
  const shine = (from: number, to: number, at: number, ink: Ink) => {
    for (let a = from; a < to; a++)
      put(dx + cos((a / 180) * PI) * at, sin((a / 180) * PI) * at, ink)
  }
  shine(205, 262, 15, '#ffffff')
  shine(213, 235, 13.6, '#ffffff')
  shine(20, 50, 15.4, '#ffe9c0')
}

function below(p: Pixels) {
  const { x: X, y: Y } = CRAFT
  for (const x of [-26, 14]) p.rect(X + x, Y + 17, 3, 10, '#4a3a3a')
  p.rect(X - 36, Y + 26, 66, 3, '#6a5650')
  p.rect(X - 36, Y + 26, 66, 1, '#a08c7c')
}

/** The lamp, and the arm with its claw, which closes around what it takes. */
function tools(p: Pixels, grips: boolean) {
  const { x: X, y: Y } = CRAFT,
    light = '#d8dce4',
    dark = '#8a93a0',
    open = grips ? 1 : 4
  p.rect(X + 31, Y + 20, 9, 7, '#5a4a4a')
  p.rect(X + 31, Y + 20, 9, 1, '#a08c7c')
  p.rect(X + 40, Y + 20, 3, 7, '#fff6cf')
  p.line(X + 12, Y + 20, X + 24, Y + 32, dark, 3)
  p.line(X + 24, Y + 32, X + 44, Y + 33, '#aab2be', 3)
  p.disc(X + 25, Y + 33, 3, '#d2432f')
  p.line(X + 47, Y + 33, X + 52, Y + 33 - open, light, 2)
  p.line(X + 52, Y + 33 - open, X + 56, Y + 33 - open / 2, light, 2)
  p.line(X + 47, Y + 34, X + 52, Y + 34 + open, dark, 2)
  p.line(X + 52, Y + 34 + open, X + 56, Y + 34 + open / 2, dark, 2)
}

/** The submarine from the side, heading right. Its propeller turns in four pictures. */
export function craft(look: Look, turn: number, grips = false): Canvas {
  const p = new Pixels(CRAFT.w, CRAFT.h),
    put: Put = (x, y, ink) => p.set(CRAFT.x + x, CRAFT.y + y, ink)
  propeller(put, turn)
  below(p)
  tower(p, put)
  hull(p, put)
  dome(p, put, look)
  tools(p, grips)
  return p.outline().canvas()
}
