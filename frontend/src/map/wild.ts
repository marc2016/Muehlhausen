import { Animal } from './animals'
import type { Car } from './creatures'
import type { Walker } from './player'

export const EYE = '#1c1620'

export interface Point {
  x: number
  y: number
}

/** Animals that look only to the left or to the right, and that also fear cars. */
export abstract class Wild extends Animal {
  protected override readonly reach: number = 0

  override turn(dx: number) {
    if (Math.abs(dx) > 0.05) this.side = dx < 0 ? 1 : 2
  }
  override update(seconds: number, man: Walker, car: Car | null = null) {
    // The driver is not seen, only the car, which is larger and louder.
    super.update(
      seconds,
      car && Math.abs(car.speed) > 5 ? (car as unknown as Walker) : man,
    )
  }
}
