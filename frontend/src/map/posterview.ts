import { dateOf, type Occasion } from '../feasts/feasts'
import { FEAST_POSTERS } from '../feasts/posters'
import { sight } from '../feasts/posterscenes'
import type { Canvas } from './art'
import { type Poster, POSTERS } from './posters'
import { LARGE, scene } from './posterscenes'

/** Shows a poster as large as the screen allows. Returns a function that closes it. */
export const showPoster = (name: string) =>
  show(POSTERS[name], LARGE[name], scene(name))

/** The same for the poster of a feast, from which `lead` shows the way there. */
export const showFeast = ({ feast, from }: Occasion, lead: () => void) =>
  show(
    FEAST_POSTERS[feast.name],
    {
      title: feast.title,
      text: feast.invites,
      where: [
        ...dateOf({ feast, from }),
        feast.place[0].toUpperCase() + feast.place.slice(1),
      ].join('\n'),
    },
    sight(feast.name),
    lead,
  )

function show(
  { paper, ink }: Poster,
  { title, text, where }: Record<'title' | 'text' | 'where', string>,
  picture: Canvas,
  lead?: () => void,
): () => void {
  const over = document.createElement('div')
  over.className = 'poster-over'
  over.setAttribute('role', 'dialog')
  over.setAttribute('aria-label', `Plakat: ${title}`)
  over.innerHTML = `<div class="poster"><h2></h2><p></p><strong></strong></div>
    <div class="poster-acts">${lead ? '<button type="button" data-icon="pin" data-key="F">Hinführen</button>' : ''}
      <button type="button" data-icon="cross" data-key="Esc">Schließen</button>
    </div>`
  const find = <T extends HTMLElement>(what: string) =>
      over.querySelector<T>(what)!,
    poster = find('.poster'),
    close = () => {
      removeEventListener('keydown', onKey, true)
      over.remove()
    },
    // Any key closes it, so nobody gets stuck who just wants to walk on.
    onKey = (event: KeyboardEvent) => {
      event.stopImmediatePropagation()
      if (event.repeat) return
      event.preventDefault()
      if (event.key.toLowerCase() === 'f') lead?.()
      close()
    }
  poster.style.background = paper
  poster.style.color = ink
  find('h2').textContent = title
  // A long word gets smaller letters.
  find('h2').classList.toggle(
    'long',
    title.split(' ').some((word) => word.length > 12),
  )
  find('p').textContent = text
  find('strong').textContent = where
  find('h2').after(picture as HTMLCanvasElement)
  // Touches are not for the game behind it.
  for (const type of ['mousedown', 'pointerdown', 'touchstart'])
    over.addEventListener(type, (event) => event.stopPropagation())
  addEventListener('keydown', onKey, true)
  over.onclick = ({ target }) => {
    if ((target as Element).closest('[data-icon=pin]')) lead?.()
    if (!poster.contains(target as Node)) close()
  }
  document.body.append(over)
  return close
}
