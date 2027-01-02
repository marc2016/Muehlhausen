import type { Canvas, Look } from '../map/art'
import { BOOTS, pose } from '../map/poses'
import { sideOf } from './barrow'
import type { Drive } from './drive'
import { type Boot, pair } from './skates'

/** For the frozen lake only; `Fleet` keeps them there. */
export const ICESKATES: Drive = {
  length: 14,
  width: 8,
  speed: 175,
  offroad: 175,
  power: 90,
  radius: 14,
  light: true,
}

/** A white boot on a blade of steel */
const boot: Boot = (x, z) => {
  if (z < 0 || x < -2.8 || x > 4) return undefined
  if (z < 1) return 'steel'
  if (z < 1.8)
    return Math.abs(Math.abs(x - 0.6) - 1.8) < 0.5 ? 'steel' : undefined
  if (x < -2.4 || x > 3.6) return undefined
  if (z < 2.4) return 'black'
  if (z < 4.6) return 'white'
  return z < 7.4 && x < 1.4 ? (z > 6.6 ? 'paint' : 'white') : undefined
}

export const iceskates = pair(boot)

const dressed = new WeakMap<Look, Look>()
/** The same person in the white boots that the villagers wear on the lake. */
function inBoots(look: Look): Look {
  let skater = dressed.get(look)
  if (!skater)
    dressed.set(look, (skater = { ...look, shoe: BOOTS, boots: undefined }))
  return skater
}

/** The same picture comes after so many units as for the villagers on the lake. */
const STRIDE = 28
/** How high a jump goes, in units. */
const HIGH = 8

/** Somebody on ice skates is the figure on foot, as the villagers are. */
export const skater = (look: Look, heading: number, way: number): Canvas =>
  pose(inBoots(look), sideOf(heading), Math.floor(way / STRIDE) % 4)

/** How high the feet are in this part of a jump, from 0 to 1. */
export const leap = (part: number) => 4 * HIGH * part * (1 - part)
