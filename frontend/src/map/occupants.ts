import type { Company } from './households'
import type { Interior, Piece } from './interior'
import { fits, type Side, type Walker } from './player'
import type { Look } from './art'
import { places } from './furniture'

/** Somewhere in a home where somebody does something. */
interface Spot {
  level: number
  /** Where one stands for it, or stands before sitting down. */
  x: number
  y: number
  side: Side
  /** Where one sits. */
  seat?: { x: number; y: number; depth: number }
  /** How much people like to be here in the morning, by day and in the evening. */
  likes: [number, number, number]
  /** Children keep off the stove. */
  grown?: boolean
  /** Toys: children like them much more than others do. */
  play?: boolean
}

/** A point on the way to somewhere, on one of the storeys. */
type Step = [x: number, y: number, level: number]

/** Where adults like to sleep most, and children least. */
const BEDS = ['bed', 'guest_bed', 'cot']
/** Units per second */
const PACE = 26
const GRID = 4
/** The player is greeted from here, and cannot come closer than that. */
const NEAR = 34
const GIRTH = 9

const HELLOS = [
  'Moin! Komm rein!',
  'Tach! Schön, dat du da bist.',
  'Na, magste ’n Kaffee?',
  'Fühl dich wie zu Hause!',
  'Oh, Besuch!',
]
const EVENING = [
  'Guten Abend! Komm rein!',
  'Feierabend, endlich!',
  'Setz dich doch dazu!',
  'Et gibt gleich Abendbrot.',
]
const MORNING = [
  'Morgen! Auch ’n Kaffee?',
  'Guten Morgen!',
  'So früh schon auf?',
]
const CHILD = [
  'Hallo!',
  'Spielst du mit mir?',
  'Ich wohn hier!',
  'Kuck ma, mein Bett!',
]

/** What can be done at a piece of furniture. */
function spotsAt(p: Piece): Omit<Spot, 'level'>[] {
  const middle = Math.round(p.x + p.w / 2),
    before = { x: middle, y: p.y + 7, side: 3 as const }
  switch (p.kind) {
    case 'stove':
      return [{ ...before, likes: [3, 2, 3], grown: true }]
    case 'sink':
      return [{ ...before, likes: [2, 2, 1] }]
    case 'fridge':
    case 'washer':
      return [{ ...before, likes: [1, 1, 1] }]
    case 'bookshelf':
    case 'wardrobe':
    case 'desk':
    case 'office':
    case 'chest':
    case 'vanity':
    case 'aquarium':
    case 'hifi':
    case 'cabinet':
    case 'counter':
      return [{ ...before, likes: [1, 2, 1] }]
    case 'piano':
    case 'sewing':
    case 'easel':
    case 'workbench':
      return [{ ...before, likes: [1, 3, 2] }]
    case 'telescope':
    case 'laundry':
    case 'boiler':
    case 'jukebox':
      return [{ ...before, likes: [1, 1, 1] }]
    case 'toy_shelf':
    case 'toy_chest':
    case 'doll_house':
    case 'castle':
    case 'railway_table':
      return [{ ...before, likes: [1, 2, 2], play: true }]
    case 'chair':
      // In front of the back of the chair
      return [
        {
          x: middle,
          y: p.y + 7,
          side: 0,
          seat: { x: middle, y: p.y - 1, depth: p.y + 0.5 },
          likes: [5, 2, 2],
        },
      ]
    case 'sofa':
      // Seen from behind; the back of the sofa hides all but the head.
      return [0.3, 0.7].map((part) => {
        const x = Math.round(p.x + p.w * part)
        return {
          x: part < 0.5 ? p.x - 8 : p.x + p.w + 8,
          y: p.y - 4,
          side: 3 as const,
          seat: { x, y: p.y - 10, depth: p.y - 1 },
          likes: [1, 3, 8] as Spot['likes'],
        }
      })
    case 'armchair':
      return [
        {
          x: middle,
          y: p.y + 7,
          side: 0,
          seat: { x: middle, y: p.y - 2, depth: p.y + 0.5 },
          likes: [1, 2, 2],
        },
      ]
    default:
      return []
  }
}

/** Every point of the grid that can be walked to, with the one before it. */
function search(
  house: Interior,
  [x, y]: [number, number],
  there: (x: number, y: number) => boolean = () => false,
) {
  const key = (i: number, j: number) => j * 1000 + i,
    start: [number, number] = [Math.round(x / GRID), Math.round(y / GRID)],
    before = new Map<number, [number, number] | null>([[key(...start), null]]),
    open = [start]
  for (let n = 0; n < open.length; n++) {
    const [i, j] = open[n]
    if (there(i * GRID, j * GRID)) return { before, key, end: open[n] }
    for (const [a, b] of [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1],
    ] as [number, number][]) {
      if (
        before.has(key(a, b)) ||
        b * GRID >= house.h ||
        !fits(house, a * GRID, b * GRID)
      )
        continue
      before.set(key(a, b), [i, j])
      open.push([a, b])
    }
  }
  return { before, key, end: null }
}

/** Tells which points can be reached from this one. */
function flood(house: Interior, from: [number, number]) {
  const { before, key } = search(house, from)
  return (x: number, y: number) =>
    [Math.floor, Math.ceil].some((f) =>
      [Math.floor, Math.ceil].some((g) =>
        before.has(key(f(x / GRID), g(y / GRID))),
      ),
    )
}

/** The way on one storey, around the furniture. */
function route(
  house: Interior,
  from: { x: number; y: number },
  [x, y]: [number, number],
): [number, number][] | null {
  const { before, key, end } = search(
    house,
    [from.x, from.y],
    (a, b) => Math.hypot(a - x, b - y) < GRID,
  )
  if (!end) return null
  const way: [number, number][] = [[x, y]]
  for (
    let at: [number, number] | null | undefined = end;
    at;
    at = before.get(key(...at))
  )
    way.unshift([at[0] * GRID, at[1] * GRID])
  return way
}

/** Somebody who is at home and awake. */
export class Occupant implements Walker {
  readonly look: Look
  readonly child: boolean
  /** The storey on which this one is. */
  level = 0
  x = 0
  y = 0
  side: Side = 0
  step = 0
  /** What this one is doing, and for how many more seconds. */
  spot!: Spot
  rest = 0
  sitting = false
  way: Step[] = []
  words = ''
  speaking = 0
  shy = 0.6

  constructor(look: Look, child: boolean) {
    this.look = look
    this.child = child
  }

  /** Sitting with the face to the viewer; on the sofa only the back of the head is seen. */
  get faces() {
    return this.sitting && this.side === 0
  }

  get depth() {
    return this.sitting ? this.spot.seat!.depth : this.y
  }
}

/** All who are at home when the player comes in. */
export class Occupants {
  readonly awake: Occupant[] = []
  /** Who lies in which bed. */
  readonly beds = new Map<Piece, Look[]>()
  /** Where their dog lies. */
  readonly dog: {
    x: number
    y: number
    level: number
    coat: number
    happy: number
  } | null = null
  /** All storeys, the lowest one first. */
  private readonly storeys: Interior[]
  private readonly random: () => number
  private readonly spots: Spot[]
  private readonly hour: number

  constructor(
    storeys: Interior[],
    { people, dog, hour }: Company,
    random: () => number = Math.random,
  ) {
    this.storeys = storeys
    this.random = random
    this.hour = hour
    this.spots = storeys.flatMap((house) => {
      const { level, door, flights, h } = house,
        reached = flood(
          house,
          door === null ? [flights[0].x, 8] : [door, h - 2],
        )
      return house.pieces
        .flatMap(spotsAt)
        .filter(({ x, y }) => fits(house, x, y) && reached(x, y))
        .map((spot) => ({ ...spot, level }))
    })
    const ground = storeys.find(({ level }) => level === 0)!,
      beds = storeys.flatMap(({ pieces }) => pieces.filter((p) => places(p)))
    for (const { look, child, asleep } of people) {
      const bed =
        asleep &&
        // The children in their own beds, if one is free.
        beds
          .filter((p) => places(p) > (this.beds.get(p)?.length ?? 0))
          .sort((a, b) =>
            child
              ? BEDS.indexOf(b.kind) - BEDS.indexOf(a.kind)
              : BEDS.indexOf(a.kind) - BEDS.indexOf(b.kind),
          )[0]
      if (bed) {
        this.beds.set(bed, [...(this.beds.get(bed) ?? []), look])
        continue
      }
      const who = new Occupant(look, child),
        spot = this.free(child)
      if (!spot) continue
      who.spot = spot
      this.awake.push(who)
      this.arrive(who)
      who.rest *= this.random()
    }
    if (dog === null) return
    for (let i = 0; i < 60; i++) {
      const house = ground,
        room = house.rooms[Math.floor(random() * house.rooms.length)],
        x = Math.round(room.x + 16 + random() * (room.w - 32)),
        y = Math.round(48 + random() * (house.h - 62))
      if (
        Math.abs(x - house.door!) < 24 ||
        ![-12, 0, 12].every((dx) => fits(house, x + dx, y)) ||
        this.spots.some(
          (s) => s.level === 0 && Math.hypot(s.x - x, s.y - y) < 18,
        )
      )
        continue
      this.dog = { x, y, level: 0, coat: dog, happy: 0 }
      break
    }
  }

  /** Somewhere nobody else is, as people like it at this hour. */
  private free(child: boolean, but?: Spot): Spot | undefined {
    const part = this.hour < 11 ? 0 : this.hour < 18 ? 1 : 2,
      list = this.spots.filter(
        (s) =>
          s !== but &&
          !(child && s.grown) &&
          !this.awake.some((o) => o.spot === s),
      )
    const like = ({ likes, level, play }: Spot) =>
      likes[part] *
      // They live on the ground floor, and go to the cellar only now and then.
      (level === 0 ? 1 : level < 0 ? 0.2 : 0.45) *
      (play ? (child ? 5 : 0.3) : 1)
    let left = this.random() * list.reduce((sum, s) => sum + like(s), 0)
    return list.find((s) => (left -= like(s)) <= 0)
  }

  private arrive(who: Occupant) {
    const { x, y, side, seat, level } = who.spot
    Object.assign(who, { x, y, level, side, step: 0, way: [] })
    who.sitting = !!seat
    if (seat) Object.assign(who, { x: seat.x, y: seat.y })
    who.rest = (seat ? 20 : 7) + this.random() * 15
  }

  /** The way through the rooms and, if need be, over the stairs. */
  private path(
    from: { x: number; y: number; level: number },
    to: Spot,
  ): Step[] | null {
    const way: Step[] = [],
      at = { x: from.x, y: from.y }
    let { level } = from
    while (level !== to.level) {
      const house = this.on(level),
        flight = house.flights.find(
          (f) =>
            f.to !== null &&
            Math.sign(f.to - level) === Math.sign(to.level - level),
        ),
        part = flight && route(house, at, [flight.x, 2])
      if (!part) return null
      for (const [x, y] of part) way.push([x, y, level])
      level = flight.to!
      Object.assign(at, { x: flight.land, y: 4 })
      way.push([at.x, at.y, level])
    }
    const last = route(this.on(level), at, [to.x, to.y])
    if (!last) return null
    for (const [x, y] of last) way.push([x, y, level])
    return way
  }

  private on(level: number) {
    return this.storeys.find((house) => house.level === level)!
  }

  /** Goes on; the player is on the storey `level`. */
  update(seconds: number, man: Walker, level: number) {
    const { dog } = this
    if (dog) dog.happy -= seconds
    for (const who of this.awake) {
      const far =
        who.level === level
          ? Math.hypot(who.x - man.x, who.y - man.y)
          : Infinity
      who.speaking -= seconds
      who.shy -= seconds
      if (who.speaking <= 0) who.words = ''
      if (far < NEAR && who.shy <= 0) this.greet(who, man)
      if (who.way.length) {
        // Nobody walks through the player.
        if (far < GIRTH + 5 && this.ahead(who, man)) who.step = 0
        else this.walk(who, seconds)
        continue
      }
      // While they talk they stay.
      if (!who.words) who.rest -= seconds
      if (who.rest > 0) continue
      const spot = this.free(who.child, who.spot),
        from = who.sitting ? who.spot : who,
        way = spot && this.path({ ...from, level: who.level }, spot)
      if (!way) {
        who.rest = 10
        continue
      }
      // Up from the chair; the player may stand just there.
      if (
        who.sitting &&
        far < Infinity &&
        Math.hypot(from.x - man.x, from.y - man.y) < GIRTH + 3
      ) {
        who.rest = 2
        continue
      }
      Object.assign(who, { x: from.x, y: from.y, sitting: false, spot, way })
    }
    for (const who of this.awake)
      if (!who.sitting && who.level === level) this.push(who, man)
  }

  private ahead(who: Occupant, man: Walker) {
    const [x, y] = who.way[0]
    return (x - who.x) * (man.x - who.x) + (y - who.y) * (man.y - who.y) >= 0
  }

  private walk(who: Occupant, seconds: number) {
    let left = PACE * seconds
    while (left > 0 && who.way.length) {
      const [x, y, level] = who.way[0]
      if (level !== who.level) {
        // At the other end of the stairs
        Object.assign(who, { x, y, level })
        who.way.shift()
        continue
      }
      const dx = x - who.x,
        dy = y - who.y,
        far = Math.hypot(dx, dy),
        part = far > left ? left / far : 1
      if (far > 0.1)
        who.side =
          Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0
      who.x += dx * part
      who.y += dy * part
      if (part === 1) who.way.shift()
      left -= far
    }
    who.step += seconds * 5
    if (!who.way.length) this.arrive(who)
  }

  private greet(who: Occupant, man: Walker) {
    const list = who.child
      ? CHILD
      : this.hour < 11
        ? MORNING
        : this.hour >= 18
          ? EVENING
          : HELLOS
    who.words = list[Math.floor(this.random() * list.length)]
    who.speaking = 3
    who.shy = 25 + 20 * this.random()
    if (who.way.length || who.sitting) return
    const dx = man.x - who.x,
      dy = man.y - who.y
    who.side = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0
  }

  /** The player cannot walk through somebody. */
  private push(at: { x: number; y: number; level: number }, man: Walker) {
    const far = Math.hypot(man.x - at.x, man.y - at.y)
    if (far >= GIRTH) return
    const x = at.x + ((far ? man.x - at.x : 1) / (far || 1)) * GIRTH,
      y = at.y + ((far ? man.y - at.y : 0) / (far || 1)) * GIRTH
    const house = this.on(at.level)
    if (fits(house, x, man.y)) man.x = x
    if (fits(house, man.x, y)) man.y = y
  }

  /** Can the player pet the dog from here? */
  nearDog(man: Walker, level: number) {
    const { dog } = this
    return (
      !!dog &&
      dog.level === level &&
      Math.hypot(dog.x - man.x, dog.y - man.y) < 24
    )
  }
}
