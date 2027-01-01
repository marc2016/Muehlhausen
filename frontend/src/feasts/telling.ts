import { type Item, news } from '../phone/news'
import { recall, remember } from '../storage'
import type { Task } from '../todo/todo'
import type { Occasion } from './feasts'
import { Party } from './party'

// What the phone and the to-do list say on the day of a feast.

const TOLD = 'feast-told'
const VISITED = 'feast-visited'

/** The same for everybody at the same feast, and never used again. */
export const idOf = ({ feast, from }: Occasion) =>
  `feast-${feast.name}-${new Date(from).getUTCFullYear()}`

/** On the day of a feast, as long as the player has not been there. */
export function feastTasks(occasion: Occasion | null): Task[] {
  if (!occasion?.today || recall(VISITED) === idOf(occasion)) return []
  const { title, place, open, close } = occasion.feast
  return [
    {
      id: idOf(occasion),
      title: `${title} besuchen`,
      text: `Heute ${open} bis ${close} Uhr ${place}.`,
      at: Party.at(occasion),
    },
  ]
}

/** The player is at the feast. */
export function visit(occasion: Occasion) {
  if (recall(VISITED) !== idOf(occasion)) remember(VISITED, idOf(occasion))
}

/** Tells the player once that it is today; `lead` shows the way. */
export function announce(
  occasion: Occasion | null,
  lead: (occasion: Occasion) => void,
  tell: (item: Item) => void = (item) => news.add(item),
) {
  if (!occasion?.today || recall(TOLD) === idOf(occasion)) return
  remember(TOLD, idOf(occasion))
  const { title, place, open } = occasion.feast
  tell({
    id: 'feast:',
    topic: 'feasts',
    title,
    text: occasion.open
      ? `Das Fest ${place} läuft gerade.`
      : `Heute ab ${open} Uhr ${place}.`,
    acts: [{ icon: 'pin', label: 'Hinführen', run: () => lead(occasion) }],
  })
}
