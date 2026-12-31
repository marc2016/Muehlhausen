import { recall, remember } from '../storage'
import { type App, allApps } from './apps'

/** So many buttons fit beside the map, also on the smallest phones. */
export const MOST = 3
const KEY = 'quick'
/** What everybody has until they choose. */
const USUAL = 'todo'

/** Something from the bag that can have a button of its own. */
export interface Handy {
  id: string
  label: string
  picture: () => HTMLElement
  /** Is it in hand? */
  on: () => boolean
  run: () => void
}

const things = new Map<string, Handy>()

/** Offers something from the bag for a quick button. Returns a function that takes it back. */
export function addHandy(thing: Handy): () => void {
  things.set(thing.id, thing)
  return () => void (things.get(thing.id) === thing && things.delete(thing.id))
}

/** The names of what has a quick button, in the order in which it was chosen. */
export function chosen(): string[] {
  const names = (recall(KEY) ?? USUAL).split(',').filter(Boolean)
  return [...new Set(names)].slice(0, MOST)
}

/** Gives something a quick button or takes it away. Returns whether there was room. */
export function choose(id: string, shown: boolean): boolean {
  const names = chosen().filter((name) => name !== id)
  if (shown && names.length >= MOST) return false
  if (shown) names.push(id)
  remember(KEY, names.join())
  return true
}

/** One of the things that can have a quick button: an app, or a thing from the bag. */
export interface Choice {
  id: string
  label: string
  app?: App
  thing?: Handy
}

/** All that can have a quick button: the apps first, then what is in the bag. */
export function choices(): Choice[] {
  return [
    ...allApps().map((app) => ({ id: app.id, label: app.label(), app })),
    ...[...things.values()].map((thing) => ({
      id: thing.id,
      label: thing.label,
      thing,
    })),
  ]
}
