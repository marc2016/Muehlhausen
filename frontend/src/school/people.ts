import { hash, type Look } from '../map/art'

/** The pupils and teachers. All of them are invented. */

const pick = <T>(list: readonly T[], id: number, salt: number) =>
  list[Math.floor(hash(id, salt, 941) * list.length)]

const SKIN = ['#f6cba6', '#f0b48a', '#f2b88c', '#c98a5e', '#8a5a3a', '#e0a87c']
const HAIR: [string, string][] = [
  ['#d9b25a', '#f2d68a'],
  ['#b8481f', '#e07a3c'],
  ['#241a1c', '#4a3a3c'],
  ['#2f2320', '#5a4238'],
  ['#6e4630', '#9a6a48'],
  ['#a87442', '#d0a06a'],
]
const SHIRT = [
  '#e888a8',
  '#4a9a62',
  '#8a5bb0',
  '#e0563f',
  '#3a7ad8',
  '#ffd24a',
  '#e8872e',
  '#3aa6a6',
  '#d9e4ee',
]
const PANTS = ['#3a4a6a', '#5a78b8', '#6b4a32', '#4a5f7a', '#6a4a9a', '#3f5a48']
const CUTS: Look['cut'][] = [
  undefined,
  undefined,
  'bob',
  'plaits',
  'tail',
  'spikes',
  'buns',
  'curls',
  'fringe',
]
const GROWN: Look['cut'][] = [undefined, 'bob', 'bun', 'tail', 'curls', 'ring']

function make(id: number, child: boolean): Look {
  const [hair, hl] = pick(HAIR, id, 2)
  return {
    ...(child && { child }),
    skin: pick(SKIN, id, 1),
    hair: !child && hash(id, 9, 941) < 0.3 ? '#a8a29a' : hair,
    hl: !child && hash(id, 9, 941) < 0.3 ? '#d0ccc4' : hl,
    shirt: pick(SHIRT, id, 3),
    pants: pick(PANTS, id, 4),
    shoe: pick(['#e8e4da', '#b03a2a', '#3a5a9a', '#4a342a'], id, 5),
    cut: pick(child ? CUTS : GROWN, id, 6),
    top: pick([undefined, 'stripes', 'tshirt', 'check'] as const, id, 7),
    ...(hash(id, 8, 941) < (child ? 0.16 : 0.45) && {
      glasses: child ? ('round' as const) : ('clear' as const),
    }),
  }
}

/** So many children sit in each class. One seat stays free, and one child is ill. */
export const SIZE = 10

/** The looks of the pupils, class by class. */
export const PUPILS: readonly Look[] = Array.from(
  { length: 7 * SIZE },
  (_, i) => make(i, true),
)
/** Every second or third child stays for the afternoon. */
export const stays = (pupil: number) => hash(pupil, 11, 941) < 0.4

/** The children of the kindergarten next door, and who looks after them. */
export const LITTLE: readonly Look[] = Array.from({ length: 16 }, (_, i) =>
  make(300 + i, true),
)
export const MINDERS: readonly Look[] = [make(341, false), make(344, false)]

/** The teachers of the classes, in the same order. */
export const TEACHERS: readonly Look[] = Array.from({ length: 7 }, (_, i) =>
  make(200 + i, false),
)
/** Who looks after the children in the afternoon. */
export const CARERS: readonly Look[] = [make(221, false), make(222, false)]
export const SECRETARY: Look = { ...make(231, false), cut: 'bun' }
export const CARETAKER: Look = {
  ...make(235, false),
  cut: undefined,
  top: 'overall',
  shirt: '#d9a050',
  pants: '#3f5f8a',
  moustache: true,
}

/** When somebody comes in the morning, in minutes: one after the other from 7:46 on. */
export const comesAt = (pupil: number) => 466 + hash(pupil, 12, 941) * 12.5
