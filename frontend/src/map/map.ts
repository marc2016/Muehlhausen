import type { Cast } from './cast'
import { LONGEST, mannerOf, Shade } from './shade'
import { shadeOfBuilding, shadeOfFence } from './bulk'
import { furnish } from './roofs'
import { breweryFront } from './breweryArt'
import { pubFront } from './pubArt'
import { tavernaFront } from './tavernaArt'
import type { Use } from './interior'
import { below, deck, pillar, type Span, spans } from './viaduct'
import { isTurned, LENGTH, type Seat, seatsOf } from './bench'
import { turnedBench } from './benchArt'
import { type PlaySeat, playSeats } from './playing'
import { covers, type Place, seatsAt } from '../camp/camp'
import type { Rect } from '../feasts/sites'
import { grow, hedge, type Piece } from './hedges'
import { between, bytesOf, pixelOf, type Surface, surfaceOf } from './squares'
import {
  build,
  drawWall,
  isWall,
  join,
  straighten,
  type WallPiece,
} from './walls'
import { UNNA } from './villages'
import { FIRE_LIGHTS, fireHouse, forecourt, GATE, inBay } from './firehouse'
import {
  beforeGate,
  byreFloor,
  byreGate,
  byreLights,
  type ByrePlace,
  cowHall,
  inByre,
} from './byre'
import { ageOf, wornFlat, wornGable, wornWall } from './wear'
import { inShed, machineShed, SHED_LIGHTS, shedFloor } from './machineshed'
import { painted, schoolHouse, schoolLights } from '../school/front'
import { kitaHouse, kitaLights, track } from './kindergarten'
import { PARISH_LIGHTS, parishHouse } from './parish'
import { mallHouse, mallLights, type MallLook } from './mall'
import { marketHouse, type MarketLook, marketLights } from './market'
import { TOWN_THINGS, townHouse, townLights, type TownLook } from './town'
import { regrown } from '../marks/look'
import type { Stage } from '../marks/marks'
import type { Lamp } from './darkness'
import { isPine, treeAt } from './flora'
import { Gardens } from './garden'
import { pool, poolAt, trampoline } from './gardenArt'
import {
  CLINKER,
  clinkerAt,
  type Island,
  onIsland,
  SNOWY_CLINKER,
} from './islands'
import { DECOR } from './decor'
import {
  type Chain,
  chain,
  chainOf,
  festiveLamp,
  litBush,
  litPlanter,
} from './festive'
import { FARM, type FarmLook, farmBuilding } from './farm'
import {
  estateBuilding,
  type Hall,
  hallLights,
  type HallLook,
  ofEstate,
} from './halls'
import { species } from './foliage'
import { reduce } from './reduce'
import {
  wintry,
  mk,
  raw,
  put,
  half,
  R,
  hash,
  noise,
  rgb,
  line,
  disc,
  outline,
  SEASONS,
  streetLamp,
  tree,
  christmasTree,
  litFir,
  bush,
  wall,
  win,
  giebel,
  auto,
  LACK,
  type Canvas,
  type Ctx,
  type Rgb,
  type SeasonName,
} from './art'
import {
  TILES,
  doorsOf,
  hasGate,
  festiveGlow,
  type Glow,
  glowsOf,
  heightOf,
  house,
  type Roof,
  roofOf,
  shedFrame,
  panels,
  barrier,
  goalCorners,
  goalFrame,
  PROPS,
  streetSign,
  summit,
  directionSign,
  trafficLight,
  windowsOf,
} from './houses'
import type { Role } from './guards'
import { iceAt, plankAt, posts, rampAt, SHORE } from './lake'
import { earthAt, REACH, SITE } from './site'
import { STOWED, stowed, stowedAt } from './stowed'
import {
  canopy,
  CANOPY_LIGHTS,
  nameplate,
  platformAt,
  platformRoof,
  STATION,
  STATION_WINDOWS,
  stationHouse,
  stationSign,
} from './station'
import {} from './stationThings'
import { inside, lampsOf, stairs, type Underpass, wallsOf } from './underpass'
import { Marked } from './marked'
import {
  type Notice,
  posterPlaces,
  postersIn,
  readable,
  withPoster,
} from './posters'
import { fineSign, fineSigns } from './finesigns'
import { type Lit, litAt, same } from './lights'
import { SIGNS } from './signs'
import { type Tunnel, tunnelsOf } from './tunnel'
import { CHANGING_LIGHTS, changingRooms, clubFront, MAST } from './sports'
import { donkeyFountain, inBasin, rosette } from './donkeyFountain'
import { FLOW, FLOWS, fountain } from './fountain'
import { BEAT, BEATS, spring, UP } from './springs'
import { FENCES, FLASHING, LARGE, WORKS } from './works'
import { inTheWay, type MarketStall, type Trading } from './weekly'
import { YARD } from './yards'
import type { HighwayPlan } from '../vehicles/highway'
import { TOILET_LIGHTS, toiletHouse } from './restareas'
import { winterLamp, wound } from './winterArt'
import {
  type Box as Ground,
  decorate,
  DECORATIONS,
  inTime,
  shinesOf,
  solidsOf,
  turnOf,
} from './winterDecor'
import { isMovable } from '../vehicles/wares'
// Draws the map from land.png, edges.png and world.json with the art of the drafts.
// One metre is eight units of two pixels. The ground is drawn in chunks when they come into view.
/** Units per metre. */
export const M = 8
/** Half the width and the depth of what stops the player, in metres. */
/** The stalls of the weekly market, and the shelf each sells from. */
const STALLS: Record<string, MarketStall['shelf'] | undefined> = {
  stall_fruit: 'harvest',
  stall_flowers: 'flowers',
}
/** So far they reach to each side and back, in metres. */
const STALL = TOWN_THINGS.stall_fruit.solid

const SOLID: Record<string, [aside: number, deep: number]> = {
  car: [1.9, 3.6],
  table: [1.6, 1.2],
  trampoline: [2, 1.6],
  garden_shed: [2, 2],
  woodpile: [1.8, 1],
  laundry: [2.4, 0.5],
  swing: [2.2, 0.8],
  place_sign: [2.8, 0.5],
  pool: [2.7, 2.6],
  pool_square: [2.1, 6],
  cabinet: [1.1, 0.6],
  mine_cart: [1.2, 0.9],
  pillar: [1.6, 1.4],
  solar_panel: [3, 1.6],
  communication_tower: [1.4, 1.2],
  bins: [2, 0.6],
  bin_shed: [2, 0.8],
  bins_three: [1.5, 0.6],
  bins_two: [1, 0.6],
  pond: [2.2, 1.8],
  garden_bench: [1.4, 0.6],
  canopy_swing: [2, 1.2],
  fire_bowl: [0.9, 0.7],
  bench: [1.8, 0.6],
  wooden_shelter: [2.8, 1],
  village_board: [2.6, 0.5],
  crates: [2, 1.2],
  barrels: [2.6, 1],
  barrel_table: [0.8, 0.7],
  beer_table: [2.1, 1.6],
  taverna_table: [2.1, 1.2],
  taverna_parasol: [2.1, 1.2],
  taverna_olive: [0.8, 0.8],
  shop_board: [0.8, 0.6],
  feed_silo: [1.4, 1.4],
  calf_hutch: [1, 1.2],
  water_tank: [1.2, 1],
  milk_cans: [1, 0.6],
  pallets: [1.4, 1],
  kennel: [1.2, 1],
  hen_house: [5.6, 1.6],
  hen_perch: [2.6, 0.8],
  hen_feeder: [0.6, 0.5],
  hen_water: [0.6, 0.5],
  trough: [1.8, 0.8],
  hay_rack: [1.8, 1],
  beacon: [0.6, 0.6],
  pipes: [2, 1.2],
  police_barrier: [2.2, 0.8],
  digger: [2.6, 3],
  loader: [3.6, 3],
  police_along: [2.7, 2],
  police_across: [1.2, 5],
  sand_heap: [3.4, 1.6],
  earth_heap: [2.7, 1.2],
  site_office: [3.9, 1.6],
  site_board: [7, 0.6],
  shell_house: [7.8, 8],
  scaffold_house: [8.6, 9],
  foundation: [6.8, 7],
  crane: [2.2, 1.8],
  loo: [1.1, 1.2],
  mixer: [1.4, 1],
  bricks: [1.6, 1],
  boat_hut: [4.4, 3],
  lake_board: [3.2, 0.5],
  slip_sign: [2.8, 0.5],
  beach_chair: [1.2, 1],
  station_sign: [3.2, 0.4],
  luggage_cart: [1.6, 0.8],
  buffer_stop: [1, 2.6],
  fallen_tree: [5, 1.6],
  fallen_tree_down: [0.9, 9],
  pizza_table: [2, 1],
}
/** One walks through these. */
const SOFT = new Set([
  'reeds',
  'bush',
  'flowerbed',
  'vegetables',
  'hydrangea',
  'spring',
  'iris',
  'butterbur',
  'fern',
  'planter',
  'gnome',
  'windmill',
  'lantern',
  'rose_arch',
  'hammock',
  'station_canopy',
  'hen_gate',
])
/** Buildings are looked up by strips of the map of this width, in units. */
const STRIP = 256
/** All patterns of the ground repeat after so many pixels. */
const PATTERNS = 95_760
/** Asphalt and the slabs of pavements without snow. */
export const ASPHALT = ['#67656d', '#6f6d75', '#eeeae0', '#5a5861', '#7b7982']
export const SLABS = ['#b7b2a8', '#c5c0b6', '#98938a']
/** Asphalt of pavements, paler than the street. */
export const TAR = ['#85828a', '#918e95', '#79767e']
/** Which tone of the slabs a pixel of the art has: laid in rows, with dark joints. */
export function slabAt(X: number, Y: number) {
  const row = Math.floor(Y / 9),
    u = X + (row & 1) * 5
  return Y % 9 === 0 || u % 10 === 0 || hash(X, Y, 4) < 0.04
    ? 2
    : hash((u / 10) | 0, row, 8) < 0.4
      ? 1
      : 0
}

/** The width and height of one piece of ground in units. */
export const CHUNK = 128
/** The railway is sorted into squares of this size. */
const RAILS = 128
/** So many milliseconds the looks of a thing are remembered in the furthest view. */
const KEPT = 1000
/** So many things at most. */
const MANY = 3000
/** Nothing that changes by itself is higher than this, in units. */
const HIGHEST = 400
/** The sides of the squares in which `covers` looks for things, in units. */
const CELL = 256
/** What a traffic light shows now: 0 is red, 1 red and yellow, 2 green, 3 yellow. */
export function lightOf(number: number) {
  // Twenty seconds for both directions; in between all wait.
  const t = (performance.now() / 1000 + number * 10) % 20
  return t < 1 ? 1 : t < 7 ? 2 : t < 8.5 ? 3 : 0
}

/** Ground without grass, on which no banks are drawn. */
const BARE = new Set([
  'yard',
  'concrete',
  'gravel',
  'sand',
  'pitch',
  'soil',
  'paving',
  'cobbles',
  'forecourt',
  'barn',
])
/** What people have laid with a straight edge. */
const STRAIGHT = new Set(['paving', 'cobbles', 'forecourt', 'barn'])

/** How bright a slope is that rises by so much to the east and to the south over 16 metres. */
export const slope = (across: number, down: number) =>
  1 + Math.max(-0.32, Math.min(0.22, (across * 0.6 + down) * 0.22))

/** So near to a street, in metres, one is on it. */
const STREET_NEAR = 9
/** The streets are looked up by squares with this side, in metres. */
const LANES = 32
type Lane = [name: string, ax: number, ay: number, bx: number, by: number]
const laneKey = (x: number, y: number) =>
  Math.floor(y / LANES) * 4096 + Math.floor(x / LANES)

/** An x and a y in metres. */
export type Point = [number, number]
/** From x to x. In the town also from y to y, and there it carries all tracks in between. */
export type RailBridge = [a: number, b: number, north?: number, south?: number]
/**
 * A thing on the map: kind and position, for street signs the names, and for
 * traffic lights a number: lights with different numbers take turns.
 */
export type Thing = [string, number, number, (string[] | string | number)?]

/** A goal: the middle of its line in metres and the direction out of the pitch. */
export type Goal = [x: number, y: number, u: number, v: number]

/** A street ends here: the middle, the direction out of the map, and half of its width. */
export type Closure = [x: number, y: number, u: number, v: number, half: number]

export interface Building {
  x: number
  y: number
  w: number
  h: number
  form: string
  wall: string
  /** Somebody in the village has painted it anew. */
  painted?: true
  /** What the front is made of above the ground floor, if it is not `wall`. */
  upper?: string
  /** What the gable above the eaves is made of, if it is not the wall below. */
  gable?: string
  /** The colour of a balcony on the first floor. */
  balcony?: string
  roof: string
  shape: string
  ridge: string
  floors: number
  doors?: number
  /** Where the doors are, in metres from the left, if not in the usual place. */
  door?: number[]
  wing?: number
  /** The street is behind the building; the side that one sees faces the garden. */
  back?: number
  /**
   * A shop is in here: 1 is the village shop, 2 the bakery in Uelzen, 3 the farm shop. At the
   * market place of Unna, 4 is the ice cream parlour, 5 the bookshop, 6 the florist and 7 the
   * large restaurant.
   */
  shop?: number
  /** Pizza is sold at the door, and brought from here. */
  pizzeria?: number
  /** One can brew beer in here. */
  brewery?: number
  pub?: number
  solar?: number
  /**
   * A garage stands right in front of this one and hides its wall. The map
   * works this out itself; it is not in world.json.
   */
  rear?: boolean
  /** What it is on the farm or the estate, if it does not look like others of its form. */
  look?:
    | FarmLook
    | HallLook
    | 'station'
    | 'school'
    | 'fire'
    | 'kita'
    | 'parish'
    | 'shed'
    | 'byre'
    | 'toilets'
    | 'town'
    | 'mall'
    | 'market'
    | 'club'
    | 'changing'
  /** The corners of the run around a hen house, and where grain is strewn in it. */
  run?: Point[]
  grain?: Point
  /** What a well-known building of the town shows. */
  town?: TownLook
  /** Which piece of the shopping centre of Unna this is. */
  mall?: MallLook
  /** Which piece of the supermarket at the Ostring this is. */
  market?: MarketLook
  /** The front and the roof of a hall on the industrial estate. */
  hall?: Hall
}

/** Concrete with streaks and the seams of its boards, `m` below its upper edge. */
const concrete = (x: number, m: number, n: number) => {
  const k = hash(x * 2, m * 2, 32)
  return m % 8 === 7.5 || (x * 2) % 96 === 0
    ? '#85837c'
    : hash(Math.floor(x / 2), 7, 32) < 0.16 && m < n * 0.7
      ? '#96948c'
      : k < 0.1
        ? '#9b9991'
        : k > 0.93
          ? '#bcbab2'
          : '#aba9a1'
}
const stripe = (d: number) => (Math.floor(d / 4) % 2 ? '#c8372d' : '#f2f0ea')

/** Is a broken lamp at `x` dark at this moment? */
const flickers = (x: number, time: number) =>
  hash(Math.floor(time / 4), x, 3) < 0.45
    ? hash(Math.floor(time * 11), x, 5) < 0.55
    : hash(Math.floor(time / 4), x, 4) < 0.35

/** A station with its hall: those of the villages, and the one of the town. */
export const isStation = ({ look, town }: Building) =>
  look === 'station' || !!town?.sign?.startsWith('BAHNHOF')

/** Homes, the shop, the stable of the cows, the stations and the barns have rooms. */
const canEnter = (b: Building) => {
  const { form, look, wing, pizzeria, door, town } = b
  return (
    (form === 'haus' && !pizzeria && !look) ||
    look === 'cows' ||
    isStation(b) ||
    look === 'fire' ||
    look === 'club' ||
    look === 'changing' ||
    b.market?.part === 'hall' ||
    look === 'parish' ||
    (look === 'school' && !!door) ||
    (town?.kind === 'gym' && !!door) ||
    (form === 'scheune' && !look && !wing)
  )
}

/** The named buildings that are open, and what they are for. */
const OPEN: [RegExp, Use][] = [
  [/^Löschgruppe/, 'fire'],
  [/^Philipp-Nicolai-Haus/, 'parish'],
]

/** What build_map.py writes to world.json. All positions are in metres. */
export interface World {
  /** So many metres of the map lie left of its origin; the places there have an x below zero. */
  west?: number
  width: number
  height: number
  lowest: number
  start: { x: number; y: number }
  /** Where the first car stands, beside the start. */
  car?: { x: number; y: number }
  /** Where the Christmas tree stands in its season. */
  tree?: Point
  land: string[]
  buildings: Building[]
  things: Thing[]
  /** Animals with a place of their own, such as those on the farm. */
  animals?: [string, number, number][]
  /** The power lines from mast to mast; where the third number is 0 stands none. */
  power?: [x: number, y: number, mast: number][][]
  barriers: [string, Point[]][]
  /** Where streets are closed near the rim of the map, see `Closure`. */
  closures?: Closure[]
  /** What stands at the closed streets. */
  works?: Thing[]
  /** Who stands there. */
  guards?: [Role, number, number][]
  /** The two through tracks, those of the loops around the villages, then sidings. */
  rails: Point[][]
  /**
   * Closed ways on them, whose end leads to their start: the small one around
   * Mühlhausen, and the large one by way of Uelzen, clockwise and the other way.
   */
  loops?: Point[][]
  /** The ways from Hamm to the east end of the main line, and from there to Hamm. */
  through?: Point[][]
  railBridges: RailBridge[]
  /** Tunnels to platforms, each below one of these bridges. */
  underpasses?: Underpass[]
  /** The way of the train between Unna and Mühlhausen, there and back. It turns round at both ends. */
  shuttle?: Point[][]
  /** The middle of its track from end to end, its side of it and its depth. */
  platforms?: [
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    side: number,
    depth: number,
    /** 1 if a track runs along both of its sides. */
    island?: number,
  ][]
  /**
   * Gates of level crossings: the post, the way (1 east, -1 west, 2 south), the length
   * and the middle of the crossing.
   */
  gates?: [
    x: number,
    y: number,
    way: number,
    long: number,
    cx: number,
    cy: number,
  ][]
  /** The carriageways of the motorway on the ground, with half of their width. */
  motorway?: [number, Point[]][]
  /** What drives on it and stands at its rest areas, see `Highway`. */
  highway?: HighwayPlan
  /** The northern and the southern carriageway of each viaduct, from west to east. */
  viaducts?: [Point[], Point[]][]
  mainRoads: Point[][]
  throughRoads: Point[][]
  /** The tracks without a name, which lead through the fields. */
  fieldWays?: Point[][]
  /** Country roads with a white line along each edge and none in the middle. */
  edged?: Point[][]
  /** Streets with pavements of asphalt: metres from the middle to their outer edge, and the line. */
  tarred?: [number, Point[]][]
  /** Traffic islands with beds and a passage between them. */
  islands?: Island[]
  /** Squares whose paving has a pattern: boxes in metres. */
  plazas?: [number, number, number, number][]
  /** White lines: from, to, half the width, and the length of a dash or 0. */
  marks?: [number, number, number, number, number, number][]
  streets: Record<string, Point[][]>
  /** Flower beds in parks: a line in metres and half of their width. */
  beds?: [ax: number, ay: number, bx: number, by: number, r: number][]
  /** Streets that are driven only from their first point to their last. */
  oneWays?: Point[][]
  /** The pieces of large streets with three lanes, all in the same direction. */
  threeLanes?: Point[][]
  /** Streets below the ground: the line from the entrance to the exit, half the width, and
   * how far from its ends nobody can walk above it, in metres. */
  tunnels?: { name: string; line: Point[]; half: number; lid: number }[]
  /** Buildings with a name, such as the fire station; the point is below their front. */
  places: { name: string; x: number; y: number }[]
  /** The sixth number is 1 where it belongs to traffic lights and has no stripes. */
  zebras: number[][]
  lights: number[][]
  drains: number[][]
  /** The round covers in the streets. */
  manholes?: number[][]
  goals: Goal[]
  /** A frame around each lake in metres, from the left and top to the right and bottom. */
  lakes?: [number, number, number, number][]
  /** The left, the top, the width and the height of each part of a jetty in metres. */
  jetties?: [number, number, number, number][]
  /** The same of the ramps on which boats are let into the water. */
  slipways?: [number, number, number, number][]
  /** Half of the width in metres and the line in the direction of the water. */
  streams: [number, Point[]][]
  pitches: [string, number, number, number, number, number, number][]
  /** Lines between parking bays, from the northern to the southern end in metres. */
  bays?: [x: number, y0: number, x: number, y1: number][]
}

/** The pixels of the map's pictures: one byte each for `land` and `walks`, else four. */
export interface MapImages {
  land: Uint8ClampedArray
  edges: Uint8ClampedArray
  walks: Uint8ClampedArray
  heights: Uint8ClampedArray
}
/** What a field looks like in winter without snow: young grain, or bare earth. */
export const fallow = (crop: string) =>
  crop === 'wheat'
    ? ['#7f9a4a', '#93ad58', '#6a5a3c']
    : ['#84684a', '#957858', '#6b5238']

export const CROPS: Record<string, string[]> = {
  wheat: ['#dcb045', '#efcb62', '#b88a30'],
  maize: ['#4f8f36', '#78b548', '#39702c'],
  beet: ['#8d6340', '#5da544', '#734d30'],
  furrow: ['#96673f', '#aa7b4e', '#7b5133'],
}
/** What stands on the map: a thing, a building or one piece of a fence. */
type Placed = { base: number; frame?: Frame } & (
  | { t: Thing }
  | { b: Building; i: number }
  | { f: [string, number, number, number, number] }
  | { hedge: Piece }
  | { wall: WallPiece }
  | { goal: Goal }
  | { span: Span }
)
/** Between which x and y something surely is; asked for thousands of things in a frame. */
interface Frame {
  x0: number
  x1: number
  top: number
}

const TREES = new Set([
  'tree',
  'spruce',
  'blossom',
  'fruit',
  'willow',
  'pollard',
  'ivy_tree',
])
/** These look the same from all sides, too. */
const SHRUBS = new Set(['bush', 'thuja', 'hydrangea'])
/** What lies level with the ground or is so low that it throws no shadow. */
const LEVEL = new Set([
  'flowerbed',
  'vegetables',
  'pond',
  'pool',
  'pool_square',
  'reeds',
  'iris',
  'butterbur',
  'fern',
  'sandpit',
  'raised_bed',
  'kita_sandpit',
  'kita_mud',
  'kita_beds',
  'patch_sign',
  'foundation',
  'spring',
  // Their roofs hang in the air, and their posts are thin.
  'station_canopy',
  'light_arch',
])

/** One part of the side of a bridge, from one point to another in units. */
type Rail = [ax: number, ay: number, bx: number, by: number]
/** So far from its line the side of a bridge stops everyone, in units. */
const THICK = 2
/** Lamps and signs: one gets past them where a whole square metre would close the pavement. */
const THIN = new Set([
  'street_lamp',
  'street_sign',
  'direction_sign',
  'hydrant_sign',
  'traffic_light',
  'delineator',
  'bollard',
  'wooden_pole',
  ...Object.keys(SIGNS),
  ...fineSigns,
])
/**
 * What a post stops around its foot, in units. Not less, as people on their way look
 * for obstacles only every seven units or so.
 */
const POST = { half: 3.3, up: 5, down: 2.1 }
/** Their water moves. */
const FLOWING = new Set(['spring', 'plaza_fountain', 'donkey_fountain'])
/** So much of the water the northern bank hides, in units. */
const BANK = 3.5
/** So far beside a footbridge one does not fall into the water yet, in units. */
const DECK = 3
/** So far from the middle the lines between three lanes are, in units. */
const THIRD = 13.3
/** So far in front of a tunnel it gets darker, in units. */
const SHADE = 44

function distanceTo([ax, ay, bx, by]: Rail, x: number, y: number) {
  const u = bx - ax,
    v = by - ay,
    part = ((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1),
    t = Math.max(0, Math.min(1, part))
  return Math.hypot(ax + u * t - x, ay + v * t - y)
}

/** From where to where a thing may reach from left to right, in units. */
function extent(o: Placed): [number, number] {
  if ('t' in o && o.t[0] === 'light_arch') {
    const half = (o.t[3] as number) / 2 + 8
    return [o.t[1] * M - half, o.t[1] * M + half]
  }
  if ('f' in o) return [o.f[1] - 20, o.f[1] + 20]
  if ('hedge' in o) return [o.hedge.from[0] - 40, o.hedge.from[0] + 40]
  if ('wall' in o) return [o.wall.from[0] - 40, o.wall.from[0] + 40]
  if ('goal' in o) return [o.goal[0] * M - 60, o.goal[0] * M + 60]
  if ('span' in o) return [o.span.x, o.span.x + o.span.w]
  if ('b' in o) return [o.b.x * M - 10, (o.b.x + o.b.w) * M + 10]
  const far =
    (YARD[o.t[0]]?.reach ?? REACH[o.t[0]])?.[0] ?? (o.t[0] in LARGE ? 64 : 48)
  return [o.t[1] * M - far, o.t[1] * M + far]
}
/** No thing reaches higher than this. */
function topOf(o: Placed) {
  if ('f' in o) return o.f[2] - 40
  if ('hedge' in o) return o.hedge.from[1] - 40
  if ('wall' in o) return o.wall.from[1] - 40
  if ('goal' in o) return o.goal[1] * M - 80
  if ('span' in o) return o.span.y
  if ('b' in o) return o.b.y * M - 60
  return (
    o.base - (('t' in o && (YARD[o.t[0]]?.reach ?? REACH[o.t[0]])?.[1]) || 110)
  )
}

/** Worked out once for each thing, when it is first asked for. */
function frameOf(o: Placed): Frame {
  if (o.frame) return o.frame
  const [x0, x1] = extent(o)
  return (o.frame = { x0, x1, top: topOf(o) })
}

/** Does a frame touch the one from (x0, y0) to (x1, y1)? */
const meets = (
  [a, b, c, d]: number[],
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) => a <= x1 && c >= x0 && b <= y1 && d >= y0

/** Is a place close to the left or right of this box, or below it? */
const beside = ([a, b, w, h]: number[], x: number, y: number) =>
  y > b + 20 && y < b + h + 14 && x > a - 14 && x < a + w + 14

/** The line of a hedge in units, with a point at least every two metres. */
function cut(line: Point[]): [number, number][] {
  const out: [number, number][] = []
  line.forEach(([bx, by], i) => {
    const [ax, ay] = line[Math.max(0, i - 1)],
      n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 1.5))
    for (let k = i ? 1 : n; k <= n; k++)
      out.push([
        Math.round((ax + ((bx - ax) * k) / n) * M),
        Math.round((ay + ((by - ay) * k) / n) * M),
      ])
  })
  return out
}

/** Where in the village a picture is, in units, and its foot. */
export interface Box {
  x: number
  y: number
  w: number
  h: number
  base: number
}

/** A picture on the map. `base` is its foot, which decides what covers what. */
export interface Item {
  /** The same object whenever the same thing is in view. */
  id: object
  c: Canvas
  x: number
  y: number
  base: number
  /** There was no time to draw it; the picture is empty. */
  late?: boolean
  /** The part of it that hides someone, see `covers`. */
  over?: Omit<Box, 'base'>
  /** It has more than one picture and changes them by itself. */
  changes?: boolean
  /** Can one stand below it? Then it turns transparent, so that one sees oneself. */
  below?: (x: number, y: number) => boolean
  /** It throws a shadow, and is so far above the ground. */
  casts?: number
}

/** Stands for a picture that is not drawn yet. */
let NOTHING: Canvas | undefined
/** How much the pictures for views from further away are reduced. */
const STEPS = [2, 4, 8, 16]
const LATE = { x: 0, y: 0, dx: 0, ov: 0 }
/** Buildings with more square metres of ground are drawn beside the game. */
const LARGE_GROUND = 200

/** Does it have the windows of a house? Sheds and most barns do not. */
const isHouse = (b: Building) =>
  !b.look && b.form !== 'garage' && b.form !== 'halle' && !hasGate(b)

/** A picture of the whole map, four bytes for each pixel. */
export interface Flat {
  w: number
  h: number
  data: Uint8ClampedArray<ArrayBuffer>
}

export class GameMap {
  readonly world: World
  /** The size in metres. */
  /** Its size in metres, */
  readonly W: number
  readonly H: number
  /** and where it begins in the west and ends in the east. */
  readonly left: number
  readonly right: number
  season: SeasonName = 'sommer'
  /** Christmas lights on houses and firs, and a tree in the village. */
  advent = false
  /** The snow melts, and only some of it still lies on the grass. */
  thaw = false
  /** Light in the windows. */
  private night = false
  litHouses = false
  /** The time by which the lights go on and off, see `litAt`; without it all are on. */
  litWhen?: number
  /** Which lights of each building are on at that time. */
  private states: Lit[] = []
  /** What the map knows about its ground; the helpers get the same. */
  readonly images: Surface
  private readonly rows = new Map<number, Placed[]>()
  /** The same things by squares, see `covers`. */
  private readonly cells = new Map<number, Placed[]>()
  /** The picture for the mini map and the map of the village, once a helper has drawn it. */
  sheet?: { season: SeasonName; canvas: HTMLCanvasElement }
  /** A helper draws it, so nobody here has to, see `Painter.survey`. */
  surveying = false
  /** What may change its picture by itself, by rows of `CELL`. */
  private readonly changing = new Map<number, Placed[]>()
  /** So far below the view a building may stand and still reach into it, in units. */
  private deepest = 400
  /** Square metres that cannot be entered. */
  /** Lamps and signs by the square metres they reach into. */
  private readonly posts = new Map<number, Point[]>()
  private readonly solids: Marked
  /** The same of tables and the like, as they stand in summer and put away in winter. */
  private readonly outdoors = {
    summer: new Set<number>(),
    winter: new Set<number>(),
  }
  /** The middle of the foot of the gate of the fire station, and whether it is closed. */
  readonly gateway: { x: number; y: number } | null
  gateShut = false
  /** The left end of the front of the barn whose bays are open. */
  private readonly shed: { x: number; y: number } | null
  /** The large cowshed with a gate at each end. */
  private readonly byre: ByrePlace | null
  /** Frames around the lakes, in units. */
  private readonly lakes: number[][]
  /** The sides of bridges, by the square metres that they touch. */
  private readonly rails = new Map<number, Rail[]>()
  /** Where pipes end in streams: middle of the wall, the way out of it, half its width, slant of the stream. */
  private readonly mouths: number[][]
  /** Squares of four metres around the houses, where people mow and plant. */
  private readonly gardens: Marked
  private laid?: Gardens
  private posters?: Map<string, string>
  /** What is to hang there as soon as nobody looks. */
  private postersDue?: Map<string, string>
  private posterRound = 0
  /** The dates of the feasts on their posters. */
  private readonly dates = new Map<string, string>()
  /** The feast that is announced now. */
  private notice?: Notice
  private posterPlaces?: readonly Point[]
  /** Does something stand here that forklifts move? */
  cargo?: (x: number, y: number) => boolean
  /** The same of those who stop at a rest area. */
  guests?: (x: number, y: number) => boolean
  /** The fountains that have a paving of their own. */
  private readonly rosettes: Thing[] = []
  /** Where one can sit; camps bring more seats. */
  seats: readonly Seat[]
  private stalls: readonly Rect[] = []
  /** The stalls of the weekly market that stand now, and the square metres they take. */
  trading: Trading = new Set()
  private traded: ReadonlySet<number> = new Set()
  private feastSeats: readonly Seat[] = []
  private readonly benches: readonly Seat[]
  /** Those on swings and the like */
  readonly playing: readonly PlaySeat[]
  private camps: readonly (Place & { keg?: true })[] = []
  private sprites = new Map<string, { c: Canvas }>()
  /** Reduced pictures for a view from further away. */
  private small = new Map<string, { c: Canvas }>()
  private coarse = 1
  /**
   * Asks a helper for the picture of a large building, which would make the
   * game stand still; true if it will come through `keepBuilding`.
   */
  far?: (i: number, coarse: number) => boolean
  private large?: [Building, number][]
  private stages: ReadonlyMap<string, Stage> = new Map()
  /** The walls of houses that were painted, by the number of the house. */
  private walls: ReadonlyMap<number, string> = new Map()
  /** Street lamps that flicker, by their place in units. */
  broken: ReadonlySet<string> = new Set()
  private until = Infinity
  /** The tunnel to the platforms in which the player is, as they see into it. */
  lifted: Underpass | null = null
  /** The railway bridges that are drawn already, by their number. */
  private readonly decks = new Set<number>()
  private lanes?: Map<number, Lane[]>
  /** Only the through tracks run over a street on a bridge. */
  private readonly through: Point[][]
  private readonly windows = new Map<
    Building,
    [x: number, up: number, n: number][]
  >()
  /** Of the bushes with lights, those that no house hides. */
  private readonly seen = new Map<Placed, boolean>()
  private readonly glows = new Map<Building, Glow[]>()
  private decorated?: Thing[]
  /** Where decorations stand in the way, by square metres. */
  private readonly stoods = new Map<number, [kind: string, box: Ground][]>()

  /** Water does not move, so that neighbouring pieces of one picture fit, see `standing`. */
  still = false

  constructor(
    world: World,
    images: Surface | MapImages,
    season: SeasonName = 'sommer',
    advent = false,
    thaw = false,
  ) {
    this.world = world
    const thing = (name: string, down = 0) => {
      const one = world.things.find(([kind]) => kind === name)
      return one ? { x: one[1] * M, y: one[2] * M + down } : null
    }
    this.patch = thing('patch_sign', 2)
    this.through = world.rails.slice(0, 2)
    this.images =
      images.land instanceof Uint8ClampedArray
        ? surfaceOf(images as MapImages, world.width, world.height)
        : (images as Surface)
    const station = world.buildings.find((b) => b.look === 'fire')
    this.gateway = station
      ? { x: station.x * M + GATE.at, y: (station.y + station.h) * M }
      : null
    const shed = world.buildings.find((b) => b.look === 'shed')
    this.shed = shed ? { x: shed.x * M, y: (shed.y + shed.h) * M } : null
    const byre = world.buildings.find((b) => b.look === 'byre')
    this.byre = byre
      ? { x: byre.x * M, y: (byre.y + byre.h) * M, w: byre.w * M }
      : null
    this.W = world.width
    this.H = world.height
    this.left = -(world.west ?? 0)
    this.right = this.left + this.W
    // Some more rows on each side, for what reaches over the edge.
    const squares = () => new Marked(-2 * this.W, this.W * (this.H + 4))
    this.solids = squares()
    this.gardens = squares()
    this.lakes = (world.lakes ?? []).map((l) => l.map((v) => v * M))
    this.mouths = world.barriers
      .filter(([kind]) => kind === 'culvert')
      .map(([, [[px, py], [ax, ay], [bx, by], [qx, qy]]]) => {
        const long = Math.hypot(bx - ax, by - ay),
          u = (ay - by) / long,
          v = (bx - ax) / long,
          // The wings follow the stream.
          su = px + qx - ax - bx,
          sv = py + qy - ay - by
        return [
          ((ax + bx) / 2) * M,
          ((ay + by) / 2) * M,
          u,
          v,
          (long / 2) * M,
          (su * v - sv * u) / (su * u + sv * v),
        ]
      })
    this.playing = playSeats(world, M)
    this.seats = this.benches = [...seatsOf(world, M), ...this.playing]
    const add = (o: Placed, y: number) => this.add(o, y)
    const block = (
      x: number,
      y: number,
      w: number,
      h: number,
      solids: { add(square: number): unknown } = this.solids,
    ) => {
      for (let j = Math.floor(y); j < y + h; j++)
        for (let i = Math.floor(x); i < x + w; i++) solids.add(j * this.W + i)
    }
    const garages = world.buildings.filter((b) => b.form === 'garage'),
      rows = new Map<number, Building[]>()
    for (const b of garages) rows.set(b.y, [...(rows.get(b.y) ?? []), b])
    for (const b of garages)
      b.rear = !!rows
        .get(b.y + b.h)
        ?.some((front) => front.x <= b.x && front.x + front.w >= b.x + b.w)
    world.buildings.forEach((b, i) => {
      block(b.x, b.y, b.w, b.h)
      this.deepest = Math.max(this.deepest, b.h * M + 60)
      if (b.form === 'haus')
        for (let v = (b.y - 12) >> 2; v <= (b.y + b.h + 12) >> 2; v++)
          for (let u = (b.x - 10) >> 2; u <= (b.x + b.w + 10) >> 2; u++)
            this.gardens.add(v * this.W + u)
      add({ b, i, base: (b.y + b.h) * M }, b.y + b.h)
    })
    if (world.tree)
      add(
        { t: ['christmas_tree', ...world.tree], base: world.tree[1] * M },
        world.tree[1],
      )
    for (const t of [...world.things, ...(world.works ?? [])]) {
      if (isMovable(t[0])) continue
      const [a, b] = (YARD[t[0]]?.solid ??
        (isTurned(t) ? [0.6, LENGTH] : undefined) ??
        SOLID[t[0]]) || [0.3, 0.6]
      if (t[0] === 'spring') {
        // The ledge beside the pool and the posts of the board
        block(t[1] + 1, t[2] - 3.8, 3.2, 1)
        for (const aside of [-4.5, -2.4])
          this.addPost((t[1] + aside) * M, t[2] * M)
      }
      // They only take their place on market days, see `setMarket`.
      if (STALLS[t[0]]) {
        add({ t, base: t[2] * M }, t[2])
        continue
      }
      const less = STOWED[t[0]]?.solid
      const rim = t[0] === 'donkey_fountain'
      if (rim) this.rosettes.push(t)
      if (rim) {
        // Only its octagon is in the way, not the corners around it.
        for (let j = Math.floor(t[2] - b); j < t[2]; j++)
          for (let i = Math.floor(t[1] - a); i < t[1] + a; i++)
            if (inBasin((i + 0.5 - t[1]) * M, (j + 0.5 - t[2]) * M))
              block(i, j, 1, 1)
      } else if (THIN.has(t[0])) this.addPost(t[1] * M, t[2] * M)
      else if (less || t[0] === 'beach_chair') {
        const { summer, winter } = this.outdoors
        block(t[1] - a, t[2] - b, a * 2, b, summer)
        if (less)
          block(t[1] - less[0], t[2] - less[1], less[0] * 2, less[1], winter)
      } else if (!SOFT.has(t[0])) block(t[1] - a, t[2] - b, a * 2, b)
      // Who sits on a turned bench or on the rim of the fountain is in front of it.
      const foot = t[2] - (isTurned(t) ? LENGTH : rim ? b : 0)
      add({ t, base: foot * M }, foot)
    }
    for (const goal of world.goals) {
      // The posts and the net stop the player, the mouth is open.
      const corners = goalCorners(goal)
      corners.slice(1).forEach(([bx, by], i) => {
        const [ax, ay] = corners[i]
        for (let t = 0; t <= 1; t += 0.05)
          block(ax + (bx - ax) * t, ay + (by - ay) * t, 0.01, 0.01)
      })
      const y = Math.max(...corners.map((c) => c[1]))
      add({ goal, base: y * M }, y)
    }
    // Nobody walks or turns around on the motorway.
    for (const [half, l] of [
      ...(world.motorway ?? []),
      ...(world.highway?.closed ?? []),
    ])
      for (let i = 1; i < l.length; i++) {
        const [ax, ay] = l[i - 1],
          [bx, by] = l[i],
          long = Math.hypot(bx - ax, by - ay) || 1
        for (let t = 0; t <= long; t += 0.5)
          for (let d = -half; d <= half; d += 0.5) {
            const x = Math.floor(ax + ((bx - ax) * t - (by - ay) * d) / long),
              y = Math.floor(ay + ((by - ay) * t + (bx - ax) * d) / long)
            if (x >= this.left && x < this.right)
              this.solids.add(y * this.W + x)
          }
      }
    for (const span of (world.viaducts ?? []).flatMap(spans))
      add({ span, base: span.foot }, span.foot / M)
    const kinds = [
        ...new Set(world.barriers.map(([kind]) => kind).filter(isWall)),
      ],
      walls = kinds.flatMap((kind) =>
        join(
          world.barriers
            .filter(([k, l]) => k === kind && l.length > 1)
            .map(([, l]) => l),
        ).map((l): [string, Point[]] => [kind, l]),
      )
    for (const [kind, l] of [
      ...world.barriers.filter(([kind]) => !isWall(kind)),
      ...walls,
    ])
      for (let i = 1; i < l.length; i++) {
        const [ax, ay] = l[i - 1],
          [bx, by] = l[i],
          n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 1.5))
        for (let k = 0; k < n; k++) {
          const x = Math.round((ax + ((bx - ax) * k) / n) * M),
            y = Math.round((ay + ((by - ay) * k) / n) * M),
            dx = Math.round((ax + ((bx - ax) * (k + 1)) / n) * M) - x,
            dy = Math.round((ay + ((by - ay) * (k + 1)) / n) * M) - y
          if (kind !== 'hedge' && !isWall(kind))
            add(
              { f: [kind, x, y, dx, dy], base: Math.max(y, y + dy) },
              Math.max(y, y + dy) / M,
            )
          // A square metre on both sides would close a narrow bridge.
          if (
            [
              'handrail',
              'pipe_rail',
              'station_fence',
              'parapet',
              'culvert',
              'pencils',
            ].includes(kind) ||
            kind in FENCES
          )
            this.addRail([x, y, x + dx, y + dy])
          else this.fence(x, y - 2, x + dx, y + dy - 2)
        }
      }
    for (const tunnel of world.underpasses ?? [])
      for (const wall of wallsOf(tunnel)) this.addRail(wall)
    const hedges = world.barriers
      .filter(([kind, l]) => kind === 'hedge' && l.length > 1)
      .map(([, l]) => cut(l))
    for (const piece of grow(hedges).flat()) {
      const base = Math.max(piece.from[1], piece.to[1])
      add({ hedge: piece, base }, base / M)
    }
    for (const kind of kinds)
      for (const piece of build(
        kind,
        walls
          .filter(([k]) => k === kind)
          .map(([, l]) => straighten(l.map(([x, y]): Point => [x * M, y * M]))),
      )) {
        const base = Math.max(piece.from[1], piece.to[1])
        add({ wall: piece, base }, base / M)
      }
    this.setSeason(season, advent, thaw)
  }
  private add(o: Placed, y: number) {
    const r = Math.floor(y / 32)
    ;(this.rows.get(r) ?? this.rows.set(r, []).get(r)!).push(o)
    const [x0, x1] = extent(o)
    // A hall is so deep that it is looked for in each row that its roof covers.
    const last = Math.floor(o.base / CELL),
      first = 'b' in o ? Math.floor(topOf(o) / CELL) : last
    for (let row = first; row <= last; row++)
      for (let c = Math.floor(x0 / CELL); c <= Math.floor(x1 / CELL); c++) {
        const cell = row * 1000 + c
        ;(this.cells.get(cell) ?? this.cells.set(cell, []).get(cell)!).push(o)
      }
    if (
      't' in o &&
      (['traffic_light', 'christmas_tree', 'spruce'].includes(o.t[0]) ||
        DECORATIONS[o.t[0]]?.turns ||
        FLOWING.has(o.t[0]) ||
        FLASHING.has(o.t[0]))
    ) {
      const there = this.changing.get(last)
      if (there) there.push(o)
      else this.changing.set(last, [o])
    }
  }
  /** In the first winter it is worked out what the village puts up. */
  private putUp() {
    if (this.decorated) return
    this.decorated = decorate(this)
    for (const t of this.decorated) {
      this.add({ t, base: t[2] * M }, t[2])
      for (const box of solidsOf(t))
        for (let j = Math.floor(box[1] / M); j <= Math.floor(box[3] / M); j++)
          for (
            let i = Math.floor(box[0] / M);
            i <= Math.floor(box[2] / M);
            i++
          ) {
            const key = j * this.W + i,
              there = this.stoods.get(key)
            if (there) there.push([t[0], box])
            else this.stoods.set(key, [[t[0], box]])
          }
    }
  }
  /** What the village puts up at Christmas and in winter, at any time of it. */
  get decorations(): readonly Thing[] {
    this.putUp()
    return this.decorated!
  }
  /** Does one of them stand in the way now? */
  private atDecoration(x: number, y: number) {
    return !!this.stoods
      .get(Math.floor(y / M) * this.W + Math.floor(x / M))
      ?.some(
        ([kind, [a, b, c, d]]) =>
          x >= a && x <= c && y >= b && y <= d && inTime(kind, this),
      )
  }
  setSeason(s: SeasonName, advent = this.advent, thaw = false) {
    this.season = s
    this.advent = advent
    this.thaw = thaw
    if (advent || wintry(s)) this.putUp()
    this.posters = this.postersDue = undefined
    this.sprites = new Map()
    this.small = new Map()
    this.renew()
  }

  /** Are the windows of the houses lit? */
  get litWindows() {
    return this.litHouses
  }

  /** Is it night on the map? */
  get dark() {
    return this.night
  }
  /** What the kept pictures and the map take of the memory. */
  get bytes() {
    let sum = bytesOf(this.images)
    for (const kept of [this.sprites, this.small])
      for (const { c } of kept.values()) sum += c.width * c.height * 4
    return sum
  }
  /**
   * In a thunderstorm the windows are `lit` by day, too. `at` is the time by which they
   * go on and off. Gives the buildings that look different from before only because of it.
   */
  setNight(night: boolean, lit = night, at?: number): number[] {
    this.night = night
    const before = this.states,
      switched = lit !== this.litHouses
    this.litHouses = lit
    if (at !== this.litWhen) {
      this.litWhen = at
      this.states =
        at === undefined
          ? []
          : this.world.buildings.map((b, i) => litAt(b, i, at))
    } else if (!switched) return []
    if (switched) {
      this.sprites = new Map()
      this.small = new Map()
      this.renew()
    }
    if (switched || !lit) return []
    const changed: number[] = []
    for (let i = 0; i < this.world.buildings.length; i++) {
      if (same(this.states[i] ?? true, before[i] ?? true)) continue
      changed.push(i)
      // All other pictures stay.
      this.forget(i)
      for (const coarse of STEPS)
        this.small.delete(`${this.nameOf(i)}@${coarse}`)
    }
    return changed
  }
  /** Which lights of a building are on now, or would be if it were dark. */
  private lightsOf(i: number): Lit {
    return this.states[i] ?? true
  }

  /* Ground */
  edge(ch: 0 | 1 | 2, x: number, y: number) {
    // Distance to an edge in pixels; negative is inside.
    const u = Math.max(0, Math.min(this.W - 1.001, x / M - this.left - 0.5)),
      v = Math.max(0, Math.min(this.H - 1.001, y / M - 0.5))
    return ((between(this.images.edges[ch], u, v) - 128) * M) / 20
  }
  walk(x: number, y: number) {
    // The same for pavements.
    const u = Math.max(0, Math.min(this.W - 1.001, x / M - this.left - 0.5)),
      v = Math.max(0, Math.min(this.H - 1.001, y / M - 0.5))
    return ((between(this.images.walks, u, v) - 128) * M) / 20
  }
  /** Is the pavement here made of asphalt, not of slabs? */
  tarred(x: number, y: number) {
    return (this.world.tarred ?? []).some(([half, line]) => {
      const r = half * M
      return GameMap.along(this.near([line], x, y, 0, 0, r), x, y)[0] < r
    })
  }
  /** Does a bed or its passage lie here, on a traffic island? */
  planted(x: number, y: number) {
    return (this.world.islands ?? []).some(
      (island) => onIsland(island, x, y, this.paved(x, y)) !== null,
    )
  }
  height(x: number, y: number) {
    // Metres above the sea; one value every four metres.
    const W = this.W / 4 + 1,
      u = Math.max(0, Math.min(W - 1.001, (x / M - this.left) / 4)),
      v = Math.max(0, Math.min(this.H / 4 - 0.001, y / M / 4)),
      a = u | 0,
      b = v | 0,
      p = u - a,
      q = v - b,
      i = (b * W + a) * 4,
      d = this.images.heights,
      n = W * 4,
      z = (j: number) => d[j] + d[j + 1] / 256
    return (
      this.world.lowest +
      (z(i) * (1 - p) + z(i + 4) * p) * (1 - q) +
      (z(i + n) * (1 - p) + z(i + n + 4) * p) * q
    )
  }
  /** How bright a slope is in the light from the north-west, 1 on level ground. */
  relief(x: number, y: number) {
    if (!this.images.heights.length) return 1
    const across = this.height(x + 64, y) - this.height(x - 64, y),
      down = this.height(x, y + 64) - this.height(x, y - 64)
    return slope(across, down)
  }
  water(x: number, y: number) {
    const w =
      this.edge(0, x, y) +
      (noise(x, y, 14, 5) - 0.5) * 5 +
      (noise(x, y, 60, 6) - 0.5) * 6
    for (const [a, b, u, v, wide, skew] of this.mouths) {
      const dx = x - a,
        dy = y - b
      if (Math.abs(dx) > 40 || Math.abs(dy) > 40) continue
      // It ends straight at the wall, which hides its last bit, and fills the room between the wings.
      const down = dx * u + dy * v + 1 + 4 * Math.max(0, v)
      if (down < 0) return Math.max(w, 3 - down)
      const side = Math.abs(dx * v - dy * u - skew * down)
      return Math.min(w, side - wide - 2 + Math.max(0, down - 17))
    }
    return w
  }
  /** Water that is not under a bridge or a path. With `thawed` as if there were no ice. */
  openWater(x: number, y: number, thawed = false) {
    return (
      this.water(x, y) < -2 &&
      (thawed || !this.ice(x, y)) &&
      this.edge(1, x, y) > 5 &&
      this.edge(2, x, y) > 4 &&
      this.walk(x, y) > 5
    )
  }
  /** How far it is to a bridge or a way, in units; below zero one is on it. */
  toDeck(x: number, y: number) {
    return Math.min(this.edge(1, x, y), this.edge(2, x, y), this.walk(x, y))
  }
  /** The same to the edge as it is drawn, which is not quite even. */
  toDeckLine(x: number, y: number) {
    return Math.min(this.paved(x, y), this.dirt(x, y), this.walk(x, y))
  }
  /**
   * How far something that floats here reaches over the bank, 0 if not at all. It is
   * `wide` units wide to each side and `tall` above the water; (x, y) is the middle of
   * its waterline. The northern bank hides a strip of the water.
   */
  ashoreBy(x: number, y: number, wide: number, tall: number) {
    let over = 0
    for (const [u, v, room] of [
      [-wide, 0, 1],
      [wide, 0, 1],
      [-wide * 0.6, 2, 1],
      [wide * 0.6, 2, 1],
      [-wide, -tall * 0.4, 1],
      [wide, -tall * 0.4, 1],
      [-wide, -tall * 0.4 - BANK, 0],
      [wide, -tall * 0.4 - BANK, 0],
      [0, -tall - BANK, 0],
    ])
      over += Math.max(0, this.water(x + u, y + v) + room)
    return over
  }
  /** Where a point lies in a stream: how far to its left or right, and how far down. */
  static flow(segs: number[][], x: number, y: number) {
    let best = 1e9,
      side = 0,
      at = 0
    for (const [a, b, u, v, len, s] of segs) {
      const m = (x - a) * u + (y - b) * v,
        t = Math.max(0, Math.min(len, m)),
        d = Math.hypot(x - a - t * u, y - b - t * v)
      if (d < best) {
        best = d
        side = (y - b) * u - (x - a) * v < 0 ? -d : d
        at = s + t
      }
    }
    return [side, at]
  }
  /** Light on the moving water in view: short strokes that drift with the current. */
  ripples(
    seconds: number,
    x: number,
    y: number,
    w: number,
    h: number,
    draw: (x: number, y: number, dx: number, dy: number, alpha: number) => void,
  ) {
    for (const [half, l] of this.world.streams)
      for (const [a, b, u, v, len, s] of this.near([l], x, y, w, h, 10)) {
        // Every stroke has its own place in the water, which moves on.
        const gap = 7,
          moved = seconds * 11
        for (
          let n = Math.ceil((s - moved) / gap);
          n * gap + moved < s + len;
          n++
        ) {
          const t = n * gap + moved - s,
            side = (hash(n, 3, 91) - 0.5) * 1.5 * half * M,
            px = a + u * t - v * side,
            py = b + v * t + u * side,
            alpha = Math.sin(seconds * 1.7 + hash(n, 5, 92) * 6.28)
          if (
            alpha > 0.1 &&
            this.water(px, py - 5) < -1 &&
            this.water(px, py) < -4 &&
            this.edge(1, px, py) > 5 &&
            this.edge(2, px, py) > 4 &&
            this.walk(px, py) > 5
          )
            draw(px, py, u, v, alpha)
        }
      }
  }
  /** The direction in which the brook leaves a spring, as an angle in steps of a sixteenth turn. */
  private brookFrom(x: number, y: number) {
    let least = Infinity,
      away = -Math.PI / 2
    for (const [, line] of this.world.streams)
      for (const [end, next] of [
        [line[0], line[1]],
        [line.at(-1)!, line.at(-2)!],
      ]) {
        const far = Math.hypot(end[0] * M - x, end[1] * M - y)
        if (far >= least) continue
        least = far
        away = Math.atan2(next[1] - end[1], next[0] - end[0])
      }
    return (Math.round((away / Math.PI) * 8) * Math.PI) / 8
  }
  /** The stones that lie in the streams around a place, up to `far` units away. */
  stones(x: number, y: number, far: number) {
    return this.stonesIn(
      this.near(
        this.world.streams.map((s) => s[1]),
        x,
        y,
        0,
        0,
        far,
      ),
    )
  }
  private *stonesIn(streams: number[][]) {
    for (const [a, b, u, v, len, s] of streams)
      for (let n = Math.ceil(s / 13); n * 13 < s + len; n++) {
        const c = hash(n, 1, 95)
        if (c > 0.42) continue
        const t = n * 13 - s,
          side = (hash(n, 2, 95) - 0.5) * 18,
          x = half(a + u * t - v * side),
          y = half(b + v * t + u * side)
        if (
          this.water(x, y) > -3 ||
          this.water(x, y - 9) > 0 ||
          this.paved(x, y) < 6 ||
          this.dirt(x, y) < 6 ||
          this.walk(x, y) < 6
        )
          continue
        const big = 1.5 + hash(n, 3, 95) * 2.5
        yield { x, y, u, v, big, mossy: c < 0.15 }
      }
  }
  paved(x: number, y: number) {
    return this.edge(1, x, y) + (noise(x, y, 9, 2) - 0.5) * 0.8
  }
  dirt(x: number, y: number) {
    return this.edge(2, x, y) + (noise(x, y, 9, 3) - 0.5) * 5
  }
  cover(x: number, y: number) {
    const i = Math.max(
        0,
        Math.min(
          this.W * 2 - 1,
          (x / 4 - this.left * 2 + (noise(x, y, 13, 21) - 0.5) * 5) | 0,
        ),
      ),
      j = Math.max(
        0,
        Math.min(this.H * 2 - 1, (y / 4 + (noise(x, y, 13, 22) - 0.5) * 5) | 0),
      )
    return this.world.land[pixelOf(this.images.land, i, j)]
  }
  /** What covers a place, as a number in `world.land`, without the frayed edges of `cover`. */
  land(x: number, y: number) {
    const i = Math.max(
        0,
        Math.min(this.W * 2 - 1, (x / 4 - this.left * 2) | 0),
      ),
      j = Math.max(0, Math.min(this.H * 2 - 1, (y / 4) | 0))
    return pixelOf(this.images.land, i, j)
  }
  near(
    lines: Point[][],
    x: number,
    y: number,
    w: number,
    h: number,
    m: number,
  ) {
    const out = []
    for (const l of lines) {
      let at = 0
      for (let i = 1; i < l.length; i++) {
        // Asked for very often, so nothing is put into lists on the way.
        const a = l[i - 1][0] * M,
          b = l[i - 1][1] * M,
          c = l[i][0] * M,
          d = l[i][1] * M,
          len = Math.hypot(c - a, d - b)
        if (
          Math.min(a, c) < x + w + m &&
          Math.max(a, c) > x - m &&
          Math.min(b, d) < y + h + m &&
          Math.max(b, d) > y - m
        )
          out.push([a, b, (c - a) / len, (d - b) / len, len, at])
        at += len
      }
    }
    return out
  }
  static along(segs: number[][], x: number, y: number) {
    // Distance across and position along the nearest line.
    let best = 1e9,
      at = 0
    for (const [a, b, u, v, len, s] of segs) {
      const t = Math.max(0, Math.min(len, (x - a) * u + (y - b) * v)),
        d = Math.hypot(x - a - t * u, y - b - t * v)
      if (d < best) {
        best = d
        at = s + t
      }
    }
    return [best, at]
  }
  static rail(d: number, t: number) {
    if (d > 5 && d < 7) return d < 6 ? '#dfe3ea' : '#565260'
    if (d < 9.5 && ((t % 8) + 8) % 8 < 4)
      return ((t % 8) + 8) % 8 < 1 ? '#8a5a36' : '#6a4526'
    return null
  }
  /**
   * Draws the ground of a square of `span` units; every pixel stands for
   * `coarse` pixels each way. This takes long, see painter.ts.
   */
  ground(ox: number, oy: number, span: number, coarse = 1): Canvas {
    // From further away only some points are worked out, and blended by twos.
    const N = span * 2,
      gap = coarse > 1 ? Math.max(2, coarse / 2) : 1,
      n = N / gap,
      [c, g] = raw(N / coarse, N / coarse),
      id = g.createImageData(n, n),
      D = id.data,
      S = SEASONS[this.season],
      win = this.season === 'winter',
      bare = this.season === 'kahl'
    c.w = c.h = span
    g.scale(2 / coarse, 2 / coarse)
    const list = (a: string[]) => a.map(rgb),
      G = list(S.g),
      patch = list(SEASONS.winter.g),
      P = list(S.path)
    const wa = list(
        win
          ? ['#6fa3c4', '#8dbdd8', '#d3e8f3', '#4c7ea4']
          : ['#4b8fa6', '#6cb0c4', '#c2e6f0', '#33687a'],
      ),
      // The bed below shallow water, and the pebbles of a bank of gravel
      bed = list(
        win
          ? ['#86a5b3', '#9bb8c2', '#7391a2']
          : ['#7f8464', '#989a76', '#666d52'],
      ),
      pebble = list(
        win
          ? ['#c3cedb', '#dfe8f1', '#a3b0c0']
          : ['#b8ab8c', '#d3c8aa', '#93866a'],
      ),
      deck = list(['#a59a86', '#b8ad98', '#857b6a']),
      damp = list(
        win
          ? ['#cddcec', '#b9cbe0', '#e6eef7']
          : bare
            ? ['#8d8660', '#777050', '#a8a079']
            : this.season === 'herbst'
              ? ['#7f8a3a', '#626d2e', '#a5a84c']
              : ['#3f8f3c', '#2d6d35', '#6cb84a'],
      ),
      bank = list(
        win
          ? ['#8c8577', '#6d675e', '#aaa292']
          : ['#8a5f38', '#6a4526', '#a87c4c'],
      )
    const as = list(
        win ? ['#7f8a9e', '#8a95a9', '#f4f7fb', '#a9b6c8', '#707b90'] : ASPHALT,
      ),
      sl = list(win ? ['#d6e0ec', '#e6eef7', '#b3c0d2'] : SLABS),
      tar = list(TAR),
      kerb = list(win ? ['#eef4fb', '#9fb0c6'] : ['#d5d1c7', '#8b877f']),
      clinker = list(win ? SNOWY_CLINKER : CLINKER),
      islands = (this.world.islands ?? []).filter(({ box }) =>
        meets(
          [box[0] * M, box[1] * M, box[2] * M, box[3] * M],
          ox,
          oy,
          ox + span,
          oy + span,
        ),
      )
    const co = list(
      win
        ? ['#dbe4ee', '#e9f0f7', '#b9c6d6', '#c9b783', '#ccd7e4']
        : ['#b4afa4', '#beb9ae', '#98938a', '#d2b25c', '#a69f90'],
    )
    const ba = list(['#a39a8e', '#b5ac9f', '#877e74'])
    // Cobbles of the lanes in an old town: stones of half a metre, the joints dark
    const cob = list(
        win
          ? ['#d3dce8', '#e1e9f2', '#bcc8d8', '#a3b0c3', '#eaf0f7']
          : ['#8d8983', '#98948d', '#7f7b76', '#67635f', '#a39f97'],
      ),
      // Its number in the picture of the land, or -1 on a map without cobbles
      cobbled = this.world.land.indexOf('cobbles'),
      // Weeds in the joints, in the tones of the weeds that grow to be pulled
      weed = list(['#5f7f2f', '#7a9a3c', '#4c6b2a']),
      plazas = (this.world.plazas ?? []).filter((box) =>
        meets(
          [box[0] * M, box[1] * M, box[2] * M, box[3] * M],
          ox,
          oy,
          ox + span,
          oy + span,
        ),
      )
    // The fountain whose paving reaches into this picture
    const fountainHere = this.rosettes.find(([, x, y]) =>
      meets(
        [x * M - 90, y * M - 90, x * M + 90, y * M + 60],
        ox,
        oy,
        ox + span,
        oy + span,
      ),
    )
    // Where the ground was opened once the stones were laid anew, in patches of a few metres;
    // weeds take hold in blotches. Both cost no field of their own, so that painting stays fast.
    const relaid = (X: number, Y: number) =>
        hash((X / 72) | 0, ((Y + (((X / 72) | 0) & 1) * 24) / 56) | 0, 57),
      /** A weed in a joint or a tuft beside it, or nothing. `much` is how readily it grows here. */
      weedAt = (
        X: number,
        Y: number,
        joint: boolean,
        much: number,
        n = at(Fn),
      ) => {
        if (win) return null
        const q = (n - 0.6) * much
        if (q <= 0) return null
        const m = joint
          ? hash(X >> 1, Y >> 1, 88) < q * 2.6
          : hash((X / 3) | 0, (Y / 3) | 0, 89) < q * 0.5
        return m ? weed[(hash(X, Y, 90) * 3) | 0] : null
      },
      // One stone among its neighbours: some darker, some paler, a few sunk or new
      stone = (c: number[][], m: number, t: number) =>
        m < 0.025 ? c[2] : m + t < 0.2 ? c[4] : m + t > 0.75 ? c[1] : c[0],
      /** Stones of two to one in herringbone, five pixels the short way. */
      herringbone = (X: number, Y: number, c: number[][], t: number) => {
        const cx = (X / 5) | 0,
          cy = (Y / 5) | 0,
          k = (((cx - cy) % 4) + 4) % 4
        if ((X % 5 === 0 && k !== 1) || (Y % 5 === 0 && k !== 2)) return null
        return stone(
          c,
          hash(k === 1 ? cx - 1 : cx, k === 2 ? cy - 1 : cy, 48 + (k >> 1)),
          t,
        )
      },
      pavingAt = (X: number, Y: number, x: number, y: number) => {
        const place = plazas.find(
            (b) =>
              x >= b[0] * M && x < b[2] * M && y >= b[1] * M && y < b[3] * M,
          ),
          lay = relaid(X, Y),
          // Whole stretches are a little darker or paler than the rest, and so is a patch.
          n = at(Fn),
          t = (n - 0.5) * 0.4 + (lay > 0.86 || lay < 0.12 ? 0.12 : 0)
        let k: number[] | null
        if (fountainHere) {
          const [, u, v] = fountainHere
          k = rosette(x - u * M, y - v * M, win)
          if (k) return k
        }
        if (place) {
          // A square: fields of herringbone between bands of dark setts
          const u = Math.round((x - place[0] * M) * 2),
            v = Math.round((y - place[1] * M) * 2),
            a = u % 128,
            b = v % 128
          if (a < 8 || b < 8) {
            const along = a < 8 && b >= 8 ? v : u,
              across = a < 8 && b >= 8 ? a : b
            k =
              across % 4 === 0 || (along + ((across >> 2) & 1) * 3) % 6 === 0
                ? null
                : cob[hash((along / 6) | 0, across >> 2, 54) < 0.3 ? 2 : 0]
          } else if ((((u / 128) | 0) + ((v / 128) | 0)) & 1)
            k = herringbone(u, v, co, t)
          else {
            const row = Math.floor(v / 5),
              w = u + (row & 1) * 5
            k =
              v % 5 === 0 || w % 10 === 0
                ? null
                : stone(co, hash((w / 10) | 0, row, 47), t + 0.12)
          }
          return k ?? weedAt(X, Y, true, 0.45, n) ?? co[2]
        }
        if (lay > 0.86) k = herringbone(X, Y, co, t)
        else if (lay < 0.12) {
          // Small setts where the ground was opened once
          const row = Math.floor(Y / 5),
            u = X + (row & 1) * 2
          k =
            Y % 5 === 0 || u % 5 === 0
              ? null
              : stone(co, hash((u / 5) | 0, row, 49), t)
        } else {
          // Small stones, laid in the pattern of bricks; no row begins quite where the last did
          const row = Math.floor(Y / 5),
            u = X + (row & 1) * 5 + ((hash(row, 3, 50) * 3) | 0),
            m = hash((u / 10) | 0, row, 47)
          k = Y % 5 === 0 || u % 10 === 0 ? null : stone(co, m, t)
        }
        return k
          ? (weedAt(X, Y, false, 1, n) ?? k)
          : (weedAt(X, Y, true, 1, n) ?? co[2])
      },
      cobbleAt = (X: number, Y: number, much = 0.6) => {
        const row = Math.floor(Y / 8),
          // The rows wander, and now and then a stone is as long as two.
          u = X + (row & 1) * 4 + ((hash(row, 5, 51) * 4) | 0),
          n = (u / 8) | 0,
          long = hash(n >> 1, row, 52) < 0.16,
          m = hash(long ? n >> 1 : n, row, 53) + (at(Fn) - 0.5) * 0.4
        return Y % 8 === 0 || (u % 8 === 0 && !(long && n & 1))
          ? (weedAt(X, Y, true, much) ?? cob[3])
          : m < 0.22
            ? cob[2]
            : m > 0.84
              ? cob[4]
              : m > 0.5
                ? cob[1]
                : cob[0]
      }

    const forest = win
      ? G
      : list(
          {
            fruehling: ['#4d8f3b', '#589b41', '#6fb04c', '#3a7331'],
            sommer: ['#3f7f34', '#498a39', '#5b9d43', '#2f652b'],
            herbst: ['#8a7434', '#98803a', '#b5953f', '#6a5828'],
            winter: [],
            kahl: ['#7d6a45', '#8a764f', '#9c8860', '#5f5036'],
          }[this.season],
        )
    const crops: Record<string, Rgb[]> = {}
    for (const k in CROPS)
      crops[k] = list(
        win
          ? ['#dfeaf6', '#fbfdff', '#c3d2e4']
          : bare
            ? fallow(k)
            : this.season === 'herbst' && k !== 'beet'
              ? ['#b08a4e', '#c6a05f', '#916f3d']
              : CROPS[k],
      )
    const rails = this.near(this.world.rails, ox, oy, span, span, 30),
      main = this.near(this.world.mainRoads, ox, oy, span, span, 60),
      three = this.near(this.world.threeLanes ?? [], ox, oy, span, span, 60),
      mouths = this.tunnels.flatMap((t) =>
        t.box.left < ox + span &&
        t.box.right > ox &&
        t.box.top < oy + span &&
        t.box.bottom > oy
          ? [t]
          : [],
      ),
      through = this.near(this.world.throughRoads, ox, oy, span, span, 60),
      edged = this.near(this.world.edged ?? [], ox, oy, span, span, 60),
      tarred = (this.world.tarred ?? [])
        .map(
          ([half, line]) =>
            [
              half * M,
              this.near([line], ox, oy, span, span, half * M),
            ] as const,
        )
        .filter(([, line]) => line.length),
      marks = (this.world.marks ?? [])
        .map(([a, b, u, v, half, dash]) => {
          const long = Math.hypot(u - a, v - b)
          return [a * M, b * M, (u - a) / long, (v - b) / long, long * M, half * M, dash * M] // prettier-ignore
        })
        .filter(
          ([a, b, u, v, long, half]) =>
            Math.max(a, a + u * long) > ox - half &&
            Math.min(a, a + u * long) < ox + span + half &&
            Math.max(b, b + v * long) > oy - half &&
            Math.min(b, b + v * long) < oy + span + half,
        )
    /** Is there a white line? */
    const marked = (x: number, y: number) => {
      for (const [a, b, u, v, long, half, dash] of marks) {
        const m = (x - a) * u + (y - b) * v,
          n = (y - b) * u - (x - a) * v
        if (
          m >= 0 &&
          m <= long &&
          Math.abs(n) <= half &&
          (!dash || m % (dash * 1.5) < dash)
        )
          return true
      }
      return false
    }
    const streams = this.near(
      this.world.streams.map((s) => s[1]),
      ox,
      oy - 12,
      span,
      span + 24,
      40,
    )
    const close = (l: number[][], m: number) =>
        l.filter(
          (z) =>
            Math.abs(z[0] * M - ox - span / 2) < span / 2 + m &&
            Math.abs(z[1] * M - oy - span / 2) < span / 2 + m,
        ),
      zebras = close(this.world.zebras, 80),
      lights = close(this.world.lights, 80).map(
        ([a, b, u, v, wide]) =>
          [a, b, u, v, wide, this.allOneWay(a * M, b * M)] as const,
      ),
      drains = close(this.world.drains, 8),
      fields = this.world.pitches.filter(
        (f) =>
          Math.hypot(f[1] * M - ox - span / 2, f[2] * M - oy - span / 2) <
          (f[5] * M) / 2 + 300,
      )
    // What changes slowly is worked out for every second unit and blended in between.
    const cell = coarse < 4 ? 2 : Math.min(8, coarse),
      TOP = cell === 8 ? 16 : 12,
      NX = span / cell + 3,
      NY = (span + TOP) / cell + 3,
      field = (f: (x: number, y: number) => number) => {
        const o = new Float32Array(NX * NY)
        for (let j = 0; j < NY; j++)
          for (let i = 0; i < NX; i++)
            o[j * NX + i] = f(ox + i * cell, oy - TOP + j * cell)
        return o
      }
    const Fw = field((x: number, y: number) => this.water(x, y)),
      Fr = field((x: number, y: number) => this.paved(x, y)),
      Fs = field((x: number, y: number) => this.dirt(x, y)),
      Fe = field((x: number, y: number) => this.walk(x, y)),
      Fn = field((x: number, y: number) => noise(x, y, 34, 1)),
      Ft = field((x: number, y: number) => this.beds.edge(x, y))
    const Fa = field((x: number, y: number) => (noise(x, y, 13, 21) - 0.5) * 5),
      Fb = field((x: number, y: number) => (noise(x, y, 13, 22) - 0.5) * 5),
      Fd = rails.length
        ? field(
            (x: number, y: number) =>
              GameMap.along(rails, x, y)[0] - noise(x, y, 8, 31) * 5,
          )
        : null
    // Light from the north-west on the slopes.
    const slope = (x: number, y: number) => [
      (this.height(x + 32, y) - this.height(x - 32, y)) / 64,
      (this.height(x, y + 32) - this.height(x, y - 32)) / 64,
    ]
    const Fl = field((x: number, y: number) => {
      const [a, b] = slope(x, y)
      return Math.max(-0.26, Math.min(0.1, (a * 0.6 + b) * 20))
    })
    const Fz = field((x: number, y: number) => this.height(x, y))
    let I = 0,
      p = 0,
      q = 0
    // How much each of the four corners counts at the place that is worked out.
    let c0 = 0,
      c1 = 0,
      c2 = 0,
      c3 = 0
    const at = (F: Float32Array) =>
      F[I] * c0 + F[I + 1] * c1 + F[I + NX] * c2 + F[I + NX + 1] * c3
    /** The same so many units further up. */
    const above = (F: Float32Array, d: number) => {
      const n = I - Math.round((d * 2) / cell) * NX
      return F[n] * c0 + F[n + 1] * c1 + F[n + NX] * c2 + F[n + NX + 1] * c3
    }
    const boxes = (all: [number, number, number, number][] = []) =>
        all
          .map((box) => box.map((v) => v * M))
          .filter(
            ([a, b, w, h]) =>
              a < ox + span && a + w > ox && b < oy + span && b + h > oy,
          ),
      jetties = boxes(this.world.jetties),
      slipways = boxes(this.world.slipways),
      platforms = (this.world.platforms ?? []).filter(
        ([x0, y0, x1, y1]) =>
          x0 * M < ox + span &&
          x1 * M > ox &&
          Math.min(y0, y1) * M - 60 < oy + span &&
          Math.max(y0, y1) * M + 60 > oy,
      ),
      frozen =
        (win || bare) &&
        this.lakes.some((l) => meets(l, ox, oy, ox + span, oy + span))
    const W2 = this.W * 2,
      H2 = this.H * 2
    let ca = 0,
      cb = 0
    const cover = (x: number, y: number) => {
      const at = (x / 4 - this.left * 2) | 0,
        hard =
          this.world.land[
            pixelOf(
              this.images.land,
              Math.max(0, Math.min(W2 - 1, at)),
              Math.min(H2 - 1, (y / 4) | 0),
            )
          ]
      // What people have paved has a straight edge.
      if (STRAIGHT.has(hard)) return hard
      const i = Math.max(0, Math.min(W2 - 1, (x / 4 - this.left * 2 + ca) | 0)),
        j = Math.max(0, Math.min(H2 - 1, (y / 4 + cb) | 0))
      const v = this.world.land[pixelOf(this.images.land, i, j)]
      return STRAIGHT.has(v) ? hard : v
    }
    const weeds = list(
      bare || this.season === 'herbst'
        ? ['#5f6b2a', '#8a8434', '#b09a44', '#ffd24a']
        : ['#4c6b2a', '#5f8f2f', '#86b043', '#ffd24a'],
    )
    const gutter = list(win ? ['#a7b3c5', '#8f9cb0'] : ['#8f8b86', '#75716d']),
      stem =
        this.season === 'fruehling'
          ? list(['#5f9f45', '#79b552', '#47833a'])
          : null,
      grown = rgb('#3f8a35'),
      petals = list(S.fl ?? ['#a583dc', '#e0701c', '#c85a78', '#ffc020']),
      soil = list(['#604833', '#7a5f44', '#47341f']),
      ivy = list(['#1f4a2c', '#2b5f35', '#3a7a40', '#5a9a4c'])
    for (let j = 0; j < N; j += gap)
      for (let i = 0; i < N; i += gap) {
        const x = ox + i / 2,
          // Patterns count from here, so it must not be below zero.
          X = x * 2 + (x < 0 ? PATTERNS : 0),
          Y = oy * 2 + j,
          y = Y / 2,
          fx = i / 2 / cell,
          fy = (j / 2 + TOP) / cell
        let k = null,
          light = 1,
          dusk = 1,
          high = 0,
          swept = false
        I = (fy | 0) * NX + (fx | 0)
        p = fx - (fx | 0)
        q = fy - (fy | 0)
        c0 = (1 - p) * (1 - q)
        c1 = p * (1 - q)
        c2 = (1 - p) * q
        c3 = p * q
        const w = at(Fw)
        let r = at(Fr),
          s = at(Fs)
        const e = at(Fe),
          rd = Fd ? at(Fd) : 99,
          h = hash(X, Y, 4)
        // Their own straight edges take the place of the frayed ones of paths and streets.
        if (jetties.some((box) => beside(box, x, y))) s = 99
        if (slipways.some((box) => beside(box, x, y))) r = 99
        for (const [a, b, wide, long] of jetties)
          if (x >= a && x < a + wide && y >= b && y < b + long)
            k =
              wide > long
                ? plankAt(Y - b * 2, X - a * 2, long * 2, win)
                : plankAt(X - a * 2, Y - b * 2, wide * 2, win)
        if (!k)
          for (const [a, b, wide, long] of slipways)
            // In winter it ends at the ice.
            if (
              x >= a &&
              x < a + wide &&
              y >= b &&
              y < b + long &&
              !((win || bare) && w < -6)
            )
              k = rampAt(X - a * 2, Y - b * 2, wide * 2, -w, win)
        for (const deck of platforms) k = platformAt(deck, x, y, win) ?? k
        if (!k && rd < (w < 3 ? 13 : 10)) {
          const [d, t] = GameMap.along(rails, x, y),
            c = GameMap.rail(d, t)
          if (c) k = rgb(c)
          // A small bridge of steel carries the track over a stream.
          else if (w < 3 && rd < 13)
            k = d < 10 ? rgb(h < 0.2 ? '#4a4038' : '#5b5048') : rgb('#76806a')
        }
        // Ivy grows above both ends of a tunnel.
        if (!k)
          for (const t of mouths) {
            const at = t.at(x, y)
            if (!at || Math.abs(at.off) > t.half + 4) continue
            const far = Math.min(at.along, t.long - at.along)
            if (far < 0 || far > t.lid) continue
            const leaf = hash(X >> 2, (Y + ((X >> 2) % 2) * 2) >> 2, 88),
              vein = (X + Y) % 4 === 0
            k = win
              ? G[leaf < 0.3 ? 2 : vein ? 0 : 1]
              : ivy[leaf < 0.2 ? 0 : leaf > 0.85 ? 3 : vein ? 1 : 2]
          }
        // Rails, jetties and platforms lie above the street and its kerb.
        const laid = k !== null
        if (!k && r < 0) {
          const [md, mt] = main.length ? GameMap.along(main, x, y) : [99, 0],
            [td, tt] = through.length ? GameMap.along(through, x, y) : [99, 0],
            [hd, ht] = three.length ? GameMap.along(three, x, y) : [99, 0],
            big = md < 48 || hd < 48,
            sides =
              !big && edged.length > 0 && GameMap.along(edged, x, y)[0] < 44
          // Asphalt with its grit, and a gutter of small stones along the kerb.
          const stones =
            cobbled >= 0 &&
            pixelOf(
              this.images.land,
              Math.max(0, Math.min(W2 - 1, (x / 4 - this.left * 2) | 0)),
              Math.min(H2 - 1, (y / 4) | 0),
            ) === cobbled
          k = stones
            ? cobbleAt(X, Y, 0.3)
            : h < 0.05
              ? as[4]
              : h < 0.12
                ? as[1]
                : h > 0.95
                  ? as[3]
                  : as[0]
          if (h > 0.992 && !stones) k = gutter[0]
          if (e < 1.5 && r > -2.5) {
            const across =
              Math.abs(above(Fr, 1) - r) > Math.abs(Fr[I + 1] - Fr[I])
            k =
              r < -2 || (across ? X : Y) % 7 === 0 || r > -0.5
                ? gutter[1]
                : h < 0.2
                  ? gutter[1]
                  : gutter[0]
          } else if (r > -1) k = as[3]
          // A third lane ends with its line, or that would go around the corner.
          const beside = sides || md < 48 || hd < 42
          if (beside && r > -6 && r < -4.7 && h > 0.04) k = as[2]
          if (
            (md < 1 || (td < 0.75 && !big && !sides)) &&
            (big ? mt : tt) % (big ? 72 : 48) < (big ? 40 : 24) &&
            h > 0.06
          )
            k = as[2]
          // Two lines part three lanes.
          if (Math.abs(hd - THIRD) < 1 && ht % 72 < 40 && h > 0.06) k = as[2]
          for (const [a, b, u, v, wide, ford] of zebras) {
            const m = (x - a * M) * u + (y - b * M) * v,
              n = (y - b * M) * u - (x - a * M) * v
            // At traffic lights two broken lines show where to walk.
            if (ford) {
              if (Math.abs(m) >= 15 || Math.abs(n) >= (wide * M) / 2 - 1)
                continue
              const line = Math.abs(m) > 13 && ((n % 8) + 8) % 8 < 4
              k = line && h > 0.05 ? as[2] : as[h < 0.1 ? 1 : 0]
            } else if (Math.abs(m) < 14 && Math.abs(n) < (wide * M) / 2 - 2)
              k = ((n % 8) + 8) % 8 < 4 && h > 0.05 ? as[2] : as[0]
          }
          if (marked(x, y) && h > 0.06) k = as[2]
          // A line on the right-hand lane, where the traffic waits.
          for (const [a, b, u, v, wide, all] of lights) {
            const m = (x - a * M) * u + (y - b * M) * v,
              n = (y - b * M) * u - (x - a * M) * v
            if (
              Math.abs(m) < 2 &&
              n > (all ? 3 - (wide * M) / 2 : 2) &&
              n < (wide * M) / 2 - 3
            )
              k = as[2]
          }
          for (const [a, b, u, v] of drains) {
            const m = (x - a * M) * u + (y - b * M) * v,
              n = (y - b * M) * u - (x - a * M) * v
            if (Math.abs(m) < 3 && Math.abs(n) < 2)
              k =
                Math.abs(m) > 2.4 || Math.abs(n) > 1.4
                  ? as[4]
                  : Math.floor(m * 2 + 60) % 3
                    ? [38, 38, 44]
                    : [116, 116, 124]
          }
          // It gets darker on the way into a tunnel.
          for (const t of mouths) {
            const at = t.at(x, y)
            if (!at || Math.abs(at.off) > t.half + 2) continue
            const far = at.along < 0 ? -at.along : at.along - t.long
            if (far > -2 && far < SHADE)
              dusk *= 0.16 + 0.84 * Math.max(0, far / SHADE) ** 0.7
          }
          // What else lies on the street in winter is in streetsnow.ts.
          if (win && r > -5 && noise(x, y, 16, 51) > 0.45 + Math.abs(r) / 12)
            k = G[0]
        }
        if (!k && r < 2.4 && e < 0) {
          // Kerb stones, a metre long, with a lit edge and a dark foot
          const across =
            Math.abs(Fr[I + NX] - Fr[I]) > Math.abs(Fr[I + 1] - Fr[I])
          k =
            r < 0.5
              ? kerb[1]
              : (across ? X : Y) % 16 === 0
                ? kerb[1]
                : r > 1.9
                  ? sl[2]
                  : h < 0.1
                    ? sl[0]
                    : kerb[0]
        }
        // Weeds in the joint between the street and its kerb, in blotches
        if (!laid && !win && r > -3.5 && r < 4 && coarse === 1) {
          const b = Math.floor(Y / 7),
            dX = (Fr[I + 1] - Fr[I]) / cell / 2,
            dY = (Fr[I + NX] - Fr[I]) / cell / 2
          for (let m = 0; m < 2; m++)
            for (let n = 0; n < 2; n++) {
              const a = Math.floor(X / 7) + n,
                u = hash(a, b + m, 951)
              if (u > 0.55) continue
              const foot = (b + m) * 7 + ((hash(a, b + m, 952) * 5) | 0),
                mid = a * 7 + ((hash(a, b + m, 953) * 5) | 0),
                dx = X - mid,
                up = foot - Y,
                at0 = r - dx * dX + up * dY
              if (at0 < -0.9 || at0 > 0.9) continue
              if (noise(mid, foot, 46, 954) + u * 0.2 < 0.62) continue
              const blade = Math.abs(dx),
                tall =
                  4 +
                  hash(a, b + m, 957) * 6 -
                  blade * 1.2 -
                  hash(mid + dx, foot, 955) * 3
              if (up < 0 || up > tall || blade > 4) continue
              if (up > 1 && (dx + up) % 2 && blade > 1) continue
              const gold = !bare && this.season !== 'herbst' && u < 0.07
              k =
                gold && up > 4 && blade < 2
                  ? weeds[3]
                  : weeds[up < 2 ? 0 : hash(X, Y, 956) < 0.5 ? 1 : 2]
            }
        }
        if (!k)
          for (const island of islands) {
            const part = onIsland(island, x, y, r),
              crumb = hash(X >> 1, Y >> 1, 139)
            if (part === 'bed')
              k = win
                ? crumb < 0.12
                  ? soil[1]
                  : G[crumb > 0.6 ? 3 : 1]
                : r < 3.2 || crumb < 0.16
                  ? soil[2]
                  : soil[crumb > 0.86 ? 1 : 0]
            else if (part === 'edging') k = clinker[X % 8 === 0 ? 0 : 4]
            else if (part) k = clinker[clinkerAt(X, Y)]
          }
        if (
          !k &&
          e < 0 &&
          !win &&
          tarred.some(([half, line]) => GameMap.along(line, x, y)[0] < half)
        )
          k =
            e > -0.8
              ? sl[2]
              : tar[
                  h < 0.07 ? 1 : h > 0.93 || noise(x, y, 40, 61) > 0.72 ? 2 : 0
                ]
        if (!k && e < 0) k = sl[e > -0.8 ? 2 : slabAt(X, Y)]
        if (!k && s < 0) {
          if (w < 0)
            // The deck of a footbridge, with moss and earth in its joints
            k =
              s > -1.5 && h < 0.5
                ? damp[0]
                : hash(X >> 1, Y >> 1, 8) < 0.12
                  ? deck[2]
                  : h > 0.86
                    ? deck[1]
                    : deck[0]
          else {
            const g2 = hash(X >> 1, Y >> 1, 6)
            k =
              s > -1.2
                ? P[3]
                : s > -3.5
                  ? P[1]
                  : g2 < 0.03
                    ? P[3]
                    : h < 0.06
                      ? P[1]
                      : h < 0.13
                        ? P[2]
                        : Fn[I] > 0.6
                          ? P[2]
                          : P[0]
          }
        }
        if (!k && frozen && w < -1.5) k = iceAt(X, Y, w)
        if (!k && w < 0) {
          const near = streams.length ? GameMap.flow(streams, x, y) : null,
            // Still water has no current; its waves lie level.
            [side, t] = near && Math.abs(near[0]) < 32 ? near : [y, x * 0.4],
            still = !near || Math.abs(near[0]) >= 32,
            pool = noise(t, 0, 46, 12),
            grain = hash(X >> 1, Y >> 1, 14),
            reach = 3 + noise(x, y, 9, 13) * 2.4
          // How many units below the northern bank does this place lie?
          let face = 9
          for (let d = 1; d < 6; d++)
            if (above(Fw, d) >= 0) {
              face = d * 2
              break
            }
          if (face <= reach + 2) {
            // The bank: grass hangs over a face of earth with roots and stones.
            const v = face / (reach + 2)
            k =
              v < 0.45
                ? hash(X, 3, 15) < 0.55
                  ? damp[1]
                  : damp[0]
                : grain < 0.09
                  ? pebble[2]
                  : hash(X >> 1, Y >> 3, 16) < 0.16
                    ? bank[1]
                    : v > 0.8
                      ? bank[1]
                      : h < 0.16
                        ? bank[2]
                        : bank[0]
          } else {
            const depth = -w / 17 + (pool - 0.5) * 0.9 + (h - 0.5) * 0.1,
              streak = noise(t, side * 5 + 900, 15, 9),
              gravel =
                !still && w > -7 && noise(t + (side > 0 ? 400 : 0), 7, 38, 17)
            if (gravel && gravel > 0.66 && w > -2 - (gravel - 0.66) * 22)
              // A bank of gravel inside a bend
              k = grain < 0.2 ? pebble[2] : grain > 0.72 ? pebble[1] : pebble[0]
            else if (win && w > -2.6 - noise(x, y, 11, 18) * 3)
              // Ice along the edge
              k = w > -1 || grain < 0.12 ? G[2] : wa[2]
            else if (w > -1) k = h < 0.4 ? bank[1] : damp[1]
            else if (depth < 0.24)
              k = grain < 0.24 ? bed[2] : grain > 0.7 ? bed[1] : bed[0]
            else
              k =
                depth > 0.78
                  ? wa[3]
                  : depth < 0.36 && (X + Y) % 2
                    ? bed[0]
                    : wa[0]
            // Light on the water, along the current; over shallow stones it breaks.
            if (w < -2) {
              if (streak > 0.74) k = h < 0.35 ? wa[2] : wa[1]
              else if (!still && pool < 0.3 && streak > 0.6 && h < 0.4)
                k = wa[2]
            }
            // The bank and a bridge throw their shadow.
            if (face < reach + 5) light = 0.8
            if (Math.min(r, e, s + 1) < 6) light = 0.62
          }
        }
        if (!k && rd < 19) {
          const m = hash((X + ((Y >> 1) % 2)) >> 1, Y >> 1, 32)
          k = h < 0.12 ? ba[2] : m < 0.25 ? ba[2] : m < 0.5 ? ba[1] : ba[0]
        }
        if (!k) {
          light = 1 + at(Fl)
          ca = at(Fa)
          cb = at(Fb)
          const v = cover(x, y),
            edge = Math.min(w, r, s, e) < 1.2
          if (crops[v]) {
            const c = crops[v],
              rim =
                cover(x, y + 3) !== v ||
                cover(x - 2, y) !== v ||
                cover(x + 2, y) !== v,
              lane = (X / 2) % 190,
              track = (lane > 176 && lane < 180) || lane > 186
            if (v === 'furrow') {
              const m = (Y + ((Fn[I] * 14) | 0)) % 13
              k =
                m < 2
                  ? c[2]
                  : m === 3 || m === 4
                    ? c[1]
                    : h < 0.08
                      ? c[2]
                      : h > 0.95
                        ? c[1]
                        : c[0]
            } else if (v === 'beet') {
              const m = Y % 22,
                u = (X + ((Y / 22) | 0) * 9) % 20,
                d = Math.hypot(u - 7, m - 10)
              k =
                !win && !bare && d < 6.5 + hash(u, m, 9) * 1.5
                  ? u === 7 || Math.abs(Math.abs(u - 7) - Math.abs(m - 10)) < 1
                    ? c[1]
                    : m < 9 && h > 0.35
                      ? c[1]
                      : grown
                  : m > 17 && m < 20
                    ? c[2]
                    : h < 0.06
                      ? c[2]
                      : c[0]
            } else {
              const c2 = v === 'wheat' && stem ? stem : c,
                u = X % 9,
                n = hash((X / 9) | 0, (Y / 7) | 0, 43),
                m = (Y + ((n * 7) | 0)) % 7
              if (v === 'maize' && !win && !bare) {
                const a = Math.abs(u - 4)
                k =
                  a === 0
                    ? c[1]
                    : m === a || m === a + 3
                      ? c[1]
                      : a === 4
                        ? c[2]
                        : h < 0.25
                          ? c[2]
                          : c[0]
                if (n > 0.9 && m < 2 && a < 2) k = [220, 190, 90]
              } else
                k =
                  u === 8
                    ? c2[2]
                    : (u === 3 || u === 4) && m < 4
                      ? c2[1]
                      : (u === 2 && m === 1) || (u === 5 && m === 3)
                        ? c2[1]
                        : u === 6 && m > 4
                          ? c2[2]
                          : h < 0.1
                            ? c2[2]
                            : c2[0]
              if (track) k = h < 0.3 ? c2[2] : win ? c2[0] : P[1]
            }
            if (rim || edge) k = edge ? G[3] : c[2]
          } else if (v === 'yard') {
            const m = hash(X >> 1, Y >> 1, 6),
              rim =
                cover(x, y - 3) !== v ||
                cover(x, y + 3) !== v ||
                cover(x - 3, y) !== v ||
                cover(x + 3, y) !== v
            k = rim
              ? P[1]
              : m < 0.02
                ? P[3]
                : h < 0.07
                  ? P[1]
                  : h > 0.92 || Fn[I] > 0.6
                    ? P[2]
                    : P[0]
          } else if (v === 'concrete') {
            // Slabs of five metres, with tracks of tyres and lost straw
            const m = hash(X >> 2, Y >> 1, 46),
              joint = X % 80 < 1 || Y % 80 < 1,
              dirt = Fn[I] > 0.58
            k = joint
              ? co[2]
              : !win && m < (dirt ? 0.05 : 0.012)
                ? co[3]
                : h < 0.08
                  ? co[1]
                  : h > 0.95
                    ? co[2]
                    : dirt
                      ? co[4]
                      : co[0]
            if (!win && h > 0.06 && marks.length && marked(x, y)) k = as[2]
          } else if (v === 'forecourt') {
            const { x: a, y: b } = this.gateway!,
              rim =
                y > b &&
                (cover(x - 3, y) !== v ||
                  cover(x + 3, y) !== v ||
                  cover(x, y - 3) !== v ||
                  cover(x, y + 3) !== v)
            k = forecourt(x - a, y - b, rim, win)
            swept = true
          } else if (v === 'barn') {
            k =
              this.byre && y <= this.byre.y
                ? byreFloor(this.byre, x, y)
                : shedFloor(x - this.shed!.x, y - this.shed!.y)
            swept = true
          } else if (v === 'cobbles') {
            k = cobbleAt(X, Y)
            swept = true
          } else if (v === 'paving') {
            k = pavingAt(X, Y, x, y)
          } else if (v === 'gravel') {
            const m = hash(X >> 1, Y >> 1, 32)
            k = m < 0.12 ? ba[2] : h < 0.22 ? ba[1] : ba[0]
          } else if (v === 'soil') k = earthAt(X, Y, Fn[I], win)
          else if (v === 'sand')
            k = win
              ? G[0]
              : rgb(h < 0.07 ? '#d9c07f' : h < 0.16 ? '#f6e6b6' : '#ecd69a')
          else if (v === 'pitch')
            k =
              this.pitch(fields, x, y, G, win) ||
              (edge ? G[3] : h < 0.1 ? G[1] : G[0])
          else {
            const c = v === 'forest' ? forest : G,
              blade = hash(X, ((Y + ((hash(X, 7) * 5) | 0)) / 5) | 0, 11),
              n = Fn[I] + (hash(X >> 2, Y >> 2, 2) - 0.5) * 0.16
            k = edge
              ? c[3]
              : blade < 0.06
                ? c[2]
                : blade < 0.17
                  ? c[1]
                  : blade > 0.9
                    ? c[3]
                    : n > (v === 'meadow' ? 0.45 : 0.62)
                      ? c[1]
                      : c[0]
            // Beds of dark earth with crumbs, cut out of the lawn with a clean edge
            const t = v === 'grass' && !edge ? at(Ft) : 9
            if (t < 0 && coarse > 1 && !win && !bare) {
              // The flowers themselves are not shown from further away.
              const dot = hash((X / gap) | 0, (Y / gap) | 0, 139)
              k =
                dot < 0.25
                  ? soil[0]
                  : dot < 0.84
                    ? grown
                    : petals[(noise(x, y, 26, 114) * 4) | 0]
            } else if (t < 0.7) {
              const crumb = hash(X >> 1, Y >> 1, 139)
              k = win
                ? t < 0 && crumb < 0.14
                  ? soil[1]
                  : G[t < 0 && crumb > 0.6 ? 3 : 1]
                : t > 0
                  ? G[3]
                  : t > -0.8
                    ? soil[2]
                    : crumb < 0.16
                      ? soil[2]
                      : crumb > 0.86
                        ? soil[1]
                        : soil[0]
            }
            // The banks are covered with leaves, with bare earth in places.
            if (w < 22) {
              const wet = w + noise(x, y, 10, 19) * 13
              if (wet < 21) {
                // Each leaf has its own place in a loose grid; the lower ones lie on top.
                let leaf = 0,
                  part = 0
                for (let m = 0; m < 2; m++)
                  for (let n = -1; n < 2; n++) {
                    const b = Math.floor(Y / 4) + m,
                      a = Math.floor(X / 5) + n,
                      dx = X - a * 5 - hash(a, b, 24) * 5,
                      dy = Y - b * 4 + 1 - hash(b, a, 26) * 3,
                      size = 2 + hash(a, b, 27) * 1.6
                    if (Math.abs(dx) + Math.abs(dy) * 1.4 < size) {
                      leaf = 1 + hash(a, b, 28)
                      part = dy
                    }
                  }
                if (noise(x, y, 15, 25) > 0.76 && !win)
                  k = h < 0.15 ? bank[2] : h < 0.5 ? bank[1] : bank[0]
                else if (leaf) k = part < 0 && leaf > 1.35 ? damp[2] : damp[0]
                else if (wet < 15) k = damp[1]
              }
            }
          }
          // The heights are dry and pale, the low ground is lush.
          if (!win && !crops[v] && !BARE.has(v))
            // Faded grass would look like sand if it got much paler.
            high = (at(Fz) - this.world.lowest - 20) * (bare ? 0.2 : 1)
        } else if (w >= 0 || light === 1) light = 1 + at(Fl) * 0.6
        // In a thaw the last snow lies in patches, not on what people walk and drive on.
        let white = win
        if (
          this.thaw &&
          !swept &&
          w >= 1 &&
          r >= 2.4 &&
          Math.min(e, s) >= 0 &&
          rd >= 19 &&
          at(Ft) > 1
        ) {
          const lies =
            noise(x, y, 46, 200) * 0.72 +
            noise(x, y, 11, 201) * 0.28 +
            (h - 0.5) * 0.04
          if (lies > 0.52) {
            k = lies < 0.535 ? patch[3] : patch[h < 0.14 ? 1 : 2]
            high = 0
            white = true
          }
        }
        // Snow is nearly white already.
        if (white && light > 1) light = 1 + (light - 1) * 0.25
        const o = ((j / gap) * n + i / gap) * 4,
          pale = Math.max(0, Math.min(1, high / 45))
        // Shade is a little blue.
        light *= dusk
        D[o] = k[0] * light * (1 + pale * 0.16)
        D[o + 1] = k[1] * light * (1 + pale * 0.03)
        D[o + 2] = k[2] * (light < 1 ? light * 0.7 + 0.3 : light)
        D[o + 3] = 255
      }
    if (gap === coarse) g.putImageData(id, 0, 0)
    else {
      const m = N / coarse,
        half = g.createImageData(m, m)
      for (let j = 0; j < m; j++)
        for (let i = 0; i < m; i++)
          for (let k = 0; k < 4; k++) {
            const o = (j * n + i) * 8 + k
            half.data[(j * m + i) * 4 + k] =
              (D[o] + D[o + 4] + D[o + n * 4] + D[o + n * 4 + 4]) / 4
          }
      g.putImageData(half, 0, 0)
    }
    // White lines between the parking bays, worn in places; snow hides them.
    for (const [x, y0, , y1] of this.world.bays ?? []) {
      const a = Math.round(x * M - ox)
      if (win || a < 0 || a >= span || y1 * M < oy || y0 * M > oy + span)
        continue
      const from = Math.max(0, y0 * M - oy),
        to = Math.min(span, y1 * M - oy)
      for (let b = Math.round(from); b < to; b++)
        if (hash(a + ox, (b + oy) >> 1, 63) > 0.08) R(g, a, b, 1, 1, '#dedbd2')
    }
    for (const [a, b, wide, long] of jetties)
      posts(g, a - ox, b - oy, wide, long, win)
    // Old stakes hold the banks in places.
    for (const [a, b, u, v, len, s] of streams)
      for (let n = Math.ceil(s / 5); n * 5 < s + len; n++) {
        if (hash(n >> 3, 1, 97) > 0.3 || hash(n, 2, 97) > 0.75) continue
        const side = hash(n >> 3, 4, 97) < 0.5 ? -1 : 1,
          x0 = a + u * (n * 5 - s),
          y0 = b + v * (n * 5 - s)
        for (let d = 3; d < 22; d += 0.5) {
          const x = half(x0 - v * side * d),
            y = half(y0 + u * side * d)
          if (this.water(x, y) < -0.5) continue
          if (
            this.paved(x, y) > 5 &&
            this.dirt(x, y) > 5 &&
            this.walk(x, y) > 5
          ) {
            const h = 4 + hash(n, 3, 97) * 3
            R(g, x - ox, y - oy - h, 2, h + 1, '#6b5238')
            R(g, x - ox, y - oy - h, 0.5, h, '#a08258')
            R(g, x - ox, y - oy - h, 2, 0.5, win ? '#fff' : '#c2a474')
          }
          break
        }
      }
    // Stones in the streams, with foam behind them
    for (const { x, y, u, v, big, mossy } of this.stonesIn(streams)) {
      g.save()
      g.translate(x - ox, y - oy)
      for (let i = 0; i < 7; i++)
        for (const m of [-1, 1])
          R(
            g,
            half(u * i * 1.4 - v * m * (big * 0.8 + i * 0.35)),
            half(v * i * 1.4 + u * m * (big * 0.8 + i * 0.35)),
            i < 3 ? 1.5 : 1,
            0.5,
            i < 4 ? '#eaf7fb' : win ? '#d3e8f3' : '#a4dcea',
          )
      disc(g, 0, 0.5, big + 0.5, big * 0.7 + 0.5, '#4a5a66')
      disc(g, 0, 0, big, big * 0.7, '#80828a')
      disc(g, -0.5, -0.5, big * 0.6, big * 0.35, win ? '#fff' : '#b4b6bc')
      if (!win && mossy) R(g, 0, -1, 1.5, 0.5, '#6f8f4c')
      g.restore()
    }
    // Tufts, flowers, stones and leaves, on a grid of the world so that chunks fit together.
    g.save()
    g.translate(-ox, -oy)
    const step = 12
    // They are too small to be seen from far away.
    for (
      let v = Math.floor((oy - 8) / step);
      v * step < oy + span + 8 && coarse < 4;
      v++
    )
      for (let u = Math.floor((ox - 8) / step); u * step < ox + span + 8; u++) {
        const x = (u * step + hash(u, v, 20) * step) | 0,
          y = (v * step + hash(u, v, 21) * step) | 0,
          k = hash(u, v, 22)
        if (
          this.water(x, y) < 6 ||
          this.paved(x, y) < 5 ||
          this.dirt(x, y) < 5 ||
          this.walk(x, y) < 5 ||
          (rails.length && GameMap.along(rails, x, y)[0] < 26)
        )
          continue
        const cover = this.cover(x, y),
          q =
            cover === 'forest' && S.leaf
              ? ['', '', ...['#6fb04c', '#2f652b']]
              : S.g
        if (
          !['grass', 'meadow', 'forest'].includes(cover) ||
          this.beds.edge(x, y) < 3
        )
          continue
        const lush = cover === 'meadow' ? 1 : 0.55
        if (hash(u, v, 23) > lush) continue
        if (k < 0.72)
          for (let b = 0; b < 9; b++) {
            const t = 2 + hash(u, b, v) * 3.5,
              a = x + b * 0.5,
              m = b < 4 ? -0.5 : b > 4 ? 0.5 : 0
            R(g, a, y + 3 - t / 2, 0.5, t / 2, q[b % 3 ? 3 : 0])
            R(g, a + m, y + 3 - t, 0.5, t / 2, q[b % 2 ? 2 : 1])
          }
        else if (
          S.fl &&
          k < 0.93 &&
          cover !== 'forest' &&
          noise(x, y, 50, 30) > 0.45
        ) {
          const f = S.fl[(hash(x >> 5, y >> 5) * 4) | 0]
          for (let b = 0; b < 3; b++) {
            const a = x + b * 3 - 2,
              d = y + hash(u, v, b) * 4
            R(g, a + 0.5, d + 1.5, 0.5, 2.5, S.g[3])
            R(g, a - 0.5, d, 2.5, 0.5, f)
            R(g, a + 0.5, d - 1, 0.5, 2.5, f)
            R(g, a, d - 0.5, 1.5, 1.5, f)
            R(g, a + 0.5, d, 0.5, 0.5, '#ffe88a')
          }
        } else if (k > 0.985) {
          disc(g, x, y, 3, 2, '#8b8f96')
          R(g, x - 2, y - 2, 3, 1, '#c4c8cc')
        } else if (this.season === 'herbst' && k > 0.8) {
          R(g, x, y, 3, 2, S.leaf![k > 0.9 ? 0 : 1][2])
          R(g, x + 1, y - 1, 1, 1, S.leaf![0][1])
        }
      }
    if (coarse < 4) this.litter(g, ox, oy)
    for (const [a, b] of close(this.world.manholes ?? [], 8)) {
      const x = half(a * M),
        y = half(b * M)
      disc(g, x, y, 4, 3, '#4a4851')
      disc(g, x, y, 3, 2, '#84818a')
      for (let a = -2; a < 3; a++)
        for (let b = -1.5; b < 2; b += 1)
          R(g, x + a + ((b + 1.5) % 2) * 0.5, y + b, 0.5, 0.5, '#4a4851')
    }
    // Cracks in the streets
    for (let v = Math.floor(oy / 90) - 1; v * 90 < oy + span + 90; v++)
      for (let u = Math.floor(ox / 90) - 1; u * 90 < ox + span + 90; u++) {
        const x = (u * 90 + hash(u, v, 60) * 90) | 0,
          y = (v * 90 + hash(u, v, 61) * 90) | 0,
          r = this.edge(1, x, y),
          k = hash(u, v, 62)
        if (r > -14) continue
        if (k >= 0.45 && k < 0.8) {
          let a = x,
            b = y
          for (let i = 0; i < 14; i++) {
            R(g, a, b, 2, 0.5, win ? '#707b90' : '#4e4c54')
            if (i % 5 === 2)
              line(g, a, b, a + 1, b + 4, 0.5, win ? '#707b90' : '#55535b')
            a += 2
            b += Math.round((hash(u, v, 70 + i) - 0.5) * 3)
          }
        }
      }
    // The walls of buildings meet the ground; all other shade is in `shade`.
    g.globalAlpha = 0.16
    g.fillStyle = '#1a2040'
    for (const o of this.between(oy - 20, oy + span + 20))
      if ('b' in o && !o.b.mall) g.fillRect(o.b.x * M, o.base - 4, o.b.w * M, 7)
    g.restore()
    return c
  }
  /** Where the shadows fall. */
  cast?: Cast
  /**
   * The shadows on a square of ground, as the sun stands now. They are a picture of their
   * own, so that the ground need not be drawn again when the sun moves on or hides.
   */
  shade(ox: number, oy: number, span: number, coarse = 1): Canvas {
    const shade = new Shade(ox, oy, span, span * Math.min(1, 2 / coarse)),
      { cast } = this
    if (!cast) return shade.picture(span)
    const near = LONGEST + 30
    for (const o of this.between(oy - near, oy + span + near + this.deepest)) {
      const { x0, x1, top } = frameOf(o)
      if (x1 < ox - near || x0 > ox + span + near || top > oy + span + near)
        continue
      if ('b' in o) shadeOfBuilding(shade, o.b, cast)
      else if ('f' in o) {
        const [kind, x, y, dx, dy] = o.f
        // Far away fences are too thin.
        if (coarse <= 2) shadeOfFence(shade, kind, [x, y], [dx, dy], cast)
      } else if ('hedge' in o) {
        for (const { x, y, r, low } of o.hedge.own)
          if (low)
            for (const up of [0, 0.8, 1.6, 2.4])
              shade.disc(
                x + cast.x * r * up,
                y + cast.y * r * up,
                r * (1 - up * 0.08),
                r * 0.6,
              )
      } else if ('wall' in o)
        shade.upright(o.wall.from, o.wall.to, o.wall.wall.kind.high, cast, 3)
      else if ('t' in o) this.shadeThing(shade, o, cast, coarse)
    }
    return shade.picture(span)
  }
  private shadeThing(
    shade: Shade,
    o: Placed & { t: Thing },
    cast: Cast,
    coarse: number,
  ) {
    const [kind, x] = o.t,
      tree = TREES.has(kind)
    // From further away all but the trees are too small.
    if (LEVEL.has(kind) || (coarse >= 4 && !tree)) return
    const { c, x: left, y: top } = this.item(o),
      manner = tree || SHRUBS.has(kind) ? 'turning' : mannerOf(c)
    shade.thing(
      c,
      x * M,
      // Of a turned bench the far end is its place.
      isTurned(o.t) ? top + c.h - 1 : o.base,
      x * M - left,
      manner === 'turning'
        ? 0
        : Math.min(
            c.h * 0.6,
            isTurned(o.t)
              ? LENGTH * M
              : ((YARD[kind]?.solid ?? SOLID[kind])?.[1] ?? 0.4) * M,
          ),
      manner,
      cast,
    )
  }
  /** Leaves in autumn and petals in spring lie below the trees. */
  private litter(g: Ctx, ox: number, oy: number) {
    const { season } = this
    if (season !== 'herbst' && season !== 'fruehling') return
    for (const o of this.between(oy - 40, oy + CHUNK + 40)) {
      if (!('t' in o)) continue
      const [kind, tx, ty] = o.t,
        x = tx * M,
        autumn = season === 'herbst'
      if (x < ox - 50 || x > ox + CHUNK + 50) continue
      const name = kind === 'tree' ? treeAt(this, tx, ty) : kind
      if (
        autumn
          ? !['tree', 'blossom'].includes(kind)
          : !['blossom', 'fruit'].includes(name)
      )
        continue
      const colours = autumn
        ? (FALLEN[name] ?? FALLEN.maple)
        : ['#ffe0ea', '#f6b6cb', '#fff6f4']
      for (let i = 0; i < 46; i++) {
        const a = hash(i, tx * 10, 121) * 6.28,
          r = Math.sqrt(hash(ty * 10, i, 122)) * 32,
          px = half(x + Math.cos(a) * r),
          py = half(o.base + Math.sin(a) * r * 0.6)
        // Streets are swept, and the water carries leaves away.
        if (this.water(px, py) < 1 || (this.paved(px, py) < 0 && i % 4))
          continue
        R(
          g,
          px,
          py,
          i % 3 ? 1 : 1.5,
          i % 2 ? 0.5 : 1,
          colours[i % colours.length],
        )
      }
    }
  }
  /** The whole map in plain colours, a pixel for every second metre. */
  plain(): Flat {
    const w = this.W / 2,
      h = this.H / 2,
      data = new Uint8ClampedArray(w * h * 4),
      { g: green, path } = SEASONS[this.season],
      winter = this.season === 'winter',
      plain: Record<string, string> = {
        meadow: green[1],
        forest: winter ? green[0] : '#498a39',
        yard: path[0],
        sand: winter ? green[0] : '#ecd69a',
        gravel: '#a39a8e',
        concrete: winter ? green[0] : '#b0aba0',
        paving: winter ? green[0] : '#b0aba0',
        cobbles: winter ? green[0] : '#8d8983',
        forecourt: '#c3bcb0',
        barn: '#8b857c',
      },
      colours = this.world.land.map((name) =>
        rgb(plain[name] ?? (winter ? undefined : CROPS[name]?.[0]) ?? green[0]),
      ),
      {
        edges: [water, asphalt, dirt],
        land,
      } = this.images,
      street = [103, 101, 109],
      earth = rgb(path[0]),
      blue = [63, 143, 196]
    // Millions of pixels, so nothing is put into lists here.
    for (let y = 0, o = 0; y < h; y++)
      for (let x = 0; x < w; x++, o += 4) {
        const k =
          pixelOf(asphalt, x * 2, y * 2) < 128
            ? street
            : pixelOf(dirt, x * 2, y * 2) < 128
              ? earth
              : pixelOf(water, x * 2, y * 2) < 128
                ? blue
                : colours[pixelOf(land, x * 4, y * 4)]
        data[o] = k[0]
        data[o + 1] = k[1]
        data[o + 2] = k[2]
        data[o + 3] = 255
      }
    return { w, h, data }
  }
  /** The same as a picture, with what spans the streets and the rails. */
  overview({ w, h, data } = this.plain()): Canvas {
    const [c, g] = raw(w, h)
    g.putImageData(new ImageData(data, w, h), 0, 0)
    g.strokeStyle = '#67656d'
    g.lineWidth = 6
    for (const line of (this.world.viaducts ?? []).flat()) {
      g.beginPath()
      for (const [x, y] of line) g.lineTo((x - this.left) / 2, y / 2)
      g.stroke()
    }
    g.strokeStyle = '#c9b8a8'
    g.lineWidth = 2
    for (const [x0, y0, x1, y1, side] of this.world.platforms ?? []) {
      g.beginPath()
      g.moveTo((x0 - this.left) / 2, y0 / 2 + side * 2)
      g.lineTo((x1 - this.left) / 2, y1 / 2 + side * 2)
      g.stroke()
    }
    c.w = this.W * M
    c.h = this.H * M
    return c
  }
  pitch(
    fields: World['pitches'],
    x: number,
    y: number,
    G: Rgb[],
    win: boolean,
  ) {
    // Lines and surface of a sports ground
    for (const [sport, cx, cy, u, v, long, wide] of fields) {
      const p = Math.abs((x - cx * M) * u + (y - cy * M) * v),
        q = Math.abs((y - cy * M) * u - (x - cx * M) * v),
        a = (long * M) / 2 - 10,
        b = (wide * M) / 2 - 10,
        white = [240, 240, 232]
      if (p > a + 10 || q > b + 10) continue
      const on = (c: number, d: number) => Math.abs(c - d) < 1,
        inside = p < a + 1 && q < b + 1
      if (sport === 'tennis') {
        const c = Math.min(a, 96),
          d = Math.min(b, 44),
          h = hash(x >> 1, y >> 1, 6)
        if (
          p < c + 1 &&
          q < d + 1 &&
          (on(p, c) ||
            on(q, d) ||
            (p < c && on(q, d * 0.75)) ||
            (p < 51 && q < d * 0.75 && (on(p, 51) || q < 1)))
        )
          return white
        if (p < 1.5 && q < d + 5) return [60, 60, 66]
        return win
          ? G[h < 0.2 ? 1 : 0]
          : h < 0.1
            ? [201, 110, 72]
            : h < 0.2
              ? [170, 82, 52]
              : [186, 95, 61]
      }
      if (sport === 'basketball') {
        if (
          inside &&
          (on(p, a) || on(q, b) || p < 1 || Math.abs(Math.hypot(p, q) - 14) < 1)
        )
          return white
        return win
          ? G[1]
          : x % 8 === 0 || y % 8 === 0
            ? [140, 72, 60]
            : [166, 88, 72]
      }
      if (sport === 'hopscotch') return painted(x - cx * M, y - cy * M, win, G)
      if (sport === 'trikes')
        return track(x - cx * M, y - cy * M, long * M, wide * M, win, G)
      if (sport === 'table_tennis') return win ? G[1] : [152, 148, 140]
      const ring = Math.hypot(p, q),
        box = Math.min(132, a * 0.32),
        high = Math.min(161, b * 0.7)
      if (
        inside &&
        (on(p, a) ||
          on(q, b) ||
          p < 1 ||
          Math.abs(ring - Math.min(73, b * 0.3)) < 1 ||
          ring < 2 ||
          (p > a - box && on(q, high)) ||
          (on(p, a - box) && q < high))
      )
        return white
      return Math.floor(((x - cx * M) * u + (y - cy * M) * v + 1e4) / 44) % 2
        ? G[1]
        : G[0]
    }
    return null
  }

  /** A tunnel to platforms: the lid with the tracks on it, what is below it, and its steps. */
  private underpass(tunnel: Underpass, still = false): Item[] {
    const [x0, y0, x1, y1] = tunnel.box.map((n) => n * M),
      [w, h] = [x1 - x0, y1 - y0],
      // A wall with the name on it, and below it the dark way in
      FRONT = 16,
      MOUTH = 18,
      WING = 12,
      [c, g] = mk(w, h + WING + 1),
      segs = this.near(this.world.rails, x0, y0, w, h, 60),
      top = h - FRONT - MOUTH
    for (let i = 0; i < w; i += 0.5) {
      for (let j = 0; j < top; j += 0.5) {
        const [d, t] = GameMap.along(segs, x0 + i, y0 + j),
          k = hash(x0 + i, (y0 + j) * 2, 32)
        R(
          g,
          i,
          j,
          0.5,
          0.5,
          GameMap.rail(d, t) ||
            (k < 0.25 ? '#877e74' : k < 0.5 ? '#b5ac9f' : '#a39a8e'),
        )
      }
      const side = Math.min(i, w - 0.5 - i),
        down = side < 10 ? FRONT + MOUTH + Math.min(WING, side * 1.2) : FRONT
      for (let m = 0; m < down; m += 0.5)
        R(g, i, top + m, 0.5, 0.5, concrete(x0 + i, m, FRONT))
      // The further in, the darker it is.
      for (let m = down; m < FRONT + MOUTH; m += 0.5) {
        const dark = 0.9 - ((m - FRONT) / MOUTH) * 0.6
        R(g, i, top + m, 0.5, 0.5, `rgba(30,30,38,${dark.toFixed(2)})`)
      }
      R(g, i, top, 0.5, 2, this.season === 'winter' ? '#ffffff' : '#d3d2cb')
      R(g, i, top - 0.5, 0.5, 0.5, '#2f2c2a')
      R(g, i, top + down, 0.5, 0.5, '#2f2c2a')
    }
    // Open in the north: only the coping of its far mouth is seen from here.
    if (tunnel.through)
      for (let i = 0; i < w; i += 0.5) {
        for (let m = 0; m < 5; m += 0.5)
          R(g, i, m, 0.5, 0.5, concrete(x0 + i, m, 5))
        R(g, i, 0, 0.5, 1.5, this.season === 'winter' ? '#ffffff' : '#d3d2cb')
        R(g, i, 5, 0.5, 0.5, '#2f2c2a')
      }
    nameplate(g, w / 2, top + 3, tunnel.name)
    return [
      { id: tunnel, c, x: x0, y: y0, base: 1e6 },
      // Nobody looks below the lid of a picture that stands still.
      ...(still
        ? []
        : [{ id: {}, c: inside(tunnel), x: x0, y: y0, base: -0.25 }]),
      ...tunnel.steps.map((s) => ({
        id: {},
        c: stairs(tunnel, s),
        x: x1,
        y: s[1] * M,
        base: -0.25,
      })),
    ]
  }

  /* The railway bridge, drawn above cars and people */
  bridge(near: number, reach: number) {
    const out: Item[] = []
    for (const [n, [a, b]] of this.world.railBridges.entries()) {
      if (this.decks.has(n) || near < a * M - reach || near > b * M + reach)
        continue
      this.decks.add(n)
      out.push(...this.deck(n))
    }
    return out
  }

  /** The bridges and tunnels that reach into a box, in units, for a picture that stands still. */
  decksIn(x: number, y: number, w: number, h: number) {
    return this.world.railBridges.flatMap(([a, b], n) =>
      a * M > x + w || b * M + 12 < x
        ? []
        : this.deck(n, true).filter((d) => d.y < y + h && d.y + d.c.h > y),
    )
  }

  private readonly spans = new Map<string, Item[]>()

  /** The pictures of one railway bridge: its deck, or the lid of a tunnel and what is below it. */
  private deck(n: number, still = false): Item[] {
    const kept = this.spans.get(`${n},${still}`)
    if (kept) return kept
    const out: Item[] = []
    this.spans.set(`${n},${still}`, out)
    {
      const [a, b, north, south] = this.world.railBridges[n]
      const tunnel = (this.world.underpasses ?? []).find(
        ({ box }) =>
          box[0] < b && box[2] > a && box[1] < south! && box[3] > north!,
      )
      if (tunnel) {
        out.push(...this.underpass(tunnel, still))
        return out
      }
      const lines = north === undefined ? this.through : this.world.rails,
        x0 = a * M,
        // Its eastern wall stands beyond the pavement.
        w = (b - a) * M + 12,
        ys = this.near(
          lines,
          x0,
          north === undefined ? -1e6 : north * M,
          w,
          north === undefined ? 2e6 : (south! - north) * M,
          0,
        ).flatMap(([px, py, u, v, len]) => {
          const f = (x: number) => py + (v * (x - px)) / u
          return [
            f(Math.max(x0, Math.min(px, px + u * len))),
            f(Math.min(x0 + w, Math.max(px, px + u * len))),
          ]
        })
      const y0 = (Math.min(...ys) - 34) | 0,
        h = (Math.max(...ys) + 64 - y0) | 0,
        [c, g] = mk(w, h),
        segs = this.near(lines, x0, y0, w, h, 60),
        // A light lets the cars through one way at a time where it is narrow.
        narrow = this.world.lights.some(
          ([x, y]) =>
            Math.abs(x - (a + b) / 2) < 15 && Math.abs(y * M - y0) < 30 * M,
        )
      // Between the outer edges of both tracks lies the deck.
      for (let i = 0; i < w; i += 0.5) {
        let top = 1e9,
          bottom = -1
        for (let j = 0; j < h; j++)
          if (GameMap.along(segs, x0 + i, y0 + j)[0] < 17) {
            top = Math.min(top, j)
            bottom = j
          }
        for (let j = top; j <= bottom; j += 0.5) {
          const [d, t] = GameMap.along(segs, x0 + i, y0 + j),
            h2 = hash(x0 + i, (y0 + j) * 2, 32)
          R(
            g,
            i,
            j,
            0.5,
            0.5,
            GameMap.rail(d, t) ||
              (h2 < 0.25 ? '#877e74' : h2 < 0.5 ? '#b5ac9f' : '#a39a8e'),
          )
        }
        for (const [y, n] of [
          [top - 7, 8],
          [bottom, 16],
        ]) {
          for (let m = 0; m < n; m += 0.5)
            R(g, i, y + m, 0.5, 0.5, concrete(x0 + i, m, n))
          // Red and white stripes warn of the low edge.
          if (narrow && n > 8)
            for (let m = n - 4; m < n; m += 0.5)
              R(g, i, y + m, 0.5, 0.5, stripe(x0 + i + m))
          R(g, i, y, 0.5, 2, '#d3d2cb')
          R(g, i, y + n, 0.5, 0.5, '#2f2c2a')
          R(g, i, y - 0.5, 0.5, 0.5, '#2f2c2a')
        }
        // The walls on both sides of the way through, sloping down with the bank.
        const side = Math.min(i, w - 0.5 - i)
        if (side < 12) {
          const down = Math.min(22, 8 + side * 1.6)
          for (let m = 0.5; m < down; m += 0.5)
            R(
              g,
              i,
              bottom + 16 + m,
              0.5,
              0.5,
              narrow && side >= 9
                ? stripe(x0 + i + m)
                : concrete(x0 + i, m + 16, 40),
            )
          R(g, i, bottom + 16 + down, 0.5, 0.5, '#2f2c2a')
        }
      }
      out.push({ id: this, c, x: x0, y: y0, base: 1e6 })
    }
    return out
  }

  /** Is this place, in metres, near a house? */
  homely(x: number, y: number) {
    return this.gardens.has((y >> 2) * this.W + (x >> 2))
  }
  /** The poster on the street lamp at this place, if it carries one. */
  posterAt(x: number, y: number): string | undefined {
    this.posters ??= this.hung()
    return this.posters.get(`${x},${y}`)
  }
  private hung() {
    const { season, postered, posterRound, notice } = this,
      school = this.world.buildings.find((b) => b.look === 'school')
    return postersIn(
      season,
      postered,
      posterRound,
      notice?.name,
      school && [school.x, school.y],
    )
  }
  /** The places of the lamps with a poster, in metres. */
  private get postered() {
    return (this.posterPlaces ??= posterPlaces(this))
  }
  /** The poster that can be read from here, in units, and where it hangs, in metres. */
  posterNear(x: number, y: number) {
    const at = readable(this.postered, x / M, y / M),
      name = at && this.posterAt(...at)
    return at && name ? { name, x: at[0], y: at[1] } : undefined
  }
  /** Hangs up the posters of a round and of a feast, each of them only once nobody sees its lamp. */
  turnPosters(
    round: number,
    seen: (x: number, y: number) => boolean,
    notice?: Notice,
  ) {
    if (round !== this.posterRound || notice?.name !== this.notice?.name) {
      this.posterRound = round
      // The date of the last one is still needed where its poster hangs.
      this.dates.set(notice?.name ?? '', notice?.date ?? '')
      this.notice = notice
      if (this.posters) this.postersDue = this.hung()
    }
    const due = this.postersDue
    if (!due || !this.posters) return
    for (const [x, y] of this.postered) {
      const key = `${x},${y}`,
        name = due.get(key)
      if (!name || seen(x * M, y * M)) continue
      this.posters.set(key, name)
      due.delete(key)
    }
    if (!due.size) this.postersDue = undefined
  }
  /** The beds of the gardens. */
  get beds() {
    return (this.laid ??= new Gardens(this))
  }
  /** Is the side of a bridge or a fence of wire here? */
  railed(x: number, y: number) {
    return !!this.rails
      .get(Math.floor(y / M) * this.W + Math.floor(x / M))
      ?.some((rail) => distanceTo(rail, x, y) < THICK)
  }
  /** Is there a table or the like in summer? Its room stays its own while it is put away. */
  tabled(x: number, y: number) {
    return this.outdoors.summer.has(
      Math.floor(y / M) * this.W + Math.floor(x / M),
    )
  }
  /** Does a house, a fence or another thing of the map stand at this place? */
  built(x: number, y: number) {
    const key = Math.floor(y / M) * this.W + Math.floor(x / M)
    return this.solids.has(key) || this.tabled(x, y) || this.atPost(x, y)
  }
  /** The pieces of the railway that are less than 30 units away from a place, and some more. */
  private railsAt(x: number, y: number): number[][] | undefined {
    if (!this.railSquares) {
      this.railSquares = new Map()
      const m = 30
      // All of them, also where a track leaves the map.
      for (const seg of this.near(this.world.rails, -1e9, -1e9, 2e9, 2e9, 0)) {
        const [a, b, u, v, len] = seg,
          c = a + u * len,
          d = b + v * len
        for (
          let j = Math.floor((Math.min(b, d) - m) / RAILS);
          j <= Math.floor((Math.max(b, d) + m) / RAILS);
          j++
        )
          for (
            let i = Math.floor((Math.min(a, c) - m) / RAILS);
            i <= Math.floor((Math.max(a, c) + m) / RAILS);
            i++
          ) {
            const key = j * 1e4 + i,
              there = this.railSquares.get(key)
            if (there) there.push(seg)
            else this.railSquares.set(key, [seg])
          }
      }
    }
    return this.railSquares.get(
      Math.floor(y / RAILS) * 1e4 + Math.floor(x / RAILS),
    )
  }
  private railSquares: Map<number, number[][]> | null = null
  /** Is this place on the railway? For single places, quicker than `railsNear`. */
  onRails(x: number, y: number): boolean {
    return this.railsFrom(x, y) < 26
  }
  /** Tells for places in a part of the map whether they are on the railway. */
  railsNear(x: number, y: number, w: number, h: number) {
    const rails = this.near(this.world.rails, x, y, w, h, 30)
    return (px: number, py: number) =>
      rails.length > 0 && GameMap.along(rails, px, py)[0] < 26
  }

  /** How far the nearest track of the railway is; beyond about 30 units just far. */
  railsFrom(x: number, y: number) {
    const rails = this.railsAt(x, y)
    return rails ? GameMap.along(rails, x, y)[0] : Infinity
  }

  /** Is there a house nearby? Only there someone puts lights on a fir. */
  private inGarden(x: number, y: number) {
    const key = y * 1e5 + x
    let known = this.gardened.get(key)
    if (known === undefined)
      this.gardened.set(
        key,
        (known = this.world.buildings.some(
          (b) =>
            b.form === 'haus' &&
            x > b.x - 9 &&
            x < b.x + b.w + 9 &&
            y > b.y - 6 &&
            y < b.y + b.h + 9,
        )),
      )
    return known
  }
  private readonly gardened = new Map<number, boolean>()
  /** The lights in this part of the map; those of the windows only up close. */
  lamps(x: number, y: number, w: number, h: number, windows = false): Lamp[] {
    const out: Lamp[] = []
    for (const at of this.lifted ? lampsOf(this.lifted) : [])
      out.push({ ...at, size: 90, strength: 0.9 })
    for (const o of this.between(y, y + h))
      if ('b' in o) {
        const { b, i } = o,
          left = b.x * M
        if (!windows || left > x + w || left + b.w * M < x) continue
        for (const [at, up] of this.lit(b, i))
          out.push({ x: left + at, y: o.base - up, size: 24, strength: 0.8 })
        if (this.advent)
          for (const { at, up, ...glow } of this.festive(b, i))
            out.push({ ...glow, x: left + at, y: o.base - up })
      } else if ('t' in o) {
        const [kind, tx, ty] = o.t,
          at = tx * M
        if (at < x || at > x + w) continue
        if (kind === 'street_lamp') {
          if (
            this.broken.size &&
            this.broken.has(`${at},${ty * M}`) &&
            flickers(at, performance.now() / 1000)
          )
            continue
          // The bright lamp, and what it throws on the ground.
          out.push({ x: at, y: o.base - 28, size: 22 })
          out.push({ x: at, y: o.base - 4, size: 92, strength: 0.85 })
          if (this.advent)
            out.push({ x: at + 7, y: o.base - 23, size: 26, strength: 0.9 })
          else if (wintry(this.season))
            out.push({
              x: at + 9,
              y: o.base - 25,
              size: 26,
              strength: 0.9,
              white: true,
            })
        } else if (kind === 'station_lamp') {
          out.push({ x: at, y: o.base - 40, size: 24 })
          out.push({ x: at, y: o.base - 4, size: 100, strength: 0.85 })
        } else if (kind === 'platform_roof') {
          out.push({ x: at, y: o.base - 30, size: 22, white: true })
          out.push({ x: at, y: o.base - 8, size: 90, strength: 0.8 })
        } else if (kind === 'yard_lamp') {
          out.push({ x: at, y: o.base - 62, size: 30 })
          out.push({ x: at, y: o.base - 4, size: 130, strength: 0.8 })
        } else if (kind === 'floodlight') {
          out.push({ x: at, y: o.base - MAST, size: 56, white: true })
          out.push({ x: at, y: o.base - 4, size: 190, strength: 0.8 })
        } else if (kind === 'station_canopy') {
          // Lamps below the roof, and bulbs along it at Christmas
          for (const aside of [-66, 0, 66])
            out.push({ x: at + aside, y: o.base - 14, size: 80, strength: 0.8 })
          if (this.advent)
            for (const aside of CANOPY_LIGHTS)
              out.push({ x: at + aside, y: o.base - 43, size: 16 })
        } else if (kind.startsWith('bus_roof'))
          out.push({ x: at, y: o.base - 14, size: 84, strength: 0.8 })
        else if (kind === 'beacon')
          out.push({ x: at, y: o.base - 23, size: 18, strength: 0.7 })
        else if (FLASHING.has(kind))
          out.push({ x: at, y: o.base - 26, size: 52, white: true })
        else if (kind === 'donkey_fountain') {
          // Lamps below the water, which also shine on the donkey
          const foot = ty * M
          for (const aside of [-22, 22])
            out.push({ x: at + aside, y: foot - 20, size: 46, strength: 0.7 })
          out.push({ x: at, y: foot - 50, size: 66, strength: 0.8 })
        } else if (kind === 'lantern')
          out.push({ x: at, y: o.base - 10, size: 26, strength: 0.75 })
        else if (kind === 'christmas_tree')
          out.push({ x: at, y: o.base - 45, size: 90 })
        else if (kind === 'spruce' && this.advent && this.inGarden(tx, ty))
          out.push({ x: at, y: o.base - 32, size: 48 })
        else if (windows && kind === 'planter' && this.advent)
          out.push({ x: at, y: o.base - 9, size: 13, strength: 0.8 })
        else if (kind in DECORATIONS)
          for (const { at: aside = 0, up, ...light } of shinesOf(
            kind,
            o.t[3] as number,
          ))
            out.push({ ...light, x: at + aside, y: o.base - up })
        else if (windows && kind === 'tree' && this.woundTree(tx, ty))
          out.push(
            { x: at, y: o.base - 30, size: 44, strength: 0.85 },
            { x: at, y: o.base - 6, size: 40, strength: 0.5 },
          )
        else if (windows && kind === 'bush' && this.bushShines(o, tx, ty))
          out.push({ x: at, y: o.base - 9, size: 22, strength: 0.75 })
      }
    return out
  }

  /** Around some trees in the gardens lights are wound all winter. */
  private woundTree(x: number, y: number) {
    return (
      wintry(this.season) &&
      hash(x * M, y * M, 540) < 0.16 &&
      this.homely(x, y) &&
      !this.stage(x, y)
    )
  }

  /** Many of the bushes around the houses wear lights in their season. */
  private litBush(x: number, y: number) {
    return (
      this.advent &&
      hash(x * M, y * M, 86) < 0.4 &&
      this.gardens.has((y >> 2) * this.W + (x >> 2))
    )
  }

  private bushShines(o: Placed, x: number, y: number) {
    if (!this.litBush(x, y)) return false
    let seen = this.seen.get(o)
    if (seen === undefined)
      this.seen.set(o, (seen = !this.hides(x * M, o.base - 9, o.base)))
    return seen
  }

  /** The numbers of the buildings that reach into the same strip of the map as `x`. */
  private strip(x: number): readonly number[] {
    const { buildings } = this.world
    if (this.stripsOf !== buildings) {
      this.stripsOf = buildings
      this.strips.clear()
      buildings.forEach((b, i) => {
        for (
          let n = Math.floor((b.x * M - 4) / STRIP);
          n <= ((b.x + b.w) * M + 4) / STRIP;
          n++
        ) {
          const list = this.strips.get(n)
          if (list) list.push(i)
          else this.strips.set(n, [i])
        }
      })
    }
    return this.strips.get(Math.floor(x / STRIP)) ?? []
  }
  private stripsOf?: readonly Building[]
  private readonly strips = new Map<number, number[]>()

  /** Whether a building in front of `foot` hides a place; all in units. */
  hides(x: number, y: number, foot: number) {
    const { buildings } = this.world
    return this.strip(x).some((i) => {
      const b = buildings[i]
      if (x <= b.x * M - 4 || x >= (b.x + b.w) * M + 4) return false
      const base = (b.y + b.h) * M
      return (
        base > foot &&
        y < base &&
        y > (isHouse(b) ? base - heightOf(b, i) : b.y * M - 8)
      )
    })
  }

  /** What shines on a building at Christmas and is not behind another one. */
  private festive(b: Building, id: number): Glow[] {
    let all = this.glows.get(b)
    if (!all) {
      const kind = this.chainOf(b, id),
        barn = b.form === 'scheune',
        w = b.w * M,
        base = (b.y + b.h) * M
      all = isHouse(b)
        ? festiveGlow(b, id)
        : kind
          ? glowsOf(kind, w, (x) =>
              // The gable of a barn rises to its middle.
              barn
                ? 40 + (w / 2 - Math.abs(x - w / 2)) * 0.72
                : shedFrame(b).wh - 2,
            )
          : []
      all = all.filter(
        ({ at, up }) => !this.hides(b.x * M + at, base - up, base),
      )
      this.glows.set(b, all)
    }
    return all
  }

  /** The middle of each lit window: from the left of the house and above the ground. */
  private lit(b: Building, id: number): (readonly [number, number, number?])[] {
    const state = this.lightsOf(id)
    if (ofEstate(b)) return hallLights(b, !!state)
    if (!state) return []
    if (b.look === 'station') return STATION_WINDOWS
    if (b.look === 'school') return schoolLights(b)
    if (b.look === 'fire') return FIRE_LIGHTS
    if (b.look === 'changing') return CHANGING_LIGHTS
    if (b.look === 'kita') return kitaLights(b)
    if (b.look === 'parish') return PARISH_LIGHTS
    if (b.look === 'toilets') return TOILET_LIGHTS
    if (b.look === 'town') return townLights(b)
    if (b.look === 'mall') return mallLights(b)
    if (b.look === 'market') return marketLights(b)
    if (b.look === 'shed') return SHED_LIGHTS
    if (b.look === 'byre') return byreLights(b)
    let all = this.windows.get(b)
    if (!all) {
      const base = (b.y + b.h) * M
      all =
        isHouse(b) || b.look === 'club'
          ? windowsOf(b, id)
              .flatMap(({ x, f, lit }, n): [number, number, number][] =>
                lit ? [[x, 13 + f * 23, n]] : [],
              )
              .filter(([x, up]) => !this.hides(b.x * M + x, base - up, base))
          : []
      this.windows.set(b, all)
    }
    return state === true ? all : all.filter(([, , n]) => state[n])
  }

  /* What stands on the ground */
  private between(y0: number, y1: number) {
    const out: Placed[] = []
    for (let r = Math.floor(y0 / M / 32); r <= Math.floor(y1 / M / 32); r++)
      for (const o of this.rows.get(r) || [])
        if (o.base >= y0 && o.base <= y1 && this.shows(o)) out.push(o)
    return out
  }
  private sprite<T extends { c: Canvas }>(key: string, make: () => T): T {
    if (this.coarse > 1) {
      const name = key + '@' + this.coarse,
        hit = this.small.get(name) as T | undefined
      if (hit) return hit
      if (performance.now() > this.until)
        return { ...LATE, c: (NOTHING ??= raw(0, 0)[0]) } as unknown as T
      const whole = make(),
        // Some pictures have finer pixels than the others.
        fine = whole.c.width / (whole.c.w * 2) || 1,
        small = { ...whole, c: reduce(whole.c, this.coarse * fine) }
      this.small.set(name, small)
      if (this.small.size > 3000)
        this.small.delete(this.small.keys().next().value!)
      return small
    }
    const s = (this.sprites.get(key) as T | undefined) ?? make()
    // The last ones used stay; a phone has no room for every house.
    this.sprites.delete(key)
    this.sprites.set(key, s)
    if (this.sprites.size > 500)
      this.sprites.delete(this.sprites.keys().next().value!)
    return s
  }
  /** The lights on a building where nobody lives; homes choose their own. */
  private chainOf(b: Building, i: number) {
    if (!this.advent || b.look) return
    return chainOf(i, b.form === 'garage' ? 0.4 : 0.75) ?? undefined
  }
  /** The picture of a large building has come from a helper. */
  keepBuilding(i: number, coarse: number, s: { c: Canvas; ov: number }) {
    if (coarse > 1) this.small.set(`${this.nameOf(i)}@${coarse}`, s)
    else this.sprites.set(this.nameOf(i), s)
  }
  /** Its picture is not needed here any more. */
  forget(i: number) {
    this.renew()
    this.sprites.delete(this.nameOf(i))
  }
  /** Asks for the large buildings near a part of the map before they are seen. */
  prepare(x: number, y: number, w: number, h: number, coarse: number) {
    if (!this.far) return
    this.large ??= this.world.buildings.flatMap((b, i): [Building, number][] =>
      b.w * b.h >= LARGE_GROUND ? [[b, i]] : [],
    )
    for (const [b, i] of this.large)
      if (
        b.x * M < x + w &&
        (b.x + b.w) * M > x &&
        b.y * M < y + h &&
        (b.y + b.h) * M > y &&
        !this.hasBuilding(i, coarse)
      )
        // Without a helper it is drawn when it is seen, not before.
        this.far(i, coarse)
  }
  private hasBuilding(i: number, coarse: number) {
    return coarse > 1
      ? this.small.has(`${this.nameOf(i)}@${coarse}`)
      : this.sprites.has(this.nameOf(i))
  }
  /** Under this name the picture of a building is kept; painted walls are another picture. */
  private nameOf(i: number) {
    return `b${i}${this.walls.get(i) ?? this.world.buildings[i].wall}`
  }
  building(built: Building, i: number): { c: Canvas; ov: number } {
    const wall = this.walls.get(i) ?? built.wall,
      b =
        wall === built.wall
          ? built
          : { ...built, wall, painted: true as const },
      key = `b${i}${wall}`
    if (
      this.far &&
      b.w * b.h >= LARGE_GROUND &&
      // A house that is tried out with other walls is not one of the map.
      this.world.buildings[i] === built &&
      !this.hasBuilding(i, this.coarse) &&
      this.far(i, this.coarse)
    )
      return { ...LATE, c: (NOTHING ??= raw(0, 0)[0]) }
    return this.sprite(key, () => {
      const lit = this.litHouses && this.lightsOf(i)
      if (b.look === 'station')
        return stationHouse(b, this.season === 'winter', !!lit)
      if (b.look === 'school')
        return schoolHouse(b, this.season === 'winter', !!lit)
      if (b.look === 'fire')
        return fireHouse(b, this.season === 'winter', !!lit)
      if (b.look === 'changing')
        return changingRooms(b, this.season === 'winter', !!lit)
      if (b.look === 'club')
        return clubFront(
          house(b, i, this.season, this.advent, lit),
          5 + doorsOf(b)[0],
        )
      if (b.look === 'kita')
        return kitaHouse(b, this.season === 'winter', !!lit)
      if (b.look === 'parish')
        return parishHouse(b, this.season === 'winter', !!lit)
      if (b.look === 'town')
        return townHouse(b, this.season === 'winter', !!lit)
      if (b.look === 'mall')
        return mallHouse(b, this.season === 'winter', !!lit)
      if (b.look === 'market')
        return marketHouse(b, this.season === 'winter', !!lit)
      if (b.look === 'toilets')
        return toiletHouse(b, this.season === 'winter', !!lit)
      if (b.look === 'shed')
        return machineShed(b, this.season === 'winter', !!lit)
      if (b.look === 'byre') return cowHall(b, this.season === 'winter', !!lit)
      if (ofEstate(b)) return estateBuilding(b, this.season === 'winter', !!lit)
      if (b.look) return farmBuilding(b, this.season === 'winter')
      const w = b.w * M,
        h = b.h * M,
        sn = this.season === 'winter',
        solid = ['weiss', 'creme', 'grau'].includes(b.wall) ? 'putz' : 'ziegel'
      const mat = b.wall === 'fach' ? undefined : 'ziegel',
        o = {
          w,
          season: this.season,
          roof: b.roof === 'anthrazit' ? 'schiefer' : b.roof,
          mat,
        }
      if (b.form === 'garage' || b.form === 'halle')
        return shed(b, w, h, solid, sn, this.chainOf(b, i), i)
      if (!isHouse(b)) {
        const gh = Math.round(w * 0.36),
          lights = this.chainOf(b, i),
          age = ageOf(i, true)
        const c = giebel({
          ...o,
          worn: {
            wall: (g, x, y, w, h) =>
              wornWall(g, x, y, w, h, i, age, mat ? 'brick' : 'other', []),
            roof: (g, W, D, fall) => wornGable(g, W, D, 0, fall, i, age),
          },
          lights: lights && ((g, W, edge) => chain(g, lights, 1, W - 1, edge)),
          wh: 42,
          D: Math.max(30, Math.min(150, h - gh - 8)),
          tor: true,
        })
        return b.brewery ? breweryFront(c) : c
      }
      const c = house(b, i, this.season, this.advent, lit)
      // The wall begins behind the edge of the roof.
      if (!b.pub) return c
      return (b.pub === 2 ? tavernaFront : pubFront)(c, 5 + doorsOf(b)[0])
    })
  }
  /** What a house would look like with other walls. */
  housePainted(i: number, wall: string) {
    const b = { ...this.world.buildings[i], wall, painted: true as const }
    return house(
      b,
      i,
      this.season,
      this.advent,
      this.litHouses && this.lightsOf(i),
    )
  }
  /** Takes over the walls of all painted houses; false if nothing has changed. */
  repainted(walls: ReadonlyMap<number, string>): boolean {
    const before = this.walls
    if (
      walls.size === before.size &&
      [...walls].every(([i, wall]) => before.get(i) === wall)
    )
      return false
    this.walls = walls
    this.renew()
    return true
  }
  /** The full picture of a tree, also when the map is seen from further away. */
  whole(kind: string, x: number, y: number): Canvas {
    const { coarse } = this
    this.coarse = 1
    try {
      return this.thing(kind, x, y).c
    } finally {
      this.coarse = coarse
    }
  }
  /** The groups of bins of which one stands at the street now, by their places. */
  binsOut: ReadonlySet<string> = new Set()
  thing(kind: string, x: number, y: number, more?: string[] | string | number) {
    if (kind.startsWith('bins') && this.binsOut.has(`${x},${y}`)) kind += '_out'
    const v = ((x * 7 + y) | 0) % 6,
      sn = this.season === 'winter',
      names: Record<string, string> = {
        spruce: 'tanne',
        willow: 'weide',
        pollard: 'kopfweide',
        ivy_tree: 'efeu',
        blossom:
          this.season === 'fruehling'
            ? 'bluete'
            : this.season === 'herbst'
              ? 'gelb'
              : 'laub',
      }
    if (kind in DECORATIONS) {
      const turn = turnOf(kind, performance.now()),
        wide = Number(more ?? 0)
      return this.sprite(`${kind}${turn},${wide}`, () => {
        const c = DECORATIONS[kind].draw(this.season, turn, wide)
        return { c, dx: c.w / 2 }
      })
    }
    const look = stowedAt(kind, x, y, this.season)
    if (look >= 0)
      return this.sprite(`${kind} stowed${look}`, () => {
        const c = stowed(kind, look, sn)
        return { c, dx: c.w / 2 }
      })
    // Every other second, half of the lights is brighter.
    const phase = Math.floor(performance.now() / 1000) % 2
    if (kind === 'christmas_tree')
      return this.sprite(kind + phase, () => ({
        c: christmasTree(sn, phase),
        dx: 40,
      }))
    if (kind === 'spruce' && this.advent && this.inGarden(x, y))
      return this.sprite('lit' + v + phase, () => ({
        c: litFir(this.season, v, phase),
        dx: 30,
      }))
    if (kind === 'tree' || (kind === 'spruce' && isPine(this, x, y))) {
      const name = kind === 'tree' ? treeAt(this, x, y) : 'pine',
        lit = kind === 'tree' && this.woundTree(x, y)
      return this.sprite((lit ? 'wound' : '') + name + v, () => {
        const c = species(this.season, name, v)
        return { c: lit ? wound(c) : c, dx: c.w / 2 }
      })
    }
    if (names[kind])
      return this.sprite(kind + v, () => ({
        c: tree(this.season, names[kind], v),
        dx: 30,
      }))
    if (kind === 'bush') {
      const seed = ((x * 5 + y) | 0) & 7,
        lit = this.litBush(x, y)
      return this.sprite((lit ? 'litbush' : 'bush') + seed, () => {
        const c = bush(this.season, seed)
        return { c: lit ? litBush(c, seed) : c, dx: 13 }
      })
    }
    if (kind === 'reeds')
      return this.sprite(kind + v, () => {
        const [c, g] = mk(14, 24)
        for (let k = 0; k < 5; k++) {
          const h = (12 + hash(v, k) * 10) | 0
          line(
            g,
            2 + k * 2.5,
            23,
            1 + k * 2.6 + hash(k, v) * 2,
            24 - h,
            1,
            sn ? '#b09a70' : k % 2 ? '#5a9a3c' : '#3c7a34',
          )
          if (k % 2) R(g, 1 + k * 2.5, 24 - h, 2, 5, '#7a4a2a')
        }
        return { c, dx: 7 }
      })
    if (kind === 'car')
      return this.sprite(
        'car' + (((x * 3 + y * 7) | 0) % 6) + ((y * 10) & 1),
        () => {
          const c = auto(
            PAINT[((((x * 3 + y * 7) | 0) % 6) + 6) % 6],
            (y * 10) & 1 ? 0 : 3,
            0,
            false,
          )
          return { c, dx: c.w >> 1 }
        },
      )
    if (kind === 'traffic_light') {
      const p = lightOf(Number(more)),
        // Who comes from the fields has priority under the railway.
        first =
          !more &&
          this.world.railBridges.some(
            ([a, b, c]) => !c && x > a - 15 && x < b + 15,
          )
      return this.sprite(kind + p + first, () => trafficLight(p, sn, first))
    }
    if (kind === 'pillar')
      return this.sprite(kind, () => ({ c: pillar(sn), dx: 13 }))
    if (kind === 'pool' || kind === 'pool_square') {
      const [shape, rim] = kind === 'pool' ? poolAt(x, y) : ['long', 0]
      return this.sprite(kind + shape + rim, () => {
        const c = pool(shape, rim, wintry(this.season), sn)
        return { c, dx: c.w / 2 }
      })
    }
    if (kind === 'trampoline')
      return this.sprite(kind, () => {
        const c = trampoline(sn)
        return { c, dx: c.w / 2 }
      })
    if (kind === 'station_canopy')
      return this.sprite(kind + (more ?? ''), () =>
        canopy(sn, this.advent, more as string | undefined),
      )
    if (kind === 'platform_roof')
      return this.sprite(kind + more, () => platformRoof(sn, Number(more)))
    if (kind === 'station_sign')
      return this.sprite(kind + (more ?? ''), () => {
        const [c, g] = mk(120, 40),
          [w, h] = stationSign(g, sn, more as string | undefined),
          [d, q] = mk(w, h)
        put(q, c, 0, 0)
        return { c: outline(d, '#2f2a20'), dx: (w >> 1) + 1 }
      })
    if (kind === 'summit')
      return this.sprite(kind + more, () =>
        summit(
          sn ? [...(more as string[]), 'Rodelhang'] : (more as string[]),
          sn,
        ),
      )
    if (kind === 'direction_sign')
      return this.sprite(kind + more, () => directionSign(more as string[]))
    if (kind === 'street_sign')
      return this.sprite(kind + more, () => streetSign(more as string[]))
    if (kind === 'spring') {
      // From afar one does not see the water move.
      const beat =
          this.coarse > 1 || this.still
            ? 0
            : Math.floor(performance.now() / BEAT) % BEATS,
        away = this.brookFrom(x * M, y * M - UP)
      return this.sprite(`spring${away},${beat}`, () =>
        spring(this.season, away, beat),
      )
    }
    if (kind === 'plaza_fountain' || kind === 'donkey_fountain') {
      const beat =
        this.coarse > 1 || this.still
          ? 0
          : Math.floor(performance.now() / FLOW) % FLOWS
      return this.sprite(kind + beat, () =>
        (kind === 'plaza_fountain' ? fountain : donkeyFountain)(
          this.season,
          beat,
        ),
      )
    }
    if (YARD[kind]) return this.sprite(kind, () => YARD[kind].draw(this.season))
    const placed = SITE[kind] ?? SHORE[kind]
    if (placed) return this.sprite(kind, () => placed(this.season))
    if (LARGE[kind]) {
      const on = FLASHING.has(kind)
        ? Math.floor(performance.now() / 500) % 2
        : 0
      return this.sprite(kind + on, () => LARGE[kind](this.season, on))
    }
    if (WORKS[kind])
      return this.sprite(kind, () => {
        const [c, g] = mk(40, 40),
          [w, h] = WORKS[kind](g, sn),
          [d, q] = mk(w, h)
        put(q, c, 0, 0)
        return { c: outline(d), dx: w / 2 + 1 }
      })
    if (fineSigns.includes(kind)) return this.sprite(kind, () => fineSign(kind))
    const draw =
      PROPS[kind] || SIGNS[kind] || FARM[kind] || DECOR[kind] || STATION[kind]
    if (draw)
      return this.sprite(kind === 'place_sign' ? kind + more : kind, () => {
        const [c, g] = mk(60, 72),
          [w, h] = draw(g, SEASONS[this.season], sn, more),
          [d, q] = mk(w, h)
        if (kind === 'planter' && this.advent) litPlanter(g)
        put(q, c, 0, 0)
        return { c: outline(d, '#2f2a20'), dx: (w >> 1) + 1 }
      })
    if (kind === 'street_lamp') {
      const poster = this.posterAt(x, y),
        dress = this.advent
          ? festiveLamp
          : wintry(this.season)
            ? winterLamp
            : undefined
      return this.sprite(kind + (poster ?? ''), () => {
        const c = streetLamp(sn)
        if (poster)
          return withPoster(c, poster, sn, dress, this.dates.get(poster))
        return dress ? dress(c) : { c, dx: 6 }
      })
    }
    if (isTurned([kind, x, y, more]))
      return this.sprite(`bench_${more}`, () => {
        const c = turnedBench(sn, more === 'east')
        // The middle of the seat is over the place, and the back beside it.
        return { c, dx: more === 'east' ? c.w - 5 : 5 }
      })
    return this.sprite(kind, () => {
      if (kind === 'bench') {
        const [c, g] = mk(30, 16)
        R(g, 0, 0, 30, 4, '#b98550')
        R(g, 0, 5, 30, 2, '#a87442')
        R(g, 0, 9, 30, 3, sn ? '#fff' : '#c98f58')
        R(g, 2, 0, 2, 16, '#4a2a18')
        R(g, 26, 0, 2, 16, '#4a2a18')
        return { c: outline(c), dx: 16 }
      }
      if (kind === 'information') {
        const [c, g] = mk(26, 26)
        R(g, 3, 8, 3, 18, '#7a4a2a')
        R(g, 20, 8, 3, 18, '#7a4a2a')
        R(g, 0, 2, 26, 14, '#c98f58')
        R(g, 2, 4, 22, 10, '#fff3dc')
        for (let i = 0; i < 3; i++) R(g, 4, 6 + i * 3, 16 - i * 3, 1, '#8a5230')
        return { c: outline(c), dx: 14 }
      }
      if (kind === 'recycling') {
        const [c, g] = mk(30, 28)
        R(g, 0, 5, 30, 23, '#3c7a55')
        R(g, 0, 5, 30, 4, '#5aa074')
        R(g, 3, 0, 24, 5, '#5aa074')
        disc(g, 9, 15, 3, 3, '#1f3d2b')
        disc(g, 21, 15, 3, 3, '#1f3d2b')
        return { c: outline(c, '#17332c'), dx: 16 }
      }
      const [c, g] = mk(10, 14)
      R(g, 0, 2, 10, 12, '#566276')
      R(g, 0, 0, 10, 3, '#8a96a8')
      R(g, 2, 5, 1, 7, '#3a4454')
      R(g, 6, 5, 1, 7, '#3a4454')
      return { c: outline(c, '#1c2230'), dx: 6 }
    })
  }
  /**
   * Everything that stands in a part of the map, in no order. From further away
   * (`coarse` above 1) the pictures are reduced, and those that are not yet
   * drawn at the time `until` come back as late.
   */
  view(
    cx: number,
    cy: number,
    w: number,
    h: number,
    coarse = 1,
    until = Infinity,
  ): Item[] {
    this.coarse = coarse
    this.until = until
    const list = this.stands(cx, cy, w, h)
    this.coarse = 1
    return list
  }
  private stands(cx: number, cy: number, w: number, h: number): Item[] {
    const list: Item[] = []
    for (const o of this.between(cy - 10, cy + h + this.deepest)) {
      const { x0, x1, top } = frameOf(o)
      if (x1 < cx || x0 > cx + w || top > cy + h) continue
      list.push(this.item(o))
    }
    return list
  }
  /** What stands in front of these boxes and hides a part of them. */
  covers(boxes: Iterable<Box>, coarse: number, until: number): Item[] {
    this.coarse = coarse
    this.until = until
    const found = new Map<Placed, Item>(),
      // Many who move stand near the same things; each is looked up once.
      seen = new Map<Placed, Item>(),
      // Those who move are somewhere else until this is worked out again.
      edge = coarse
    for (const { base, ...box } of boxes) {
      const x = box.x - edge,
        y = box.y - edge,
        w = box.w + edge * 2,
        h = box.h + edge * 2,
        row = Math.floor(base / CELL)
      for (let r = row; r <= row + 1; r++)
        for (let c = Math.floor(x / CELL); c <= Math.floor((x + w) / CELL); c++)
          for (const o of this.cells.get(r * 1000 + c) ?? []) {
            if (o.base <= base) continue
            const { x0, x1, top: high } = frameOf(o)
            if (high > y + h || x1 < x || x0 > x + w || !this.shows(o)) continue
            let item = seen.get(o)
            if (!item) seen.set(o, (item = this.kept(o)))
            if (item.late) {
              found.set(o, item)
              continue
            }
            const left = Math.max(x, item.x),
              top = Math.max(y, item.y),
              right = Math.min(x + w, item.x + item.c.w),
              bottom = Math.min(y + h, item.y + item.c.h)
            if (left >= right || top >= bottom || item.changes) continue
            const over = (item.over ??= {
                x: left,
                y: top,
                w: right - left,
                h: bottom - top,
              }),
              x2 = Math.max(over.x + over.w, right),
              y2 = Math.max(over.y + over.h, bottom)
            over.x = Math.min(over.x, left)
            over.y = Math.min(over.y, top)
            over.w = x2 - over.x
            over.h = y2 - over.y
            found.set(o, item)
          }
    }
    this.coarse = 1
    return [...found.values()]
  }
  /**
   * The same as `item`, remembered for a moment: for what stands in front of those who
   * move it is asked ten times a second in the furthest view.
   */
  private kept(o: Placed): Item {
    const { items, coarse } = this,
      now = performance.now(),
      known = items.get(o)
    // The caller notes in it what is hidden.
    if (known && known.coarse === coarse && known.until > now)
      return { ...known.item }
    const item = this.item(o)
    if (item.late || item.changes) return item
    if (items.size > MANY) items.clear()
    // Not all of them in the same frame again.
    const until = now + KEPT * (1 + hash(o.base, now, 5))
    items.set(o, { item, coarse, until })
    return { ...item }
  }
  private readonly items = new Map<
    Placed,
    { item: Item; coarse: number; until: number }
  >()
  /** Something looks different from now on. */
  private renew() {
    this.items.clear()
  }
  /** What changes its picture in this part of the map, such as traffic lights. */
  lively(
    cx: number,
    cy: number,
    w: number,
    h: number,
    coarse: number,
    until: number,
  ): Item[] {
    this.coarse = coarse
    this.until = until
    const list: Item[] = []
    for (
      let row = Math.floor(cy / CELL);
      row <= Math.floor((cy + h + HIGHEST) / CELL);
      row++
    )
      for (const o of this.changing.get(row) ?? []) {
        if (o.base <= cy) continue
        const { x0, x1, top } = frameOf(o)
        if (x1 > cx && x0 < cx + w && top < cy + h)
          if (this.shows(o) && this.changes(o)) list.push(this.item(o))
      }
    this.coarse = 1
    return list
  }
  /** Traffic lights and Christmas lights change by themselves. */
  private changes(o: Placed) {
    if (!('t' in o)) return false
    const [kind, x, y] = o.t
    return (
      kind === 'traffic_light' ||
      kind === 'christmas_tree' ||
      !!DECORATIONS[kind]?.turns ||
      FLOWING.has(kind) ||
      FLASHING.has(kind) ||
      (kind === 'spruce' && this.advent && this.inGarden(x, y))
    )
  }
  private shows(o: Placed) {
    if (!('t' in o)) return true
    const [kind, x, y] = o.t
    if (STALLS[kind]) return this.trading.has(`${x},${y}`)
    return kind === 'christmas_tree' ? this.advent : inTime(kind, this)
  }
  private item(o: Placed): Item {
    const at = (s: { c: Canvas }, x: number, y: number): Item => ({
      id: o,
      c: s.c,
      x,
      y,
      base: o.base,
      late: s.c === NOTHING,
      changes: this.changes(o),
    })
    if ('f' in o) {
      const [k, x, y, dx, dy] = o.f,
        // The colours of the crayons go on from piece to piece.
        first = k === 'pencils' ? Math.abs(Math.floor((x + y) / 4)) % 6 : 0,
        s = this.sprite(k + dx + ',' + dy + (first || ''), () =>
          barrier(k, dx, dy, this.season, first),
        )
      return at(s, x - s.x, y - s.y)
    }
    if ('hedge' in o) {
      const [x, y] = o.hedge.from,
        s = this.sprite(`hedge${x},${y},${o.hedge.to}`, () =>
          hedge(o.hedge, this.season),
        )
      return at(s, x - s.x, y - s.y)
    }
    if ('wall' in o) {
      const [x, y] = o.wall.from,
        s = this.sprite(`wall${x},${y},${o.wall.to}`, () =>
          drawWall(o.wall, this.season),
        )
      return at(s, x - s.x, y - s.y)
    }
    if ('goal' in o) {
      const [x, y, u, v] = o.goal,
        s = this.sprite(`goal${u},${v}`, () => goalFrame(u, v))
      return at(s, half(x * M - s.x), half(y * M - s.y))
    }
    if ('span' in o) {
      const { span } = o,
        s = this.sprite(`deck${span.x},${span.y}`, () => ({
          c: deck(span, this.season === 'winter'),
        }))
      return { ...at(s, span.x, span.y), below: (x, y) => below(span, x, y) }
    }
    if ('b' in o) {
      const s = this.building(o.b, o.i)
      return at(s, o.b.x * M - s.ov - 1, o.base - s.c.h + 1)
    }
    const [k, x, y, names] = o.t,
      stage = this.stage(x, y),
      s = stage
        ? this.sprite(`${stage}${k}${x},${y}`, () => {
            const c = regrown(stage, () => this.whole(k, x, y))
            return { c, dx: c.w / 2 }
          })
        : this.thing(
            k,
            x,
            y,
            // The name of a bus stop is not written on it, that of a station is.
            typeof names === 'string' &&
              k !== 'bench' &&
              !k.startsWith('station')
              ? undefined
              : names,
          ),
      foot = isTurned(o.t) || k === 'donkey_fountain' ? y * M : o.base
    return at(s, half(x * M - s.dx), half(foot - s.c.h + 1))
  }
  /** What has become of a tree of the map that was felled; the place is in metres. */
  stage(x: number, y: number): Stage | undefined {
    return this.stages.get(`${x},${y}`)
  }

  /**
   * Takes over the stages of all felled trees, by their place in metres.
   * Returns the places, in units, where the village looks different now.
   */
  setStages(stages: ReadonlyMap<string, Stage>): [x: number, y: number][] {
    const before = this.stages
    this.stages = stages
    this.renew()
    return [...new Set([...before.keys(), ...stages.keys()])]
      .filter((place) => before.get(place) !== stages.get(place))
      .map((place) => {
        const [x, y] = place.split(',')
        return [+x * M, +y * M]
      })
  }

  /** The tents, tables and logs of these camps stand in the way, and on the logs one can sit. */
  setCamps(camps: readonly (Place & { keg?: true })[]) {
    this.camps = camps
    this.seat()
  }
  /**
   * Sets up these stalls of the weekly market and takes the others down. Returns the
   * places, in units, where the town looks different now.
   */
  setMarket(trading: Trading): [x: number, y: number][] {
    const before = this.trading,
      changed = this.marketStalls.filter(
        ({ at }) => before.has(at) !== trading.has(at),
      )
    if (!changed.length) return []
    this.trading = trading
    this.traded = new Set(
      this.marketStalls
        .filter(({ at }) => trading.has(at))
        .flatMap(({ x, y }) => {
          const squares: number[] = []
          for (let j = Math.floor(y / M - STALL[1]); j < y / M; j++)
            for (
              let i = Math.floor(x / M - STALL[0]);
              i < x / M + STALL[0];
              i++
            )
              squares.push(j * this.W + i)
          return squares
        }),
    )
    this.renew()
    return changed.map(({ x, y }) => [x, y])
  }
  /** Is there room for this stall, with nobody of `those` and nothing else in its place? */
  roomFor(
    stall: MarketStall,
    those: readonly { x: number; y: number }[],
    taken: (x: number, y: number) => boolean,
  ) {
    const [half, deep] = [STALL[0] * M, STALL[1] * M]
    if (those.some((one) => inTheWay(stall, [half, deep], one))) return false
    for (let y = stall.y - deep; y < stall.y; y += M / 2)
      for (let x = stall.x - half; x <= stall.x + half; x += M / 2)
        if (this.blocked(x, y) || taken(x, y)) return false
    return true
  }
  /** What stands at a feast: where nobody can walk, and where one can sit. */
  setStands(solid: readonly Rect[], seats: readonly Seat[]) {
    this.stalls = solid
    this.feastSeats = seats
    this.seat()
  }
  private seat() {
    this.seats = [
      ...this.benches,
      ...this.camps.flatMap(seatsAt),
      ...this.feastSeats,
    ]
  }
  private addPost(x: number, y: number) {
    for (const j of [y - POST.up, y + POST.down])
      for (const i of [x - POST.half, x + POST.half]) {
        const key = Math.floor(j / M) * this.W + Math.floor(i / M),
          there = this.posts.get(key) ?? []
        if (!there.some(([a, b]) => a === x && b === y))
          this.posts.set(key, [...there, [x, y]])
      }
  }
  /** Does a post stand here that is thinner than a square metre? */
  private atPost(x: number, y: number) {
    const near = this.posts.get(Math.floor(y / M) * this.W + Math.floor(x / M))
    return !!near?.some(
      ([a, b]) =>
        Math.abs(x - a) < POST.half && y > b - POST.up && y < b + POST.down,
    )
  }
  /** Shuts every square metre that this line touches, so that nobody slips through. */
  private fence(ax: number, ay: number, bx: number, by: number) {
    const dx = Math.sign(bx - ax),
      dy = Math.sign(by - ay),
      u = Math.floor(bx / M),
      v = Math.floor(by / M)
    let i = Math.floor(ax / M),
      j = Math.floor(ay / M)
    this.solids.add(j * this.W + i)
    for (let n = Math.abs(u - i) + Math.abs(v - j); n > 0; n--) {
      // How much of the line lies before the next column, and before the next row.
      const s = i === u ? 2 : ((i + (dx > 0 ? 1 : 0)) * M - ax) / (bx - ax),
        t = j === v ? 2 : ((j + (dy > 0 ? 1 : 0)) * M - ay) / (by - ay)
      if (s < t) i += dx
      else j += dy
      this.solids.add(j * this.W + i)
    }
  }
  private addRail(rail: Rail) {
    const [ax, ay, bx, by] = rail,
      square = (n: number) => Math.floor(n / M)
    for (
      let j = square(Math.min(ay, by) - THICK);
      j <= square(Math.max(ay, by) + THICK);
      j++
    )
      for (
        let i = square(Math.min(ax, bx) - THICK);
        i <= square(Math.max(ax, bx) + THICK);
        i++
      ) {
        const key = j * this.W + i
        this.rails.set(key, [...(this.rails.get(key) ?? []), rail])
      }
  }

  /** The middle of the counter where hot cocoa is sold, as long as the lake is frozen. */
  get cocoaHut(): { x: number; y: number } | null {
    if (!wintry(this.season) || !this.lakes.length) return null
    return this.first('boat_hut')
  }
  /** The middle of a counter on the sports ground: that of the kiosk or of the ticket booth. */
  sportsCounter(
    kind: 'sports_kiosk' | 'sports_booth',
  ): { x: number; y: number } | null {
    return this.first(kind)
  }
  /** The place of the only thing of a kind. */
  private first(kind: string): { x: number; y: number } | null {
    // Asked in every frame, and there are tens of thousands of things.
    let known = this.counters.get(kind)
    if (known === undefined) {
      const at = this.world.things.find(([one]) => one === kind)
      known = at ? { x: at[1] * M, y: at[2] * M } : null
      this.counters.set(kind, known)
    }
    return known
  }
  private readonly counters = new Map<string, { x: number; y: number } | null>()
  /** All stalls of the weekly market in Unna, also while they are not there. */
  get marketStalls(): readonly MarketStall[] {
    return (this.market ??= this.world.things.flatMap(([kind, x, y]) =>
      STALLS[kind]
        ? [{ at: `${x},${y}`, x: x * M, y: y * M, shelf: STALLS[kind] }]
        : [],
    ))
  }
  private market?: readonly MarketStall[]
  /** The door at which pizza is sold. */
  get pizzeria(): { x: number; y: number } | null {
    const b = this.world.buildings.find((one) => one.pizzeria)
    return b ? { x: b.x * M + doorsOf(b)[0], y: (b.y + b.h) * M } : null
  }
  /** The top of the best slope for sledges, beside the board on the hill, while snow lies. */
  get sledSlope(): { x: number; y: number } | null {
    if (this.season !== 'winter') return null
    const top = this.world.things.find(([kind]) => kind === 'summit')
    return top ? { x: (top[1] - 4) * M, y: (top[2] - 28) * M } : null
  }
  /** Is there the ice of a lake that one can walk on? */
  ice(x: number, y: number) {
    return wintry(this.season) && this.lakes.length > 0 && this.lake(x, y)
  }
  /** Is there the open water of a lake, in which one can swim? */
  swimmable(x: number, y: number) {
    return !wintry(this.season) && this.lakes.length > 0 && this.lake(x, y)
  }
  /** The middle of the back edge of the bed where players grow vegetables, in front of its sign. */
  readonly patch: { x: number; y: number } | null
  /** The same map for somebody who swims: the lake is not in the way. */
  readonly forSwimmers: GameMap = Object.create(this, {
    blocked: { value: (x: number, y: number) => this.blocked(x, y, true) },
  }) as GameMap
  /** Do all lanes of the street here lead the same way? */
  private allOneWay(x: number, y: number) {
    const lines = this.near(this.world.oneWays ?? [], x, y, 0, 0, M)
    return lines.length > 0 && GameMap.along(lines, x, y)[0] < M
  }
  /** The streets that lead below the ground. */
  get tunnels(): Tunnel[] {
    return tunnelsOf(this.world)
  }
  /** Is there the water of a lake, frozen or not, and no jetty over it? */
  private lake(x: number, y: number) {
    return (
      this.lakes.some((l) => meets(l, x, y, x, y)) &&
      this.edge(0, x, y) < -2 &&
      this.edge(1, x, y) > 0 &&
      this.edge(2, x, y) > DECK &&
      this.walk(x, y) > DECK
    )
  }
  /** Is it far from the shore of a lake? */
  deep(x: number, y: number) {
    return (
      this.edge(0, x, y) < -46 && this.lakes.some((l) => meets(l, x, y, x, y))
    )
  }
  /** What a place is called: its street, the lake, or the village. */
  called(x: number, y: number) {
    const street = this.street(x, y)
    if (street) return street
    // The path around the lake belongs to it.
    const shore = 30 * M
    if (
      this.lakes.some((l) =>
        meets(l, x - shore, y - shore, x + shore, y + shore),
      )
    )
      return 'Am See'
    // The hens of the dairy farm have scratched their run down to the soil as well.
    const site = this.world.land[this.land(x, y)] === 'soil'
    if (site && x > 1408 * M) return 'Baustelle Lünern'
    if (x >= 0) return 'Mühlhausen'
    // North of the railway lies Königsborn, a part of the town.
    if (x < UNNA * M) return y < 1170 * M ? 'Königsborn' : 'Unna'
    return y < 1330 * M ? 'Uelzen' : 'Gewerbegebiet'
  }
  /** The nearest place on land for someone below whom the ice has melted, or null. */
  ashore(x: number, y: number): { x: number; y: number } | null {
    if (wintry(this.season) || !this.lake(x, y)) return null
    for (let far = M; far < 400 * M; far += 2 * M)
      for (let i = 0; i < 32; i++) {
        const a = x + Math.cos((i / 16) * Math.PI) * far,
          b = y + Math.sin((i / 16) * Math.PI) * far,
          free = [-7, 0, 7].every(
            (d) => !this.blocked(a + d, b) && !this.blocked(a + d, b - 5),
          )
        if (free) return { x: a, y: b }
      }
    return null
  }
  /**
   * Is this place below a roof where vehicles stand: in the barn with the open bays, at a
   * gate of the large cowshed, or
   * in the garage of the fire brigade, behind its gate if that is `shut`?
   */
  garaged(x: number, y: number, shut = this.gateShut) {
    return (
      (!!this.gateway && inBay(this.gateway, x, y, shut)) ||
      (!!this.shed && inShed(this.shed, x, y)) ||
      (!!this.byre && inByre(this.byre, x, y))
    )
  }
  /**
   * How near something is drawn that reaches so far north: what is still partly in a
   * garage stays below its lintel.
   */
  depthAt(x: number, y: number, north: number) {
    for (const at of [this.gateway, this.shed, this.byre])
      if (at && Math.abs(at.y - y) < 80 && this.garaged(x, north, false))
        return Math.min(y, at.y - 1)
    return y
  }
  /** Is something in the way here? Whoever `swims` gets through a lake. */
  blocked(x: number, y: number, swims = false) {
    // in pixels
    const i = Math.floor(x / M),
      j = Math.floor(y / M)
    if (
      i < this.left ||
      j < 0 ||
      i >= this.right ||
      j >= this.H ||
      (this.solids.has(j * this.W + i) && !this.garaged(x, y)) ||
      this.outdoors[wintry(this.season) ? 'winter' : 'summer'].has(
        j * this.W + i,
      ) ||
      (this.gateShut && this.garaged(x, y, false) && !this.garaged(x, y)) ||
      this.traded.has(j * this.W + i) ||
      this.railed(x, y) ||
      this.atPost(x, y) ||
      this.atDecoration(x, y) ||
      this.camps.some((camp) => covers(camp, x, y)) ||
      this.stalls.some(
        ({ left, top, right, bottom }) =>
          x >= left && x <= right && y >= top && y <= bottom,
      ) ||
      this.cargo?.(x, y) ||
      this.guests?.(x, y)
    )
      return true
    const { tree } = this.world
    if (this.advent && tree && Math.abs(i - tree[0]) < 1 && j === tree[1] - 1)
      return true
    return (
      this.edge(0, x, y) < -2 &&
      this.edge(1, x, y) > 0 &&
      !this.ice(x, y) &&
      // Narrow footbridges are a little wider for the feet than they look.
      this.edge(2, x, y) > DECK &&
      this.walk(x, y) > DECK &&
      !(swims && this.swimmable(x, y))
    )
  }
  /** The roofs on which presents can be delivered in a part of the map. */
  roofs(x: number, y: number, w: number, h: number): Roof[] {
    const list: Roof[] = []
    for (const o of this.between(y, y + h + 400)) {
      if (!('b' in o) || (o.b.x + o.b.w) * M < x || o.b.x * M > x + w) continue
      const roof = roofOf(o.b, o.i)
      if (roof) list.push(roof)
    }
    return list
  }
  /** The gate of the large cowshed at which somebody stands who walks that way. */
  gate(x: number, y: number, way: number) {
    const door = this.byre && byreGate(this.byre, x, y, way)
    if (door === null) return null
    const id = this.world.buildings.findIndex((b) => b.look === 'byre')
    return { building: this.world.buildings[id], id, door }
  }
  /** Where somebody comes out who leaves the large cowshed by this gate. */
  outside(gate: number) {
    return this.byre && beforeGate(this.byre, gate)
  }
  /** The door of a home right in front of this point. */
  door(x: number, y: number) {
    for (const o of this.between(y - 8, y)) {
      if (!('b' in o) || !canEnter(o.b)) continue
      const { b, i } = o,
        door = doorsOf(b).findIndex((d) => Math.abs(b.x * M + d - x) < 7),
        named = this.world.places.find(
          (p) =>
            p.x >= b.x && p.x <= b.x + b.w && Math.abs(p.y - b.y - b.h) <= 1,
        )
      if (door < 0) continue
      const use: Use | undefined = named
        ? OPEN.find(([name]) => name.test(named.name))?.[1]
        : b.look === 'club' || b.look === 'changing'
          ? b.look
          : b.form === 'scheune' && !b.brewery && !b.pub
            ? 'barn'
            : undefined
      if (!named || use || isStation(b) || b.look === 'school')
        return { building: b, id: i, door, ...(use && { use }) }
    }
    return null
  }
  street(x: number, y: number) {
    let name = '',
      near = STREET_NEAR
    x /= M
    y /= M
    this.lanes ??= this.byLane()
    for (const [n, ax, ay, bx, by] of this.lanes.get(laneKey(x, y)) ?? []) {
      const u = bx - ax,
        v = by - ay,
        t = Math.max(
          0,
          Math.min(1, ((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1)),
        ),
        d = Math.hypot(ax + t * u - x, ay + t * v - y)
      if (d < near) {
        near = d
        name = n
      }
    }
    return name
  }
  /** The pieces of the streets by the squares from which they are near, in their order. */
  private byLane() {
    const lanes = new Map<number, Lane[]>()
    for (const [name, lines] of Object.entries(this.world.streets))
      for (const l of lines)
        for (let i = 1; i < l.length; i++) {
          const [ax, ay] = l[i - 1],
            [bx, by] = l[i],
            cell = (n: number) => Math.floor(n / LANES)
          for (
            let v = cell(Math.min(ay, by) - STREET_NEAR);
            v <= cell(Math.max(ay, by) + STREET_NEAR);
            v++
          )
            for (
              let u = cell(Math.min(ax, bx) - STREET_NEAR);
              u <= cell(Math.max(ax, bx) + STREET_NEAR);
              u++
            ) {
              const key = laneKey(u * LANES, v * LANES)
              let list = lanes.get(key)
              if (!list) lanes.set(key, (list = []))
              list.push([name, ax, ay, bx, by])
            }
        }
    return lanes
  }
}
/** Leaves on the ground in autumn */
const FALLEN: Record<string, string[]> = {
  maple: ['#c9561f', '#ea8429', '#9c3b1e', '#ffb845'],
  oak: ['#8f5a26', '#b37c34', '#6b3d1c'],
  beech: ['#b8621f', '#d98a2f', '#8c3f18'],
  chestnut: ['#a56a24', '#cc9434', '#5a2a18'],
  lime: ['#caa82a', '#e8ce48', '#a0801c'],
  birch: ['#d2912a', '#edb93b', '#ffe06a'],
  ash: ['#a7a838', '#c9c652', '#84872c'],
  poplar: ['#c9a62c', '#e6cc4a', '#a3821e'],
}
const PAINT = [
  ...LACK,
  { m: '#e4e4e0', r: '#fbfbf8', d: '#a9aaa8' },
  { m: '#9aa0a8', r: '#c0c5cc', d: '#666c76' },
  { m: '#3c4250', r: '#5a6274', d: '#23272f' },
]
// Garages and halls: a flat roof with a gate below.
function shed(
  b: Building,
  w: number,
  h: number,
  mat: string,
  sn: boolean,
  lights?: Chain,
  id = 0,
) {
  const form = b.form,
    age = ageOf(id, true),
    tint = ['rot', 'braun', 'gruen'].includes(b.roof)
      ? TILES[b.roof]
      : b.roof === 'hell'
        ? ['#b9bcc0', '#c9ccd0']
        : null,
    hall = form === 'halle',
    { wh, D } = shedFrame(b),
    ov = 2,
    W = w + 4,
    [c, g] = mk(W, D + wh)
  R(
    g,
    0,
    0,
    W,
    D,
    sn ? '#e8f0f9' : tint ? tint[1] : hall ? '#8f93a0' : '#9d978c',
  )
  for (let i = 0; i < (W * D) / 9; i++)
    R(
      g,
      hash(i, w, 1) * W,
      hash(i, h, 2) * D,
      hash(i, 4) < 0.3 ? 1.5 : 0.5,
      0.5,
      sn
        ? '#fff'
        : tint
          ? tint[i % 2 ? 0 : 1]
          : i % 2
            ? hall
              ? '#a2a6b2'
              : '#b5aea2'
            : hall
              ? '#7f8390'
              : '#8b857b',
    )
  if (tint) for (let x = 0; x < W; x += 4) R(g, x, 0, 0.5, D, tint[0])
  if (!sn) wornFlat(g, 0, 0, W, D, id, age)
  if (b.solar && !sn && D > 20)
    panels(g, 8, W - 18, () => 7, Math.min(12, ((D - 12) / 11) | 0), 0)
  if (hall)
    for (let x = 24; x < W; x += 48)
      R(g, x, 0, 1, D, sn ? '#c3d2e4' : '#7a7e8b')
  // A long roof has something to look at: glass on a hall, and the joints between garages.
  if (hall && D > 88 && !b.solar) furnish(g, 4, 4, W - 8, D - 8, b.x + b.y, sn)
  if (!hall)
    for (let y = D - 48; y > 20; y -= 48) {
      R(g, 3, y, W - 6, 1.5, sn ? '#fff' : '#c4c0b6')
      R(g, 3, y + 1.5, W - 6, 1, 'rgba(30,25,45,.35)')
    }
  R(g, 0, 0, W, 3, sn ? '#fff' : '#c4c0b6')
  R(g, 0, 0, 3, D, sn ? '#fff' : '#c4c0b6')
  R(g, W - 3, 0, 3, D, '#6f6b66')
  R(g, 0, D - 3, W, 4, '#6f6b66')
  if (hall) {
    R(g, ov, D + 1, w, wh, '#c9ced6')
    for (let x = 0; x < w; x += 6) R(g, ov + x, D + 1, 1, wh, '#aab0bb')
    R(g, ov, D + wh - 8, w, 8, '#7b8494')
  } else wall(g, ov, D + 1, w, wh, mat)
  wornWall(
    g,
    ov,
    D + 1,
    w,
    wh - 1,
    id,
    age,
    mat === 'ziegel' ? 'brick' : 'other',
    [],
  )
  R(g, ov, D + 1, w, 3, 'rgba(60,30,20,.35)')
  if (lights) chain(g, lights, 1, W - 1, () => D + 2)
  const gate = (x: number, a: number, b: number) => {
    R(g, x - 1, D + wh - b - 1, a + 2, b + 1, '#4a3a34')
    R(g, x, D + wh - b, a, b, hall ? '#e4e0d6' : '#e9dfca')
    for (let y = 4; y < b; y += 4) R(g, x, D + wh - b + y, a, 1, '#b9ae98')
  }
  if (hall) {
    const n = Math.max(1, Math.floor(w / 90))
    for (let i = 0; i < n; i++) {
      const x = ov + Math.round(((i + 0.5) * w) / n)
      gate(x - 14, 28, 28)
      if (w / n > 80) win(g, x + 24, D + 12, false, null, sn, 14, 9)
    }
  } else {
    const a = Math.min(24, w - 6),
      n = Math.max(1, Math.floor(w / 32))
    // In a row from north to south the gates are at the sides.
    if (b.rear) return { c: outline(c), ov }
    if (b.back) {
      // The gates are on the other side, so this one has a small window.
      if (w > 18) {
        const x = ov + Math.round(w / 2) - 6
        R(g, x - 1, D + 8, 14, 9, '#4a3a34')
        R(g, x, D + 9, 12, 7, '#fbfaf5')
        for (const k of [1, 6.5]) R(g, x + k, D + 10, 4.5, 5, '#7fa9c0')
        R(g, x - 1, D + 16.5, 14, 1.5, sn ? '#fff' : '#c4c0b6')
      }
      return { c: outline(c), ov }
    }
    for (let i = 0; i < n; i++)
      gate(ov + Math.round(((i + 0.5) * w) / n - a / 2), a, 17)
  }
  return { c: outline(c), ov }
}
