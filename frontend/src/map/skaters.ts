import type { Home } from './animals'
import type { Canvas, Look } from './art'
import { Creature } from './creatures'
import { type GameMap, M } from './map'
import { BOOTS, pose } from './poses'

const LOOKS: Look[] = [
  ['#5fae45', '#fff3dc', '#f2b88c', '#4a2c1c', '#6e4630'],
  ['#c85a8a', '#6a4a9a', '#f6cba6', '#c98a3a', '#e8b45e'],
  ['#3f7fc0', '#d9483a', '#8a5a3a', '#241a1c', '#4a3a3c'],
  ['#e8953a', '#3f5a94', '#f0b48a', '#6e4630', '#9a6a48'],
  ['#7a5ab8', '#ffd24a', '#e8b08a', '#a8402a', '#d0644a'],
].map(([shirt, hat, skin, hair, hl], i) => ({
  skin,
  hair,
  hl,
  shirt,
  hat,
  top: 'puffer',
  headgear: 'beanie',
  scarf: hat,
  gloves: hat,
  pants: ['#3a4a6a', '#4a4a52', '#5a4a3a'][i % 3],
  shoe: BOOTS,
}))

/** Units per second */
const PACE = 62
/** So near to the player they glide around him or her. */
const NEAR = 26

/** Somebody who skates in rounds on the frozen lake. */
class Skater extends Creature {
  override girth = 9
  private readonly home: { x: number; y: number }
  private readonly number: number
  private way: number

  constructor(
    map: GameMap,
    random: () => number,
    home: { x: number; y: number },
    number: number,
  ) {
    const way = (number / LOOKS.length) * Math.PI * 2
    super(map, random, home.x, home.y)
    this.home = home
    this.number = number
    this.way = way
    Object.assign(this, this.at(way))
  }

  private at(way: number) {
    const wide = (13 + this.number * 3) * M
    return {
      x: this.home.x + Math.cos(way) * wide,
      y: this.home.y + Math.sin(way) * wide * 0.5,
    }
  }
  look() {
    return `skater${this.number}${this.side}${this.frame}`
  }
  draw(): Canvas {
    return pose(LOOKS[this.number], this.side, this.frame)
  }
  override allowed(x: number, y: number) {
    return this.map.ice(x, y)
  }
  protected live(seconds: number, man: { x: number; y: number }) {
    const turn = this.number % 2 ? -1 : 1,
      wide = (13 + this.number * 3) * M,
      next = this.at(this.way + (turn * PACE * seconds) / wide)
    // The ice has melted, or somebody stands in the way.
    if (!this.map.ice(this.x, this.y)) this.gone = true
    if (
      Math.hypot(man.x - next.x, man.y - next.y) < NEAR &&
      this.distance(man) > Math.hypot(man.x - next.x, man.y - next.y)
    )
      return
    this.turn(next.x - this.x, next.y - this.y)
    this.x = next.x
    this.y = next.y
    this.way += (turn * PACE * seconds) / wide
    // Long strides
    this.step += seconds * 2.2
  }
}

/** In winter some villagers skate near the jetty, as long as it is light. */
export function skaters(map: GameMap): Home[] {
  return (map.world.jetties ?? []).slice(0, 1).map(([x, y, , long]) => {
    const home = { x: (x + 34) * M, y: (y + long + 18) * M }
    return {
      ...home,
      always: true,
      changes: true,
      make: (random) =>
        map.ice(home.x, home.y) && !map.dark
          ? LOOKS.map((_, i) => new Skater(map, random, home, i))
          : [],
    }
  })
}
