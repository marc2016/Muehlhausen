import { BlendModes, type GameObjects, Scale, Scene, Scenes } from 'phaser'

import { direction, type Keys, walkKeys } from './controls'
import type { Visit } from './HouseScene'
import { type Canvas, type Look, P, person, SEASONS } from './map/art'
import { createClock, type Moment, momentOf } from './map/calendar'
import { Fireworks } from './map/fireworks'
import { createHud, type Hud } from './map/hud'
import { Life } from './map/life'
import { CHUNK, GameMap, type Item, M, type World } from './map/map'
import { fits, type Walker, walk } from './map/player'
import { TextureStore } from './map/textures'
import { FACING } from './notes/note'
import { createNotes } from './notes/panel'
import { Connection } from './online/connection'
import { lookOf, Others } from './online/others'
import { Play } from './play/play'
import { FONT } from './TitleScene'
import { Fleet } from './vehicles/fleet'

/** The map is drawn with two pixels per unit. */
const PX = 2
/** Things are put into the scene this many units before they come into view. */
const MARGIN = 32
const IMAGES = ['land', 'edges', 'walks', 'height'] as const

interface Shown {
  canvas: Canvas
  image: GameObjects.Image
}

/** The village: the player walks through the map by keyboard or touch. */
export class MapScene extends Scene {
  private map!: GameMap
  private man!: Walker
  private life!: Life
  private store!: TextureStore
  private fleet!: Fleet
  private hud?: Hud
  private play!: Play
  private online?: Connection
  private readonly others = new Others()
  private readonly guests = new Map<number, Shown>()
  private removeNotes?: () => void
  private readonly ground = new Map<string, Shown>()
  private readonly things = new Map<object, Shown>()
  /** Animals, passers-by and what they say. */
  private readonly living = new Map<object, Shown>()
  private readonly steps = new Map<string, Canvas>()
  private figure!: Shown
  private keys!: Keys
  private failed = false
  /** The part of the map in view, in units. */
  private view = { x: 0, y: 0, w: 0, h: 0 }
  /** Where the things were last put into the scene, and when to do it again. */
  private placed = { x: Infinity, y: 0, next: 0 }
  private frame = 0
  private readonly clock = createClock(location.search)
  private moment!: Moment
  /** When to look at the clock again. */
  private nextLook = 0
  private readonly fireworks = new Fireworks()
  private dark!: GameObjects.Rectangle
  private glow!: GameObjects.Graphics
  private current!: GameObjects.Graphics

  constructor() {
    super('map')
  }

  preload() {
    this.failed = false
    this.message('Karte wird geladen ...')
    this.load.on('loaderror', () => (this.failed = true))
    this.load.json('world', 'map/world.json')
    for (const name of IMAGES) this.load.image(name, `map/${name}.png`)
  }

  create() {
    this.children.removeAll(true)
    if (this.failed) {
      this.message('Karte nicht geladen.\n\nZum Wiederholen\ntippen')
      const again = () => this.scene.restart()
      this.input.once('pointerdown', again)
      this.input.keyboard?.once('keydown', again)
      return
    }
    const [land, edges, walks, heights] = IMAGES.map((name) =>
      this.pixels(name),
    )
    this.moment = momentOf(this.clock())
    const world = this.cache.json.get('world') as World
    this.map = new GameMap(
      // Parked cars can be driven, so they are not part of the map.
      { ...world, things: world.things.filter(([kind]) => kind !== 'car') },
      { land, edges, walks, heights },
      this.moment.season,
      this.moment.advent,
    )
    const { start } = this.map.world
    this.man = { x: start.x * M, y: start.y * M, side: 0, step: 0 }
    this.play = new Play(this.map, this.man)
    this.store = new TextureStore(this.textures)
    this.figure = this.show(this.picture(P.du, this.man), 0, 0)
    for (const d of this.map.bridge()) this.showItem(d)
    this.current = this.add.graphics().setDepth(-0.5)
    this.fleet = new Fleet(this, this.store, this.map, world)
    this.life = new Life(this.map, this.fleet)
    // Above everything on the ground: the night and the lights in it.
    this.dark = this.add
      .rectangle(0, 0, 1, 1, 0x0b1338)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(2e6)
    this.glow = this.add
      .graphics()
      .setDepth(2e6 + 1)
      .setBlendMode(BlendModes.ADD)

    this.input.addPointer(1)
    this.keys = walkKeys(this.input)
    this.input.keyboard!.on('keydown-E', this.act, this)
    this.hud = createHud(this.help())
    this.nextLook = 0
    this.hud.online(null)
    this.online = new Connection((players, self) => {
      this.hud?.online(players && players.length)
      this.others.receive(players ?? [], self, performance.now())
    })
    this.removeNotes = createNotes(document.querySelector('.hud-place')!, () =>
      this.here(),
    )
    this.placed.x = Infinity
    this.resize()
    this.follow()
    this.scale.on(Scale.Events.RESIZE, this.resize, this)
    this.events.on(Scenes.Events.WAKE, this.comeOut, this)
    this.events.once(Scenes.Events.SHUTDOWN, this.close, this)
  }

  update(time: number, delta: number) {
    if (!this.hud) return
    const [x, y] = direction(this.input, this.keys)
    if (x || y) this.hud.hideHelp()
    this.settle()
    // Small steps, so that a slow frame does not carry anyone through a fence.
    for (let left = Math.min(0.1, delta / 1000); left > 0; left -= 1 / 60)
      this.move(x, y, Math.min(left, 1 / 60))
    if (y < -Math.abs(x) && this.goIn()) return
    this.offer()
    this.life.update(
      Math.min(0.1, delta / 1000),
      this.man,
      this.view,
      this.fleet.driven,
    )
    this.lookAtClock(time)
    this.play.update()
    this.online!.send(this.man)
    this.drawFigure(this.figure, P.du, this.man)
    this.figure.image.setVisible(!this.fleet.driven)
    this.drawGuests()
    this.follow()
    this.fleet.draw(this.view)
    this.drawLiving(this.life.view())
    this.drawGround()
    this.drawCurrent(time)
    this.drawThings(time)
    this.drawLights(delta)
    this.hud.around(this.map, this.man.x, this.man.y)
  }

  /** The village changes with the date, also while someone plays. */
  private lookAtClock(time: number) {
    if (time < this.nextLook) return
    this.nextLook = time + 1000
    const before = this.moment
    this.moment = momentOf(this.clock())
    const { season, advent, greeting } = this.moment
    this.hud!.day(SEASONS[season].n, greeting)
    if (season === before.season && advent === before.advent) return
    this.map.setSeason(season, advent)
    for (const shown of [...this.ground.values(), ...this.things.values()])
      this.hide(shown)
    this.ground.clear()
    this.things.clear()
    this.placed.x = Infinity
  }

  /** The light that moves with the water of the streams. */
  private drawCurrent(time: number) {
    const { view, current } = this
    current.clear()
    this.map.ripples(
      time / 1000,
      view.x,
      view.y,
      view.w,
      view.h,
      (x, y, dx, dy, alpha) => {
        current.fillStyle(0xe6f7fc, alpha * 0.75)
        for (let i = 0; i < 6; i++)
          current.fillRect(
            Math.round((x + dx * i) * PX),
            Math.round((y + dy * i) * PX),
            i === 2 || i === 3 ? 3 : 2,
            1,
          )
      },
    )
  }

  /** Night, street lamps and fireworks. */
  private drawLights(delta: number) {
    const { view, glow, moment } = this,
      { night } = moment
    this.dark
      .setSize(view.w * PX, view.h * PX)
      .setAlpha(night * 0.68)
      .setVisible(night > 0)
    this.map.setNight(night > 0.5)
    glow.clear()
    // By day the sparks would vanish in the bright snow if they only added light.
    glow.setBlendMode(night > 0.5 ? BlendModes.ADD : BlendModes.NORMAL)
    if (night > 0)
      for (const [x, y, size] of this.map.lamps(
        view.x - 50,
        view.y - 50,
        view.w + 100,
        view.h + 100,
      ))
        for (const part of [1, 0.8, 0.6, 0.4, 0.2])
          glow
            .fillStyle(0xffc56a, 0.09 * night)
            .fillCircle(x * PX, y * PX, size * part * PX)
    this.fireworks.update(Math.min(0.1, delta / 1000), view, moment.rockets)
    this.fireworks.draw((x, y, size, colour, alpha) =>
      glow
        .fillStyle(colour, alpha)
        .fillRect(
          Math.round((x - size / 2) * PX),
          Math.round((y - size / 2) * PX),
          size * PX,
          size * PX,
        ),
    )
  }

  /** A loaded game may have put the player elsewhere, also inside a vehicle. */
  private settle() {
    const { fleet, man } = this,
      { driven } = fleet
    if (driven && (man.x !== driven.x || man.y !== driven.y)) {
      driven.speed = 0
      fleet.driven = null
      this.hud!.help(this.help())
    }
    if (!fleet.driven && !fits(fleet, man.x, man.y)) this.enter()
  }

  private move(x: number, y: number, seconds: number) {
    const { fleet, man } = this
    if (!fleet.driven) return walk(fleet, man, x, y, seconds)
    fleet.drive(x, y, seconds)
    if (fleet.leave(man)) this.hud!.help(this.help())
    else ({ x: man.x, y: man.y } = fleet.driven)
  }

  /** The button shows what the key E does here. */
  private offer() {
    const { fleet, man } = this
    this.hud!.action(
      fleet.driven ? 'Aussteigen' : fleet.near(man) ? 'Einsteigen' : null,
      () => this.act(),
    )
  }

  private act() {
    if (this.fleet.driven) this.fleet.stop()
    else this.enter()
  }

  private enter() {
    const { fleet, man } = this,
      near = fleet.near(man)
    if (!near) return
    fleet.enter(near)
    ;({ x: man.x, y: man.y } = near)
    this.hud!.help(this.help())
  }

  private help() {
    const touch = matchMedia('(pointer: coarse)').matches
    if (this.fleet.driven)
      return touch
        ? 'Finger ziehen zum Fahren, entgegen der Fahrt: bremsen und zurück'
        : 'Fahren: Pfeiltasten oder WASD. Gegenrichtung: bremsen und zurück. E: aussteigen'
    return touch
      ? 'Finger ziehen zum Laufen. Durch Haustüren geht es hinein.'
      : 'Laufen: Pfeiltasten oder WASD. E: am Auto einsteigen. Durch Haustüren geht es hinein.'
  }

  /** Goes into the house if the player stands at its door. */
  private goIn() {
    // Whoever asks for help at the door gets an answer first.
    if (this.fleet.driven || this.play.asking) return false
    const door = this.map.door(this.man.x, this.man.y)
    if (!door) return false
    this.hud!.action(null)
    const visit: Visit = { ...door, night: this.moment.night > 0.5 }
    this.scene.launch('house', visit)
    this.scene.sleep()
    return true
  }

  /** Back in front of the door the player went in through. */
  private comeOut() {
    // Keys released inside the house would still count as held down.
    this.input.keyboard?.resetKeys()
    this.man.side = 0
    this.man.step = 0
    this.placed.next = 0
    this.cameras.main.fadeIn(200)
  }

  /** Reads the colours of a loaded picture, which is then no longer needed. */
  private pixels(name: string) {
    const image = this.textures.get(name).getSourceImage() as HTMLImageElement
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const g = canvas.getContext('2d', { willReadFrequently: true })!
    g.drawImage(image, 0, 0)
    this.textures.remove(name)
    return g.getImageData(0, 0, image.width, image.height).data
  }

  private message(text: string) {
    const { width, height } = this.scale
    this.add
      .text(width / 2, height / 2, text, {
        fontFamily: FONT,
        fontSize: 8 * Math.max(1, Math.round(width / 330)),
        align: 'center',
        color: '#f7d592',
      })
      .setOrigin(0.5)
  }

  /** Pixels stay whole: one pixel of the art is a whole number of the screen's. */
  private resize() {
    const { width, height } = this.scale,
      zoom = Math.max(1, Math.round(Math.max(width / 640, height / 420) / PX))
    this.cameras.main.setOrigin(0, 0).setZoom(zoom)
    this.view.w = Math.ceil(width / zoom / PX)
    this.view.h = Math.ceil(height / zoom / PX)
    this.placed.x = Infinity
  }

  /** Keeps the player in the middle, but shows nothing beyond the map. */
  private follow() {
    const { map, man, view } = this,
      at = (middle: number, seen: number, all: number) =>
        Math.floor(Math.max(0, Math.min(all - seen, middle - seen / 2)) * PX) /
        PX
    view.x = at(man.x, view.w, map.W * M)
    view.y = at(man.y - 12, view.h, map.H * M)
    this.cameras.main.setScroll(view.x * PX, view.y * PX)
  }

  private picture(look: Look, man: Walker) {
    const f = Math.floor(man.step) % 4,
      key = `${Object.values(look).join()}${man.side}${f}`
    let c = this.steps.get(key)
    if (!c) this.steps.set(key, (c = person(look, man.side, f)))
    return c
  }

  private drawFigure(figure: Shown, look: Look, man: Walker) {
    const c = this.picture(look, man)
    this.put(figure, {
      c,
      x: man.x - c.w / 2,
      y: man.y + 1 - c.h,
      base: man.y,
    })
  }

  /** Draws the other players and takes those who left out of the scene. */
  private drawGuests() {
    const walkers = this.others.at(performance.now())
    for (const [id, man] of walkers) {
      const look = lookOf(id)
      let guest = this.guests.get(id)
      if (!guest) {
        guest = this.show(this.picture(look, man), 0, 0)
        this.guests.set(id, guest)
      }
      this.drawFigure(guest, look, man)
    }
    for (const [id, guest] of this.guests)
      if (!walkers.has(id)) {
        this.hide(guest)
        this.guests.delete(id)
      }
  }

  private drawLiving(items: Item[]) {
    const gone = new Map(this.living)
    for (const item of items) {
      let shown = this.living.get(item.id)
      if (!shown) this.living.set(item.id, (shown = this.showItem(item)))
      this.put(shown, item)
      gone.delete(item.id)
    }
    for (const [id, shown] of gone) {
      this.hide(shown)
      this.living.delete(id)
    }
  }

  /** Gives something that moves its new place and picture. */
  private put(shown: Shown, { c, x, y, base }: Omit<Item, 'id'>) {
    if (c !== shown.canvas) {
      shown.image.setTexture(this.store.take(c))
      this.store.release(shown.canvas)
      shown.canvas = c
    }
    shown.image
      .setPosition(Math.floor(x * PX), Math.floor(y * PX))
      .setDepth(base)
  }

  private drawGround() {
    const { view, map } = this,
      columns = (map.W * M) / CHUNK,
      rows = (map.H * M) / CHUNK
    const each = (border: number, visit: (u: number, v: number) => boolean) => {
      const u0 = Math.max(0, Math.floor(view.x / CHUNK) - border),
        v0 = Math.max(0, Math.floor(view.y / CHUNK) - border),
        u1 = Math.min(columns, Math.ceil((view.x + view.w) / CHUNK) + border),
        v1 = Math.min(rows, Math.ceil((view.y + view.h) / CHUNK) + border)
      for (let v = v0; v < v1; v++)
        for (let u = u0; u < u1; u++) if (visit(u, v)) return
    }
    const add = (u: number, v: number) => {
      const key = `${u},${v}`
      if (this.ground.has(key)) return false
      const shown = this.show(map.chunk(u, v), u * CHUNK, v * CHUNK)
      shown.image.setDepth(-1)
      this.ground.set(key, shown)
      return true
    }
    each(0, (u, v) => {
      add(u, v)
      return false
    })
    // What comes next is drawn ahead, one piece every few frames.
    if (++this.frame % 4 === 0) each(1, add)
    for (const [key, shown] of this.ground) {
      const [u, v] = key.split(',').map((n) => +n * CHUNK),
        far = 3 * CHUNK
      if (
        u < view.x - far ||
        v < view.y - far ||
        u > view.x + view.w + far ||
        v > view.y + view.h + far
      ) {
        this.hide(shown)
        this.ground.delete(key)
      }
    }
  }

  /** Puts what stands near the view into the scene and takes the rest out. */
  private drawThings(time: number) {
    const { view, placed, map } = this
    if (
      time < placed.next &&
      Math.abs(view.x - placed.x) < MARGIN / 2 &&
      Math.abs(view.y - placed.y) < MARGIN / 2
    )
      return
    this.placed = { x: view.x, y: view.y, next: time + 250 }
    const gone = new Map(this.things)
    const part = [
      view.x - MARGIN,
      view.y - MARGIN,
      view.w + MARGIN * 2,
      view.h + MARGIN * 2,
    ] as const
    for (const item of [...map.view(...part), ...this.play.items(...part)]) {
      const shown = this.things.get(item.id)
      // Traffic lights change their picture.
      if (shown?.canvas === item.c) gone.delete(item.id)
      else {
        if (shown) this.hide(shown)
        gone.delete(item.id)
        this.things.set(item.id, this.showItem(item))
      }
    }
    for (const [id, shown] of gone) {
      this.hide(shown)
      this.things.delete(id)
    }
    this.hud!.place(
      map.street(this.man.x, this.man.y) || 'Mühlhausen',
      map.height(this.man.x, this.man.y),
    )
  }

  /** Where the player stands, for a note. */
  private here() {
    const { map, man } = this
    return {
      x: man.x / M,
      y: man.y / M,
      street:
        (this.scene.isSleeping() ? 'Im Haus, ' : '') +
        (map.street(man.x, man.y) || 'Mühlhausen'),
      facing: FACING[man.side],
    }
  }

  private showItem(item: Item) {
    const shown = this.show(item.c, item.x, item.y)
    shown.image.setDepth(item.base)
    return shown
  }

  private show(canvas: Canvas, x: number, y: number): Shown {
    const image = this.add
      .image(x * PX, y * PX, this.store.take(canvas))
      .setOrigin(0, 0)
    return { canvas, image }
  }

  private hide({ canvas, image }: Shown) {
    image.destroy()
    this.store.release(canvas)
  }

  private close() {
    this.events.off(Scenes.Events.WAKE, this.comeOut, this)
    this.scale.off(Scale.Events.RESIZE, this.resize, this)
    this.input.keyboard?.off('keydown-E', this.act, this)
    this.play.close()
    this.online?.close()
    this.online = undefined
    this.others.receive([], null, 0)
    this.guests.clear()
    this.removeNotes?.()
    this.hud?.remove()
    this.hud = undefined
    this.ground.clear()
    this.things.clear()
    this.living.clear()
    this.store.clear()
  }
}
