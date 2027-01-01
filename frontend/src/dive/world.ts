import { hash, noise } from '../map/art'

// The water below the lake, seen from the side: the lake itself and, far beyond its shores,
// the caves that lead from it under the land. One unit is a pixel of the pictures.

/** Units per metre, as on the map from above. */
export const METRE = 16
/** Where the surface of the lake is. */
export const SURFACE = 80
export const WIDE = 7200
export const DEEP = 2240
/** The submarine waits here, below its hiding place. */
export const START = { x: 3060, y: SURFACE + 16 }

/** How deep a place is, in metres. */
export const depthOf = (y: number) => Math.max(0, (y - SURFACE) / METRE)

export type RoomName =
  | 'lake'
  | 'mine'
  | 'face'
  | 'crystals'
  | 'mammoth'
  | 'ammonite'
  | 'jellies'
  | 'spring'
  | 'catfish'
  | 'village'
  | 'railway'
  | 'garden'
  | 'dripstones'
  | 'robbers'
  | 'vault'

/** A large space: an ellipse, with a level ground if `floor` says where. */
export interface Room {
  name: RoomName
  x: number
  y: number
  rx: number
  ry: number
  floor?: number
}

/** A way between two places, as wide as twice `r`. */
interface Way {
  from: readonly [x: number, y: number]
  to: readonly [x: number, y: number]
  r: number
  /** Dug by miners or for a railway: its walls are straight. */
  dug?: true
}

export const ROOMS: readonly Room[] = [
  { name: 'lake', x: 3500, y: 80, rx: 820, ry: 600, floor: 628 },
  { name: 'face', x: 1040, y: 900, rx: 240, ry: 130, floor: 984 },
  { name: 'crystals', x: 600, y: 660, rx: 430, ry: 270, floor: 850 },
  { name: 'mammoth', x: 700, y: 1500, rx: 490, ry: 270, floor: 1670 },
  { name: 'ammonite', x: 1860, y: 1470, rx: 330, ry: 190, floor: 1600 },
  { name: 'jellies', x: 3400, y: 1250, rx: 720, ry: 340, floor: 1500 },
  { name: 'spring', x: 3400, y: 1960, rx: 480, ry: 210, floor: 2110 },
  { name: 'catfish', x: 1350, y: 1950, rx: 440, ry: 200, floor: 2080 },
  { name: 'village', x: 5200, y: 560, rx: 640, ry: 320, floor: 780 },
  { name: 'garden', x: 6540, y: 960, rx: 440, ry: 280, floor: 1150 },
  { name: 'dripstones', x: 5250, y: 1340, rx: 580, ry: 290, floor: 1540 },
  { name: 'robbers', x: 5650, y: 1950, rx: 490, ry: 190, floor: 2075 },
  { name: 'vault', x: 6450, y: 1960, rx: 190, ry: 120, floor: 2040 },
]

/** The level of the rails in the galleries and in the tunnel. */
export const RAILS = {
  upper: { x0: 1420, x1: 2640, y: 512 },
  lower: { x0: 1180, x1: 2060, y: 952 },
  tunnel: { x0: 5740, x1: 7040, y: 322 },
} as const

const WAYS: readonly Way[] = [
  // To the west: the old mine, with a shaft between its two galleries
  { from: [2840, 380], to: [2600, 462], r: 62 },
  { from: [2640, 462], to: [1420, 462], r: 50, dug: true },
  { from: [1960, 462], to: [1960, 900], r: 52, dug: true },
  { from: [2060, 902], to: [1160, 902], r: 50, dug: true },
  { from: [1440, 462], to: [900, 600], r: 60 },
  { from: [1000, 980], to: [940, 1330], r: 60 },
  { from: [420, 820], to: [480, 1340], r: 64 },
  // Down from the lake, and deeper still
  { from: [3560, 560], to: [3460, 1000], r: 96 },
  { from: [3340, 1470], to: [3380, 1840], r: 80 },
  { from: [2760, 1330], to: [2120, 1450], r: 64 },
  { from: [1600, 1500], to: [1120, 1560], r: 62 },
  { from: [3000, 1970], to: [1720, 1960], r: 64 },
  { from: [800, 1680], to: [1060, 1890], r: 62 },
  // To the east
  { from: [4180, 330], to: [4680, 480], r: 70 },
  { from: [5620, 480], to: [5900, 276], r: 60 },
  { from: [5740, 272], to: [7040, 272], r: 50, dug: true },
  { from: [6560, 300], to: [6540, 740], r: 62 },
  { from: [5240, 780], to: [5200, 1120], r: 74 },
  { from: [4050, 1290], to: [4740, 1360], r: 66 },
  { from: [5760, 1300], to: [6220, 1110], r: 64 },
  { from: [5400, 1560], to: [5560, 1830], r: 66 },
  { from: [3820, 1990], to: [5230, 1960], r: 60 },
  { from: [6080, 1950], to: [6320, 1955], r: 54, dug: true },
]

/** A chamber that nobody sees from outside: its way in looks like solid rock. */
export interface Secret {
  room: Omit<Room, 'name'>
  way: Way
  /** Where a sign glows on the rock, seen only without the lamp. */
  sign: readonly [x: number, y: number]
}

export const SECRETS: readonly Secret[] = [
  {
    room: { x: 2420, y: 200, rx: 150, ry: 92, floor: 262 },
    way: { from: [2740, 222], to: [2520, 205], r: 52 },
    sign: [2752, 222],
  },
  {
    room: { x: 2350, y: 905, rx: 170, ry: 96, floor: 968 },
    way: { from: [2040, 902], to: [2230, 905], r: 52, dug: true },
    sign: [2086, 896],
  },
  {
    room: { x: 3980, y: 750, rx: 180, ry: 110, floor: 828 },
    way: { from: [3890, 1020], to: [3950, 800], r: 56 },
    sign: [3886, 1040],
  },
  {
    room: { x: 680, y: 2010, rx: 190, ry: 110, floor: 2084 },
    way: { from: [950, 1970], to: [800, 2000], r: 56 },
    sign: [944, 1962],
  },
  {
    room: { x: 4680, y: 190, rx: 170, ry: 92, floor: 250 },
    way: { from: [4890, 350], to: [4760, 205], r: 54 },
    sign: [4906, 366],
  },
  {
    room: { x: 7000, y: 1230, rx: 140, ry: 110, floor: 1304 },
    way: { from: [6900, 1060], to: [6970, 1200], r: 54 },
    sign: [6886, 1046],
  },
]

/** Iron bars before the vault, until the player has the key. */
export const GATE = { x: 6190, y: 1952 } as const
let locked = true
export const isLocked = () => locked
export const lock = (on: boolean) => void (locked = on)

/** Rock that stands in the water: thick lines, as ledges and pillars. */
const ROCKS: readonly Way[] = [
  // The ledge on which the old sailing boat lies
  { from: [2660, 330], to: [2930, 330], r: 26 },
  { from: [4130, 250], to: [4020, 264], r: 16 },
  // Pillars, and a shelf in the hall of the jellyfish
  { from: [3160, 1380], to: [3130, 1540], r: 34 },
  { from: [3760, 900], to: [3740, 1040], r: 30 },
  { from: [4960, 1060], to: [4980, 1190], r: 20 },
  { from: [5400, 1060], to: [5390, 1170], r: 17 },
  { from: [5080, 1430], to: [5070, 1580], r: 24 },
  { from: [5560, 1450], to: [5570, 1580], r: 19 },
]

/** Further away than this from any wall it does not matter how far. */
const FAR = 90

function toLine(x: number, y: number, { from, to }: Way) {
  const [ax, ay] = from,
    dx = to[0] - ax,
    dy = to[1] - ay,
    t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)),
    )
  return Math.hypot(x - ax - t * dx, y - ay - t * dy)
}

/** How far inside an ellipse, about; negative outside. */
function inRoom(
  x: number,
  y: number,
  { x: cx, y: cy, rx, ry, floor }: Omit<Room, 'name'>,
) {
  const u = (x - cx) / rx,
    v = (y - cy) / ry,
    k = Math.hypot(u, v)
  // Divided by how fast it grows, which makes a length of it.
  const inside =
    k < 0.01 ? ry : ((1 - k) * k) / Math.hypot(u / rx, v / ry) || ry
  return floor === undefined ? inside : Math.min(inside, floor - y)
}

/** The spaces that reach into a part of the world; all others are only rock there. */
export interface Part {
  rooms: readonly Room[]
  ways: readonly Way[]
  rocks: readonly Way[]
  secrets: readonly Secret[]
}
const ALL: Part = {
  rooms: ROOMS,
  ways: WAYS,
  rocks: ROCKS,
  secrets: SECRETS,
}

const meets = (
  { from, to, r }: Way,
  x: number,
  y: number,
  w: number,
  h: number,
) =>
  Math.min(from[0], to[0]) - r - FAR < x + w &&
  Math.max(from[0], to[0]) + r + FAR > x &&
  Math.min(from[1], to[1]) - r - FAR < y + h &&
  Math.max(from[1], to[1]) + r + FAR > y

export function partOf(x: number, y: number, w: number, h: number): Part {
  const near = (o: Omit<Room, 'name'>) =>
    o.x - o.rx - FAR < x + w &&
    o.x + o.rx + FAR > x &&
    o.y - o.ry - FAR < y + h &&
    o.y + o.ry + FAR > y
  return {
    rooms: ROOMS.filter(near),
    ways: WAYS.filter((o) => meets(o, x, y, w, h)),
    rocks: ROCKS.filter((o) => meets(o, x, y, w, h)),
    secrets: SECRETS.filter((o) => near(o.room) || meets(o.way, x, y, w, h)),
  }
}

/** The same without the secret chambers, as it looks from outside. */
export const plain = (part: Part): Part => ({ ...part, secrets: [] })

/** The height of the land beside the lake. */
export const landAt = (x: number) =>
  Math.round(
    SURFACE - 10 - Math.min(22, Math.max(0, Math.abs(x - 3500) - 800) * 0.14),
  )

/**
 * How far from the rock a place in the water is, in units; negative inside the rock.
 * It is exact enough near the walls, and never more than `FAR`.
 */
export function room(x: number, y: number, part: Part = ALL): number {
  let wide = -FAR,
    dug = -FAR
  for (const one of part.rooms) wide = Math.max(wide, inRoom(x, y, one))
  for (const way of part.ways) {
    const d = way.r - toLine(x, y, way)
    if (way.dug) dug = Math.max(dug, d)
    else wide = Math.max(wide, d)
  }
  for (const { room, way } of part.secrets)
    wide = Math.max(wide, inRoom(x, y, room), way.r - toLine(x, y, way))
  for (const rock of part.rocks)
    wide = Math.min(wide, toLine(x, y, rock) - rock.r)
  if (wide > -FAR)
    wide += (noise(x, y, 37, 71) - 0.5) * 20 + (noise(x, y, 11, 72) - 0.5) * 6
  if (dug > -FAR) dug += (noise(x, y, 9, 73) - 0.5) * 3
  return Math.max(-FAR, Math.min(FAR, Math.max(wide, dug)))
}

/** The same for whoever steers: the gate of the vault is shut until there is a key. */
export const water = (x: number, y: number) =>
  locked && Math.abs(y - GATE.y) < 90
    ? Math.min(room(x, y), Math.abs(x - GATE.x) - 4)
    : room(x, y)

/** The secret chamber at a place, or -1. */
export const secretAt = (x: number, y: number) =>
  SECRETS.findIndex(
    ({ room: o, way }) =>
      inRoom(x, y, o) > -16 || way.r + 12 - toLine(x, y, way) > 0,
  )

/** The first rock below a place, or above it if `way` is -1. */
export function ground(x: number, y: number, way: 1 | -1 = 1): number {
  let at = y
  for (let n = 0; n < 400 && at > 0 && at < DEEP; n++) {
    const free = room(x, at)
    if (free < 0.5) break
    at += way * Math.max(1, free * 0.5)
  }
  return Math.round(at)
}

/** Where a house `half` as wide to each side stands without a gap below it. */
export function level({ x, y }: { x: number; y: number }, half: number) {
  let low = y
  for (let u = x - half; u <= x + half; u += 8)
    low = Math.max(low, Math.min(ground(u, y - 40), y + 20))
  return low
}

/** What can be entered in the log. */
export interface Find {
  name: string
  /** Shown in the log once it was found. */
  text: string
  /** Shown until then. */
  hint: string
  x: number
  /** From here down to the ground, where it lies. */
  y: number
  /** It does not stand on the ground. */
  floats?: true
  /** It is small, so the arm has to fetch it. */
  small?: true
  /** It lies in a secret chamber. */
  secret?: true
}

/** The number of the key among the finds, and of what it opens the way to. */
export const KEY = 16

/** The order is that of the numbers in saved games: add new ones at the end. */
export const FINDS: readonly Find[] = [
  {
    name: 'Schatztruhe',
    text: 'Lag neben dem alten Segelboot, voller Münzen.',
    hint: 'Auf einem Felsen im See, neben einem Segelboot',
    x: 2916,
    y: 250,
    small: true,
  },
  {
    name: 'Traktor',
    text: 'Da hat wohl jemand an der Rampe nicht gebremst.',
    hint: 'Ganz unten im See',
    x: 3250,
    y: 560,
  },
  {
    name: 'Versunkene Mühle',
    text: 'Ihr Rad dreht sich noch, und oben brennt Licht.',
    hint: 'In einem Dorf im Osten, das keiner mehr kennt',
    x: 5330,
    y: 640,
  },
  {
    name: 'Dampflok',
    text: 'Sie fuhr in den Tunnel und kam nie wieder heraus.',
    hint: 'In einem Tunnel weit im Osten',
    x: 6230,
    y: 272,
  },
  {
    name: 'Kohlenlore',
    text: 'Noch voll beladen, seit das Wasser kam.',
    hint: 'Im alten Stollen im Westen',
    x: 1690,
    y: 462,
  },
  {
    name: 'Grubenlampe',
    text: 'Sie brennt sogar unter Wasser.',
    hint: 'Wo die Bergleute zuletzt gegraben haben',
    x: 1130,
    y: 920,
    small: true,
  },
  {
    name: 'Blauer Kristall',
    text: 'Er leuchtet von selbst und summt ganz leise.',
    hint: 'In der Höhle hinter dem Stollen',
    x: 690,
    y: 760,
    small: true,
  },
  {
    name: 'Mammut',
    text: 'Aus der Eiszeit, mit prächtigen Stoßzähnen.',
    hint: 'Tief unten im Westen',
    x: 640,
    y: 1560,
  },
  {
    name: 'Riesenammonit',
    text: 'Vor 80 Millionen Jahren war hier überall Meer.',
    hint: 'In einer Wand zwischen Westen und Mitte',
    x: 1860,
    y: 1520,
  },
  {
    name: 'Quallenkönigin',
    text: 'So groß wie das U-Boot und ganz friedlich.',
    hint: 'In der großen Halle unter dem See',
    x: 3600,
    y: 1230,
    floats: true,
  },
  {
    name: 'Der alte Wels',
    text: 'Er war schon immer da.',
    hint: 'In einer Höhle tief im Südwesten',
    x: 1330,
    y: 1970,
    floats: true,
  },
  {
    name: 'Warme Quelle',
    text: 'Der tiefste Punkt. Hier kommt warmes Wasser aus der Erde.',
    hint: 'Tiefer geht es nicht',
    x: 3420,
    y: 2040,
  },
  {
    name: 'Perle',
    text: 'Die Riesenmuschel hat sie gern hergegeben.',
    hint: 'Zwischen Tropfsteinen im Osten',
    x: 5290,
    y: 1480,
    small: true,
  },
  {
    name: 'Räuberkasse',
    text: 'Der Räuber konnte offenbar tauchen.',
    hint: 'Tief im Südosten',
    x: 5860,
    y: 2000,
    small: true,
  },
  {
    name: 'Flaschenpost',
    text: '„Wer das liest, schuldet mir ein Eis.“',
    hint: 'In einem leuchtenden Garten weit im Osten',
    x: 6700,
    y: 1080,
    small: true,
  },
  {
    name: 'Gartenzwerg',
    text: 'Er angelt hier unten. Gebissen hat noch nichts.',
    hint: 'Geheim: Die Wand des Sees ist nicht überall fest',
    x: 2400,
    y: 200,
    small: true,
    secret: true,
  },
  {
    name: 'Rostiger Schlüssel',
    text: 'Er passt zu einem großen alten Schloss. Nur wo?',
    hint: 'Geheim: Der untere Stollen hört nur scheinbar auf',
    x: 2390,
    y: 905,
    small: true,
    secret: true,
  },
  {
    name: 'Badewanne',
    text: 'Mit Ente. Wie die wohl hierher gekommen ist?',
    hint: 'Geheim: Über der Halle der Quallen ist noch etwas',
    x: 4060,
    y: 750,
    secret: true,
  },
  {
    name: 'Quallendisco',
    text: 'Hier wird jede Nacht getanzt.',
    hint: 'Geheim: Hinter dem alten Wels blinkt es',
    x: 660,
    y: 1990,
    floats: true,
    secret: true,
  },
  {
    name: 'Taucherglocke',
    text: 'Damit war schon vor 200 Jahren jemand hier unten.',
    hint: 'Geheim: Hoch über den Dächern im Dorf',
    x: 4660,
    y: 190,
    secret: true,
  },
  {
    name: 'Versteinertes Ei',
    text: 'Ziemlich groß. Hat es gerade geklopft?',
    hint: 'Geheim: Am Rand des leuchtenden Gartens',
    x: 7000,
    y: 1230,
    small: true,
    secret: true,
  },
  {
    name: 'Goldene Krone',
    text: 'Das also hat der Räuber so gut weggeschlossen!',
    hint: 'Hinter einem Gitter im Südosten, für das ein Schlüssel fehlt',
    x: 6490,
    y: 1960,
    small: true,
  },
]

/** Air comes out of the ground here and fills the tanks. */
export const VENTS: readonly { x: number; y: number }[] = [
  { x: 3700, y: 560 },
  { x: 2240, y: 480 },
  { x: 870, y: 920 },
  { x: 260, y: 760 },
  { x: 900, y: 1600 },
  { x: 1700, y: 1540 },
  { x: 3000, y: 1420 },
  { x: 3420, y: 2040 },
  { x: 1560, y: 2000 },
  { x: 4920, y: 700 },
  { x: 6900, y: 290 },
  { x: 6400, y: 1080 },
  { x: 5480, y: 1480 },
  { x: 5480, y: 2000 },
].map(({ x, y }) => ({ x, y: ground(x, y) }))

/** Where each find is: on the ground below its place, unless it floats. */
export const PLACES: readonly { x: number; y: number }[] = FINDS.map(
  ({ x, y, floats }) => ({ x, y: floats ? y : ground(x, y) }),
)

/** How much of the sky is above: 1 in the lake, 0 in the caves. */
export function skyAbove(x: number, y: number) {
  const aside = Math.max(0, Math.abs(x - 3500) - 560) / 320,
    down = Math.max(0, y - 560) / 420
  return Math.max(0, 1 - Math.hypot(aside, down))
}

/** The name of the large space at a place, if there is one. */
export const roomAt = (x: number, y: number) =>
  ROOMS.find((o) => ((x - o.x) / o.rx) ** 2 + ((y - o.y) / o.ry) ** 2 < 1.05)

/** A number between 0 and 1 that is always the same for the same place. */
export const chance = (x: number, y: number, s = 0) => hash(x, y, 500 + s)
