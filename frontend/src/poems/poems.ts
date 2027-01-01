import { type GameMap, M } from '../map/map'
import type { Spot } from '../play/spots'

export interface Poem {
  title: string
  lines: [string, string, string, string]
}

/** The poems along the way south of the railway in Uelzen, from west to east; written for the game. */
export const POEMS: readonly Poem[] = [
  {
    title: 'Am Gleis',
    lines: [
      'Ein Zug zieht seine Linie',
      'quer durch das weite Feld,',
      'und wer ihm nachsieht, reist schon',
      'ein Stück weit durch die Welt.',
    ],
  },
  {
    title: 'Hellweg',
    lines: [
      'Hier zogen Salz und Händler',
      'den hellen Weg entlang.',
      'Der Wind weiß von den Rädern',
      'und summt noch ihren Klang.',
    ],
  },
  {
    title: 'Lerche',
    lines: [
      'Ein Punkt hoch überm Weizen,',
      'so klein und doch so laut.',
      'Sie hat aus lauter Tönen',
      'ein Haus ins Blau gebaut.',
    ],
  },
  {
    title: 'Pfütze',
    lines: [
      'Der Himmel lag am Boden,',
      'ganz still und blank und klein.',
      'Da kam ein Gummistiefel',
      'und sprang genau hinein.',
    ],
  },
  {
    title: 'Nebel',
    lines: [
      'Am Morgen fehlt die Kirche,',
      'der Hof, der Baum, das Tor.',
      'Um zehn holt sie die Sonne',
      'der Reihe nach hervor.',
    ],
  },
  {
    title: 'Ankommen',
    lines: [
      'Der Weg hört auf zu fragen,',
      'wohin du heute musst.',
      'Die ersten Lichter sagen:',
      'Das hast du längst gewusst.',
    ],
  },
]

/** From so far away a board can be read, in units. */
const REACH = 30

interface Surroundings {
  /** The numbers of the poems that were read. */
  read(): readonly number[]
  add(n: number): void
  /** For having read them all; returns how many Taler there are. */
  pay(): number
  say(text: string): void
  show(poem: Poem, n: number, of: number): void
}

/** Boards with poems. Whoever has read all of them gets Taler, once. */
export class Poems {
  readonly boards: Spot[]
  private readonly around: Surroundings

  constructor(map: Pick<GameMap, 'world'>, around: Surroundings) {
    this.around = around
    this.boards = map.world.things
      .filter(([kind]) => kind === 'poem_board')
      .map(([, x, y]) => ({ x: x * M, y: y * M }))
      .sort((a, b) => a.x - b.x)
      .slice(0, POEMS.length)
  }

  deeds(man: Spot) {
    const n = this.boards.findIndex(
      ({ x, y }) => Math.hypot(x - man.x, y - man.y) < REACH,
    )
    return n < 0 ? [] : [{ label: 'Gedicht lesen', run: () => this.open(n) }]
  }

  private open(n: number) {
    const { around, boards } = this
    around.show(POEMS[n], n, boards.length)
    if (around.read().includes(n)) return
    around.add(n)
    const left = boards.filter((_, i) => !around.read().includes(i)).length
    if (left)
      around.say(
        left === 1
          ? 'Noch ein Gedicht am Poesieweg, dann hast du alle gelesen.'
          : `Noch ${left} Gedichte am Poesieweg.`,
      )
    else
      around.say(
        `Du hast alle Gedichte am Poesieweg gelesen! +${around.pay()} Taler`,
      )
  }
}
