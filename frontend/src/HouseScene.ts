import { type GameObjects, Scale, Scene, Scenes } from 'phaser'

import { direction, held, moves, type Keys, walkKeys } from './controls'
import { own } from './avatar/own'
import { type Cellar, Taproom } from './brew/taproom'
import { type Canvas, shadow } from './map/art'
import { Brewery } from './map/brewery'
import { breweryShell } from './map/breweryArt'
import { EDGE, furniture, partition, shell } from './map/furniture'
import { Interior, PARTITION, WALL } from './map/interior'
import { Shop, shopShell } from './map/shop'
import { FEET } from './gear/look'
import { SHELVES, type Shelf } from './play/goods'
import { bubble, HEART } from './map/creatures'
import type { Action } from './map/hud'
import type { Building } from './map/map'
import { fall, height, jump, jumping, type Walker, walk } from './map/player'
import { pose } from './map/poses'
import { RAILS, Stable, type StableCow } from './map/stable'
import {
  bar,
  brush,
  divider,
  dividers,
  milkTank,
  poseOf,
  rails,
  stableCow,
  stableShell,
} from './map/stableArt'
import type { Stamina } from './map/stamina'
import { TextureStore } from './map/textures'
import { footOf } from './sound/ears'
import { sound } from './sound/sound'

/** As on the map: two pixels per unit. */
const PX = 2

/** The house the player goes into. */
export interface Visit {
  building: Building
  /** The number of the building on the map. */
  id: number
  /** Which of its doors. */
  door: number
  /** Is it dark outside? */
  night: boolean
  /** It goes on inside. */
  stamina: Stamina
  /** Shows the buttons for what else can be done inside. */
  offer(more: Action[]): void
  /** The shopping of the player. */
  shop: Shopping
  /** What goes on in the brewery. */
  cellar: Cellar
}

export interface Shopping {
  /** The time in the village, in the UTC fields. */
  clock(): Date
  /** The shelf that is open. */
  readonly browsing: Shelf | null
  browse(shelf: Shelf | null): void
}

/** The inside of a house. The map sleeps until the player goes out again. */
export class HouseScene extends Scene {
  private house!: Interior | Shop | Stable | Brewery
  private cellar!: Cellar
  private taproom?: Taproom
  private shopping!: Shopping
  private shelf: Shelf | null = null
  private offer!: Visit['offer']
  private readonly herd = new Map<StableCow, GameObjects.Image>()
  private brush?: GameObjects.Image
  private heart?: GameObjects.Image
  /** Seconds since the player came in. */
  private since = 0
  private man!: Walker
  private store!: TextureStore
  private keys!: Keys
  private stamina!: Stamina
  private bar!: GameObjects.Graphics
  private figure!: GameObjects.Image
  private shadow!: GameObjects.Image
  private readonly taken = new Map<Canvas, string>()
  private readonly steps = new Map<string, Canvas>()

  constructor() {
    super('house')
  }

  create({ building, id, door, night, stamina, offer, shop, cellar }: Visit) {
    this.stamina = stamina
    this.offer = offer
    this.shopping = shop
    this.cellar = cellar
    this.taproom = undefined
    this.shelf = null
    this.since = 0
    this.herd.clear()
    this.brush = this.heart = undefined
    this.house = building.brewery
      ? new Brewery()
      : building.shop
        ? new Shop(shop.clock())
        : building.look === 'cows'
          ? new Stable()
          : new Interior(building, id, door)
    this.man = { x: this.house.door, y: this.house.h - 1, side: 3, step: 0 }
    this.store = new TextureStore(this.textures)
    this.steps.clear()
    const { house } = this
    if (house instanceof Shop) this.fillShop(house, night)
    else if (house instanceof Stable) this.fillStable(house, night)
    else if (house instanceof Brewery) this.fillBrewery(house, building, night)
    else this.fillHome(house, night)
    this.shadow = this.show(shadow(), 0, 0, 0).setVisible(false)
    this.figure = this.show(this.picture(), 0, 0, 0)

    this.bar = this.add.graphics().setDepth(1e6)
    this.keys = walkKeys(this.input)
    this.input.keyboard!.on('keydown-SPACE', this.jump, this)
    this.input.keyboard!.on('keydown-E', this.look)
    this.input.keyboard!.on('keydown-E', this.pet, this)
    this.input.keyboard!.on('keydown-E', this.useTaproom, this)
    this.input.keyboard!.on('keydown-T', this.drink, this)
    this.resize()
    this.cameras.main.fadeIn(200)
    this.scale.on(Scale.Events.RESIZE, this.resize, this)
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown-SPACE', this.jump, this)
      this.input.keyboard?.off('keydown-E', this.look)
      this.shopping.browse(null)
      this.input.keyboard?.off('keydown-E', this.pet, this)
      this.input.keyboard?.off('keydown-E', this.useTaproom, this)
      this.input.keyboard?.off('keydown-T', this.drink, this)
      this.taproom?.close()
      this.scale.off(Scale.Events.RESIZE, this.resize, this)
      this.store.clear()
      this.taken.clear()
    })
  }

  private fillShop(shop: Shop, night: boolean) {
    this.show(shopShell(shop, night), -EDGE, -EDGE - WALL, -1)
    for (const stand of shop.stands) {
      const c = stand.draw()
      this.show(c, stand.x, stand.y - c.h + 1, stand.y)
    }
  }

  private fillBrewery(house: Brewery, building: Building, night: boolean) {
    this.show(breweryShell(house, night), -EDGE, -EDGE - WALL, -1)
    for (const stand of house.stands) {
      const c = stand.draw()
      this.show(c, stand.x, stand.y - c.h + 1, stand.y)
    }
    this.taproom = new Taproom(house, this.cellar, building, this.man, {
      show: (...what) => this.show(...what),
      change: (image, c, x, y, depth) =>
        image
          .setTexture(this.key(c))
          .setPosition(Math.floor(x * PX), Math.floor(y * PX))
          .setDepth(depth),
      once: (key, draw) => this.once(key, draw),
    })
  }

  /** Does the first thing that can be done here in the brewery. */
  private useTaproom() {
    this.taproom
      ?.actions()
      .find(({ button }) => button === 'A')
      ?.run()
  }

  private drink() {
    if (this.cellar.holds() && this.taproom && !this.cellar.brewing.busy)
      this.cellar.drink()
  }

  /** The names of all in the brewery, above their heads. */
  private writeNames(taproom: Taproom) {
    const { scrollX, scrollY, zoom } = this.cameras.main,
      size = zoom * this.scale.zoom
    this.cellar.names(
      taproom.everybody().map(({ id, x, y }) => ({
        id,
        x: (x * PX - scrollX) * size,
        y: ((y - 39) * PX - scrollY) * size,
      })),
    )
  }

  private fillHome(house: Interior, night: boolean) {
    this.show(shell(house, night), -EDGE, -EDGE - WALL, -1)
    for (const room of house.rooms.slice(1))
      this.show(partition(house), room.x - PARTITION, -WALL, house.partition)
    for (const p of house.pieces)
      // The outline adds one unit on every side.
      this.show(furniture(p), p.x - 1, p.y - p.h - 1, p.y)
  }

  /** Opens the shelf in front of the player, or closes it. */
  private readonly look = () => {
    const { shopping, shelf } = this
    shopping.browse(shopping.browsing ? null : shelf)
  }

  /** Whoever walks away from a shelf closes it. */
  private reach(house: Shop) {
    const shelf = house.reach(this.man.x, this.man.y)
    if (shelf === this.shelf) return
    this.shelf = shelf
    this.shopping.browse(null)
    this.offer(
      shelf ? [{ label: SHELVES[shelf], button: 'A', run: this.look }] : [],
    )
  }

  private fillStable(stable: Stable, night: boolean) {
    const { w, h, tank } = stable,
      post = rails(26),
      pipes = [divider(false), divider(true)]
    this.show(stableShell(stable, night), -EDGE, -EDGE - WALL, -1)
    this.show(milkTank(), tank.x - 1, tank.y - 41, tank.y)
    for (const y of dividers(h)) {
      this.show(pipes[0], 0, y - 21, y)
      this.show(pipes[1], w - 46, y - 21, y)
    }
    for (const x of RAILS) {
      for (let y = 30; y <= h; y += 19) this.show(post, x - 3, y - 27, y)
      // The rails lie over the necks of the cows.
      for (const up of [24, 9]) this.show(bar(h - 30), x - 1.5, 30 - up, 1e4)
    }
    this.brush = this.show(brush(0), 105, stable.cows.at(-1)!.y - 38, 1e3)
    for (const cow of stable.cows)
      this.herd.set(cow, this.show(stableCow(cow, 0), 0, 0, cow.y))
    this.heart = this.show(bubble(HEART), 0, 0, 1e5).setVisible(false)
    this.graze(stable)
  }

  /** The cows eat, chew and enjoy being petted. */
  private graze(stable: Stable) {
    this.heart!.setVisible(false)
    for (const [cow, image] of this.herd) {
      const c = this.cowPicture(cow, poseOf(cow, this.since))
      image
        .setTexture(this.key(c))
        .setPosition(
          Math.floor((cow.x - c.w / 2) * PX),
          Math.floor((cow.y + 1 - c.h) * PX),
        )
      if (this.since < cow.happy)
        this.heart!.setVisible(true).setPosition(
          Math.floor((cow.head - 4) * PX),
          Math.floor((cow.y - 48) * PX),
        )
    }
    const turn = Math.floor(this.since * 8) % 2
    this.brush!.setTexture(
      this.key(this.once(`brush${turn}`, () => brush(turn))),
    )
    this.offer(
      stable.near(this.man)
        ? [{ label: 'Streicheln', button: 'A', run: () => this.pet() }]
        : [],
    )
  }

  private cowPicture(cow: StableCow, pose: number) {
    return this.once(`cow${cow.doing}${cow.coat}${cow.side}${pose}`, () =>
      stableCow(cow, pose),
    )
  }

  private pet() {
    if (!(this.house instanceof Stable)) return
    const cow = this.house.near(this.man)
    if (!cow) return
    this.man.side = cow.head < this.man.x ? 1 : 2
    cow.happy = this.since + 2.5
    sound.effect('moo', 0.8)
  }

  jump() {
    if (this.man) jump(this.man)
  }

  update(_time: number, delta: number) {
    const { house, man } = this
    this.since += Math.min(0.1, delta / 1000)
    if (house instanceof Stable) {
      this.graze(house)
      // Now and then one of them calls.
      if (Math.random() < delta / 14000)
        sound.effect('moo', 0.35, Math.random() * 1.6 - 0.8)
    }
    const [x, y] = direction(this.input, this.keys),
      foot = footOf(man),
      up = jumping(man),
      pace = this.stamina.update(
        Math.min(0.1, delta / 1000),
        moves(x, y),
        this.keys.SHIFT.isDown,
        held.gas,
      )
    for (let left = Math.min(0.1, delta / 1000); left > 0; left -= 1 / 60)
      walk(house, man, x, y, Math.min(left, 1 / 60), pace)
    fall(man, Math.min(0.1, delta / 1000))
    if (up && !jumping(man)) sound.effect('wood', 0.9)
    else if (footOf(man) && footOf(man) !== foot) sound.effect('wood', 0.5)
    if (man.y > house.h + 6) {
      sound.effect('door')
      this.scene.stop()
      this.scene.wake('map')
      return
    }
    if (house instanceof Shop) this.reach(house)
    const { taproom } = this
    taproom?.update(Math.min(0.1, delta / 1000), this.since)
    const news = taproom?.news()
    if (news) this.offer(news)
    const c = this.picture()
    this.figure
      .setTexture(this.key(c))
      .setPosition(
        Math.floor((man.x - c.w / 2) * PX),
        Math.floor((man.y + 1 - Math.min(c.h, FEET) - height(man)) * PX),
      )
      .setDepth(man.y)
    this.shadow
      .setVisible(jumping(man))
      .setPosition(Math.floor((man.x - 6) * PX), Math.floor((man.y - 3) * PX))
      .setDepth(man.y - 0.01)
    this.bar.clear()
    this.stamina.bar(man.x, man.y - 36 - height(man), 1, (x, y, w, h, colour) =>
      this.bar
        .fillStyle(colour)
        .fillRect(Math.round(x * PX), Math.round(y * PX), w * PX, h * PX),
    )
    this.follow()
    if (taproom) this.writeNames(taproom)
  }

  /** The texture of a picture; all are kept until the player goes out. */
  private key(c: Canvas) {
    let key = this.taken.get(c)
    if (!key) this.taken.set(c, (key = this.store.take(c)))
    return key
  }

  private show(c: Canvas, x: number, y: number, depth: number) {
    return this.add
      .image(x * PX, y * PX, this.key(c))
      .setOrigin(0, 0)
      .setDepth(depth)
  }

  private picture() {
    if (this.taproom)
      return this.cellar.figure(own.look, this.man, this.cellar.gear())
    const f = jumping(this.man) ? 1 : Math.floor(this.man.step) % 4
    return pose(own.look, this.man.side, f)
  }

  /** A picture that is drawn only the first time. */
  private once(key: string, draw: () => Canvas) {
    let c = this.steps.get(key)
    if (!c) this.steps.set(key, (c = draw()))
    return c
  }

  private resize() {
    const { width, height } = this.scale
    this.cameras.main
      .setOrigin(0, 0)
      .setZoom(
        Math.max(1, Math.round(Math.max(width / 640, height / 420) / PX)),
      )
    this.follow()
  }

  /** Shows the whole house if it fits, and else the part around the player. */
  private follow() {
    const { house, man } = this,
      camera = this.cameras.main,
      at = (middle: number, seen: number, from: number, to: number) =>
        Math.floor(
          (to - from <= seen
            ? (from + to - seen) / 2
            : Math.max(from, Math.min(to - seen, middle - seen / 2))) * PX,
        )
    camera.setScroll(
      at(man.x, this.scale.width / camera.zoom / PX, -16, house.w + 16),
      at(
        man.y - 12,
        this.scale.height / camera.zoom / PX,
        -WALL - 16,
        house.h + 24,
      ),
    )
  }
}
