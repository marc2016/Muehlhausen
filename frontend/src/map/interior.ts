import { hash } from './art'
import { doorsOf } from './houses'
import type { Building } from './map'

/** Works out the rooms of a house. All sizes are in units, as on the map. */

/** The height of the back wall. */
export const WALL = 46
/** The thickness of a wall between two rooms. */
export const PARTITION = 8
/** Half the width of the front door. */
export const DOOR = 10
/** This strip along the front wall stays free and joins the rooms. */
const LANE = 36

export type RoomKind = 'kitchen' | 'living' | 'bedroom' | 'bath'

export interface Room {
  kind: RoomKind
  x: number
  w: number
  /** Picks the colours of the room. */
  seed: number
}

/** Something that stands in a room. */
export interface Piece {
  kind: string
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

/** The kind, width, depth and height of a piece of furniture. */
type Size = [kind: string, w: number, d: number, h: number]

/** What stands along the back wall, the most important first. */
const ALONG: Record<RoomKind, Size[]> = {
  kitchen: [
    ['sink', 30, 12, 25],
    ['stove', 17, 12, 25],
    ['fridge', 15, 11, 39],
    ['cupboard', 22, 11, 38],
  ],
  living: [
    ['television', 34, 10, 34],
    ['bookshelf', 24, 9, 40],
    ['plant', 13, 9, 28],
    ['fireplace', 24, 10, 38],
  ],
  bedroom: [
    ['bed', 28, 42, 54],
    ['wardrobe', 28, 11, 41],
    ['nightstand', 11, 9, 24],
    ['desk', 26, 12, 24],
  ],
  bath: [
    ['tub', 40, 17, 25],
    ['basin', 16, 10, 24],
    ['toilet', 12, 15, 25],
    ['washer', 16, 12, 25],
  ],
}

/** What stands in the middle: from the centre of the room, and the foot. */
const MIDDLE: Record<RoomKind, [Size, number, number][]> = {
  kitchen: [
    [['chair', 10, 7, 20], -31, 71],
    [['table', 38, 15, 25], -19, 74],
    [['chair', 10, 7, 20], 21, 71],
  ],
  living: [
    [['coffee_table', 24, 9, 15], -12, 50],
    [['sofa', 42, 12, 24], -21, 79],
  ],
  bedroom: [[['armchair', 18, 11, 23], 22, 77]],
  bath: [[['basket', 12, 9, 17], 26, 72]],
}

/** Where children live, their beds stand in the bedroom instead of the armchair. */
const COTS: [Size, number, number][] = [
  [['cot', 20, 26, 36], 22, 80],
  [['cot', 20, 26, 36], -42, 80],
]

export class Interior {
  readonly rooms: Room[] = []
  readonly pieces: Piece[] = []
  /** The size of the floor. */
  readonly w: number
  readonly h: number
  /** The middle of the front door; it is in the front wall, at the bottom. */
  readonly door: number
  readonly seed: number
  private readonly children: number

  /** The home behind one door of a building; `id` is the number of the building. */
  constructor(b: Building, id: number, door: number, children = 0) {
    this.children = children
    const doors = doorsOf(b)
    this.seed = id * 2 + door
    this.h = 116 + Math.min(28, b.h * 2)
    const r = (n: number) => hash(this.seed, n, 131),
      size = (b.w * b.h * b.floors) / doors.length,
      kinds: RoomKind[] = ['kitchen', 'bedroom']
    if (size >= 70) kinds.push('living')
    if (size >= 140) kinds.push('bath')
    // Any order, but the door leads into the living room or the kitchen.
    kinds.sort((k, l) => r(k.length) - r(l.length))
    const at = Math.min(
        kinds.length - 1,
        Math.floor((doors[door] / (b.w * 8)) * kinds.length),
      ),
      first = kinds.indexOf(kinds.includes('living') ? 'living' : 'kitchen')
    ;[kinds[at], kinds[first]] = [kinds[first], kinds[at]]

    let x = 0
    kinds.forEach((kind, i) => {
      const w = 108 + Math.floor(r(i + 10) * 28)
      this.rooms.push({ kind, x, w, seed: Math.floor(r(i + 20) * 1e6) })
      x += w + PARTITION
    })
    this.w = x - PARTITION
    const hall = this.rooms[at]
    this.door = Math.round(hall.x + hall.w * (0.35 + r(30) * 0.3))
    for (const room of this.rooms) this.furnish(room)
  }

  private furnish(room: Room) {
    const r = (n: number) => hash(room.seed, n, 137),
      put = ([kind, w, d, h]: Size, x: number, y: number) =>
        this.pieces.push({ kind, x, y, w, d, h, seed: room.seed })
    let free = room.w - 6
    const row = ALONG[room.kind].filter(([, w]) => {
      if (w + 3 > free) return false
      free -= w + 3
      return true
    })
    const order = new Map(row.map((size, i) => [size, r(i)]))
    row.sort((a, b) => order.get(a)! - order.get(b)!)
    let x = room.x + 3
    for (const size of row) {
      x += free / (row.length + 1)
      put(size, Math.round(x), size[2])
      x += size[1] + 3
    }
    // The armchair and the basket stand where the row leaves the room deep enough.
    const middle = Math.round(room.x + room.w / 2)
    const cots = room.kind === 'bedroom' ? COTS.slice(0, this.children) : []
    for (const [size, dx, y] of cots.length ? cots : MIDDLE[room.kind]) {
      const mirrored =
        !cots.length && MIDDLE[room.kind].length === 1 && r(9) < 0.5
      put(size, middle + (mirrored ? -dx - size[1] : dx), y)
    }
  }

  /** Is there a wall or a piece of furniture at this point? */
  blocked(x: number, y: number): boolean {
    if (y >= this.h) return Math.abs(x - this.door) > DOOR || y > this.h + 12
    if (x < 0 || x >= this.w || y < 0) return true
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
