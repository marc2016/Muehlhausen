import { showKey } from './map/action-keys'

/** A panel for writing that keeps keys and touches from the game below it. */
export function sheet(label: string, html: string, close: () => void) {
  const panel = document.createElement('section')
  panel.className = 'notes'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-label', label)
  panel.innerHTML = html
  for (const event of [
    'keydown',
    'keyup',
    'mousedown',
    'pointerdown',
    'touchstart',
  ])
    panel.addEventListener(event, (e) => {
      e.stopPropagation()
      if (e.type === 'keydown' && (e as KeyboardEvent).key === 'Escape') close()
    })
  // On the phone, its case has the button.
  const cross = panel.querySelector<HTMLElement>('.notes-close')
  if (cross) {
    cross.onclick = close
    if (cross.dataset.icon) showKey(cross, 'Escape')
  }
  const state = panel.querySelector('.notes-state')!
  return {
    panel,
    say: (text: string) => (state.textContent = text),
    find: <T extends HTMLElement>(selector: string) =>
      panel.querySelector<T>(selector)!,
  }
}
