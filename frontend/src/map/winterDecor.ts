import { UNNA } from './villages'
import { hash, type SeasonName, type Sprite, wintry } from './art'
import { habitat } from './flora'
import { doorsOf } from './houses'
import type { Building, GameMap, Thing } from './map'
import * as art from './winterArt'
import { beachChairs } from './stowed'
import { snowman } from '../marks/look'

// What the village puts up at Christmas and through the winter, and where.

/** Units per metre, as in map.ts. */
const M = 8

/** From December to Epiphany, all winter, after Epiphany, or while snow lies. */
type When = 'advent' | 'winter' | 'after' | 'snow'

/** Something that shines: beside and above its foot, in units. */
interface Shine {
  at?: number
  up: number
  size: number
  strength?: number
  white?: boolean
}

interface Decoration {
  when: When
  draw: (season: SeasonName, phase: number, wide: number) => Sprite['c']
  /** Half the width of its foot and its depth in which nobody can walk, in units. */
  solid?: readonly [half: number, deep: number]
  shines?: readonly Shine[]
  /** So many pictures in turn, each of them so many milliseconds. */
  turns?: readonly [pictures: number, each: number]
}

export const DECORATIONS: Record<string, Decoration> = {
  light_deer: {
    when: 'advent',
    draw: () => art.reindeer(),
    solid: [9, 3],
    shines: [
      { up: 22, size: 24, white: true },
      { up: 8, size: 26, white: true },
    ],
  },
  light_deer_grazing: {
    when: 'advent',
    draw: () => art.reindeer(true),
    solid: [9, 3],
    shines: [{ up: 14, size: 28, white: true }],
  },
  light_sleigh: {
    when: 'advent',
    draw: () => art.wireSleigh(),
    solid: [16, 4],
    shines: [
      { at: -10, up: 12, size: 26, white: true },
      { at: 10, up: 12, size: 26, white: true },
    ],
  },
  // Its posts are solid, see `solidsOf`.
  light_arch: { when: 'advent', draw: (_, __, wide) => art.arch(wide) },
  christmas_pyramid: {
    when: 'advent',
    draw: (_, phase) => art.pyramid(phase),
    solid: [24, 9],
    shines: [
      { up: 20, size: 46 },
      { up: 42, size: 34 },
      { up: 60, size: 26 },
      { up: 4, size: 64, strength: 0.6 },
    ],
    turns: [5, 900],
  },
  crib: {
    when: 'advent',
    draw: () => art.crib(),
    solid: [27, 14],
    shines: [
      { up: 24, size: 46 },
      { up: 46, size: 24 },
      { up: 2, size: 52, strength: 0.5 },
    ],
  },
  crib_sheep: { when: 'advent', draw: () => art.sheep(), solid: [5, 3] },
  nutcracker: {
    when: 'advent',
    draw: () => art.nutcracker(),
    solid: [7, 4],
    shines: [{ up: 20, size: 22, strength: 0.5 }],
  },
  nutcracker_blue: {
    when: 'advent',
    draw: () => art.nutcracker('#2f6a9a'),
    solid: [7, 4],
    shines: [{ up: 20, size: 22, strength: 0.5 }],
  },
  gifts: {
    when: 'advent',
    draw: () => art.gifts(),
    solid: [14, 6],
    shines: [{ up: 8, size: 24, strength: 0.6 }],
  },
  candy_cane: {
    when: 'advent',
    draw: () => art.cane(),
    shines: [{ up: 10, size: 13, strength: 0.7 }],
  },
  garden_snowman: {
    when: 'snow',
    draw: (_, __, sort) => snowman(sort),
    solid: [6, 4],
  },
  igloo: { when: 'snow', draw: () => art.igloo(), solid: [19, 14] },
  ice_light: {
    when: 'snow',
    draw: () => art.iceLamp(),
    shines: [{ up: 7, size: 20 }],
  },
  fire_basket: {
    when: 'winter',
    draw: (_, phase) => art.fireBowl(phase),
    solid: [13, 8],
    shines: [
      { up: 16, size: 70 },
      { up: 2, size: 90, strength: 0.7 },
    ],
    turns: [3, 180],
  },
  log_torch: {
    when: 'winter',
    draw: (_, phase) => art.torch(phase),
    solid: [5, 4],
    shines: [
      { up: 22, size: 40 },
      { up: 1, size: 40, strength: 0.6 },
    ],
    turns: [3, 210],
  },
  log_seat: { when: 'winter', draw: () => art.logSeat(), solid: [12, 6] },
  log_seat_red: {
    when: 'winter',
    draw: () => art.logSeat('#b0625a'),
    solid: [12, 6],
  },
  candle_lanterns: {
    when: 'winter',
    draw: () => art.lanterns(),
    shines: [
      { up: 8, size: 30 },
      { up: 2, size: 34, strength: 0.6 },
    ],
  },
  firewood: {
    when: 'winter',
    draw: (season) => art.wood(season === 'winter'),
    solid: [19, 8],
  },
  winter_tub: { when: 'winter', draw: () => art.tub() },
  twig_tub: { when: 'winter', draw: () => art.tub(true) },
  // In front of shops nutcrackers stand there until Epiphany.
  shop_tub: { when: 'after', draw: () => art.tub() },
  tit_feeder: { when: 'winter', draw: () => art.birds(), solid: [3, 3] },
  beach_chairs: {
    when: 'winter',
    draw: (season) => beachChairs(season === 'winter'),
    solid: [32, 18],
  },
}

/** Is it time for this now? Things of the whole year are not asked for. */
export const inTime = (
  kind: string,
  { season, advent }: { season: SeasonName; advent: boolean },
): boolean => {
  // In winter they stand together as `beach_chairs`.
  if (kind === 'beach_chair') return !wintry(season)
  const when = DECORATIONS[kind]?.when
  return (
    !when ||
    (when === 'advent'
      ? advent
      : when === 'snow'
        ? season === 'winter'
        : wintry(season) && (when === 'winter' || !advent))
  )
}

/** Which of its pictures something shows at a moment. */
export const turnOf = (kind: string, now: number) => {
  const [pictures, each] = DECORATIONS[kind].turns ?? [1, 1]
  return Math.floor(now / each) % pictures
}

/** The lights of a decoration, the long arches over the streets included. */
export function shinesOf(kind: string, wide: number): readonly Shine[] {
  if (kind !== 'light_arch') return DECORATIONS[kind].shines ?? []
  return [
    ...[-0.28, 0, 0.28].map((part) => ({
      at: part * wide,
      up: 44,
      size: 30,
      white: true,
    })),
    ...[-0.42, -0.14, 0.14, 0.42].map((part) => ({
      at: part * wide,
      up: 58,
      size: 20,
      strength: 0.7,
    })),
  ]
}

/** A rectangle in units: left, top, right, bottom. */
export type Box = readonly [number, number, number, number]

/** Where nobody can walk through it; `x` and `y` are metres. */
export function solidsOf([kind, x, y, wide]: Thing): Box[] {
  const X = x * M,
    Y = y * M
  if (kind === 'light_arch')
    return [-1, 1].map((side) => {
      const at = X + (side * (wide as number)) / 2
      return [at - 2, Y - 3, at + 2, Y]
    })
  const solid = DECORATIONS[kind].solid
  return solid ? [[X - solid[0], Y - solid[1], X + solid[0], Y]] : []
}

/* Where it stands */

/** Each in one place of its own, chosen by hand. */
const BY_HAND: Thing[] = [
  ['christmas_pyramid', -245.2, 933.3],
  ['crib', 848.3, 794.3],
  ['crib_sheep', 843.2, 795.2],
  ['crib_sheep', 844.8, 796.4],
  // People meet at the fire in front of the village shop.
  ['fire_basket', 659.3, 612.6],
  ['log_seat', 655, 613],
  ['log_seat_red', 663.6, 613],
  ['log_torch', 651.5, 611.5],
  ['log_torch', 667, 611.5],
  // Beside the hut at the lake
  ['beach_chairs', 1612.5, 1527.4],
]
/** Streets from north to south over which lights hang, each at its middle. */
const ARCHES: [x: number, y: number][] = [
  [861.8, 775],
  [896.2, 668.2],
  [672, 559.7],
  [840.8, 907.5],
  [853.9, 1238],
  [-241.4, 831.3],
  [-147.3, 652.1],
]

/** Feasts and some vehicles need this room themselves: left, top, right and bottom in metres. */
const KEPT: Box[] = [
  [134, 648, 172, 672],
  [290, 654, 352, 676],
  [814, 812, 868, 826],
  // The fire in front of the village shop stands here alone.
  [648, 604, 670, 617],
  // A car, a sports car, the rescue helicopter and a carriage
  [638, 480, 647, 488],
  [-676, 1079, -666, 1088],
  [909, 815, 925, 831],
  [779, 731, 789, 741],
  // and a motorhome
  [871, 771, 883, 779],
]

/** A group in a garden: what belongs to it, beside and below its middle in metres. */
type Group = readonly (readonly [
  kind: string,
  dx: number,
  dy: number,
  sort?: number,
])[]
const GROUPS: [share: number, group: Group][] = [
  // One of each size, see `snowman`.
  [0.06, [['garden_snowman', 0, 0, 0]]],
  [0.06, [['garden_snowman', 0, 0, 4]]],
  [0.06, [['garden_snowman', 0, 0, 8]]],
  [
    0.05,
    [
      ['igloo', -3, 0],
      ['garden_snowman', 2.6, 0.3, 2],
    ],
  ],
  [
    0.09,
    [
      ['light_sleigh', -5.2, 0],
      ['light_deer', 0, 0],
      ['light_deer_grazing', 5, 0.3],
    ],
  ],
  [
    0.09,
    [
      ['light_deer', -2.4, 0],
      ['light_deer_grazing', 2.4, 0.3],
    ],
  ],
  [
    0.07,
    [
      ['log_seat', -3.8, 0],
      ['fire_basket', 0, 0],
      ['log_torch', 3.2, 0],
    ],
  ],
  [
    0.03,
    [
      ['log_seat', -3.8, 0],
      ['fire_basket', 0, 0],
      ['log_seat_red', 4, 0.2],
    ],
  ],
  [0.12, [['tit_feeder', 0, 0]]],
  [0.1, [['firewood', 0, 0]]],
]

/** So far around the middle of a thing its picture reaches, and above its foot, in units. */
const SIZES: Record<string, readonly [half: number, high: number]> = {
  garden_snowman: [13, 32],
  igloo: [24, 30],
  light_sleigh: [22, 31],
  light_deer: [18, 38],
  light_deer_grazing: [18, 38],
  log_seat: [14, 12],
  log_seat_red: [14, 12],
  fire_basket: [17, 34],
  log_torch: [8, 30],
  tit_feeder: [17, 40],
  firewood: [21, 28],
}

/** Everything that the village puts up, the same in every game. */
export function decorate(map: GameMap): Thing[] {
  const { buildings, things } = map.world,
    out: Thing[] = [],
    /** What stands on the map already, by squares of eight metres. */
    taken = new Map<number, Box[]>(),
    square = (v: number) => Math.floor(v / 64),
    take = (box: Box) => {
      for (let v = square(box[1]); v <= square(box[3]); v++)
        for (let u = square(box[0]); u <= square(box[2]); u++) {
          const key = v * 4096 + u
          ;(taken.get(key) ?? taken.set(key, []).get(key)!).push(box)
        }
    },
    clear = ([a, b, c, d]: Box) => {
      if (a < map.left * M || c > map.right * M || d > map.H * M) return false
      for (let v = square(b); v <= square(d); v++)
        for (let u = square(a); u <= square(c); u++)
          for (const [e, f, g, h] of taken.get(v * 4096 + u) ?? [])
            if (a < g && c > e && b < h && d > f) return false
      return true
    },
    put = (thing: Thing, box: Box) => {
      out.push(thing)
      take(box)
    },
    boxOf = (kind: string, x: number, y: number): Box => {
      const [half] = SIZES[kind] ?? [7]
      return [x * M - half, y * M - 10, x * M + half, y * M + 3]
    }
  for (const [, x, y] of things)
    take([x * M - 9, y * M - 12, x * M + 9, y * M + 3])
  for (const [a, b, c, d] of KEPT) take([a * M, b * M, c * M, d * M])
  // In the town the gardens are so small that cars in front of garages and bicycles
  // beside the houses need their room.
  for (const { form, x, y, w, h, back } of buildings)
    if (form === 'garage' && x < UNNA) {
      const top = back ? y - 7 : y + h
      take([x * M, top * M, (x + w) * M, (top + 7) * M])
    } else if (form === 'haus' && x < UNNA && !back) {
      const right = (x + w) * M
      take([right - 30, (y + h) * M, right, (y + h) * M + 16])
    }
  // In front of a door nothing may hide who comes out.
  const doors = buildings.flatMap((b) =>
    doorsOf(b).map((at): [number, number] => [b.x * M + at, (b.y + b.h) * M]),
  )
  for (const [x, y] of doors) take([x - 9, y - 2, x + 9, y + 22])
  // There are thousands, so they are looked up by strips of the map.
  const STRIP = 256,
    strips = new Map<number, [number, number][]>()
  for (const door of doors) {
    const strip = Math.floor(door[0] / STRIP),
      list = strips.get(strip)
    if (list) list.push(door)
    else strips.set(strip, [door])
  }

  const inside = (x: number, y: number) =>
    x >= map.left && x < map.right && y >= 0 && y < map.H
  for (const thing of BY_HAND)
    if (inside(thing[1], thing[2]))
      put(thing, boxOf(thing[0], thing[1], thing[2]))
  for (const [x, y] of ARCHES) {
    if (!inside(x, y)) continue
    const edge = (way: number) => {
      let far = 0
      while (far < 90 && map.paved(x * M + way * far, y * M) < 5) far++
      return x * M + way * far
    }
    const from = edge(-1),
      to = edge(1)
    put(
      ['light_arch', (from + to) / 2 / M, y, Math.round(to - from)],
      [from, y * M - 4, to, y * M],
    )
  }

  for (const b of buildings) {
    if (b.pub || b.pizzeria || b.shop) inviting(b)
    else if (b.form === 'haus' && !b.back && !b.look && !b.wing) {
      atDoor(b)
      inGarden(b)
    }
  }
  return out

  /** Nutcrackers, presents and candy canes in front of shops and inns. */
  function inviting(b: Building) {
    const x = b.x + doorsOf(b)[0] / M,
      y = b.y + b.h
    let given = false
    for (const [kind, dx, dy] of [
      // The presents lie in the first of these places that is free.
      ['nutcracker', -2.2, 3],
      ['nutcracker_blue', 2.2, 3],
      ['gifts', 5.2, 3.6],
      ['gifts', 5.2, 5.4],
      ['gifts', -5.2, 5.4],
      ['candy_cane', -6.6, 2.6],
      ['candy_cane', -4.8, 3.4],
      ['candy_cane', 7.6, 4.4],
      ['shop_tub', -2, 2.6],
      ['shop_tub', 2, 2.6],
      ['twig_tub', 6.3, 1],
    ] as const)
      if (
        !(given && kind === 'gifts') &&
        [-15, 0, 15].every(
          (aside) =>
            map.edge(1, (x + dx) * M + aside, (y + dy) * M) > 5 &&
            !map.built((x + dx) * M + aside, (y + dy) * M) &&
            !map.built((x + dx) * M + aside, (y + dy) * M - 6),
        )
      ) {
        out.push([kind, x + dx, y + dy])
        given ||= kind === 'gifts'
      }
    take([(x - 8) * M, y * M, (x + 11) * M, (y + 5) * M])
  }

  /** Lanterns, tubs or lights of ice to both sides of a front door. */
  function atDoor(b: Building) {
    const luck = hash(b.x, b.y, 537),
      kind =
        luck < 0.24
          ? 'candle_lanterns'
          : luck < 0.4
            ? 'winter_tub'
            : luck < 0.48
              ? 'twig_tub'
              : luck < 0.64
                ? 'ice_light'
                : null
    if (!kind) return
    for (const at of doorsOf(b))
      for (const side of [-1, 1]) {
        const x = Math.round(b.x * M + at + side * 17),
          y = (b.y + b.h) * M + 7,
          box: Box = [x - 6, y - 6, x + 6, y + 2]
        if (
          map.edge(1, x, y) > 4 &&
          !map.built(x, y - 2) &&
          clear(box) &&
          !map.hides(x, y - 4, y)
        )
          put([kind, x / M, y / M], box)
      }
  }

  function inGarden(b: Building) {
    let luck = hash(b.x, b.y, 538)
    const group = GROUPS.find(([share]) => (luck -= share) < 0)?.[1]
    if (!group) return
    const wide = (b.w + 12) >> 1,
      start = Math.floor(hash(b.y, b.x, 539) * wide),
      near: [number, number][] = []
    for (
      let strip = Math.floor(((b.x - 20) * M) / STRIP);
      strip <= ((b.x + b.w + 20) * M) / STRIP;
      strip++
    )
      for (const door of strips.get(strip) ?? [])
        if (
          Math.abs(door[0] / M - b.x - b.w / 2) < b.w / 2 + 20 &&
          Math.abs(door[1] / M - b.y - b.h) < 24
        )
          near.push(door)
    for (let down = 3; down <= 11; down += 2)
      for (let i = 0; i < wide; i++) {
        const x = b.x - 6 + 2 * ((start + i) % wide),
          y = b.y + b.h + down
        if (!fits(group, x, y, near)) continue
        for (const [kind, dx, dy, sort] of group)
          put(
            [kind, x + dx, y + dy, ...(sort === undefined ? [] : [sort])] as
              [string, number, number] | [string, number, number, number],
            boxOf(kind, x + dx, y + dy),
          )
        return
      }
  }
  function lawn(x: number, y: number) {
    return (
      !map.built(x, y) && !map.railed(x, y) && habitat(map, x, y) === 'lawn'
    )
  }
  function fits(
    group: Group,
    x: number,
    y: number,
    near: readonly [number, number][],
  ) {
    // What is quick to tell comes first.
    if (
      !group.every(
        ([kind, dx, dy]) =>
          clear(boxOf(kind, x + dx, y + dy)) &&
          map.edge(1, (x + dx) * M, (y + dy) * M) > 4,
      ) ||
      !group.every(([, dx, dy]) => lawn((x + dx) * M, (y + dy) * M))
    )
      return false
    return group.every(([kind, dx, dy]) => {
      const X = (x + dx) * M,
        Y = (y + dy) * M,
        [half, high] = SIZES[kind]
      for (let a = -half; a <= half; a += half / 2)
        for (const up of [0, 6, 12]) if (!lawn(X + a, Y - up)) return false
      const firm = solidsOf([kind, x + dx, y + dy]).every(([a, b, c, d]) =>
        [a, (a + c) / 2, c].every((u) => [b, d].every((v) => lawn(u, v))),
      )
      return (
        firm &&
        !map.hides(X, Y - 6, Y) &&
        // Nobody disappears behind it at their front door.
        !near.some(
          ([at, foot]) =>
            Math.abs(at - X) < half + 8 && foot < Y && foot > Y - high - 4,
        )
      )
    })
  }
}
