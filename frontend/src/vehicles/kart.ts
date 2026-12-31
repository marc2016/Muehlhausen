import type { Drive } from './drive'
import type { Model } from './model'
import { model } from './parts'
import { ridden } from './rider'

/** Low, light and nimble, but slow on grass. */
export const KART: Drive = {
  length: 24,
  width: 18,
  speed: 175,
  offroad: 60,
  power: 190,
  radius: 20,
}

const { abs, hypot } = Math

const empty = model(26, 20, 18, (x, y, z) => {
  const b = abs(y)
  for (const [at, r, q] of [
    [7, 2.5, 6.5],
    [-7, 2.9, 5.8],
  ]) {
    const d = hypot(x - at, z - r)
    if (d < r && b > q && b < 9.2) return d < 1.2 && b > 8.6 ? 'chrome' : 'tyre'
  }
  if ((abs(x - 7) < 0.7 || abs(x + 7) < 0.7) && b < 7 && abs(z - 2.6) < 0.7)
    return 'chrome'
  // Bumpers, floor and the nose with a number
  if (z > 1 && z < 2.2 && abs(x) < 11 && b < 5.5) return 'black'
  if (
    x > 8.5 &&
    x < 12 &&
    b < 7 - (x - 8.5) * 0.6 &&
    z > 1.2 &&
    z < 5 - (x - 8.5) * 0.6
  )
    return b < 1.8 && z > 3 ? 'white' : 'paint'
  if (b > 5.4 && b < 7.6 && abs(x) < 4 && z > 1.2 && z < 4.4)
    return z > 3.4 ? 'white' : 'paint'
  if (x < -10 && x > -11.6 && b < 7.5 && z > 2 && z < 4) return 'black'
  // Engine beside the seat
  if (x > -9 && x < -3.5 && y > 3.8 && y < 6.6 && z > 2 && z < 7)
    return z > 5.6 ? 'chrome' : 'shade'
  if (x > 4 && x < 9 && b < 3 && z > 2 && z < 6.4 - (x - 4) * 0.3)
    return b < 0.7 ? 'white' : 'paint'
  const wheel = hypot((x - 3.6) * 1.4 - (z - 7.4) * 0.7, y)
  if (wheel < 2.6 && wheel > 1.7 && abs(z - 7.4 + (x - 3.6) * 0.8) < 0.8)
    return 'black'
  const seat = x < -4.2 && x > -6 && b < 3.4 && z > 2 && z < 9
  return seat ? 'black' : undefined
})

/** Without the back of the seat, where the driver is. */
const taken: Model['at'] = (x, y, z) =>
  x > -6 && x < -4 && abs(y) < 3.4 && z > 3 ? undefined : empty.at(x, y, z)

/** A go-kart, so low that the player sits almost on the ground. */
export const kart = (driven: boolean): Model =>
  driven
    ? ridden(
        { ...empty, height: 24 },
        taken,
        {
          x: -3,
          z: 3,
          feet: [
            [8, 2.4],
            [8, 2.4],
          ],
          hands: [3, 8.4],
        },
        true,
      )
    : empty
