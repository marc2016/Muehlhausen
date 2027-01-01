import {
  barrier,
  box,
  burst,
  cone,
  ladder,
  openRoof,
  puddle,
  sparks,
  SPRAYS,
  tiles,
} from '../crafts/art'
import type { Site } from '../crafts/sites'
import { toolbox } from '../crafts/trades'
import { type Canvas, line, mk, outline, R } from '../map/art'
import { type Item, M } from '../map/map'
import type { Side } from '../map/player'
import type { Spot } from '../play/spots'
import { mark } from '../play/things'
import type { Effect } from '../sound/effects'
import type { KindName } from '../vehicles/kinds'
import { Pictures } from './art'
import type { Job, Trade } from './jobs'
import {
  beside,
  byRoad,
  close,
  distance,
  FAR,
  NEAR,
  newId,
  type Village,
} from './places'

const VAN: readonly KindName[] = ['van']
/** So far from the van the tools are carried. */
const CARRY = 40 * M
/** From so far away the player reaches the work, in units. */
const REACH = 24
/** Seconds for one stroke of the work. */
const STROKE = 0.9

/** What the craftspeople know of the village. */
export interface Works {
  /** Places with such work where none of them is soon. */
  places(kind: Site['kind']): Site[]
  /** Where something is broken until the player or somebody who was called mends it. */
  own: Set<Site>
}

interface Step {
  label: string
  /** How often it has to be done. */
  times: number
  sound: Effect
}

interface Repair {
  kind: string
  title: string
  text: string
  thanks: string
  steps: Step[]
  /** Where the player stands. */
  at: Spot
  /** Looks there, from the first stroke on. */
  side: Side
  /** Where the ladder leads, from where it stands, once the first step is done. */
  top?: Spot
  site?: Site
  /** `done`: how much of each step, from 0 to 1. `busy`: is there a stroke just now? */
  draw(pictures: Pictures, done: number[], time: number, busy: boolean): Item[]
}

/** Something broken that is mended stroke by stroke. */
function mend(village: Village, works: () => Works, what: Repair): Job {
  const { man } = village,
    { at, steps, site, top, side } = what,
    pictures = new Pictures(),
    total = steps.reduce((sum, { times }) => sum + times, 0)
  let strokes = 0,
    left = 0,
    /** Where the player climbed up. */
    foot: Spot | null = null
  const over = () => strokes === total && left <= 0,
    down = () => {
      if (foot) man.lift = undefined
      foot = null
    },
    /** The step that comes next, and how much of each is done. */
    look = () => {
      let rest = strokes
      const done = steps.map(({ times }) => {
        const part = Math.min(times, rest)
        rest -= part
        return part / times
      })
      return { done, step: steps[done.findIndex((part) => part < 1)] }
    }
  return {
    id: newId(what.kind),
    title: what.title,
    text: what.text,
    at: { ...at },
    thanks: what.thanks,
    state: () => (over() ? 'done' : 'open'),
    update(seconds) {
      left = Math.max(0, left - seconds)
      if (site && !over()) works().own.add(site)
      if (!foot) return
      // Whoever walks away comes down first.
      if (!village.walking() || distance(man, foot) > 1) down()
      else if (left > 0) man.side = side
    },
    deed() {
      const { step } = look()
      if (!step || distance(man, at) > REACH) return undefined
      return {
        label: step.label,
        run() {
          if (left > 0) return
          if (!village.helped?.() && !close(village, VAN, man, CARRY))
            return village.say(
              'Das Werkzeug ist im Handwerkerwagen. Fahr ihn näher heran.',
            )
          strokes++
          left = STROKE
          man.side = side
          if (top && strokes > steps[0].times) {
            Object.assign(man, at)
            foot = { ...at }
            man.lift = top
          }
          village.sound(step.sound)
        },
      }
    },
    items(time) {
      const { done } = look(),
        list = what.draw(pictures, done, time, left > 0)
      if (!strokes) {
        if (!village.unmarked?.())
          list.push(pictures.at('sign', mark('goal'), at.x, at.y - 34, 1e6))
      } else if (!over())
        list.push(
          pictures.at(
            'box',
            box('#3f82d0', (g) => toolbox(g, 7, 10, '#3f82d0')),
            at.x + (side === 1 ? 15 : -15),
            at.y + 3,
          ),
        )
      return list
    },
    end() {
      down()
      if (site) works().own.delete(site)
    },
  }
}

/** So many boards has the piece of fence, and so many of them lie on the ground. */
const BOARDS = 9
const LOOSE = [2, 3, 4, 6]
const fences = new Map<number, Canvas>()

/** A white fence, with some of its boards not yet nailed on again. */
export function fence(nailed: number): Canvas {
  let c = fences.get(nailed)
  if (c) return c
  const [drawing, g] = mk(56, 26),
    missing = LOOSE.slice(nailed)
  for (const y of [7, 13]) R(g, 2, y, 51, 2, '#cfc6b4')
  for (let i = 0; i < BOARDS; i++) {
    if (missing.includes(i)) continue
    const x = 3 + i * 5.7
    R(g, x + 1, 1, 2, 1, '#fffaf0')
    R(g, x, 2, 4, 16, '#fffaf0')
    R(g, x + 3, 2, 1, 16, '#d9cfbe')
    for (const y of [7.5, 13.5]) R(g, x + 1, y, 1, 1, '#8a8378')
  }
  missing.forEach((_, i) => {
    const x = 6 + i * 11
    line(g, x, 20.5 + (i % 2) * 2, x + 12, 22 - (i % 2) * 2, 3, '#efe7d8')
  })
  fences.set(nailed, (c = outline(drawing)))
  return c
}

export function brokenFence(
  village: Village,
  from: Spot,
  works: () => Works,
): Job | null {
  const at = beside(village, from, [5, 9], (spot) =>
    // Nor is there a tree in front that hides it.
    [-52, -40, -28, -14, 0, 12].every((x) =>
      [-14, -6, 2, 14, 26, 38].every((y) =>
        village.free(spot.x + x, spot.y + y),
      ),
    ),
  )
  if (!at) return null
  return mend(village, works, {
    kind: 'fence',
    title: 'Zaun kaputt',
    text: 'An einem Zaun sind Latten ab. Fahr hin, steig aus und nagel sie wieder an.',
    thanks: 'Der Zaun ist wieder ganz!',
    steps: [{ label: 'Latte annageln', times: LOOSE.length, sound: 'wood' }],
    at,
    side: 3,
    draw: (pictures, [done]) => [
      pictures.at(
        'fence',
        fence(Math.round(done * LOOSE.length)),
        // The player stands at its end and does not hide the gaps.
        at.x - 20,
        // What lies in front of it is below the feet of the player.
        at.y + 2,
        at.y - 7,
      ),
    ],
  })
}

/** One of the places that is neither too close nor too far away. */
function some(
  { map, random }: Village,
  works: () => Works,
  kind: Site['kind'],
  from: Spot,
): Site | undefined {
  const list = works()
    .places(kind)
    .filter(({ stop: { to } }) => {
      const far = distance(to, from)
      return far > NEAR && far < FAR && byRoad(map, to)
    })
  return list[Math.floor(random() * list.length)]
}

export function darkLamp(
  village: Village,
  from: Spot,
  works: () => Works,
): Job | null {
  const site = some(village, works, 'lamp', from)
  if (!site) return null
  const foot = site.ladder!,
    at = { x: foot.x, y: foot.y },
    lamp = site.at
  return mend(village, works, {
    kind: 'lamp',
    title: 'Laterne flackert',
    text: 'Eine Laterne flackert. Fahr hin, steig aus, stell die Leiter an und reparier sie.',
    thanks: 'Die Laterne leuchtet wieder!',
    steps: [
      { label: 'Leiter anstellen', times: 1, sound: 'wood' },
      { label: 'Lampe reparieren', times: 3, sound: 'clink' },
    ],
    at,
    side: 1,
    top: { x: 0, y: 12 },
    site,
    draw: (pictures, [stands, done], time, busy) => [
      ...[-1, 1].map((way) =>
        pictures.at(`cone${way}`, cone(), at.x - 4 + way * 21, at.y + 4),
      ),
      ...(stands
        ? [pictures.at('ladder', ladder(foot.high), at.x, at.y, at.y - 0.5)]
        : []),
      ...((busy && done) || (!stands && time % 3 < 0.4)
        ? [
            pictures.at(
              'sparks',
              sparks(Math.floor(time * 12) % 5),
              lamp.x,
              lamp.y - 20,
              lamp.y + 30,
            ),
          ]
        : []),
    ],
  })
}

export function looseTiles(
  village: Village,
  from: Spot,
  works: () => Works,
): Job | null {
  const site = some(village, works, 'roof', from)
  if (!site) return null
  const { map } = village,
    foot = site.ladder!,
    at = { x: foot.x, y: foot.y },
    { x, y, w, h } = site.patch!,
    roof =
      map.season === 'winter'
        ? 'snow'
        : (map.world.buildings[site.stop.house!].roof ?? 'anthrazit'),
    stands = site.at.y + 0.2
  return mend(village, works, {
    kind: 'tiles',
    title: 'Dachziegel fehlen',
    text: 'Auf einem Dach fehlen Ziegel. Fahr hin, steig aus, stell die Leiter an und deck das Dach.',
    thanks: 'Das Dach ist wieder dicht!',
    steps: [
      { label: 'Leiter anstellen', times: 1, sound: 'wood' },
      { label: 'Ziegel legen', times: 4, sound: 'wood' },
    ],
    at,
    side: 1,
    top: { x: x + w + 10 - at.x, y: at.y - y - h - 1 },
    site,
    draw: (pictures, [stood, done]) => [
      ...(stood
        ? [pictures.at('ladder', ladder(foot.high), at.x, at.y, at.y - 0.5)]
        : []),
      ...(done < 1
        ? [
            pictures.at(
              'open',
              openRoof(w, h, roof, done),
              x + w / 2,
              y + h,
              stands,
            ),
          ]
        : []),
      ...(stood && done < 0.9
        ? [pictures.at('tiles', tiles(roof), x + 18, y + h + 13, stands)]
        : []),
    ],
  })
}

export function burstPipe(
  village: Village,
  from: Spot,
  works: () => Works,
): Job | null {
  const site = some(village, works, 'pipe', from)
  if (!site) return null
  const hole = site.at,
    at = { ...site.stop.to }
  return mend(village, works, {
    kind: 'pipe',
    title: 'Wasserrohrbruch',
    text: 'Auf der Straße sprudelt Wasser. Fahr hin, steig aus, dreh es ab und dichte das Rohr ab.',
    thanks: 'Das Rohr ist dicht!',
    steps: [
      { label: 'Wasser abdrehen', times: 1, sound: 'squeak' },
      { label: 'Rohr abdichten', times: 3, sound: 'clink' },
    ],
    at,
    side: site.work(0).side ?? 3,
    site,
    draw(pictures, [off, done], time, busy) {
      const high = off ? (busy && !done ? 0.4 : 0) : 1,
        list = [
          pictures.at(
            'puddle',
            puddle(1 - done * 0.7, high ? Math.floor(time * 3) % 3 : 0),
            hole.x,
            hole.y + 16,
            hole.y - 30,
          ),
        ]
      if (done >= 1) return list
      list.push(
        pictures.at(
          'burst',
          burst(Math.floor(time * 9) % SPRAYS, high),
          hole.x,
          hole.y + 5,
          hole.y - 1,
        ),
      )
      if (off) list.push(pictures.at('barrier', barrier(), hole.x, hole.y + 15))
      return list
    },
  })
}

/** The jobs of the craftspeople, in turn. */
export function repairs(village: Village, works: () => Works): Trade {
  const list = [brokenFence, darkLamp, looseTiles, burstPipe]
  let turn = Math.floor(village.random() * list.length)
  return {
    name: 'craft',
    kinds: VAN,
    next(from) {
      for (let i = 0; i < list.length; i++) {
        const job = list[turn++ % list.length](village, from, works)
        if (job) return job
      }
      return null
    },
  }
}
