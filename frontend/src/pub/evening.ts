import type { GameObjects } from 'phaser'

import type { Cellar, Stage } from '../brew/taproom'
import { FEET } from '../gear/look'
import { type Canvas, type Look, person } from '../map/art'
import { bubble } from '../map/creatures'
import { EDGE } from '../map/furniture'
import type { Action } from '../map/hud'
import { WALL } from '../map/interior'
import { height, type Walker } from '../map/player'
import { pose } from '../map/poses'
import { FOUL, Pub } from '../map/pub'
import {
  arrow,
  ball,
  fallen,
  flames,
  glow,
  pin,
  pubShell,
  strength,
} from '../map/pubArt'
import { tavernaShell } from '../map/tavernaArt'
import { DRINKS } from '../play/pantry'
import type { Effect } from '../sound/effects'
import { Bowling, comment } from './bowling'
import { type Guest, guestsAt } from './guests'

/** The landlord behind the bar. */
const HOST: Look = {
  skin: '#e8b08a',
  hair: '#6a4a34',
  hl: '#8a6448',
  shirt: '#fff8ea',
  pants: '#2f3a4a',
  shoe: '#2a2420',
  apron: true,
  beard: true,
}
/** The cook of the restaurant, an invented person. */
const COOK: Look = {
  skin: '#d9a070',
  hair: '#2a2224',
  hl: '#4a4044',
  shirt: '#2f6ab0',
  pants: '#2f3a4a',
  shoe: '#2a2420',
  apron: true,
  cut: 'bun',
}
/** From so near somebody says something. */
const TALK = 30
/** Others see by this offset who is in the cellar. */
const BELOW = 1000
/** More than anything in the room. */
const ABOVE = 1e5

export interface Around {
  /** Is it the Greek restaurant? */
  greek?: boolean
  cellar: Cellar
  stage: Stage
  man: Walker
  /** The time in the village, in the UTC fields. */
  clock: Date
  night: boolean
  /** Opens the list of drinks and food, or closes it. */
  order(): void
  /** Closes the list. */
  leaveBar(): void
  tell(text: string): void
  sound(effect: Effect, volume?: number): void
}

/** What happens in the pub: the guests, the bar, the other players and the bowling alley. */
export class Evening {
  readonly pubs: readonly [Pub, Pub]
  pub: Pub
  private readonly around: Around
  /** The pictures of the storey that is seen. */
  private shown: GameObjects.Image[] = []
  private readonly others = new Map<number, GameObjects.Image>()
  private guests: { guest: Guest; words: GameObjects.Image }[] = []
  private hostSays?: GameObjects.Image
  private fire?: GameObjects.Image
  private game?: Bowling
  /** The ball, the pins, the marks of the aim and the strength. */
  private play: GameObjects.Image[] = []
  /** The direction was held when the game began. */
  private settling = false
  /** Whoever comes out of the stairs has to let go before taking them again. */
  private arrived = false
  private told = ''

  constructor(around: Around) {
    this.around = around
    this.pubs = [new Pub(0, around.greek), new Pub(-1)]
    this.pub = this.pubs[0]
    const { man } = around
    around.cellar.enter(this.place(man))
    this.furnish()
  }

  /** The player as the others see them; the cellar lies beside the pub. */
  private place(man: Walker): Walker {
    const shift = () => (this.pub.level ? BELOW : 0)
    return {
      get x() {
        return man.x + shift()
      },
      get y() {
        return man.y
      },
      get side() {
        return man.side
      },
      get step() {
        return man.step
      },
      get air() {
        return man.air
      },
    }
  }

  /** The other players on this storey. */
  private company() {
    const shift = this.pub.level ? BELOW : 0
    return this.around.cellar
      .company()
      .map((one) => ({ ...one, x: one.x - shift }))
      .filter(({ x }) => x > -50 && x < BELOW / 2)
  }

  private draw(key: string, draw: () => Canvas) {
    return this.around.stage.once(`pub${key}`, draw)
  }

  private put(c: Canvas, x: number, y: number, depth: number) {
    const image = this.around.stage.show(c, x, y, depth)
    this.shown.push(image)
    return image
  }

  /** Shows the storey on which the player is. */
  private furnish() {
    const { pub, around } = this,
      { level } = pub
    for (const image of this.shown) image.destroy()
    this.shown = []
    this.hostSays = this.fire = undefined
    const { greek } = pub,
      // The pictures of both houses have names of their own.
      name = greek ? 'greek' : `${level}`
    this.put(
      this.draw(`shell${name}`, () =>
        (greek ? tavernaShell : pubShell)(pub, around.night),
      ),
      -EDGE,
      -EDGE - WALL,
      -1,
    )
    pub.stands.forEach((stand, n) => {
      const c = this.draw(`stand${name}${n}`, stand.draw)
      this.put(c, stand.x, stand.y - c.h + 1, stand.y)
    })
    this.put(
      this.draw(`glow${level}`, () => glow(pub)),
      0,
      -WALL,
      1e4,
    )
    this.guests = guestsAt(pub.seats, around.clock, greek ? 2 : -level).map(
      (guest) => {
        const { seat, look, words } = guest,
          c = person(look, seat.side, 0, seat.sits),
          said = this.draw(words, () => bubble(words))
        this.put(c, seat.x - c.w / 2, seat.y + 1 - c.h, seat.depth ?? seat.y)
        return {
          guest,
          words: this.put(
            said,
            seat.x - said.w / 2,
            seat.y - c.h - said.h,
            ABOVE,
          ).setVisible(false),
        }
      },
    )
    if (level) return
    const host = pose(greek ? COOK : HOST, 0, 0),
      { x, y } = pub.host,
      said = this.draw(`host${name}`, () =>
        bubble(greek ? 'Kaliméra! Hunger?' : 'Was darf es sein?'),
      )
    this.put(host, x - host.w / 2, y + 1 - host.h, y)
    this.hostSays = this.put(
      said,
      x - said.w / 2,
      y - host.h - said.h,
      ABOVE,
    ).setVisible(false)
    if (greek) return
    this.fire = this.put(
      this.draw('fire0', () => flames(0)),
      53,
      -5,
      14.1,
    )
  }

  /** What can be done where the player stands; the first is on the key E. */
  private actions(): Action[] {
    const { pub, game, around } = this,
      { man, cellar } = around,
      list: Action[] = []
    if (game) {
      const press = { aim: 'Zielen', strength: 'Los!' }[game.stage as 'aim']
      if (press)
        list.push({ label: press, button: 'A', run: () => this.press() })
      list.push({
        label: 'Aufhören',
        button: 'R1',
        run: () => this.stop(),
      })
      return list
    }
    const spot = pub.reach(man.x, man.y)
    if (spot === 'bar')
      list.push({ label: 'Bestellen', button: 'A', run: around.order })
    else if (spot === 'lane')
      list.push({ label: 'Kegeln', button: 'A', run: () => this.start() })
    const snack = cellar.snack()
    if (snack)
      list.push({
        label: DRINKS.includes(snack) ? 'Trinken' : 'Essen',
        key: 'T',
        button: 'L2',
        run: () => cellar.drink(),
      })
    return list
  }

  /** The actions if they have changed since the last call. */
  news(): Action[] | null {
    const list = this.actions(),
      told = list.map(({ label, button }) => label + button).join()
    if (told === this.told) return null
    // Whoever walks away from the bar closes the list.
    if (this.told.startsWith('Bestellen') && !told.startsWith('Bestellen'))
      this.around.leaveBar()
    this.told = told
    return list
  }

  private start() {
    const { man, tell } = this.around,
      alley = this.pub.alleyAt(man.x)
    if (!alley) return
    this.game = new Bowling(alley)
    this.settling = true
    Object.assign(man, { x: alley.x, y: FOUL + 8, side: 3, step: 0, air: 0 })
    tell(
      'Kegeln: Erst im richtigen Moment die Richtung wählen, dann die Stärke. Loslaufen beendet das Spiel.',
    )
  }

  private stop() {
    this.game = undefined
    for (const image of this.play) image.destroy()
    this.play = []
  }

  /** Is the player bowling? */
  get playing(): boolean {
    return !!this.game
  }

  /** Is a game going on, in which the button or a jump throws the ball? */
  press(): boolean {
    const { game, around } = this
    if (!game) return false
    const before = game.stage
    game.press()
    // The help lies over the pins on a small phone.
    around.tell('')
    if (before === 'aim') around.sound('tick')
    else if (before === 'strength') around.sound('land')
    return true
  }

  /**
   * Goes on for some seconds, `time` of them since the player came in, while the player
   * pushes in a direction. Returns whether they stay where they are.
   */
  update(seconds: number, time: number, x: number, y: number): boolean {
    const { around, pub, fire } = this,
      { man, stage, cellar } = around
    cellar.update(seconds)
    if (fire) {
      const step = Math.floor(time * 7) % 3,
        c = this.draw(`fire${step}`, () => flames(step))
      stage.change(fire, c, 53, -5, 14.1)
    }
    let nearest = TALK,
      speaker: GameObjects.Image | undefined
    for (const { guest, words } of this.guests) {
      words.setVisible(false)
      const far = Math.hypot(guest.seat.x - man.x, guest.seat.y - man.y)
      if (far < nearest) [nearest, speaker] = [far, words]
    }
    const atBar = pub.reach(man.x, man.y) === 'bar'
    this.hostSays?.setVisible(atBar)
    if (!this.game && !atBar) speaker?.setVisible(true)
    this.meet()
    if (!this.game) return false

    const still = Math.hypot(x, y) < 0.15
    if (still) this.settling = false
    else if (!this.settling) {
      this.stop()
      return false
    }
    this.bowl(this.game, seconds)
    return true
  }

  private bowl(game: Bowling, seconds: number) {
    const { hits, scored } = game.update(seconds),
      { sound, tell } = this.around
    if (hits) sound('clatter', Math.min(1, 0.35 + hits * 0.15))
    if (scored !== undefined) {
      tell(comment(game))
      if (scored === 9) sound('cheer')
    }
    if (game.stage === 'over') this.stop()
    else this.drawGame(game)
  }

  private drawGame(game: Bowling) {
    const { stage, man } = this.around,
      { alley, ball: rolling, pins, aim } = game,
      things: [c: Canvas, x: number, y: number, depth: number][] = []
    for (const p of pins) {
      const c = p.down
        ? this.draw(p.vx < 0 ? 'left' : 'right', () => fallen(p.vx < 0))
        : this.draw('pin', pin)
      things.push([c, alley.x + p.x - c.w / 2, p.y + 1 - c.h, p.y])
    }
    if (rolling.y > 0) {
      const turn = ((Math.floor(rolling.y / 5) % 4) + 4) % 4,
        c = this.draw(`ball${turn}`, () => ball(turn))
      things.push([
        c,
        alley.x + rolling.x - c.w / 2,
        rolling.y + 3 - c.h,
        rolling.y,
      ])
    }
    if (game.stage === 'aim' || game.stage === 'strength')
      for (let i = 1; i < 6; i++) {
        const c = this.draw('arrow', arrow),
          far = i * 11 + 3
        things.push([
          c,
          alley.x + Math.sin(aim) * far - c.w / 2,
          FOUL - 6 - Math.cos(aim) * far,
          0.5,
        ])
      }
    if (game.stage === 'strength') {
      const step = Math.round(game.strength * 20),
        c = this.draw(`strength${step}`, () => strength(step / 20))
      things.push([c, man.x - c.w / 2, man.y + 4, ABOVE])
    }
    things.forEach((thing, n) => {
      const image = (this.play[n] ??= stage.show(...thing))
      stage.change(image, ...thing)
      image.setVisible(true)
    })
    for (const image of this.play.slice(things.length)) image.setVisible(false)
  }

  /** Shows the other players. */
  private meet() {
    const { cellar, stage } = this.around,
      gone = new Set(this.others.keys())
    for (const one of this.company()) {
      gone.delete(one.id)
      const c = cellar.figure(one.look, one, one.gear)
      let image = this.others.get(one.id)
      if (!image) this.others.set(one.id, (image = stage.show(c, 0, 0, 0)))
      stage.change(
        image,
        c,
        one.x - c.w / 2,
        one.y + 1 - Math.min(c.h, FEET) - height(one),
        one.y,
      )
    }
    for (const id of gone) {
      this.others.get(id)!.destroy()
      this.others.delete(id)
    }
  }

  /** Goes up or down if the player has walked into the stairs. Returns whether they did. */
  useStairs(push: number): boolean {
    const { man, tell } = this.around
    if (this.arrived) {
      man.y = Math.max(man.y, this.pub.landing)
      if (push > -0.3) this.arrived = false
      return false
    }
    if (push > -0.3 || !this.pub.onStairs(man.x, man.y - 3)) return false
    this.pub = this.pubs[this.pub.level ? 0 : 1]
    Object.assign(man, {
      x: this.pub.stairs,
      y: this.pub.landing,
      side: 0,
      step: 0,
      air: 0,
    })
    this.arrived = true
    this.furnish()
    tell(
      this.pub.level
        ? 'Im Keller: Stell dich an eine der beiden Bahnen zum Kegeln.'
        : 'Kneipe',
    )
    return true
  }

  /** Everybody in the room, for their names. */
  everybody() {
    const { man } = this.around
    return [{ id: 'own' as const, x: man.x, y: man.y }, ...this.company()]
  }

  close() {
    this.around.leaveBar()
    this.around.cellar.enter(null)
  }
}
