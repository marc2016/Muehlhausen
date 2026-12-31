import { type Motion, wrap } from '../vehicles/drive'

/** How far the front turns away at most with gas, and the rear with the brake. */
const AHEAD = 1.3
const BEHIND = 0.8

/**
 * The direction for `drive` when gas or brake is held and the joystick (x, y)
 * only steers. Light vehicles cannot go backwards; for them it only brakes.
 */
export function pedals(
  at: Motion,
  light: boolean,
  x: number,
  y: number,
  gas: boolean,
  brake: boolean,
): [number, number] {
  if (!gas && !brake) return [x, y]
  const towards = (angle: number, push = 1): [number, number] => [
      Math.cos(angle) * push,
      Math.sin(angle) * push,
    ],
    steers = x || y
  if (brake) {
    // A little push slows down faster than rolling.
    if (light) return at.speed > 30 ? towards(at.angle, 0.16) : [0, 0]
    // Pushed to the front the joystick does not steer: then it goes straight back.
    const rear = at.angle + Math.PI,
      bend = steers ? BEHIND * Math.sin(wrap(Math.atan2(y, x) - rear)) : 0
    return towards(rear + bend)
  }
  const turn = steers ? wrap(Math.atan2(y, x) - at.angle) : 0
  return towards(at.angle + Math.max(-AHEAD, Math.min(AHEAD, turn)))
}
