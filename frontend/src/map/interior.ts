import { fits } from './player'
import { hash } from './art'
import { doorsOf } from './houses'
import type { Building } from './map'
import { type PieceKind, type RoomKind, ROOMS, SIZES, themeOf } from './rooms'

/** Works out the rooms of a house, storey by storey. All sizes are in units, as on the map. */

/** The height of the back wall. */
export const WALL = 46
/** The thickness of a wall between two rooms. */
export const PARTITION = 8
/** Half the width of the front door. */
export const DOOR = 10
/** This strip along the front wall stays free and joins the rooms. */
const LANE = 36
/** So much of the back wall a flight of stairs takes. */
const FLIGHT = 30
/** Half the width in which one can go up or down. */
const STEPS = 10
/** The roof slopes down over this much of an attic, left and right. */
export const SLOPE = 24

export interface Room {
  kind: RoomKind
  x: number
  w: number
  /** Picks the colours of the room. */
  seed: number
}

/** Something that stands in a room. */
export interface Piece {
  kind: PieceKind
  /** The left edge and the foot. */
  x: number
  y: number
  w: number
  /** How much of the floor it takes, from the foot to the back. */
  d: number
  /** Its height in the picture, with the floor it takes. */
  h: number
  seed: number
}

/** Something on the wall or on the floor that stops nobody. */
export interface Detail {
  kind: string
  /** Its middle, and its upper edge on the wall or its foot on the floor. */
  x: number
  y: number
  seed: number
}

/** The way to another storey: one walks into it, as into a door. */
export interface Flight {
  /** Its middle; it is in the back wall. */
  x: number
  /** The storey to which it leads; nobody climbs up a pole. */
  to: number | null
  /** Where one comes out there. */
  land: number
  look: 'stairs' | 'ladder' | 'pole'
}

/** What a building is used for, if nobody lives there. */
export type Use = 'fire' | 'parish' | 'barn' | 'club' | 'changing'

/** What the walls and the floor are like. */
export type Style = 'home' | 'attic' | 'cellar' | 'fire' | 'parish' | 'barn'

/** One storey before it is furnished. */
interface Plan {
  level: number
  name: string
  style: Style
  /** Is it directly below the roof, so that the walls slope? */
  roof?: boolean
  /** From the left; a storey may have no room in some places. */
  kinds: (RoomKind | null)[]
}

/** One storey of a house. */
export class Interior {
  readonly rooms: Room[] = []
  readonly pieces: Piece[] = []
  readonly flights: Flight[] = []
  /** What hangs on the walls. */
  readonly hung: Detail[] = []
  /** What lies on the floor. */
  readonly litter: Detail[] = []
  /** The size of the floor. */
  readonly w: number
  readonly h: number
  /** The middle of the front door, in the front wall; upstairs there is none. */
  readonly door: number | null
  readonly seed: number
  /** 0 is the ground floor, -1 the cellar. */
  readonly level: number
  readonly name: string
  readonly style: Style
  readonly roof: boolean

  constructor(
    { level, name, style, roof, kinds }: Plan,
    { seed, h, widths, hall, door }: Frame,
    flights: Flight[],
    cots: number[],
  ) {
    this.level = level
    this.name = name
    this.style = style
    this.roof = !!roof
    this.seed = seed
    this.h = h
    const first = kinds.findIndex((kind) => kind)
    let x = 0
    kinds.forEach((kind, i) => {
      if (!kind) return
      const w = widths[i],
        room = {
          kind,
          x,
          w,
          seed: Math.floor(hash(seed, i + 20 + level * 40, 131) * 1e6),
        }
      // Brothers and sisters do not love the same.
      while (
        this.rooms.some(
          (one) =>
            one.kind === 'kids' &&
            kind === 'kids' &&
            themeOf(one.seed) === themeOf(room.seed),
        )
      )
        room.seed++
      this.rooms.push(room)
      if (i === hall) this.flights.push(...flights)
      x += w + PARTITION
    })
    this.w = x - PARTITION
    this.door = level === 0 ? door : null
    // The stairs are where they are in the full width of the house.
    const left = widths
      .slice(0, first)
      .reduce((sum, w) => sum + w + PARTITION, 0)
    for (const flight of this.flights) flight.x -= left
    let n = 0
    for (const room of this.rooms)
      this.furnish(room, room.kind === 'kids' ? cots[n++] : 0)
  }

  private furnish(room: Room, cots: number) {
    const r = (n: number) => hash(room.seed, n, 137),
      plan = ROOMS[room.kind],
      put = (kind: PieceKind, x: number, y: number) => {
        const [w, d, h] = SIZES[kind]
        this.pieces.push({ kind, x, y, w, d, h, seed: room.seed })
      },
      sets = plan.middle ?? [[]],
      centre = sets[Math.floor(r(8) * sets.length)],
      // What stands in the middle does not stand at the wall as well.
      other = (kind: PieceKind) => centre.every(([one]) => one !== kind),
      must = plan.must.filter(other),
      maybe = (plan.maybe ?? [])
        .filter(other)
        .map((kind, i) => ({ kind, luck: r(i + 60) }))
        .sort((a, b) => a.luck - b.luck)
        .map(({ kind }) => kind),
      row: PieceKind[] = Array.from({ length: cots }, () => 'cot')
    // The free part of the back wall, between the stairs and below the roof.
    let from = room.x + 3,
      to = room.x + room.w - 3
    if (this.roof && room === this.rooms[0]) from += SLOPE / 2
    if (this.roof && room === this.rooms.at(-1)) to -= SLOPE / 2
    for (const { x } of this.flights) {
      if (x < room.x || x > room.x + room.w) continue
      if (x < room.x + room.w / 2) from = Math.max(from, x + FLIGHT / 2)
      else to = Math.min(to, x - FLIGHT / 2)
    }
    let free = to - from
    for (const kind of row) free -= SIZES[kind][0] + 3
    for (const [i, kind] of [...must, ...maybe].entries()) {
      const w = SIZES[kind][0] + 3
      // Some of the wall stays free for what hangs there.
      if (w > free - (i < must.length ? 0 : r(i + 30) * 26)) continue
      free -= w
      row.push(kind)
    }
    const order = row.map((_, i) => i).sort((a, b) => r(a) - r(b))
    let x = from
    for (const i of order) {
      x += free / (row.length + 1)
      put(row[i], Math.round(x), SIZES[row[i]][1])
      x += SIZES[row[i]][0] + 3
    }

    const middle = Math.round(room.x + room.w / 2),
      mirrored = r(9) < 0.5
    for (const [kind, dx, y] of centre)
      put(kind, middle + (mirrored ? -dx - SIZES[kind][0] : dx), y)
    this.decorate(room, from, to)
  }

  /** Hangs something on the free parts of the wall, and leaves small things on the floor. */
  private decorate(room: Room, from: number, to: number) {
    const r = (n: number) => hash(room.seed, n, 139),
      { wall, litter = [] } = ROOMS[room.kind],
      row = this.pieces
        .filter((p) => p.x >= room.x && p.x < room.x + room.w && p.y === p.d)
        .sort((a, b) => a.x - b.x),
      things = [...wall].sort(
        // A parish hall has its cross for sure.
        (a, b) =>
          (a === 'cross' ? -1 : r(wall.indexOf(a) + 1)) -
          (b === 'cross' ? -1 : r(wall.indexOf(b) + 1)),
      )
    let n = 0
    const hang = (x: number, y: number) => {
      if (n < 4 && n < things.length)
        this.hung.push({
          kind: things[n++],
          x: Math.round(x),
          y,
          seed: room.seed + n * 7,
        })
    }
    // In the gaps, and above what is low and has no window over it.
    const ends = [...row.map((p) => p.x), to]
    let left = from
    ends.forEach((right, i) => {
      if (right - left >= 20) hang((left + right) / 2, -38)
      const p = row[i]
      if (!p) return
      if (p.h - p.d <= 20 && p.w >= 20 && !WINDOWED.has(p.kind))
        hang(p.x + p.w / 2, -38)
      left = p.x + p.w
    })

    const count = Math.min(litter.length, 1 + Math.floor(r(20) * 4)),
      start = Math.floor(r(21) * litter.length)
    for (let i = 0; i < count; i++)
      for (let turn = 0; turn < 12; turn++) {
        const x = Math.round(
            room.x + 12 + r(30 + i * 20 + turn) * (room.w - 24),
          ),
          y = Math.round(32 + r(31 + i * 20 + turn * 3) * (this.h - 42))
        if (
          this.pieces.some(
            (p) =>
              x > p.x - 9 && x < p.x + p.w + 9 && y > p.y - p.h && y < p.y + 9,
          ) ||
          this.litter.some((l) => Math.hypot(l.x - x, l.y - y) < 20) ||
          (this.door !== null &&
            Math.abs(x - this.door) < 26 &&
            y > this.h - 30)
        )
          continue
        const kind = litter[(start + i) % litter.length]
        this.litter.push({ kind, x, y, seed: room.seed + i * 11 })
        break
      }
  }

  /** The stairs into which somebody at this point has walked. */
  flight(x: number, y: number): Flight | undefined {
    return y < 0
      ? this.flights.find((f) => f.to !== null && Math.abs(f.x - x) <= STEPS)
      : undefined
  }

  /** The stairs in front of which one stands, or nearly so. */
  beside(x: number): Flight | undefined {
    return this.flights.find(
      (f) => f.to !== null && Math.abs(f.x - x) <= FLIGHT / 2 + 1,
    )
  }

  /** So far from the wall one comes out of the stairs: in front of what stands beside them. */
  landing(x: number): number {
    const sides = [x - FLIGHT, x + FLIGHT].filter(
      (to) => to > 5 && to < this.w - 5,
    )
    for (let y = 18; y <= 48; y += 2)
      if (
        fits(this, x, y) &&
        sides.some((to) => {
          for (let at = x; at !== to; at += Math.sign(to - x))
            if (!fits(this, at, y)) return false
          return true
        })
      )
        return y
    return 18
  }

  /** Is there a wall or a piece of furniture at this point? */
  blocked(x: number, y: number): boolean {
    if (y >= this.h)
      return (
        this.door === null || Math.abs(x - this.door) > DOOR || y > this.h + 12
      )
    if (y < 0) return y < -12 || !this.flight(x, y)
    if (x < 0 || x >= this.w) return true
    return (
      this.rooms.some(
        (room) => x < room.x && x >= room.x - PARTITION && y < this.h - LANE,
      ) ||
      this.pieces.some(
        (p) => x >= p.x && x < p.x + p.w && y >= p.y - p.d && y < p.y,
      )
    )
  }

  /** The foot of the walls between the rooms. */
  get partition() {
    return this.h - LANE
  }
}

/** Above these there is a window or something of their own. */
export const WINDOWED = new Set<PieceKind>([
  'sink',
  'desk',
  'office',
  'tub',
  'bed',
  'guest_bed',
  'cot',
  'stove',
  'basin',
  'nightstand',
  'workbench',
  'plant',
])

/** What all storeys of a house have in common. */
interface Frame {
  seed: number
  h: number
  /** The widths of the rooms, from the left. */
  widths: number[]
  /** Which of them has the stairs. */
  hall: number
  door: number
}

/** What is known about who lives there, or what the building is for. */
export interface Living {
  children?: number
  use?: Use
}

/**
 * All storeys behind one door of a building, the lowest one first. `id` is the
 * number of the building. The same door always leads to the same rooms.
 */
export function storeysOf(
  b: Building,
  id: number,
  door: number,
  { children = 0, use }: Living = {},
): Interior[] {
  const seed = id * 2 + door,
    r = (n: number) => hash(seed, n, 131),
    doors = doorsOf(b),
    size = (b.w * b.h) / doors.length,
    { plans, widths, hall } = (use ? PUBLIC[use] : home)(b, size, r, {
      children,
      // The stairs are near the door.
      at: (n) => Math.min(n - 1, Math.floor((doors[door] / (b.w * 8)) * n)),
    }),
    x = widths.slice(0, hall).reduce((sum, w) => sum + w + PARTITION, 0),
    w = widths[hall],
    frame: Frame = {
      seed,
      h: 116 + Math.min(14, b.h),
      widths,
      hall,
      door: Math.round(x + w * (0.35 + r(30) * 0.3)),
    },
    look = use === 'barn' ? 'ladder' : 'stairs',
    lowest = plans[0].level,
    /** The flight above a storey; they take turns on the left and on the right. */
    above = (level: number) =>
      Math.round(
        (level - lowest) % 2 ? x + w - 4 - FLIGHT / 2 : x + 4 + FLIGHT / 2,
      ),
    /** From the left end of the storey instead of that of the house. */
    shift = ({ kinds }: Plan) =>
      widths
        .slice(
          0,
          kinds.findIndex((kind) => kind),
        )
        .reduce((sum, one) => sum + one + PARTITION, 0),
    // Two children have a room of their own each, if there is room for it.
    rooms = plans.reduce(
      (sum, { kinds }) => sum + kinds.filter((k) => k === 'kids').length,
      0,
    ),
    cots = rooms > 1 ? Array<number>(rooms).fill(1) : [children]
  return plans.map((plan, i) => {
    const flights: Flight[] = []
    for (const [other, at] of [
      [plans[i - 1], above(plan.level - 1)],
      [plans[i + 1], above(plan.level)],
    ] as const)
      if (other)
        flights.push({ x: at, to: other.level, land: at - shift(other), look })
    const storey = new Interior(plan, frame, flights, cots)
    if (use === 'fire') pole(storey)
    return storey
  })
}

/** The firefighters slide down from the briefing room to the engine. */
function pole(storey: Interior) {
  const room = storey.rooms.find(
    ({ kind }) => kind === 'briefing' || kind === 'engine',
  )!
  const row = storey.pieces
      .filter((p) => p.x >= room.x && p.y === p.d)
      .filter((p) => p.x < room.x + room.w),
    x = room.x + room.w - 18
  // It needs the right end of the back wall.
  for (const p of row)
    if (p.x + p.w > x - 15) storey.pieces.splice(storey.pieces.indexOf(p), 1)
  for (const list of [storey.hung, storey.litter])
    for (const d of list.filter((d) => d.x > x - 24 && d.x < x + 24))
      list.splice(list.indexOf(d), 1)
  storey.flights.push({
    x,
    to: storey.level ? 0 : null,
    land: x,
    look: 'pole',
  })
}

interface Draft {
  plans: Plan[]
  widths: number[]
  hall: number
}
type Draw = (
  b: Building,
  size: number,
  r: (n: number) => number,
  more: { children: number; at: (rooms: number) => number },
) => Draft

const mixed = <T>(list: T[], r: (n: number) => number, salt: number) =>
  list
    .map((one, i) => ({ one, luck: r(salt + i) }))
    .sort((a, b) => a.luck - b.luck)
    .map(({ one }) => one)

/** The storeys of a home: as many as one sees from outside, often with a cellar. */
const home: Draw = (b, size, r, { children, at }) => {
  const pitched = b.shape !== 'flat',
    /** Who has only one storey sleeps below the roof, or beside the living room. */
    single = b.floors === 1 && !pitched,
    n = Math.max(
      size < 75 ? 3 : size < 150 ? 4 : 5,
      children ? 4 : 3,
      single ? (children ? 6 : 5) : 0,
    ),
    hall = at(n),
    widths = Array.from({ length: n }, (_, i) =>
      i === hall
        ? 108 + Math.floor(r(i + 10) * 20)
        : 110 + Math.floor(r(i + 10) * 28),
    ),
    extra = mixed<RoomKind>(
      ['study', 'music', 'hobby', 'library', 'dining', 'utility'],
      r,
      40,
    ),
    /** Puts the first ones into the rooms, in any order, and the hall where it is. */
    fill = (list: (RoomKind | undefined)[], salt: number) => {
      const kinds: RoomKind[] = mixed(
        list.slice(0, n - 1).map((kind) => kind ?? 'guest'),
        r,
        salt,
      )
      kinds.splice(hall, 0, 'hall')
      return kinds
    },
    /** Below the roof and in the cellar there are fewer rooms, all beside the stairs. */
    part = (list: RoomKind[], rooms: number): (RoomKind | null)[] => {
      const m = Math.min(rooms, n),
        start = Math.max(0, Math.min(n - m, hall - Math.floor(m / 2))),
        rest = list.slice(1)
      return widths.map((_, i) =>
        i < start || i >= start + m
          ? null
          : i === hall
            ? list[0]
            : rest.shift()!,
      )
    },
    sleep: RoomKind[] = [
      'bedroom',
      ...(children ? (['kids'] as const) : []),
      'bath',
      ...(children === 2 && n === 5 ? (['kids'] as const) : []),
    ],
    plans: Plan[] = []
  if (r(3) < 0.8)
    plans.push({
      level: -1,
      name: 'Keller',
      style: 'cellar',
      kinds: part(
        [
          'cellar',
          'boiler',
          ...mixed<RoomKind>(['party', 'workshop', 'larder', 'games'], r, 50),
        ],
        r(4) < 0.45 ? 2 : 3,
      ),
    })
  const downstairs: (RoomKind | undefined)[] = single
    ? ['kitchen', 'living', ...sleep, extra.pop()]
    : ['kitchen', 'living', r(5) < 0.5 ? 'dining' : 'toilet', 'toilet']
  if (!single && downstairs[2] === 'toilet') downstairs[3] = extra[0]
  plans.push({
    level: 0,
    name: 'Erdgeschoss',
    style: 'home',
    kinds: fill(downstairs, 60),
  })
  const used = new Set(downstairs),
    others = extra.filter((kind) => !used.has(kind))
  if (b.floors === 1 && pitched)
    plans.push({
      level: 1,
      name: 'Dachgeschoss',
      style: 'home',
      roof: true,
      kinds: fill([...sleep, others[0], 'guest'], 70),
    })
  for (let level = 1; level < b.floors; level++)
    plans.push({
      level,
      name: `${level}. Stock`,
      style: 'home',
      kinds: fill(
        level === 1
          ? [...sleep, others[0], 'guest']
          : ['guest', others[1], 'bath', others[2]],
        70 + level * 10,
      ),
    })
  if (b.floors > 1 && pitched && r(6) < 0.8)
    plans.push({
      level: b.floors,
      name: 'Dachboden',
      style: 'attic',
      roof: true,
      kinds: part(
        ['attic', ...mixed<RoomKind>(['railway', 'den', 'attic'], r, 55)],
        r(7) < 0.5 ? 2 : 3,
      ),
    })
  return { plans, widths, hall }
}

const PUBLIC: Record<Use, Draw> = {
  fire: () => ({
    widths: [116, 196, 122],
    hall: 0,
    plans: [
      {
        level: 0,
        name: 'Fahrzeughalle',
        style: 'fire',
        kinds: ['hall', 'engine', 'lockers'],
      },
      {
        level: 1,
        name: 'Schulungsraum',
        style: 'fire',
        roof: true,
        kinds: ['hall', 'briefing', 'kitchen'],
      },
    ],
  }),
  parish: () => ({
    widths: [126, 118, 188],
    hall: 1,
    plans: [
      {
        level: -1,
        name: 'Keller',
        style: 'cellar',
        kinds: ['boiler', 'cellar', null],
      },
      {
        level: 0,
        name: 'Gemeindesaal',
        style: 'parish',
        kinds: ['kitchen', 'hall', 'assembly'],
      },
      {
        level: 1,
        name: 'Jugendräume',
        style: 'parish',
        kinds: ['library', 'hall', 'youth'],
      },
      {
        level: 2,
        name: 'Dachboden',
        style: 'attic',
        roof: true,
        kinds: ['attic', 'attic', null],
      },
    ],
  }),
  club: () => ({
    widths: [196, 120],
    hall: 0,
    plans: [
      {
        level: 0,
        name: 'Vereinsraum',
        style: 'parish',
        kinds: ['clubroom', 'kitchen'],
      },
      {
        level: 1,
        name: 'Jugendraum und Büro',
        style: 'parish',
        kinds: ['youth', 'study'],
      },
    ],
  }),
  changing: () => ({
    widths: [136, 100, 136, 112],
    hall: 1,
    plans: [
      {
        level: 0,
        name: 'Umkleidekabinen',
        style: 'home',
        kinds: ['cabin', 'corridor', 'cabin', 'showers'],
      },
    ],
  }),
  barn: (_, size, r, { at }) => {
    const n = size < 200 ? 2 : 3,
      hall = at(n),
      others = mixed<RoomKind>(['stall', 'feed', 'workshop'], r, 40),
      lofts = mixed<RoomKind>(['hay', 'feed', 'hay'], r, 45)
    return {
      hall,
      widths: Array.from(
        { length: n },
        (_, i) => (i === hall ? 140 : 118) + Math.floor(r(i + 10) * 20),
      ),
      plans: [
        {
          level: 0,
          name: 'Tenne',
          style: 'barn',
          kinds: Array.from({ length: n }, (_, i) =>
            i === hall ? 'threshing' : others.pop()!,
          ),
        },
        {
          level: 1,
          name: 'Heuboden',
          style: 'barn',
          roof: true,
          kinds: Array.from({ length: n }, (_, i) =>
            i === hall ? 'hay' : lofts.pop()!,
          ),
        },
      ],
    }
  },
}
