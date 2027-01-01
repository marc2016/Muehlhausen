import { POSTERS } from './posters'
import { LARGE, scene } from './posterscenes'

/** Shows a poster as large as the screen allows. Returns a function that closes it. */
export function showPoster(name: string): () => void {
  const { paper, ink } = POSTERS[name],
    { title, text, where } = LARGE[name],
    over = document.createElement('div')
  over.className = 'poster-over'
  over.setAttribute('role', 'dialog')
  over.setAttribute('aria-label', `Plakat: ${title}`)
  over.innerHTML = `<div class="poster"><h2></h2><p></p><strong></strong></div>
    <button type="button" data-icon="cross" data-key="Esc">Schließen</button>`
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
      close()
    }
  poster.style.background = paper
  poster.style.color = ink
  find('h2').textContent = title
  find('p').textContent = text
  find('strong').textContent = where
  find('h2').after(scene(name) as HTMLCanvasElement)
  // Touches are not for the game behind it.
  for (const type of ['mousedown', 'pointerdown', 'touchstart'])
    over.addEventListener(type, (event) => event.stopPropagation())
  addEventListener('keydown', onKey, true)
  over.onclick = ({ target }) => {
    if (!poster.contains(target as Node)) close()
  }
  document.body.append(over)
  return close
}
