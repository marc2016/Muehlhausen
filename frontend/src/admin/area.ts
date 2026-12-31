import type { Part } from './menu'

let shown: HTMLElement | undefined

export function closeArea() {
  shown?.remove()
  shown = undefined
}

/** Shows the admin area over the game, which goes on below it. */
export function openArea() {
  closeArea()
  const before = document.activeElement,
    over = document.createElement('section')
  over.className = 'area'
  over.setAttribute('role', 'dialog')
  over.setAttribute('aria-label', 'Admin-Bereich')
  over.innerHTML = `
    <header class="area-bar">
      <strong>Admin-Bereich</strong>
      <button type="button" class="area-tab" data-icon="link">Eigener Tab</button>
      <button type="button" class="area-close" data-icon="cross">Zurück zum Spiel</button>
    </header>
    <iframe title="Admin-Bereich" src="/admin/"></iframe>`
  const frame = over.querySelector('iframe')!
  const close = () => {
    if (shown !== over) return
    closeArea()
    if (before instanceof HTMLElement && before.isConnected)
      before.focus({ preventScroll: true })
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.defaultPrevented) close()
  }
  over.querySelector<HTMLElement>('.area-close')!.onclick = close
  over.querySelector<HTMLElement>('.area-tab')!.onclick = () => {
    window.open('/admin/', 'muehlhausen-admin')
    close()
  }
  frame.onload = () => {
    const page = frame.contentDocument
    page?.addEventListener('keydown', onKey)
    // Its links to the game would load the game once more inside of the frame.
    page?.addEventListener('click', (event) => {
      const link = (event.target as Element).closest?.('a')
      if (link?.getAttribute('href') !== '/') return
      event.preventDefault()
      close()
    })
    frame.focus()
  }
  // Keys and touches are not for the game below.
  for (const type of [
    'keydown',
    'keyup',
    'mousedown',
    'pointerdown',
    'touchstart',
  ])
    over.addEventListener(type, (event) => {
      event.stopPropagation()
      if (type === 'keydown') onKey(event as KeyboardEvent)
    })
  document.body.append(over)
  shown = over
}

/** The way there in the admin menu of the game. */
export const areaPart: Part = () => {
  const row = document.createElement('div'),
    button = document.createElement('button')
  row.className = 'notes-row'
  button.type = 'button'
  button.dataset.icon = 'shield'
  button.textContent = 'Admin-Bereich'
  button.onclick = openArea
  row.append(button)
  return row
}
