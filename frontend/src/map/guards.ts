import { type Canvas, type Look } from './art'
import { Creature } from './creatures'
import type { GameMap } from './map'
import type { Walker } from './player'
import { pose } from './poses'

export type Role = 'worker' | 'police' | 'forester'

const LOOKS: Record<Role, Look[]> = {
  worker: [
    {
      skin: '#f2b88c',
      hair: '#4a2c1c',
      hl: '#6e4630',
      shirt: '#3f5a94',
      vest: '#f08a20',
      top: 'vest',
      pants: '#3a4a6a',
      shoe: '#5a3420',
      hat: '#ffd24a',
      headgear: 'helmet',
      beard: true,
    },
    {
      skin: '#8a5a3a',
      hair: '#241a1c',
      hl: '#4a3a3c',
      shirt: '#6a5a48',
      vest: '#f08a20',
      top: 'vest',
      pants: '#4a4a52',
      shoe: '#3a2a20',
      hat: '#f4f4ee',
      headgear: 'helmet',
    },
  ],
  police: [
    {
      skin: '#f0b48a',
      hair: '#6e4630',
      hl: '#9a6a48',
      shirt: '#24365f',
      vest: '#e4ea3a',
      top: 'vest',
      pants: '#1f2b4a',
      shoe: '#1c1c24',
      hat: '#2b3f6e',
      headgear: 'peaked',
    },
    {
      skin: '#f6cba6',
      hair: '#c98a3a',
      hl: '#e8b45e',
      shirt: '#24365f',
      vest: '#e4ea3a',
      top: 'vest',
      pants: '#1f2b4a',
      shoe: '#1c1c24',
      hat: '#2b3f6e',
      headgear: 'peaked',
      cut: 'tail',
    },
  ],
  forester: [
    {
      skin: '#e8b08a',
      hair: '#a8402a',
      hl: '#d0644a',
      shirt: '#3f6b3a',
      vest: '#f0702a',
      top: 'vest',
      pants: '#4a5a34',
      shoe: '#3a2a20',
      boots: '#5a3a22',
      gloves: '#c98d4e',
      hat: '#f0702a',
      headgear: 'helmet',
      beard: true,
    },
  ],
}

const WORDS: Record<Role, string[]> = {
  worker: [
    'Hier wird noch gebaut!',
    'Dat dauert noch wat!',
    'Vorsicht, Baustelle!',
    'Bald geht et hier weiter!',
  ],
  police: [
    "Hier geht's gerade nicht durch.",
    'Bitte umdrehen!',
    'Straße gesperrt!',
  ],
  forester: [
    'Der Baum ist umgekippt!',
    'Hier ist erstmal zu!',
    'Erst muss der Baum weg!',
  ],
}
/** They see the player from so far away, in units. */
const SEES = 60
/** Seconds between two words. */
const PAUSE = 9

/** Somebody who stands at a closed street and tells why. */
export class Guard extends Creature {
  override girth = 9
  readonly role: Role
  private readonly wears: Look
  private readonly id: number
  private quiet = 0
  private said = 0

  constructor(
    map: GameMap,
    random: () => number,
    at: { x: number; y: number },
    role: Role,
    id: number,
  ) {
    super(map, random, at.x, at.y)
    this.role = role
    this.id = id % LOOKS[role].length
    this.wears = LOOKS[role][this.id]
  }

  look() {
    return `${this.role}${this.id}${this.side}`
  }
  draw(): Canvas {
    return pose(this.wears, this.side, 0)
  }
  /** They stay where they are, whatever comes along. */
  override update(seconds: number, man: Walker) {
    super.update(seconds, man)
  }
  protected live(seconds: number, man: Walker) {
    this.quiet -= seconds
    if (this.distance(man) > SEES) return
    this.turn(man.x - this.x, man.y - this.y)
    if (this.quiet > 0) return
    const words = WORDS[this.role]
    this.say(words[this.said++ % words.length], 4)
    this.quiet = PAUSE
  }
}
