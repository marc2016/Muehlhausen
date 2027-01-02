import { M } from '../map/map'
import {
  type Drive,
  type Ground,
  hasRoom,
  type Motion,
  place,
  type Wheel,
  wrap,
} from './drive'
import type { Model } from './model'
import { near, ridden } from './rider'

/** What a sled needs to know of the land. */
export interface Slopes extends Ground {
  /** Metres above the sea. */
  height(x: number, y: number): number
  /** Is there no snow, as on a cleared street? */
  bare(x: number, y: number): boolean
  ice(x: number, y: number): boolean
}

/** Its speed is that of a very steep slope; `slide` decides how fast it is. */
export const SLED: Drive = {
  length: 20,
  width: 10,
  speed: 220,
  offroad: 220,
  power: 60,
  radius: 40,
  light: true,
}

/** Units per second, each second, on a slope that falls as much as it is long. */
const GRAVITY = 900
/** The same lost on snow, on ice, where there is no snow, and with the feet down. */
const SNOW = 18
const ICE = 6
const BARE = 260
const FEET = 220
/** The air holds it back with the square of its speed. */
const AIR = 0.0024
/** Pushing off with the feet does not get faster than this. */
const PUSH = 40
/** How fast it turns, in radians per second, when it hardly moves and when it slides. */
const PIVOT = 5
const CURVE = 1.9
/** The same towards the valley while nobody steers. */
const LET_GO = 1.4
/** The slope is measured over two metres to each side, in units. */
const SPAN = 16
/** Less steep than this, a sled does not get going. */
export const FLAT = SNOW / GRAVITY

/** How steep it is, and the direction of the valley. */
export function slopeAt(land: Pick<Slopes, 'height'>, x: number, y: number) {
  const across = land.height(x + SPAN, y) - land.height(x - SPAN, y),
    down = land.height(x, y + SPAN) - land.height(x, y - SPAN)
  return {
    steep: (Math.hypot(across, down) * M) / (2 * SPAN),
    valley: Math.atan2(-down, -across),
  }
}

/**
 * Slides for `seconds`, steered towards the direction (dx, dy). A direction
 * behind the sled brakes. With a wheel the direction does not count.
 */
export function slide(
  land: Slopes,
  at: Motion,
  dx: number,
  dy: number,
  seconds: number,
  wheel?: Wheel,
) {
  const { steep, valley } = slopeAt(land, at.x, at.y),
    steers = !wheel && Math.hypot(dx, dy) >= 0.15,
    off = steers ? wrap(Math.atan2(dy, dx) - at.angle) : 0,
    slow = at.speed < PUSH,
    brakes = wheel ? wheel.gas < 0 : !slow && Math.abs(off) > 2.2,
    pushes = slow && !brakes && (wheel ? wheel.gas > 0 : steers)

  let turn = 0
  const rate = slow ? PIVOT : CURVE
  if (wheel) turn = wheel.turn * Math.min(rate, 2.2) * seconds
  else if (steers && !brakes) turn = off
  else if (!brakes && steep > FLAT) {
    const most = LET_GO * seconds
    turn = Math.max(-most, Math.min(most, wrap(valley - at.angle)))
  }
  turn = Math.max(-rate * seconds, Math.min(rate * seconds, turn))
  const angle = wrap(at.angle + turn),
    pull =
      GRAVITY * steep * Math.cos(valley - angle) -
      AIR * at.speed ** 2 +
      (pushes ? SLED.power : 0),
    // Over a street one can still push slowly.
    rough = land.bare(at.x, at.y) && !slow ? BARE : 0,
    drag = (land.ice(at.x, at.y) ? ICE : SNOW) + rough + (brakes ? FEET : 0),
    speed = Math.min(
      SLED.speed,
      Math.max(0, at.speed + (pull - drag) * seconds),
    ),
    go = (next: Motion) => {
      if (!hasRoom(land, next, SLED)) return false
      if (land.bars?.([{ at, size: SLED }], [{ at: next, size: SLED }]))
        return false
      Object.assign(at, next)
      return true
    },
    way = speed * seconds,
    [x, y] = place({ ...at, angle }, way, 0)
  if (go({ ...at, x, y, angle, speed })) return
  // It scrapes along what is in the way.
  for (const [more, side] of [
    [0.06, 0],
    [-0.06, 0],
    [0.06, way],
    [-0.06, -way],
  ]) {
    const [x, y] = place({ ...at, angle }, way * 0.5, side)
    if (
      go({
        ...at,
        x,
        y,
        angle: wrap(angle + more),
        speed: speed * Math.max(0, 1 - 3 * seconds),
      })
    )
      return
  }
  // Stuck: whoever sits on it pulls it back a little while turning away.
  at.speed = 0
  if (turn) {
    const [x, y] = place(at, -1, 0)
    go({ ...at, x, y, angle })
  }
}

const { abs } = Math
/** How high the runners are bent up in front. */
const bend = (x: number) => Math.max(0, x - 5) ** 2 * 0.17

const wooden: Model['at'] = (x, y, z) => {
  const b = abs(y)
  if (b > 3 && b < 4.6 && x > -9 && x < 10.5) {
    const up = z - bend(x)
    if (up > 0 && up < 0.7) return 'steel'
    if (up >= 0.7 && up < 1.9) return 'wood'
    // The posts carry the seat.
    if (z > 1.5 && z < 5 && (near(x, z, -6, 1, -5, 5, 0.9) || abs(x - 3) < 0.9))
      return 'wood'
  }
  // Its front bar
  if (abs(x - 9.6) < 0.8 && b <= 3 && abs(z - 4.6) < 0.8) return 'paint'
  if (z > 4.6 && z < 6 && x > -9 && x < 6 && b < 5.2)
    return b % 2.1 < 0.35 ? undefined : b > 4.2 ? 'paint' : 'wood'
  return undefined
}

/** A sled of wood on two runners of steel */
export const sled: Model = { length: 24, width: 14, height: 9, at: wooden }

/** The rope goes from the front bar to the hands. */
const roped: Model['at'] = (x, y, z) =>
  wooden(x, y, z) ??
  (abs(abs(y) - 3) < 0.6 && near(x, z, 9.6, 5, 4.5, 11.5, 0.5)
    ? 'white'
    : undefined)

export const sledding = [
  ridden({ length: 28, width: 22, height: 28 }, roped, {
    x: -3,
    z: 6.6,
    feet: [
      [9.5, 4.6],
      [9.5, 4.6],
    ],
    hands: [4.5, 11.5],
  }),
]
