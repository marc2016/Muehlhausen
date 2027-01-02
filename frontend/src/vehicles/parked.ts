import { Track } from '../map/trains'
import { hash } from '../map/art'
import type { Crop } from '../farm/fields'
import { GATE } from '../map/firehouse'
import { BAYS } from '../map/machineshed'
import { M, type World } from '../map/map'
import {
  distance,
  type Drive,
  follow,
  GAP,
  type Ground,
  hasRoom,
  type Motion,
  place,
  rim,
} from './drive'
import { TRUCKS } from './garbage'
import { BUSES } from './line'
import type { Load } from './haul'
import { type Kind, type KindName, KINDS } from './kinds'

const DOWN = Math.PI / 2

export interface Vehicle extends Motion {
  readonly kind: KindName
  /** Larger while it is unfolded. */
  size: Drive
  /** Which of the colours of its kind. */
  colour: number
  /** Are its blue lights on? */
  blue?: boolean
  /** Is it down and at work? */
  down?: boolean
  /** How far the body of a tipper is up, and how much soil it has; it starts full. */
  raised?: number
  soil?: number
  /** The trailer it pulls. */
  tows?: Vehicle
  /** What flies has a place of its own, and is so high above the ground ... */
  home?: { x: number; y: number; angle: number }
  high?: number
  /** ... or on its way up, else down. */
  aloft?: boolean
  /** The horses in a trailer by their numbers, and whether its ramp is down. */
  horses?: readonly number[]
  open?: boolean
  /** What is seen of the things in a trailer; see `PILES`. */
  piles?: readonly number[]
  /** The pallets and bales that the player has put on it, by their places in `WARES`. */
  pallets?: readonly number[]
  /** How much of the harvest is seen in it. */
  harvest?: { step: number; crop: Crop }
  /** The car on its bed, for a tow truck. */
  load?: Load
}

/**
 * Where the farm machinery stands, in metres, with its front to the north:
 * what works the soil beside the wheat in the east, what makes hay on the
 * meadow in the west.
 */
const PARK: [KindName, number, number][] = [
  ['giant', 1138, 790],
  ['tractor', 1145, 790],
  ['chopper', 1152, 790],
  ['beet', 1160, 791],
  ['telehandler', 1167, 790],
  ['plough', 1138, 802],
  ['harrow', 1145, 802],
  ['drill', 1152, 802],
  ['sprayer', 1159, 803],
  ['slurry', 1165, 803],
  ['spreader', 1171, 803],
  ['baler', 1177, 802],
  ['tractor', 706, 700],
  ['mower', 706, 711],
  ['rake', 711, 711],
  ['wagon', 701, 713],
]

/**
 * Where the emergency vehicles stand, in metres: at the sports grounds with
 * their school, at the parish hall and in the streets near the start.
 */
const SERVICES: [KindName, number, number, number][] = [
  ['policeVan', 285, 668, 0],
  ['police', 846, 780.6, 0],
  ['ambulance', 158, 811, DOWN],
  ['doctor', 930, 741, 0],
  ['policeHelicopter', 262, 700, -0.4],
  ['rescueHelicopter', 917, 823, 0.6],
]

/**
 * At the stations in Unna: half on the pavement beside the police station, and in
 * front of the gates of the ambulance station.
 */
const STATIONS: [KindName, number, number][] = [
  ['police', -2841.6, 1208.5],
  ['policeVan', -2841.6, 1219.5],
  ['ambulance', -1315.9, 1811.5],
  ['ambulance', -1304.7, 1811.5],
  ['doctor', -1293.5, 1809],
]

/**
 * Lorries, in metres, in the yards of the industrial estate; one is a few streets
 * from the start. The tippers stand close to heaps of soil.
 */
const LORRIES: [KindName, number, number, number, number][] = [
  ['lorry', 953.5, 700, DOWN, 0],
  ['lorry', 322, 1700, 0, 1],
  ['dumper', 491, 1569, 0, 0],
  ['dumper', 26, 1671, 0, 1],
  ['unit', 339.8, 1746, DOWN, 1],
  ['container', 339.8, 1800, DOWN, 0],
  ['tank', 339.8, 1838, DOWN, 0],
  ['timber', 339.8, 1866, DOWN, 0],
]

/** Where taxis wait, in metres: at the station and in the Heerener Straße. */
const TAXIS: [KindName, number, number, number][] = [
  ['taxi', 1101.4, 1158, 2.88],
  ['taxiVan', 1089.3, 1161.2, 2.88],
  ['taxi', 870.8, 734.9, 1.94],
  ['taxiVan', 857, 860.7, 2.12],
]

/**
 * Carriages, in metres: a small one near the start, the covered wagon on the farm
 * beside the horses, and two along the track that passes their pasture.
 */
const CARRIAGES: [KindName, number, number, number, number][] = [
  ['gig', 828, 766, -DOWN, 0],
  ['prairie', 764, 644, -DOWN / 2, 0],
  ['landau', 780, 685, -DOWN / 2, 0],
  ['landau', 784, 736, 0, 1],
]

/** Wheelbarrows near the start and on the two farms, with their colours. */
const BARROWS: [number, number, number, number][] = [
  [872, 787, 0, 1],
  [847.5, 790, 0, 2],
  [862, 587.5, Math.PI, 0],
  [901.5, 631.5, 0, 0],
  [1148, 2042, 0, 2],
]

/**
 * Where a bicycle stands at a rack, from there in units: in front of the hoops, where
 * one sees it from the side, else beside or behind them.
 */
const AT_RACK: Place[] = [
  ...[5, 9, 13].flatMap((y) =>
    [0, -8, 8, -16, 16].map((x): Place => [x, y, 0]),
  ),
  [-26, 0, DOWN],
  [26, 0, DOWN],
  [-12, 9, DOWN],
  [0, -9, 0],
]

/** A position in units and a direction. */
type Place = [x: number, y: number, angle: number]

const reach = ({ size }: Vehicle) => (size.length + size.width) / 2
const apart = (a: Vehicle, b: Vehicle) => {
  // Most are far from each other, which is seen without measuring.
  const far = reach(a) + reach(b) + 3
  return (
    Math.abs(a.x - b.x) > far ||
    Math.abs(a.y - b.y) > far ||
    Math.hypot(a.x - b.x, a.y - b.y) > far ||
    (rim(a, a.size).every(([x, y]) => distance(b, b.size, x, y) > 3) &&
      rim(b, b.size).every(([x, y]) => distance(a, a.size, x, y) > 3))
  )
}

/** Is there nothing under it either, such as a lamp that would hold it in its place? */
function clear(ground: Ground, v: Vehicle) {
  const { length, width } = v.size,
    n = Math.ceil(length / GAP),
    m = Math.ceil(width / GAP)
  for (let i = 1; i < n; i++)
    for (let j = 1; j < m; j++)
      if (
        ground.blocked(
          ...place(v, (i / n - 0.5) * length, (j / m - 0.5) * width),
        )
      )
        return false
  return true
}

/** Where cars of the villagers are while they are not on the map. */
export const AWAY = -1e6

/** The models of cars in the village; what is there more than once is common. */
const MODELS: KindName[] = [
  'car',
  'estate',
  'saloon',
  'tiny',
  'van',
  'car',
  'cabrio',
  'estate',
  'saloon',
  'offroader',
  'tiny',
  'classic',
  'pickup',
  'car',
  'estate',
  'camper',
  'saloon',
  'van',
  'tiny',
  'sport',
  'offroader',
  'car',
  'estate',
  'saloon',
  'pickup',
]

/** The cars that villagers drive around, also the same in every game. */
export const spare = (): Vehicle[] =>
  Array.from({ length: 24 }, (_, i) => {
    // Now and then a farmer passes on a tractor.
    const kind =
        i % 8 === 7 ? 'tractor' : MODELS[(i - (i >> 3)) % MODELS.length],
      { size, colours } = KINDS[kind]
    return {
      kind,
      size,
      x: AWAY * (i + 1),
      y: AWAY,
      angle: 0,
      speed: 0,
      colour: i % colours.length,
    }
  })

/** The buses that drive the lines. */
export const lineBuses = (): Vehicle[] =>
  Array.from({ length: BUSES }, (_, i) => ({
    kind: 'bus',
    size: KINDS.bus.size,
    x: AWAY * (i + 50),
    y: AWAY,
    angle: 0,
    speed: 0,
    colour: 0,
  }))

/**
 * What drives by timetable, for the time that a player has it. Vehicles are told
 * to others by their number, so all are there in every game and season.
 */
export const regulars = (): Map<string, Vehicle> =>
  new Map(
    (
      [
        ...Array.from({ length: 8 }, (_, i) => [
          `plough${i}`,
          i % 2 ? 'smallGritter' : 'gritter',
        ]),
        ['van', 'parcelVan'],
        ['bike', 'postBike'],
        ['sweeper0', 'sweeper'],
        ['sweeper1', 'sweeper'],
        ...Array.from({ length: 4 }, (_, i) => [`craft${i}`, 'van']),
        ...Array.from({ length: TRUCKS }, (_, i) => [`garbage${i}`, 'garbage']),
        ['craft4', 'cleaner'],
        ['small0', 'smallSweeper'],
      ] as [string, KindName][]
    ).map(([id, kind], i) => [
      id,
      {
        kind,
        size: KINDS[kind].size,
        x: AWAY * (i + 101),
        y: AWAY,
        angle: 0,
        speed: 0,
        // The vans of the craftspeople are orange.
        colour: kind === 'van' ? 1 : 0,
      },
    ]),
  )

/** Forklifts wait in the industrial estate beside what they can lift. */
const FORKLIFTS: [KindName, number, number, number, number?][] = [
  ['forklift', 134, 1646, 0],
  ['forklift', 155, 1714.5, 0, 1],
  ['forklift', 274, 1726, 0, 1],
  ['forklift', 340, 1810, 0],
  ['forklift', 354, 1855.5, 0, 1],
  ['forklift', 121, 1931, 0],
  ['forklift', 470, 1664, 0],
  ['heavyForklift', 329.5, 1826, DOWN],
  ['heavyForklift', 160, 1644, DOWN],
  ['heavyForklift', 271, 1744, -DOWN],
  ['heavyForklift', 482, 1563.5, -DOWN],
  ['palletJack', 363, 1801, -DOWN],
  ['palletJack', 212, 1715, 0],
  ['palletJack', 450, 1595, -DOWN],
]

/** Where the vehicles stand when the game starts, the same in every game. */
export function parked(ground: Ground, world: World): Vehicle[] {
  const all: Vehicle[] = [],
    tracks = (world.rails ?? []).map((line) => new Track(line))
  /** Adds a vehicle if there is room; the position is in units. */
  const add = (
    kind: KindName,
    x: number,
    y: number,
    angle: number,
    colour: number,
  ): Vehicle | undefined => {
    const { size } = KINDS[kind],
      v: Vehicle = { kind, size, x, y, angle, speed: 0, colour }
    if (!hasRoom(ground, v, v.size) || !clear(ground, v)) return undefined
    // The next train would push it away.
    if (tracks.some((track) => track.locate(x, y).far < size.length / 2 + 14))
      return undefined
    if (!all.every((other) => apart(v, other))) return undefined
    all.push(v)
    return v
  }
  /**
   * Adds a car of the model that belongs to this place, or a small one if there
   * is no room; `luck` is from 0 to 1. `at` tells where one of a size stands.
   */
  const car = (luck: number, at: (size: Drive) => Place | null) => {
    const kind = MODELS[Math.floor(luck * MODELS.length)]
    for (const one of new Set<KindName>([kind, 'car'])) {
      const { size, colours } = KINDS[one],
        place = at(size)
      if (place && add(one, ...place, Math.floor(luck * 997) % colours.length))
        return
    }
  }
  // Half on the pavement on the right-hand side, a few steps from the player, so
  // that others can pass.
  if (world.car)
    add('car', (world.car.x + 3.1) * M, (world.car.y + 1) * M, -DOWN, 0)
  // Close to the start stands a tractor that already has its trailer.
  // At the end of the street, not on the lawn beside the garages.
  const first = add('tractor', 828 * M, 746 * M, DOWN, 0)
  if (first) first.tows = add('tipper', first.x, first.y - 55, DOWN, 0)
  for (const [kind, x, y] of world.things)
    if (kind === 'car')
      car(hash(x, y, 93), () => [
        x * M,
        (y - 3) * M,
        (y * 10) & 1 ? DOWN : -DOWN,
      ])
  add('bicycle', 858 * M, 770 * M, DOWN + 0.35, 1)
  add('skateboard', 868.5 * M, 771 * M, DOWN + 0.5, 2)
  // Combine harvesters wait at the edge of the corn; one is near the village.
  for (const [x, y, angle, colour] of [
    [756, 706, 0, 0],
    [1046, 745, 0, 1],
    [820, 215, -DOWN, 0],
    [240, 800, 0, 1],
  ])
    add('combine', x * M, y * M, angle, colour)
  // Skateboards lie beside the sports grounds.
  for (const [, x, y, u, v, long, wide] of world.pitches ?? [])
    add(
      'skateboard',
      (x + (u * long) / 2 - v * (wide / 2 + 2)) * M,
      (y + (v * long) / 2 + u * (wide / 2 + 2)) * M,
      hash(x, y, 91) * 6,
      (hash(x, y, 92) * 3) | 0,
    )
  for (const {
    form,
    look,
    x,
    y,
    w,
    h,
    back,
    brewery,
    pub,
  } of world.buildings) {
    const luck = hash(x, y, 90),
      front = (y + h) * M
    if (form === 'garage' && luck < 0.6)
      car(hash(x, y, 94), ({ length }) => {
        const left = (x + w / 2) * M,
          // Behind the building where the street is, clear of its roof.
          top = back ? y * M - length / 2 - 14 : front + length / 2 + 4
        // A car in front of a garage does not stand on the street.
        return ground.road(left, back ? top - length / 2 : top + length / 2)
          ? null
          : [left, top, luck < 0.3 ? -DOWN : DOWN]
      })
    // Some people leave their bicycle in front of the house, not in the garden.
    // At the clubhouse it would stand in the way to the door.
    if (form === 'haus' && !back && look !== 'club' && luck < 0.2) {
      // Beside the doors of the toilets there is no room for it.
      const aside = look === 'toilets' ? 3 * M : 0
      add('bicycle', (x + w) * M - 16 + aside, front + 8, 0, (luck * 15) | 0)
    }
    if (form === 'scheune' && w >= 13 && !brewery && !pub && look !== 'shed') {
      const kind = luck < 0.5 ? 'tipper' : 'bales',
        colour = luck < 0.25 ? 1 : 0,
        left = (x + w * 0.3) * M
      // In front of a barn stand a tractor and, hitched or beside it, a trailer; a
      // bit further on if there is a tree.
      const at = (x: number) =>
          add('tractor', x, front + 26, 0, ((luck * 30) % 3) | 0),
        tractor = at(left) ?? at(left + 3 * M)
      if (!tractor) continue
      const trailer: Vehicle = {
        kind,
        size: KINDS[kind].size,
        x: tractor.x - 60,
        y: tractor.y,
        angle: 0,
        speed: 0,
        colour,
      }
      const behind = follow(tractor, tractor.size, {
        at: trailer,
        size: trailer.size,
      })
      tractor.tows =
        luck < 0.4 ? add(kind, behind.x, behind.y, 0, colour) : undefined
      if (!tractor.tows) add(kind, tractor.x + 70, front + 30, 0, colour)
    }
  }
  // On the farm beside the horses stand the trailers for them: two behind cars, the
  // large one for the tractor in front of the barn.
  for (const [car, trailer, x, y] of [
    ['offroader', 'horseBox', 747.5, 642],
    ['pickup', 'horseCart', 754.5, 643],
  ] as const) {
    const puller = add(car, x * M, y * M, -DOWN, 0)
    if (!puller) continue
    const { hitch } = puller.size,
      { eye } = KINDS[trailer].size
    puller.tows = add(trailer, puller.x, puller.y - hitch! + eye!, -DOWN, 0)
  }
  add('horseVan', 768 * M, 651 * M, -DOWN, 0)
  // The machines stand in rows on their fields.
  for (const [kind, x, y] of PARK) add(kind, x * M, y * M, -DOWN, 0)
  // A bus waits at the stop in the Werler Straße, a fire engine at the station
  // of the volunteers, and one of each in the streets near the start.
  add('bus', 1084 * M, 1413.6 * M, Math.PI - 0.07, 0)
  // It stands in the garage, whose gate is the only part of it that closes.
  const station = world.buildings.find((b) => b.look === 'fire')
  if (station)
    add(
      'fire',
      station.x * M + GATE.at,
      (station.y + station.h) * M - 36,
      DOWN,
      0,
    )
  add('bus', 869.7 * M, 824 * M, DOWN - 0.12, 1)
  // Two have a break in the yard of the bus station in Unna.
  for (const y of [1289, 1294]) add('bus', -2182 * M, y * M, Math.PI, 0)
  add('fire', 903 * M, 734.3 * M, Math.PI + 0.2, 0)
  // The emergency vehicles are spread over the village.
  for (const [kind, x, y, angle] of SERVICES) {
    const v = add(kind, x * M, y * M, angle, 0)
    if (v && (KINDS[kind] as Kind).flies) v.home = { x: v.x, y: v.y, angle }
  }
  // A tow truck stands near the start, another in a yard of the industrial
  // estate. Go-karts wait near the start and at the sports ground, where
  // the large car park is empty.
  add('tow', 861.2 * M, 803.6 * M, DOWN - 0.29, 0)
  add('tow', 486 * M, 1606 * M, -DOWN, 0)
  add('kart', 835 * M, 780.4 * M, 0, 0)
  add('kart', 830 * M, 780 * M, 0, 2)
  for (const [i, colour] of [0, 1, 2].entries())
    add('kart', (270 + i * 4) * M, 668 * M, -DOWN, colour)
  // A street sweeper stands down the street from the start.
  add('sweeper', 868.6 * M, 795 * M, -DOWN - 0.38, 0)
  // Three cars with open trailers stand up the street from the start.
  for (const [car, trailer, x, y, angle] of [
    ['estate', 'boxTrailer', 871.7, 760.4, -1.22],
    ['pickup', 'flatTrailer', 878.3, 743.4, -1.22],
    ['offroader', 'rampTrailer', 862, 760, Math.PI - 1.19],
  ] as const) {
    const puller = add(car, x * M, y * M, angle, 1)
    if (!puller) continue
    const behind = puller.size.hitch! - KINDS[trailer].size.eye!
    puller.tows = add(trailer, ...place(puller, behind, 0), angle, 0)
  }
  // Motorhomes stand beside the streets around the start, on lawns
  // and on a meadow; the first clear of the Christmas tree.
  add('alcove', 877 * M, 775 * M, 0, 0)
  add('sleek', 777 * M, 701 * M, 0, 1)
  add('liner', 942.5 * M, 700.5 * M, DOWN, 0)
  // Most camper vans stand far out; one is near the start.
  add('camper', 874.5 * M, 782 * M, 0, 1)
  for (const [kind, x, y, angle, colour] of LORRIES)
    add(kind, x * M, y * M, angle, colour)
  // One tractor unit already has its trailer, which overlaps it. It stands across
  // the street from the others, where nothing is in front of it.
  const unit = add('unit', 355 * M, 1746 * M, -DOWN, 0)
  if (unit) {
    all.pop()
    const behind = unit.size.hitch! - KINDS.curtain.size.eye!,
      trailer = add('curtain', ...place(unit, behind, 0), unit.angle, 0)
    all.push(unit)
    unit.tows = trailer
  }
  for (const [kind, x, y, angle, colour] of CARRIAGES)
    add(kind, x * M, y * M, angle, colour)
  for (const [x, y, angle, colour] of BARROWS)
    add('barrow', x * M, y * M, angle, colour)
  // Some people leave theirs beside the house.
  for (const { form, x, y, h, back } of world.buildings) {
    const luck = hash(x, y, 96)
    if (form === 'haus' && !back && luck < 0.12)
      add(
        'barrow',
        x * M - 14,
        (y + h) * M - 12,
        DOWN,
        Math.floor(luck * 997) % 3,
      )
  }
  for (const [kind, x, y, angle] of TAXIS) add(kind, x * M, y * M, angle, 0)
  // The scooter of the pizzeria stands beside the way to its door.
  const pizzeria = world.buildings.find((b) => b.pizzeria)
  if (pizzeria)
    add(
      'scooter',
      (pizzeria.x + 8.6) * M,
      (pizzeria.y + pizzeria.h + 7.6) * M,
      0.75,
      0,
    )
  for (const [kind, x, y, angle, colour = 0] of FORKLIFTS)
    add(kind, x * M, y * M, angle, colour)
  // A telescopic loader stands on the dairy farm in front of its bales, and a trailer
  // for bales on the field beside the other one.
  add('telehandler', 903 * M, 592.5 * M, -DOWN, 0)
  add('bales', 1187 * M, 788 * M, -DOWN, 0)
  // Machines stand in the open barn with their front to the yard; the last bay is free.
  const shed = world.buildings.find((b) => b.look === 'shed')
  if (shed)
    for (const [i, kind] of (['baler', 'tractor', 'giant'] as const).entries())
      add(
        kind,
        shed.x * M + BAYS[i],
        (shed.y + shed.h) * M - 34,
        DOWN,
        i === 1 ? 1 : 0,
      )
  for (const [kind, x, y] of world.things)
    if (kind === 'bicycle_parking') {
      const colour = Math.floor(hash(x, y, 97) * 3)
      AT_RACK.some(([dx, dy, angle]) =>
        add('bicycle', x * M + dx, y * M + dy, angle, colour),
      )
    }
  for (const [kind, x, y] of STATIONS) add(kind, x * M, y * M, DOWN, 0)
  // At the rest areas of the motorway they stand slantwise.
  for (const [x, y, angle] of world.highway?.cars ?? [])
    car(hash(x, y, 93), () => [x * M, y * M, (angle / 180) * Math.PI])
  // The trucks of the city cleaning: one near the start, one in the old town of Unna,
  // where a narrow sweeper waits at the market, too.
  add('cleaner', 866 * M, 813 * M, DOWN, 0)
  add('cleaner', -2580 * M, 1632 * M, DOWN, 0)
  add('smallSweeper', -2554 * M, 1650 * M, 0, 0)
  return all
}
