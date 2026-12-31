import { type GameObjects, Scale, Scene, Scenes } from 'phaser'

import { direction, held, moves, type Keys, walkKeys } from './controls'
import { type Canvas, P, person, shadow } from './map/art'
import { EDGE, furniture, partition, shell } from './map/furniture'
import { Interior, PARTITION, WALL } from './map/interior'
import { Shop, shopShell } from './map/shop'
import type { Shelf } from './play/goods'
import type { Building } from './map/map'
import { fall, height, jump, jumping, type Walker, walk } from './map/player'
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
  /** What the player can do in the shop. */
  shop: Shopping
}

export interface Shopping {
  /** The shelf that is open. */
  readonly browsing: Shelf | null
  browse(shelf: Shelf | null): void
  /** Offers to look at the shelf in reach, or nothing. */
  offer(shelf: Shelf | null): void
}

/** The inside of a house. The map sleeps until the player goes out again. */
export class HouseScene extends Scene {
  private house!: Interior | Shop
  private shopping!: Shopping
  private shelf: Shelf | null = null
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

  create({ building, id, door, night, stamina, shop }: Visit) {
    this.shopping = shop
    this.shelf = null
    this.stamina = stamina
    this.house = building.shop ? new Shop() : new Interior(building, id, door)
    this.man = { x: this.house.door, y: this.house.h - 1, side: 3, step: 0 }
    this.store = new TextureStore(this.textures)
    this.steps.clear()
    const { house } = this
    if (house instanceof Shop) {
      this.show(shopShell(house, night), -EDGE, -EDGE - WALL, -1)
      for (const stand of house.stands) {
        const c = stand.draw()
        this.show(c, stand.x, stand.y - c.h + 1, stand.y)
      }
    } else this.furnish(house, night)
    this.shadow = this.show(shadow(), 0, 0, 0).setVisible(false)
    this.figure = this.show(this.picture(), 0, 0, 0)

    this.bar = this.add.graphics().setDepth(1e6)
    this.keys = walkKeys(this.input)
    this.input.keyboard!.on('keydown-SPACE', this.jump, this)
    this.input.keyboard!.on('keydown-E', this.look)
    this.resize()
    this.cameras.main.fadeIn(200)
    this.scale.on(Scale.Events.RESIZE, this.resize, this)
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown-SPACE', this.jump, this)
      this.input.keyboard?.off('keydown-E', this.look)
      this.shopping.browse(null)
      this.scale.off(Scale.Events.RESIZE, this.resize, this)
      this.store.clear()
      this.taken.clear()
    })
  }

  private furnish(house: Interior, night: boolean) {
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
    this.shopping.offer(shelf)
  }

  jump() {
    if (this.man) jump(this.man)
  }

  update(_time: number, delta: number) {
    const { house, man } = this,
      [x, y] = direction(this.input, this.keys),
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
    const c = this.picture()
    this.figure
      .setTexture(this.key(c))
      .setPosition(
        Math.floor((man.x - c.w / 2) * PX),
        Math.floor((man.y + 1 - c.h - height(man)) * PX),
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
    const f = jumping(this.man) ? 1 : Math.floor(this.man.step) % 4,
      key = `${this.man.side}${f}`
    let c = this.steps.get(key)
    if (!c) this.steps.set(key, (c = person(P.du, this.man.side, f)))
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
