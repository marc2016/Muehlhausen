import { foodIcon } from '../camp/food'
import type { Canvas } from '../map/art'
import { type GameMap, M } from '../map/map'
import type { Game } from '../play/game'
import { addFood, FOODS } from '../play/pantry'
import type { Spot } from '../play/spots'
import type { Effect } from '../sound/effects'

/** What the player has done at the farm on one day, by the numbers of cows and eggs. */
export interface YardSaved {
  /** Counted from 1970. */
  day: number
  fed: number[]
  milked: number[]
  eggs: number[]
  /** Were the hens fed? */
  hens?: true
  /** Which of the jobs at the farm in Uelzen were done, see farmhand.ts. */
  work?: number[]
}

/** So many eggs lie in the nest every day, and so many more once the hens were fed. */
const EGGS = 3
/** From so far away one reaches the hen house, in units. */
const REACH = 30
/** So long the grain is seen on the ground, in seconds. */
const PECKING = 20

interface Surroundings {
  game(): Game
  keep(): void
  say(text: string, picture?: Canvas): void
  sound(effect: Effect, volume?: number): void
  /** The day in the village, counted from 1970. */
  today(): number
}

interface Deed {
  label: string
  run(): void
}

/** Where eggs lie, and where grain is strewn for the hens that laid them; in units. */
interface House extends Spot {
  grain: Spot
}

/** Feeding and milking the cows, and fresh eggs; every day anew. */
export class Yard {
  /** Where hen houses stand, in units. */
  readonly houses: House[]
  /** Where grain was strewn, and for how many seconds it still lies there. */
  grain: (Spot & { left: number }) | null = null
  private readonly around: Surroundings

  constructor(map: Pick<GameMap, 'world'>, around: Surroundings) {
    this.around = around
    this.houses = map.world.things
      .filter(([kind]) => kind === 'hen_house')
      .map(([, x, y]) => ({
        x: x * M,
        y: y * M,
        grain: { x: x * M - 14, y: y * M + 22 },
      }))
    for (const { x, y, w, h, grain } of map.world.buildings ?? [])
      if (grain)
        this.houses.push({
          x: (x + w / 2) * M,
          y: (y + h) * M,
          grain: { x: grain[0] * M, y: grain[1] * M },
        })
  }

  /** What can still be done with a cow today. */
  next(cow: number): 'feed' | 'milk' | null {
    const { fed, milked } = this.saved
    if (!fed.includes(cow)) return 'feed'
    return milked.includes(cow) ? null : 'milk'
  }

  feed(cow: number) {
    if (this.next(cow) !== 'feed') return
    this.change().fed.push(cow)
    this.around.keep()
    this.around.sound('munch')
  }

  /** The bucket is full. */
  milk(cow: number) {
    if (this.next(cow) !== 'milk') return
    this.change().milked.push(cow)
    const game = this.around.game()
    addFood(game, 'milk')
    this.around.keep()
    this.around.sound('thanks')
    this.around.say(
      `Frische ${FOODS.milk}! Du hast jetzt ${game.pantry!.milk}.`,
      foodIcon('milk'),
    )
  }

  /** How many eggs lie in the nest today. */
  get eggs() {
    const { eggs, hens } = this.saved
    return Math.max(0, (hens ? 2 * EGGS : EGGS) - eggs.length)
  }

  /** What can be done on foot at the hen house. */
  deeds(man: Spot): Deed[] {
    const near = ({ x, y }: Spot) => Math.hypot(x - man.x, y - man.y) < REACH,
      house = this.houses.find((one) => near(one) || near(one.grain)),
      deeds: Deed[] = []
    if (!house) return deeds
    if (this.eggs && near(house))
      deeds.push({ label: 'Eier nehmen', run: () => this.take() })
    if (!this.saved.hens)
      deeds.push({
        label: 'Körner streuen',
        run: () => this.strew(house.grain),
      })
    return deeds
  }

  update(seconds: number) {
    if (this.grain && (this.grain.left -= seconds) <= 0) this.grain = null
  }

  private take() {
    const count = this.eggs,
      { eggs } = this.change(),
      game = this.around.game()
    if (!count) return
    for (let i = 0; i < count; i++) eggs.push(eggs.length)
    addFood(game, 'eggs', count)
    this.around.keep()
    this.around.sound('cluck')
    this.around.say(
      `${count} frische ${FOODS.eggs}! Du hast jetzt ${game.pantry!.eggs}.`,
      foodIcon('eggs'),
    )
  }

  private strew(at: Spot) {
    this.change().hens = true
    this.grain = { ...at, left: PECKING }
    this.around.keep()
    this.around.sound('strew')
    this.around.say(`Die Hühner freuen sich. Im Nest liegen ${EGGS} Eier mehr.`)
  }

  /** What was done today; yesterday does not count. */
  get saved(): YardSaved {
    const { yard } = this.around.game()
    return yard?.day === this.around.today()
      ? yard
      : { day: this.around.today(), fed: [], milked: [], eggs: [] }
  }

  /** The same, to note down something more. */
  change(): YardSaved {
    return (this.around.game().yard = this.saved)
  }
}
