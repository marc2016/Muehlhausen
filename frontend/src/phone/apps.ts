/** One thing the phone of the player offers. */
export interface App {
  /** By this name the browser remembers that it has a quick button. */
  id: string
  /** Where it stands among the others; the smallest comes first. */
  order: number
  label: () => string
  /** The path of its icon, on a grid of 12 by 12. */
  icon: () => string
  colour: string
  /** Opens it from the keyboard. The app hears a key with a longer name itself. */
  key?: string
  run: () => void
  /** How much is new or open in it. */
  count?: () => number
  /** The phone keeps showing all apps, because the label says what changed. */
  stays?: true
}

const apps = new Map<string, App>()

/** Puts an app on the phone. Returns a function that takes it away. */
export function addApp(app: App): () => void {
  apps.set(app.id, app)
  // An app of the same name may have come in its place.
  return () => void (apps.get(app.id) === app && apps.delete(app.id))
}

export const allApps = () =>
  [...apps.values()].sort((a, b) => a.order - b.order)

/** What waits in all apps together. */
export const waiting = () =>
  allApps().reduce((sum, { count }) => sum + (count?.() ?? 0), 0)
