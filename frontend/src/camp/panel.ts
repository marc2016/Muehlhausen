import { copy } from '../gear/panel'
import { onPhone } from '../phone/case'
import type { Pantry } from '../play/pantry'
import { sheet } from '../sheet'
import { tentPart } from './art'
import { type CampSaved, COLOUR_NAMES, COLOURS, TENTS } from './camp'
import { type Dish, dishesOf, GOLDEN, missing, recipe } from './dishes'
import { dishIcon } from './food'

/** How far the player may walk while they choose something that is only here, in units. */
const REACH = 32
/** The choice on the phone that belongs to a place, and where that is. */
let bound: { close(): void; at?: { x: number; y: number } } | undefined

/** Call it for every frame: whoever walks away from the fire no longer chooses a dish. */
export function choosing({ x, y }: { x: number; y: number }) {
  if (!bound) return
  bound.at ??= { x, y }
  if (Math.hypot(x - bound.at.x, y - bound.at.y) > REACH) bound.close()
}

/** Shows something to choose from on the phone. `here`: It belongs to where the player is. */
export function dialog(title: string, html: string, here = false) {
  const it = sheet(title, html, () => close())
  it.panel.classList.add('camp')
  const close = onPhone(title, it.panel, () => {
    if (bound === mine) bound = undefined
  })
  const mine = here ? { close } : undefined
  if (mine) bound = mine
  return { ...it, close }
}

/** Shows the tents and colours. Returns a function that closes it. */
export function chooseTent(
  saved: CampSaved,
  pitch: (tent: number, colour: number) => void,
  strike: () => void,
): () => void {
  let { tent, colour } = saved
  const { find, close } = dialog(
      'Zelten',
      `<div class="camp-tents"></div>
       <div class="camp-colours" role="group" aria-label="Farbe"></div>
       <div class="notes-row"><button type="button" class="camp-pitch" data-icon="tent"></button>
         <button type="button" class="camp-strike" data-icon="trash">Abbauen</button></div>`,
    ),
    fill = () => {
      find('.camp-tents').replaceChildren(
        ...TENTS.map((name, n) => {
          const b = document.createElement('button')
          b.type = 'button'
          b.setAttribute('aria-pressed', String(n === tent))
          b.append(copy(tentPart(n, COLOURS[colour]).c, 0.5), name)
          b.onclick = () => {
            tent = n
            fill()
          }
          return b
        }),
      )
      find('.camp-colours').replaceChildren(
        ...COLOURS.map((tone, n) => {
          const b = document.createElement('button')
          b.type = 'button'
          b.style.background = tone
          b.setAttribute('aria-label', COLOUR_NAMES[n])
          b.setAttribute('aria-pressed', String(n === colour))
          b.onclick = () => {
            colour = n
            fill()
          }
          return b
        }),
      )
    }
  fill()
  const put = find('.camp-pitch'),
    away = find('.camp-strike')
  put.textContent = saved.at ? 'Hierher umziehen' : 'Hier aufbauen'
  put.onclick = () => {
    close()
    pitch(tent, colour)
  }
  away.hidden = !saved.at
  away.onclick = () => {
    close()
    strike()
  }
  return close
}

/** Shows what can be made at the fire or on the stove. Returns a function that closes it. */
export function chooseDish(
  fire: boolean,
  pantry: Pantry,
  make: (dish: Dish) => void,
  title = fire ? 'Lagerfeuer' : 'Campingkocher',
): () => void {
  const { find, close } = dialog(title, '<div class="camp-dishes"></div>', true)
  find('.camp-dishes').append(
    ...dishesOf(fire).map((dish) => {
      const b = document.createElement('button'),
        text = document.createElement('span'),
        without = missing(dish, pantry)
      b.type = 'button'
      b.disabled = without.length > 0
      text.textContent = recipe(dish).name
      if (without.length) {
        const note = document.createElement('small')
        note.textContent = `Es fehlt: ${without.join(', ')}`
        text.append(note)
      }
      b.append(copy(dishIcon(dish), 1.25), text)
      b.onclick = () => {
        close()
        make(dish)
      }
      return b
    }),
  )
  return close
}

export interface RoastPanel {
  /** Is the button of the panel or a key held? */
  readonly holding: boolean
  show(heat: number, held: boolean): void
  remove(): void
}

export const HOLD_KEYS = new Set(['e', 'E', ' ', 'Enter'])

/** The bar that tells how brown the food is. */
export function roastPanel(name: string, cancel: () => void): RoastPanel {
  const panel = document.createElement('div')
  panel.className = 'camp-roast'
  panel.innerHTML = `<strong></strong>
    <div class="camp-bar"><i></i></div>
    <p role="status"></p>
    <div class="camp-hold"><button type="button" data-icon="fire" data-key="E">Halten</button><button type="button" data-icon="cross" data-key="Esc">Abbrechen</button></div>`
  const [hold, stop] = panel.querySelectorAll('button'),
    mark = panel.querySelector('i')!,
    state = panel.querySelector('p')!,
    bar = panel.querySelector<HTMLElement>('.camp-bar')!
  panel.querySelector('strong')!.textContent = name
  bar.style.setProperty('--from', `${GOLDEN[0] * 100}%`)
  bar.style.setProperty('--to', `${GOLDEN[1] * 100}%`)
  let pressed = false,
    key = false
  hold.onpointerdown = (event) => {
    hold.setPointerCapture(event.pointerId)
    pressed = true
  }
  hold.onpointerup = hold.onpointercancel = () => (pressed = false)
  stop.onclick = cancel
  // In front of the game, for which E and the space bar mean something else.
  const onKey = (event: KeyboardEvent) => {
      if (event.type === 'keydown' && event.key === 'Escape') cancel()
      else if (HOLD_KEYS.has(event.key)) key = event.type === 'keydown'
      else return
      event.preventDefault()
      event.stopImmediatePropagation()
    },
    release = () => (pressed = key = false)
  addEventListener('keydown', onKey, true)
  addEventListener('keyup', onKey, true)
  addEventListener('blur', release)
  document.body.append(panel)
  return {
    get holding() {
      return pressed || key
    },
    show(heat, held) {
      mark.style.left = `${Math.min(1, heat) * 100}%`
      const text =
        heat >= GOLDEN[1]
          ? 'Verbrennt gleich!'
          : heat >= GOLDEN[0]
            ? 'Goldbraun! Loslassen!'
            : held
              ? 'Wird langsam braun ...'
              : 'Gedrückt halten zum Rösten'
      if (state.textContent !== text) state.textContent = text
    },
    remove() {
      removeEventListener('keydown', onKey, true)
      removeEventListener('keyup', onKey, true)
      removeEventListener('blur', release)
      panel.remove()
    },
  }
}
