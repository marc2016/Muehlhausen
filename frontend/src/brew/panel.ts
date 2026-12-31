import { foodIcon } from '../camp/food'
import { dialog, HOLD_KEYS } from '../camp/panel'
import { copy } from '../gear/panel'
import type { Game } from '../play/game'
import { FOODS } from '../play/pantry'
import {
  type Beer,
  BEER_NAMES,
  type Brew,
  casksAt,
  lacks,
  needs,
  type Site,
  span,
} from './beer'
import { type Kettle, MOMENT, RIGHT } from './kettle'

function entry(beer: Beer, title: string, note: string, warn = false) {
  const b = document.createElement('button'),
    text = document.createElement('span'),
    small = document.createElement('small')
  b.type = 'button'
  text.textContent = title
  small.textContent = note
  small.classList.toggle('brew-note', !warn)
  text.append(small)
  b.append(copy(foodIcon(beer), 1.25), text)
  return b
}

/** Shows the beers that can be brewed here. Returns a function that closes it. */
export function chooseBeer(
  game: Game,
  at: Site,
  brew: (beer: Beer) => void,
): () => void {
  const { find, close } = dialog(
    'Brauen',
    '<div class="camp-dishes"></div>',
    true,
  )
  find('.camp-dishes').append(
    ...BEER_NAMES.map((beer) => {
      const without = lacks(beer, at, game.pantry),
        b = entry(
          beer,
          FOODS[beer],
          without.length
            ? `Es fehlt: ${without.join(', ')}`
            : needs(beer, at).join(', '),
          without.length > 0,
        )
      b.disabled = without.length > 0
      b.onclick = () => {
        close()
        brew(beer)
      }
      return b
    }),
  )
  return close
}

/** Shows the player's casks here. Returns a function that closes it. */
export function chooseCask(
  game: Game,
  at: Site,
  now: number,
  tap: (brew: Brew) => void,
): () => void {
  const { find, close } = dialog(
      'Meine Fässer',
      '<p class="brew-empty">Hier gärt noch nichts von dir.</p><div class="camp-dishes"></div>',
      true,
    ),
    casks = casksAt(game, at)
  find('.brew-empty').hidden = casks.length > 0
  find('.camp-dishes').append(
    ...casks.map((brew) => {
      const left = brew.ready - now,
        b = entry(
          brew.beer,
          `${FOODS[brew.beer]} ${brew.count}`,
          left > 0 ? `Fertig in ${span(left)}` : 'Fertig! Antippen zum Zapfen.',
        )
      b.disabled = left > 0
      b.onclick = () => {
        close()
        tap(brew)
      }
      return b
    }),
  )
  return close
}

export interface KettlePanel {
  /** Is the button of the panel or a key held? */
  readonly holding: boolean
  show(kettle: Kettle): void
  remove(): void
}

/** The bar for the heat and for the moment of the hops. */
export function kettlePanel(name: string, cancel: () => void): KettlePanel {
  const panel = document.createElement('div')
  panel.className = 'camp-roast brew'
  panel.innerHTML = `<strong></strong>
    <div class="camp-bar"><i></i></div>
    <div class="brew-part"><i></i></div>
    <p role="status"></p>
    <div class="camp-hold"><button type="button" data-key="E"></button><button type="button" data-icon="cross" data-key="Esc">Abbrechen</button></div>`
  const [hold, stop] = panel.querySelectorAll('button'),
    [mark, part] = panel.querySelectorAll('i'),
    title = panel.querySelector('strong')!,
    state = panel.querySelector('p')!,
    bar = panel.querySelector<HTMLElement>('.camp-bar')!,
    write = (at: HTMLElement, text: string) => {
      if (at.textContent !== text) at.textContent = text
    }
  let pressed = false,
    key = false,
    phase = ''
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
    show(kettle) {
      const mash = kettle.phase === 'mash'
      if (phase !== kettle.phase) {
        phase = kettle.phase
        const [from, to] = mash ? RIGHT : MOMENT
        bar.style.setProperty('--from', `${from * 100}%`)
        bar.style.setProperty('--to', `${to * 100}%`)
        panel.classList.toggle('brew-hops', !mash)
        write(title, mash ? `${name}: Maischen` : `${name}: Hopfen`)
        hold.dataset.icon = mash ? 'fire' : 'flower'
        write(hold, mash ? 'Heizen' : 'Hopfen rein')
      }
      mark.style.left = `${kettle.mark * 100}%`
      part.style.width = `${kettle.part * 100}%`
      write(
        state,
        !mash
          ? 'Drück, wenn die Marke im grünen Bereich ist!'
          : kettle.mark < RIGHT[0]
            ? 'Zu kalt! Gedrückt halten zum Heizen.'
            : kettle.mark > RIGHT[1]
              ? 'Zu heiß! Loslassen.'
              : 'Genau richtig. So halten!',
      )
    },
    remove() {
      removeEventListener('keydown', onKey, true)
      removeEventListener('keyup', onKey, true)
      removeEventListener('blur', release)
      panel.remove()
    },
  }
}
