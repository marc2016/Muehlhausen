import type { Seat } from '../map/bench'
import type { Lamp } from '../map/darkness'
import { M } from '../map/map'

/** The tents and their colours. Saved games and messages name them by their place here. */
export const TENTS = ['Kleines Zelt', 'Kuppelzelt', 'Großes Tipi'] as const
export const COLOURS = [
  '#3a9e9a',
  '#e8953a',
  '#d9483a',
  '#3a70b8',
  '#8a5bb0',
] as const
export const COLOUR_NAMES = ['Türkis', 'Orange', 'Rot', 'Blau', 'Lila'] as const

export interface Place {
  x: number
  y: number
}

/** A camp as others see it. The place is the middle of the tent's front. */
export interface Camp extends Place {
  tent: number
  colour: number
  /** Does the fire burn? */
  fire?: true
  /** Is there no stove on the table? */
  bare?: true
  /** Does a cask of beer stand beside the tent? */
  keg?: true
}

/** What the player keeps of camping. */
export interface CampSaved {
  /** Pieces of firewood in the bag. */
  wood: number
  tent: number
  colour: number
  /** Where the camp stands, if there is one. */
  at?: Place
  /** Until when the fire burns, in milliseconds since 1970. */
  burns?: number
}

/** What somebody does at a camp or on a bench; messages name it by this number. */
export const POSES = {
  sleep: 1,
  roast: 2,
  cook: 3,
  guitar: 4,
  brew: 5,
  /** On a bench: with a book, and asleep without one or with it on the lap. */
  read: 20,
  doze: 21,
  nod: 22,
} as const
export type Pose = (typeof POSES)[keyof typeof POSES]

/** The first fire needs no search. */
export const newCamp = (): CampSaved => ({ wood: 3, tent: 0, colour: 0 })

const within = (value: unknown, end: number) =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) < end

/** Reads what a saved game holds; what is not understood starts anew. */
export function readCamp(value: Partial<CampSaved>): CampSaved {
  const start = newCamp(),
    { wood, tent, colour, at, burns } = value
  return {
    wood: within(wood, MOST_WOOD + 1) ? wood! : start.wood,
    tent: within(tent, TENTS.length) ? tent! : start.tent,
    colour: within(colour, COLOURS.length) ? colour! : start.colour,
    ...(at &&
      Number.isFinite(at.x) &&
      Number.isFinite(at.y) && { at: { x: at.x, y: at.y } }),
    ...(Number.isFinite(burns) && { burns }),
  }
}

/** So much wood lights the fire or keeps it going, for so many milliseconds. */
export const WOOD = 3
/** Room for the logs of a few trees. */
export const MOST_WOOD = 30
export const BURNS = 5 * 60_000

/** Where everything stands, seen from the middle of the tent's front, in units. */
export const FIRE = { x: 0, y: 52 }
export const LOGS = [
  { x: -46, y: 52 },
  { x: 46, y: 52 },
]
export const TABLE = { x: 74, y: 14 }
export const KEG = { x: -50, y: 14 }
/** Free ground between the tent and the fire, where the player stands afterwards. */
const YARD = { x: 0, y: 26 }
/** All of it lies in this part. */
const PART = { x0: -68, y0: -14, x1: 98, y1: 60 }

type Box = [x: number, y: number, w: number, h: number]
const BOXES: Box[] = [
  [-32, -13, 64, 12],
  [-14, 45, 28, 9],
  [-64, 46, 36, 6],
  [28, 46, 36, 6],
  [54, 8, 40, 6],
]
const KEG_BOX: Box = [KEG.x - 10, KEG.y - 7, 20, 7]

/** Does something of this camp stand here? */
export const covers = (camp: Place & Pick<Camp, 'keg'>, x: number, y: number) =>
  (camp.keg ? [...BOXES, KEG_BOX] : BOXES).some(
    ([a, b, w, h]) =>
      x >= camp.x + a &&
      x < camp.x + a + w &&
      y >= camp.y + b &&
      y < camp.y + b + h,
  )

/** Two seats on each log. */
export const seatsAt = (camp: Place): Seat[] =>
  LOGS.flatMap(({ x, y }) =>
    [-9, 9].map((aside) => ({ x: camp.x + x + aside, y: camp.y + y + 1 })),
  )

const far = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y)
const beside = (camp: Place, part: Place, man: Place, reach: number) =>
  far({ x: camp.x + part.x, y: camp.y + part.y }, man) < reach

export const atTent = (camp: Place, man: Place) =>
  beside(camp, { x: 0, y: 8 }, man, 24)
export const atKeg = (camp: Place, man: Place) => beside(camp, KEG, man, 24)
export const atStove = (camp: Place, man: Place) => beside(camp, TABLE, man, 32)
export const onLog = (camp: Place, { x, y }: Place) =>
  seatsAt(camp).some((s) => Math.abs(s.x - x) < 1 && Math.abs(s.y - y) < 1)
export const atFire = (camp: Place, man: Place) =>
  beside(camp, FIRE, man, 34) || onLog(camp, man)

/** Whether the whole camp has room here. `free` tells it for one point. */
function hasRoom({ x, y }: Place, free: (x: number, y: number) => boolean) {
  for (let v = PART.y0; ; v = Math.min(PART.y1, v + 8)) {
    for (let u = PART.x0; ; u = Math.min(PART.x1, u + 8)) {
      if (!free(x + u, y + v)) return false
      if (u === PART.x1) break
    }
    if (v === PART.y1) return true
  }
}

/** The nearest place for a camp around the player, up to ten metres away. */
export function findPlace(
  man: Place,
  free: (x: number, y: number) => boolean,
): Place | null {
  for (let away = 0; away <= 10 * M; away += M)
    for (let turn = 0; turn < (away ? 16 : 1); turn++) {
      const angle = (turn * Math.PI) / 8,
        at = {
          x: Math.round(man.x - YARD.x + away * Math.cos(angle)),
          y: Math.round(man.y - YARD.y + away * Math.sin(angle)),
        }
      if (hasRoom(at, free)) return at
    }
  return null
}

/** Where the player stands who has just pitched the tent. */
export const yardOf = (camp: Place): Place => ({
  x: camp.x + YARD.x,
  y: camp.y + YARD.y,
})

/** What shines at a camp; `time` in seconds makes the fire flicker. */
export function lampsOf(camp: Camp, lit: boolean, time: number): Lamp[] {
  const lamps: Lamp[] = []
  if (camp.fire) {
    const flicker =
      1 + 0.05 * Math.sin(time * 9 + camp.x) + 0.03 * Math.sin(time * 23)
    lamps.push(
      { x: camp.x, y: camp.y + FIRE.y - 8, size: 120 * flicker },
      { x: camp.x, y: camp.y + FIRE.y - 8, size: 50, strength: 0.7 },
    )
  }
  if (lit) lamps.push({ x: camp.x, y: camp.y - 16, size: 74, strength: 0.9 })
  return lamps
}
