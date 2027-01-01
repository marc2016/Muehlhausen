import { BlendModes, type GameObjects, type Scene, Textures } from 'phaser'

import {
  wintry,
  ofYear,
  type Canvas,
  christmasTree,
  giebel,
  hash,
  mk,
  raw,
  rgb,
  mix,
  type YearSeason,
  streetLamp,
  tree,
  win,
} from '../map/art'
import { type Moment, VillageClock } from '../map/calendar'
import { Fireworks } from '../map/fireworks'
import { species } from '../map/foliage'
import { house, roofOf, windowsOf } from '../map/houses'
import { Insects } from '../map/insects'
import { inBloom, plant, type PlantName } from '../map/plants'
import { Snow, snowfall } from '../map/snow'
import { type Light, sunHeight } from '../map/sun'
import { TextureStore } from '../map/textures'
import { bird, type BirdName } from '../map/birds'
import {
  cloud,
  glow,
  ground,
  HILL,
  hills,
  HOUSES,
  race,
  star,
  wheel,
} from './pictures'
import { animalsOf, crowd, type Plot, skyAt, street } from './plan'
import { Walker } from './walkers'

// All places here are in pixels of the art; the art of the map counts two for a unit.

/** From the foot of the houses to the street, and how wide that is. */
const YARD = 14,
  ROAD = 64
/** The mill wheel has as many pictures until it looks the same again. */
const TURNS = 6
const MEADOW: Record<YearSeason, PlantName[]> = {
  fruehling: ['daisy', 'dandelion', 'grass', 'buttercup', 'grass'],
  sommer: ['clover', 'yarrow', 'buttercup', 'tallgrass', 'daisy', 'grass'],
  herbst: ['grass', 'yarrow', 'tallgrass', 'mushrooms'],
  winter: ['stalks'],
}

const D = {
  sky: 0,
  sun: 1,
  farHills: 2,
  clouds: 3,
  hills: 4,
  rockets: 5,
  /** From here on by the place of the feet. */
  ground: 10,
  glow: 1e5,
  air: 1e5 + 1,
}

interface Cloud {
  image: GameObjects.Image
  speed: number
}
interface Bird {
  image: GameObjects.Image
  name: BirdName
  x: number
  y: number
  speed: number
  time: number
}
/** Several pictures that take turns. */
interface Turning {
  image: GameObjects.Image
  keys: string[]
  /** Pictures per second. */
  rate: number
}
interface Smoke {
  x: number
  y: number
  age: number
}

const number = (light: Light) =>
  (Math.round(light[0]) << 16) |
  (Math.round(light[1]) << 8) |
  Math.round(light[2])

/** The village behind the logo. It lives in its own layer with its own camera. */
export class TitleVillage {
  readonly layer: GameObjects.Layer
  private readonly scene: Scene
  readonly clock = new VillageClock(location.search)
  private readonly store: TextureStore
  /** Drawn pictures by name, for the season that shows. */
  private pictures = new Map<string, Canvas>()
  private keys = new Map<Canvas, string>()

  private moment!: Moment
  private nextLook = 0
  private width = 0
  private height = 0
  /** Where the houses stand. */
  private base = 0
  /** Below this are the texts. */
  private floor = 0
  private textWidth = 0

  private readonly sky: GameObjects.Graphics
  private readonly sparks: GameObjects.Graphics
  private readonly air: GameObjects.Graphics
  private sun!: GameObjects.Image
  /** Takes the colour of the light. */
  private lit: (GameObjects.Image | GameObjects.TileSprite)[] = []
  /** Shines at night, at most as strongly as given. */
  private shining: { image: GameObjects.Image; most: number }[] = []
  private clouds: Cloud[] = []
  private birds: Bird[] = []
  private turning: Turning[] = []
  private walkers: { who: Walker; image: GameObjects.Image }[] = []
  private chimneys: { x: number; y: number }[] = []
  private smoke: Smoke[] = []
  private flowers: { x: number; y: number }[] = []
  private time = 0

  private readonly insects = new Insects()
  private readonly fireworks = new Fireworks()
  private readonly snow = new Snow()

  constructor(scene: Scene) {
    this.scene = scene
    this.store = new TextureStore(scene.textures)
    this.layer = scene.add.layer()
    this.sky = scene.add.graphics().setDepth(D.sky)
    this.sparks = scene.add.graphics().setDepth(D.rockets)
    this.air = scene.add.graphics().setDepth(D.air)
    this.layer.add([this.sky, this.sparks, this.air])
  }

  /** How dark it is, from 0 to 1. */
  get night() {
    return this.moment.night
  }
  get season() {
    return this.moment.season
  }
  /** The upper edge of the houses, about. */
  static roofs(height: number, texts: number) {
    return height - texts - TitleVillage.meadow(height) - ROAD - YARD - 150
  }
  private static meadow(height: number) {
    return Math.max(44, Math.min(190, Math.round(height * 0.12)))
  }

  /** Fills the screen; the texts at the middle of the lower edge stay free. */
  resize(width: number, height: number, texts: { w: number; h: number }) {
    width = Math.ceil(width)
    height = Math.ceil(height)
    if (width === this.width && height === this.height) return
    this.width = width
    this.height = height
    this.floor = height - Math.ceil(texts.h)
    this.textWidth = texts.w
    this.base = this.floor - TitleVillage.meadow(height) - ROAD - YARD
    this.moment = this.clock.moment()
    this.build()
  }

  update(delta: number) {
    const seconds = Math.min(0.1, delta / 1000)
    this.time += seconds
    if ((this.nextLook -= seconds) <= 0) {
      this.nextLook = 5
      const { season, advent } = this.moment
      this.moment = this.clock.moment()
      if (this.moment.season !== season || this.moment.advent !== advent)
        this.build()
      else this.shine()
    }
    for (const { image, keys, rate } of this.turning)
      image.setTexture(keys[Math.floor(this.time * rate) % keys.length])
    for (const c of this.clouds) {
      c.image.x += c.speed * seconds
      if (c.image.x > this.width) c.image.x = -c.image.width
    }
    this.walk(seconds)
    this.fly(seconds)
    this.drawSparks(seconds)
    this.drawAir(seconds)
  }

  remove() {
    this.clear()
    this.store.clear()
  }

  // ---- What stands still

  private clear() {
    for (const image of this.lit) image.destroy()
    for (const { image } of this.shining) image.destroy()
    this.sun?.destroy()
    this.lit = []
    this.shining = []
    this.clouds = []
    this.birds = []
    this.turning = []
    this.walkers = []
    this.chimneys = []
    this.smoke = []
    this.flowers = []
  }

  private picture(name: string, draw: () => Canvas): string {
    const { season, advent } = this.moment,
      full = `${season}${advent}${name}`
    let canvas = this.pictures.get(full)
    if (!canvas) {
      this.pictures.set(full, (canvas = draw()))
      this.keys.set(canvas, this.store.take(canvas))
    }
    return this.keys.get(canvas)!
  }

  /** Adds a picture with its upper left corner at (x, y). */
  private put(key: string, x: number, y: number, depth: number) {
    const image = this.scene.add
      .image(Math.round(x), Math.round(y), key)
      .setOrigin(0)
      .setDepth(depth)
    this.layer.add(image)
    this.lit.push(image)
    return image
  }
  /** Adds a picture that stands with its middle on (x, y). */
  private stand(key: string, x: number, y: number, depth = D.ground + y) {
    return this.put(key, x, y, depth).setOrigin(0.5, 1)
  }

  private build() {
    this.clear()
    const { width, base, scene } = this,
      { season } = this.moment
    const [farther, nearer] = [false, true].map((near) =>
      this.picture(`hills${near}`, () => hills(season, near)),
    )
    for (let x = -400; x < width; x += HILL)
      this.put(farther, x, base - 215, D.farHills)
    for (let x = -120; x < width; x += HILL)
      this.put(nearer, x, base - 150, D.hills)

    const strip = (name: string, y: number, h: number, depth: number) => {
      const key = this.picture(name, () => ground(season, name === 'road')),
        tile = scene.add
          .tileSprite(0, y, width, h, key)
          .setOrigin(0)
          .setDepth(depth)
      this.layer.add(tile)
      this.lit.push(tile)
    }
    strip('grass', base - 52, this.height - base + 52, D.ground)
    strip('road', base + YARD, ROAD, D.ground + 1)

    this.buildStreet()
    this.buildMeadow()

    this.sun = scene.add.image(
      0,
      0,
      this.picture('sun', () => star(false)),
    )
    this.layer.add(this.sun.setDepth(D.sun))
    const room = Math.max(60, base - 150),
      count = Math.max(4, Math.round((width * room) / 60_000))
    for (let i = 0; i < count; i++) {
      const key = this.picture(`cloud${i % 6}`, () => cloud(i % 6)),
        // Spread evenly, but not in a row.
        x = ((i + hash(i, 2) * 0.6) / count) * width - 40,
        y = 6 + hash(i, 7) * room * 0.85,
        image = this.put(key, x, y, D.clouds)
      this.clouds.push({ image, speed: 3 + hash(i, 5) * 5 })
    }
    this.populate()
    this.shine()
  }

  private buildStreet() {
    const { season, advent } = this.moment,
      { base, width } = this,
      snow = season === 'winter'
    const widthOf = (plot: Plot) =>
      typeof plot === 'number'
        ? HOUSES[plot].w * 16 + 34
        : { mill: 330, farm: 216, barn: 246, tree: 74, fir: 70, square: 190 }[
            plot
          ]
    street(width, widthOf).forEach(({ plot, x }, i) => {
      const wide = widthOf(plot),
        middle = x + wide / 2
      // Between and behind the houses stand trees.
      const kind = (['lime', 'maple', 'birch', 'oak'] as const)[i % 4]
      this.stand(
        this.picture(`tree${i % 4}`, () => species(season, kind, i % 4)),
        x + 6,
        base - 26 - (i % 3) * 6,
        D.ground + 2,
      )
      if (typeof plot === 'number') this.buildHouse(plot, x + 12)
      else if (plot === 'farm' || plot === 'barn') this.buildFarm(plot, middle)
      else if (plot === 'mill') {
        this.buildFarm('farm', x + 118)
        const turns = Array.from({ length: TURNS }, (_, t) =>
            this.picture(`wheel${t}`, () =>
              wheel((t * Math.PI) / 8 / TURNS, snow),
            ),
          ),
          waves = Array.from({ length: 10 }, (_, t) =>
            this.picture(`race${t}`, () => race(t * 1.7, snow)),
          )
        const turn = this.stand(turns[0], x + 262, base + 4)
        this.turning.push({ image: turn, keys: turns, rate: 9 })
        const water = this.stand(waves[0], x + 262, base + 12)
        this.turning.push({ image: water, keys: waves, rate: 6 })
      } else if (plot === 'square') {
        if (advent) {
          const keys = [0, 1].map((phase) =>
              this.picture(`xmas${phase}`, () => christmasTree(snow, phase)),
            ),
            image = this.stand(keys[0], middle, base + 4)
          this.turning.push({ image, keys, rate: 1 })
          this.light(middle, base - 100, 220, 0.5, 0xffb050)
        } else
          this.stand(
            this.picture('oak', () => species(season, 'oak', 7)),
            middle,
            base + 2,
          )
      } else
        this.stand(
          this.picture(plot, () =>
            plot === 'fir'
              ? tree(season, 'tanne', 1)
              : species(season, 'fruit', 1),
          ),
          middle,
          base,
        )
      if (i % 2) {
        const at = x + 2
        this.stand(
          this.picture('lamp', () => streetLamp(snow)),
          at,
          base + 12,
        )
        this.light(at, base - 50, 70, 1, 0xffd890)
        this.light(at, base + 6, 230, 0.4, 0xffa850)
      }
    })
  }

  /** A half-timbered house or a barn, with light in two windows at night. */
  private buildFarm(plot: 'farm' | 'barn', x: number) {
    const { season } = this.moment,
      { base } = this,
      tor = plot === 'barn',
      image = this.stand(
        this.picture(
          plot,
          () =>
            giebel({
              w: tor ? 104 : 88,
              wh: tor ? 42 : 40,
              D: tor ? 40 : 32,
              season,
              roof: tor ? 'braun' : 'rot',
              mat: tor ? 'ziegel' : undefined,
              tor,
            }).c,
        ),
        x,
        base,
      )
    if (tor) return
    // Left of the door and in the gable, counted from the middle and the foot.
    const windows = [
        [-34, -27],
        [-5, -65],
      ],
      { width, height } = image,
      key = this.picture('litfarm', () => {
        const [c, g] = mk(width / 2, height / 2)
        for (const [dx, up] of windows)
          win(g, c.w / 2 + dx, c.h + up, true, null, season === 'winter')
        return c
      }),
      panes = this.scene.add
        .image(image.x, image.y, key)
        .setOrigin(0.5, 1)
        .setDepth(image.depth + 0.5)
    this.layer.add(panes)
    this.shining.push({ image: panes.setTint(0xffe2b8), most: 1 })
    for (const [dx, up] of windows)
      this.light(x + dx * 2 + 11, base + up * 2 + 12, 76, 0.4, 0xffa040)
    this.chimneys.push({ x: x + 38, y: base - height + 24 })
  }

  private buildHouse(id: number, x: number) {
    const { season, advent } = this.moment,
      { base } = this,
      b = HOUSES[id]
    let canvas: Canvas | undefined
    const draw = () => (canvas ??= house(b, id, season, advent).c),
      image = this.stand(this.picture(`house${id}`, draw), x, base).setOrigin(
        0,
        1,
      ),
      // The outline and the eaves are left of the wall.
      left = x + 12,
      chimney = roofOf(b, id)?.chimney
    if (chimney)
      this.chimneys.push({
        x: left + chimney.x * 2,
        y: base + (chimney.y - b.h * 8) * 2,
      })
    const windows = windowsOf(b, id).filter(({ lit }) => lit)
    if (!windows.length) return
    const key = this.picture(`lit${id}`, () => {
      const night = house(b, id, season, advent, true).c,
        [c, g] = raw(night.width, night.height)
      c.w = night.w
      c.h = night.h
      for (const { x: at, f, wide } of windows) {
        const from = (6 + at - (wide >> 1)) * 2,
          // The lowest line of the picture is the outline.
          up = night.height - 2 - (24 + f * 23) * 2,
          size = [wide * 2, 26] as const
        g.drawImage(night, from, up, ...size, from, up, ...size)
      }
      return c
    })
    const panes = this.scene.add
      .image(image.x, image.y, key)
      .setOrigin(0, 1)
      .setDepth(image.depth + 0.5)
    this.layer.add(panes)
    this.shining.push({ image: panes.setTint(0xffe2b8), most: 1 })
    for (const { x: at, f } of windows)
      this.light(left + at * 2, base - 26 - f * 46, 76, 0.4, 0xffa040)
  }

  /** A light with its middle at (x, y) that comes on at night. */
  private light(
    x: number,
    y: number,
    size: number,
    most: number,
    colour: number,
  ) {
    const key = this.picture('glow', glow),
      image = this.scene.add
        .image(x, y, key)
        .setScale(size / 64)
        .setTint(colour)
        .setBlendMode(BlendModes.ADD)
        .setDepth(D.glow)
    this.scene.textures.get(key).setFilter(Textures.FilterMode.LINEAR)
    this.layer.add(image)
    this.shining.push({ image, most })
  }

  private buildMeadow() {
    const { season } = this.moment,
      top = this.base + YARD + ROAD,
      count = Math.round(
        (this.width * (this.height - top)) / (wintry(season) ? 7000 : 2600),
      )
    for (let i = 0; i < count; i++) {
      const name = MEADOW[ofYear(season)][i % MEADOW[ofYear(season)].length],
        v = i % 4,
        x = hash(i, 21) * this.width,
        y = top + 12 + hash(i, 22) * (this.height - top - 12),
        text = Math.abs(x - this.width / 2) < this.textWidth / 2
      if (text && y > this.floor) continue
      this.stand(
        this.picture(`${name}${v}`, () => plant(season, name, v)),
        x,
        y,
      )
      if (inBloom(name, season)) this.flowers.push({ x: x / 2, y: y / 2 - 4 })
    }
    // Flowers in the front gardens
    for (let x = 30, i = 0; x < this.width; x += 74, i++) {
      const name = i % 2 ? MEADOW[ofYear(season)][0] : 'bush'
      this.stand(
        this.picture(`${name}${i % 4}`, () => plant(season, name, i % 4)),
        x + hash(i, 9) * 30,
        this.base + 9,
      )
    }
  }

  /** The colours of the sky and the light on everything. */
  private shine() {
    const { moment, sky, width, base } = this,
      now = this.clock.now(),
      height = sunHeight(now),
      { top, horizon } = skyAt(height, moment.season),
      tint = number(moment.light),
      bands = 24,
      foot = base - 40
    sky.clear()
    for (let i = 0; i < bands; i++) {
      const y = Math.floor((i * foot) / bands),
        colour = rgb(
          mix(top, horizon, (i / (bands - 1)) ** 1.3),
        ) as unknown as Light
      sky
        .fillStyle(number(colour))
        .fillRect(0, y, width, Math.ceil(foot / bands) + 1)
    }
    if (moment.night > 0.3)
      for (let i = 0; i < (width * foot) / 5000; i++)
        sky
          .fillStyle(0xffffff, moment.night * (0.35 + 0.65 * hash(i, 33)))
          .fillRect(
            Math.floor(hash(i, 31) * width),
            Math.floor(hash(i, 32) * foot * 0.85),
            i % 9 ? 2 : 3,
            i % 9 ? 2 : 3,
          )
    const moon = height < -4
    this.sun
      .setTexture(this.picture(moon ? 'moon' : 'sun', () => star(moon)))
      .setPosition(
        Math.round(width * 0.86),
        // Low at the edge of the day, and never above the screen.
        Math.round(
          moon ? 44 : Math.max(44, base - 130 - Math.max(-4, height) * 9),
        ),
      )
    for (const image of this.lit) image.setTint(tint)
    for (const { image, most } of this.shining)
      image
        .setAlpha(most * Math.min(1, moment.night * 1.4))
        .setVisible(moment.night > 0)
  }

  // ---- What moves

  private populate() {
    const { people, animals, birds } = crowd(this.width, this.moment)
    for (let i = 0; i < people + animals; i++) {
      const x = ((i + Math.random()) / (people + animals)) * this.width
      this.enter(i % 2 ? i < animals * 2 : i >= people * 2, x)
    }
    for (let i = 0; i < birds; i++) {
      const name: BirdName =
          wintry(this.season) || i % 3 === 0 ? 'crow' : 'blackbird',
        image = this.put(this.wings(name, 'up'), 0, 0, D.hills + 0.5),
        b = { name, image, x: 0, y: 0, speed: 0, time: Math.random() * 9 }
      this.start(b, Math.random() * this.width)
      this.birds.push(b)
    }
  }

  private wings(name: BirdName, pose: 'up' | 'down') {
    return this.picture(name + pose, () => bird(name, 2, pose))
  }
  private start(b: Bird, x: number) {
    b.x = x
    b.y = 20 + Math.random() * Math.max(30, this.base - 200)
    b.speed = 38 + Math.random() * 26
  }

  /** Someone new comes in at (x), or from one of the sides. */
  private enter(animal: boolean, x?: number) {
    const { season, night } = this.moment,
      names = animalsOf(season, night),
      side = Math.random() < 0.5 ? 1 : 2,
      top = this.base + YARD,
      y = animal
        ? top + ROAD + 26 + Math.random() * (this.floor - top - ROAD - 26)
        : top + 16 + Math.random() * (ROAD - 22),
      who = new Walker(
        animal ? names[Math.floor(Math.random() * names.length)] : 'person',
        {
          x: x ?? (side === 1 ? this.width + 50 : -50),
          y: Math.round(y),
          side,
        },
      ),
      image = this.stand(
        this.picture(who.look(), () => who.draw()),
        who.x,
        y,
      )
    image.setTint(number(this.moment.light))
    this.walkers.push({ who, image })
  }

  private walk(seconds: number) {
    for (const { who, image } of this.walkers) {
      who.update(seconds)
      image
        .setTexture(this.picture(who.look(), () => who.draw()))
        .setPosition(Math.round(who.x), who.y)
    }
    const gone = this.walkers.filter(({ who }) => who.out(this.width))
    if (!gone.length) return
    this.walkers = this.walkers.filter((w) => !gone.includes(w))
    for (const { who, image } of gone) {
      this.lit.splice(this.lit.indexOf(image), 1)
      image.destroy()
      this.enter(who.name !== 'person')
    }
  }

  private fly(seconds: number) {
    for (const b of this.birds) {
      b.time += seconds
      b.x += b.speed * seconds
      if (b.x > this.width + 30) this.start(b, -30 - Math.random() * 200)
      // A few beats, then it glides.
      const beat = b.time % 3 < 2 && Math.floor(b.time * 9) % 2
      b.image
        .setTexture(this.wings(b.name, beat ? 'down' : 'up'))
        .setPosition(
          Math.round(b.x),
          Math.round(b.y + Math.sin(b.time * 1.7) * 8),
        )
    }
  }

  private drawSparks(seconds: number) {
    const { sparks, moment } = this
    this.fireworks.update(
      seconds,
      { x: 0, y: 0, w: this.width / 2, h: (this.base - 100) / 2 },
      moment.rockets,
    )
    sparks.clear()
    this.fireworks.draw((x, y, size, colour, alpha) =>
      sparks
        .fillStyle(colour, alpha)
        .fillRect(
          Math.round(x * 2 - size),
          Math.round(y * 2 - size),
          size * 2,
          size * 2,
        ),
    )
  }

  /** Smoke, insects and snow. */
  private drawAir(seconds: number) {
    const { air, moment, width, height } = this,
      { season, night } = moment,
      view = { x: 0, y: 0, w: width / 2, h: height / 2 },
      shade = 1 - 0.6 * night
    air.clear()
    // In summer nobody heats.
    if (season !== 'sommer')
      for (const at of this.chimneys)
        if (Math.random() < seconds * 1.6)
          this.smoke.push({ x: at.x, y: at.y - 4, age: 0 })
    this.smoke = this.smoke.filter((s) => (s.age += seconds) < 5)
    for (const s of this.smoke) {
      s.x += (3 + s.age * 3) * seconds
      s.y -= 15 * seconds
      const size = 6 + Math.floor(s.age * 2) * 2,
        x = Math.round(s.x - size / 2),
        y = Math.round(s.y - size / 2)
      air
        .fillStyle(night > 0.5 ? 0x8088a8 : 0xf2f2f4, 0.5 * (1 - s.age / 5))
        .fillRect(x, y + 2, size, size - 4)
        .fillRect(x + 2, y, size - 4, size)
    }
    this.insects.update(
      seconds,
      season,
      view,
      { flowers: night > 0.5 ? [] : this.flowers, water: [] },
      { x: -999, y: -999 },
    )
    if (night > 0.5) this.insects.insects = []
    this.insects.draw((x, y, w, h, colour, alpha) =>
      air
        .fillStyle(colour, alpha * shade)
        .fillRect(Math.round(x * 2), Math.round(y * 2), w * 2, h * 2),
    )
    const strength = snowfall(this.clock.now(), season)
    this.snow.update(seconds, view, 1)
    if (strength > 0)
      this.snow.draw(view, 1, strength, 0.5, (x, y, w, h, colour, alpha) =>
        air
          .fillStyle(colour, alpha * shade)
          .fillRect(Math.round(x * 2), Math.round(y * 2), w * 2, h * 2),
      )
  }
}
