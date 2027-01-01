import type { FishName } from './fish'
import {
  bars,
  type Drawn,
  crystals,
  dripstone,
  frame,
  house,
  type HouseLook,
  type Hue,
  HUES,
  lily,
  loco,
  mound,
  plant,
  type PlantKind,
  rails,
  reed,
  stone,
  wagon,
  wreck,
  chest,
} from './things'
import {
  chance,
  FINDS,
  GATE,
  ground,
  level,
  PLACES,
  RAILS,
  room,
  secretAt,
  SURFACE,
  VENTS,
} from './world'

/** Light that comes from a thing. */
export interface Glow {
  x: number
  y: number
  r: number
  colour: string
  /** The secret chamber it is in, or -1. */
  secret: number
}

export interface Thing {
  x: number
  y: number
  /** Its picture, made when it is first seen. */
  look(time: number): Drawn
  /** Only there as long as the gate is locked. */
  gate?: true
}

/** Makes each picture once, when it is needed. */
const kept = new Map<string, Drawn>()
export function once(name: string, make: () => Drawn): Drawn {
  let it = kept.get(name)
  if (!it) kept.set(name, (it = make()))
  return it
}

const LAMP = '#ffc860'

/** Everything that always stands in the same place below the water. */
export function scenery(winter: boolean) {
  const things: Thing[] = [],
    glows: Glow[] = []
  const put = (x: number, y: number, name: string, make: () => Drawn) =>
      things.push({ x, y, look: () => once(name, make) }),
    shine = (x: number, y: number, r: number, colour: string) =>
      glows.push({ x, y, r, colour, secret: secretAt(x, y) })

  /** Goes along the ground from one place to another, about `step` units at a time. */
  const along = (
    x0: number,
    x1: number,
    y: number,
    step: number,
    run: (x: number, y: number, n: number) => void,
    way: 1 | -1 = 1,
  ) => {
    for (let n = 0, x = x0; x < x1; n++) {
      x += step * (0.5 + chance(n, x0, y))
      if (room(x, y) < 12) continue
      const at = ground(x, y, way)
      if (
        PLACES.some(
          (p, k) =>
            Math.abs(p.x - x) < (FINDS[k].small ? 26 : 60) &&
            Math.abs(p.y - at) < 70,
        )
      )
        continue
      // Not down a shaft, and not where the picture would hang in the water
      if (Math.abs(at - y) > 420) continue
      if (Math.abs(ground(x + 5, y, way) - at) > 9) continue
      run(Math.round(x), at, n)
    }
  }
  const grow = (
      x0: number,
      x1: number,
      y: number,
      step: number,
      kinds: readonly PlantKind[],
      high = 26,
    ) =>
      along(x0, x1, y, step, (x, at, n) => {
        const kind = kinds[Math.floor(chance(n, x0, 5) * kinds.length)],
          tall = Math.round((high * (0.6 + chance(n, x0, 6) * 0.9)) / 4) * 4,
          s = n % 4
        put(x, at + 1, `${kind}${tall}${s}`, () => plant(kind, tall, s))
        if (kind === 'cap') shine(x, at - tall, 34, '#e08ae8')
        else if (kind === 'glow' && n % 3 === 0)
          shine(x, at - tall * 0.6, 30, '#4fd8c0')
      }),
    stones = (x0: number, x1: number, y: number, step: number) =>
      along(x0, x1, y, step, (x, at, n) => {
        const r = 4 + Math.floor(chance(n, x0, 7) * 7)
        put(x, at + 1, `stone${r}`, () => stone(r))
      }),
    gems = (
      x0: number,
      x1: number,
      y: number,
      step: number,
      hues: readonly Hue[],
      way: 1 | -1 = 1,
      most = 3,
    ) =>
      along(
        x0,
        x1,
        y,
        step,
        (x, at, n) => {
          const hue = hues[n % hues.length],
            big = 1 + Math.floor(chance(n, x0, 8) * most),
            many = 3 + (n % 3)
          put(x, at + way * 2, `gem${hue}${big}${many}${way}`, () =>
            crystals(hue, many, big, way, many),
          )
          shine(x, at - way * 8 * big, 34 + big * 16, HUES[hue][1])
        },
        way,
      ),
    drips = (
      x0: number,
      x1: number,
      y: number,
      step: number,
      way: 1 | -1,
      long: number,
    ) =>
      along(
        x0,
        x1,
        y,
        step,
        (x, at, n) => {
          const l = Math.round((long * (0.4 + chance(n, x0, 9))) / 6) * 6,
            w = 4 + (n % 4) * 2
          put(x, at + way * 2, `drip${l}${w}${way}`, () =>
            dripstone(l, w, way, l),
          )
        },
        way,
      )

  // The lake
  if (!winter) {
    for (let n = 0; n < 11; n++) {
      const x = (n < 6 ? 2760 : 3900) + n * 31 + chance(n, 1) * 20
      put(x, SURFACE, `lily${n % 5}`, () => lily(n % 5))
    }
  }
  for (const [x0, x1] of [
    [2690, 2960],
    [4060, 4310],
  ])
    for (let x = x0; x < x1; x += 7 + chance(x, 2) * 9) {
      const at = ground(x, SURFACE + 4),
        tall = at - SURFACE + 22 + Math.round(chance(x, 3) * 4) * 6
      if (at - SURFACE > 64) continue
      put(Math.round(x), at + 2, `reed${tall}${Math.round(x) % 3}`, () =>
        reed(tall, Math.round(x) % 3),
      )
    }
  grow(2720, 4280, 110, 17, ['weed', 'weed', 'weed', 'olive'], 34)
  grow(3050, 3950, 430, 30, ['weed', 'red', 'olive'], 46)
  stones(2740, 4260, 110, 90)
  put(2790, ground(2790, 250) + 3, 'wreck', wreck)

  // The mine, the tunnel, and what was left behind in them
  const track = (
    { x0, x1, y }: { x0: number; x1: number; y: number },
    gap: (x: number) => boolean,
    lamps: number,
  ) => {
    for (let x = x0 + 30; x < x1 - 20; x += 44)
      if (!gap(x)) put(x, y - 2, 'rails', () => rails(44))
    for (let n = 0, x = x0 + 60; x < x1 - 20; x += 110, n++) {
      if (gap(x)) continue
      const lamp = n % lamps === 1
      put(x, y, lamp ? 'framelit' : 'frame', () => frame(97, lamp))
      if (lamp) shine(x, y - 80, 64, LAMP)
    }
  }
  const shaft = (x: number) => Math.abs(x - 1960) < 84
  track(RAILS.upper, (x) => shaft(x) || (x > 1370 && x < 1480), 2)
  track(RAILS.lower, (x) => Math.abs(x - 1960) < 30, 2)
  track(RAILS.tunnel, (x) => Math.abs(x - 6555) < 90, 3)
  put(2190, RAILS.upper.y, 'wagonempty', () => wagon(false))
  put(1480, RAILS.lower.y, 'wagonfull', () => wagon(true))
  put(1532, RAILS.lower.y, 'wagonempty', () => wagon(false))

  // The caves in the west
  gems(200, 1000, 640, 62, ['cyan', 'cyan', 'pink'])
  gems(230, 980, 640, 80, ['cyan', 'pink'], -1, 2)
  grow(850, 1240, 900, 40, ['olive', 'weed'], 18)
  stones(860, 1240, 900, 46)
  drips(260, 1140, 1480, 44, -1, 46)
  grow(260, 1140, 1520, 52, ['red', 'olive', 'cap'], 26)
  gems(260, 1140, 1520, 330, ['gold'])
  stones(260, 1140, 1520, 60)
  gems(1580, 2160, 1460, 190, ['green', 'gold'])
  grow(1570, 2160, 1460, 40, ['olive', 'glow', 'red'], 24)
  drips(1600, 2140, 1420, 60, -1, 34)
  grow(960, 1760, 1950, 30, ['olive', 'weed', 'olive', 'cap'], 34)
  stones(960, 1760, 1950, 70)
  drips(980, 1740, 1900, 54, -1, 40)

  // In the middle
  grow(2740, 4080, 1240, 24, ['glow', 'glow', 'cap', 'red'], 30)
  gems(2780, 4060, 1240, 260, ['pink', 'cyan'])
  gems(2800, 4060, 1160, 240, ['pink', 'cyan'], -1, 2)
  gems(2960, 3850, 1960, 120, ['gold'])
  grow(2960, 3850, 1960, 44, ['red', 'red', 'cap'], 26)
  drips(3000, 3800, 1900, 48, -1, 44)

  // In the east
  const HOUSES: [number, HouseLook][] = [
    [4790, { w: 90, roof: 'grey', lit: false, s: 2 }],
    [4960, { w: 76, roof: 'red', lit: true, s: 5 }],
    [5120, { w: 84, roof: 'grey', lit: true, s: 8 }],
    [5560, { w: 92, roof: 'red', lit: true, s: 11 }],
    [5700, { w: 72, roof: 'grey', lit: false, s: 14 }],
  ]
  for (const [x, look] of HOUSES) {
    const at = level({ x, y: ground(x, 600) }, look.w / 2)
    put(x, at, `house${x}`, () => house(look))
    if (look.lit) shine(x, at - 42, 76, '#ffc060')
  }
  grow(4600, 5820, 560, 24, ['weed', 'weed', 'olive', 'red'], 36)
  stones(4600, 5820, 560, 80)
  gems(4640, 5780, 480, 300, ['green'], -1, 2)
  grow(6130, 6960, 940, 15, ['glow', 'cap', 'glow', 'cap', 'weed'], 34)
  gems(6140, 6950, 900, 130, ['green', 'pink', 'cyan'])
  gems(6180, 6900, 900, 170, ['green', 'cyan'], -1, 2)
  drips(4700, 5810, 1300, 24, -1, 76)
  drips(4700, 5810, 1350, 30, 1, 56)
  gems(4720, 5800, 1350, 240, ['gold'], 1, 2)
  grow(5200, 6120, 1940, 46, ['olive', 'red', 'cap'], 22)
  stones(5180, 6120, 1940, 50)
  for (const x of [5740, 5800, 5910]) {
    put(x, ground(x, 2000) + 1, 'chestempty', () => chest(false))
  }
  shine(5860, ground(5860, 2000) - 30, 80, LAMP)
  gems(6290, 6640, 1960, 60, ['gold'], 1, 2)
  const gate = ground(GATE.x, GATE.y),
    high = gate - ground(GATE.x, GATE.y, -1)
  things.push({
    x: GATE.x,
    y: gate,
    gate: true,
    look: () => once('bars', () => bars(high)),
  })
  shine(GATE.x - 50, GATE.y, 60, LAMP)

  // The secret chambers
  grow(2290, 2550, 200, 24, ['weed', 'olive', 'red'], 20)
  gems(2290, 2550, 200, 110, ['gold'], 1, 1)
  gems(2200, 2510, 900, 120, ['green', 'gold'], 1, 1)
  grow(3830, 4130, 740, 30, ['glow', 'cap'], 20)
  gems(4530, 4830, 180, 120, ['cyan'], 1, 1)
  grow(4540, 4830, 180, 32, ['weed', 'red'], 22)
  gems(6880, 7120, 1220, 80, ['gold', 'pink'], 1, 1)
  grow(6880, 7120, 1220, 30, ['glow'], 18)

  for (const [n, { x, y }] of VENTS.entries())
    if (n !== 7) put(x, y + 1, 'mound', () => mound(false))

  // What is to be found shines a little as well, if it is large.
  for (const [n, colour, r, up] of [
    [2, '#ffc060', 80, 40],
    [3, LAMP, 70, 30],
    [7, '#ffe0a0', 110, 60],
    [8, '#ffd898', 84, 46],
    [11, '#ffb45a', 130, 20],
    [17, '#fff0d0', 70, 20],
    [19, '#ffd890', 60, 30],
  ] as const)
    shine(PLACES[n].x, PLACES[n].y - up, r, colour)
  return { things, glows }
}

/** The pictures of the larger finds that never change. */
export const train = () => once('loco', loco)

export interface School {
  fish: FishName
  x: number
  y: number
  /** How many, and how far around their place they swim. */
  n: number
  wide: number
  high: number
}

const SCHOOLS: readonly School[] = [
  { fish: 'roach', x: 3420, y: 190, n: 13, wide: 260, high: 34 },
  { fish: 'roach', x: 3860, y: 300, n: 9, wide: 190, high: 30 },
  { fish: 'perch', x: 3080, y: 330, n: 5, wide: 130, high: 44 },
  { fish: 'perch', x: 3700, y: 470, n: 5, wide: 190, high: 36 },
  { fish: 'carp', x: 3400, y: 520, n: 3, wide: 220, high: 24 },
  { fish: 'pike', x: 3920, y: 200, n: 1, wide: 170, high: 20 },
  { fish: 'pike', x: 3200, y: 440, n: 1, wide: 160, high: 20 },
  { fish: 'trout', x: 3520, y: 760, n: 6, wide: 50, high: 110 },
  { fish: 'blind', x: 1700, y: 458, n: 4, wide: 150, high: 12 },
  { fish: 'blind', x: 1500, y: 896, n: 5, wide: 190, high: 12 },
  { fish: 'blind', x: 600, y: 640, n: 8, wide: 260, high: 70 },
  { fish: 'trout', x: 720, y: 1420, n: 7, wide: 280, high: 60 },
  { fish: 'perch', x: 1860, y: 1440, n: 5, wide: 180, high: 40 },
  { fish: 'blind', x: 3400, y: 1930, n: 8, wide: 300, high: 50 },
  { fish: 'trout', x: 2300, y: 1968, n: 4, wide: 300, high: 14 },
  { fish: 'carp', x: 5050, y: 500, n: 5, wide: 280, high: 60 },
  { fish: 'roach', x: 5350, y: 440, n: 12, wide: 240, high: 50 },
  { fish: 'pike', x: 5300, y: 600, n: 1, wide: 240, high: 20 },
  { fish: 'blind', x: 6300, y: 262, n: 5, wide: 260, high: 10 },
  { fish: 'trout', x: 6540, y: 900, n: 10, wide: 280, high: 80 },
  { fish: 'perch', x: 5200, y: 1290, n: 6, wide: 260, high: 60 },
  { fish: 'blind', x: 4450, y: 1320, n: 4, wide: 200, high: 14 },
  { fish: 'pike', x: 5600, y: 1900, n: 2, wide: 260, high: 40 },
  { fish: 'blind', x: 4500, y: 1975, n: 5, wide: 300, high: 12 },
  { fish: 'perch', x: 4680, y: 190, n: 3, wide: 70, high: 20 },
]

/** A fish as it is now. Those that see the submarine come close turn aside. */
export function* swimming(
  time: number,
  sub: { x: number; y: number },
): Generator<{
  fish: FishName
  x: number
  y: number
  left: boolean
  n: number
}> {
  for (const { fish, x: hx, y: hy, n, wide, high } of SCHOOLS) {
    if (Math.abs(hx - sub.x) > 1100 || Math.abs(hy - sub.y) > 900) continue
    const pace = (fish === 'pike' ? 9 : fish === 'carp' ? 11 : 17) / wide
    for (let k = 0; k < n; k++) {
      const s = hx + k * 7,
        lag = (k / Math.max(1, n)) * 0.9 + chance(s, 1) * 0.3,
        t =
          time * pace * (fish === 'perch' ? 0.7 + chance(s, 2) * 0.5 : 1) - lag,
        x = hx + Math.sin(t) * wide,
        y =
          hy +
          (chance(s, 3) - 0.5) * high * 1.5 +
          Math.sin(t * 2.3 + k) * high * 0.3,
        dx = x - sub.x,
        dy = y - sub.y,
        d = Math.hypot(dx, dy) || 1,
        away = Math.max(0, 1 - d / 130) * 70
      yield {
        fish,
        x: x + (dx / d) * away,
        y: y + (dy / d) * away,
        left: Math.cos(t) < 0,
        n: k,
      }
    }
  }
}

export const JELLIES = [
  ['#ffe0fa', '#c86ad0'],
  ['#d8fff8', '#4ab4c8'],
  ['#fff0c0', '#e0964a'],
  ['#e0e4ff', '#7a7ae0'],
] as const

/** Where jellyfish float: middle, number and how far around it. */
const SWARMS = [
  { x: 3250, y: 1170, n: 12, wide: 480, high: 170 },
  { x: 3650, y: 1330, n: 7, wide: 330, high: 90 },
  { x: 3500, y: 880, n: 3, wide: 40, high: 90 },
  { x: 6540, y: 880, n: 6, wide: 300, high: 110 },
] as const

/** The jellyfish of the disco dance around their place. */
const DISCO = PLACES[FINDS.findIndex(({ name }) => name === 'Quallendisco')]

export interface Jelly {
  x: number
  y: number
  r: number
  tone: number
  /** It closes and opens again. */
  shut: boolean
}

export function* floating(time: number): Generator<Jelly> {
  for (const { x, y, n, wide, high } of SWARMS)
    for (let k = 0; k < n; k++) {
      const s = x + k * 13,
        t = time * (0.5 + chance(s, 1) * 0.3) + k * 2
      yield {
        x: x + (chance(s, 2) - 0.5) * 2 * wide + Math.sin(t * 0.3) * 26,
        y: y + (chance(s, 3) - 0.5) * 2 * high + Math.sin(t) * 14,
        r: 7 + Math.floor(chance(s, 4) * 8),
        tone: Math.floor(chance(s, 5) * JELLIES.length),
        shut: Math.cos(t * 2) > 0.2,
      }
    }
  for (let k = 0; k < 6; k++) {
    const beat = time * 2 + k
    yield {
      x: DISCO.x - 90 + k * 36,
      y: DISCO.y + Math.abs(Math.sin(beat * 1.6)) * -26 + (k % 2) * 18 + 14,
      r: 10,
      tone: Math.floor(time * 2 + k) % JELLIES.length,
      shut: Math.sin(beat * 3.2) > 0,
    }
  }
}
