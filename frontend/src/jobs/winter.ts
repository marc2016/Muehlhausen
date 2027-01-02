import { bubble } from '../map/creatures'
import { SAID } from '../map/life'
import { type Item, M } from '../map/map'
import { PEOPLE } from '../map/passers'
import { pose } from '../map/poses'
import { dressed } from '../map/wardrobe'
import type { Spot } from '../play/spots'
import { hasRoom, type Motion, place } from '../vehicles/drive'
import type { Fleet } from '../vehicles/fleet'
import { type Kind, type KindName, KINDS } from '../vehicles/kinds'
import { AWAY, type Vehicle } from '../vehicles/parked'
import type { Roads } from '../vehicles/roads'
import { drift, glaze, lumps, Pictures } from './art'
import type { Job, Trade } from './jobs'
import { distance, newId, type Village } from './places'
import { lane, SEEN, stretches } from './streets'

const PLOUGHS: readonly KindName[] = ['gritter', 'smallGritter']
/** A street to clear is so long, with a heap of snow every few metres. */
const LONG = 160 * M
const EACH = 5 * M
/** The player is led to one part of it after the other. */
const PARTS = 4
/** So near to the blade the snow goes, and so much of it has to. */
const WIDE = 22
const ENOUGH = 0.9
/** Smooth places: how far along the lane they are, and how near the salt must fall. */
const ICE = [24 * M, 54 * M, 84 * M]
const SALTED = 24
/** Salt falls only from whoever drives no faster than this, in units per second. */
const SLOW = 48
const ROLLS = 4
/** A drift goes down with each push at this speed or more. */
const RUN = 42
const PUSHES = 3
const BOUNCE = -34
/** How near to the middle of the drift the blade hits it, after so many seconds again. */
const HIT = 20
const AGAIN = 0.8
/** The car behind the drift stands so far away from it. */
const BEHIND = 70
/** It drives out once the plough is so far away, or after so many seconds. */
const ROOM = 130
const PATIENCE = 7
/** The game repeats a hint after so many seconds. */
const HINT = 6

export interface WinterWork {
  fleet: Fleet
  roads: Roads
  /** Does snow lie in the village, and are the streets white at the moment? */
  lies(): boolean
  white(): boolean
  /** Somebody gets in and drives away, if there is a street. */
  driveOff(car: Vehicle): boolean
}

/** The plough that the player drives. */
const plough = ({ fleet }: WinterWork) => {
  const v = fleet.driven
  return v && PLOUGHS.includes(v.kind) ? v : null
}
const blade = (v: Vehicle): Spot => {
  const [x, y] = place(v, (KINDS[v.kind] as Kind).snow!.blade, 0)
  return { x, y }
}

/** A street full of snow, to be cleared with the blade. */
export function clearStreet(
  village: Village,
  work: WinterWork,
  from: Spot,
): Job | null {
  if (!work.white()) return null
  const { random } = village
  let heaps: Motion[] = []
  for (const street of stretches(work.roads, from, random, 10 * M)) {
    heaps = lane(work.roads, street, random, EACH, LONG)
    if (heaps.length === LONG / EACH) break
  }
  if (heaps.length < LONG / EACH) return null
  const total = heaps.length,
    cleared = new Set<number>(),
    pictures = new Pictures(),
    /** The end of the part in which snow still lies. */
    next = () => {
      const i = heaps.findIndex((_, k) => !cleared.has(k))
      if (i < 0) return total - 1
      // First of all to the beginning.
      if (!cleared.size) return 0
      const part = total / PARTS
      return Math.ceil((Math.floor(i / part) + 1) * part) - 1
    },
    over = () => cleared.size >= total * ENOUGH
  return {
    id: newId('street'),
    title: 'Straße räumen',
    thanks: 'Die Straße ist wieder frei!',
    get text() {
      return cleared.size
        ? `Straße räumen: ${Math.round((cleared.size / total) * 100)} % geschafft.`
        : 'Hier liegt viel Schnee auf der Straße. Schieb ihn mit dem Räumschild weg.'
    },
    get at() {
      return heaps[next()]
    },
    state: () => (over() ? 'done' : 'open'),
    update() {
      const v = plough(work)
      if (!v || v.speed < 4) return
      const at = blade(v)
      heaps.forEach((heap, i) => {
        if (cleared.has(i) || distance(heap, at) > WIDE) return
        cleared.add(i)
        village.sound('scrape', 0.5)
      })
    },
    items: () =>
      heaps.flatMap((heap, i) => {
        if (cleared.has(i)) return []
        return [
          pictures.at(`heap${i}`, lumps(i % 4), heap.x, heap.y + 9, heap.y),
        ]
      }),
  }
}

/** Smooth places on a street, which need salt from a slow vehicle. */
export function grit(
  village: Village,
  work: WinterWork,
  from: Spot,
): Job | null {
  if (!work.lies()) return null
  const { random, map, say } = village
  let spots: Motion[] = []
  for (const street of stretches(work.roads, from, random, 10 * M)) {
    const way = lane(work.roads, street, random, 6 * M, ICE[2])
    spots = ICE.flatMap((far) => way[far / (6 * M) - 1] ?? [])
    if (spots.length === ICE.length) break
  }
  if (spots.length < ICE.length) return null
  const pictures = new Pictures(),
    who = Math.floor(random() * PEOPLE.length),
    look = dressed(PEOPLE[who], who, map.season),
    /** Somebody at the roadside beside the first one. */
    walker = [34, 40, 46, 28]
      .map((right) => place(spots[0], 0, right))
      .find(([x, y]) => !map.blocked(x, y) && map.edge(1, x, y) > 2)
  let done = 0,
    hint = 0
  return {
    id: newId('ice'),
    title: 'Glatteis streuen',
    thanks: 'Hier rutscht niemand mehr aus!',
    get text() {
      return `Glatte Stelle ${Math.min(done + 1, spots.length)} von ${spots.length}: Fahr langsam darüber und streu Salz.`
    },
    get at() {
      return spots[Math.min(done, spots.length - 1)]
    },
    state: () => (done === spots.length ? 'done' : 'open'),
    update(seconds) {
      hint -= seconds
      const v = plough(work)
      if (!v || done === spots.length || v.speed < ROLLS) return
      const [x, y] = place(v, (KINDS[v.kind] as Kind).snow!.disc, 0)
      if (distance(spots[done], { x, y }) > SALTED) return
      if (v.speed > SLOW) {
        if (hint <= 0) say('Zu schnell! Fahr langsamer über das Eis.')
        hint = HINT
        return
      }
      done++
      village.sound('strew')
    },
    items(time) {
      const list: Item[] = spots.map(({ x, y }, i) =>
        pictures.at(`ice${i}`, glaze(i < done), x, y + 13, 2),
      )
      if (walker && !done) {
        const [x, y] = walker
        list.push(pictures.at('who', pose(look, 0, 0), x, y))
        if (time % 6 < 3)
          list.push(
            pictures.at('words', bubble('Vorsicht, glatt!'), x, y - 32, SAID),
          )
      }
      return list
    },
  }
}

/** A drift blocks a small street, and a car behind it cannot get out. */
export function snowDrift(
  village: Village,
  work: WinterWork,
  from: Spot,
): Job | null {
  if (!work.lies()) return null
  const { fleet, roads } = work,
    { random, map, say, man } = village,
    idle = fleet.idle(['car', 'tiny', 'classic', 'estate']),
    away = idle.filter((v) => v.x <= AWAY),
    car = away[Math.floor(random() * away.length)]
  if (!car) return null
  let at: Motion | undefined, stands: Motion | undefined
  // No traffic drives there, so nobody else has to wait.
  for (const street of stretches(roads, from, random, BEHIND + 90, true)) {
    const along = street.long - BEHIND - 30,
      heap = street.at(along, 0),
      behind = street.at(along + BEHIND, 0)
    behind.angle += Math.PI
    if (
      [heap, street.at(along - 60, 0)].every((one) =>
        hasRoom(fleet, one, KINDS.gritter.size),
      ) &&
      hasRoom(fleet, behind, car.size)
    ) {
      at = heap
      stands = behind
      break
    }
  }
  if (!at || !stands) return null
  const middle = at,
    waits = stands,
    who = Math.floor(random() * PEOPLE.length),
    look = dressed(PEOPLE[who], who, map.season),
    pictures = new Pictures()
  let left = PUSHES,
    pause = 0,
    hint = 0,
    put = false,
    lost = false,
    /** Seconds that the driver waits for the plough to make room, once it is free. */
    waited = 0,
    off = false
  return {
    id: newId('drift'),
    title: 'Schneewehe',
    text: 'Eine Schneewehe versperrt die Straße. Nimm Anlauf und schieb sie weg, bis das Auto durchkommt.',
    at: { x: middle.x, y: middle.y },
    thanks: 'Der Weg ist frei!',
    state: () => (lost ? 'gone' : left ? 'open' : 'done'),
    update(seconds) {
      pause -= seconds
      hint -= seconds
      if (!put) {
        put = true
        if (
          !fleet.idle([car.kind]).includes(car) ||
          !hasRoom(fleet, waits, car.size)
        )
          return void (lost = true)
        Object.assign(car, waits)
        fleet.kept.add(car)
      }
      const v = plough(work)
      if (!left && !off) {
        waited += seconds
        if (!v || distance(v, car) > ROOM || waited > PATIENCE)
          off = work.driveOff(car) || waited > PATIENCE
      }
      if (!v || !left || v.speed <= 0 || distance(blade(v), middle) > HIT)
        return
      if (pause > 0 || v.speed < RUN) {
        v.speed = 0
        if (pause <= 0 && hint <= 0) {
          say('Mit mehr Anlauf! Fahr ein Stück zurück und gib Gas.')
          hint = HINT
        }
        return
      }
      left--
      pause = AGAIN
      village.sound('poof')
      if (left) v.speed = BOUNCE
    },
    end() {
      fleet.kept.delete(car)
      // Once the drift is gone, `update` lets it go as soon as there is room.
      if (!put || lost || !left) return
      if (distance(man, car) > SEEN) fleet.dismiss(car)
      else work.driveOff(car)
    },
    items(time) {
      const list: Item[] = []
      // Across the whole street; what is pushed away lies beside it.
      for (const side of [-1, 0, 1]) {
        if (!left && !side) continue
        const [x, y] = place(middle, 0, side * (left ? 20 : 34))
        list.push(pictures.at(`drift${side}`, drift(left || 1), x, y + 7, y))
      }
      if (!left) return list
      const [x, y] = place(waits, 0, -18)
      list.push(pictures.at('who', pose(look, 0, 0), x, y + 4))
      if (time % 6 < 3.2)
        list.push(
          pictures.at(
            'words',
            bubble('Ich komme nicht durch!'),
            x,
            y - 28,
            SAID,
          ),
        )
      return list
    },
  }
}

/** The jobs of the winter service, in turn; only while snow lies. */
export function winterService(village: Village, work: WinterWork): Trade {
  const list = [clearStreet, grit, snowDrift]
  let turn = Math.floor(village.random() * list.length)
  return {
    name: 'winter',
    kinds: PLOUGHS,
    next(from) {
      for (let i = 0; i < list.length; i++) {
        const job = list[turn++ % list.length](village, work, from)
        if (job) return job
      }
      return null
    },
  }
}
