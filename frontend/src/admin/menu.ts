import { shortcut } from '../map/action-keys'
import { addApp } from '../phone/apps'
import { sheet } from '../sheet'

/** A part of the menu: a section with its own heading. */
export type Part = () => HTMLElement

/**
 * The one menu for everything that admins set in the game. Adds its button to `box`;
 * call it only once it is known that an admin plays. Returns a function that takes
 * everything away again.
 */
export function createAdminMenu(box: Element, parts: Part[]): () => void {
  let panel: HTMLElement | undefined
  const close = () => {
    panel?.remove()
    panel = undefined
  }
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'notes-open'
  button.dataset.icon = 'gear'
  button.textContent = 'Admin'
  const open = () => {
    close()
    const it = sheet(
      'Admin',
      `<div class="notes-row"><button type="button" class="notes-close" data-icon="cross">Schließen</button></div>
       <p class="notes-state" role="status"></p>`,
      close,
    )
    panel = it.panel
    panel.prepend(...parts.map((part) => part()))
    document.body.append(panel)
    // The menu shall open at its top, also where it has to be scrolled.
    it.find('.notes-close').focus({ preventScroll: true })
  }
  button.onclick = () => {
    // Otherwise the space bar would press it again later.
    button.blur()
    open()
  }
  box.append(button)
  const removeKey = shortcut(button, 'O')
  const removeApp = addApp({
    id: 'admin',
    colour: '#3c4250',
    order: 11,
    label: () => 'Admin',
    icon: () =>
      'M5 0h2v2h2v1h1v2h2v2h-2v2H9v1H7v2H5v-2H3V9H2V7H0V5h2V3h1V2h2zM5 5v2h2V5z',
    run: open,
  })
  return () => {
    close()
    button.remove()
    removeKey()
    removeApp()
  }
}
