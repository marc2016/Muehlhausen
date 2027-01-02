import { bubble, HEART } from '../map/creatures'
import { SAID } from '../map/life'
import { M } from '../map/map'
import { PEOPLE } from '../map/passers'
import { pose } from '../map/poses'
import { dressed } from '../map/wardrobe'
import type { Spot } from '../play/spots'
import { mark } from '../play/things'
import type { Effect } from '../sound/effects'
import type { KindName } from '../vehicles/kinds'
import { type Care, cared, medicineBag, Pictures } from './art'
import type { Job, Trade } from './jobs'
import {
  behindTree,
  beside,
  close,
  distance,
  newId,
  type Village,
} from './places'

const AMBULANCE: readonly KindName[] = ['ambulance']
const CARS: readonly KindName[] = ['ambulance', 'doctor']
/** So far from the vehicle the bag is carried. */
const CARRY = 40 * M
/** From so far away the player reaches the patient, in units. */
const REACH = 26
/** Seconds for one step of the treatment. */
const STEP = 1.1
/** The hospital, by its name on the map, and from how far somebody is taken there. */
const HOSPITAL = 'Krankenhaus Unna'
const RIDE = 2500 * M
/** So near to its door the ambulance has to stop; a lawn lies in between. */
const ARRIVED = 42 * M
/** Units per second of somebody who walks in. */
const PACE = 40

interface Step {
  label: string
  /** What the patient says afterwards. */
  says: string
  sound: Effect
  /** What is to be seen on the patient from then on. */
  care?: Care
}

interface Trouble {
  kind: string
  title: string
  text: string
  /** What the patient says until somebody comes. */
  calls: string
  steps: readonly Step[]
}

const LOOK: Step = { label: 'Untersuchen', says: 'Genau da!', sound: 'tick' }

/** What can be treated on the spot. */
const TROUBLES: readonly Trouble[] = [
  {
    kind: 'ankle',
    title: 'Fuß verstaucht',
    text: 'Jemand hat sich den Fuß verstaucht. Fahr hin, steig aus und verbinde ihn.',
    calls: 'Aua!',
    steps: [
      LOOK,
      { label: 'Kühlen', says: 'Das tut gut.', sound: 'snow', care: 'ice' },
      {
        label: 'Verbinden',
        says: 'Viel besser!',
        sound: 'swish',
        care: 'bandage',
      },
    ],
  },
  {
    kind: 'dizzy',
    title: 'Jemandem ist schwindelig',
    text: 'Jemandem ist schwindelig. Fahr hin, steig aus und kümmere dich darum.',
    calls: 'Puh ...',
    steps: [
      { ...LOOK, says: 'Alles dreht sich.' },
      { label: 'Puls messen', says: 'Und?', sound: 'tick' },
      {
        label: 'Wasser geben',
        says: 'Das tut gut.',
        sound: 'pour',
        care: 'water',
      },
    ],
  },
  {
    kind: 'sting',
    title: 'Wespenstich',
    text: 'Eine Wespe hat jemanden gestochen. Fahr hin, steig aus und hilf.',
    calls: 'Autsch!',
    steps: [
      LOOK,
      { label: 'Stachel ziehen', says: 'Uff!', sound: 'pop' },
      { label: 'Kühlen', says: 'Das tut gut.', sound: 'snow', care: 'ice' },
    ],
  },
]

/** What needs a doctor in the hospital. */
const ARM: Trouble = {
  kind: 'arm',
  title: 'Arm gebrochen',
  text: 'Jemand hat sich den Arm gebrochen. Fahr hin, steig aus und schiene ihn.',
  calls: 'Mein Arm!',
  steps: [
    LOOK,
    { label: 'Schienen', says: 'Danke!', sound: 'swish', care: 'sling' },
    { label: 'Auf die Trage', says: '', sound: 'door' },
  ],
}

/** Who needs help, and where they sit. */
function patient(village: Village, from: Spot) {
  const { map, random } = village,
    at = beside(
      village,
      from,
      [4, 8],
      (spot) =>
        // Nothing in front hides them, and there is room beside them.
        !behindTree(map, spot) &&
        [-20, -10, 0, 10, 20].every((x) =>
          [-8, 4, 16, 28].every((y) => village.free(spot.x + x, spot.y + y)),
        ),
    ),
    who = Math.floor(random() * PEOPLE.length)
  return at && { at, look: dressed(PEOPLE[who], who, map.season) }
}

/** The steps of a treatment, each of which is a press of the button. */
function treatment(
  village: Village,
  at: Spot,
  { steps, calls }: Trouble,
  cars: readonly KindName[],
) {
  const { man } = village
  let done = 0,
    left = 0
  return {
    get over() {
      return done === steps.length && left <= 0
    },
    update(seconds: number) {
      left = Math.max(0, left - seconds)
    },
    deed() {
      const step = steps[done]
      if (!step || distance(man, at) > REACH) return undefined
      return {
        label: step.label,
        run() {
          if (left > 0) return
          if (!close(village, cars, man, CARRY))
            return village.say(
              'Der Notfallkoffer ist im Auto. Fahr es näher heran.',
            )
          done++
          left = STEP
          man.side = at.x < man.x ? 1 : 2
          village.sound(step.sound)
        },
      }
    },
    /** The patient on the ground, with the bag beside them. */
    draw(pictures: Pictures, look: (typeof PEOPLE)[number], time: number) {
      const words = done ? steps[done - 1].says : time % 5 < 2 ? calls : '',
        care = steps
          .slice(0, done)
          .map((step) => step.care)
          .findLast((one) => !!one),
        list = [
          pictures.at(
            'patient',
            cared(pose(look, 0, 0, true), care),
            at.x,
            at.y,
          ),
        ]
      if (done)
        list.push(pictures.at('bag', medicineBag(), at.x + 17, at.y + 1))
      if (words)
        list.push(pictures.at('words', bubble(words), at.x, at.y - 30, SAID))
      return list
    },
  }
}

/** Somebody beside a street who is well again after a few steps. */
export function firstAid(village: Village, from: Spot): Job | null {
  const found = patient(village, from)
  if (!found) return null
  const { at, look } = found,
    trouble = TROUBLES[Math.floor(village.random() * TROUBLES.length)],
    care = treatment(village, at, trouble, CARS),
    pictures = new Pictures()
  return {
    id: newId(trouble.kind),
    title: trouble.title,
    text: trouble.text,
    at: { ...at },
    thanks: 'Schon geht es wieder!',
    state: () => (care.over ? 'done' : 'open'),
    update: care.update,
    deed: care.deed,
    items: (time) =>
      care.over
        ? [
            pictures.at('patient', pose(look, 0, 0), at.x, at.y),
            pictures.at('words', bubble(HEART), at.x, at.y - 34, SAID),
          ]
        : care.draw(pictures, look, time),
  }
}

/** Somebody who has to go to the hospital of Unna, if it is not too far away. */
export function toHospital(village: Village, from: Spot): Job | null {
  const { map, man } = village,
    place = map.world.places?.find(({ name }) => name === HOSPITAL)
  if (!place) return null
  const door = { x: place.x * M, y: place.y * M + 8 }
  if (distance(from, door) > RIDE) return null
  const found = patient(village, from)
  if (!found) return null
  const { at, look } = found,
    care = treatment(village, at, ARM, AMBULANCE),
    pictures = new Pictures(),
    /** Where the patient walks, once they are out of the ambulance. */
    walker = { ...at }
  let phase: 'waits' | 'rides' | 'in' = 'waits'
  return {
    id: newId(ARM.kind),
    title: ARM.title,
    thanks: 'Gut im Klinikum angekommen!',
    get text() {
      return phase === 'waits'
        ? ARM.text
        : 'Fahr zum Klinikum Unna, halt vor dem Eingang und steig aus.'
    },
    get at() {
      return phase === 'waits' ? at : door
    },
    state: () => (phase === 'in' ? 'done' : 'open'),
    update(seconds) {
      if (phase === 'waits') {
        care.update(seconds)
        if (care.over) phase = 'rides'
      } else if (phase === 'in') {
        const far = distance(walker, door),
          way = Math.min(far, PACE * seconds)
        if (!far) return
        walker.x += ((door.x - walker.x) / far) * way
        walker.y += ((door.y - walker.y) / far) * way
      }
    },
    deed() {
      if (phase === 'waits') return care.deed()
      if (phase === 'in' || distance(man, door) > ARRIVED) return undefined
      return {
        label: 'Ins Klinikum bringen',
        run() {
          if (!close(village, AMBULANCE, door, ARRIVED))
            return village.say(
              'Der Patient ist noch im Rettungswagen. Fahr ihn näher heran.',
            )
          Object.assign(walker, { x: man.x + 12, y: man.y })
          phase = 'in'
          village.sound('door')
        },
      }
    },
    items(time) {
      if (phase === 'waits') return care.draw(pictures, look, time)
      if (phase === 'rides')
        return village.unmarked?.()
          ? []
          : [pictures.at('sign', mark('goal'), door.x, door.y - 34, 1e6)]
      const { x, y } = walker,
        dx = door.x - x,
        dy = door.y - y
      // Gone inside.
      if (Math.hypot(dx, dy) < 1) return []
      const side = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : 3
      return [
        pictures.at(
          'patient',
          pose(look, side, Math.floor(time * 7) % 4),
          x,
          y,
        ),
        pictures.at('words', bubble('Danke!'), x, y - 34, SAID),
      ]
    },
  }
}

/** The jobs of the ambulance and the emergency doctor. */
export function ambulances(village: Village): Trade {
  let turn = Math.floor(village.random() * 2)
  return {
    name: 'rescue',
    kinds: CARS,
    next(from) {
      // Only the ambulance has a stretcher, and it is right there when a job is offered.
      const [nearest] = village.vehicles
          .filter(({ kind }) => CARS.includes(kind))
          .sort((a, b) => distance(a, from) - distance(b, from)),
        rides = nearest?.kind === 'ambulance' && turn++ % 2 === 0
      return (
        (rides ? toHospital(village, from) : null) ?? firstAid(village, from)
      )
    },
  }
}
