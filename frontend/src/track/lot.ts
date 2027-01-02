import { hash } from '../map/art'
import { M, type MapImages, type Point, type World } from '../map/map'
import { type Drive, place } from '../vehicles/drive'
import { GROUPS, groupOf } from '../vehicles/groups'
import { type Kind, type KindName, KINDS } from '../vehicles/kinds'
import type { Vehicle } from '../vehicles/parked'

/** The rows, with the names of what stands in them. A kind that is missing here gets a place, too. */
const ROWS: [title: string, names: Record<string, string>][] = [
  [
    'Kleine Räder',
    {
      bicycle: 'Fahrrad',
      postBike: 'Postrad',
      skateboard: 'Skateboard',
      skates: 'Inliner',
      scooter: 'Pizzaroller',
      kart: 'Go-Kart',
      barrow: 'Schubkarre',
      palletJack: 'Hubwagen',
    },
  ],
  [
    'Autos',
    {
      car: 'Auto',
      tiny: 'Kleinwagen',
      estate: 'Kombi',
      saloon: 'Limousine',
      cabrio: 'Cabrio',
      sport: 'Sportwagen',
      classic: 'Oldtimer',
      offroader: 'Geländewagen',
      pickup: 'Pick-up',
      van: 'Transporter',
      taxi: 'Taxi',
      taxiVan: 'Großraumtaxi',
      parcelVan: 'DHL-Wagen',
    },
  ],
  [
    'Wohnmobile',
    {
      camper: 'Campingbus',
      alcove: 'Alkoven',
      sleek: 'Teilintegriertes',
      liner: 'Großes Wohnmobil',
    },
  ],
  [
    'Anhänger',
    {
      boxTrailer: 'Kastenanhänger',
      flatTrailer: 'Pritschenanhänger',
      rampTrailer: 'Rampenanhänger',
      horseBox: 'Pferdeanhänger',
      horseCart: 'Offener Pferdewagen',
      horseVan: 'Großer Pferdeanhänger',
      smallBoatTrailer: 'Kleiner Bootsanhänger',
      largeBoatTrailer: 'Großer Bootsanhänger',
    },
  ],
  [
    'Einsatz und Dienst',
    {
      police: 'Streifenwagen',
      policeVan: 'Polizeibus',
      doctor: 'Notarztwagen',
      ambulance: 'Krankenwagen',
      fire: 'Feuerwehr',
      tow: 'Abschleppwagen',
      gritter: 'Räumfahrzeug',
      smallGritter: 'Kleiner Räumer',
      sweeper: 'Kehrmaschine',
      garbage: 'Müllwagen',
    },
  ],
  [
    'Bus und LKW',
    {
      bus: 'Linienbus',
      lorry: 'Koffer-LKW',
      dumper: 'Kipplaster',
      unit: 'Zugmaschine',
      curtain: 'Planenauflieger',
      container: 'Containerauflieger',
      tank: 'Tankauflieger',
      timber: 'Holzauflieger',
    },
  ],
  [
    'Landmaschinen',
    {
      tractor: 'Traktor',
      giant: 'Großer Traktor',
      combine: 'Mähdrescher',
      chopper: 'Feldhäcksler',
      beet: 'Rübenroder',
      telehandler: 'Teleskoplader',
      forklift: 'Gabelstapler',
      heavyForklift: 'Großer Stapler',
    },
  ],
  [
    'Für den Traktor',
    {
      tipper: 'Kipper',
      bales: 'Ballenwagen',
      wagon: 'Ladewagen',
      plough: 'Pflug',
      harrow: 'Egge',
      drill: 'Sämaschine',
      sprayer: 'Spritze',
      slurry: 'Güllefass',
      spreader: 'Miststreuer',
      mower: 'Mähwerk',
      rake: 'Schwader',
      baler: 'Ballenpresse',
    },
  ],
  [
    'Kutschen',
    {
      landau: 'Kutsche',
      prairie: 'Planwagen',
      gig: 'Einspänner',
      sleigh: 'Weihnachtsschlitten',
    },
  ],
  [
    'Hubschrauber',
    {
      policeHelicopter: 'Polizeihubschrauber',
      rescueHelicopter: 'Rettungshubschrauber',
    },
  ],
  ['Schnee und Eis', { iceskates: 'Schlittschuhe', sled: 'Holzschlitten' }],
  [
    'Boote',
    {
      pedalo: 'Tretboot',
      swan: 'Schwanenboot',
      motorboat: 'Motorboot',
      rowboat: 'Ruderboot',
      sailboat: 'Segelboot',
      dinghy: 'Schlauchboot',
    },
  ],
]
const SNOW = 'Schnee und Eis',
  BOATS = 'Boote',
  TRAILERS = 'Anhänger',
  NEW = 'Neu dabei'

/** A frame in units. */
export interface Frame {
  x: number
  y: number
  w: number
  h: number
}
export interface Place {
  name: string
  vehicle: Vehicle
}
export interface Row {
  title: string
  places: Place[]
  /** Where the title is painted on the ground. */
  sign: { x: number; y: number }
}
export interface Lot {
  world: World
  images: MapImages
  rows: Row[]
  rink: Frame
  slope: Frame
  /** Where the player comes out of the ground, and goes back. */
  hatch: { x: number; y: number }
}

type Named = [KindName, string]

/** All kinds of vehicles in their rows, whatever was added to the game. */
export function sorted(
  kinds = Object.keys(KINDS) as KindName[],
): [title: string, kinds: Named[]][] {
  const rows = ROWS.map(([title, names]): [string, Named[]] => [
      title,
      (Object.entries(names) as Named[]).filter(([kind]) =>
        kinds.includes(kind),
      ),
    ]),
    known = new Set(ROWS.flatMap(([, names]) => Object.keys(names))),
    fresh: [string, Named[]] = [NEW, []]
  for (const kind of kinds) {
    if (known.has(kind)) continue
    const { boat, size }: Kind = KINDS[kind],
      title = boat ? BOATS : size.eye ? TRAILERS : NEW,
      row = rows.find(([name]) => name === title) ?? fresh
    row[1].push([kind, GROUPS[groupOf(kind)]])
  }
  return [fresh, ...rows].filter(([, all]) => all.length)
}

/** All stand slantwise, with their front to the lane, so that one can just drive off. */
const ANGLE = Math.PI / 4,
  SLANT = Math.SQRT1_2
/** Between two vehicles, between two rows and around everything, in units. */
const GAP = 20,
  LANE = 112,
  MARGIN = 14 * M
/** The width of the car park and of everything, in metres. */
const WIDE = 92,
  W = WIDE + 28
/** How high the slope for the sled is, in metres, and how far its sides reach down. */
const HIGH = 7,
  SIDE = 6 * M

const ground = (k: Kind): Pick<Drive, 'length' | 'width'> =>
  k.flies
    ? // The reindeer stand beside the place of the sleigh, not in it.
      { length: 104, width: k.drawn ? 190 : 90 }
    : // Horses go in front of a carriage, and somebody behind a barrow.
      k.size

const make = (kind: KindName, x: number, y: number, angle: number): Vehicle => {
  const k: Kind = KINDS[kind]
  return {
    kind,
    size: k.size,
    x,
    y,
    angle,
    speed: 0,
    colour: 0,
    ...(k.flies && { home: { x, y, angle } }),
  }
}

/** How far a point is from the edge of a frame; negative is inside. */
function edgeOf({ x, y, w, h }: Frame, a: number, b: number) {
  const dx = Math.max(x - a, a - x - w),
    dy = Math.max(y - b, b - y - h)
  return dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy)
}

/** Lays out the test ground. Every call makes new vehicles, all in their places. */
export function layOut(kinds = sorted(Object.keys(KINDS) as KindName[])): Lot {
  const rows: Row[] = [],
    marks: World['marks'] = [],
    left = MARGIN + 2 * M,
    right = left + (WIDE - 4) * M,
    /** What stands in the line that is being filled, without its place up and down. */
    line: { kind: KindName; name: string; row: Row; x: number }[] = []
  let top = MARGIN + 7 * M,
    /** The line along which the axis of the last vehicle runs, and half of its width. */
    at = -Infinity,
    half = 0
  const finish = () => {
    if (!line.length) return
    const sizes = line.map(({ kind }) => ground(KINDS[kind])),
      bottom = top + Math.max(...sizes.map((s) => (s.length + s.width) * SLANT))
    line.forEach(({ kind, name, row, x }, i) => {
      const { length, width } = sizes[i],
        v = make(
          kind,
          x - (length / 2) * SLANT,
          bottom - ((length + width) / 2) * SLANT,
          ANGLE,
        )
      if (!row.places.length) row.sign = { x: x - 4 * M, y: bottom + 1.5 * M }
      row.places.push({ name, vehicle: v })
      // A white line on both sides, as long as the vehicle.
      // What flies has a circle.
      for (const side of v.home ? [] : [-1, 1]) {
        const across = side * (width / 2 + GAP / 2),
          [ax, ay] = place(v, length / 2, across),
          [bx, by] = place(v, -length / 2, across)
        marks.push([ax / M, ay / M, bx / M, by / M, 0.08, 0])
      }
    })
    top = bottom + LANE
    line.length = 0
    at = -Infinity
    half = 0
  }
  /** Where the front of the next vehicle is, if it still has room in the line. */
  const next = (kind: KindName, apart: number) => {
    const { length, width } = ground(KINDS[kind]),
      x = Math.max(
        at + (half + width / 2 + GAP) / SLANT + apart,
        left + (length + width) * SLANT,
      )
    return x + width * SLANT < right ? x : undefined
  }
  const put = (kind: KindName, name: string, row: Row, apart: number) => {
    let x = next(kind, apart)
    if (x === undefined) {
      finish()
      x = next(kind, 0)!
    }
    line.push({ kind, name, row, x })
    at = x
    half = ground(KINDS[kind]).width / 2
  }
  for (const [title, all] of kinds) {
    if (title === BOATS || title === SNOW) continue
    const row: Row = { title, places: [], sign: { x: 0, y: 0 } },
      // A short row goes on in the same line if all of it has room there, and its title.
      need = all.reduce(
        (sum, [kind]) => sum + (ground(KINDS[kind]).width + GAP) / SLANT,
        4 * M,
      )
    if (line.length && at + Math.max(need, 22 * M) > right) finish()
    all.forEach(([kind, name], i) =>
      put(kind, name, row, !i && line.length ? 9 * M : 0),
    )
    rows.push(row)
  }
  finish()

  // Beside each other the rink and the slope, then the lake.
  const end = top - LANE + 9 * M,
    rink: Frame = { x: left, y: end + 7 * M, w: 30 * M, h: 20 * M },
    slope: Frame = {
      x: left + 42 * M,
      // Heights are known for every four metres, and the top is one of them.
      y: Math.ceil((end + 6 * M) / M / 4) * 4 * M,
      w: 40 * M,
      h: 30 * M,
    },
    shore = Math.ceil((slope.y + slope.h) / M / 4) * 4 * M + 5 * M,
    H = Math.ceil((shore + 44 * M) / M / 4) * 4,
    lake: Frame = { x: -50 * M, y: shore, w: (W + 100) * M, h: 999 * M },
    tarmac: Frame = {
      x: MARGIN,
      y: MARGIN,
      w: WIDE * M,
      h: end - MARGIN,
    }
  for (const [title, all] of kinds) {
    if (title === SNOW)
      rows.push({
        title,
        sign: { x: rink.x, y: rink.y - 3.5 * M },
        places: all.map(([kind, name]) => ({
          name,
          vehicle:
            kind === 'sled'
              ? make(kind, slope.x + slope.w / 2, slope.y + 3 * M, Math.PI / 2)
              : make(kind, rink.x + 4 * M, rink.y + 4 * M, 0),
        })),
      })
    if (title === BOATS) {
      let x = left
      rows.push({
        title,
        sign: { x: left, y: shore - 4 * M },
        places: all.map(([kind, name]) => {
          const { length, width } = KINDS[kind].size,
            v = make(
              kind,
              x + width / 2,
              shore + 2 * M + length / 2,
              Math.PI / 2,
            )
          x += width + 4 * M
          return { name, vehicle: v }
        }),
      })
    }
  }

  const hatch = { x: MARGIN + 4 * M, y: MARGIN + 4 * M },
    things: World['things'] = [
      // Tippers are filled again here.
      ['earth_heap', W - 20, MARGIN / M + 4],
    ]
  for (let i = 0; i < 260; i++) {
    const kind = ['tree', 'tree', 'spruce', 'bush'][Math.floor(hash(i, 3) * 4)],
      u = hash(i, 1),
      // Around the car park, not at the lake.
      way = u * (2 * shore + W * M),
      deep = 2 * M + hash(i, 2) * (MARGIN - 6 * M),
      [x, y] =
        way < shore
          ? [deep, way]
          : way < shore + W * M
            ? [way - shore, deep]
            : [W * M - deep, way - shore - W * M]
    if (y > 2 * M && y < shore - 4 * M) things.push([kind, x / M, y / M])
  }
  const a = MARGIN / M - 2,
    b = W - a,
    c = shore / M + 1,
    fence: Point[] = [
      [a, c],
      [a, a],
      [b, a],
      [b, c],
    ],
    land = ['grass', 'sand'],
    images: MapImages = {
      land: new Uint8ClampedArray(W * H * 4),
      edges: new Uint8ClampedArray(W * H * 4),
      walks: new Uint8ClampedArray(W * H).fill(255),
      heights: new Uint8ClampedArray((W / 4 + 1) * (H / 4 + 1) * 4),
    },
    // Twenty steps for each metre from the edge
    far = (d: number) => 128 + (d / M) * 20
  for (let j = 0, i = 0; j < H; j++)
    for (let k = 0; k < W; k++, i += 4) {
      const x = (k + 0.5) * M,
        y = (j + 0.5) * M
      images.edges[i] = far(edgeOf(lake, x, y))
      images.edges[i + 1] = far(edgeOf(tarmac, x, y))
      images.edges[i + 2] = 255
    }
  for (let j = 0; j < H * 2; j++)
    if (Math.abs(j * 4 - shore) < 3 * M)
      images.land.fill(1, j * W * 2, (j + 1) * W * 2)
  for (let j = 0, i = 0; j <= H / 4; j++)
    for (let k = 0; k <= W / 4; k++, i += 4) {
      const z = heightAt(slope, k * 4 * M, j * 4 * M)
      images.heights[i] = Math.floor(z)
      images.heights[i + 1] = (z % 1) * 256
    }
  const world: World = {
    width: W,
    height: H,
    lowest: 60,
    start: { x: hatch.x / M, y: hatch.y / M + 2 },
    land,
    buildings: [],
    things,
    barriers: [['mesh', fence]],
    rails: [],
    railBridges: [],
    mainRoads: [],
    throughRoads: [],
    marks,
    streets: {},
    places: [],
    zebras: [],
    lights: [],
    drains: [],
    goals: [],
    lakes: [[0, shore / M - 1, W, H]],
    streams: [],
    pitches: [],
  }
  return { world, images, rows, rink, slope, hatch }
}

/** How high the slope is at a place, in metres: it falls to the south, and steeply at the sides. */
function heightAt({ x, y, w, h }: Frame, a: number, b: number) {
  const aside = Math.max(x - a, a - x - w, y - b, 0),
    down = Math.max(0, Math.min(1, (b - y) / h))
  return HIGH * (1 - down) * Math.max(0, 1 - aside / SIDE)
}

export const inFrame = (frame: Frame, x: number, y: number) =>
  edgeOf(frame, x, y) < 0
