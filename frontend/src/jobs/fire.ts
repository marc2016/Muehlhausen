import type { Paint } from '../gear/effects'
import { hash, SEASONS } from '../map/art'
import { bubble, cat, CATS, HEART } from '../map/creatures'
import { SAID } from '../map/life'
import { M } from '../map/map'
import type { Spot } from '../play/spots'
import type { KindName } from '../vehicles/kinds'
import {
  blaze,
  FLAMES,
  flames,
  FUEL,
  fuel,
  ladder,
  perch,
  Pictures,
  TOP,
} from './art'
import type { Job, Trade } from './jobs'
import {
  beside,
  close,
  distance,
  newId,
  treesAround,
  type Village,
} from './places'
import { seenAt } from '../vehicles/squash'

const ENGINE: readonly KindName[] = ['fire']
/** The hose is so long, and the ladder is carried as far. */
const HOSE = 40 * M
/** From so far away the player reaches the tree and the fire, in units. */
const AT_TREE = 30
const AT_FIRE = 78
/** The cat sits so high in the tree. */
const HIGH = 36
/** Seconds for the way down the ladder, and for one splash of water. */
const DOWN = 2.4
const SPLASH = 1.1
/** So many splashes put out a fire. */
const SPLASHES = 4

/** A tree with a crown in which a cat can hide. */
const treeAt = (map: Village['map'], at: Spot): Spot | undefined =>
  treesAround(map, at).find(
    (tree) =>
      tree.leafy &&
      // From the front, where the ladder stands.
      distance(tree, at) < AT_TREE - 8 &&
      at.y > tree.y + 4 &&
      !map.stage(tree.x / M, tree.y / M),
  )

/** A cat that does not dare to climb down again. */
export function catInTree(village: Village, from: Spot): Job | null {
  const { map, man, random } = village,
    spot = beside(village, from, [3, 14], (at) => !!treeAt(map, at)),
    tree = spot && treeAt(map, spot)
  if (!tree) return null
  const coat = CATS[Math.floor(random() * CATS.length)],
    pictures = new Pictures()
  let phase: 'up' | 'ladder' | 'climbs' | 'safe' = 'up',
    left = DOWN,
    call = 0
  return {
    id: newId('cat'),
    title: 'Katze im Baum',
    text: 'Eine Katze traut sich nicht mehr vom Baum. Fahr hin, steig aus und stell die Leiter an.',
    at: { ...spot },
    thanks: 'Die Katze ist gerettet!',
    state: () => (phase === 'safe' ? 'done' : 'open'),
    update(seconds) {
      if (phase === 'climbs') {
        left -= seconds
        if (left > 0) return
        phase = 'safe'
        village.sound('meow')
      } else if (phase !== 'safe' && distance(man, tree) < 25 * M) {
        call -= seconds
        if (call > 0) return
        call = 4 + random() * 4
        village.sound('meow', 0.6)
      }
    },
    deed() {
      if (phase === 'climbs' || phase === 'safe') return undefined
      if (distance(man, tree) > AT_TREE) return undefined
      if (phase === 'ladder')
        return {
          label: 'Katze retten',
          run: () => {
            phase = 'climbs'
            village.sound('wood')
          },
        }
      return {
        label: 'Leiter anstellen',
        run: () => {
          if (!close(village, ENGINE, tree, HOSE))
            return village.say(
              'Die Leiter ist auf dem Feuerwehrauto. Fahr es näher heran.',
            )
          phase = 'ladder'
          village.sound('wood')
        },
      }
    },
    items(time) {
      const { x, y } = tree,
        list = [],
        [dark, , leaf] = SEASONS[map.season].leaf?.[0] ?? [
          '#c9d6e6',
          '',
          '#eaf2fb',
        ],
        sitting = phase === 'up' || phase === 'ladder'
      if (sitting) {
        const c = pictures.keep(`perch${leaf}`, () =>
          perch(cat(coat, 0, 0, true), leaf, dark),
        )
        list.push(pictures.at('cat', c, x + 1, y - HIGH + 6, y + 1))
        if (time % 5 < 1.6)
          list.push(
            pictures.at('words', bubble('Miau!'), x, y - HIGH - 16, SAID),
          )
      }
      if (phase !== 'up')
        list.push(pictures.at('ladder', ladder(), x, y + 6, y + 6))
      if (phase === 'climbs') {
        const part = 1 - left / DOWN,
          f = Math.floor(time * 7) % 4,
          c = pictures.keep(`climbs${f}`, () => cat(coat, 3, f, false))
        list.push(pictures.at('cat', c, x, y - HIGH + (HIGH + 9) * part, y + 7))
      }
      if (phase === 'safe') {
        // Not behind the player.
        const beside = man.x < x ? 18 : -18,
          c = pictures.keep('sits', () => cat(coat, 0, 0, true))
        list.push(
          pictures.at('cat', c, x + beside, y + 13),
          pictures.at('words', bubble(HEART), x + beside, y - 5, SAID),
        )
      }
      return list
    },
  }
}

const BURNING = {
  bin: ['Mülltonne brennt', 'Eine Mülltonne brennt.'],
  bale: ['Strohballen brennt', 'Ein Strohballen brennt.'],
  leaves: ['Laubhaufen brennt', 'Ein Laubhaufen brennt.'],
} as const

/** Something small that burns beside a street, far from any house. */
export function smallFire(village: Village, from: Spot): Job | null {
  const { map, man, random } = village,
    at = beside(village, from, [6, 9], (spot) => {
      for (let turn = 0; turn < 8; turn++)
        for (const far of [10, 5 * M]) {
          const x = spot.x + Math.cos((turn * Math.PI) / 4) * far,
            y = spot.y + Math.sin((turn * Math.PI) / 4) * far
          if (map.blocked(x, y) && far > 10) return false
          if (far === 10 && !village.free(x, y)) return false
        }
      return true
    })
  if (!at) return null
  const what = FUEL[Math.floor(random() * FUEL.length)],
    [title, text] = BURNING[what],
    pictures = new Pictures()
  let splashes = 0,
    left = 0,
    crackle = 0
  const burns = () => splashes < SPLASHES || left > 0,
    hand = () => ({ x: man.x + (at.x < man.x ? -6 : 6), y: man.y - 10 })
  return {
    id: newId('fire'),
    title,
    text: `${text} Fahr hin, steig aus und lösch das Feuer mit dem Schlauch.`,
    at,
    reach: AT_FIRE - 20,
    thanks: 'Das Feuer ist aus!',
    state: () => (burns() ? 'open' : 'done'),
    update(seconds) {
      left = Math.max(0, left - seconds)
      crackle -= seconds
      if (!burns() || crackle > 0) return
      crackle = 0.25 + random() * 0.5
      village.sound(
        left ? 'splash' : 'crackle',
        Math.max(0, 1 - distance(man, at) / (30 * M)) * (left ? 0.5 : 1),
      )
    },
    deed() {
      if (!burns() || distance(man, at) > AT_FIRE) return undefined
      return {
        label: 'Löschen',
        run: () => {
          if (left > 0) return
          if (!close(village, ENGINE, man, HOSE))
            return village.say(
              'So weit reicht der Schlauch nicht. Fahr das Feuerwehrauto näher heran.',
            )
          man.side = at.x < man.x ? 1 : 2
          splashes++
          left = SPLASH
          village.sound('hiss')
        },
      }
    },
    items(time) {
      const list = [
        pictures.at('fuel', fuel(what, splashes > 1), at.x, at.y, at.y),
      ]
      const size = SPLASHES - splashes + (left > 0 ? 1 : 0)
      if (size > 0)
        list.push(
          pictures.at(
            'flames',
            flames(what, size, Math.floor(time * 12) % FLAMES),
            at.x,
            at.y - TOP[what] - 1,
            at.y + 0.1,
          ),
        )
      return list
    },
    lamps: (time) =>
      burns()
        ? [
            {
              x: at.x,
              y: at.y - 14,
              size: 90 + hash(Math.floor(time * 9), 3) * 14,
              strength: 0.95,
            },
          ]
        : [],
    paint(paint, time) {
      const size = SPLASHES - splashes + (left > 0 ? 1 : 0),
        top = TOP[what] + (size > 0 ? blaze(size) * 0.8 : 0)
      smoke(at, top, size > 0 ? 1 : 0.5, time, paint)
      const engine = close(village, ENGINE, man, HOSE)
      if (!village.walking() || !engine || !burns()) return
      if (distance(man, at) > AT_FIRE && !left) return
      const { length } = engine.size,
        [x, y] = seenAt(engine, length, -length / 2, 0)
      hose({ x, y }, man, paint)
      if (left > 0) jet(hand(), { x: at.x, y: at.y - TOP[what] }, time, paint)
    },
  }
}

/** Smoke that rises, so that the fire is seen from further away. */
function smoke(
  { x, y }: Spot,
  top: number,
  thick: number,
  time: number,
  paint: Paint,
) {
  for (let i = 0; i < 16; i++) {
    const part = (time * 0.22 + i / 16) % 1,
      size = Math.round(4 + part * 9),
      edge = size < 8 ? 1 : 2,
      sway = Math.sin(part * 5 + i * 1.7) * 5 * part,
      left = Math.round(x + 14 * part + sway - size / 2),
      up = Math.round(y - top - part * 62 - size / 2),
      tone = i % 2 ? 0x6b6570 : 0x8f8a94,
      // It comes out of the flames bit by bit.
      alpha = 0.55 * thick * Math.min(1, part * 6) * (1 - part)
    // A round puff: its upper and lower edge are shorter.
    paint(left + edge, up, size - 2 * edge, edge, tone, alpha)
    paint(left, up + edge, size, size - 2 * edge, tone, alpha)
    paint(left + edge, up + size - edge, size - 2 * edge, edge, tone, alpha)
  }
}

/** The hose on the ground, in a loose bend. */
function hose(from: Spot, to: Spot, paint: Paint) {
  const n = Math.ceil(distance(from, to))
  for (let i = 0; i <= n; i++) {
    const t = i / n
    paint(
      from.x + (to.x - from.x) * t,
      from.y + (to.y - from.y) * t + Math.sin(t * Math.PI * 2) * 7,
      1.5,
      1.5,
      i % 12 < 2 ? 0xfff8ea : 0xc8402c,
      1,
    )
  }
}

/** The water on its way, in a high bend. */
function jet(from: Spot, to: Spot, time: number, paint: Paint) {
  const far = distance(from, to),
    high = 6 + far * 0.16
  for (let i = 0; i < 90; i++) {
    const t = (i / 90 + time * 2.2) % 1,
      wide = 1 + t * 4,
      at = Math.floor(time * 20)
    paint(
      from.x + (to.x - from.x) * t + (hash(i, at) - 0.5) * wide,
      from.y +
        (to.y - from.y) * t -
        Math.sin(t * Math.PI) * high +
        (hash(i, at, 2) - 0.5) * wide,
      1.5,
      1.5,
      [0x5a9be0, 0x9fd4ff, 0xffffff][i % 3],
      0.9,
    )
  }
  for (let i = 0; i < 14; i++)
    paint(
      to.x + (hash(i, Math.floor(time * 14), 5) - 0.5) * 22,
      to.y - hash(i, Math.floor(time * 14), 6) * 12,
      1,
      1,
      0xd8f0ff,
      0.9,
    )
}

/** The jobs of the fire brigade, in turn. */
export function fireBrigade(village: Village): Trade {
  let turn = village.random() < 0.5 ? 0 : 1
  return {
    name: 'fire',
    kinds: ENGINE,
    next(from) {
      const list = [catInTree, smallFire]
      return (
        list[turn++ % 2](village, from) ?? list[turn % 2](village, from) ?? null
      )
    },
  }
}
