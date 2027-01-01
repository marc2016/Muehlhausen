import { hash } from './art'

/** The catalogue of the rooms: what stands in them, hangs on their walls and lies around. */

export type RoomKind =
  // At home
  | 'hall'
  | 'kitchen'
  | 'living'
  | 'dining'
  | 'bedroom'
  | 'kids'
  | 'bath'
  | 'toilet'
  | 'study'
  | 'guest'
  | 'music'
  | 'hobby'
  | 'library'
  | 'utility'
  // Under the roof and below the ground
  | 'attic'
  | 'railway'
  | 'den'
  | 'cellar'
  | 'boiler'
  | 'larder'
  | 'workshop'
  | 'party'
  | 'games'
  // At the fire brigade and in the parish hall
  | 'engine'
  | 'lockers'
  | 'briefing'
  | 'assembly'
  | 'youth'
  // At the sports ground
  | 'clubroom'
  | 'cabin'
  | 'corridor'
  | 'showers'
  // In a barn
  | 'threshing'
  | 'stall'
  | 'feed'
  | 'hay'

/** The width of each piece of furniture, how much floor it takes and its height. */
export const SIZES = {
  sink: [30, 12, 25],
  stove: [17, 12, 25],
  fridge: [15, 11, 39],
  cupboard: [22, 11, 38],
  counter: [26, 12, 27],
  television: [34, 10, 34],
  bookshelf: [24, 9, 40],
  plant: [13, 9, 28],
  fireplace: [24, 10, 38],
  tiled_stove: [22, 13, 42],
  aquarium: [26, 10, 34],
  hifi: [28, 9, 30],
  floor_lamp: [10, 7, 38],
  cat_tree: [17, 11, 35],
  grandfather_clock: [12, 8, 42],
  bed: [28, 42, 54],
  guest_bed: [22, 34, 45],
  cot: [20, 26, 36],
  wardrobe: [28, 11, 41],
  nightstand: [11, 9, 24],
  vanity: [24, 10, 36],
  chest: [24, 10, 27],
  cradle: [20, 10, 20],
  screen: [26, 6, 34],
  desk: [26, 12, 24],
  tub: [40, 17, 25],
  shower: [20, 15, 42],
  basin: [16, 10, 24],
  toilet: [12, 15, 25],
  washer: [16, 12, 25],
  towels: [14, 6, 28],
  ironing: [28, 8, 24],
  laundry: [30, 9, 25],
  coat_rack: [20, 6, 40],
  shoe_rack: [22, 8, 15],
  umbrellas: [9, 7, 20],
  sideboard: [36, 10, 26],
  cabinet: [24, 9, 41],
  office: [34, 12, 31],
  globe: [12, 8, 23],
  files: [14, 10, 29],
  piano: [36, 12, 32],
  guitar: [11, 7, 29],
  cello: [13, 8, 34],
  music_stand: [11, 6, 24],
  sewing: [28, 12, 27],
  easel: [18, 9, 35],
  bike: [26, 9, 27],
  toy_shelf: [26, 9, 29],
  toy_chest: [22, 10, 20],
  doll_house: [20, 9, 30],
  rocking_horse: [20, 8, 20],
  tent: [26, 15, 34],
  castle: [24, 11, 21],
  boxes: [26, 11, 29],
  trunk: [24, 11, 17],
  old_mirror: [14, 6, 35],
  dress_form: [12, 7, 35],
  covered: [28, 11, 27],
  telescope: [16, 9, 29],
  railway_table: [64, 26, 34],
  boiler: [24, 13, 40],
  jars: [28, 8, 39],
  wine: [24, 9, 33],
  potatoes: [20, 10, 17],
  crates: [18, 10, 25],
  freezer: [30, 12, 20],
  firewood: [28, 9, 24],
  workbench: [38, 12, 29],
  tool_chest: [18, 10, 24],
  old_bicycle: [34, 6, 22],
  bar: [44, 12, 28],
  jukebox: [18, 10, 36],
  table_tennis: [60, 24, 28],
  table_football: [32, 13, 23],
  chair: [10, 7, 20],
  stool: [8, 6, 13],
  table: [38, 15, 25],
  dining_table: [56, 15, 27],
  coffee_table: [24, 9, 15],
  sofa: [42, 12, 24],
  armchair: [18, 11, 23],
  beanbag: [18, 11, 16],
  basket: [12, 9, 17],
  fire_engine: [80, 26, 50],
  lockers: [44, 9, 39],
  hoses: [26, 9, 34],
  lectern: [13, 7, 25],
  urns: [34, 11, 28],
  hook_bench: [42, 9, 36],
  trophies: [28, 9, 40],
  shower_row: [48, 14, 42],
  straw: [34, 13, 26],
  round_bale: [24, 12, 24],
  old_tractor: [48, 17, 36],
  sacks: [26, 9, 20],
  hand_cart: [40, 12, 22],
  milk_cans: [20, 8, 17],
  hay_heap: [48, 17, 27],
  apples: [22, 10, 20],
  manger: [34, 11, 21],
  harness: [22, 5, 37],
} satisfies Record<string, [w: number, d: number, h: number]>

export type PieceKind = keyof typeof SIZES

/** Something in the middle of a room: its left edge from the centre, and its foot. */
export type Middle = [PieceKind, number, number]

interface RoomPlan {
  /** What stands along the back wall for sure, the most important first. */
  must: PieceKind[]
  /** What may stand there as well, in any order. */
  maybe?: PieceKind[]
  /** One of these arrangements stands in the middle. */
  middle?: Middle[][]
  /** What hangs on the wall where there is room. */
  wall: string[]
  /** Small things on the floor, over which one can walk. */
  litter?: string[]
  rugs?: string[]
}

const PICTURES = [
  'landscape',
  'portrait',
  'photos',
  'abstract',
  'flower',
  'shelf',
]

export const ROOMS: Record<RoomKind, RoomPlan> = {
  hall: {
    must: ['coat_rack', 'shoe_rack'],
    maybe: ['umbrellas', 'chest', 'plant', 'grandfather_clock', 'floor_lamp'],
    wall: ['mirror', 'keys', 'photos', 'clock', 'landscape', 'barometer'],
    litter: ['shoes', 'boots', 'bag', 'leash'],
    rugs: ['runner', 'plain'],
  },
  kitchen: {
    must: ['sink', 'stove', 'fridge'],
    maybe: ['cupboard', 'counter', 'crates', 'plant'],
    middle: [
      [
        ['chair', -31, 71],
        ['table', -19, 74],
        ['chair', 21, 71],
      ],
      [
        ['stool', -17, 76],
        ['counter', -13, 66],
        ['stool', 9, 76],
      ],
      [
        ['chair', -14, 56],
        ['table', -24, 72],
        ['chair', 16, 70],
      ],
    ],
    wall: ['plates', 'clock', 'calendar', 'spoons', 'spices', 'cups'],
    litter: ['bowl', 'apple', 'crate'],
  },
  living: {
    must: ['television'],
    maybe: [
      'bookshelf',
      'plant',
      'fireplace',
      'tiled_stove',
      'aquarium',
      'hifi',
      'floor_lamp',
      'cat_tree',
      'grandfather_clock',
      'cabinet',
    ],
    middle: [
      [
        ['coffee_table', -12, 50],
        ['sofa', -21, 79],
      ],
      [
        ['coffee_table', -12, 50],
        ['sofa', -30, 79],
        ['armchair', 20, 78],
      ],
      [
        ['armchair', -38, 66],
        ['coffee_table', -12, 50],
        ['sofa', -14, 80],
      ],
    ],
    wall: [...PICTURES, 'clock', 'antlers', 'map', 'plates'],
    litter: ['slippers', 'magazine', 'cat', 'wool', 'remote'],
    rugs: ['plain', 'persian', 'round', 'stripes', 'fur'],
  },
  dining: {
    must: ['sideboard'],
    maybe: ['cabinet', 'plant', 'grandfather_clock', 'floor_lamp', 'piano'],
    middle: [
      [
        ['chair', -19, 49],
        ['chair', 9, 49],
        ['chair', -40, 65],
        ['dining_table', -28, 67],
        ['chair', 30, 65],
      ],
      [
        ['chair', -24, 49],
        ['chair', -5, 49],
        ['chair', 14, 49],
        ['dining_table', -28, 67],
      ],
    ],
    wall: [...PICTURES, 'plates', 'clock', 'candles'],
    litter: ['cat', 'napkin'],
    rugs: ['wide'],
  },
  bedroom: {
    must: ['bed', 'wardrobe', 'nightstand'],
    maybe: ['vanity', 'chest', 'plant', 'floor_lamp', 'desk', 'screen'],
    middle: [
      [['armchair', 22, 77]],
      [['cradle', 24, 76]],
      [['trunk', 22, 78]],
      [['beanbag', 24, 78]],
      [],
    ],
    wall: [...PICTURES, 'heart', 'dreamcatcher', 'mirror', 'embroidery'],
    litter: ['slippers', 'book', 'socks', 'hot_water_bottle', 'cat', 'teddy'],
    rugs: ['plain', 'fur', 'round', 'stripes', 'persian'],
  },
  kids: {
    // Their beds come first.
    must: ['toy_shelf'],
    maybe: [
      'desk',
      'doll_house',
      'rocking_horse',
      'wardrobe',
      'castle',
      'toy_chest',
      'easel',
    ],
    middle: [
      [
        ['tent', -44, 66],
        ['toy_chest', 24, 74],
      ],
      [
        ['rocking_horse', 26, 70],
        ['beanbag', -46, 76],
      ],
      [
        ['doll_house', 30, 72],
        ['beanbag', -44, 74],
      ],
      [
        ['castle', 24, 74],
        ['toy_chest', -46, 72],
      ],
    ],
    wall: ['poster', 'bunting', 'letters', 'stars', 'drawings'],
    litter: [
      'blocks',
      'ball',
      'toy_car',
      'teddy',
      'crayons',
      'train',
      'socks',
      'duck',
      'book',
      'dinosaur',
    ],
    rugs: ['theme'],
  },
  bath: {
    must: ['tub', 'basin', 'toilet'],
    maybe: ['washer', 'shower', 'towels', 'plant', 'chest'],
    middle: [[['basket', 26, 72]], [['stool', 28, 70]], []],
    wall: ['towel', 'shelf', 'fish', 'mirror'],
    litter: ['duck', 'scales', 'slippers', 'towel_floor'],
    rugs: ['mat'],
  },
  toilet: {
    must: ['toilet', 'basin'],
    maybe: ['plant', 'towels', 'shower', 'files'],
    wall: ['calendar', 'flower', 'fish', 'towel'],
    litter: ['scales', 'paper_rolls'],
    rugs: ['mat'],
  },
  study: {
    must: ['office', 'bookshelf'],
    maybe: ['files', 'globe', 'plant', 'bookshelf', 'telescope', 'floor_lamp'],
    middle: [
      [['armchair', 20, 74]],
      [['chair', -6, 66]],
      [['beanbag', 24, 76]],
    ],
    wall: ['map', 'certificate', 'clock', 'notes', 'photos', 'shelf'],
    litter: ['paper', 'book', 'bag', 'cat'],
    rugs: ['plain', 'persian', 'stripes'],
  },
  guest: {
    must: ['guest_bed', 'nightstand'],
    maybe: ['wardrobe', 'chest', 'plant', 'bike', 'ironing', 'screen', 'trunk'],
    middle: [[['armchair', 22, 77]], [['trunk', -40, 76]], []],
    wall: [...PICTURES, 'embroidery', 'map'],
    litter: ['suitcase', 'slippers', 'book'],
    rugs: ['round', 'stripes', 'plain'],
  },
  music: {
    must: ['piano'],
    maybe: ['guitar', 'cello', 'music_stand', 'hifi', 'plant', 'bookshelf'],
    middle: [
      [['armchair', 20, 76]],
      [
        ['stool', -4, 60],
        ['music_stand', -6, 74],
      ],
    ],
    wall: ['records', 'portrait', 'abstract', 'notes_music', 'guitar_wall'],
    litter: ['paper', 'drumsticks', 'magazine', 'cat'],
    rugs: ['round', 'persian'],
  },
  hobby: {
    must: ['sewing', 'easel'],
    maybe: ['bike', 'bookshelf', 'chest', 'dress_form', 'plant', 'sideboard'],
    middle: [
      [
        ['chair', -31, 69],
        ['table', -19, 72],
      ],
      [['bike', -14, 72]],
      [
        ['easel', -32, 66],
        ['stool', 2, 74],
      ],
    ],
    wall: ['fabric', 'abstract', 'landscape', 'shelf', 'embroidery', 'medals'],
    litter: ['wool', 'paint', 'scraps', 'dumbbells', 'cat'],
    rugs: ['plain', 'stripes'],
  },
  library: {
    must: ['bookshelf', 'bookshelf', 'globe'],
    maybe: ['bookshelf', 'fireplace', 'floor_lamp', 'grandfather_clock'],
    middle: [
      [
        ['armchair', -34, 72],
        ['coffee_table', -11, 70],
        ['armchair', 17, 72],
      ],
      [['sofa', -21, 77]],
    ],
    wall: ['portrait', 'map', 'landscape', 'antlers', 'clock'],
    litter: ['book', 'books', 'slippers', 'cat'],
    rugs: ['persian', 'round'],
  },
  utility: {
    must: ['washer', 'washer', 'laundry'],
    maybe: ['ironing', 'cupboard', 'towels', 'crates', 'freezer', 'shoe_rack'],
    middle: [[['basket', 20, 70]], [['laundry', -16, 70]]],
    wall: ['tools', 'calendar', 'shelf', 'brooms'],
    litter: ['socks', 'bucket', 'pegs', 'bowl'],
  },
  attic: {
    must: ['boxes', 'trunk'],
    maybe: [
      'covered',
      'old_mirror',
      'dress_form',
      'rocking_horse',
      'cradle',
      'old_bicycle',
      'grandfather_clock',
      'floor_lamp',
      'boxes',
    ],
    middle: [
      [['boxes', 16, 72]],
      [['covered', -36, 74]],
      [
        ['trunk', -38, 72],
        ['boxes', 18, 76],
      ],
      [],
    ],
    wall: ['cobweb', 'old_picture', 'sledge', 'horseshoe'],
    litter: ['mouse', 'newspapers', 'books', 'ball', 'dust'],
  },
  railway: {
    must: ['toy_shelf'],
    maybe: ['bookshelf', 'boxes', 'tool_chest', 'desk'],
    middle: [[['railway_table', -32, 70]]],
    wall: ['signal', 'rail_poster', 'clock', 'map', 'shelf'],
    litter: ['train', 'magazine', 'slippers'],
  },
  den: {
    must: ['hifi', 'guitar'],
    maybe: ['television', 'desk', 'bookshelf', 'plant', 'telescope'],
    middle: [
      [
        ['beanbag', -36, 66],
        ['coffee_table', -11, 62],
        ['beanbag', 20, 68],
      ],
      [['sofa', -21, 74]],
    ],
    wall: ['records', 'poster', 'string_lights', 'skateboard', 'medals'],
    litter: ['magazine', 'socks', 'crisps', 'skateboard_floor', 'remote'],
    rugs: ['round', 'stripes', 'fur'],
  },
  cellar: {
    must: ['jars', 'crates'],
    maybe: ['freezer', 'potatoes', 'boxes', 'old_bicycle', 'firewood', 'wine'],
    middle: [[], [['crates', 20, 74]], [['boxes', -40, 72]]],
    wall: ['pipes', 'cobweb', 'brooms', 'sledge', 'meter'],
    litter: ['mouse', 'puddle', 'bucket', 'newspapers'],
  },
  boiler: {
    must: ['boiler', 'washer', 'laundry'],
    maybe: ['firewood', 'ironing', 'freezer', 'sink', 'crates'],
    middle: [[['laundry', -15, 70]], [['basket', 22, 72]]],
    wall: ['pipes', 'meter', 'brooms'],
    litter: ['bucket', 'socks', 'pegs', 'puddle'],
  },
  larder: {
    must: ['jars', 'wine', 'potatoes'],
    maybe: ['jars', 'crates', 'freezer', 'apples'],
    middle: [[['apples', -30, 72]], [['crates', 18, 72]]],
    wall: ['onions', 'sausages', 'cobweb', 'pipes'],
    litter: ['apple', 'mouse', 'crate'],
  },
  workshop: {
    must: ['workbench', 'tool_chest'],
    maybe: ['jars', 'old_bicycle', 'firewood', 'workbench', 'crates'],
    middle: [
      [
        ['stool', -30, 72],
        ['workbench', -18, 74],
      ],
      [['old_bicycle', -17, 70]],
    ],
    wall: ['tools', 'saws', 'calendar', 'horseshoe'],
    litter: ['shavings', 'paint', 'screws', 'bucket'],
  },
  party: {
    must: ['jukebox', 'hifi'],
    maybe: ['crates', 'fridge', 'plant', 'floor_lamp', 'sofa'],
    middle: [
      [
        ['stool', -22, 78],
        ['bar', -26, 66],
        ['stool', -4, 78],
        ['stool', 12, 78],
      ],
    ],
    wall: ['darts', 'string_lights', 'neon', 'records', 'bunting', 'mugs'],
    litter: ['confetti', 'bottles', 'crisps'],
    rugs: ['round'],
  },
  games: {
    must: ['crates'],
    maybe: ['bike', 'toy_shelf', 'hifi', 'boxes', 'freezer'],
    middle: [[['table_tennis', -30, 72]], [['table_football', -16, 68]]],
    wall: ['darts', 'medals', 'string_lights', 'pipes', 'bunting'],
    litter: ['ball', 'dumbbells', 'bats', 'bottles'],
  },
  engine: {
    must: ['hoses', 'tool_chest', 'workbench'],
    maybe: ['hoses', 'lockers', 'crates'],
    middle: [[['fire_engine', -40, 76]]],
    wall: ['fire_sign', 'axes', 'ladder_wall', 'clock', 'extinguisher'],
    litter: ['helmet', 'puddle', 'hose_floor', 'cone'],
  },
  lockers: {
    must: ['lockers', 'lockers'],
    maybe: ['basin', 'shoe_rack', 'towels'],
    middle: [
      [
        ['stool', -16, 64],
        ['stool', -2, 64],
        ['stool', 12, 64],
      ],
    ],
    wall: ['fire_sign', 'mirror', 'axes', 'clock', 'photos'],
    litter: ['boots', 'helmet', 'boots', 'towel_floor'],
  },
  briefing: {
    must: ['cabinet', 'urns'],
    maybe: ['television', 'bookshelf', 'lectern', 'plant', 'files'],
    middle: [
      [
        ['chair', -48, 50],
        ['chair', -30, 50],
        ['dining_table', -58, 67],
        ['chair', 20, 50],
        ['chair', 38, 50],
        ['dining_table', 4, 67],
      ],
    ],
    wall: ['fire_sign', 'whiteboard', 'map', 'medals', 'photos', 'certificate'],
    litter: ['helmet', 'paper', 'bag'],
  },
  assembly: {
    must: ['piano', 'lectern', 'urns'],
    maybe: ['plant', 'bookshelf', 'sideboard'],
    middle: [
      [
        ['chair', -58, 54],
        ['chair', -43, 54],
        ['chair', -28, 54],
        ['chair', 18, 54],
        ['chair', 33, 54],
        ['chair', 48, 54],
        ['chair', -58, 78],
        ['chair', -43, 78],
        ['chair', -28, 78],
        ['chair', 18, 78],
        ['chair', 33, 78],
        ['chair', 48, 78],
      ],
    ],
    wall: ['cross', 'stained_glass', 'candles', 'hymns'],
    litter: ['book', 'bag'],
    rugs: ['runner'],
  },
  youth: {
    must: ['bookshelf', 'hifi', 'television'],
    maybe: ['guitar', 'easel', 'toy_shelf', 'fridge', 'plant'],
    middle: [
      [
        ['table_football', -62, 72],
        ['beanbag', -8, 62],
        ['beanbag', 16, 74],
        ['beanbag', 40, 60],
      ],
    ],
    wall: ['whiteboard', 'drawings', 'bunting', 'string_lights', 'photos'],
    litter: ['ball', 'crisps', 'crayons', 'magazine'],
    rugs: ['round'],
  },
  clubroom: {
    must: ['trophies', 'television'],
    maybe: ['jukebox', 'plant', 'trophies'],
    middle: [
      [
        ['stool', -50, 76],
        ['bar', -56, 64],
        ['stool', -28, 76],
        ['chair', 16, 66],
        ['table', 28, 69],
        ['chair', 68, 66],
      ],
    ],
    wall: ['pennants', 'jersey', 'photos', 'clock', 'medals'],
    litter: ['ball', 'bag'],
  },
  cabin: {
    must: ['hook_bench', 'hook_bench'],
    maybe: ['basin'],
    middle: [[['hook_bench', -21, 76]]],
    wall: ['jersey', 'tactics', 'clock'],
    litter: ['boots', 'ball', 'towel_floor', 'bag'],
  },
  corridor: {
    must: ['basin'],
    maybe: ['trophies', 'plant'],
    wall: ['tactics', 'pennants', 'clock'],
    litter: ['ball', 'boots'],
  },
  showers: {
    must: ['shower_row', 'shower_row'],
    maybe: ['towels'],
    middle: [[['stool', 20, 72]]],
    wall: ['towel'],
    litter: ['towel_floor', 'puddle'],
  },
  threshing: {
    must: ['straw', 'sacks'],
    maybe: ['milk_cans', 'harness', 'workbench', 'firewood', 'tool_chest'],
    middle: [
      [['old_tractor', -24, 74]],
      [['hand_cart', -20, 70]],
      [
        ['round_bale', -44, 70],
        ['hand_cart', 4, 72],
      ],
    ],
    wall: ['forks', 'wheel', 'horseshoe', 'cobweb', 'lantern'],
    litter: ['straw_floor', 'cat', 'bucket', 'straw_floor', 'egg'],
  },
  stall: {
    must: ['manger', 'harness'],
    maybe: ['manger', 'milk_cans', 'sacks', 'straw'],
    middle: [
      [['straw', -46, 74]],
      [
        ['round_bale', 20, 72],
        ['milk_cans', -42, 72],
      ],
    ],
    wall: ['horseshoe', 'forks', 'lantern', 'ropes'],
    litter: ['straw_floor', 'bucket', 'straw_floor', 'mouse'],
  },
  feed: {
    must: ['sacks', 'sacks', 'apples'],
    maybe: ['workbench', 'milk_cans', 'crates', 'boxes', 'potatoes'],
    middle: [
      [['hand_cart', -20, 70]],
      [
        ['sacks', -40, 70],
        ['apples', 16, 74],
      ],
    ],
    wall: ['forks', 'ropes', 'saws', 'wheel', 'lantern'],
    litter: ['straw_floor', 'mouse', 'apple', 'egg'],
  },
  hay: {
    must: ['hay_heap', 'straw'],
    maybe: ['straw', 'round_bale', 'sacks', 'trunk', 'hay_heap'],
    middle: [
      [['straw', 10, 72]],
      [
        ['hay_heap', -46, 76],
        ['round_bale', 24, 68],
      ],
      [['round_bale', -38, 70]],
    ],
    wall: ['cobweb', 'owl', 'ropes', 'lantern'],
    litter: ['straw_floor', 'straw_floor', 'egg', 'cat', 'mouse'],
  },
}

/** What a child loves decides about the blanket, the poster, the rug and the walls. */
export const THEMES = [
  'space',
  'pirates',
  'dinosaurs',
  'horses',
  'football',
  'cars',
  'flowers',
  'castle',
] as const

export const themeOf = (seed: number) =>
  THEMES[Math.floor(hash(seed, 50, 149) * THEMES.length)]
