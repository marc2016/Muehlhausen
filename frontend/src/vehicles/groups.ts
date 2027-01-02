import type { KindName } from './kinds'

/** What the statistics tell apart. The server knows the same names; see `Statistics.java`. */
export const GROUPS = {
  car: 'Auto',
  motorhome: 'Wohnmobil',
  tractor: 'Traktor',
  harvester: 'Erntemaschine',
  fire: 'Feuerwehr',
  police: 'Polizei',
  rescue: 'Rettungsdienst',
  helicopter: 'Hubschrauber',
  lorry: 'LKW',
  forklift: 'Gabelstapler',
  bus: 'Bus',
  post: 'Post',
  service: 'Räumen und Kehren',
  boat: 'Boot',
  kart: 'Go-Kart',
  bicycle: 'Fahrrad',
  board: 'Skateboard und Co.',
  carriage: 'Pferdekutsche',
  sled: 'Holzschlitten',
  sleigh: 'Weihnachtsschlitten',
  barrow: 'Schubkarre',
  other: 'Andere',
}

export type GroupName = keyof typeof GROUPS

const MEMBERS: Partial<Record<GroupName, KindName[]>> = {
  car: [
    'car',
    'tiny',
    'estate',
    'saloon',
    'offroader',
    'pickup',
    'van',
    'cabrio',
    'sport',
    'classic',
    'taxi',
    'taxiVan',
  ],
  motorhome: ['camper', 'alcove', 'sleek', 'liner'],
  tractor: ['tractor'],
  harvester: ['combine', 'giant', 'chopper', 'beet', 'telehandler'],
  fire: ['fire'],
  police: ['police', 'policeVan'],
  rescue: ['ambulance', 'doctor'],
  helicopter: ['policeHelicopter', 'rescueHelicopter'],
  lorry: ['lorry', 'dumper', 'unit', 'tow', 'garbage'],
  forklift: ['forklift', 'heavyForklift', 'palletJack'],
  bus: ['bus'],
  post: ['parcelVan', 'postBike'],
  service: ['gritter', 'smallGritter', 'sweeper', 'smallSweeper', 'cleaner'],
  boat: ['pedalo', 'swan', 'motorboat', 'rowboat', 'sailboat', 'dinghy'],
  kart: ['kart'],
  bicycle: ['bicycle'],
  board: ['skateboard', 'skates', 'iceskates', 'scooter'],
  carriage: ['landau', 'prairie', 'gig'],
  sled: ['sled'],
  sleigh: ['sleigh'],
  barrow: ['barrow'],
}

const OF = new Map(
  Object.entries(MEMBERS).flatMap(([group, kinds]) =>
    kinds.map((kind) => [kind, group as GroupName]),
  ),
)

export const groupOf = (kind: KindName): GroupName => OF.get(kind) ?? 'other'
