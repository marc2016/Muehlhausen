import { type GameObjects, Scale, Scene, Scenes, type Textures } from 'phaser'

import { own } from './avatar/own'
import { direction, held, type Keys, walkKeys } from './controls'
import { CLAW } from './dive/craft'
import { Gauge, showLog } from './dive/log'
import { findAt, HOLE, Picture } from './dive/picture'
import { AIR, breathe, newSub, steer, type Sub } from './dive/sub'
import {
  DEEP,
  FINDS,
  GATE,
  isLocked,
  KEY,
  lock,
  PLACES,
  roomAt,
  type RoomName,
  secretAt,
  SECRETS,
  skyAbove,
  START,
  SURFACE,
  VENTS,
  water,
  WIDE,
} from './dive/world'
import type { Action } from './map/hud'
import { sound } from './sound/sound'

export interface Dive {
  winter: boolean
  /** How dark it is outside, from 0 to 1. */
  night: number
  /** Shows the buttons for what can be done. */
  offer(list: Action[]): void
  /** Does what the button with this key does. */
  press(event: KeyboardEvent): void
  /** Shows how it goes, for a while. */
  help(text: string): void
  /** Hides that again. */
  hideHelp(): void
  say(text: string): void
  /** The numbers of all finds so far. */
  found(): readonly number[]
  /** Enters a find in the log; returns how many Taler there are. */
  find(n: number): number
  /** It goes on with the others and with the saved game. */
  goOn(): void
}

/** About so many pixels the picture is wide and high, so that much of the caves is in view. */
const PIXELS = 800
/** So near a large find has to be to be entered, and a small one for the arm, in units. */
const SEEN = 120,
  ARM = 62
/** So far up the view goes, and further on a high screen: the submarine is never above this part of it. */
const SKY = -170,
  HIGHEST = 0.34
/** So long the claw is closed, in seconds. */
const GRIP = 0.5
/** How much faster it goes with all its strength. */
const HASTE = 1.7

const NAMES: Record<RoomName, string> = {
  lake: 'Im See',
  mine: 'Alter Stollen',
  face: 'Kohlenflöz',
  crystals: 'Kristallhöhle',
  mammoth: 'Mammuthöhle',
  ammonite: 'Urmeerhöhle',
  jellies: 'Quallenhalle',
  spring: 'Warme Quelle',
  catfish: 'Höhle des Welses',
  village: 'Versunkenes Dorf',
  railway: 'Alter Tunnel',
  garden: 'Leuchtgarten',
  dripstones: 'Tropfsteinhöhle',
  robbers: 'Räuberhöhle',
  vault: 'Schatzkammer',
}

/** What was explained already, since the page was opened. */
const told = new Set<string>()

/** The dive with the submarine, seen from the side. The map sleeps meanwhile. */
export class DiveScene extends Scene {
  private dive!: Dive
  private sub!: Sub
  private picture!: Picture
  private texture!: Textures.CanvasTexture
  private image!: GameObjects.Image
  private gauge!: Gauge
  private keys!: Keys
  private lamp = true
  /** Seconds until the claw opens again. */
  private grip = 0
  private since = 0
  /** Where the middle of the view is. */
  private middle = { x: 0, y: 0 }
  private closeLog?: () => void
  /** It is being brought back to the surface. */
  private rising = false

  constructor() {
    super('dive')
  }

  create(dive: Dive) {
    this.dive = dive
    this.sub = newSub()
    this.lamp = true
    this.grip = this.since = 0
    this.rising = false
    this.middle = { x: START.x, y: START.y }
    lock(true)
    this.picture = new Picture(dive.winter)
    this.gauge = new Gauge(() => this.openLog())
    this.keys = walkKeys(this.input)
    this.input.keyboard!.on('keydown', dive.press)
    this.resize()
    this.cameras.main.fadeIn(300)
    this.scale.on(Scale.Events.RESIZE, this.resize, this)
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown', dive.press)
      this.scale.off(Scale.Events.RESIZE, this.resize, this)
      this.closeLog?.()
      this.gauge.remove()
      this.image.destroy()
      this.textures.remove('dive')
    })
    sound.effect('splash')
    const touch = matchMedia('(pointer: coarse)').matches
    dive.help(
      `${touch ? 'Der Joystick' : 'Pfeile oder WASD'}: tauchen, ${touch ? 'R2' : 'Umschalt'}: schneller. Unter dem See geht es noch viel weiter.`,
    )
  }

  private resize() {
    const { width, height } = this.scale,
      zoom = Math.max(1, Math.round(Math.sqrt(width * height) / PIXELS)),
      w = Math.ceil(width / zoom),
      h = Math.ceil(height / zoom)
    this.picture.resize(w, h)
    this.image?.destroy()
    if (this.textures.exists('dive')) this.textures.remove('dive')
    this.texture = this.textures.addCanvas('dive', this.picture.canvas)!
    this.image = this.add.image(0, 0, 'dive').setOrigin(0).setScale(zoom)
  }

  update(_time: number, delta: number) {
    const seconds = Math.min(0.1, delta / 1000),
      { sub, dive } = this
    this.since += seconds
    this.grip = Math.max(0, this.grip - seconds)
    let [x, y] = this.rising ? [0, 0] : direction(this.input, this.keys)
    if (this.keys.SHIFT.isDown || held.gas) {
      x *= HASTE
      y *= HASTE
    }
    if (x || y) dive.hideHelp()
    let bump = 0
    for (let left = seconds; left > 0; left -= 1 / 60)
      bump = Math.max(bump, steer(sub, x, y, Math.min(left, 1 / 60), this.free))
    if (bump > 70) sound.effect('clink', 0.5)
    this.breathe(seconds)
    this.discover()
    this.offer()
    this.look(seconds)
    dive.goOn()
    this.gauge.show(this.place(), sub.y, sub.air, dive.found().length)
  }

  /** Where there is water; in winter the ice closes it, except for the hole. */
  private readonly free = (x: number, y: number) => {
    const open = water(x, y)
    if (!this.dive.winter) return open
    const aside = Math.max(0, HOLE - Math.abs(x - START.x))
    return Math.min(open, Math.hypot(aside, y - SURFACE) - 5)
  }

  private look(seconds: number) {
    const { sub, picture, middle, dive } = this,
      { w, h } = picture.view,
      part = 1 - Math.exp(-3 * seconds),
      // On a phone held upright the thumbs are below.
      up = h > w ? 0.44 : 0.5
    middle.x += (sub.x + sub.vx * 0.5 - middle.x) * part
    middle.y += (sub.y + sub.vy * 0.4 - middle.y) * part
    picture.view.x = Math.round(
      Math.max(0, Math.min(WIDE - w, middle.x - w / 2)),
    )
    picture.view.y = Math.round(
      Math.max(
        Math.min(SKY, START.y - h * HIGHEST),
        Math.min(DEEP - h, middle.y - h * up),
      ),
    )
    picture.prepare(4)
    picture.draw({
      sub,
      look: own.look,
      time: this.since,
      seconds,
      lamp: this.lamp,
      grips: this.grip > 0,
      found: dive.found(),
      night: dive.night,
    })
    this.texture.refresh()
  }

  private place() {
    const { x, y } = this.sub
    if (secretAt(x, y) >= 0) return 'Geheime Kammer'
    const one = roomAt(x, y)
    if (one) return NAMES[one.name]
    if (x > 5740 && y < 420) return NAMES.railway
    if (x < 2700 && x > 1100 && y > 400 && y < 980) return NAMES.mine
    return skyAbove(x, y) > 0.3 ? NAMES.lake : 'Im Felsen'
  }

  /** Says something only once. */
  private once(what: string, text: string) {
    if (told.has(what)) return
    told.add(what)
    this.dive.say(text)
  }

  private breathe(seconds: number) {
    const { sub } = this,
      vent = VENTS.some(
        ({ x, y }) =>
          Math.abs(x - sub.x) < 60 && sub.y < y + 10 && sub.y > y - 200,
      ),
      before = sub.air
    if (breathe(sub, seconds, vent) && vent && before < 0.97)
      this.once('vent', 'Luft aus der Erde! Hier füllen sich die Tanks wieder.')
    if (sub.air * AIR < 60 && before * AIR >= 60) {
      this.dive.say(
        'Die Luft wird knapp. Blasen aus dem Boden füllen die Tanks.',
      )
      sound.effect('beep')
    }
    if (sub.air <= 0 && !this.rising)
      this.surface('Die Luft war alle. Das U-Boot ist von selbst aufgetaucht.')
  }

  /** Brings the submarine back to where it began, without a loss. */
  private surface(text: string) {
    if (this.rising) return
    this.rising = true
    sound.effect('bubble')
    const camera = this.cameras.main
    camera.fadeOut(500)
    camera.once('camerafadeoutcomplete', () => {
      Object.assign(this.sub, newSub())
      this.middle = { x: START.x, y: START.y }
      this.rising = false
      camera.fadeIn(500)
      this.dive.say(text)
    })
  }

  /** Large finds are entered when the submarine passes by. */
  private discover() {
    const { sub, dive, since } = this,
      found = dive.found(),
      chamber = secretAt(sub.x, sub.y)
    FINDS.forEach(({ small }, n) => {
      if (small || found.includes(n)) return
      const at = findAt(n, since)
      if (Math.hypot(at.x - sub.x, at.y - 30 - sub.y) < SEEN) this.enter(n)
    })
    if (chamber >= 0)
      this.once(
        `chamber${chamber}`,
        'Eine geheime Kammer! Von außen sieht sie aus wie Fels.',
      )
    if (
      this.lamp &&
      SECRETS.some(({ sign: [x, y] }) => Math.hypot(x - sub.x, y - sub.y) < 200)
    )
      this.once(
        'sign',
        'War da etwas? Manche Zeichen leuchten nur, wenn das Licht aus ist.',
      )
    if (isLocked() && Math.hypot(sub.x - GATE.x, sub.y - GATE.y) < 130) {
      if (found.includes(KEY)) {
        lock(false)
        sound.effect('door')
        dive.say('Der rostige Schlüssel passt! Das Gitter ist offen.')
      } else
        this.once(
          'gate',
          'Ein Gitter mit einem alten Schloss. Irgendwo muss der Schlüssel sein.',
        )
    }
  }

  private enter(n: number) {
    const coins = this.dive.find(n),
      left = FINDS.length - this.dive.found().length
    sound.effect('find')
    this.dive.say(
      `${FINDS[n].name}! Steht jetzt im Fundbuch. +${coins} Taler${left ? '' : '. Das war der letzte Fund!'}`,
    )
  }

  /** The small find that the arm can reach. */
  private get near(): number {
    const { x, y, left } = this.sub,
      found = this.dive.found(),
      u = x + CLAW.x * (left ? -0.6 : 0.6),
      v = y + CLAW.y
    return FINDS.findIndex(
      ({ small }, n) =>
        small &&
        !found.includes(n) &&
        Math.hypot(PLACES[n].x - u, PLACES[n].y - 8 - v) < ARM,
    )
  }

  private offer() {
    const list: Action[] = [
        {
          label: 'Turbo',
          button: 'R2',
          elsewhere: true,
          run: () => {},
        },
      ],
      { sub, near } = this
    if (near >= 0)
      list.push({
        label: 'Greifen',
        key: 'F',
        button: 'A',
        run: () => {
          const n = this.near
          if (n < 0) return
          this.grip = GRIP
          this.picture.burst(PLACES[n].x, PLACES[n].y - 10, 9)
          sound.effect('couple', 0.6)
          this.enter(n)
        },
      })
    list.push({
      label: this.lamp ? 'Licht aus' : 'Licht an',
      key: 'L',
      button: 'R1',
      run: () => {
        this.lamp = !this.lamp
        sound.effect('switch')
      },
    })
    if (Math.abs(sub.x - START.x) < 90 && sub.y < START.y + 34)
      list.push({
        label: 'Aussteigen',
        key: 'E',
        button: 'B',
        run: () => this.goOut(),
      })
    this.dive.offer(list)
  }

  private openLog() {
    this.closeLog?.()
    this.closeLog = showLog(this.dive.found(), () =>
      this.surface('Wieder oben am See.'),
    )
  }

  private goOut() {
    if (this.rising) return
    sound.effect('splash', 0.6)
    this.scene.stop()
    this.scene.wake('map')
  }
}
