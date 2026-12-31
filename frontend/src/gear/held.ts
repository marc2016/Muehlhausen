import { type Food, FOODS, isFood } from '../play/pantry'
import { type Device, DEVICES } from './gear'

/** A device, a piece of food, or a carved pumpkin with a candle in it. */
export type Held = Device | Food | 'pumpkins'

/** Messages name devices by their place in the list, and everything else from here on. */
const OTHERS = 50
const FOOD = Object.keys(FOODS) as Food[]

export function numberOf(held: Held): number {
  if (held === 'pumpkins') return OTHERS
  return isFood(held) ? OTHERS + 1 + FOOD.indexOf(held) : DEVICES.indexOf(held)
}

export function heldOf(number: number | undefined): Held | undefined {
  if (number === undefined) return undefined
  if (number < OTHERS) return DEVICES[number]
  return number === OTHERS ? 'pumpkins' : FOOD[number - OTHERS - 1]
}

export const isHeld = (name: unknown): name is Held =>
  name === 'pumpkins' ||
  DEVICES.includes(name as Device) ||
  (typeof name === 'string' && isFood(name))
