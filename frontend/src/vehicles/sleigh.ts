import type { Look } from '../map/art'
import { LEAN, leaning, shadow, STEEPEST, TEAM } from '../map/sleigh'
import type { Drive, Motion } from './drive'
import type { Craft } from './helicopter'
import type { Picture } from './model'

/** The sleigh with all its reindeer. */
export const SLEIGH: Drive = {
  length: 124,
  width: 20,
  speed: 380,
  offroad: 380,
  power: 240,
  radius: 40,
}

export const SLEIGH_CRAFT: Craft = {
  speed: SLEIGH.speed,
  power: SLEIGH.power,
  turn: 4,
  high: 80,
  climb: 40,
  clear: 30,
  landing: { length: 132, width: 30 },
  level: true,
}

/** The way it looks, the picture of the gallop and how steep it goes up the screen. */
export type SleighPose = [way: 1 | -1, step: number, up: number]

/** The reindeer take a step after so many units ... */
const STEP = 26
/** ... and slower than this they stand. */
const STANDS = 6
/** Straight up or down the screen, it goes on looking the way it did before. */
const STEEP = 0.2
const ways = new WeakMap<Motion, 1 | -1>()

/** Which picture shows it, `pace` units per second fast and after `gone` units. */
export function sleighPose(
  at: Motion & { high?: number },
  pace: number,
  gone: number,
): SleighPose {
  const ahead = Math.cos(at.angle)
  if (Math.abs(ahead) > STEEP || !ways.has(at)) ways.set(at, ahead < 0 ? -1 : 1)
  const stands = !at.high && Math.abs(pace) < STANDS,
    // `+ 0` makes minus zero a plain one.
    up =
      Math.round(
        (-Math.sin(at.angle) * STEEPEST * Math.max(0, pace)) / SLEIGH.speed,
      ) + 0
  return [ways.get(at)!, stands ? 4 : Math.floor(gone / STEP) % 4, up]
}

/** Half of the ground that it covers lies in front of the middle, half behind. */
const MIDDLE = TEAM.foot - 3

export const sleighPicture = (
  [way, step, up]: SleighPose,
  rider: Look | null,
): Picture => ({
  canvas: leaning(way, step, up, rider),
  dx: TEAM.w / 2,
  dy: LEAN + MIDDLE,
  rise: MIDDLE,
})

export const sleighShadow = (): Picture => {
  const canvas = shadow()
  return { canvas, dx: canvas.w / 2, dy: canvas.h / 2 }
}
