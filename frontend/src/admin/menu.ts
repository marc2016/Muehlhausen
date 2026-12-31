import { addApp } from '../phone/apps'
import { onPhone } from '../phone/case'
import { sheet } from '../sheet'

/** A part of the menu: a section with its own heading. */
export type Part = () => HTMLElement

/**
 * The one menu for everything that admins set in the game, an app on the phone. Call it
 * only once it is known that an admin plays. Returns a function that takes everything
 * away again.
 */
export function createAdminMenu(parts: Part[]): () => void {
  let leave = () => {}
  const removeApp = addApp({
    id: 'admin',
    colour: '#3c4250',
    key: 'O',
    order: 11,
    label: () => 'Admin',
    icon: () =>
      'M5 0h2v2h2v1h1v2h2v2h-2v2H9v1H7v2H5v-2H3V9H2V7H0V5h2V3h1V2h2zM5 5v2h2V5z',
    run: () => {
      const { panel } = sheet('Admin', '', () => leave())
      panel.classList.add('admin-menu')
      panel.append(...parts.map((part) => part()))
      leave = onPhone('Admin', panel)
    },
  })
  return () => {
    leave()
    removeApp()
  }
}
