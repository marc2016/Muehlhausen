import type { Company } from './households'
import type { Interior, Piece } from './interior'
import { fits, type Side, type Walker } from './player'
import type { Look } from './art'
import { places } from './furniture'

/** Somewhere in a home where somebody does something. */
interface Spot {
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
}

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
function spotsAt(p: Piece): Spot[] {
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
      return [{ ...before, likes: [1, 2, 1] }]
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

/** Somebody who is at home and awake. */
export class Occupant implements Walker {
  readonly look: Look
  readonly child: boolean
  x = 0
  y = 0
  side: Side = 0
  step = 0
  /** What this one is doing, and for how many more seconds. */
  spot!: Spot
  rest = 0
  sitting = false
  way: [number, number][] = []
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
  readonly dog: { x: number; y: number; coat: number; happy: number } | null =
    null
  private readonly house: Interior
  private readonly random: () => number
  private readonly spots: Spot[]
  private readonly hour: number

  constructor(
    house: Interior,
    { people, dog, hour }: Company,
    random: () => number = Math.random,
  ) {
    this.house = house
    this.random = random
    this.hour = hour
    this.spots = house.pieces
      .flatMap(spotsAt)
      .filter(
        ({ x, y }) =>
          fits(house, x, y) &&
          this.path({ x: house.door, y: house.h - 2 }, [x, y]),
      )
    for (const { look, child, asleep } of people) {
      const bed =
        asleep &&
        // The children in their own beds, if one is free.
        house.pieces
          .filter((p) => places(p) > (this.beds.get(p)?.length ?? 0))
          .sort((a, b) =>
            child ? places(a) - places(b) : places(b) - places(a),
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
      const room = house.rooms[Math.floor(random() * house.rooms.length)],
        x = Math.round(room.x + 16 + random() * (room.w - 32)),
        y = Math.round(48 + random() * (house.h - 62))
      if (
        Math.abs(x - house.door) < 24 ||
        ![-12, 0, 12].every((dx) => fits(house, x + dx, y)) ||
        this.spots.some((s) => Math.hypot(s.x - x, s.y - y) < 18)
      )
        continue
      this.dog = { x, y, coat: dog, happy: 0 }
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
    let left = this.random() * list.reduce((sum, s) => sum + s.likes[part], 0)
    return list.find((s) => (left -= s.likes[part]) <= 0)
  }

  private arrive(who: Occupant) {
    const { x, y, side, seat } = who.spot
    Object.assign(who, { x, y, side, step: 0, way: [] })
    who.sitting = !!seat
    if (seat) Object.assign(who, { x: seat.x, y: seat.y })
    who.rest = (seat ? 20 : 7) + this.random() * 15
  }

  /** The way through the rooms and around the furniture. */
  private path(
    from: { x: number; y: number },
    [x, y]: [number, number],
  ): [number, number][] | null {
    const { house } = this,
      key = (i: number, j: number) => j * 1000 + i,
      start: [number, number] = [
        Math.round(from.x / GRID),
        Math.round(from.y / GRID),
      ],
      before = new Map<number, [number, number] | null>([
        [key(...start), null],
      ]),
      open = [start]
    for (let n = 0; n < open.length; n++) {
      const [i, j] = open[n]
      if (Math.hypot(i * GRID - x, j * GRID - y) < GRID) {
        const way: [number, number][] = [[x, y]]
        for (
          let at: [number, number] | null | undefined = [i, j];
          at;
          at = before.get(key(...at))
        )
          way.unshift([at[0] * GRID, at[1] * GRID])
        return way
      }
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
    return null
  }

  update(seconds: number, man: Walker) {
    const { dog } = this
    if (dog) dog.happy -= seconds
    for (const who of this.awake) {
      const far = Math.hypot(who.x - man.x, who.y - man.y)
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
        way = spot && this.path(from, [spot.x, spot.y])
      if (!way) {
        who.rest = 10
        continue
      }
      // Up from the chair; the player may stand just there.
      if (
        who.sitting &&
        Math.hypot(from.x - man.x, from.y - man.y) < GIRTH + 3
      ) {
        who.rest = 2
        continue
      }
      Object.assign(who, { x: from.x, y: from.y, sitting: false, spot, way })
    }
    for (const { x, y, sitting } of this.awake)
      if (!sitting) this.push({ x, y }, man)
  }

  private ahead(who: Occupant, man: Walker) {
    const [x, y] = who.way[0]
    return (x - who.x) * (man.x - who.x) + (y - who.y) * (man.y - who.y) >= 0
  }

  private walk(who: Occupant, seconds: number) {
    let left = PACE * seconds
    while (left > 0 && who.way.length) {
      const [x, y] = who.way[0],
        dx = x - who.x,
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
  private push(at: { x: number; y: number }, man: Walker) {
    const far = Math.hypot(man.x - at.x, man.y - at.y)
    if (far >= GIRTH) return
    const x = at.x + ((far ? man.x - at.x : 1) / (far || 1)) * GIRTH,
      y = at.y + ((far ? man.y - at.y : 0) / (far || 1)) * GIRTH
    if (fits(this.house, x, man.y)) man.x = x
    if (fits(this.house, man.x, y)) man.y = y
  }

  /** Can the player pet the dog from here? */
  nearDog(man: Walker) {
    const { dog } = this
    return !!dog && Math.hypot(dog.x - man.x, dog.y - man.y) < 24
  }
}
