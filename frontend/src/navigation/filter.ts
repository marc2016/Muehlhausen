import type { KindName } from '../vehicles/kinds'
import { recall, remember } from '../storage'

/** What the maps can show, with its name in the filter, that of a single one and its icon. */
export const LAYERS = {
  places: ['Orte', '', 'pin'],
  police: ['Polizei', 'Polizei', 'shield'],
  fire: ['Feuerwehr', 'Feuerwehrauto', 'fire'],
  rescue: ['Rettungsdienst', 'Rettungswagen', 'heart'],
  bus: ['Busse', 'Bus', 'bus'],
  taxi: ['Taxis', 'Taxi', 'car'],
  car: ['Autos', 'Auto', 'car'],
  post: ['Post', 'Post', 'mail'],
  craft: ['Handwerker', 'Handwerker', 'hammer'],
  tractor: ['Landmaschinen', 'Landmaschine', 'tractor'],
  service: ['Winterdienst', 'Räumfahrzeug', 'snow'],
  sweeper: ['Kehrmaschinen', 'Kehrmaschine', 'broom'],
  garbage: ['Müllabfuhr', 'Müllwagen', 'bin'],
  cleaner: ['Stadtreinigung', 'Stadtreinigung', 'broom'],
  tow: ['Abschleppwagen', 'Abschleppwagen', 'link'],
  lorry: ['LKW', 'LKW', 'lorry'],
  carriage: ['Kutschen', 'Kutsche', 'horse'],
  bike: ['Fahrräder und Karts', 'Kleines Fahrzeug', 'wheel'],
  boat: ['Boote', 'Boot', 'boat'],
  air: ['Hubschrauber', 'Hubschrauber', 'heli'],
} as const satisfies Record<string, [string, string, string]>
export type MapLayer = keyof typeof LAYERS
/** The kinds of vehicles; places are no vehicles. */
export type RideKind = Exclude<MapLayer, 'places'>

const KINDS_OF: Partial<Record<KindName, RideKind>> = {
  car: 'car',
  tiny: 'car',
  estate: 'car',
  saloon: 'car',
  offroader: 'car',
  pickup: 'car',
  van: 'car',
  cabrio: 'car',
  sport: 'car',
  classic: 'car',
  camper: 'car',
  alcove: 'car',
  sleek: 'car',
  liner: 'car',
  police: 'police',
  policeVan: 'police',
  fire: 'fire',
  ambulance: 'rescue',
  doctor: 'rescue',
  bus: 'bus',
  taxi: 'taxi',
  taxiVan: 'taxi',
  tractor: 'tractor',
  combine: 'tractor',
  chopper: 'tractor',
  beet: 'tractor',
  telehandler: 'tractor',
  forklift: 'tractor',
  heavyForklift: 'tractor',
  giant: 'tractor',
  tow: 'tow',
  lorry: 'lorry',
  dumper: 'lorry',
  unit: 'lorry',
  landau: 'carriage',
  prairie: 'carriage',
  gig: 'carriage',
  sweeper: 'sweeper',
  smallSweeper: 'sweeper',
  garbage: 'garbage',
  cleaner: 'cleaner',
  bicycle: 'bike',
  skateboard: 'bike',
  kart: 'bike',
  scooter: 'bike',
  pedalo: 'boat',
  swan: 'boat',
  motorboat: 'boat',
  rowboat: 'boat',
  sailboat: 'boat',
  dinghy: 'boat',
  policeHelicopter: 'air',
  rescueHelicopter: 'air',
}

/** What kind a vehicle is for the maps; trailers and implements are none. */
export const rideKind = (kind: KindName): RideKind | undefined => KINDS_OF[kind]

/** A vehicle that the maps show, in units. */
export interface Ride {
  /** Stays the same while the vehicle moves. */
  id: unknown
  kind: RideKind
  x: number
  y: number
}

const KEY = 'map'

/** Reads what the player wants to see on the maps. At first these are the places only. */
export function layers(): Set<MapLayer> {
  const names = Object.keys(LAYERS) as MapLayer[],
    kept = (recall(KEY) ?? 'places').split(',')
  return new Set(names.filter((name) => kept.includes(name)))
}

/** Shows or hides something, and keeps the choice in the browser. */
export function setLayer(name: MapLayer, shown: boolean): Set<MapLayer> {
  const all = layers()
  if (shown) all.add(name)
  else all.delete(name)
  remember(KEY, [...all].join())
  return all
}
