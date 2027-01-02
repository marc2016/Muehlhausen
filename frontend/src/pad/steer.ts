import { held, type Keys, needsPedals, wheelOf } from '../controls'
import type { Drive, Feel } from '../vehicles/drive'
import type { Fleet } from '../vehicles/fleet'
import { touchWheel } from '../vehicles/handling'
import { type Kind, KINDS } from '../vehicles/kinds'
import { pedals, roll } from './pedals'

/** Does the player need gas and brake now, because the joystick only steers? */
export function pedalled({ driven }: Fleet, keys: Keys) {
  if (!driven || (driven.size as Drive).light) return false
  return !(KINDS[driven.kind] as Kind).flies && needsPedals(keys)
}

/** Drives for `seconds` with the keys or the controller; (x, y) is their direction. */
export function steer(
  fleet: Fleet,
  keys: Keys,
  x: number,
  y: number,
  seconds: number,
  feel?: Feel,
) {
  const driven = fleet.driven!,
    pedal = pedalled(fleet, keys)
  if (driven.kind === 'sled' && held.brake)
    fleet.drive(0, 0, seconds, { gas: -1, turn: 0 })
  else if (pedal && touchWheel())
    // As with a wheel: left and right of the driver, whatever the view shows.
    fleet.drive(
      0,
      0,
      seconds,
      { gas: held.gas ? 1 : held.brake ? -1 : 0, turn: held.x },
      feel,
    )
  else if (pedal && !held.gas && !held.brake)
    fleet.drive(0, 0, seconds, roll(driven, x, y), feel)
  else
    fleet.drive(
      ...pedals(
        driven,
        !!(driven.size as Drive).light,
        x,
        y,
        held.gas,
        held.brake,
      ),
      seconds,
      // Without a direction the keys are needed for something else.
      x || y ? wheelOf(keys) : undefined,
      feel,
    )
}
