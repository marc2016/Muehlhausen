import type { Canvas } from '../map/art'
import { furniture } from '../map/furniture'
import { DOOR, PARTITION } from '../map/interior'
import type { Side } from '../map/player'
import { type PieceKind, SIZES } from '../map/rooms'
import {
  box,
  careTable,
  chair,
  coats,
  counter,
  cubicle,
  desk,
  mats,
  noticeBoard,
  officeDesk,
  pouch,
  staffTable,
  teacherDesk,
  vault,
  washbasins,
} from './art'
import { CLASSES } from './times'

/**
 * The rooms of the Osterfeldschule, all on one floor: one row behind the corridor and
 * one in front of it. Nobody outside knows what it looks like in there, so they are
 * invented. All sizes are in units.
 */

export type RoomKind =
  'class' | 'gym' | 'library' | 'toilet' | 'care' | 'staff' | 'office' | 'hall'

export interface Room {
  kind: RoomKind
  /** What the sign says. */
  name: string
  /** The number of the class in `CLASSES`. */
  group?: number
  x: number
  w: number
  /** The foot of its back wall. */
  y: number
  /** The middle of its door; the hall has none. */
  door: number
}

/** So deep are the rooms. */
const DEEP = 108
/** The wall between the back rooms and the corridor; one sees only its top. */
export const CUT = 5
/** The corridor is free down to here; behind the wall in front of it one sees less. */
const FREE = 158
/** The foot of the wall behind the front rooms. */
export const BACK = 207
/** Half the width of a door inside. */
export const GAP = 11
/** People walk along here. */
export const MIDDLE = 138
/** In a room people walk along the front, so far from its back wall. */
const LANE = 102

type Plan = [RoomKind, string, number, number?]
const row = (y: number, plans: Plan[]): Room[] => {
  let x = 0
  return plans.map(([kind, name, w, group]) => {
    const room = { kind, name, group, x, w, y, door: x + 14 }
    if (kind === 'hall') room.door = x + w / 2
    x += w + PARTITION
    return room
  })
}
const group = (n: number): Plan => ['class', CLASSES[n].toUpperCase(), 160, n]

const ROOMS: Room[] = [
  ...row(0, [
    ['gym', 'TURNHALLE', 250],
    ...[0, 1, 2, 3].map(group),
    ['library', 'LESEDSCHUNGEL', 160],
    ['toilet', 'WC', 88],
  ]),
  ...row(BACK, [
    ['care', 'BETREUUNG', 258],
    ['staff', 'LEHRERZIMMER', 130],
    ['office', 'SEKRETARIAT', 100],
    ['hall', 'PAUSENHALLE', 170],
    ...[4, 5, 6].map(group),
  ]),
]

export interface Stand {
  draw(): Canvas
  /** Its left edge, its foot, its width with the outline and how much floor it takes. */
  x: number
  y: number
  w: number
  d: number
  /** Another picture of it, such as a table with plates. */
  as?: Partial<Record<Setting, () => Canvas>>
  /** It is put on the table when the room is swept. */
  chair?: boolean
}
/** What lies on the tables. */
export type Setting = 'empty' | 'work' | 'food' | 'art'

/** A point on the floor. */
export type Point = [x: number, y: number]

/** A place for somebody in a room. */
export interface Spot {
  x: number
  y: number
  side: Side
  sits?: boolean
  /** The way from here to the door of the room. */
  way: Point[]
}

const piece = (kind: PieceKind, x: number, y: number, seed = x): Stand => {
  const [w, d, h] = SIZES[kind]
  return {
    x: x - 1,
    y,
    w: w + 2,
    d,
    draw: () => furniture({ kind, x, y, w, d, h, seed }),
  }
}

/** Where the double desks stand in a classroom, from its left edge and its back wall. */
const DESKS: Point[] = [52, 84].flatMap((y) =>
  [28, 72, 116].map((x): Point => [x, y]),
)
const LONG = 32

/** The tables of the care: from the left edge and the back wall. */
const TABLES: Point[] = [
  [66, 56],
  [124, 56],
  [66, 90],
  [124, 90],
]

export class School {
  readonly w = ROOMS[6].x + ROOMS[6].w
  readonly h = BACK + DEEP
  readonly rooms: readonly Room[] = ROOMS
  readonly hall = ROOMS.find(({ kind }) => kind === 'hall')!
  readonly door = this.hall.door
  readonly stands: Stand[] = []
  readonly spots = new Map<Room, Spot[]>()

  constructor() {
    for (const room of ROOMS) this.fit(room)
    // Jackets and bags hang in the corridor beside the doors of the classes.
    for (const { kind, x, w, door } of ROOMS.slice(0, 7))
      if (kind === 'class')
        for (let at = door + 18; at + 42 < x + w; at += 46)
          this.stands.push({
            x: at,
            y: 121,
            w: 42,
            d: 6,
            draw: () => coats(at),
          })
  }

  private fit(room: Room) {
    const { kind, x, y } = room,
      put = (kind: PieceKind, dx: number, dy: number) =>
        this.stands.push(piece(kind, x + dx, y + dy)),
      add = (
        draw: () => Canvas,
        [dx, dy]: Point,
        w: number,
        d: number,
        as?: Stand['as'],
      ) => this.stands.push({ draw, x: x + dx, y: y + dy, w, d, as }),
      spots: Spot[] = [],
      /** Somebody at a place, who leaves it to the side first if need be. */
      spot = (dx: number, dy: number, side: Side, sits = false, aside = dx) =>
        spots.push({
          x: x + dx,
          y: y + dy,
          side,
          sits,
          way: [
            [x + aside, y + dy],
            [x + aside, y + LANE],
            [room.door, y + LANE],
          ],
        })
    this.spots.set(room, spots)
    switch (kind) {
      case 'class':
        for (const [dx, dy] of DESKS) {
          add(() => desk('empty'), [dx, dy], LONG, 10, {
            work: () => desk('work'),
            food: () => desk('food'),
            art: () => desk('art'),
          })
          for (const [at, aside] of [
            [9, -6],
            [23, LONG + 6],
          ]) {
            spot(dx + at, dy + 9, 3, true, dx + aside)
            add(chair, [dx + at - 6, dy + 11], 12, 4)
            this.stands.at(-1)!.chair = true
          }
        }
        add(teacherDesk, [119, 29], 36, 11)
        put('bookshelf', 27, 10)
        return
      case 'gym':
        add(vault, [196, 34], 30, 12)
        add(mats, [202, 92], 42, 14)
        add(box, [8, 16], 26, 11)
        // They run around the middle; the first one waits for the signal.
        for (let i = 0; i < 12; i++) spot(60 + i * 10, 60 + (i % 3) * 12, 0)
        return
      case 'library':
        put('bookshelf', 30, 10)
        put('bookshelf', 56, 10)
        put('bookshelf', 108, 10)
        put('bookshelf', 133, 10)
        put('plant', 141, 42)
        put('plant', 27, 88)
        // The last number is where they walk between the others to the front.
        for (const [dx, dy, aside] of [
          [44, 46, 41],
          [84, 42, 69],
          [118, 54, 114],
          [56, 76, 41],
          [98, 80, 83],
          [134, 84, 119],
        ]) {
          add(() => pouch(dx), [dx - 10, dy + 2], 20, 9)
          spot(dx, dy + 3, 0, true, aside)
        }
        return
      case 'toilet':
        for (let i = 0; i < 3; i++) add(cubicle, [30 + i * 19, 20], 20, 18)
        add(washbasins, [40, 74], 44, 10)
        return
      case 'care':
        add(counter, [56, 14], 62, 12)
        put('fridge', 120, 12)
        put('bookshelf', 142, 10)
        put('toy_shelf', 172, 10)
        put('doll_house', 204, 10)
        put('castle', 224, 46)
        put('sofa', 196, 98)
        for (const [dx, dy] of TABLES) {
          add(() => careTable('empty'), [dx, dy], 40, 13, {
            work: () => careTable('work'),
            food: () => careTable('food'),
            art: () => careTable('work'),
          })
          for (const at of [10, 30]) {
            spot(dx + at, dy - 10, 0, true, dx + (at < 20 ? -8 : 48))
            spot(dx + at, dy + 9, 3, true, dx + (at < 20 ? -8 : 48))
            add(chair, [dx + at - 6, dy + 11], 12, 4)
          }
        }
        return
      case 'staff':
        add(() => staffTable(), [34, 72], 76, 20)
        put('cabinet', 30, 9)
        put('cupboard', 58, 11)
        put('files', 84, 10)
        put('plant', 110, 12)
        for (const at of [44, 62, 82, 100])
          spot(at, 48, 0, true, at < 70 ? 28 : 116)
        spot(28, 64, 2)
        spot(116, 66, 1)
        return
      case 'office':
        add(officeDesk, [36, 52], 50, 14)
        put('files', 32, 10)
        put('bookshelf', 50, 10)
        put('plant', 80, 12)
        put('chair', 60, 86)
        spot(60, 36, 0, true, 92)
        return
      case 'hall':
        add(noticeBoard, [8, 32], 58, 6)
        put('plant', 150, 102)
        put('plant', 8, 102)
        put('table_football', 126, 52)
        spot(118, 70, 1)
    }
  }

  blocked(x: number, y: number): boolean {
    const { door, h, w, hall } = this
    if (y >= h) return Math.abs(x - door) > DOOR || y > h + 12
    if (y < 0 || x < 0 || x >= w) return true
    const front = y >= FREE,
      inHall = x >= hall.x && x < hall.x + hall.w
    if (y < DEEP + CUT || front) {
      const here = this.rooms.find(
        (room) => room.y > 0 === front && x >= room.x && x < room.x + room.w,
      )
      // The walls between the rooms, and those along the corridor.
      if (!here) return true
      if (
        (front ? y < BACK && !inHall : y >= DEEP) &&
        Math.abs(x - here.door) > GAP
      )
        return true
    }
    return this.stands.some(
      (s) => x >= s.x && x < s.x + s.w && y >= s.y - s.d && y < s.y,
    )
  }

  /** The room in which a point is; null in the corridor. */
  at(x: number, y: number): Room | null {
    return (
      this.rooms.find(
        (r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + DEEP,
      ) ?? null
    )
  }

  /** From a place to the corridor. */
  out(room: Room, { way }: Spot): Point[] {
    return [
      ...way,
      // Through the wall: the door of a front room is in its back wall.
      ...(room.y && room !== this.hall
        ? ([[room.door, BACK + 10]] as Point[])
        : []),
      [room.door, MIDDLE],
    ]
  }

  /** Out of the corridor to the front door. */
  get exit(): Point[] {
    return [
      [this.door, MIDDLE],
      [this.door, this.h + 4],
    ]
  }
}
