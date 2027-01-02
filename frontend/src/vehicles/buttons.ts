import type { Action } from '../map/hud'
import { HORNS } from '../sound/ears'
import type { Effect } from '../sound/effects'
import { type Fleet, isWalked } from './fleet'
import { type Kind, KINDS } from './kinds'
import type { Vehicle } from './parked'

/** What the button for a machine says. */
const LEVER = {
  tip: 'Kippen',
  settle: 'Absenken',
  lower: 'Senken',
  raise: 'Anheben',
  unfold: 'Ausklappen',
  fold: 'Einklappen',
  on: 'Einschalten',
  off: 'Ausschalten',
}

/** What the button of a helicopter says. */
const FLIGHT = { start: 'Abheben', land: 'Landen', full: 'Kein Platz' }

/** What the button for a trailer or for the bed of a tow truck says. */
export const COUPLING = {
  hitch: 'Anhängen',
  unhitch: 'Abhängen',
  load: 'Aufladen',
  unload: 'Abladen',
}

/** What the button for the horn says where it is not a horn. */
const HORN_LABELS: Partial<Record<Effect, string>> = {
  bell: 'Klingeln',
  siren: 'Martinshorn',
  neigh: 'Wiehern',
}

/** The buttons for what the driven vehicle can do by itself. */
export function controlsOf(
  fleet: Fleet,
  { lever, horn, jump }: Record<'lever' | 'horn' | 'jump', () => void>,
): Action[] {
  const list: Action[] = [],
    { driven, flight, lever: way } = fleet,
    sound = driven && HORNS[driven.kind]
  if (way) list.push({ label: LEVER[way], key: 'G', button: 'A', run: lever })
  if (sound)
    list.push({
      label: HORN_LABELS[sound] ?? 'Hupen',
      key: 'H',
      button: 'L2',
      run: horn,
    })
  if (fleet.canFlash)
    list.push({
      key: 'L',
      label: driven!.blue ? 'Blaulicht aus' : 'Blaulicht an',
      button: 'A',
      run: () => fleet.flash(),
    })
  if (flight)
    list.push({ label: FLIGHT[flight], key: ' ', button: 'A', run: jump })
  if (fleet.canJump)
    list.push({
      label: 'Springen',
      key: ' ',
      button: 'A',
      run: () => fleet.jump(),
    })
  return list
}

/** What the button to get into this vehicle says, or out of it. */
export function verbFor(fleet: Fleet, vehicle: Vehicle) {
  const driven = fleet.ridden,
    { kind } = vehicle,
    pushed = isWalked(vehicle)
  if (!driven && fleet.joinable(vehicle))
    return pushed ? 'Hineinsetzen' : 'Mitfahren'
  if (pushed && (!driven || fleet.driven))
    return driven ? 'Loslassen' : 'Schieben'
  if (driven && (kind === 'skates' || kind === 'iceskates')) return 'Ausziehen'
  const { open, team } = KINDS[kind] as Kind
  if (open || team) return driven ? 'Absteigen' : 'Aufsteigen'
  return driven ? 'Aussteigen' : 'Einsteigen'
}
