import type { Spot } from '../map/footway'
import { M } from '../map/map'
import type { Navigation, Traveller } from './navigation'

/** Whoever walks so far away again without delivering gets a new way, in units. */
const AWAY = 8 * M

/** Keeps the way to the door of the current errand, as long as nothing else leads the player. */
export class ErrandWay {
  private readonly navigation: Navigation
  private door: Spot | null = null

  constructor(navigation: Navigation) {
    this.navigation = navigation
  }

  /** Call it for every frame. Returns what leads there, or null if nothing does. */
  update(
    seconds: number,
    man: Traveller,
    door: Spot | null,
  ): Navigation | null {
    const { navigation } = this
    if (door !== this.door) {
      navigation.stop()
      this.door = door
      if (door) navigation.start('Botengang', door)
    } else if (
      door &&
      !navigation.goal &&
      Math.hypot(man.x - door.x, man.y - door.y) > AWAY
    )
      navigation.start('Botengang', door)
    navigation.update(seconds, man)
    return navigation.goal ? navigation : null
  }
}
