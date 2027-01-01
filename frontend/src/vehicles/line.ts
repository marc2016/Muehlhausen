import { type GameMap, M } from '../map/map'
import type { Corner } from '../map/passers'
import type { Roads, Spot } from './roads'

/** Places that the line leads through, in metres. */
type Via = [number, number]

/** A line on which buses drive in both directions. */
export interface BusLine {
  /** What people call it, such as "1". */
  name: string
  /** So many buses drive in each direction. */
  buses: number
  /** The closed way in each direction. */
  ways: Via[][]
  /** Where it goes: of these places the next one ahead tells its direction. */
  towards: { stop: string; words: string }[]
}

/**
 * Through the village: from the block at Zum Osterfeld past the Denkmal, the
 * Bruchgärten and the Heerener Straße to the station, over the railway, along
 * Hohlweg and Hellweg and back.
 */
const VILLAGE: Via[] = [
  [190, 860],
  [190, 918],
  [543, 700],
  [860, 645],
  [980, 850],
  [1146, 1050],
  [978, 1210],
  [955, 1400],
  [555, 1335],
  [772, 1100],
  [862, 790],
  [860, 645],
  [543, 700],
  [129, 905],
]
/** In the west of Uelzen a bus turns on the block at the level crossing, in both directions alike. */
const TURN: Via[] = [
  [-649, 983],
  [-823, 1045],
  [-734, 1111],
  [-649, 983],
]
/**
 * From Uelzen past the school and along the Dorfstraße to the south of the village,
 * and on the Werler Straße to the station of Uelzen.
 */
const UELZEN: Via[] = [
  [-174, 903],
  [-62, 801],
  [129, 669],
  [128, 906],
  [344, 943],
  [787, 975],
  [748, 1259],
  [538, 1455],
  [99, 1486],
  [-44, 1318],
  [-127, 1206],
  [-174, 903],
]
/** At the lake it is a loop for buses, also in both directions alike. */
const LAKE: Via[] = [
  [1529, 1385],
  [1562, 1481],
  [1529, 1385],
]
/** From the lake past Lünern and over the Mühlhauser Berg to the station. */
const EAST: Via[] = [
  [1910, 1358],
  [1885, 526],
  [1873, 342],
  [1018, 627],
  [980, 850],
  [1146, 1050],
  [978, 1210],
  [955, 1426],
]

/** Each line has places of its own; at the Denkmal and at the station people change. */
export const LINES: BusLine[] = [
  {
    name: '1',
    buses: 2,
    ways: [VILLAGE, [...VILLAGE].reverse()],
    towards: [
      { stop: 'Bahnhof', words: 'zum Bahnhof' },
      { stop: 'Denkmal', words: 'zum Denkmal' },
    ],
  },
  {
    name: '2',
    buses: 2,
    ways: [
      [...TURN, ...UELZEN],
      [...TURN, ...[...UELZEN].reverse()],
    ],
    towards: [
      { stop: 'Bahnübergang', words: 'nach Uelzen' },
      { stop: 'Denkmal', words: 'zum Denkmal' },
    ],
  },
  {
    name: '3',
    buses: 2,
    ways: [
      [...LAKE, ...EAST],
      [...LAKE, ...[...EAST].reverse()],
    ],
    towards: [
      { stop: 'See', words: 'zum See' },
      { stop: 'Bahnhof', words: 'zum Bahnhof' },
    ],
  },
]

/** So many buses drive on all lines together. */
export const BUSES = LINES.reduce((n, line) => n + 2 * line.buses, 0)

/** A stop is so near to the street, in units. */
const REACH = 11 * M
/** So far past its sign a bus stops with its front, so that the door is there. */
const PAST = 10

export interface BusStop {
  name: string
  x: number
  y: number
}

/** A stop on the way of a line. */
export interface Call {
  stop: BusStop
  /** It is between this corner of the way and the next one ... */
  edge: number
  /** ... so far from the first. */
  along: number
  /** Where the front of the bus has to be. */
  front: Spot
}

export const stopsOf = (map: GameMap): BusStop[] =>
  map.world.things.flatMap(([kind, x, y, name]) =>
    kind === 'bus_stop'
      ? [{ name: String(name ?? ''), x: x * M, y: y * M }]
      : [],
  )

const far = (a: Spot, b: Spot) => Math.hypot(b.x - a.x, b.y - a.y)

/** The way on from a street to a corner without turning round on the spot. */
function onward(roads: Roads, [a, b]: [Corner, Corner], goal: Corner) {
  interface Step {
    at: Corner
    from: Corner
    long: number
    before?: Step
  }
  const open: Step[] = [{ at: b, from: a, long: 0 }],
    done = new Map<Corner, Set<Corner>>()
  while (open.length) {
    let best = 0
    for (let i = 1; i < open.length; i++)
      if (open[i].long < open[best].long) best = i
    const [step] = open.splice(best, 1),
      { at, from } = step,
      seen = done.get(at) ?? new Set()
    if (seen.has(from)) continue
    done.set(at, seen.add(from))
    if (at === goal && step.before) {
      const way: Corner[] = []
      for (let s: Step | undefined = step; s?.before; s = s.before)
        way.unshift(s.at)
      return way
    }
    for (const to of roads.next.get(at) ?? []) {
      // No bus gets round so sharp a corner.
      const turn =
        ((at.x - from.x) * (to.x - at.x) + (at.y - from.y) * (to.y - at.y)) /
        (far(from, at) * far(at, to) || 1)
      if (to === from || turn < -0.6) continue
      open.push({
        at: to,
        from: at,
        long: step.long + far(at, to),
        before: step,
      })
    }
  }
  return null
}

/** The closed way through all these places, or nothing if there is none. */
export function route(roads: Roads, via: Via[]): Corner[] {
  const corners = [...roads.next].filter(([, to]) => to.length).map(([c]) => c)
  if (!corners.length) return []
  const goals = via.map(([x, y]) =>
      corners.reduce((a, b) =>
        far(a, { x: x * M, y: y * M }) <= far(b, { x: x * M, y: y * M })
          ? a
          : b,
      ),
    ),
    [first] = goals
  let best: Corner[] = []
  for (const second of roads.next.get(first)!) {
    const way = [first, second]
    let ok = true
    for (const goal of [...goals.slice(1), first]) {
      if (way.at(-1) === goal) continue
      const more = onward(roads, way.slice(-2) as [Corner, Corner], goal)
      if (!more) {
        ok = false
        break
      }
      way.push(...more)
    }
    // It begins where it ends, and goes on the same way.
    const last = way.at(-2)
    if (!ok || !last || last === second) continue
    way.pop()
    if (!best.length || whole(way) < whole(best)) best = way
  }
  return best
}

/** How long a closed way is, in units. */
export const whole = (way: Corner[]) =>
  way.reduce((sum, c, i) => sum + far(c, way[(i + 1) % way.length]), 0)

/** The stops on the right-hand side of a way, in its order. */
export function calls(roads: Roads, way: Corner[], stops: BusStop[]): Call[] {
  const out: Call[] = []
  for (const stop of stops) {
    let last: { edge: number; off: number } | undefined
    way.forEach((a, edge) => {
      const b = way[(edge + 1) % way.length],
        long = far(a, b)
      if (!long) return
      const u = (b.x - a.x) / long,
        v = (b.y - a.y) / long,
        dx = stop.x - a.x,
        dy = stop.y - a.y,
        along = Math.max(0, Math.min(long, dx * u + dy * v)),
        right = dy * u - dx * v,
        off = Math.hypot(dx - along * u, dy - along * v)
      if (right <= 0 || off > REACH) return
      const at = Math.min(long, along + PAST),
        lane = roads.lane(a, b),
        call = {
          stop,
          edge,
          along: at,
          front: { x: a.x + u * at - v * lane, y: a.y + v * at + u * lane },
        }
      // Near a bend it is beside two parts of the street.
      if (last && edge - last.edge < 3) {
        if (off < last.off) out[out.length - 1] = call
        else return
      } else out.push(call)
      last = { edge, off }
    })
  }
  return out.sort((a, b) => a.edge - b.edge || a.along - b.along)
}

/** How far a place on a closed way is from its start, in units. */
export const reached = (way: Corner[], edge: number, along: number) =>
  way
    .slice(0, edge)
    .reduce((sum, c, i) => sum + far(c, way[(i + 1) % way.length]), along)
