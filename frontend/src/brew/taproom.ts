import type { GameObjects } from 'phaser'

import type { GearSeen } from '../gear/gear'
import type { Canvas, Look } from '../map/art'
import { type Brewery, shelfOf, type Spot } from '../map/brewery'
import { glass, spoon, steam } from '../map/breweryArt'
import type { Action } from '../map/hud'
import type { Building } from '../map/map'
import { height, type Walker } from '../map/player'
import type { Mark } from '../marks/marks'
import { FEET } from '../gear/look'
import type { Food } from '../play/pantry'
import { type Beer, BEER_NAMES } from './beer'
import type { Brewing } from './brewing'

/** Somebody else in the brewery. Their place is the one in the room. */
export interface Companion extends Walker {
  id: number
  look: Look
  gear?: GearSeen
  brews: boolean
}

/** What the brewery needs from the village, which sleeps meanwhile. */
export interface Cellar {
  brewing: Brewing
  /** The player came in, or went out again. */
  enter(man: Walker | null): void
  /** Goes on with what does not sleep. Call it for every frame. */
  update(seconds: number): void
  company(): Companion[]
  /** The beer in the player's hand. */
  holds(): Beer | null
  drink(): void
  /** What the player has in hand to eat or to drink, beer or not. */
  snack(): Food | null
  /** The beer that stands at a place of the map. */
  beer(at: { x: number; y: number }): Mark | undefined
  take(id: number): void
  putDown(at: { x: number; y: number }): void
  figure(look: Look, man: Walker, gear?: GearSeen): Canvas
  /** What others see in the player's hands. */
  gear(): GearSeen | undefined
  /** Writes the names above these places, in pixels of the canvas. */
  names(all: { id: number | 'own'; x: number; y: number }[]): void
}

/** How the scene shows a picture; all in units. */
export interface Stage {
  show(c: Canvas, x: number, y: number, depth: number): GameObjects.Image
  change(
    image: GameObjects.Image,
    c: Canvas,
    x: number,
    y: number,
    depth: number,
  ): void
  once(key: string, draw: () => Canvas): Canvas
}

/** The kettle of the brewery that is nearest to who brews. */
const kettleOf = (house: Brewery, { x }: { x: number }) =>
  house.stands
    .filter(({ spot }) => spot === 'vat')
    .sort(
      (a, b) => Math.abs(a.x + a.w / 2 - x) - Math.abs(b.x + b.w / 2 - x),
    )[0]

/** What happens in the brewery: brewing, the casks, the beer on the counter and the others. */
export class Taproom {
  private readonly house: Brewery
  private readonly cellar: Cellar
  private readonly building: Building
  private readonly man: Walker
  private readonly stage: Stage
  private readonly glasses: GameObjects.Image[]
  private readonly guests = new Map<number, GameObjects.Image>()
  /** Steam and a spoon for everybody who brews. */
  private readonly work = new Map<number, GameObjects.Image[]>()
  private told = ''

  constructor(
    house: Brewery,
    cellar: Cellar,
    building: Building,
    man: Walker,
    stage: Stage,
  ) {
    this.house = house
    this.cellar = cellar
    this.building = building
    this.man = man
    this.stage = stage
    this.glasses = house.places.map(({ x, y }) =>
      stage.show(glass('lager'), x, y, 1e3).setVisible(false),
    )
    cellar.enter(man)
  }

  private get spot(): Spot | null {
    return this.house.reach(this.man.x, this.man.y)
  }

  private at(n: number) {
    return shelfOf(this.building, n)
  }

  /** The nearest place on the counter that has a beer, or that has none. */
  private place(full: boolean): number | undefined {
    const { places } = this.house,
      far = (n: number) => Math.abs(places[n].x - this.man.x)
    return places
      .map((_, n) => n)
      .filter((n) => !!this.cellar.beer(this.at(n)) === full)
      .sort((a, b) => far(a) - far(b))[0]
  }

  /** What can be done where the player stands; the first is on the key E. */
  actions(): Action[] {
    const { cellar, spot } = this,
      { brewing } = cellar,
      list: Action[] = []
    if (brewing.busy) return brewing.actions()
    if (spot === 'vat')
      list.push({
        label: 'Brauen',
        button: 'A',
        run: () => brewing.choose('barn'),
      })
    else if (spot === 'cellar')
      list.push({
        label: 'Fässer',
        button: 'A',
        run: () => brewing.casks('barn'),
      })
    else if (spot === 'counter') {
      if (cellar.holds() && this.place(false) !== undefined)
        list.push({
          label: 'Hinstellen',
          button: 'A',
          run: () => cellar.putDown(this.at(this.place(false)!)),
        })
      if (this.place(true) !== undefined)
        list.push({
          label: 'Nehmen',
          button: list.length ? 'R1' : 'A',
          run: () => cellar.take(cellar.beer(this.at(this.place(true)!))!.id),
        })
    }
    if (cellar.holds())
      list.push({
        label: 'Trinken',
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
    this.told = told
    return list
  }

  update(seconds: number, time: number) {
    const { cellar, house, stage, man } = this
    cellar.update(seconds)
    if (cellar.brewing.busy) man.side = 3
    this.glasses.forEach((image, n) => {
      const mark = cellar.beer(this.at(n)),
        beer = mark && BEER_NAMES[mark.sort]
      image.setVisible(!!beer)
      if (!beer) return
      const c = glass(beer),
        { x, y } = house.places[n]
      stage.change(image, c, x - c.w / 2, y - c.h, 1e3)
    })
    const here = cellar.company(),
      gone = new Set(this.guests.keys())
    for (const one of here) {
      gone.delete(one.id)
      const c = cellar.figure(one.look, one, one.gear)
      let image = this.guests.get(one.id)
      if (!image) this.guests.set(one.id, (image = stage.show(c, 0, 0, 0)))
      stage.change(
        image,
        c,
        one.x - c.w / 2,
        one.y + 1 - Math.min(c.h, FEET) - height(one),
        one.y,
      )
    }
    for (const id of gone) {
      this.guests.get(id)!.destroy()
      this.guests.delete(id)
    }
    // Player numbers begin at 1.
    this.stir(
      [
        ...(cellar.brewing.busy ? [{ id: 0, x: man.x, y: man.y }] : []),
        ...here.filter(({ brews }) => brews),
      ],
      time,
    )
  }

  private stir(brewers: { id: number; x: number; y: number }[], time: number) {
    const { stage, house } = this,
      frame = Math.floor(time * 8) % 9,
      left = Math.floor(time * 2) % 2 === 0
    for (const [id, images] of this.work)
      if (!brewers.some((one) => one.id === id)) {
        for (const image of images) image.destroy()
        this.work.delete(id)
      }
    for (const { id, x, y } of brewers) {
      const kettle = kettleOf(house, { x }),
        cloud = stage.once(`steam${frame}`, () => steam(frame)),
        tool = stage.once(`spoon${left}`, () => spoon(left))
      let images = this.work.get(id)
      if (!images)
        this.work.set(
          id,
          (images = [stage.show(cloud, 0, 0, 0), stage.show(tool, 0, 0, 0)]),
        )
      const top = kettle.y - kettle.draw().h
      stage.change(
        images[0],
        cloud,
        kettle.x + kettle.w / 2 - cloud.w / 2,
        top - 10,
        kettle.y + 0.1,
      )
      stage.change(images[1], tool, x - tool.w / 2, y - 34, y - 0.1)
    }
  }

  /** Everybody in the room, for their names. */
  everybody() {
    return [
      { id: 'own' as const, x: this.man.x, y: this.man.y },
      ...this.cellar.company(),
    ]
  }

  close() {
    this.cellar.brewing.close()
    this.cellar.enter(null)
  }
}
