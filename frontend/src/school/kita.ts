import { free } from '../map/calendar'
import type { Creature } from '../map/creatures'
import { type GameMap, M } from '../map/map'
import { LITTLE, MINDERS } from './people'
import {
  type Area,
  type Game,
  Outside,
  outdoors,
  type Point,
  type View,
} from './yard'

/** When the children are in the garden, in minutes. Nobody knows the real times. */
const OUTSIDE: readonly [from: number, to: number][] = [
  [9 * 60 + 30, 11 * 60 + 30],
  [14 * 60 + 30, 16 * 60],
]

/** Are the children in the garden now? On weekdays, but not on holidays or after Christmas. */
export function inTheGarden(clock: Date, rain: boolean) {
  const day = clock.getUTCDay(),
    minute = clock.getUTCHours() * 60 + clock.getUTCMinutes()
  return (
    !rain &&
    day !== 6 &&
    !free(clock) &&
    clock.toISOString().slice(5, 10) < '12-24' &&
    OUTSIDE.some(([from, to]) => minute >= from && minute < to)
  )
}

/** The garden within the fence of crayons, in metres. */
const GARDEN: Area = [136, 753, 206.5, 791.5]
/** Does this place, in metres, lie in the garden of the kindergarten? */
export const atKita = (x: number, y: number) =>
  x > GARDEN[0] && x < GARDEN[2] && y > GARDEN[1] && y < GARDEN[3]

/** Where they play, in metres: around the ship, on the lawn and beside the track. */
export const AREAS: readonly Area[] = [
  [138, 771.5, 150.5, 784.5],
  [152, 779, 184.5, 785],
  [187, 782, 201, 790.5],
]
const GAMES: readonly Game[] = ['tag', 'hop', 'talk', 'tag', 'tag']
/** From the door to the terrace */
const WAY: readonly Point[] = [
  [147.5, 768.6],
  [153.3, 770.5],
]
const TERRACE = 779.5
/** So far from the view they are still there, in units. */
const AWAKE = 320

/** The children of the kindergarten in their garden. */
export class KitaGarden {
  /** All who are outside now. */
  out: Creature[] = []
  private all: Outside[] = []
  private readonly map: GameMap
  private readonly random: () => number
  private readonly door: Point | null
  /** Somebody looks at the garden already. */
  private seen = false
  private called = true

  constructor(map: GameMap, random: () => number = Math.random) {
    this.map = map
    this.random = random
    const house = map.world.buildings.find(
      (b) => b.look === 'kita' && b.hall?.front.includes('e'),
    )
    this.door = house ? [house.x + house.w / 2, house.y + house.h + 0.3] : null
  }

  update(seconds: number, clock: Date, rain: boolean, view: View) {
    const { door } = this
    if (!door) return
    const near =
      door[0] * M > view.x - AWAKE - 450 &&
      door[0] * M < view.x + view.w + AWAKE &&
      door[1] * M > view.y - AWAKE - 200 &&
      door[1] * M < view.y + view.h + AWAKE
    if (!near) {
      this.all = []
      this.out = []
      this.seen = false
      this.called = true
      return
    }
    const play = inTheGarden(clock, rain)
    if (play && this.called) {
      // Who comes along later finds them at play.
      this.all = this.children(door, !this.seen || seconds > 5)
      this.called = false
    } else if (!play && !this.called) {
      this.called = true
      for (const one of this.all) {
        one.called = true
        one.way = [
          ...this.terrace(one.x / M, one.y / M),
          ...[...WAY].reverse(),
          door,
        ]
      }
    }
    this.seen = true
    this.all = this.all.filter(({ gone }) => !gone)
    this.out = this.all
  }

  /** The way between a place in the garden and the terrace. */
  private terrace(x: number, y: number): Point[] {
    return x < 151.5
      ? [[151.8, Math.min(y, 775)]]
      : [
          [x, TERRACE + 1],
          [153.3, TERRACE],
        ]
  }

  private children(door: Point, there: boolean) {
    const { season } = this.map
    return [...LITTLE, ...MINDERS].map((look, n) => {
      const minder = n >= LITTLE.length,
        area = AREAS[(minder ? n + 1 : n) % AREAS.length],
        id = 300 + n,
        one = new Outside(
          this.map,
          this.random,
          id,
          outdoors(look, id, season, false),
          minder ? 'watch' : GAMES[n % GAMES.length],
          area,
          door,
          [],
        )
      one.spread()
      if (there) return one
      const goal: Point = [one.x / M, one.y / M]
      one.way = [...WAY, ...this.terrace(...goal).reverse(), goal]
      one.x = door[0] * M
      // They do not all come through the door at once.
      one.y = (door[1] - this.random() * 1.2) * M
      return one
    })
  }
}
