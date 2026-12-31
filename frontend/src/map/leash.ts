import { Animal } from './animals'
import { dog, DOGS } from './creatures'
import type { GameMap } from './map'
import type { Side, Walker } from './player'

/** Units between a dog and whoever holds the leash. */
const LEASH = 30

/** A dog that somebody takes for a walk. */
export class LeashedDog extends Animal {
  protected readonly wide = 4
  protected readonly range = 60
  private readonly owner: Walker

  constructor(map: GameMap, random: () => number, owner: Walker) {
    super(map, random, owner, Math.floor(random() * DOGS.length))
    this.owner = owner
  }

  look() {
    return `dog${this.coat}${this.side}${this.frame}`
  }
  draw() {
    return dog(DOGS[this.coat], this.side, this.frame)
  }

  /** Is it being petted? Then nobody pulls at the leash. */
  get enjoys() {
    return this.petted > 0
  }

  protected override enjoy(seconds: number, man: Walker) {
    this.turn(man.x - this.x, man.y - this.y)
    this.step += seconds * 12
  }

  protected roam(seconds: number) {
    const { owner } = this,
      // A bit ahead and beside the feet.
      [dx, dy] = (
        [
          [9, 14],
          [-20, 3],
          [20, 3],
          [9, -14],
        ] as Record<Side, [number, number]>
      )[owner.side],
      goal = { x: owner.x + dx, y: owner.y + dy },
      left = this.distance(goal)
    if (left < 3) {
      this.step = 0
      return
    }
    if (this.go(goal, Math.min(110, 20 + left * 3), seconds)) return
    this.step = 0
    // Around a corner it is pulled along.
    const off = this.distance(owner)
    if (off < LEASH) return
    this.x += ((owner.x - this.x) * (off - LEASH)) / off
    this.y += ((owner.y - this.y) * (off - LEASH)) / off
    this.turn(owner.x - this.x, owner.y - this.y)
  }
}
