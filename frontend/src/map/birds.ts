import {
  wintry,
  ofYear,
  type Canvas,
  type Ctx,
  disc,
  hash,
  line,
  R,
  type SeasonName,
} from './art'
import { sided } from './creatures'
import { choose } from './flora'
import { CROPS, type GameMap, M } from './map'
import type { Side, Walker } from './player'
import { EYE, type Point, Wild } from './wild'

// The birds of the village: how they look, where they live and how they behave.

/** The colours of a bird: back, wing, belly, head, beak. */
type Feathers = [string, string, string, string, string]
export type Pose = 'stand' | 'peck' | 'up' | 'down'
/** Paints a rectangle whose size is given for a sparrow. */
type Rect = (x: number, y: number, w: number, h: number, c: string) => void

interface Species {
  feathers: Feathers
  /** How large it is compared with a sparrow. */
  big?: number
  /** How long the tail is. */
  tail?: number
  /** What makes it stand out; `y` is the top of the body, `hx` and `hy` the corner of the head. */
  mark?: (r: Rect, y: number, hx: number, hy: number) => void
  /** Large birds have a picture of their own. */
  picture?: { w: number; h: number; paint: (g: Ctx, pose: Pose) => void }
  /** How many are together. */
  flock?: number
  /** So close it lets the player come, in metres. */
  shy?: number
  /** Awake at night instead of by day. */
  nightly?: boolean
}

const SPECIES = {
  sparrow: {
    feathers: ['#9a6f48', '#6d4c30', '#d8c8ae', '#8a8078', '#4a4038'],
    flock: 5,
    shy: 3.5,
  },
  blackbird: {
    feathers: ['#26242c', '#17161c', '#302e38', '#26242c', '#f0a020'],
    big: 1.25,
  },
  robin: {
    feathers: ['#8a7656', '#6e5c42', '#efe8da', '#e2662a', '#3a302a'],
    shy: 2.5,
  },
  tit: {
    feathers: ['#7d9a4c', '#5a7fa8', '#f0d84a', '#20222c', '#20222c'],
    flock: 2,
    mark: (r, _y, hx, hy) => r(hx + 1, hy + 1, 1.5, 1, '#ffffff'),
  },
  chaffinch: {
    feathers: ['#8a5a3c', '#3a3a44', '#d98a6a', '#7d94b0', '#6a7480'],
    flock: 2,
    mark: (r, y) => r(2.5, y + 0.5, 1, 0.5, '#ffffff'),
  },
  goldfinch: {
    feathers: ['#c09a68', '#1e1c22', '#efe6d6', '#c8261f', '#e8d8c0'],
    flock: 3,
    mark: (r, y, hx, hy) => {
      r(2, y + 0.75, 2, 0.5, '#f4cc28')
      r(hx, hy, 0.75, 2, '#1e1c22')
      r(hx + 0.75, hy + 1.5, 0.75, 1, '#ffffff')
    },
  },
  bullfinch: {
    feathers: ['#8f98a8', '#22222c', '#e25a4a', '#1c1a22', '#1c1a22'],
    big: 1.15,
    flock: 2,
    mark: (r, y) => r(2, y + 1.25, 2, 0.4, '#ffffff'),
  },
  starling: {
    feathers: ['#2c3040', '#4a3c34', '#33303f', '#2a3a44', '#e8c040'],
    big: 1.15,
    flock: 7,
    mark: (r, y) => {
      r(3, y + 0.25, 0.4, 0.4, '#c8c0a0')
      r(4.5, y + 1, 0.4, 0.4, '#8fd0a0')
      r(3.75, y + 1.9, 0.4, 0.4, '#c8c0a0')
    },
  },
  wagtail: {
    feathers: ['#8d96a2', '#3a3e48', '#ffffff', '#20222a', '#20222a'],
    tail: 3,
    shy: 3.5,
    mark: (r, _y, hx, hy) => r(hx + 1, hy + 0.5, 1.5, 1.5, '#ffffff'),
  },
  pigeon: {
    feathers: ['#8f9cb2', '#6f7c94', '#b8a0ac', '#7888a4', '#e0a060'],
    big: 1.5,
    flock: 4,
    shy: 3,
    mark: (r, y, hx, hy) => {
      r(hx - 0.25, hy + 2, 1.25, 0.75, '#ffffff')
      r(2, y + 1.5, 2, 0.35, '#d8dee8')
    },
  },
  magpie: {
    feathers: ['#1c2030', '#2a5a78', '#ffffff', '#16161e', '#16161e'],
    big: 1.45,
    tail: 3.5,
    flock: 2,
    mark: (r, y) => r(3.5, y + 0.25, 2, 0.75, '#ffffff'),
  },
  jay: {
    feathers: ['#c09078', '#3a3036', '#d8ab94', '#c49880', '#2a2228'],
    big: 1.4,
    tail: 2.5,
    mark: (r, y, hx, hy) => {
      r(3, y + 0.5, 1.5, 0.75, '#4aa8f0')
      r(hx + 1.25, hy + 1.75, 1, 0.5, '#20181c')
    },
  },
  crow: {
    feathers: ['#22222c', '#14141c', '#2a2a36', '#22222c', '#3a3a44'],
    big: 1.6,
    flock: 3,
    mark: (r, _y, hx, hy) => r(hx + 1.5, hy + 0.5, 0.5, 0.5, '#8a8a98'),
  },
  raven: {
    feathers: ['#1a1c2a', '#0e0f18', '#24283a', '#1a1c2a', '#2c2c38'],
    big: 2.1,
    tail: 2.5,
    flock: 2,
    shy: 6,
    mark: (r, y, hx, hy) => {
      // The strong beak and a blue shine
      r(hx + 2.5, hy + 0.75, 1.5, 0.75, '#2c2c38')
      r(3, y + 0.25, 2, 0.35, '#4a5a86')
      r(hx + 1.5, hy + 0.5, 0.35, 0.35, '#a0a0b0')
    },
  },
  pheasant: {
    feathers: ['#b8642c', '#7a3e1c', '#8a3a20', '#1f5a48', '#e0d0a0'],
    big: 1.9,
    tail: 5,
    shy: 6,
    mark: (r, y, hx, hy) => {
      r(hx + 1, hy + 0.5, 1.25, 1, '#d8281f')
      r(hx + 1.5, hy + 0.5, 0.35, 0.35, EYE)
      r(hx, hy + 2.25, 1.5, 0.5, '#ffffff')
      for (const [x, d] of [
        [2.5, 0.5],
        [4, 1],
        [3, 1.75],
        [5, 0.25],
      ])
        r(x, y + d, 0.35, 0.35, '#f0c878')
    },
  },
  woodpecker: {
    feathers: ['#1c1a20', '#1c1a20', '#efe4d0', '#1c1a20', '#5a5a66'],
    big: 1.2,
    picture: { w: 10, h: 14, paint: woodpecker },
  },
  owl: {
    feathers: ['#8a6a44', '#5f4528', '#c8a878', '#9a7a50', '#d8b050'],
    shy: 0,
    nightly: true,
    picture: { w: 13, h: 17, paint: owl },
  },
  stork: {
    feathers: ['#ffffff', '#1c1a22', '#ffffff', '#ffffff', '#e23a20'],
    shy: 5.5,
    picture: { w: 30, h: 28, paint: (g, pose) => wader(g, pose, STORK) },
  },
  heron: {
    feathers: ['#9aa6b4', '#4a5464', '#dfe4ea', '#ffffff', '#e0a838'],
    shy: 7,
    picture: { w: 30, h: 28, paint: (g, pose) => wader(g, pose, HERON) },
  },
  goose: {
    feathers: ['#9a8a7a', '#6a5a4c', '#c8bcae', '#8a7a6a', '#f08a30'],
    flock: 6,
    shy: 6,
    picture: { w: 24, h: 18, paint: goose },
  },
} satisfies Record<string, Species>
export type BirdName = keyof typeof SPECIES
const species = (name: BirdName): Species => SPECIES[name]

interface Wading {
  body: string
  shade: string
  wing: string
  neck: string
  beak: string
  legs: string
  /** The crest of the heron */
  crest?: string
}
const STORK: Wading = {
  body: '#fbfaf5',
  shade: '#d8d9dc',
  wing: '#201e28',
  neck: '#fbfaf5',
  beak: '#e2401f',
  legs: '#d8452a',
}
const HERON: Wading = {
  body: '#9aa7b6',
  shade: '#7c899a',
  wing: '#3f4858',
  neck: '#e6eaee',
  beak: '#e2a836',
  legs: '#8a7c58',
  crest: '#22252f',
}

/** A stork or a heron. */
function wader(g: Ctx, pose: Pose, c: Wading) {
  if (pose === 'up' || pose === 'down') {
    // The neck of a flying heron is drawn in, a stork stretches it out.
    const reach = c.crest ? 20 : 23
    R(g, 0, 13.5, 8, 0.5, c.legs)
    R(g, 0, 14.5, 7, 0.5, c.legs)
    disc(g, 13, 14, 6.5, 2.5, c.body)
    R(g, 7, 15, 10, 1, c.shade)
    line(g, 18, 13, reach, 12, 1.5, c.neck)
    R(g, reach, 11, 2.5, 2.5, c.neck)
    R(g, reach + 2.5, 12, 4, 1, c.beak)
    R(g, reach + 1.5, 11.5, 0.5, 0.5, EYE)
    const up = pose === 'up'
    for (let i = 0; i < 9; i++) {
      const y = up ? 12 - i * 1.3 : 13 + i * 1.2
      R(g, 9 + i * 0.25, y, 7 - i * 0.5, 1.5, i < 3 ? c.body : c.wing)
    }
    return
  }
  R(g, 11, 17, 1, 10, c.legs)
  R(g, 14, 17, 1, 10, c.legs)
  R(g, 11, 21, 1.5, 1, c.beak)
  R(g, 14, 21, 1.5, 1, c.beak)
  R(g, 11, 26.5, 2.5, 0.5, c.legs)
  R(g, 14, 26.5, 2.5, 0.5, c.legs)
  disc(g, 12, 14, 6.5, 3.5, c.body)
  R(g, 8, 16, 8, 1, c.shade)
  R(g, 4, 13.5, 8, 2, c.wing)
  R(g, 3, 14.5, 5, 1.5, c.wing)
  if (pose === 'peck') {
    line(g, 16, 12, 21, 16, 2, c.neck)
    line(g, 21, 16, 21.5, 19, 1.5, c.neck)
    R(g, 20.5, 18.5, 3, 2.5, c.neck)
    if (c.crest) R(g, 20, 18, 2, 0.5, c.crest)
    R(g, 22.5, 19.5, 0.5, 0.5, EYE)
    line(g, 22, 21, 23, 26, 1, c.beak)
    return
  }
  line(g, 16, 12, 17.5, 5, 2, c.neck)
  R(g, 16.5, 9, 0.5, 3, c.shade)
  R(g, 17, 3, 3.5, 3, c.neck)
  R(g, 20.5, 4, 6.5, 1, c.beak)
  R(g, 19, 4, 0.5, 0.5, EYE)
  if (c.crest) {
    R(g, 15, 3, 4, 0.5, c.crest)
    R(g, 14, 3.5, 2, 0.5, c.crest)
    for (let i = 0; i < 3; i++) R(g, 18, 7 + i * 1.5, 0.5, 0.5, c.crest)
  }
}

function goose(g: Ctx, pose: Pose) {
  const [back, wing, belly, head, beak] = SPECIES.goose.feathers
  if (pose === 'up' || pose === 'down') {
    disc(g, 9, 10, 5.5, 2.5, back)
    R(g, 5, 11, 8, 1, belly)
    R(g, 2, 9, 3, 1.5, '#ffffff')
    line(g, 14, 9, 18, 8, 1.5, head)
    R(g, 18, 7, 2.5, 2, head)
    R(g, 20.5, 8, 2, 1, beak)
    for (let i = 0; i < 6; i++)
      R(
        g,
        6 + i * 0.3,
        pose === 'up' ? 8 - i * 1.3 : 10 + i * 1.1,
        6 - i * 0.6,
        1.5,
        wing,
      )
    return
  }
  R(g, 8, 14, 1, 3, beak)
  R(g, 11, 14, 1, 3, beak)
  R(g, 8, 16.5, 2, 0.5, beak)
  R(g, 11, 16.5, 2, 0.5, beak)
  disc(g, 9, 11, 6, 3.5, back)
  R(g, 5, 13, 8, 1, belly)
  R(g, 1.5, 9.5, 3, 2, '#ffffff')
  R(g, 4, 9, 7, 2.5, wing)
  R(g, 5, 10, 5, 0.5, belly)
  if (pose === 'peck') {
    line(g, 14, 10, 18, 13, 2, head)
    R(g, 18, 13, 3, 2, head)
    R(g, 20, 14.5, 1.5, 1.5, beak)
    R(g, 19.5, 13.5, 0.5, 0.5, EYE)
    return
  }
  line(g, 13.5, 10, 15, 3, 2, head)
  R(g, 14.5, 1.5, 3.5, 2.5, head)
  R(g, 18, 2.5, 2.5, 1, beak)
  R(g, 16.5, 2, 0.5, 0.5, EYE)
}

/** It holds on to a trunk and hammers. */
function woodpecker(g: Ctx, pose: Pose) {
  if (pose === 'up' || pose === 'down') {
    R(g, 1, 6, 6, 2.5, '#1c1a20')
    R(g, 3, pose === 'up' ? 2 : 8, 3, 4, '#1c1a20')
    R(g, 3, pose === 'up' ? 3 : 9.5, 3, 0.5, '#ffffff')
    R(g, 1, 8, 2, 1, '#d8281f')
    R(g, 6.5, 5, 2, 2, '#efe4d0')
    R(g, 8.5, 6, 1.5, 0.5, '#5a5a66')
    return
  }
  const x = pose === 'peck' ? 5 : 3.5
  R(g, 3, 5, 3, 6, '#1c1a20')
  R(g, 5.5, 5, 1.5, 4.5, '#efe4d0')
  R(g, 5, 9, 2, 1.5, '#d8281f')
  R(g, 3.5, 6, 1, 2.5, '#ffffff')
  R(g, 3, 11, 1.5, 2.5, '#1c1a20')
  R(g, x, 2, 3, 3, '#1c1a20')
  R(g, x + 1, 3, 1.5, 1.5, '#efe4d0')
  R(g, x - 0.5, 2, 1, 1.5, '#d8281f')
  R(g, x + 1.5, 3, 0.5, 0.5, EYE)
  R(g, x + 3, 3.5, 1.5, 0.5, '#5a5a66')
}

function owl(g: Ctx, pose: Pose) {
  const [back, wing, belly, , beak] = SPECIES.owl.feathers
  disc(g, 6, 10.5, 4, 5, back)
  R(g, 4, 9, 4, 6, belly)
  for (let i = 0; i < 6; i++)
    R(g, 4 + (i % 3) * 1.5, 10 + Math.floor(i / 3) * 2.5, 0.5, 1.5, wing)
  R(g, 1.5, 8, 1.5, 6, wing)
  R(g, 9, 8, 1.5, 6, wing)
  R(g, 4, 15.5, 1.5, 0.5, beak)
  R(g, 6.5, 15.5, 1.5, 0.5, beak)
  disc(g, 6, 5, 4, 3.5, back)
  disc(g, 4, 5, 1.5, 1.5, '#e2cca4')
  disc(g, 7.5, 5, 1.5, 1.5, '#e2cca4')
  // It blinks now and then.
  const [eye, h] = pose === 'peck' ? [wing, 0.5] : ['#ffc93a', 1.5]
  R(g, 3.5, 4.5, 1.5, h, eye)
  R(g, 7, 4.5, 1.5, h, eye)
  if (pose !== 'peck') {
    R(g, 4, 5, 0.5, 0.5, EYE)
    R(g, 7.5, 5, 0.5, 0.5, EYE)
  }
  R(g, 5.5, 6, 1, 1.5, beak)
}

export function bird(name: BirdName, side: Side, pose: Pose): Canvas {
  const { feathers, big = 1, tail = 2, mark, picture } = species(name)
  if (picture)
    return sided(picture.w, picture.h, side, (g) => picture.paint(g, pose))
  const [back, wing, belly, head, beak] = feathers,
    // A long tail needs more room at the back.
    more = tail - 2,
    flying = pose === 'up' || pose === 'down'
  return sided(Math.ceil((10 + more) * big), Math.ceil(9 * big), side, (g) => {
    // Sizes are given for a sparrow, larger birds are drawn with more pixels.
    const r: Rect = (x, y, w, h, c) =>
      R(g, (x + more) * big, y * big, w * big + 0.25, h * big + 0.25, c)
    const y = flying ? 3.5 : 3
    r(0.5 - more, y + (more > 1 && !flying ? 0.5 : 0), tail, 1, wing)
    r(2, y, 4, 2.5, back)
    r(2.5, y + 1.5, 3.5, 1.5, belly)
    if (!flying) {
      r(3.5, 6, 0.5, 1.5, beak)
      r(5, 6, 0.5, 1.5, beak)
      r(2, y + 0.5, 2.5, 1, wing)
    }
    const hx = pose === 'peck' ? 6 : 5.5,
      hy = pose === 'peck' ? 4.5 : y - 2
    r(hx, hy, 2.5, 2.5, head)
    r(hx + 1.5, hy + 0.5, 0.5, 0.5, EYE)
    if (pose === 'peck') r(hx + 1.5, hy + 2.5, 0.5, 1, beak)
    else r(hx + 2.5, hy + 1, 1, 0.5, beak)
    mark?.(r, y, hx, hy)
    if (pose === 'up') r(2.5, 0.5, 2, 3.5, wing)
    else if (pose === 'down') r(2.5, 5, 2, 2.5, wing)
  })
}

export class Bird extends Wild {
  protected readonly wide = 1
  protected readonly range: number = 5 * M
  readonly name: BirdName
  protected up = 0
  protected away: Point | null = null
  protected time = 0

  constructor(
    map: GameMap,
    random: () => number,
    home: Point,
    name: BirdName,
    at: Point = home,
  ) {
    super(map, random, home, 0, at)
    this.name = name
    this.time = random() * 9
  }
  override get height() {
    if (this.away) return this.up
    // Small ones hop on the ground, large ones stride.
    return this.step && !species(this.name).picture
      ? Math.abs(Math.sin(this.time * 14)) * 1.5
      : 0
  }
  get flying() {
    return !!this.away
  }
  override allowed(x: number, y: number) {
    return (
      super.allowed(x, y) &&
      this.map.edge(1, x, y) > 3 &&
      this.map.edge(0, x, y) > 1
    )
  }
  protected get pose(): Pose {
    if (this.away) {
      const beat = species(this.name).picture ? 5 : 11
      return Math.floor(this.time * beat) % 2 ? 'up' : 'down'
    }
    return !this.goal && Math.floor(this.time * 2.6) % 5 < 2 ? 'peck' : 'stand'
  }
  look() {
    return `${this.name}${this.side}${this.pose}`
  }
  draw() {
    return bird(this.name, this.side, this.pose)
  }
  protected get shy() {
    return species(this.name).shy ?? 4.5
  }
  /** Has its time of the day come? */
  protected get awake() {
    return !!species(this.name).nightly === this.map.dark
  }
  protected roam(seconds: number, man: Walker) {
    this.time += seconds
    if (!this.away && (!this.awake || this.distance(man) < this.shy * M)) {
      const turn =
        Math.atan2(this.y - man.y, this.x - man.x) + (this.random() - 0.5) * 1.2
      this.away = { x: Math.cos(turn), y: Math.sin(turn) }
      this.up = this.height
      this.turn(this.away.x)
    }
    if (!this.away) return this.idle(seconds)
    this.x += this.away.x * 95 * seconds
    this.y += this.away.y * 60 * seconds
    this.up += 46 * seconds
    if (this.up > 170) this.gone = true
  }
  protected idle(seconds: number) {
    this.wander(16, seconds)
  }
}

/** Sits in a tree or on its nest, `seat` units above the ground. */
export class Percher extends Bird {
  private readonly seat: number

  constructor(
    map: GameMap,
    random: () => number,
    home: Point,
    name: BirdName,
    seat: number,
  ) {
    super(map, random, home, name)
    this.seat = seat
  }
  override get height() {
    return this.away ? this.up : this.seat
  }
  /** High up it does not mind who passes below. */
  protected override get shy() {
    return this.seat > 25 ? 0 : super.shy
  }
  /** Cars pass below it. */
  override allowed() {
    return false
  }
  protected override get awake() {
    // Storks sleep on their nest.
    return this.name === 'stork' || super.awake
  }
  protected override get pose(): Pose {
    if (this.away) return super.pose
    if (this.name === 'woodpecker')
      return this.time % 5 < 2 && Math.floor(this.time * 12) % 2
        ? 'peck'
        : 'stand'
    // The stork on the nest looks after its eggs, the owl blinks.
    return this.time % 7 < (this.name === 'owl' ? 0.25 : 1.6) ? 'peck' : 'stand'
  }
  protected override idle(seconds: number) {
    if (this.name === 'owl' && this.random() < seconds / 14)
      this.say('Schuhu!', 2)
  }
}

export type FlyerName = 'swallow' | 'buzzard' | 'bat'
const FLIGHT: Record<
  FlyerName,
  {
    /** The size of its rounds, its speed and its height, in units. */
    wide: number
    speed: number
    height: number
    /** How often it beats its wings in a second. */
    beat: number
  }
> = {
  swallow: { wide: 90, speed: 120, height: 34, beat: 9 },
  buzzard: { wide: 110, speed: 38, height: 120, beat: 0.35 },
  bat: { wide: 55, speed: 75, height: 34, beat: 12 },
}

/** Flies its rounds without ever landing. */
export class Flyer extends Wild {
  protected readonly wide = 0
  protected readonly range = 0
  readonly name: FlyerName
  private time: number
  private angle: number
  private leaving = 0

  constructor(
    map: GameMap,
    random: () => number,
    home: Point,
    name: FlyerName,
  ) {
    super(map, random, home, 0)
    this.name = name
    this.time = random() * 9
    this.angle = random() * Math.PI * 2
    this.place(0)
  }
  override get height() {
    const { height } = FLIGHT[this.name]
    return (
      height + Math.sin(this.time * 1.3) * height * 0.25 + this.leaving * 40
    )
  }
  override allowed() {
    return false
  }
  private get wings() {
    const { beat } = FLIGHT[this.name],
      n = Math.floor(this.time * beat * 2)
    // The buzzard sails most of the time, swallows glide between the beats.
    if (this.name === 'buzzard') return n % 6 ? 'flat' : 'down'
    if (this.name === 'swallow' && n % 14 > 7) return 'flat'
    return n % 2 ? 'up' : 'down'
  }
  look() {
    return `${this.name}${this.side}${this.wings}`
  }
  draw() {
    return flyer(this.name, this.side, this.wings)
  }
  private place(seconds: number) {
    const { wide, speed } = FLIGHT[this.name],
      before = this.x
    this.angle += (speed / wide) * seconds
    // Swallows and bats fly loops, a buzzard circles.
    const loop = this.name === 'buzzard' ? 1 : 2
    this.x =
      this.home.x + Math.cos(this.angle) * wide * (1 + this.leaving * 0.6)
    this.y =
      this.home.y +
      Math.sin(this.angle * loop + Math.sin(this.time * 0.7) * 0.6) * wide * 0.5
    this.turn(this.x - before)
  }
  protected roam(seconds: number) {
    this.time += seconds
    if ((this.name === 'bat') !== this.map.dark || this.leaving)
      this.leaving += seconds
    if (this.leaving > 4) this.gone = true
    this.place(seconds)
  }
}

function flyer(
  name: FlyerName,
  side: Side,
  wings: 'up' | 'down' | 'flat',
): Canvas {
  if (name === 'buzzard')
    // Seen from below, with the fingers of the wings spread
    return sided(38, 18, side, (g) => {
      const lift = wings === 'down' ? 1 : -1
      for (let i = 0; i < 15; i++) {
        const y = 7 + lift * i * 0.25,
          deep = 5 - i * 0.18
        for (const x of [16 - i, 21 + i]) {
          R(g, x, y, 1, deep, i > 11 ? '#3a2818' : '#7a5636')
          if (i > 2 && i < 12) R(g, x, y + deep - 2, 1, 1.5, '#d8c2a0')
        }
      }
      disc(g, 18.5, 9, 2.5, 4.5, '#6a4628')
      R(g, 17, 9, 3, 2, '#d8c2a0')
      R(g, 16, 12.5, 5, 3, '#9a7650')
      R(g, 16, 15, 5, 0.5, '#4a3018')
      R(g, 17.5, 3.5, 2.5, 2.5, '#6a4628')
      R(g, 18.5, 3, 1, 1, '#e8c040')
    })
  if (name === 'bat')
    return sided(16, 9, side, (g) => {
      const c = '#5a4a5c',
        y = wings === 'up' ? 0.5 : 4
      R(g, 6.5, 3, 2.5, 3, '#6f5a66')
      R(g, 6.5, 2, 0.5, 1, '#6f5a66')
      R(g, 8.5, 2, 0.5, 1, '#6f5a66')
      for (const [near, far] of [
        [3.5, 0.5],
        [9, 12],
      ]) {
        R(g, near, 3, 3, 1.5, c)
        R(g, far, y, 3, 2, c)
        R(g, far + 1, y + 2, 1, 1, c)
      }
    })
  return sided(15, 11, side, (g) => {
    const back = '#26335c'
    R(g, 0, 5, 4, 0.5, back)
    R(g, 0, 6.5, 4, 0.5, back)
    R(g, 3, 5, 7, 2, back)
    R(g, 5, 6.5, 4.5, 1, '#f4efe4')
    R(g, 10, 4.5, 2.5, 2.5, back)
    R(g, 11, 6, 1.5, 1, '#c8482a')
    R(g, 12.5, 5.5, 1, 0.5, '#20202a')
    if (wings === 'up') line(g, 8, 5, 4.5, 0, 1.5, back)
    else if (wings === 'down') line(g, 8, 6, 4.5, 10, 1.5, back)
    else line(g, 8, 5.5, 3, 3, 1.5, back)
  })
}

type Mix = Partial<Record<BirdName, number>>
const COLD: readonly SeasonName[] = ['herbst', 'winter']

/** Which birds are where: sparrows and pigeons at the houses, ravens on the fields. */
function mixAt(cover: string, homely: boolean, season: SeasonName): Mix {
  const winter = wintry(season),
    // Starlings and goldfinches move south.
    warm = winter ? 0 : 1,
    cold = COLD.includes(ofYear(season)) ? 1 : 0
  if (cover in CROPS)
    return {
      crow: 4,
      raven: 1.5,
      pigeon: 2,
      pheasant: 1.2,
      starling: 1.5 * warm,
      goose: cold,
    }
  if (cover === 'forest')
    return {
      blackbird: 3,
      tit: 3,
      robin: 2,
      chaffinch: 2,
      jay: 1.6,
      raven: 0.6,
    }
  if (homely)
    return {
      sparrow: 5,
      pigeon: 2.2,
      blackbird: 1.6,
      tit: 1.6,
      // Robins and bullfinches come to the houses when it is cold.
      robin: winter ? 4.5 : 1.2,
      bullfinch: winter ? 2 : 0,
      magpie: 1.1,
      chaffinch: 1.1,
      goldfinch: 0.7 * warm,
      starling: warm,
    }
  return {
    crow: 1.6,
    raven: 0.9,
    pigeon: 1.6,
    blackbird: 2,
    sparrow: 2,
    magpie: 1.3,
    starling: 1.6 * warm,
    goldfinch: 1.2 * warm,
    pheasant: 0.6,
    goose: cold,
  }
}
export const birdAt = (
  cover: string,
  homely: boolean,
  season: SeasonName,
  r: number,
): BirdName =>
  choose(
    Object.entries(mixAt(cover, homely, season)) as [BirdName, number][],
    r,
  )

/** Some birds of a kind around a place. */
export function flock(
  map: GameMap,
  random: () => number,
  home: Point,
  name: BirdName,
): Bird[] {
  const { flock: many = 1, big = 1.5 } = species(name),
    birds: Bird[] = []
  if (map.dark) return birds
  for (let n = 0; n < many; n++) {
    const at = {
        x: home.x + (n && (random() - 0.5) * 22 * big * Math.sqrt(n)),
        y: home.y + (n && (random() - 0.5) * 16 * big * Math.sqrt(n)),
      },
      one = new Bird(map, random, home, name, at)
    if (one.allowed(at.x, at.y)) birds.push(one)
  }
  return birds
}

/** Storks come back from the south in spring and leave at the end of summer. */
export const storksAreHere = (season: SeasonName) =>
  !COLD.includes(ofYear(season))

/** At the water: herons, and wagtails in the warm seasons. */
export const atWater = (season: SeasonName, home: Point): BirdName =>
  hash(home.x, home.y, 171) < 0.45 || wintry(season) ? 'heron' : 'wagtail'
