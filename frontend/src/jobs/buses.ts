import type { Look } from '../map/art'
import { CHILDREN, childDressed } from '../map/children'
import { bubble, HEART } from '../map/creatures'
import { SAID } from '../map/life'
import { type Item, M } from '../map/map'
import { PEOPLE } from '../map/passers'
import { pose } from '../map/poses'
import { dressed } from '../map/wardrobe'
import type { Door, Spot } from '../play/spots'
import { mark } from '../play/things'
import type { Buses } from '../vehicles/buses'
import { type Motion, place } from '../vehicles/drive'
import type { KindName } from '../vehicles/kinds'
import type { BusStop, Call } from '../vehicles/line'
import type { Vehicle } from '../vehicles/parked'
import { Pictures, teddy } from './art'
import type { Job, Trade } from './jobs'
import { close, distance, FAR, newId, someDoor, type Village } from './places'

const BUS: readonly KindName[] = ['bus']
/** So many stops belong to one turn on a line. */
const STOPS = 4
/** So many seconds the bus stands at least, and at the most for those who get on. */
const OPEN = 2.5
const LONGEST = 12
/** So near the first stop may be. */
const START = 60 * M
/** So far away from the school a trip begins at the most, and where it may lead. */
const SCHOOL = 1500 * M
const TRIP = [500 * M, 2500 * M]
const SCHOOLS = /schul/i
const GOALS: Record<string, string> = {
  See: 'zum See',
  Kurpark: 'in den Kurpark',
  'Markt / Ostring': 'zum Markt',
}
/** The front door of the bus, and how fast the children walk there. */
const DOOR = 38
const PACE = 46
/** One after the other gets in or out, in seconds. */
const NEXT = 0.7
/** So far from the bus the teddy is carried, and so near to a door. */
const CARRY = 50 * M
const AT_DOOR = 24
/** What is left in the bus belongs to somebody who lives not too far away. */
const HOME = 500 * M

export interface BusWork {
  buses: Pick<Buses, 'tours' | 'standsAt'>
  driven(): Vehicle | null
  /** Is it a time at which a class goes on a trip? */
  day(): boolean
}

/** How long the bus that the player drives has stood at a stop. */
function waiting({ buses, driven }: BusWork) {
  let time = 0
  return (seconds: number, stop: BusStop): number => {
    const car = driven(),
      here = car?.kind === 'bus' && buses.standsAt(car)?.stop === stop
    return (time = here ? time + seconds : 0)
  }
}

/** Some stops of a line, one after the other. */
export function lineDuty(
  village: Village,
  work: BusWork,
  from: Spot,
): Job | null {
  const starts = work.buses.tours().flatMap(({ line, calls }) =>
    calls.flatMap(({ front }, first) => {
      const far = distance(front, from)
      return calls.length >= STOPS && far > START && far < FAR
        ? [{ line, calls, first }]
        : []
    }),
  )
  if (!starts.length) return null
  const { line, calls, first } =
      starts[Math.floor(village.random() * starts.length)],
    list = Array.from(
      { length: STOPS },
      (_, i) => calls[(first + i) % calls.length],
    ),
    stood = waiting(work)
  let served = 0
  const next = () => list[Math.min(served, STOPS - 1)]
  return {
    id: newId('line'),
    title: `Linie ${line} fahren`,
    thanks: 'Alle sind gut angekommen, schönen Feierabend!',
    get text() {
      return `Haltestelle ${Math.min(served + 1, STOPS)} von ${STOPS}: ${next().stop.name}. Halt am Schild und warte, bis alle drin sind.`
    },
    get at() {
      return next().front
    },
    state: () => (served === STOPS ? 'done' : 'open'),
    update(seconds) {
      if (served === STOPS) return
      const time = stood(seconds, next().stop),
        car = work.driven()
      if (!car || time < OPEN) return
      // Nobody is left behind while they get on.
      if (work.buses.standsAt(car)?.busy && time < LONGEST) return
      served++
    },
  }
}

/** The direction of the street at a stop. */
function heading(way: readonly Spot[], { edge, front }: Call): Motion {
  const a = way[edge],
    b = way[(edge + 1) % way.length]
  return { ...front, angle: Math.atan2(b.y - a.y, b.x - a.x), speed: 0 }
}

/** Where a group stands beside a stop, on the pavement or the verge. */
function places({ map }: Village, call: Call, way: readonly Spot[], n: number) {
  const at = heading(way, call),
    list: Spot[] = []
  for (let along = 8; list.length < n && along > -160; along -= 11)
    for (const right of [30, 36, 24, 42, 48]) {
      const [x, y] = place(at, along, right)
      if (map.blocked(x, y) || map.edge(1, x, y) < 2) continue
      list.push({ x, y })
      break
    }
  while (list.length < n) list.push({ ...call.stop })
  return list
}

interface Kid extends Spot {
  look: Look
  /** Where it stands at the school and at the goal. */
  from: Spot
  to: Spot
  phase: 'waits' | 'walks' | 'in' | 'out'
  side: 0 | 1 | 2 | 3
  step: number
}

/** Goes towards a place; returns whether it is there. */
function walk(kid: Kid, to: Spot, seconds: number) {
  const dx = to.x - kid.x,
    dy = to.y - kid.y,
    far = Math.hypot(dx, dy),
    way = Math.min(far, PACE * seconds)
  if (far < 1) {
    kid.step = 0
    return true
  }
  kid.x += (dx / far) * way
  kid.y += (dy / far) * way
  kid.step += way / 6
  kid.side = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0
  return false
}

/** A class is fetched at its school and brought to somewhere nice. */
export function classTrip(
  village: Village,
  work: BusWork,
  from: Spot,
): Job | null {
  if (!work.day()) return null
  const tours = work.buses.tours(),
    all = tours.flatMap(({ calls, way }) =>
      calls.map((call) => ({ call, way })),
    ),
    nearest = (list: typeof all, to: Spot) =>
      list.sort(
        (a, b) => distance(a.call.front, to) - distance(b.call.front, to),
      )[0],
    school = nearest(
      all.filter(({ call: { stop, front } }) => {
        const far = distance(front, from)
        return SCHOOLS.test(stop.name) && far > START && far < SCHOOL
      }),
      from,
    )
  if (!school) return null
  const goal = nearest(
    all.filter(({ call: { stop, front } }) => {
      const far = distance(front, school.call.front)
      return stop.name in GOALS && far > TRIP[0] && far < TRIP[1]
    }),
    school.call.front,
  )
  if (!goal) return null
  const { random, map } = village,
    teacher = Math.floor(random() * PEOPLE.length),
    looks = [
      ...CHILDREN.map((_, who) => childDressed(who, map.season)),
      dressed(PEOPLE[teacher], teacher, map.season),
    ],
    spots = places(village, school.call, school.way, looks.length),
    targets = places(village, goal.call, goal.way, looks.length),
    kids = looks.map((look, i): Kid => ({
      look,
      ...spots[i],
      from: spots[i],
      to: targets[i],
      phase: 'waits',
      side: 0,
      step: 0,
    })),
    where = GOALS[goal.call.stop.name],
    pictures = new Pictures(),
    stood = waiting(work)
  let phase: 'waits' | 'rides' | 'there' | 'over' = 'waits',
    wait = 0
  /** In front of the door of the bus that stands at this stop. */
  const door = (stop: BusStop): Spot | null => {
    const car = work.driven()
    if (!car || work.buses.standsAt(car)?.stop !== stop) return null
    const [x, y] = place(car, DOOR, car.size.width / 2 + 7)
    return { x, y }
  }
  return {
    id: newId('trip'),
    title: 'Klassenausflug',
    thanks: 'Alle sind da, viel Spaß!',
    get text() {
      return phase === 'waits'
        ? `Eine Schulklasse wartet: ${school.call.stop.name}. Halt dort und lass alle einsteigen.`
        : `Alle sind drin. Fahr die Klasse ${where}.`
    },
    get at() {
      return phase === 'waits' ? school.call.front : goal.call.front
    },
    state: () => (phase === 'over' ? 'done' : 'open'),
    update(seconds) {
      wait -= seconds
      if (phase === 'waits') {
        const to = door(school.call.stop)
        if (to && wait <= 0) {
          const next = kids.find((kid) => kid.phase === 'waits')
          if (next) next.phase = 'walks'
          wait = NEXT
        }
        for (const kid of kids)
          // Without the bus they go back to where they stood.
          if (kid.phase === 'walks') {
            if (walk(kid, to ?? kid.from, seconds))
              kid.phase = to ? 'in' : 'waits'
          }
        if (kids.every((kid) => kid.phase === 'in')) {
          phase = 'rides'
          village.sound('bell')
        }
      } else if (phase === 'rides') {
        if (stood(seconds, goal.call.stop) > 0.8) phase = 'there'
      } else {
        const next = wait <= 0 && kids.find((kid) => kid.phase === 'in')
        if (next) {
          Object.assign(next, door(goal.call.stop) ?? goal.call.front)
          next.phase = 'out'
          wait = NEXT
        }
        let all = true
        for (const kid of kids) {
          const there = kid.phase === 'out' && walk(kid, kid.to, seconds)
          if (there) kid.side = 0
          all &&= there
        }
        if (all) phase = 'over'
      }
    },
    items(time) {
      const list: Item[] = []
      kids.forEach((kid, i) => {
        if (kid.phase === 'in') return
        list.push(
          pictures.at(
            `kid${i}`,
            pose(kid.look, kid.side, Math.floor(kid.step) % 4),
            kid.x,
            kid.y,
          ),
        )
      })
      const says = (i: number, words: string) => {
        const kid = kids[i]
        if (kid.phase !== 'in')
          list.push(
            pictures.at('words', bubble(words), kid.x, kid.y - 30, SAID),
          )
      }
      if (phase === 'waits') {
        if (time % 8 < 3) says(kids.length - 1, 'Alle einsteigen!')
        else if (time % 8 > 4 && time % 8 < 7)
          says(1, `${where[0].toUpperCase()}${where.slice(1)}!`)
      } else if (phase !== 'rides') says(0, 'Juhu!')
      return list
    },
  }
}

/** Somebody has left their teddy in the bus. */
export function leftBehind(village: Village, from: Spot): Job | null {
  const door: Door | null = someDoor(village, from, HOME)
  if (!door) return null
  const { man, map, random } = village,
    pictures = new Pictures(),
    look = childDressed(Math.floor(random() * CHILDREN.length), map.season),
    bear = () => teddy()
  let back = false
  return {
    id: newId('teddy'),
    title: 'Teddy im Bus vergessen',
    text: `Auf dem letzten Sitz liegt ein Teddy. Bring ihn zurück: ${door.street}. Steig dort aus.`,
    at: { x: door.x, y: door.y },
    thanks: 'Der Teddy ist wieder zu Hause!',
    state: () => (back ? 'done' : 'open'),
    deed: () =>
      !back && distance(man, door) < AT_DOOR
        ? {
            label: 'Teddy abgeben',
            run() {
              if (!close(village, BUS, man, CARRY))
                return village.say(
                  'Der Teddy ist noch im Bus. Fahr ihn näher heran.',
                )
              back = true
              village.sound('thanks')
            },
          }
        : undefined,
    items(time) {
      if (back) {
        const x = door.x + 14,
          y = door.y + 5
        return [
          pictures.at('kid', pose(look, 0, 0), x, y),
          pictures.at('teddy', bear(), x + 9, y - 3, y + 1),
          pictures.at(
            'words',
            bubble(time % 4 < 2 ? 'Mein Teddy!' : HEART),
            x,
            y - 28,
            SAID,
          ),
        ]
      }
      const list = village.unmarked?.()
        ? []
        : [pictures.at('sign', mark('goal'), door.x, door.y - 34, 1e6)]
      // Whoever is near the door and on foot has it in their arms.
      if (
        village.walking() &&
        distance(man, door) < CARRY &&
        close(village, BUS, man, CARRY)
      )
        list.push(pictures.at('teddy', bear(), man.x + 9, man.y - 6, man.y + 1))
      return list
    },
  }
}

/** The jobs of the bus, in turn. */
export function busDuty(village: Village, work: BusWork): Trade {
  const list = [
    (from: Spot) => lineDuty(village, work, from),
    (from: Spot) => classTrip(village, work, from),
    (from: Spot) => leftBehind(village, from),
  ]
  let turn = Math.floor(village.random() * list.length)
  return {
    name: 'bus',
    kinds: BUS,
    next(from) {
      for (let i = 0; i < list.length; i++) {
        const job = list[turn++ % list.length](from)
        if (job) return job
      }
      return null
    },
  }
}
