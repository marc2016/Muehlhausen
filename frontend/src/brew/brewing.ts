import type { Canvas } from '../map/art'
import { foodIcon } from '../camp/food'
import type { Action } from '../map/hud'
import type { Game } from '../play/game'
import { FOODS } from '../play/pantry'
import type { Effect } from '../sound/effects'
import {
  type Beer,
  casksAt,
  fill,
  hasRoom,
  hopped,
  type Site,
  tap,
} from './beer'
import { Kettle } from './kettle'
import { chooseBeer, chooseCask, type KettlePanel, kettlePanel } from './panel'

/** What brewing needs from the game. */
export interface Surroundings {
  man: { x: number; y: number }
  game(): Game
  keep(): void
  say(text: string, picture?: Canvas): void
  sound(effect: Effect, volume?: number): void
  /** Is the button held that heats? */
  holding(): boolean
}

const PRAISE = [
  'Ging so, es wird wenig',
  'Gut gebraut',
  'Meisterhaft gebraut',
] as const
/** Seconds between two sounds of the kettle. */
const BUBBLES = 0.5

/** The player at a kettle, by the campfire or in the brewery. */
export class Brewing {
  private readonly around: Surroundings
  private readonly now: () => number
  private work: {
    beer: Beer
    at: Site
    kettle: Kettle
    panel: KettlePanel
    x: number
    y: number
  } | null = null
  private closeDialog?: () => void
  private next = 0
  /** The casks of which the player knows that they are ready. */
  private readonly told = new Set<number>()

  constructor(around: Surroundings, now: () => number = Date.now) {
    this.around = around
    this.now = now
  }

  get busy() {
    return !!this.work
  }

  /** The buttons of the controller while brewing; the panel has its own. */
  actions(): Action[] {
    return [
      {
        label: this.work?.kettle.phase === 'hops' ? 'Hopfen rein' : 'Heizen',
        button: 'A',
        elsewhere: true,
        run: () => {},
      },
      {
        label: 'Abbrechen',
        button: 'B',
        elsewhere: true,
        run: () => this.stop(),
      },
    ]
  }

  /** Lets the player choose a beer. */
  choose(at: Site) {
    const { around } = this
    if (!hasRoom(around.game(), at))
      return around.say(
        at === 'camp'
          ? 'Dein Fass ist noch voll. Zapf es erst leer.'
          : 'Deine drei Fässer sind voll. Zapf erst eins leer.',
      )
    this.closeDialog?.()
    this.closeDialog = chooseBeer(around.game(), at, (beer) =>
      this.start(beer, at),
    )
  }

  start(beer: Beer, at: Site) {
    this.stop()
    const { x, y } = this.around.man
    this.work = {
      beer,
      at,
      x,
      y,
      kettle: new Kettle(hopped(beer)),
      panel: kettlePanel(FOODS[beer], () => this.stop()),
    }
  }

  /** Shows the casks of the player. */
  casks(at: Site) {
    this.closeDialog?.()
    this.closeDialog = chooseCask(
      this.around.game(),
      at,
      this.now(),
      ({ id }) => this.tap(id),
    )
  }

  tap(id: number) {
    const { around } = this,
      brew = tap(around.game(), id, this.now())
    if (!brew) return
    around.keep()
    around.sound('pour')
    around.say(
      `${brew.count} ${FOODS[brew.beer]} gezapft. Sie sind in deiner Tasche.`,
      foodIcon(brew.beer),
    )
  }

  update(seconds: number) {
    this.tell()
    const { work, around } = this
    if (!work) return
    if (Math.hypot(work.x - around.man.x, work.y - around.man.y) > 4)
      return this.stop()
    const { kettle, panel, beer, at } = work
    kettle.update(seconds, around.holding() || panel.holding)
    this.next -= seconds
    if (this.next <= 0) {
      this.next = BUBBLES
      around.sound('bubble', 0.3 + 0.7 * kettle.mark)
    }
    if (kettle.phase !== 'done') return panel.show(kettle)
    this.stop()
    const brew = fill(around.game(), beer, at, kettle.grade, this.now())
    if (!brew) return
    around.keep()
    around.sound('find')
    around.say(
      `${PRAISE[kettle.grade]}! ${brew.count} ${FOODS[beer]} gären jetzt drei Stunden im Fass.`,
      foodIcon(beer),
    )
  }

  /** Says once that a cask is ready. */
  private tell() {
    for (const { id, ready, beer, at } of this.around.game().brews ?? [])
      if (ready <= this.now() && !this.told.has(id)) {
        this.told.add(id)
        this.around.say(
          `Dein ${FOODS[beer]} ist fertig! Das Fass steht ${at === 'camp' ? 'an deinem Zelt' : 'in der Brauerei'}.`,
          foodIcon(beer),
        )
      }
  }

  hasCask(at: Site) {
    return casksAt(this.around.game(), at).length > 0
  }

  stop() {
    this.work?.panel.remove()
    this.work = null
  }

  close() {
    this.stop()
    this.closeDialog?.()
  }
}
