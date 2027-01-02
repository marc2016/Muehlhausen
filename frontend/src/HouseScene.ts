import { BlendModes, type GameObjects, Scale, Scene, Scenes } from 'phaser'

import { choosing } from './camp/panel'
import { direction, held, moves, type Keys, walkKeys } from './controls'
import { own } from './avatar/own'
import { type Cellar, type Stage, Taproom } from './brew/taproom'
import { sleepPart } from './camp/art'
import type { Camping } from './camp/camping'
import { type Canvas, shadow, person } from './map/art'
import { Brewery } from './map/brewery'
import { Pub } from './map/pub'
import { breweryShell } from './map/breweryArt'
import { EDGE, furniture, partition, shell, slept } from './map/furniture'
import type { Company } from './map/households'
import {
  type Flight,
  Interior,
  PARTITION,
  storeysOf,
  type Use,
  WALL,
} from './map/interior'
import { FarmShop } from './map/farmShop'
import { Bistro } from './map/bistro'
import { SportsHall } from './map/gym'
import { Market } from './map/marketRoom'
import { Bookshop, Florist, IceParlour } from './map/marketShops'
import { Shop } from './map/shop'
import {
  BOARD,
  digit,
  goal as goalOf,
  goalPicture,
  hallShell,
  LINES,
  shownTime,
  StationHall,
  type Timetable,
} from './map/stationHall'
import { FEET } from './gear/look'
import { SHELVES, type Shelf } from './play/goods'
import { bubble, dog, DOGS, HEART } from './map/creatures'
import type { Action } from './map/hud'
import { type Building, isStation } from './map/map'
import { type Occupant, Occupants } from './map/occupants'
import { Motorhome, type Spot } from './map/motorhome'
import {
  bed,
  dusk,
  fitting,
  kitchen,
  ladder,
  motorhomeShell,
  NOSE,
} from './map/motorhomeArt'
import {
  fall,
  fits,
  height,
  jump,
  jumping,
  type Walker,
  walk,
} from './map/player'
import { pose } from './map/poses'
import type { Yard } from './farm/yard'
import {
  CowHall,
  Cowshed,
  HALL,
  RAILS,
  Stable,
  type Calf,
  type StableCow,
} from './map/stable'
import {
  bar,
  brush,
  divider,
  dividers,
  milkTank,
  pail,
  poseOf,
  rails,
  stableCow,
  stableShell,
} from './map/stableArt'
import {
  calfPicture,
  feedRail,
  hallFloor,
  lowWall,
  penFront,
  penSide,
  post,
} from './map/cowHallArt'
import type { Stamina } from './map/stamina'
import { TextureStore } from './map/textures'
import { footOf } from './sound/ears'
import { Evening } from './pub/evening'
import { School } from './school/building'
import { SchoolDay } from './school/schoolday'
import { sound } from './sound/sound'
import type { MotorhomeKind } from './vehicles/motorhomes'

/** As on the map: two pixels per unit. */
const PX = 2

/** The house the player goes into. */
export interface House {
  building: Building
  /** The number of the building on the map. */
  id: number
  /** Which of its doors. In the large cowshed 0 is the gate in the west and 1 that in the east. */
  door: number
  /** What it is for, if nobody lives there. */
  use?: Use
  home?: undefined
}

/** The motorhome the player is in. */
export interface Home {
  kind: MotorhomeKind
  /** Cooks and sleeps as at a camp. */
  camping: Pick<
    Camping,
    'update' | 'stop' | 'busy' | 'asleep' | 'lieDown' | 'cook'
  >
  /** Starts at the bed instead of at the door. */
  inside: boolean
  /** The player wants to drive. Returns whether they may; then the map comes back. */
  drive(): boolean
}

export type Visit = (House | { home: Home }) & {
  /** Is it dark outside? */
  night: boolean
  /** It goes on inside. */
  stamina: Stamina
  /** Time passes, and the player gets hungry. */
  live(seconds: number): void
  /** Shows the buttons for what else can be done inside. */
  offer(more: Action[]): void
  /** Does what the button with this key does. */
  press(event: KeyboardEvent): void
  /** The shopping of the player. */
  shop: Shopping
  /** What goes on in the brewery. */
  cellar: Cellar
  /** What was done for the cows. */
  yard: Yard
  /** Does it rain? Then the breaks are spent inside. */
  rain: boolean
  /** The trains from here, in a station. */
  station: Timetable
  /** Shows a line of help, or hides it if there is no text. */
  tell(text: string): void
  /** The player goes out by this door, if it is not the one by which they came. */
  across(door: number): void
  /** Who is at home, in a house where people live. */
  company: Company | null
}

export interface Shopping {
  /** The time in the village, in the UTC fields. */
  clock(): Date
  /** The shelf that is open. */
  readonly browsing: Shelf | null
  browse(shelf: Shelf | null): void
}

/** What the button does at each place in a motorhome. */
const USES: Record<Spot, string> = {
  bed: 'Schlafen',
  kitchen: 'Kochen',
  table: 'Hinsetzen',
  wheel: 'Losfahren',
}

function layout(visit: Visit) {
  if (visit.home) return new Motorhome(visit.home.kind)
  const { building, id, door, use, shop, company } = visit
  if (building.brewery) return new Brewery()
  if (building.pub) return new Pub(0, building.pub === 2)
  if (building.shop === 3) return new FarmShop(shop.clock())
  if (building.shop === 4) return new IceParlour(shop.clock())
  if (building.shop === 5) return new Bookshop(shop.clock())
  if (building.shop === 6) return new Florist(shop.clock())
  if (building.shop === 7) return new Bistro(shop.clock())
  if (building.shop === 8) return new Market(shop.clock())
  if (building.town?.kind === 'gym') return new SportsHall(shop.clock())
  if (building.shop) return new Shop(shop.clock())
  if (building.look === 'cows') return new Stable()
  if (building.look === 'byre') return new CowHall()
  if (isStation(building)) return new StationHall()
  if (building.look === 'school') return new School()
  return storeysOf(building, id, door, { children: company?.children, use })
}

/** Where somebody in the alley looks who cares for a cow. */
const facing = ({ side, head }: StableCow, man: Walker) =>
  side === 0 ? 3 : side === 3 ? 0 : head < man.x ? 1 : 2

/** So long it takes to milk a cow, in seconds. */
const MILKING = 3

/** So fast the stairs draw somebody to their middle, in units per second. */
const LEAD = 90

/** So many pixels of the page the displays take on the left and on the right. */
const besides = () =>
  innerWidth >= 900 ? [265, 165] : innerHeight < 500 ? [115, 75] : [0, 0]

/** Were the stairs explained already? */
let explained = false

/** The inside of a house. The map sleeps until the player goes out again. */
export class HouseScene extends Scene {
  private house!:
    | Interior
    | Shop
    | Stable
    | CowHall
    | Brewery
    | Motorhome
    | StationHall
    | Pub
    | School
  private station!: Timetable
  /** The trains on the board of the station. */
  private lines: { goal: GameObjects.Image; digits: GameObjects.Image[] }[] = []
  private counter = false
  private cellar!: Cellar
  private taproom?: Taproom
  private evening?: Evening
  private lessons?: SchoolDay
  private home?: Home
  private spot?: Spot
  /** What the button for it says. */
  private told?: string
  /** Did the player sit down at the table? */
  private sitting = false
  /** The direction was held when the player lay or sat down. */
  private settling = false
  private bed?: GameObjects.Image
  private stove?: GameObjects.Image
  private dream?: GameObjects.Image
  private shopping!: Shopping
  private shelf: Shelf | null = null
  private offer!: Visit['offer']
  private readonly herd = new Map<StableCow, GameObjects.Image>()
  private yard!: Yard
  /** The cow that is being milked, and for how long already, in seconds. */
  private milking: { cow: StableCow; time: number } | null = null
  private pail?: GameObjects.Image
  private brushes: GameObjects.Image[] = []
  private calves: { calf: Calf; image: GameObjects.Image }[] = []
  private heart?: GameObjects.Image
  /** Who is at home, and what they say. */
  private occupants?: Occupants
  /** All storeys of a home, and the pictures of the one that is seen. */
  private storeys: Interior[] = []
  private seen: GameObjects.Image[] = []
  /**
   * Whoever comes up the stairs has to let go before going down again. Until then
   * they stay this far from the wall.
   */
  private arrived = 0
  /** The stairs from which the player came, while still in front of them. */
  private came?: Flight
  private tell!: Visit['tell']
  private across!: Visit['across']
  private night = false
  private readonly family = new Map<
    Occupant,
    { figure: GameObjects.Image; words: GameObjects.Image }
  >()
  private dog?: GameObjects.Image
  private snores: GameObjects.Image[] = []
  private petting = false
  /** Seconds since the player came in. */
  private since = 0
  private man!: Walker
  private store!: TextureStore
  private keys!: Keys
  private stamina!: Stamina
  private live!: Visit['live']
  private bar!: GameObjects.Graphics
  private figure!: GameObjects.Image
  private shadow!: GameObjects.Image
  private readonly taken = new Map<Canvas, string>()
  private readonly steps = new Map<string, Canvas>()

  constructor() {
    super('house')
  }

  create(visit: Visit) {
    const { night, stamina, offer, shop, cellar } = visit
    this.home = visit.home
    this.spot = this.told = undefined
    this.sitting = this.settling = false
    this.stamina = stamina
    this.live = visit.live
    this.offer = offer
    this.shopping = shop
    this.cellar = cellar
    this.station = visit.station
    this.yard = visit.yard
    this.milking = null
    this.lines = []
    this.counter = false
    this.taproom = this.evening = this.lessons = undefined
    this.shelf = null
    this.since = 0
    this.herd.clear()
    this.brushes = []
    this.calves = []
    this.heart = this.dog = undefined
    this.occupants = undefined
    this.family.clear()
    this.snores = []
    this.petting = false
    const inside = layout(visit)
    this.storeys = Array.isArray(inside) ? inside : []
    this.seen = []
    this.arrived = 0
    this.came = undefined
    this.tell = visit.tell
    this.night = night
    this.house = Array.isArray(inside)
      ? inside.find(({ level }) => level === 0)!
      : inside
    this.man = { x: this.house.door!, y: this.house.h - 1, side: 3, step: 0 }
    // Whoever comes from the wheel stands behind the seats.
    if (visit.home?.inside && this.house instanceof Motorhome)
      Object.assign(this.man, { ...this.house.aisle, side: 1 })
    if (this.house instanceof CowHall) {
      const east = !visit.home && visit.door === 1
      Object.assign(this.man, {
        x: east ? this.house.w - 4 : 4,
        y: this.house.alley,
        side: east ? 1 : 2,
      })
    }
    this.across = visit.across
    this.store = new TextureStore(this.textures)
    this.steps.clear()
    const { house } = this
    if (house instanceof Shop) this.fillShop(house, night)
    else if (house instanceof Stable) this.fillStable(house, night)
    else if (house instanceof CowHall) this.fillCowHall(house, night)
    else if (house instanceof Brewery) this.fillBrewery(house, visit, night)
    else if (house instanceof Pub) this.fillPub(house, night)
    else if (house instanceof School) this.fillSchool(visit)
    else if (house instanceof Motorhome) this.fillMotorhome(house, night)
    else if (house instanceof StationHall) this.fillHall(house, night)
    else {
      if (visit.company)
        this.occupants = new Occupants(this.storeys, visit.company)
      this.fillHome(house)
      if (this.storeys.length > 1 && !explained && visit.company) {
        explained = true
        this.tell(
          'Über die Treppen in der Rückwand geht es in die anderen Etagen: einfach hineinlaufen.',
        )
      }
    }
    this.shadow = this.show(shadow(), 0, 0, 0).setVisible(false)
    this.figure = this.show(this.picture(), 0, 0, 0)

    this.bar = this.add.graphics().setDepth(1e6)
    this.keys = walkKeys(this.input)
    this.input.keyboard!.on('keydown-SPACE', this.jump, this)
    this.input.keyboard!.on('keydown', visit.press)
    this.resize()
    this.cameras.main.fadeIn(200)
    this.scale.on(Scale.Events.RESIZE, this.resize, this)
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown-SPACE', this.jump, this)
      this.input.keyboard?.off('keydown', visit.press)
      this.shopping.browse(null)
      this.taproom?.close()
      this.evening?.close()
      this.scale.off(Scale.Events.RESIZE, this.resize, this)
      this.store.clear()
      this.taken.clear()
    })
  }

  private fillShop(shop: Shop, night: boolean) {
    this.show(shop.shell(night), -EDGE, -EDGE - WALL, -1)
    for (const stand of shop.stands) {
      const c = stand.draw()
      this.show(c, stand.x, stand.y - c.h + 1, stand.y)
    }
    for (const { look, seat } of shop.folk()) {
      const c = person(look, seat.side, 0, seat.sits)
      // In front of the chair
      this.show(c, seat.x - c.w / 2, seat.y + 1 - c.h, seat.y + 0.5)
    }
  }

  private fillHall(hall: StationHall, night: boolean) {
    const trains = this.station.departures().slice(0, LINES)
    this.show(hallShell(hall, trains.length, night), -EDGE, -EDGE - WALL, -1)
    for (const stand of hall.stands) {
      const c = stand.draw()
      this.show(c, stand.x, stand.y - c.h + 1, stand.y)
    }
    const nought = this.once('digit0', () => digit(0))
    this.lines = trains.map((_, n) => {
      const y = BOARD.line(n)
      return {
        goal: this.show(nought, BOARD.x + 3, y, 0),
        digits: BOARD.digits.map((x) => this.show(nought, x, y, 0)),
      }
    })
    this.countDown()
  }

  /** Shows on the board where the next trains go, and in how many minutes and seconds. */
  private countDown() {
    const trains = this.station.departures()
    this.lines.forEach(({ goal, digits }, i) => {
      const to = goalOf(trains[i]),
        time = shownTime(trains[i].seconds)
      goal.setTexture(this.key(this.once(to, () => goalPicture(to))))
      digits.forEach((image, k) =>
        image.setTexture(
          this.key(this.once(`digit${time[k]}`, () => digit(time[k]))),
        ),
      )
    })
  }

  /** Whoever stands at the counter can ask. */
  private queue(hall: StationHall) {
    this.countDown()
    const near = hall.atCounter(this.man.x, this.man.y)
    if (near === this.counter) return
    this.counter = near
    this.offer(
      near
        ? [{ label: 'Auskunft', button: 'A', run: () => this.station.ask() }]
        : [],
    )
  }

  private fillBrewery(house: Brewery, visit: Visit, night: boolean) {
    this.show(breweryShell(house, night), -EDGE, -EDGE - WALL, -1)
    for (const stand of house.stands) {
      const c = stand.draw()
      this.show(c, stand.x, stand.y - c.h + 1, stand.y)
    }
    this.taproom = new Taproom(
      house,
      this.cellar,
      (visit as House).building,
      this.man,
      this.stage,
    )
  }

  /** How the brewery and the pub show their pictures. */
  private readonly stage: Stage = {
    show: (...what) => this.show(...what),
    change: (image, c, x, y, depth) =>
      image
        .setTexture(this.key(c))
        .setPosition(Math.floor(x * PX), Math.floor(y * PX))
        .setDepth(depth),
    once: (key, draw) => this.once(key, draw),
  }

  private fillPub({ greek }: Pub, night: boolean) {
    const { shopping } = this
    this.evening = new Evening({
      greek,
      cellar: this.cellar,
      stage: this.stage,
      man: this.man,
      clock: shopping.clock(),
      night,
      order: () =>
        shopping.browse(shopping.browsing ? null : greek ? 'taverna' : 'pub'),
      leaveBar: () => shopping.browse(null),
      tell: this.tell,
      sound: (effect, volume) => sound.effect(effect, volume),
    })
    this.house = this.evening.pub
  }

  private fillSchool({ night, rain, tell }: Visit) {
    this.lessons = new SchoolDay({
      stage: this.stage,
      man: this.man,
      clock: () => this.shopping.clock(),
      night,
      rain,
      tell,
      sound: (effect, volume) => sound.effect(effect, volume),
    })
    this.house = this.lessons.school
  }

  /** The player walks into the stairs of the pub, or not. */
  private changeStorey(evening: Evening, push: number) {
    if (!evening.useStairs(push)) return
    this.house = evening.pub
    sound.effect('wood', 0.8)
    this.cameras.main.fadeIn(180)
  }

  /** The names of all in the brewery or the pub, above their heads. */
  private writeNames(room: Taproom | Evening) {
    const { scrollX, scrollY, zoom } = this.cameras.main,
      size = zoom * this.scale.zoom
    this.cellar.names(
      room.everybody().map(({ id, x, y }) => ({
        id,
        x: (x * PX - scrollX) * size,
        y: ((y - 33) * PX - scrollY) * size,
      })),
    )
  }

  /** Shows one storey of a home; the one seen before goes. */
  private showStorey(house: Interior) {
    for (const image of this.seen) image.destroy()
    this.snores = []
    const { level } = house,
      put = (
        key: string,
        draw: () => Canvas,
        x: number,
        y: number,
        z: number,
      ) => {
        const image = this.show(this.once(`${level}${key}`, draw), x, y, z)
        this.seen.push(image)
        return image
      }
    this.seen = []
    put('shell', () => shell(house, this.night), -EDGE, -EDGE - WALL, -1)
    for (const room of house.rooms.slice(1))
      put(
        'wall',
        () => partition(house),
        room.x - PARTITION,
        -WALL,
        house.partition,
      )
    house.pieces.forEach((p, i) => {
      const asleep = this.occupants?.beds.get(p)
      if (asleep) {
        const c = this.once(`${level}bed${i}`, () => slept(p, asleep))
        put(`bed${i}`, () => c, p.x - 1, p.y + 1 - c.h, p.y)
        this.snores.push(
          put('snore', () => sleepPart(0).c, p.x + p.w / 2, p.y - p.h, 1e5),
        )
      }
      // The outline adds one unit on every side.
      else put(`piece${i}`, () => furniture(p), p.x - 1, p.y - p.h - 1, p.y)
    })
  }

  private fillHome(house: Interior) {
    this.showStorey(house)
    const { occupants } = this
    if (!occupants) return
    for (const who of occupants.awake)
      this.family.set(who, {
        figure: this.show(pose(who.look, 0, 0), 0, 0, 0),
        words: this.show(bubble('…'), 0, 0, 1e5).setVisible(false),
      })
    if (occupants.dog) {
      const { x, y } = occupants.dog
      this.dog = this.show(this.dogPicture(0), x - 13, y - 19, y)
      this.heart = this.show(bubble(HEART), x - 4, y - 32, 1e5)
    }
    this.liveTogether(occupants, 0, house)
  }

  /** Goes up or down to another storey. */
  private climb({ to, land, look }: Flight) {
    const next = this.storeys.find(({ level }) => level === to)!
    this.house = next
    this.arrived = next.landing(land)
    Object.assign(this.man, {
      x: land,
      y: this.arrived,
      side: 0,
      step: 0,
      air: 0,
    })
    this.came = next.beside(land)
    this.showStorey(next)
    if (this.occupants) this.liveTogether(this.occupants, 0, next)
    sound.effect('wood', look === 'pole' ? 1 : 0.8)
    this.cameras.main.fadeIn(180)
    this.tell(next.name)
  }

  /** Has the player walked into the stairs? */
  private useStairs(
    house: Interior,
    aside: number,
    push: number,
    seconds: number,
  ) {
    if (this.arrived) {
      // Back in the room, until the player lets go.
      this.man.y = Math.max(this.man.y, this.arrived)
      if (push > -0.3) this.arrived = 0
      return
    }
    const { man } = this,
      there = house.beside(man.x)
    if (this.came && there !== this.came) this.came = undefined
    if (push > -0.3) return
    const near = man.y < 10 && there
    if (near) {
      // Whoever walks up right beside them is led to the middle of the steps.
      const way = near.x - man.x,
        x = man.x + Math.sign(way) * Math.min(Math.abs(way), LEAD * seconds)
      // But not who came from there and walks away.
      const leaves = this.came && way * aside < -0.3 * Math.abs(way)
      if (!leaves && fits(house, x, man.y)) man.x = x
    }
    const flight = house.flight(man.x, man.y - 3)
    if (flight) this.climb(flight)
  }

  private dogPicture(frame: number) {
    const { coat } = this.occupants!.dog!
    return this.once(`dog${frame}`, () => dog(DOGS[coat], 2, frame))
  }

  /** Those at home walk around, sit, sleep and say hello. */
  private liveTogether(
    occupants: Occupants,
    seconds: number,
    { level }: Interior,
  ) {
    occupants.update(seconds, this.man, level)
    for (const [who, { figure, words }] of this.family) {
      const c = pose(who.look, who.side, Math.floor(who.step) % 4, who.faces),
        x = who.x - c.w / 2,
        y = who.y + 1 - c.h,
        here = who.level === level
      figure
        .setVisible(here)
        .setTexture(this.key(c))
        .setPosition(Math.floor(x * PX), Math.floor(y * PX))
        .setDepth(who.depth)
      words.setVisible(here && !!who.words)
      if (!who.words || !here) continue
      const said = this.once(`"${who.words}`, () => bubble(who.words))
      words
        .setTexture(this.key(said))
        .setPosition(
          Math.floor((who.x - said.w / 2) * PX),
          Math.floor((y - said.h) * PX),
        )
    }
    const part = (this.since / 2.4) % 1
    this.snores.forEach((image) =>
      image.setTexture(this.key(sleepPart(Math.floor(part * 3)).c)),
    )
    if (!occupants.dog) return
    const happy = occupants.dog.happy > 0,
      below = occupants.dog.level === level
    this.dog!.setVisible(below)
    // It wags its tail, faster while somebody strokes it.
    this.dog!.setTexture(
      this.key(
        this.dogPicture(Math.floor(this.since * (happy ? 9 : 2)) % 2 ? 2 : 0),
      ),
    )
    this.heart!.setVisible(happy && below)
    const near = occupants.nearDog(this.man, level)
    if (near === this.petting) return
    this.petting = near
    this.offer(
      near
        ? [{ label: 'Streicheln', button: 'A', run: () => this.petDog() }]
        : [],
    )
  }

  private petDog() {
    const dog = this.occupants?.dog
    if (!dog) return
    this.man.side = dog.x < this.man.x ? 1 : 2
    dog.happy = 2.5
  }

  private fillMotorhome(house: Motorhome, night: boolean) {
    this.show(motorhomeShell(house, night), -EDGE, -EDGE - WALL, -1)
    for (const f of house.fittings) {
      const c = fitting(f, house.kind),
        // The wheel stands out to the left of the dashboard.
        left = f.kind === 'dash' ? 5 : 1,
        image = this.show(c, f.x - left, f.y - c.h + 1, f.y)
      if (f.kind === 'bed') this.bed = image
      if (f.kind === 'kitchen') this.stove = image
    }
    if (house.kind === 'alcove') this.show(ladder(), 191, -30, 24.5)
    this.dream = this.show(sleepPart(0).c, 0, 0, 1e5).setVisible(false)
    if (night)
      this.show(dusk(house), 0, -WALL, 1e4).setBlendMode(BlendModes.MULTIPLY)
  }

  /** Tells what the player can do in the motorhome, by button and with the key E. */
  private tellSpot() {
    const { sitting, spot } = this,
      { asleep, busy } = this.home!.camping,
      label =
        asleep || sitting
          ? 'Aufstehen'
          : busy
            ? 'Abbrechen'
            : spot && USES[spot]
    if (label === this.told) return
    this.told = label
    this.offer(label ? [{ label, button: 'A', run: this.use }] : [])
  }

  private readonly use = () => {
    const { home, house, man, spot } = this
    if (!(house instanceof Motorhome) || !home) return
    if (home.camping.busy) home.camping.stop()
    else if (this.sitting) this.standUp(house)
    else if (spot === 'kitchen') home.camping.cook()
    else if (spot === 'wheel') {
      if (home.drive()) this.goOut()
      return
    } else if (spot === 'bed') {
      this.settling = true
      home.camping.lieDown()
    } else if (spot === 'table') {
      this.settling = this.sitting = true
      Object.assign(man, { ...house.seat(man.x), side: 0, step: 0, air: 0 })
    }
  }

  private standUp(house: Motorhome) {
    this.sitting = false
    this.man.y = house.seats[0].y + 5
  }

  /** Is the player in bed, at the stove or at the table, and so does not walk? */
  private stays(house: Motorhome, x: number, y: number, seconds: number) {
    const { camping } = this.home!
    camping.update(seconds)
    const still = Math.hypot(x, y) < 0.15
    if (still) this.settling = false
    else if (!this.settling) {
      if (camping.busy) camping.stop()
      if (this.sitting) this.standUp(house)
    }
    this.spot = house.near(this.man)
    this.tellSpot()
    const { asleep, busy } = camping
    // Whoever cooks looks at the stove.
    if (busy) this.man.side = 3
    this.bed!.setTexture(
      this.key(
        asleep
          ? this.once('asleep', () => bed(house.kind, own.look))
          : this.once('bed', () => bed(house.kind)),
      ),
    )
    const flame = busy && !asleep ? 1 + (Math.floor(this.since * 8) % 2) : 0
    this.stove!.setTexture(
      this.key(this.once(`stove${flame}`, () => kitchen(flame))),
    )
    const part = (this.since / 2.4) % 1
    this.dream!.setVisible(asleep)
      .setTexture(this.key(sleepPart(Math.floor(part * 3)).c))
      .setPosition((14 + part * 6) * PX, (8 - part * 16) * PX)
    return busy || this.sitting
  }

  private goOut() {
    sound.effect('door')
    this.scene.stop()
    this.scene.wake('map')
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
    this.brushes = [this.show(brush(0), 105, stable.cows.at(-1)!.y - 38, 1e3)]
    this.settleHerd(stable)
  }

  /** The large cowshed: what stands along the alley, and the pen of the calves. */
  private fillCowHall(hall: CowHall, night: boolean) {
    const { w, h } = hall,
      [back, front] = HALL.walls
    this.show(hallFloor(hall, night), -EDGE, -EDGE - WALL, -1)
    for (const y of [back, front]) this.show(lowWall(w), 0, y - 9, y - 0.5)
    // The cows in the back put their heads through below the rail.
    this.show(feedRail(w), 0, back - 28, back + 5.5)
    this.show(feedRail(w), 0, front - 28, front)
    for (const x of HALL.posts)
      for (const y of [back - 1, front + 1]) this.show(post(), x - 4, y - 82, y)
    this.brushes = HALL.brushes.map((x) => this.show(brush(0), x + 2, 46, 86))
    this.show(penFront(HALL.pen), 0, HALL.fence - 14, HALL.fence)
    this.show(penSide(h - HALL.fence), HALL.pen - 2, HALL.fence - 13, h)
    this.calves = hall.calves.map((calf) => ({
      calf,
      image: this.show(calfPicture(calf, 0), 0, 0, calf.y),
    }))
    this.settleHerd(hall)
  }

  private settleHerd(stable: Cowshed) {
    for (const cow of stable.cows)
      this.herd.set(cow, this.show(stableCow(cow, 0), 0, 0, cow.y))
    this.heart = this.show(bubble(HEART), 0, 0, 1e5).setVisible(false)
    this.pail = this.show(pail(0), 0, 0, 0).setVisible(false)
    this.graze(stable)
  }

  /** The cows eat, chew and enjoy being petted. */
  private graze(stable: Cowshed) {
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
          Math.floor((cow.side % 3 ? cow.y - 48 : cow.face - 46) * PX),
        )
    }
    const turn = Math.floor(this.since * 8) % 2
    const turned = this.key(this.once(`brush${turn}`, () => brush(turn)))
    for (const image of this.brushes) image.setTexture(turned)
    for (const { calf, image } of this.calves) {
      const pose = Math.floor((this.since + calf.luck * 9) * 2) % 7 < 2 ? 1 : 0,
        c = this.once(`calf${calf.lying}${calf.side}${pose}`, () =>
          calfPicture(calf, pose),
        )
      image
        .setTexture(this.key(c))
        .setPosition(
          Math.floor((calf.x - c.w / 2) * PX),
          Math.floor((calf.y + 1 - c.h) * PX),
        )
    }
    const cow = stable.near(this.man),
      next = cow && this.yard.next(stable.number(cow))
    if (!cow || this.milking) return this.offer([])
    this.offer([
      ...(next
        ? [
            {
              label: next === 'feed' ? 'Füttern' : 'Melken',
              button: 'A' as const,
              run: () => this.care(stable, cow, next),
            },
          ]
        : []),
      {
        label: 'Streicheln',
        button: next ? 'L1' : 'A',
        run: () => this.pet(),
      },
    ])
  }

  /** A cow that has eaten stands still to be milked. */
  private care(stable: Cowshed, cow: StableCow, what: 'feed' | 'milk') {
    this.man.side = facing(cow, this.man)
    if (what === 'milk') {
      this.milking = { cow, time: 0 }
      sound.effect('pour', 0.7)
      return
    }
    this.yard.feed(stable.number(cow))
    cow.happy = this.since + 2.5
  }

  /** The bucket under the cow fills. Whoever walks away stops. */
  private fillPail(stable: Cowshed, seconds: number, moved: boolean) {
    const { milking } = this
    if (!milking) return
    const { cow } = milking
    milking.time += seconds
    const full = milking.time >= MILKING
    if (full) this.yard.milk(stable.number(cow))
    if (full || moved) this.milking = null
    const step = Math.min(3, Math.floor((milking.time / MILKING) * 4))
    this.pail!.setVisible(!!this.milking)
      .setTexture(this.key(this.once(`pail${step}`, () => pail(step))))
      .setPosition(
        Math.floor((cow.x + [8, -2, -10, 8][cow.side]) * PX),
        Math.floor((cow.y - 10) * PX),
      )
      .setDepth(cow.y + 0.5)
  }

  private cowPicture(cow: StableCow, pose: number) {
    return this.once(`cow${cow.doing}${cow.coat}${cow.side}${pose}`, () =>
      stableCow(cow, pose),
    )
  }

  private pet() {
    if (!(this.house instanceof Cowshed)) return
    const cow = this.house.near(this.man)
    if (!cow) return
    this.man.side = facing(cow, this.man)
    cow.happy = this.since + 2.5
    sound.effect('moo', 0.8)
  }

  jump() {
    if (this.evening?.press()) return
    if (this.lessons?.seated) return
    if (this.man && !this.sitting && !this.home?.camping.busy) jump(this.man)
  }

  update(_time: number, delta: number) {
    const { house, man } = this
    this.since += Math.min(0.1, delta / 1000)
    choosing(man)
    if (house instanceof Cowshed) {
      this.graze(house)
      // Now and then one of them calls.
      if (Math.random() < delta / 14000)
        sound.effect('moo', 0.35, Math.random() * 1.6 - 0.8)
    }
    this.live(Math.min(0.1, delta / 1000))
    const push = direction(this.input, this.keys),
      { evening } = this,
      resting =
        (house instanceof Motorhome &&
          this.stays(house, ...push, Math.min(0.1, delta / 1000))) ||
        evening?.update(Math.min(0.1, delta / 1000), this.since, ...push) ||
        this.lessons?.update(Math.min(0.1, delta / 1000), this.since, ...push),
      [x, y] = resting ? [0, 0] : push,
      foot = footOf(man),
      up = jumping(man),
      pace = this.stamina.update(
        Math.min(0.1, delta / 1000),
        moves(x, y),
        this.keys.SHIFT.isDown,
        held.gas,
      )
    if (house instanceof Cowshed)
      this.fillPail(house, Math.min(0.1, delta / 1000), moves(x, y))
    for (let left = Math.min(0.1, delta / 1000); left > 0; left -= 1 / 60)
      walk(house, man, x, y, Math.min(left, 1 / 60), pace)
    fall(man, Math.min(0.1, delta / 1000))
    if (up && !jumping(man)) sound.effect('wood', 0.9)
    else if (footOf(man) && footOf(man) !== foot) sound.effect('wood', 0.5)
    if (house instanceof CowHall) {
      const gate = house.out(man.x)
      if (gate !== null) {
        this.across(gate)
        return this.goOut()
      }
    }
    // At the end of the day the caretaker sees everybody out.
    if (man.y > house.h + 6 || this.lessons?.over) return this.goOut()
    if (house instanceof Shop) this.reach(house)
    if (house instanceof StationHall) this.queue(house)
    if (house instanceof Interior) {
      if (this.occupants)
        this.liveTogether(this.occupants, Math.min(0.1, delta / 1000), house)
      this.useStairs(house, x, y, Math.min(0.1, delta / 1000))
    }
    const { taproom } = this
    taproom?.update(Math.min(0.1, delta / 1000), this.since)
    if (evening) this.changeStorey(evening, y)
    const news = taproom?.news() ?? evening?.news() ?? this.lessons?.news()
    if (news) this.offer(news)
    const c = this.picture()
    this.figure
      .setVisible(!this.home?.camping.asleep)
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
    this.stamina.bar(man.x, man.y - 30 - height(man), 1, (x, y, w, h, colour) =>
      this.bar
        .fillStyle(colour)
        .fillRect(Math.round(x * PX), Math.round(y * PX), w * PX, h * PX),
    )
    this.follow()
    const room = taproom ?? evening
    if (room) this.writeNames(room)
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
    if (this.taproom || this.evening)
      return this.cellar.figure(own.look, this.man, this.cellar.gear())
    const f = jumping(this.man) ? 1 : Math.floor(this.man.step) % 4
    return pose(own.look, this.man.side, f, this.sitting)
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

  /** So many pixels of the page a unit takes. */
  private get unit() {
    return this.cameras.main.zoom * this.scale.zoom * PX
  }

  /** Shows the whole house if it fits, and else the part around the player. */
  private follow() {
    const { house, man } = this,
      camera = this.cameras.main,
      // The stairs must not lie below the small map and the buttons.
      [left, right] = (
        house instanceof Motorhome
          ? [0, NOSE - 8]
          : house instanceof Interior || house instanceof Pub
            ? besides()
            : [0, 0]
      ).map((n) => 16 + n / (house instanceof Motorhome ? 1 : this.unit)),
      at = (middle: number, seen: number, from: number, to: number) =>
        Math.floor(
          (to - from <= seen
            ? (from + to - seen) / 2
            : Math.max(from, Math.min(to - seen, middle - seen / 2))) * PX,
        )
    camera.setScroll(
      at(man.x, this.scale.width / camera.zoom / PX, -left, house.w + right),
      at(
        // Whoever bowls wants to see the pins below the displays.
        man.y - (this.evening?.playing ? 67 : 12),
        this.scale.height / camera.zoom / PX,
        -WALL - 16,
        house.h + 24,
      ),
    )
  }
}
