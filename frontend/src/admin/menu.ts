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
  button.textContent = 'Admin'
  button.onclick = () => {
    // Otherwise the space bar would press it again later.
    button.blur()
    close()
    const it = sheet(
      'Admin',
      `<div class="notes-row"><button type="button" class="notes-close">Schließen</button></div>
       <p class="notes-state" role="status"></p>`,
      close,
    )
    panel = it.panel
    panel.prepend(...parts.map((part) => part()))
    document.body.append(panel)
    // The menu shall open at its top, also where it has to be scrolled.
    it.find('.notes-close').focus({ preventScroll: true })
  }
  box.append(button)
  return () => {
    close()
    button.remove()
  }
}
