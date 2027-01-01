import type { Side } from '../map/player'
import type { Effect } from '../sound/effects'
import { DRINKS, FEED, type Food, isFood } from '../play/pantry'
import { type Catch, CATCHES } from './catches'
import { type Held, numberOf } from './held'

/** The devices in the bag. Messages name them by their place here. */
export const DEVICES = [
  'torch',
  'binoculars',
  'camera',
  'detector',
  'rod',
  'net',
  'kite',
  'sparkler',
  'whistle',
  'shovel',
  'axe',
  'rocket',
  'skateboard',
  'skates',
  'umbrella',
  'bouquet',
  'saw',
  'duck',
  'boat',
  'iceskates',
  'football',
  'scoop',
  'grit',
  'lantern',
  'sled',
  'snowball',
] as const
export type Device = (typeof DEVICES)[number]

export const NAMES: Record<Device, string> = {
  torch: 'Taschenlampe',
  binoculars: 'Fernglas',
  camera: 'Fotoapparat',
  detector: 'Metallsucher',
  rod: 'Angel',
  net: 'Kescher',
  kite: 'Drachen',
  sparkler: 'Wunderkerze',
  whistle: 'Trillerpfeife',
  shovel: 'Schaufel',
  axe: 'Axt',
  rocket: 'Rakete',
  skateboard: 'Skateboard',
  skates: 'Inliner',
  umbrella: 'Regenschirm',
  bouquet: 'Blumenstrauß',
  saw: 'Motorsäge',
  duck: 'Entchen',
  boat: 'Papierboot',
  iceskates: 'Schlittschuhe',
  football: 'Fußball',
  scoop: 'Schneeschippe',
  grit: 'Streueimer',
  lantern: 'Himmels\u00adlaterne',
  sled: 'Schlitten',
  snowball: 'Schneeball',
}

/** What others see of a player's devices. */
export interface GearSeen {
  /** The number of the device in hand. */
  held?: number
  /** Is it in use? */
  on?: true
  /** Is the torch on? */
  lamp?: true
  /** The numbers of the flowers in the bouquet in hand. */
  flowers?: number[]
  /** Which duck, boat or lantern is in hand. */
  toy?: number
}

export interface Place {
  x: number
  y: number
}
export interface Standing extends Place {
  side: Side
}

export interface Saw {
  label(): string
  /** Saws on for so long. False if nothing is left to do here. */
  cut(seconds: number): boolean
  /** The player lets go of the button. */
  release(): void
}

/** What the devices need from the village. */
export interface Surroundings {
  say(text: string, caught?: Catch): void
  sound(effect: Effect, volume?: number): void
  /** Is there open water? */
  water(x: number, y: number): boolean
  /** How far it is to the nearest thing not found yet, or Infinity. */
  find(): number
  /** Takes an insect near this place out of the air. */
  insect(x: number, y: number, reach: number): Catch | null
  winter(): boolean
  /** Does snow lie in the village? */
  snowy(): boolean
  /** Keeps something that was caught. */
  keep(what: Catch): void
  photograph(): void
  /** Stops the traffic around the player. */
  halt(): void
  /** What the shovel or the axe does where the player stands. */
  work(tool: 'shovel' | 'axe'): { label: string; run(): void }
  /** Clears the snow in front of the player, or grits; `first` when the button was just pressed. */
  push(tool: 'scoop' | 'grit', first: boolean): void
  /** What the running saw does where the player stands. */
  saw: Saw
  /** Is the button held that uses the device? */
  holding(): boolean
  /** Is there a treasure right below the player? */
  buried(): boolean
  /** Calls a fish to the float; `near` if it swam close by. */
  lure(at: Place): { what: Catch; near: boolean }
  /** The fish at the hook is caught, or free again. */
  release(caught: boolean): void
  /** Eats what is in hand. */
  eat(food: Food): void
  /** Is there a deer within reach that would like to eat? */
  hungry(): boolean
  /** Gives it the feed in hand, or says where deer are. */
  feed(): void
  /** Is this the player's lucky day? */
  lucky(): boolean
  /** Puts a worm on the hook, if there is one. */
  bait(): boolean
  /** How many rockets are in the bag. */
  rockets(): number
  /** Sends one up from the player's hand. */
  launch(): void
  /** Rides off on what is in the bag. */
  ride(what: 'skateboard' | 'skates' | 'iceskates' | 'sled'): void
  /** The numbers of the flowers in the player's bouquet. */
  bouquet(): number[]
  /** The number of the duck or boat that the player has chosen, or of the next lantern. */
  toy(kind: 'duck' | 'boat' | 'lantern'): number
  /** Puts it on the water in front of the player. */
  float(kind: 'duck' | 'boat', man: Standing): void
  /** Lets the lit lantern go. */
  rise(man: Standing): void
  /** Puts the football down in front of the player. */
  football(man: Standing): void
  /** Does snow lie within reach? */
  snow(): boolean
  /** Throws the snowball that is in hand. */
  toss(): void
}

/** The detector notices things from so many units away: 60 metres. */
export const RANGE = 480
/** So far one sees with the binoculars, and so fast the view moves. */
const SIGHT = 400
const PAN = 260
/** Seconds that a sparkler burns, a swing takes, and a fish stays on the hook. */
const BURN = 30
const SWING = 0.35
const STROKE = 0.4
const BITE = 1.6
/** Seconds that one blows the whistle. */
const BLOW = 0.8
/** Seconds that a piece of food takes. */
const MEAL = 1.6
/** Seconds that a fuse burns, which is also how long others see it. */
const FUSE = 0.8
/** Seconds that it takes to form a snowball. */
const FORM = 0.4
/** With a worm on the hook, only this part of the time passes. */
const BAIT = 0.4
/** On a lucky day they bite so much sooner, and there are no boots. */
const LUCK = 0.5
/** The same where a fish swims next to the float. */
const NEARBY = 0.6
/** How often there is a boot on the hook instead of the fish. */
const BOOTS = 1 / 12

/** The direction in which a side looks. */
export const AHEAD: Record<Side, readonly [number, number]> = {
  0: [0, 1],
  1: [-1, 0],
  2: [1, 0],
  3: [0, -1],
}

/** How far one casts, in the order in which it is tried: beside the figure's head, not behind it. */
const CASTS = [56, 52, 48, 44, 40, 36, 32, 28, 24, 20, 16, 60, 64, 68, 72]

/** Where the float lands: open water in front, up to nine metres away. */
export function castAt(
  water: (x: number, y: number) => boolean,
  { x, y, side }: Standing,
): Place | null {
  const [u, v] = AHEAD[side]
  for (const far of CASTS)
    for (const turn of [0, 0.35, -0.35, 0.7, -0.7]) {
      const a = Math.atan2(v, u) + turn,
        at = { x: x + Math.cos(a) * far, y: y + Math.sin(a) * far }
      if (water(at.x, at.y)) return at
    }
  return null
}

/** Seconds between two beeps of the detector, or Infinity where it is silent. */
export const beepEvery = (far: number) =>
  far > RANGE ? Infinity : 0.12 + 1.2 * (far / RANGE)

/** The device in the player's hand and what it does. */
export class Gear {
  held: Held | null = 'torch'
  lamp = false
  on = false
  /** Where the player looks with the binoculars, seen from the figure. */
  readonly gaze = { x: 0, y: 0 }
  float: Place | null = null
  /** Does a fish pull? */
  biting = false
  private readonly around: Surroundings
  private readonly random: () => number
  /** Seconds until the device does the next thing by itself. */
  private wait = 0
  private stood: Place = { x: 0, y: 0 }
  private near = false
  /** Has the player been told of the treasure below them? */
  private told = false
  private baited = false
  /** Is the snowball to be thrown as soon as it is formed? */
  private eager = false
  /** Does the saw run because its button is held, and not after a click? */
  private gripped = false
  /** What is after the hook. */
  private prey: Catch = 'boot'

  constructor(around: Surroundings, random: () => number = Math.random) {
    this.around = around
    this.random = random
  }

  take(held: Held | null) {
    if (held === this.held) return
    this.stop()
    this.held = held
  }

  /** Empties the hand. A torch that is put away goes out, or nobody could switch it off. */
  putAway() {
    if (this.held === 'torch') this.lamp = false
    this.take(null)
  }

  /** Are the hands free to reach into the snow? A torch that is off is not in the way. */
  get bare() {
    return this.held === null || (this.held === 'torch' && !this.lamp)
  }

  /** What the button says, or null if there is nothing to do. */
  label(dark: boolean): string | null {
    const { around, on, held } = this
    if (held === FEED) return around.hungry() ? 'Füttern' : 'Locken'
    if (held && isFood(held)) return DRINKS.includes(held) ? 'Trinken' : 'Essen'
    switch (held) {
      case 'pumpkins':
        return on ? 'Auspusten' : 'Anzünden'
      case 'torch':
        return this.lamp ? 'Licht aus' : dark ? 'Licht an' : null
      case 'binoculars':
        return on ? 'Absetzen' : 'Fernglas'
      case 'camera':
        return 'Foto'
      case 'detector':
        return on ? 'Sucher aus' : 'Suchen'
      case 'rod':
        return this.biting ? 'Anziehen!' : on ? 'Einholen' : 'Auswerfen'
      case 'net':
        return 'Fangen'
      case 'kite':
        return on ? 'Einholen' : 'Steigen'
      case 'sparkler':
        return on ? 'Löschen' : 'Anzünden'
      case 'lantern':
        return on ? 'Steigen lassen' : 'Anzünden'
      case 'whistle':
        return 'Pfeifen'
      case 'shovel':
      case 'axe':
        return around.work(held).label
      case 'saw':
        return around.saw.label()
      case 'scoop':
        return 'Schippen'
      case 'grit':
        return 'Streuen'
      case 'rocket':
        return `Abfeuern (${around.rockets()})`
      case 'skateboard':
      case 'sled':
        return 'Aufsteigen'
      case 'skates':
      case 'iceskates':
        return 'Anziehen'
      case 'umbrella':
        return on ? 'Zuklappen' : 'Aufspannen'
      case 'duck':
      case 'boat':
        return 'Ins Wasser setzen'
      case 'football':
        return 'Hinlegen'
      case 'snowball':
        return on ? 'Werfen' : 'Formen'
      default:
        return null
    }
  }

  use(man: Standing) {
    const { around, held } = this
    if (held === FEED) {
      if (this.on) return
      this.on = true
      this.wait = STROKE
      around.feed()
      return
    }
    if (held && isFood(held)) {
      if (this.on) return
      this.on = true
      this.wait = MEAL
      around.sound('munch')
      return
    }
    switch (held) {
      case 'pumpkins':
        this.on = !this.on
        around.sound(this.on ? 'light' : 'swish')
        break
      case 'torch':
        this.lamp = !this.lamp
        around.sound('switch')
        break
      case 'camera':
        around.sound('shutter')
        around.photograph()
        break
      case 'rod':
        if (this.on) this.pull()
        else this.cast(man)
        break
      case 'net':
        if (!this.on) this.swing(man)
        break
      case 'whistle':
        if (this.on) break
        this.on = true
        this.wait = BLOW
        around.sound('trill')
        around.halt()
        break
      case 'shovel':
      case 'axe':
        if (this.on) break
        this.on = true
        this.wait = STROKE
        around.work(held).run()
        break
      case 'saw':
        if (this.on) break
        this.on = true
        this.gripped = around.holding()
        break
      case 'scoop':
      case 'grit':
        if (this.on) break
        this.on = true
        this.wait = STROKE
        around.push(held, true)
        break
      case 'rocket':
        if (this.on) break
        if (!around.rockets()) {
          around.say(
            'Du hast keine Raketen mehr. Um Silvester verkauft sie der Dorfladen.',
          )
          break
        }
        this.on = true
        this.wait = FUSE
        around.sound('fuse')
        break
      case 'skateboard':
      case 'skates':
      case 'iceskates':
      case 'sled':
        around.ride(held)
        break
      case 'duck':
      case 'boat':
        around.float(held, man)
        break
      case 'lantern':
        this.on = !this.on
        around.sound(this.on ? 'light' : 'swish')
        if (!this.on) around.rise(man)
        break
      case 'football':
        around.football(man)
        break
      case 'snowball':
        this.handleSnow()
        break
      case 'umbrella':
        this.on = !this.on
        around.sound('swish')
        break
      case 'binoculars':
      case 'kite':
      case 'detector':
      case 'sparkler':
        if (this.on) this.stop()
        else {
          this.on = true
          this.wait = this.held === 'sparkler' ? BURN : 0
          if (this.held === 'sparkler') around.sound('light')
          if (this.held === 'kite') around.sound('swish')
          this.near = true
        }
    }
  }

  /** Puts down what is in use; the torch stays as it is. */
  stop() {
    if (this.float) this.around.release(false)
    this.on = this.biting = this.eager = false
    this.float = null
    this.gaze.x = this.gaze.y = 0
  }

  /** Does the player look through the binoculars and therefore stand still? */
  get looking() {
    return this.on && this.held === 'binoculars'
  }

  /** How fast the player walks with what is in use, compared to otherwise. */
  get drag() {
    return this.on && (this.held === 'scoop' || this.held === 'grit') ? 0.6 : 1
  }

  look(x: number, y: number, seconds: number) {
    const { gaze } = this
    gaze.x += x * PAN * seconds
    gaze.y += y * PAN * seconds
    const far = Math.hypot(gaze.x, gaze.y)
    if (far > SIGHT) {
      gaze.x *= SIGHT / far
      gaze.y *= SIGHT / far
    }
  }

  /** `free` says whether the player is on foot and has a hand free. */
  update(seconds: number, man: Place, free: boolean) {
    if (!this.on) return
    if (!free) return this.stop()
    this.wait -= seconds
    const { held } = this
    if (held === FEED) {
      if (this.wait <= 0) this.on = false
      return
    }
    if (held && isFood(held)) {
      if (this.wait > 0) return
      this.on = false
      return this.around.eat(held)
    }
    if (this.held === 'sparkler' && this.wait <= 0) this.stop()
    if (this.held === 'rocket' && this.wait <= 0) {
      this.on = false
      this.around.launch()
    }
    if (this.held === 'snowball' && this.eager && this.wait <= 0) this.toss()
    if (
      ['net', 'whistle', 'shovel', 'axe'].includes(this.held!) &&
      this.wait <= 0
    )
      this.on = false
    if (this.held === 'saw') this.run(seconds)
    if (this.held === 'scoop' || this.held === 'grit') {
      this.around.push(this.held, false)
      // It stops with the stroke after the button is let go.
      if (this.wait <= 0) {
        this.on = this.around.holding()
        this.wait = STROKE
      }
    }
    if (this.held === 'detector') this.search()
    if (this.held === 'rod') this.fish(man)
  }

  /** What the others are told, or nothing if there is nothing to see. */
  get seen(): GearSeen | undefined {
    const { on, lamp } = this,
      flowers = this.held === 'bouquet' ? this.around.bouquet() : [],
      held = this.held === 'bouquet' && !flowers.length ? null : this.held
    if (!held && !lamp) return undefined
    return {
      ...(held && { held: numberOf(held) }),
      ...(on && { on }),
      ...(lamp && { lamp }),
      ...(flowers.length && { flowers }),
      ...((held === 'duck' || held === 'boat' || held === 'lantern') && {
        toy: this.around.toy(held),
      }),
    }
  }

  /** Forms a snowball, or throws the one that is there. */
  private handleSnow() {
    const { around } = this
    if (this.on) {
      if (this.wait > 0) this.eager = true
      else this.toss()
    } else if (around.snow()) {
      this.on = true
      this.wait = FORM
      around.sound('snow')
    } else
      around.say(
        around.snowy()
          ? 'Hier liegt kein Schnee. Geh ein Stück weiter, zum Beispiel auf eine Wiese.'
          : 'Für einen Schneeball braucht es Schnee. Warte, bis es schneit!',
      )
  }

  private toss() {
    this.on = this.eager = false
    this.around.toss()
  }

  private run(seconds: number) {
    const { around, gripped } = this
    if (gripped ? around.holding() : around.saw.cut(seconds)) {
      if (gripped) around.saw.cut(seconds)
      return
    }
    this.on = false
    around.saw.release()
  }

  private search() {
    const every = beepEvery(this.around.find())
    if (every === Infinity) {
      if (this.near) this.around.say('Hier piept nichts. Such woanders weiter.')
      this.near = false
      return
    }
    this.near = true
    const buried = this.around.buried()
    if (buried && !this.told)
      this.around.say('Hier liegt etwas vergraben. Nimm die Schaufel!')
    this.told = buried
    if (this.wait > 0) {
      this.wait = Math.min(this.wait, every)
      return
    }
    this.around.sound('beep')
    this.wait = every
  }

  private cast(man: Standing) {
    const { around } = this
    this.float = castAt((x, y) => around.water(x, y), man)
    if (!this.float) {
      around.say(
        'Zum Angeln musst du an einem Teich oder Bach stehen und zum Wasser schauen.',
      )
      return
    }
    this.on = true
    this.stood = { x: man.x, y: man.y }
    this.baited = around.bait()
    around.sound('plop')
    this.lure(this.float)
  }

  /** Waits for the next fish, or for a boot. */
  private lure(float: Place) {
    const { what, near } = this.around.lure(float)
    this.prey = what
    this.wait =
      (3 + this.random() * 6) *
      (this.baited ? BAIT : near ? NEARBY : 1) *
      (this.around.lucky() ? LUCK : 1)
  }

  private fish(man: Place) {
    if (Math.hypot(man.x - this.stood.x, man.y - this.stood.y) > 4)
      return this.stop()
    if (this.wait > 0) return
    if (this.biting) {
      this.around.say('Zu langsam, der Fisch ist weg.')
      this.around.release(false)
      this.lure(this.float!)
    } else {
      this.around.sound('splash')
      this.wait = BITE
    }
    this.biting = !this.biting
  }

  private pull() {
    const { around, biting } = this
    if (!biting) return this.stop()
    const boot = this.random() > 1 - BOOTS && !around.lucky(),
      fish = boot ? 'boot' : this.prey
    if (!boot) around.release(true)
    this.stop()
    around.sound('find')
    around.keep(fish)
    around.say(
      fish === 'boot'
        ? 'Ein alter Stiefel! Den nimmst du mit.'
        : `${CATCHES[fish].name} gefangen und in die Tasche gesteckt.`,
      fish,
    )
  }

  private swing({ x, y, side }: Standing) {
    const { around } = this,
      [u, v] = AHEAD[side]
    this.on = true
    this.wait = SWING
    around.sound('swish')
    const caught = around.insect(x + u * 16, y - 14 + v * 14, 24)
    if (caught) {
      around.sound('find')
      around.keep(caught)
      around.say(
        `${CATCHES[caught].name} gefangen und wieder freigelassen.`,
        caught,
      )
    } else if (around.winter())
      around.say('Im Winter fliegen keine Schmetterlinge.')
  }
}
