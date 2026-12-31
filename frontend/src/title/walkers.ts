import type { Canvas } from '../map/art'
import { person } from '../map/art'
import {
  cat,
  CATS,
  cow,
  COWS,
  deer,
  dog,
  DOGS,
  horse,
  HORSES,
  mouse,
  MICE,
  sided,
} from '../map/creatures'
import { PEOPLE } from '../map/passers'
import type { Side } from '../map/player'
import { hare, squirrel } from '../map/wildlife'
import type { AnimalName } from './plan'

/** How someone moves: pixels per second, and pixels from one picture to the next. */
const GAIT: Record<AnimalName | 'person', [speed: number, stride: number]> = {
  person: [34, 9],
  dog: [58, 10],
  cat: [36, 9],
  cow: [14, 8],
  horse: [26, 11],
  stag: [24, 10],
  doe: [24, 10],
  fawn: [28, 8],
  hare: [64, 14],
  squirrel: [70, 12],
  mouse: [46, 6],
}
/** How many of a kind look different. */
const KINDS: Partial<Record<AnimalName | 'person', number>> = {
  person: PEOPLE.length,
  dog: DOGS.length,
  cat: CATS.length,
  cow: COWS.length,
  horse: HORSES.length,
  mouse: MICE.length,
  hare: 2,
}
/** So many seconds one may stop. */
const REST = 5

/** Someone who crosses the screen, with a rest here and there. */
export class Walker {
  readonly name: AnimalName | 'person'
  x: number
  /** Where the feet are. */
  y: number
  side: Side
  private readonly which: number
  private readonly speed: number
  private readonly random: () => number
  private way = 0
  private rest = 0
  private next: number

  constructor(
    name: AnimalName | 'person',
    at: { x: number; y: number; side: Side },
    random: () => number = Math.random,
  ) {
    this.name = name
    this.x = at.x
    this.y = at.y
    this.side = at.side
    this.random = random
    this.which = Math.floor(random() * (KINDS[name] ?? 1))
    this.speed = GAIT[name][0] * (0.8 + random() * 0.4)
    this.next = 2 + random() * 8
  }

  update(seconds: number) {
    if (this.rest > 0) {
      this.rest -= seconds
      return
    }
    this.next -= seconds
    if (this.next <= 0) {
      this.rest = 1 + this.random() * REST
      this.next = 4 + this.random() * 10
      this.way = 0
      return
    }
    const far = this.speed * seconds
    this.way += far
    this.x += this.side === 1 ? -far : far
  }

  /** Has it left a screen of this width? */
  out(width: number) {
    return this.side === 1 ? this.x < -60 : this.x > width + 60
  }

  private get still() {
    return this.rest > 0
  }
  private get frame() {
    return this.still ? 0 : Math.floor(this.way / GAIT[this.name][1]) % 4
  }

  /** The same for the same picture. */
  look() {
    return `${this.name}${this.which}${this.side}${this.frame}${this.still}`
  }

  draw(): Canvas {
    const { name, side, frame: f, still, which } = this,
      of = <T>(list: readonly T[]) => list[which]
    switch (name) {
      case 'person':
        // Whoever stops looks at the player.
        return person(of(PEOPLE), still ? 0 : side, f)
      case 'dog':
        return dog(of(DOGS), side, f)
      case 'cat':
        return cat(of(CATS), side, f, still)
      case 'cow':
        return cow(of(COWS), side, f, still)
      case 'horse':
        return horse(of(HORSES), side, f, still)
      case 'mouse':
        return mouse(of(MICE), side, f)
      case 'hare':
        return sided(18, 15, side, (g) =>
          hare(g, still ? (which ? 'up' : 'sit') : f % 2 ? 'long' : 'short'),
        )
      case 'squirrel':
        return sided(14, 12, side, (g) =>
          squirrel(g, still ? 'sit' : f % 2 ? 'run' : 'leap'),
        )
      default:
        return deer(name, side, f, still)
    }
  }
}
