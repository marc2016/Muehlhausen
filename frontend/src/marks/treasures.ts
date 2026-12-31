import { hash } from '../map/art'
import type { GameMap } from '../map/map'
import { type Game, SLOTS } from '../play/game'
import { besideStreets, type Spot } from '../play/spots'
import type { Thing } from '../play/things'
import { soft } from './soft'

export const TREASURES: Thing[] = [
  {
    name: 'Topf voll Gold',
    pixels: [
      '..yYyyYy..',
      '.yyyYyyyy.',
      'BBBBBBBBBB',
      '.bbBbbbbb.',
      'bbBbbbbbbb',
      'bbBbbbbbbb',
      'bbbbbbbbbb',
      '.bbbbbbbb.',
      '..bbbbbb..',
    ],
  },
  {
    name: 'Silber\u00adlöffel',
    pixels: [
      '.......ss.',
      '......swss',
      '......swsS',
      '......sssS',
      '.....sSS..',
      '....sS....',
      '...sS.....',
      '..sS......',
      '.ssS......',
      '.sS.......',
    ],
  },
  {
    name: 'Taschen\u00aduhr',
    pixels: [
      '....yy....',
      '...y..y...',
      '....YY....',
      '..yyyyyy..',
      '.yywwwwyY.',
      '.ywwSwwwY.',
      '.ywwSSwwY.',
      '.ywwwwwwY.',
      '.yywwwwyY.',
      '..YYYYYY..',
    ],
  },
  {
    name: 'Flaschen\u00adpost',
    pixels: [
      '....BB....',
      '....bb....',
      '....gg....',
      '....gG....',
      '...gwwG...',
      '..gwwwBG..',
      '..gwBwwG..',
      '..gwwwBG..',
      '..gwwwwG..',
      '..GGGGGG..',
    ],
  },
  {
    name: 'Ammonit',
    pixels: [
      '...BBBB...',
      '.BBbbbbBB.',
      '.BbBBBBbB.',
      'BbBbbbbBbB',
      'BbBbBBbBbB',
      'BbBbBbbBbB',
      'BbBbbBBBbB',
      '.BbBbbbbBb',
      '..BbbBBBBb',
      '...BBBbbb.',
    ],
  },
]

const kindOf = (slot: number, dug: number) =>
  Math.floor(hash(slot, dug, 311) * TREASURES.length)

/** What is buried in the village for this player. The place follows from how often each was dug up. */
export class Treasures {
  private readonly places: (dug: number) => Spot | undefined
  private readonly game: () => Game
  private readonly known = new Map<string, Spot | undefined>()

  constructor(map: GameMap, game: () => Game) {
    this.game = game
    this.places = besideStreets(map, 320, 10, 30, (spot) =>
      soft(map, spot.x, spot.y),
    )
  }

  private get dug() {
    return (this.game().treasures ??= Array<number>(SLOTS).fill(0))
  }

  private spot(slot: number) {
    const dug = this.dug[slot],
      key = `${slot},${dug}`
    if (!this.known.has(key))
      this.known.set(key, this.places(slot + dug * SLOTS))
    return this.known.get(key)
  }

  /** Where the treasure with this number lies, and how many lay there before it. */
  at(slot: number): { spot: Spot | undefined; dug: number } {
    return { spot: this.spot(slot), dug: this.dug[slot] }
  }

  nearest({ x, y }: Spot): { slot: number; far: number } {
    let best = { slot: -1, far: Infinity }
    for (let slot = 0; slot < SLOTS; slot++) {
      const spot = this.spot(slot),
        far = spot ? Math.hypot(spot.x - x, spot.y - y) : Infinity
      if (far < best.far) best = { slot, far }
    }
    return best
  }

  dig(slot: number): Thing {
    return TREASURES[kindOf(slot, this.dug[slot]++)]
  }
}

/** How many of each kind the player has dug up. */
export function unearthed({ treasures = [] }: Game): number[] {
  const counts = Array<number>(TREASURES.length).fill(0)
  treasures.forEach((dug, slot) => {
    for (let n = 0; n < Math.min(dug, 1000); n++) counts[kindOf(slot, n)]++
  })
  return counts
}
