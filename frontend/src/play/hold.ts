import { foodIcon, supplyIcon } from '../camp/food'
import { dialog } from '../camp/panel'
import { MOST_WOOD } from '../camp/camp'
import { copy } from '../gear/panel'
import {
  type Carrier,
  type Freight,
  freightName,
  listed,
  loadedIn,
  ROOM,
} from './freight'
import type { Game } from './game'
import { isFood } from './pantry'
import { picture } from './things'

const LOG = {
  name: 'Feuerholz',
  pixels: [
    '.bbbbbbBB.',
    'bbbbbbbByB',
    'bnbbnbbByB',
    'bbbbbbbBBB',
    '.nnnnnnBB.',
  ],
}
const icon = (what: Freight) =>
  what === 'wood'
    ? copy(picture(LOG), 2)
    : isFood(what)
      ? copy(foodIcon(what), 1.25)
      : copy(supplyIcon(what), 1.25)

/** So many pieces go over with one tap. */
const EACH = 5

export interface HoldPanel {
  /** Shows again what there is, after it has changed elsewhere. */
  refresh(): void
  close(): void
}

/**
 * Shows the bag and an open trailer side by side; a tap puts something from one into the
 * other. `move` returns how many pieces it were.
 */
export function openHold(
  carrier: Carrier,
  game: () => Game,
  move: (what: Freight, count: number, into: boolean) => number,
): HoldPanel {
  const barrow = carrier === 'barrow',
    name = barrow ? 'Schubkarre' : 'Anhänger',
    { panel, find, close } = dialog(
      `${name} beladen`,
      `<div class="hold">
         <div role="group" aria-label="Tasche"><strong>Tasche</strong><div class="hold-bag"></div>
           <button type="button" class="hold-in" data-icon="right">Alles einladen</button></div>
         <div role="group" aria-label="${name}"><strong>${name} <span class="hold-room"></span></strong><div class="hold-load"></div>
           <button type="button" class="hold-out" data-icon="left">Alles ausladen</button></div>
       </div><p role="status" class="hold-state"></p>`,
    ),
    say = (text: string) => (find('.hold-state').textContent = text),
    full = (what: Freight, into: boolean) =>
      into
        ? `${barrow ? 'Die' : 'Der'} ${name} ist voll.`
        : what === 'wood'
          ? `Mehr als ${MOST_WOOD} Stück Feuerholz passen nicht in die Tasche.`
          : ''
  const row = (what: Freight, count: number, into: boolean) => {
    const button = document.createElement('button'),
      name = document.createElement('span'),
      arrow = document.createElement('i')
    button.type = 'button'
    button.dataset.what = what
    name.textContent = `${freightName(what)} ${count}`
    arrow.textContent = into ? '›' : '‹'
    arrow.setAttribute('aria-hidden', 'true')
    button.setAttribute(
      'aria-label',
      `${name.textContent}, ${into ? 'einladen' : 'ausladen'}`,
    )
    button.append(icon(what), name, arrow)
    button.onclick = () => {
      const n = move(what, EACH, into)
      say(
        n
          ? `${n} Mal ${freightName(what)} ${into ? 'eingeladen' : 'ausgeladen'}.`
          : full(what, into),
      )
      refresh()
    }
    return button
  }
  const refresh = () => {
    const focus = document.activeElement as HTMLElement | null,
      side = focus?.closest('.hold-bag, .hold-load')?.className,
      what = focus?.dataset.what
    for (const [selector, from] of [
      ['.hold-bag', 'bag'],
      ['.hold-load', carrier],
    ] as const) {
      const rows = listed(game(), from).map(([one, count]) =>
          row(one, count, from === 'bag'),
        ),
        none = document.createElement('p')
      none.textContent = 'Leer'
      find(selector).replaceChildren(...(rows.length ? rows : [none]))
    }
    find('.hold-room').textContent =
      `${loadedIn(game(), carrier)}/${ROOM[carrier]}`
    find<HTMLButtonElement>('.hold-in').disabled = !listed(game(), 'bag').length
    find<HTMLButtonElement>('.hold-out').disabled = !listed(game(), carrier)
      .length
    // The rows are new, so whoever uses the keyboard goes on where they were.
    if (side)
      (
        panel.querySelector<HTMLElement>(`.${side} [data-what="${what}"]`) ??
        panel.querySelector<HTMLElement>(`.${side} button`) ??
        panel.querySelector<HTMLElement>('button:enabled')
      )?.focus()
  }
  for (const [selector, from] of [
    ['.hold-in', 'bag'],
    ['.hold-out', carrier],
  ] as const)
    find(selector).onclick = () => {
      const into = from === 'bag'
      let rest = ''
      for (const [what, count] of listed(game(), from))
        if (move(what, count, into) < count) rest ||= full(what, into)
      say(rest || (into ? 'Alles eingeladen.' : 'Alles ausgeladen.'))
      refresh()
    }
  refresh()
  return { refresh, close }
}
