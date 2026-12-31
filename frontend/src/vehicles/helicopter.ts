import type { Drive, Motion, Wheel } from './drive'
import { type Ground, place, wrap } from './drive'
import type { Model } from './model'
import { model } from './parts'
import { word } from './rescue'

const { abs, hypot } = Math

/** Its body and skids; one can walk below the tail and the rotor. */
export const HELICOPTER: Drive = {
  length: 56,
  width: 24,
  speed: 330,
  offroad: 330,
  power: 190,
  radius: 40,
}
/** How high it flies, in units, and how fast it climbs. */
export const HEIGHT = 60
const CLIMB = 34
/** From this height on it leaves its place. */
const CLEAR = 40
const BRAKE = 260
const TURN = 2.6
/** The ground that it needs to land, its tail and rotor included. */
const LANDING = { length: 96, width: 44 }

/** What can fly keeps its height and whether it wants to be up. */
export interface Flight extends Motion {
  high?: number
  aloft?: boolean
}

/** Is all the ground below free? */
export function canLand(ground: Ground, at: Motion): boolean {
  const { length, width } = LANDING
  for (let a = -length / 2; a <= length / 2; a += 6)
    for (let b = -width / 2; b <= width / 2; b += 5.5) {
      const [x, y] = place(at, a, b)
      if (ground.blocked(x, y)) return false
    }
  return true
}

/**
 * Flies for `seconds` towards the direction (dx, dy). Nothing on the ground is
 * in the way; `inside` keeps it over the map. To land it first stands still,
 * and it climbs again if there is no room below. With a wheel the direction does
 * not count; it then also turns on the spot and goes slowly backwards.
 */
export function fly(
  ground: Ground,
  inside: (x: number, y: number) => boolean,
  at: Flight,
  dx: number,
  dy: number,
  seconds: number,
  wheel?: Wheel,
) {
  const push = Math.min(1, hypot(dx, dy)),
    { speed, power } = HELICOPTER,
    high = at.high ?? 0
  let goal = 0
  const free = at.aloft && high >= CLEAR
  if (free && wheel) {
    at.angle = wrap(at.angle + wheel.turn * TURN * 0.8 * seconds)
    goal = speed * wheel.gas * (wheel.gas < 0 ? 0.35 : 1)
  } else if (free && push >= 0.15) {
    const off = wrap(Math.atan2(dy, dx) - at.angle),
      most = TURN * seconds
    at.angle = wrap(at.angle + Math.max(-most, Math.min(most, off)))
    goal = speed * push * Math.max(0.08, Math.cos(off))
  }
  const change = (goal > at.speed ? power : BRAKE) * seconds
  at.speed +=
    Math.sign(goal - at.speed) * Math.min(change, abs(goal - at.speed))
  const [x, y] = place(at, at.speed * seconds, 0)
  if (inside(x, y)) Object.assign(at, { x, y })
  else at.speed = 0
  if (!at.aloft && high && !at.speed && !canLand(ground, at)) at.aloft = true
  if (at.aloft || !at.speed) climb(at, seconds)
}

export function climb(at: Flight, seconds: number) {
  const high = at.high ?? 0
  at.high = at.aloft
    ? Math.min(HEIGHT, high + CLIMB * seconds)
    : Math.max(0, high - CLIMB * seconds)
}

/** Where the rotor is on the helicopter. */
export const ROTOR = { along: 4, height: 28 }

/** Four blades; after a quarter turn they look the same. */
export const rotor: Model = model(82, 82, 1, (x, y) => {
  const r = hypot(x, y)
  if (r > 40) return undefined
  if (r < 3) return 'black'
  const turn = (Math.atan2(y, x) / Math.PI / 2 + 1) * 4 + 0.5,
    off = abs((turn % 1) - 0.5) * r * (Math.PI / 2)
  return off < 1.4 ? (r > 36 ? 'reel' : 'tube') : undefined
})

/** The painted place where a helicopter stands: is it paint, concrete or none? */
export function pad(x: number, y: number): 'line' | 'slab' | undefined {
  const r = hypot(x, y),
    a = abs(x),
    b = abs(y)
  if (r > 62) return undefined
  if (r > 57 && r < 60) return 'line'
  return (abs(a - 12) < 2.4 && b < 18) || (b < 2.4 && a < 12) ? 'line' : 'slab'
}

/** A helicopter with a covered tail rotor; its main rotor is drawn apart. */
export const helicopter = (driven: boolean, text: string): Model =>
  model(102, 26, 32, (x, y, z) => {
    const b = abs(y)
    if (hypot(x - ROTOR.along, y) < 1.4 && z >= 23 && z < 28) return 'chrome'
    // Skids and their struts
    if (z < 1.4 && abs(b - 9.5) < 0.9 && x > -13 && x < 20) return 'black'
    if ((abs(x - 12) < 0.8 || abs(x + 6) < 0.8) && z < 6 && b > 4)
      return abs(b - 9.5 + z * 0.7) < 1 ? 'black' : undefined
    // Tail: a thin boom, a fin with the covered rotor and small wings
    if (x < -14 && x > -46) {
      const thick = 2.2 + (x + 46) * 0.055
      if (hypot(y, z - 15 - (x + 14) * -0.05) < thick)
        return x < -30 && x > -34 ? 'white' : z < 14.5 ? 'band' : 'paint'
    }
    const fin = hypot(x + 45, z - 17)
    if (b < 1.6 && fin < 6)
      return fin > 4.4
        ? 'band'
        : fin < 1 || abs(((Math.atan2(z - 17, x + 45) * 5) / Math.PI) % 1) < 0.4
          ? 'black'
          : 'chrome'
    if (b < 1 && z > 21 && z < 28 && x < -43 - (z - 21) * 0.4 && x > -50)
      return 'band'
    if (abs(x + 38) < 2.2 && b < 9 && abs(z - 16) < 0.7)
      return b > 7.8 ? 'band' : 'paint'
    // Engine above the cabin
    if (
      ((x + 1) / 15) ** 2 + (y / 6) ** 2 + ((z - 20) / 4.6) ** 2 < 1 &&
      z > 18
    )
      return b > 4 && x < 4 && x > -8 && z < 21.5 ? 'black' : 'paint'
    // Body: round, with a nose of glass
    const nose = x > 4 ? (x - 4) / 23 : (4 - x) / 25,
      body = nose ** 2.4 + (b / 10) ** 2.6 + (abs(z - 12) / 8.2) ** 2.6
    if (body > 1) return undefined
    if (body < 0.62) return 'black'
    const glass =
      (x > 14 && z > 9 && z < 19) || (z > 11.5 && z < 17.5 && x > -8 && b > 6)
    if (glass) {
      if (b > 6 && (abs(x - 13.4) < 0.7 || abs(x - 3) < 0.7)) return 'paint'
      if (x > 14 && b < 0.6) return 'black'
      if (driven && y < -1 && x > 13 && x < 22 && z < 17)
        return z < 12 ? 'shirt' : z > 15 ? 'helmet' : 'skin'
      return z > 15.5 ? 'glint' : 'glass'
    }
    if (x > 24 && z < 9 && b < 2) return 'lamp'
    if (z < 11 && z > 6.5 && b > 6.5) {
      if (word(text, x, y, z, 0, 7.8)) return 'white'
      return 'band'
    }
    return 'paint'
  })
