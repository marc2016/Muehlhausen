import { recall, remember } from '../storage'

/** How the player wants to drive; kept in the browser. */
const AID = 'drive.aid',
  WHEEL = 'drive.wheel'

let aid = recall(AID) !== '0',
  wheel = recall(WHEEL) === '1'

/** Does the game help with driving: streets lead, steering is soft, the view looks ahead? */
export const drivingAid = () => aid
export function setDrivingAid(on: boolean) {
  aid = on
  remember(AID, on ? '1' : '0')
}

/** Does the joystick steer to the left and right of the driver, as a wheel does? */
export const touchWheel = () => wheel
export function setTouchWheel(on: boolean) {
  wheel = on
  remember(WHEEL, on ? '1' : '0')
}
