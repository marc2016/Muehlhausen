import { bubble } from '../map/creatures'
import { SAID } from '../map/life'
import { type GameMap, M } from '../map/map'
import { PEOPLE } from '../map/passers'
import { pose } from '../map/poses'
import { dressed } from '../map/wardrobe'
import type { Spot } from '../play/spots'
import { mark } from '../play/things'
import type { Fleet } from '../vehicles/fleet'
import { hasRoom, type Motion } from '../vehicles/drive'
import type { KindName } from '../vehicles/kinds'
import { AWAY, type Vehicle } from '../vehicles/parked'
import type { Roads } from '../vehicles/roads'
import { mud, Pictures, smoke, triangle, workshopSign } from './art'
import type { Job, Trade } from './jobs'
import { distance, FAR, NEAR, newId, type Village } from './places'
import { SEEN, stretches } from './streets'

/** What a broken or badly parked car can be; all of them fit on the truck. */
const CARS: readonly KindName[] = [
  'car',
  'tiny',
  'estate',
  'saloon',
  'offroader',
  'pickup',
  'cabrio',
  'sport',
  'classic',
]
/** The truck stands so far in front of the car, from middle to middle. */
const AHEAD = 102
/** So much straight street is needed for both. */
const STRAIGHT = 250
/** So near to its goal a car may be put down, in units. */
const THERE = 14 * M
/** How far a car is brought at the most. */
const TOUR = 2000 * M
/** Once the car has been moved so far, the way leads to its new place. */
const MOVED = 48
/** How long somebody says something, and how often. */
const SPEAKS = 3.2
const AGAIN = 6

/** Where nobody may park, in metres and as a part of a whole turn. */
const FORBIDDEN: [x: number, y: number, turn: number, words: string][] = [
  // The fire station of Mühlhausen; the police and the ambulance station of Unna
  [141, 661, 0, 'Feuerwehrhaus'],
  [148, 660, 0.25, 'Feuerwehrhaus'],
  [-2834, 1222, 0.25, 'Polizeiwache'],
  [-2834, 1226, 0, 'Polizeiwache'],
  [-1310, 1821, 0, 'Rettungswache'],
  [-1304, 1824, 0.25, 'Rettungswache'],
]

/** What the jobs of the tow truck need besides the village. */
export interface Towing {
  fleet: Fleet
  roads: Roads
  /** Somebody gets in and drives away, if there is a street. */
  driveOff(car: Vehicle): boolean
}

interface Tow {
  kind: string
  title: string
  /** What to do until the car is on the truck, and then. */
  text: string
  bring: string
  thanks: string
  /** What the one beside the car says. */
  says: string
  car: Vehicle
  from: Motion
  /** Where it is brought, or just back to the street. */
  goal?: Spot
  sign?: 'workshop'
  /** What is to be seen around it. */
  scene: 'broken' | 'mud' | 'parked'
  /** Whoever waits beside it. */
  who: Spot
}

/** Every car that is not needed elsewhere, those that are not on the map first. */
function spareCar({ fleet }: Towing, { man, random }: Village) {
  const idle = fleet.idle(CARS),
    away = idle.filter((v) => v.x <= AWAY),
    list = away.length ? away : idle.filter((v) => distance(v, man) > FAR)
  return list[Math.floor(random() * list.length)]
}

/** A free place on a car park, not too close and not too far away. */
function bay(map: GameMap, fleet: Fleet, from: Spot, car: Vehicle) {
  const { bays = [] } = map.world
  const list: { at: Spot; far: number }[] = []
  for (let i = 1; i < bays.length; i++) {
    const [x, y, , end] = bays[i - 1],
      [next, same] = bays[i]
    if (y !== same || next - x < 2 || next - x > 4.5) continue
    const at = { x: ((x + next) / 2) * M, y: ((y + end) / 2) * M },
      far = distance(at, from)
    if (far > NEAR / 2 && far < TOUR) list.push({ at, far })
  }
  return list
    .sort((a, b) => a.far - b.far)
    .find(({ at }) =>
      hasRoom(fleet, { ...at, angle: Math.PI / 2, speed: 0 }, car.size),
    )?.at
}

const yards = new WeakMap<GameMap, Spot[]>()
/** The yards in front of halls with a gate, where cars are mended. */
function workshops(map: GameMap): Spot[] {
  let known = yards.get(map)
  if (known) return known
  yards.set(map, (known = []))
  for (const { x, y, w, h, hall } of map.world.buildings) {
    const gate = hall?.front.indexOf('gg') ?? -1
    if (gate < 0) continue
    const at = {
      x: (x + ((gate + 1) / hall!.front.length) * w) * M,
      y: (y + h + 9) * M,
    }
    if ([-5, 0, 5].every((side) => !map.blocked(at.x + side * M, at.y)))
      known.push(at)
  }
  return known
}

function tow(village: Village, { fleet, driveOff }: Towing, what: Tow): Job {
  const { man, map, random } = village,
    { car, from, goal, scene } = what,
    who = Math.floor(random() * PEOPLE.length),
    look = dressed(PEOPLE[who], who, map.season),
    pictures = new Pictures()
  let put = false,
    lost = false,
    over = false,
    at: Spot = { x: from.x, y: from.y }
  const on = () => fleet.carried(car),
    /** Out of the mud, or where it belongs? */
    there = () =>
      goal
        ? distance(car, goal) < THERE
        : distance(car, from) > MOVED && map.edge(1, car.x, car.y) < 4
  return {
    id: newId(what.kind),
    title: what.title,
    thanks: what.thanks,
    get text() {
      return on() ? what.bring : what.text
    },
    get at() {
      return on() && goal ? goal : at
    },
    state: () => (over ? 'done' : lost ? 'gone' : 'open'),
    update() {
      if (over) return
      if (!put) {
        put = true
        // Since it was offered something else may have come there.
        if (
          !fleet.idle([car.kind]).includes(car) ||
          !hasRoom(fleet, from, car.size)
        )
          return void (lost = true)
        Object.assign(car, from)
        fleet.kept.add(car)
        return
      }
      if (on()) return
      if (distance(car, at) > MOVED) at = { x: car.x, y: car.y }
      over = there() && distance(car, from) > 1
    },
    end() {
      fleet.kept.delete(car)
      if (!put || lost || on()) return
      // The owner drives on; what is mended or well parked stays.
      if (over ? !goal : scene !== 'broken') driveOff(car)
      else if (!over && distance(man, car) > SEEN) fleet.dismiss(car)
    },
    items(time) {
      const list = []
      if (goal && on() && !village.unmarked?.()) {
        if (what.sign)
          list.push(
            pictures.at('workshop', workshopSign(), goal.x, goal.y - 20, 1e6),
          )
        list.push(pictures.at('sign', mark('goal'), goal.x, goal.y - 34, 1e6))
      }
      if (scene === 'mud')
        list.push(pictures.at('mud', mud(), from.x, from.y + 14, 2))
      if (over || on()) return list
      const { x, y } = what.who
      list.push(pictures.at('who', pose(look, x > car.x ? 1 : 2, 0), x, y))
      if (time % AGAIN < SPEAKS)
        list.push(pictures.at('words', bubble(what.says), x, y - 32, SAID))
      if (scene === 'broken') {
        const c = Math.cos(car.angle),
          s = Math.sin(car.angle)
        list.push(
          pictures.at(
            'triangle',
            triangle(),
            from.x - c * 50,
            from.y - s * 50 + 4,
          ),
        )
        for (let n = 0; n < 4; n++) {
          const part = (time * 0.4 + n / 4) % 1
          list.push(
            pictures.at(
              `smoke${n}`,
              smoke(2 + Math.round(part * 5)),
              car.x + c * 14 + Math.sin(part * 5 + n) * 3,
              car.y + s * 14 - 6 - part * 26,
              SAID - 1,
            ),
          )
        }
      }
      return list
    },
  }
}

/** Somebody beside the car, on the side away from the street. */
const beside = ({ x, y, angle }: Motion): Spot => ({
  x: x - Math.sin(angle) * 20 - Math.cos(angle) * 4,
  y: y + Math.cos(angle) * 20 + 4,
})

/** A car at the side of a street that a tow truck on the lane can pull up. */
function atTheSide(
  village: Village,
  { fleet, roads }: Towing,
  from: Spot,
  car: Vehicle,
  /** Is it far enough from the street here, and the right ground? */
  suits: (at: Motion) => boolean,
): Motion | null {
  for (const street of stretches(roads, from, village.random, STRAIGHT)) {
    const along = street.long / 2 - AHEAD / 2,
      truck = street.at(along + AHEAD, street.lane)
    for (let right = street.lane + 32; right > street.lane + 8; right -= 4) {
      const at = street.at(along, right)
      if (suits(at) && fleet.pullable(truck, car, at)) return at
    }
  }
  return null
}

/** A car has broken down and has to go to the workshop. */
export function breakdown(
  village: Village,
  around: Towing,
  from: Spot,
): Job | null {
  const car = spareCar(around, village)
  if (!car) return null
  const { map } = village,
    // The others still get past it.
    at = atTheSide(village, around, from, car, (spot) => {
      const edge = map.edge(1, spot.x, spot.y)
      return edge > 2 && edge < 20
    }),
    goal =
      at &&
      workshops(map)
        .filter((yard) => distance(yard, at) < TOUR)
        .sort((a, b) => distance(a, at) - distance(b, at))[0]
  if (!at || !goal) return null
  return tow(village, around, {
    kind: 'breakdown',
    title: 'Panne am Straßenrand',
    text: 'Ein Auto springt nicht mehr an. Halt davor und lade es auf.',
    bring: 'Bring das Auto zur Werkstatt und lade es dort ab.',
    thanks: 'In der Werkstatt läuft es bald wieder!',
    says: 'Er springt nicht an!',
    car,
    from: at,
    goal,
    sign: 'workshop',
    scene: 'broken',
    who: beside(at),
  })
}

/** A car stands where the fire brigade or others have to get out. */
export function badlyParked(
  village: Village,
  around: Towing,
  from: Spot,
): Job | null {
  const { fleet } = around,
    car = spareCar(around, village)
  if (!car) return null
  const places = FORBIDDEN.map(([x, y, turn, words]) => ({
    at: { x: x * M, y: y * M, angle: turn * 2 * Math.PI, speed: 0 },
    words,
  })).filter(({ at }) => {
    const far = distance(at, from)
    return far > NEAR / 2 && far < TOUR && hasRoom(fleet, at, car.size)
  })
  if (!places.length) return null
  const { at, words } = places[Math.floor(village.random() * places.length)],
    goal = bay(village.map, fleet, at, car)
  if (!goal) return null
  return tow(village, around, {
    kind: 'parked',
    title: 'Falschparker',
    text: `Ein Auto versperrt die Ausfahrt: ${words}. Lade es auf.`,
    bring: 'Stell das Auto auf den Parkplatz und lade es dort ab.',
    thanks: 'Die Ausfahrt ist wieder frei!',
    says: 'Wir müssen hier raus!',
    car,
    from: at,
    goal,
    scene: 'parked',
    who: { x: at.x - 6, y: at.y - 30 },
  })
}

/** A car is stuck in the mud beside a street. */
export function stuck(
  village: Village,
  around: Towing,
  from: Spot,
): Job | null {
  const car = spareCar(around, village)
  if (!car) return null
  const at = atTheSide(
    village,
    around,
    from,
    car,
    ({ x, y }) =>
      village.map.edge(1, x, y) > 8 &&
      [-20, 0, 20].every((by) => village.free(x + by, y)),
  )
  if (!at) return null
  return tow(village, around, {
    kind: 'mud',
    title: 'Im Matsch festgefahren',
    text: 'Ein Auto steckt im Matsch. Halt auf der Straße davor und zieh es mit der Seilwinde heraus.',
    bring: 'Geschafft! Fahr ein Stück und lade das Auto auf der Straße ab.',
    thanks: 'Das Auto fährt wieder!',
    says: 'Ich stecke fest!',
    car,
    from: at,
    scene: 'mud',
    who: beside(at),
  })
}

/** The jobs of the tow truck, in turn. */
export function towing(village: Village, around: Towing): Trade {
  const list = [breakdown, badlyParked, stuck]
  let turn = Math.floor(village.random() * list.length)
  return {
    name: 'tow',
    kinds: ['tow'],
    next(from) {
      for (let i = 0; i < list.length; i++) {
        const job = list[turn++ % list.length](village, around, from)
        if (job) return job
      }
      return null
    },
  }
}
