import { FARMS } from '../farm/harvest'
import { doorsOf } from '../map/houses'
import { type GameMap, M } from '../map/map'
import { hasRace, RACE_AT } from '../toys/toys'
import type { RideKind } from './filter'

/** What a place is; it decides about its sign on the maps. */
export type PlaceKind =
  | 'shop'
  | 'fire'
  | 'house'
  | 'work'
  | 'farm'
  | 'hill'
  | 'bus'
  | 'sport'
  | 'nest'
  | 'post'
  | 'fir'
  | 'beer'
  | 'station'
  | 'school'
  | 'sled'
  | 'deer'
  | 'feast'
  | 'police'
  | 'rescue'
  | 'church'
  | 'market'

/** A place worth going to, in units. */
export interface Place {
  name: string
  kind: PlaceKind
  x: number
  y: number
}

/** Named on the map, but nobody would want to go there. */
const DULL = /Schalthaus/

const KINDS: [RegExp, PlaceKind][] = [
  [/^Polizeiwache/, 'police'],
  [/^(Krankenhaus|Rettungswache)/, 'rescue'],
  [/kirche$/, 'church'],
  [/^Markt /, 'market'],
  [/^Einkaufszentrum/, 'shop'],
  [/^Lindenbrauerei/, 'beer'],
  [/[Ss]chule|^Schulzentrum|^Gymnasium/, 'school'],
  [/^(Freibad|Sporthalle)/, 'sport'],
  [
    /^(Rathaus|Kreishaus|Stadthalle|Eulenturm|Kurpark|Hotel|Bibliothek|Alte Post|Nicolaihaus)/,
    'house',
  ],
]
const kindOf = (name: string): PlaceKind =>
  KINDS.find(([part]) => part.test(name))?.[1] ??
  (/^Kindergarten/.test(name)
    ? 'school'
    : /Löschgruppe|Feuerwehr/.test(name)
      ? 'fire'
      : /^Bahnhof/.test(name)
        ? 'station'
        : /^Gut /.test(name)
          ? 'farm'
          : /Haus$/.test(name)
            ? 'house'
            : 'work')

/** Things that stand for a place. Those with the same name nearby are one place. */
const THINGS: Record<string, [PlaceKind, string]> = {
  bus_stop: ['bus', 'Bushaltestelle'],
  farm_sign: ['farm', 'Milchhof'],
  patch_sign: ['farm', 'Dein Beet'],
  stork_nest: ['nest', 'Storchennest'],
  post_box: ['post', 'Briefkasten'],
  poem_board: ['work', 'Poesieweg'],
}
/** What the shops are called, by their number. */
const SHOPS: Record<number, string> = {
  1: 'Dorfladen Höltermann',
  2: 'Bäckerei Höltermann',
  3: 'Hofladen',
  4: 'Eiscafé am Markt',
  5: 'Buchhandlung am Markt',
  6: 'Blumenladen am Markt',
  7: 'Café Sonderausgabe',
  8: 'Supermarkt Riwi',
}
const PITCHES: Record<string, string> = {
  soccer: 'Fußballplatz',
  tennis: 'Tennisplätze',
}
/** So many metres apart, two of the same name are different places. */
const APART = 130

/** The points of interest of the village by name, all taken from the map. */
export function placesOf(map: GameMap): Place[] {
  const { world } = map,
    list: Place[] = [],
    add = (kind: PlaceKind, name: string, x: number, y: number) => {
      if (
        !list.some(
          (p) =>
            p.name === name && Math.hypot(p.x - x * M, p.y - y * M) < APART * M,
        )
      )
        list.push({ kind, name, x: x * M, y: y * M })
    }
  for (const b of world.buildings)
    if (b.shop)
      add(
        'shop',
        SHOPS[b.shop],
        b.x + (doorsOf(b)[0] ?? (b.w * M) / 2) / M,
        b.y + b.h + 1,
      )
  for (const b of world.buildings)
    if (b.brewery)
      add('beer', 'Brauerei', b.x + (b.door?.[0] ?? b.w / 2), b.y + b.h + 1)
    else if (b.pub)
      add(
        'beer',
        b.pub === 2 ? 'Griechisches Restaurant' : 'Kneipe',
        b.x + (b.door?.[0] ?? b.w / 2),
        b.y + b.h + 1,
      )
  for (const b of world.buildings)
    if (b.look === 'school' && b.door)
      add('school', 'Osterfeldschule', b.x + b.door[0], b.y + b.h + 1)
  for (const b of world.buildings)
    if (b.town?.kind === 'gym' && b.door)
      add('sport', 'Dreifachturnhalle', b.x + b.door[0], b.y + b.h + 1)
  for (const b of world.buildings)
    if (b.look === 'byre')
      add('farm', 'Großer Kuhstall', b.x + 2, b.y + b.h + 1)
  for (const { name, x, y } of world.places)
    if (!DULL.test(name)) add(kindOf(name), name, x, y + 1)
  for (const [kind, x, y, more] of world.things) {
    if (kind === 'summit' && Array.isArray(more)) add('hill', more[0], x, y + 1)
    else if (kind === 'bus_stop' && typeof more === 'string')
      add('bus', `Haltestelle ${more}`, x, y + 1)
    else if (THINGS[kind]) add(...THINGS[kind], x, y + 1)
  }
  // The first one has its sign on the map; the village in the tests has no farms.
  for (const [name, x, y] of FARMS.slice(1))
    if (world.things.some(([kind]) => kind === 'farm_sign'))
      add('farm', name, x, y)
  for (const [sport, x, y] of world.pitches ?? [])
    if (PITCHES[sport]) add('sport', PITCHES[sport], x, y)
  // The race is only where the Mühlbach is.
  if (hasRace(map)) add('sport', 'Bötchenrennen', RACE_AT[0], RACE_AT[1])
  if (map.advent && world.tree)
    add('fir', 'Weihnachtsbaum', world.tree[0], world.tree[1] + 2)
  const slope = map.sledSlope
  if (slope)
    add('sled', 'Rodelhang am Mühlhauser Berg', slope.x / M, slope.y / M)
  const { pizzeria, cocoaHut: hut } = map,
    kiosk = world.things.find(([kind]) => kind === 'sports_kiosk')
  if (kiosk) add('sport', 'Sportheim mit Kiosk', kiosk[1], kiosk[2] + 1)
  if (pizzeria) add('shop', 'Pizzeria', pizzeria.x / M, pizzeria.y / M + 1)
  if (hut) add('shop', 'Kakaohütte am See', hut.x / M, hut.y / M + 1)
  // Two bus stops of the same name are told apart by their street or by where they lie.
  for (const place of list) {
    const same = list.filter((p) => p.name === place.name)
    if (same.length < 2) continue
    same.sort((a, b) => a.x - b.x)
    const [first, last] = [same[0], same[same.length - 1]],
      name = place.name
    for (const p of same)
      p.name = `${name} ${p === first ? 'West' : p === last ? 'Ost' : 'Mitte'}`
  }
  return list.sort((a, b) => a.name.localeCompare(b.name, 'de'))
}

/** The signs of places and vehicles, eight by eight pixels each. */
const SIGNS: Record<
  PlaceKind | Exclude<RideKind, 'car' | 'bike'>,
  [colour: string, rows: string[]]
> = {
  feast: [
    '#d23c6a',
    [
      '#.......',
      '###.....',
      '#####...',
      '#######.',
      '#####...',
      '###.....',
      '#.......',
      '#.......',
    ],
  ],
  shop: [
    '#b8372a',
    [
      '..####..',
      '.#....#.',
      '########',
      '#.#..#.#',
      '########',
      '.#.##.#.',
      '.######.',
      '........',
    ],
  ],
  fire: [
    '#d8481e',
    [
      '...#....',
      '...##...',
      '..###.#.',
      '.#######',
      '.######.',
      '.##..##.',
      '..#..#..',
      '...##...',
    ],
  ],
  house: [
    '#7a4fa0',
    [
      '...##...',
      '..####..',
      '.######.',
      '########',
      '.######.',
      '.##..##.',
      '.##..##.',
      '........',
    ],
  ],
  work: [
    '#5a6478',
    [
      '......#.',
      '......#.',
      '#..#..#.',
      '##.##.#.',
      '#######.',
      '#.#.#.#.',
      '#######.',
      '........',
    ],
  ],
  farm: [
    '#8a5a20',
    [
      '...##...',
      '.######.',
      '########',
      '#.####.#',
      '#..##..#',
      '#..##..#',
      '#.####.#',
      '........',
    ],
  ],
  hill: [
    '#4a7a3a',
    [
      '...#....',
      '..###...',
      '..#.#.#.',
      '.#...###',
      '.#######',
      '########',
      '########',
      '........',
    ],
  ],
  taxi: [
    '#c08a10',
    [
      '...##...',
      '..####..',
      '.#....#.',
      '########',
      '########',
      '#.####.#',
      '.##..##.',
      '........',
    ],
  ],
  bus: [
    '#1f7a4a',
    [
      '.######.',
      '.#....#.',
      '.#....#.',
      '.######.',
      '.#.##.#.',
      '.######.',
      '.#....#.',
      '........',
    ],
  ],
  sport: [
    '#2f7fb0',
    [
      '..####..',
      '.##..##.',
      '#.#..#.#',
      '#..##..#',
      '#.####.#',
      '.#.##.#.',
      '..####..',
      '........',
    ],
  ],
  garbage: [
    '#c05a0c',
    [
      '..####..',
      '########',
      '........',
      '.######.',
      '.#.##.#.',
      '.#.##.#.',
      '.######.',
      '........',
    ],
  ],
  nest: [
    '#c07818',
    [
      '...##...',
      '..#.##..',
      '....#...',
      '...###..',
      '#.#####.',
      '.######.',
      '..####..',
      '........',
    ],
  ],
  post: [
    '#a87c00',
    [
      '........',
      '########',
      '##....##',
      '#.#..#.#',
      '#..##..#',
      '#......#',
      '########',
      '........',
    ],
  ],
  fir: [
    '#1f6a4a',
    [
      '...##...',
      '..####..',
      '...##...',
      '..####..',
      '.######.',
      '..####..',
      '.######.',
      '...##...',
    ],
  ],
  beer: [
    '#b8791a',
    [
      '.#####..',
      '######..',
      '.#####..',
      '.#...###',
      '.#...#.#',
      '.#...###',
      '.#...#..',
      '.#####..',
    ],
  ],
  deer: [
    '#7a5230',
    [
      '#.#..#.#',
      '.##..##.',
      '..####..',
      '.######.',
      '..####..',
      '..####..',
      '...##...',
      '........',
    ],
  ],
  sled: [
    '#3f6fb0',
    [
      '........',
      '......##',
      '#######.',
      '#######.',
      '.#...#.#',
      '.#...#.#',
      '#######.',
      '........',
    ],
  ],
  station: [
    '#a8322a',
    [
      '..####..',
      '.######.',
      '.#....#.',
      '.######.',
      '.#.##.#.',
      '.######.',
      '..#..#..',
      '.#....#.',
    ],
  ],
  school: [
    '#c2476a',
    [
      '......#.',
      '.....###',
      '....###.',
      '...###..',
      '..###...',
      '.###....',
      '.##.....',
      '#.......',
    ],
  ],
  church: [
    '#6a5a4a',
    [
      '...#....',
      '..###...',
      '...#....',
      '..###...',
      '..######',
      '.#######',
      '.###..##',
      '.###..##',
    ],
  ],
  market: [
    '#c2471f',
    [
      '........',
      '.######.',
      '########',
      '#.##.##.',
      '.#....#.',
      '.######.',
      '.#....#.',
      '.#....#.',
    ],
  ],
  police: [
    '#2458a8',
    [
      '...##...',
      '########',
      '.######.',
      '.######.',
      '.######.',
      '..####..',
      '...##...',
      '........',
    ],
  ],
  rescue: [
    '#d8321f',
    [
      '...##...',
      '...##...',
      '...##...',
      '########',
      '########',
      '...##...',
      '...##...',
      '...##...',
    ],
  ],
  service: [
    '#e87a2c',
    [
      '...#....',
      '.#.#.#..',
      '..###...',
      '#######.',
      '..###...',
      '.#.#.#..',
      '...#....',
      '........',
    ],
  ],
  cleaner: [
    '#e07a1c',
    [
      '........',
      '..#.....',
      '.###....',
      '..##....',
      '.#####..',
      '.######.',
      '.######.',
      '..####..',
    ],
  ],
  sweeper: [
    '#c8641c',
    [
      '...#....',
      '...#....',
      '...#....',
      '..###...',
      '.#####..',
      '.#.#.#..',
      '.#.#.#..',
      '........',
    ],
  ],
  craft: [
    '#d8701e',
    [
      '..####..',
      '.#######',
      '..######',
      '....##..',
      '...##...',
      '..##....',
      '.##.....',
      '........',
    ],
  ],
  tow: [
    '#5a6478',
    [
      '.##.....',
      '#..#....',
      '...#....',
      '...#....',
      '..#.....',
      '.#..#...',
      '.#..#...',
      '..##....',
    ],
  ],
  lorry: [
    '#3a6a8c',
    [
      '#####...',
      '#####...',
      '#####.##',
      '#####.#.',
      '#####.##',
      '########',
      '.##..##.',
      '........',
    ],
  ],
  carriage: [
    '#8a5230',
    [
      '......#.',
      '.....###',
      '....####',
      '#####...',
      '#####...',
      '.#..#...',
      '.#..#...',
      '........',
    ],
  ],
  boat: [
    '#2a5f9a',
    [
      '...#....',
      '...##...',
      '...###..',
      '...####.',
      '...#....',
      '########',
      '.######.',
      '..####..',
    ],
  ],
  air: [
    '#2f7fb0',
    [
      '########',
      '...##...',
      '.#####..',
      '#######.',
      '##..####',
      '#######.',
      '..#..#..',
      '.######.',
    ],
  ],
  tractor: [
    '#4a8f3a',
    [
      '.####...',
      '.#..#.#.',
      '.#..#.#.',
      '.#######',
      '########',
      '##.##.##',
      '#..#.##.',
      '.##.....',
    ],
  ],
}

const drawn = new Map<string, HTMLCanvasElement>()
/** The size of a sign in pixels. */
export const BADGE = 12

/** The sign of a place or a vehicle, white on a coloured ground. */
export function badge(
  kind: keyof typeof SIGNS,
  /** Vehicles have a white rim, so that nobody takes them for a place. */
  rim = '#4a2410',
): HTMLCanvasElement {
  let canvas = drawn.get(kind + rim)
  if (canvas) return canvas
  canvas = document.createElement('canvas')
  canvas.width = canvas.height = BADGE
  const c = canvas.getContext('2d')!,
    [colour, rows] = SIGNS[kind]
  c.fillStyle = rim
  c.fillRect(1, 0, BADGE - 2, BADGE)
  c.fillRect(0, 1, BADGE, BADGE - 2)
  c.fillStyle = colour
  c.fillRect(1, 1, BADGE - 2, BADGE - 2)
  c.fillStyle = '#fff'
  rows.forEach((row, y) =>
    [...row].forEach((dot, x) => {
      if (dot === '#') c.fillRect(x + 2, y + 2, 1, 1)
    }),
  )
  drawn.set(kind + rim, canvas)
  return canvas
}
