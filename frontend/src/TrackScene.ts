import { type GameObjects, Scale, Scene, Scenes } from 'phaser'

import { own } from './avatar/own'
import { direction, held, type Keys, walkKeys } from './controls'
import type { Canvas } from './map/art'
import { Glide } from './map/glide'
import { IceWalk } from './map/icewalk'
import type { Action } from './map/hud'
import { type GameMap, type Item, M } from './map/map'
import type { Piece } from './map/paint'
import { spanOf } from './map/paint'
import { Painter } from './map/painter'
import { fall, height, jump, jumping, type Walker } from './map/player'
import { pose } from './map/poses'
import { reduce } from './map/reduce'
import { depthAt, SLOW, swimmer } from './map/swim'
import { TextureStore } from './map/textures'
import { PX, type Zoom, zooms } from './map/zoom'
import { pedalled, steer } from './pad/steer'
import { pixelRatio } from './screen'
import { Ears } from './sound/ears'
import { sound } from './sound/sound'
import { FONT } from './TitleScene'
import { Hatch } from './track/hatch'
import { layOut, type Lot, type Place } from './track/lot'
import { trackMap } from './track/map'
import { paintRink, paintSnow } from './track/paint'
import { showVehicles, Sign } from './track/panel'
import { controlsOf, COUPLING, verbFor } from './vehicles/buttons'
import { Fleet } from './vehicles/fleet'
import { type Kind, KINDS } from './vehicles/kinds'
import type { Vehicle } from './vehicles/parked'

/** What the village does for whoever is on the test ground. */
export interface Trial {
  /** Shows the buttons for what can be done; `driving` also needs pedals. */
  offer(list: Action[], driving: boolean): void
  /** Does what the button with this key does, if there is one. */
  press(event: KeyboardEvent): boolean
  help(text: string): void
  hideHelp(): void
  say(text: string): void
  /** Which of the zoom buttons still lead further. */
  zoom(nearer: boolean, further: boolean): void
  /** It goes on with the others and with the saved game. */
  goOn(): void
}

interface Shown {
  canvas: Canvas
  image: GameObjects.Image
}

/** Sprinting is so much faster than walking. */
const HASTE = 1.8
/** The view is centred so far above the feet, in units. */
const RISE = 12
/** So far around the view things are shown, in units. */
const AROUND = 60
/** So many milliseconds of each frame go into pictures that are missing. */
const BUDGET = 8
const LATE = 2000
/** Here it is always a summer day. */
const SUMMER = { season: 'sommer', night: 0 } as const

/** The test ground with every vehicle of the game. The map sleeps meanwhile. */
export class TrackScene extends Scene {
  private trial!: Trial
  private lot!: Lot
  private map!: GameMap
  private painter!: Painter
  private store!: TextureStore
  private fleet!: Fleet
  private ears!: Ears
  private sign!: Sign
  private hatch!: Hatch
  private man!: Walker
  private figure!: Shown
  private keys!: Keys
  private glow!: GameObjects.Graphics
  private view = { x: 0, y: 0, w: 0, h: 0 }
  private steps: Zoom[] = []
  private step = 0
  private glide = new Glide()
  private names = new Map<Vehicle, string>()
  private readonly laid = new Map<string, Shown & { piece: Piece }>()
  private readonly things = new Map<object, Shown>()
  private closeList?: () => void
  /** The ground is not drawn yet since then. */
  private hidden?: number

  constructor() {
    super('track')
  }

  create(trial: Trial) {
    this.trial = trial
    const lot = (this.lot = layOut()),
      map = (this.map = trackMap(lot)),
      places = lot.rows.flatMap((row) => row.places)
    this.names = new Map(places.map(({ vehicle, name }) => [vehicle, name]))
    this.laid.clear()
    this.things.clear()
    this.step = 0
    this.glide = new Glide()
    this.store = new TextureStore(this.textures)
    this.painter = new Painter(map, lot.world, map.images, false)
    this.fleet = new Fleet(
      this,
      this.store,
      map,
      lot.world,
      places.map(({ vehicle }) => vehicle),
    )
    this.fleet.wind = 0.6
    this.hatch = new Hatch(lot.hatch, false)
    this.man = { x: lot.hatch.x, y: lot.hatch.y + 4, side: 0, step: 0 }
    this.fleet.warm(this.man.x, this.man.y)
    this.figure = this.show(this.picture(), 0, 0)
    this.paintGround()
    this.glow = this.add.graphics().setDepth(2e6)
    this.ears = new Ears(sound, map)
    this.sign = new Sign(places.length, () => this.openList())
    this.keys = walkKeys(this.input)
    this.input.addPointer(1)
    this.input.keyboard!.on('keydown', this.doKey, this)
    this.input.on('wheel', this.zoomWheel, this)
    this.scale.on(Scale.Events.RESIZE, this.resize, this)
    this.events.once(Scenes.Events.SHUTDOWN, this.close, this)
    this.hidden = performance.now()
    // Far out the land around it is seen, too.
    this.cameras.main.setVisible(false).setBackgroundColor('#3c6b32')
    this.resize()
    trial.help(
      `Hier steht jedes Fahrzeug aus dem Spiel. Probier alles aus! „Fahrzeuge“ bringt dich direkt hin und auch zurück ins Dorf.`,
    )
  }

  /** What lies on the ground and never changes: ice, snow and the names of the rows. */
  private paintGround() {
    const { rink, slope, rows } = this.lot,
      lay = (canvas: Canvas, x: number, y: number) =>
        this.add
          .image(x * PX, y * PX, this.store.take(canvas))
          .setOrigin(0)
          .setDepth(-0.9)
    lay(paintRink(rink), rink.x, rink.y)
    lay(paintSnow(slope, this.map), slope.x, slope.y)
    for (const { title, sign } of rows)
      this.add
        .text(sign.x * PX, sign.y * PX, title, {
          fontFamily: FONT,
          fontSize: 16,
          color: '#f4efe0',
          stroke: '#4a464e',
          strokeThickness: 4,
        })
        .setDepth(-0.85)
  }

  update(_time: number, delta: number) {
    const seconds = Math.min(0.1, delta / 1000),
      { fleet, man, trial } = this,
      [x, y] = direction(this.input, this.keys)
    if (
      pedalled(fleet, this.keys)
        ? held.gas || held.brake
        : x || y || (fleet.driven && held.gas)
    )
      trial.hideHelp()
    const swims = this.swimming,
      pace =
        (this.keys.SHIFT.isDown || held.gas ? HASTE : 1) * (swims ? SLOW : 1)
    // Small steps, so that a slow frame does not carry anyone through a fence.
    for (let left = seconds; left > 0; left -= 1 / 60)
      this.move(x, y, Math.min(left, 1 / 60), pace)
    if (!swims && this.swimming) sound.effect('splash', 0.8)
    fleet.tick(seconds)
    this.widen(seconds)
    this.follow()
    this.drawGround()
    this.drawThings()
    this.drawFigure()
    fleet.wear(own.look)
    fleet.draw(this.view, this.coarse, this.hidden !== undefined)
    this.drawLights()
    this.offer()
    const beside = fleet.driven ?? fleet.near(man)
    this.sign.show((beside && this.names.get(beside)) ?? 'Alle Fahrzeuge')
    this.ears.update(
      seconds,
      man,
      { driven: fleet.driven, jumping: fleet.jumping, along: false },
      [],
      SUMMER,
    )
    trial.goOn()
  }

  private readonly iceWalk = new IceWalk()

  private move(x: number, y: number, seconds: number, pace: number) {
    const { fleet, man } = this
    fall(man, seconds)
    if (!fleet.driven) {
      const icy = this.map.ice(man.x, man.y)
      return this.iceWalk.walk(fleet.afoot, icy, man, x, y, seconds, pace)
    }
    this.iceWalk.stop()
    steer(fleet, this.keys, x, y, seconds)
    if (fleet.leave(man)) return
    ;({ x: man.x, y: man.y } = fleet.driven)
  }

  private get swimming() {
    return !this.fleet.driven && this.map.swimmable(this.man.x, this.man.y)
  }

  private offer() {
    const { fleet, man } = this,
      { driven, coupling } = fleet,
      list: Action[] = []
    if (coupling)
      list.push({
        label: COUPLING[coupling],
        key: 'F',
        button: 'L1',
        run: () => {
          sound.effect('couple')
          fleet.couple()
        },
      })
    list.push(
      ...controlsOf(fleet, {
        lever: () => {
          if (fleet.pullLever()) sound.effect('couple')
        },
        horn: () => this.ears.horn(fleet.driven),
        jump: () => this.leap(),
      }),
    )
    const near = driven ?? fleet.near(man)
    if (driven) {
      if (!fleet.flying)
        list.push({
          label: verbFor(fleet, driven),
          key: 'E',
          button: 'B',
          run: () => this.getOut(),
        })
    } else {
      if (!this.swimming)
        list.push({
          label: 'Springen',
          button: 'B',
          elsewhere: true,
          run: () => this.leap(),
        })
      list.push({
        label: 'Sprinten',
        button: 'R2',
        elsewhere: true,
        run: () => {},
      })
      if (near)
        list.push({
          label: verbFor(fleet, near),
          key: 'E',
          button: 'A',
          run: () => this.getIn(near),
        })
      if (this.hatch.near(man))
        list.push({
          label: 'Zurück',
          button: 'L1',
          run: () => this.goBack(),
        })
    }
    // The stick alone flies a helicopter, and leads what is pushed.
    const kind: Kind | null = driven && KINDS[driven.kind]
    this.trial.offer(
      list,
      !!kind && !kind.flies && !kind.pushed && !kind.walked,
    )
  }

  private getIn(v: Vehicle) {
    const { fleet, man } = this
    fleet.enter(v)
    man.air = 0
    ;({ x: man.x, y: man.y } = v)
    sound.effect('carDoor', 0.4)
    this.trial.help(this.hint(v))
  }

  private hint(v: Vehicle) {
    const touch = matchMedia('(pointer: coarse)').matches,
      { size, flies, pushed, walked, boat }: Kind = KINDS[v.kind],
      name = this.names.get(v)
    if (flies)
      return `${name}: erst abheben, dann ${touch ? 'mit dem Joystick' : 'mit Pfeiltasten oder WASD'} fliegen. Aussteigen geht am Boden.`
    const how =
      pushed || walked || size.light
        ? touch
          ? 'Joystick zum Lenken.'
          : 'Pfeiltasten oder WASD.'
        : touch
          ? 'Joystick zum Lenken, R2: Gas, R1: bremsen und zurück.'
          : 'Pfeiltasten oder WASD, Gegenrichtung: bremsen und zurück.'
    return `${name}: ${how}${
      boat
        ? ' Aussteigen am Ufer.'
        : size.hitch
          ? ' Anhänger: rückwärts heranfahren.'
          : ''
    }`
  }

  private getOut() {
    if (this.fleet.adrift)
      this.trial.say('Hier ist kein Land. Fahr ans Ufer, um auszusteigen.')
    else this.fleet.stop()
  }

  private leap() {
    const { fleet } = this
    if (fleet.flight) fleet.lift()
    else if (fleet.driven) fleet.jump()
    else if (!this.swimming) jump(this.man)
  }

  private doKey(event: KeyboardEvent) {
    if (event.key === ' ') {
      if (!event.repeat) this.leap()
      return
    }
    if (this.trial.press(event) || event.repeat) return
    // In the air there is no button for it: the helicopter lands first.
    if (event.key.toLowerCase() === 'e' && this.fleet.flying) this.fleet.stop()
    if (event.ctrlKey || event.metaKey) return
    if (event.key === '+' || event.key === '=') this.zoom(-1)
    if (event.key === '-') this.zoom(1)
  }

  private openList() {
    this.closeList?.()
    this.closeList = showVehicles(this.lot.rows, {
      go: (to) => this.goTo(to),
      tidy: () => this.scene.restart(this.trial),
      leave: () => this.goBack(),
    })
  }

  /** Puts the player beside a vehicle, wherever it is now. */
  private goTo({ vehicle }: Place) {
    const { fleet } = this
    if (fleet.driven === vehicle) return
    fleet.abandon()
    const at = fleet.beside(vehicle) ?? vehicle
    Object.assign(this.man, { x: at.x, y: at.y, side: 0, step: 0, air: 0 })
    this.input.keyboard?.resetKeys()
    this.hide()
  }

  private goBack() {
    sound.effect('door')
    this.scene.stop()
    this.scene.wake('map')
  }

  /** Nothing is seen until the ground around the player is drawn. */
  private hide() {
    this.hidden = performance.now()
    this.cameras.main.setVisible(false)
  }

  private get coarse() {
    return this.steps[this.step].coarse
  }

  private resize() {
    const { width, height } = this.scale
    this.steps = zooms(width, height, pixelRatio())
    this.zoom(0)
  }

  /** Goes so many steps out, or in if negative. */
  zoom(by: number) {
    const last = this.steps.length - 1
    this.step = Math.max(0, Math.min(last, this.step + by))
    this.widen(0)
    this.trial.zoom(this.step > 0, this.step < last)
  }

  private zoomWheel(_p: unknown, _o: unknown, _dx: number, dy: number) {
    if (Math.abs(dy) >= 40) this.zoom(Math.sign(dy))
  }

  /** Shows more around a fast vehicle than the chosen step does. */
  private widen(seconds: number) {
    const { glide, steps, view } = this,
      { width, height } = this.scale,
      { coarse, size } = steps[this.step],
      furthest = steps.at(-1)!,
      most = (size / coarse) * (furthest.coarse / furthest.size)
    glide.update(seconds, this.fleet.driven?.speed ?? 0, most)
    const zoom = size / coarse / glide.wide
    this.cameras.main.setOrigin(0, 0).setZoom(zoom)
    view.w = width / zoom / PX
    view.h = height / zoom / PX
    this.store.smooth(glide.wide > 1)
  }

  private follow() {
    const { view, man, map } = this,
      at = (middle: number, seen: number, most: number) =>
        seen > most
          ? (most - seen) / 2
          : Math.max(
              0,
              Math.min(most - seen, this.snap(middle) / PX - seen / 2),
            )
    view.x = at(man.x, view.w, map.W * M)
    view.y = at(man.y - RISE, view.h, map.H * M)
    this.cameras.main.setScroll(view.x * PX, view.y * PX)
  }

  /** The nearest whole pixel of the picture, in pixels of the art. */
  private snap(units: number) {
    return Math.floor((units * PX) / this.coarse) * this.coarse
  }

  private show(canvas: Canvas, x: number, y: number): Shown {
    return {
      canvas,
      image: this.add
        .image(x * PX, y * PX, ...this.store.share(canvas))
        .setOrigin(0),
    }
  }

  private put(shown: Shown, { c, x, y, base }: Omit<Item, 'id'>) {
    const { coarse } = this,
      small = reduce(c, coarse)
    if (small !== shown.canvas) {
      shown.image.setTexture(...this.store.share(small))
      this.store.release(shown.canvas)
      shown.canvas = small
    }
    shown.image
      .setScale(coarse)
      .setPosition(this.snap(x), this.snap(y))
      .setDepth(base)
  }

  private remove({ canvas, image }: Shown) {
    image.destroy()
    this.store.release(canvas)
  }

  private drawGround() {
    const { view, map, painter, laid, coarse } = this,
      span = spanOf(coarse),
      missing: Piece[] = [],
      wanted = new Set<string>()
    for (
      let v = Math.max(0, Math.floor(view.y / span));
      v * span < Math.min(map.H * M, view.y + view.h);
      v++
    )
      for (
        let u = Math.max(0, Math.floor(view.x / span));
        u * span < Math.min(map.W * M, view.x + view.w);
        u++
      ) {
        const piece: Piece = { layer: 'ground', u, v, coarse },
          name = painter.name(piece)
        wanted.add(name)
        if (laid.has(name)) continue
        const canvas = painter.get(piece)
        if (!canvas) {
          missing.push(piece)
          continue
        }
        const image = this.add
          .image(u * span * PX, v * span * PX, this.store.take(canvas))
          .setOrigin(0)
          .setScale((canvas.w * PX) / canvas.width)
          .setDepth(-1)
        laid.set(name, { canvas, image, piece })
      }
    painter.want(missing)
    for (const [name, shown] of laid) {
      if (wanted.has(name)) continue
      // Those of another step stay below until the new ones are there.
      if (missing.length && shown.piece.coarse !== coarse) {
        shown.image.setDepth(-2)
        continue
      }
      this.remove(shown)
      laid.delete(name)
    }
    if (this.hidden === undefined) return
    if (
      (missing.length || !this.fleet.complete) &&
      performance.now() - this.hidden < LATE
    )
      return
    this.hidden = undefined
    this.cameras.main.setVisible(true).fadeIn(200)
  }

  private drawThings() {
    const { view, things, map, coarse } = this,
      gone = new Map(things),
      items = [
        ...this.hatch.items(view),
        ...map.view(
          view.x - AROUND,
          view.y - AROUND,
          view.w + AROUND * 2,
          view.h + AROUND * 2,
          coarse,
          performance.now() + BUDGET,
        ),
      ]
    for (const item of items) {
      // There was no time to draw it.
      if (item.late) continue
      let shown = things.get(item.id)
      if (!shown)
        things.set(item.id, (shown = this.show(item.c, item.x, item.y)))
      this.put(shown, item)
      gone.delete(item.id)
    }
    for (const [id, shown] of gone) {
      this.remove(shown)
      things.delete(id)
    }
  }

  private picture(): Canvas {
    const { man, map } = this,
      deep = depthAt(map, man.x, man.y)
    if (deep) return swimmer(own.look, man.side, man.step, deep)
    return pose(own.look, man.side, jumping(man) ? 1 : Math.floor(man.step) % 4)
  }

  private drawFigure() {
    const { figure, man } = this
    figure.image.setVisible(!this.fleet.driven)
    if (this.fleet.driven) return
    const c = this.picture()
    this.put(figure, {
      c,
      x: man.x - c.w / 2,
      y: man.y + 1 - c.h - height(man),
      base: man.y,
    })
  }

  private drawLights() {
    const { glow } = this
    glow.clear()
    for (const [x, y] of this.fleet.beacons())
      for (const part of [1, 0.7, 0.4])
        glow
          .fillStyle(0x4f9cff, 0.07)
          .fillCircle(x * PX, y * PX, 26 * part * PX)
  }

  private close() {
    this.closeList?.()
    this.closeList = undefined
    this.sign.remove()
    this.ears.leave()
    this.fleet.cool()
    this.painter.close()
    this.input.keyboard?.off('keydown', this.doKey, this)
    this.input.off('wheel', this.zoomWheel, this)
    this.scale.off(Scale.Events.RESIZE, this.resize, this)
    this.children.removeAll(true)
    this.laid.clear()
    this.things.clear()
    this.store.clear()
  }
}
