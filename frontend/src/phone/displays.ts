import { recall, remember } from '../storage'

/** What players can hide on small screens, each with its icon. The style sheet does it by the class `no-…`. */
export const DISPLAYS = {
  map: ['map', 'Minikarte'],
  place: ['clock', 'Ort, Zeit, Wetter'],
  way: ['pin', 'Wegweiser'],
  help: ['info', 'Hilfetexte'],
  chat: ['chat', 'Neue Nachrichten'],
} as const
export type Display = keyof typeof DISPLAYS

const KEY = 'hidden'

/** Reads which displays are hidden; what is unknown is left out. */
export function hiddenDisplays(): Set<Display> {
  const names = Object.keys(DISPLAYS) as Display[],
    kept = (recall(KEY) ?? '').split(',')
  return new Set(names.filter((name) => kept.includes(name)))
}

/** Shows or hides a display, and keeps the choice in the browser. */
export function setDisplay(name: Display, shown: boolean): Set<Display> {
  const hidden = hiddenDisplays()
  if (shown) hidden.delete(name)
  else hidden.add(name)
  remember(KEY, [...hidden].join())
  return hidden
}
